import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { and, asc, desc, eq, gte, ne } from 'drizzle-orm';
import { getDb } from './db';
import * as s from './db/schema';
import { getAuth } from './auth';
import { SITE } from '#lib/config.ts';
import { remainingSessions, slotDecision, zonedToUtc } from '#lib/shared/booking.ts';
import {
	availabilityFor,
	createBooking,
	ensureProfile,
	parseJson,
	publicTeacher,
	refundLesson,
	serializeLesson,
	studentLessons
} from './domain';

const trackEnum = z.enum(['hifz', 'tajweed', 'qaida', 'arabic']);

/** Typed Hono API mounted at /api/* inside SvelteKit. */
export function createApi(platform?: App.Platform | null) {
	const db = getDb(platform);

	async function sessionUser(headers: Headers) {
		const session = await getAuth(platform).api.getSession({ headers });
		if (!session) return null;
		const profile = await ensureProfile(db, session.user.id);
		return { user: session.user, profile };
	}

	const app = new Hono()
		.basePath('/api')
		.get('/health', (c) =>
			c.json({ ok: true, service: 'noor-api', time: new Date().toISOString() })
		)

		/* ---------- Public ---------- */
		.get(
			'/teachers',
			zValidator(
				'query',
				z.object({
					track: z.string().optional(),
					language: z.string().optional()
				})
			),
			async (c) => {
				const { track, language } = c.req.valid('query');
				const rows = await db.select().from(s.teachers).where(eq(s.teachers.active, true));
				const filtered = rows
					.map(publicTeacher)
					.filter(
						(t) =>
							(!track || t.tracks.includes(track)) && (!language || t.languages.includes(language))
					);
				return c.json({ teachers: filtered });
			}
		)
		.get('/packages', async (c) => {
			const rows = await db
				.select()
				.from(s.packages)
				.where(eq(s.packages.active, true))
				.orderBy(asc(s.packages.sort));
			return c.json({ packages: rows.map(({ priceUsd: _legacyUsd, ...pkg }) => pkg) });
		})
		.get(
			'/availability',
			zValidator(
				'query',
				z.object({
					teacherId: z.string().min(1),
					track: trackEnum,
					mode: z.enum(['individual', 'group']).default('individual'),
					date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
					trial: z.string().optional()
				})
			),
			async (c) => {
				const q = c.req.valid('query');
				const duration = q.trial === '1' ? SITE.trialDurationMin : SITE.lessonDurationMin;
				let teachers: s.Teacher[];
				if (q.teacherId === 'any') {
					const all = await db.select().from(s.teachers).where(eq(s.teachers.active, true));
					teachers = all.filter((t) => parseJson<string[]>(t.tracks, []).includes(q.track));
				} else {
					const [t] = await db
						.select()
						.from(s.teachers)
						.where(eq(s.teachers.id, q.teacherId))
						.limit(1);
					teachers = t ? [t] : [];
				}
				if (!teachers.length) return c.json({ error: 'teacher_not_found' }, 404);
				// Merge: a slot is available if any candidate teacher can take it.
				const perTeacher = await Promise.all(
					teachers.map((t) => availabilityFor(db, t, q.date, q.mode, q.track, duration))
				);
				const merged = new Map<
					number,
					{
						startMin: number;
						label: string;
						startsAt: string;
						available: boolean;
						seatsLeft: number;
					}
				>();
				for (const slots of perTeacher)
					for (const slot of slots) {
						const prev = merged.get(slot.startMin);
						if (!prev || (slot.available && !prev.available)) merged.set(slot.startMin, slot);
					}
				return c.json({
					date: q.date,
					timezone: SITE.timezone,
					slots: [...merged.values()].sort((a, b) => a.startMin - b.startMin)
				});
			}
		)
		.post(
			'/bookings',
			zValidator(
				'json',
				z.object({
					track: trackEnum,
					teacherId: z.string().min(1),
					mode: z.enum(['individual', 'group']).default('individual'),
					isTrial: z.boolean().default(false),
					packageId: z.string().optional(),
					date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
					startMin: z.number().int().min(0).max(1439),
					timezone: z.string().min(1).max(60).default('Africa/Cairo'),
					studentName: z.string().min(2).max(80),
					studentEmail: z.string().email(),
					studentPhone: z.string().min(7).max(24),
					notes: z.string().max(500).optional()
				})
			),
			async (c) => {
				const body = c.req.valid('json');
				const auth = await sessionUser(c.req.raw.headers).catch(() => null);
				const result = await createBooking(db, { ...body, studentUserId: auth?.user.id ?? null });
				if (!result.ok) {
					return c.json(
						{
							error: result.error,
							message:
								result.error === 'group_full'
									? 'اكتمل عدد هذه الحصة الجماعية، اختر وقتًا آخر.'
									: 'هذا الموعد لم يعد متاحًا، اختر وقتًا آخر.'
						},
						result.status as 409
					);
				}
				return c.json(
					{
						referenceCode: result.lesson.referenceCode,
						startsAt: result.lesson.startsAt.toISOString(),
						endsAt: result.lesson.endsAt.toISOString(),
						teacherNameAr: result.teacher.nameAr,
						teacherNameEn: result.teacher.nameEn,
						status: result.lesson.status,
						remainingSessions: result.remaining
					},
					201
				);
			}
		)
		.post(
			'/contact',
			zValidator(
				'json',
				z.object({
					name: z.string().min(2).max(80),
					email: z.string().email(),
					phone: z.string().max(24).optional(),
					message: z.string().min(5).max(2000)
				})
			),
			async (c) => {
				const body = c.req.valid('json');
				await db.insert(s.contactMessages).values({ ...body, phone: body.phone ?? '' });
				return c.json({ ok: true }, 201);
			}
		)

		/* ---------- Student ---------- */
		.get('/me', async (c) => {
			const auth = await sessionUser(c.req.raw.headers);
			if (!auth) return c.json({ error: 'unauthorized' }, 401);
			const [lessons, subs, prog] = await Promise.all([
				studentLessons(db, auth.user.id, auth.user.email),
				db
					.select({ sub: s.subscriptions, pkg: s.packages })
					.from(s.subscriptions)
					.innerJoin(s.packages, eq(s.subscriptions.packageId, s.packages.id))
					.where(eq(s.subscriptions.studentUserId, auth.user.id))
					.orderBy(desc(s.subscriptions.createdAt)),
				db
					.select()
					.from(s.progress)
					.where(eq(s.progress.studentUserId, auth.user.id))
					.orderBy(asc(s.progress.surahNumber))
			]);
			return c.json({
				user: { id: auth.user.id, name: auth.user.name, email: auth.user.email },
				profile: auth.profile,
				lessons: lessons.map((r) => serializeLesson(r.lesson, r.teacher)),
				subscriptions: subs.map((r) => ({
					id: r.sub.id,
					packageNameAr: r.pkg.nameAr,
					packageNameEn: r.pkg.nameEn,
					mode: r.pkg.mode,
					totalSessions: r.sub.totalSessions,
					usedSessions: r.sub.usedSessions,
					remaining: remainingSessions(r.sub.totalSessions, r.sub.usedSessions),
					status: r.sub.status
				})),
				progress: prog
			});
		})
		.post(
			'/me/progress',
			zValidator(
				'json',
				z.object({
					surahNumber: z.number().int().min(1).max(114),
					surahAr: z.string().min(1).max(40),
					surahEn: z.string().min(1).max(40),
					ayahsTotal: z.number().int().min(1).max(300),
					ayahsDone: z.number().int().min(0).max(300),
					status: z.enum(['in_progress', 'memorized', 'revising'])
				})
			),
			async (c) => {
				const auth = await sessionUser(c.req.raw.headers);
				if (!auth) return c.json({ error: 'unauthorized' }, 401);
				const body = c.req.valid('json');
				const done = Math.min(body.ayahsDone, body.ayahsTotal);
				const [row] = await db
					.insert(s.progress)
					.values({ studentUserId: auth.user.id, ...body, ayahsDone: done, updatedAt: new Date() })
					.onConflictDoUpdate({
						target: [s.progress.studentUserId, s.progress.surahNumber],
						set: {
							ayahsDone: done,
							ayahsTotal: body.ayahsTotal,
							status: body.status,
							updatedAt: new Date()
						}
					})
					.returning();
				return c.json({ progress: row });
			}
		)
		.patch('/lessons/:id/cancel', async (c) => {
			const auth = await sessionUser(c.req.raw.headers);
			if (!auth) return c.json({ error: 'unauthorized' }, 401);
			const [lesson] = await db
				.select()
				.from(s.lessons)
				.where(eq(s.lessons.id, c.req.param('id')))
				.limit(1);
			if (!lesson) return c.json({ error: 'not_found' }, 404);
			const isOwner =
				lesson.studentUserId === auth.user.id || lesson.studentEmail === auth.user.email;
			if (!isOwner && auth.profile.role === 'student') return c.json({ error: 'forbidden' }, 403);
			if (lesson.status !== 'booked') return c.json({ error: 'not_cancellable' }, 422);
			await db.update(s.lessons).set({ status: 'cancelled' }).where(eq(s.lessons.id, lesson.id));
			await refundLesson(db, lesson);
			return c.json({ id: lesson.id, status: 'cancelled' });
		})
		.patch(
			'/lessons/:id/reschedule',
			zValidator(
				'json',
				z.object({
					date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
					startMin: z.number().int().min(0).max(1439)
				})
			),
			async (c) => {
				const auth = await sessionUser(c.req.raw.headers);
				if (!auth) return c.json({ error: 'unauthorized' }, 401);
				const [lesson] = await db
					.select()
					.from(s.lessons)
					.where(eq(s.lessons.id, c.req.param('id')))
					.limit(1);
				if (!lesson) return c.json({ error: 'not_found' }, 404);
				const isOwner =
					lesson.studentUserId === auth.user.id || lesson.studentEmail === auth.user.email;
				if (!isOwner && auth.profile.role === 'student') return c.json({ error: 'forbidden' }, 403);
				if (lesson.status !== 'booked') return c.json({ error: 'not_reschedulable' }, 422);
				const { date, startMin } = c.req.valid('json');
				const duration = lesson.endsAt.getTime() - lesson.startsAt.getTime();
				const startsAt = zonedToUtc(date, startMin, SITE.timezone);
				const endsAt = new Date(startsAt.getTime() + duration);
				if (startsAt.getTime() < Date.now() + 15 * 60_000)
					return c.json({ error: 'slot_in_past' }, 422);
				const others = await db
					.select()
					.from(s.lessons)
					.where(
						and(
							eq(s.lessons.teacherId, lesson.teacherId),
							ne(s.lessons.id, lesson.id),
							ne(s.lessons.status, 'cancelled'),
							gte(s.lessons.startsAt, new Date(startsAt.getTime() - 3 * 3600_000))
						)
					);
				const decision = slotDecision(
					startsAt,
					endsAt,
					lesson.mode as 'individual' | 'group',
					lesson.track,
					others,
					SITE.groupCapacity
				);
				if (!decision.ok) return c.json({ error: decision.error }, 409);
				await db.update(s.lessons).set({ startsAt, endsAt }).where(eq(s.lessons.id, lesson.id));
				return c.json({ id: lesson.id, startsAt: startsAt.toISOString() });
			}
		)

		/* ---------- Teacher / admin ---------- */
		.use('/admin/*', async (c, next) => {
			const auth = await sessionUser(c.req.raw.headers);
			if (!auth) return c.json({ error: 'unauthorized' }, 401);
			if (auth.profile.role === 'student') return c.json({ error: 'forbidden' }, 403);
			c.set('auth' as never, auth as never);
			await next();
		})
		.get('/admin/overview', async (c) => {
			const now = new Date();
			const [allLessons, subs, teachers, outboxRows] = await Promise.all([
				db
					.select({ lesson: s.lessons, teacher: s.teachers })
					.from(s.lessons)
					.innerJoin(s.teachers, eq(s.lessons.teacherId, s.teachers.id))
					.orderBy(asc(s.lessons.startsAt)),
				db
					.select({ sub: s.subscriptions, pkg: s.packages })
					.from(s.subscriptions)
					.innerJoin(s.packages, eq(s.subscriptions.packageId, s.packages.id))
					.orderBy(desc(s.subscriptions.createdAt)),
				db.select().from(s.teachers).where(eq(s.teachers.active, true)),
				db.select().from(s.outbox).orderBy(desc(s.outbox.createdAt)).limit(30)
			]);
			const students = new Map<
				string,
				{ name: string; email: string; lessons: number; upcoming: number }
			>();
			for (const { lesson } of allLessons) {
				const cur = students.get(lesson.studentEmail) ?? {
					name: lesson.studentName,
					email: lesson.studentEmail,
					lessons: 0,
					upcoming: 0
				};
				cur.lessons++;
				if (lesson.status === 'booked' && lesson.startsAt > now) cur.upcoming++;
				students.set(lesson.studentEmail, cur);
			}
			return c.json({
				stats: {
					teachers: teachers.length,
					students: students.size,
					upcoming: allLessons.filter(
						(r) => r.lesson.status === 'booked' && r.lesson.startsAt >= now
					).length,
					completed: allLessons.filter((r) => r.lesson.status === 'completed').length,
					trials: allLessons.filter((r) => r.lesson.isTrial).length,
					activeSubscriptions: subs.filter((r) => r.sub.status === 'active').length
				},
				lessons: allLessons.map((r) => serializeLesson(r.lesson, r.teacher)),
				students: [...students.values()],
				subscriptions: subs.map((r) => ({
					id: r.sub.id,
					studentName: r.sub.studentName,
					studentEmail: r.sub.studentEmail,
					packageNameAr: r.pkg.nameAr,
					packageNameEn: r.pkg.nameEn,
					mode: r.pkg.mode,
					priceEgp: r.pkg.priceEgp,
					totalSessions: r.sub.totalSessions,
					usedSessions: r.sub.usedSessions,
					remaining: remainingSessions(r.sub.totalSessions, r.sub.usedSessions),
					status: r.sub.status,
					createdAt: r.sub.createdAt.toISOString()
				})),
				teachers: teachers.map(publicTeacher),
				outbox: outboxRows.map((o) => ({
					...o,
					scheduledFor: o.scheduledFor.toISOString(),
					createdAt: o.createdAt.toISOString()
				}))
			});
		})
		.patch(
			'/admin/lessons/:id',
			zValidator(
				'json',
				z.object({
					status: z.enum(['booked', 'completed', 'cancelled', 'no_show']).optional(),
					meetingLink: z.string().max(300).optional()
				})
			),
			async (c) => {
				const [lesson] = await db
					.select()
					.from(s.lessons)
					.where(eq(s.lessons.id, c.req.param('id')))
					.limit(1);
				if (!lesson) return c.json({ error: 'not_found' }, 404);
				const body = c.req.valid('json');
				const [updated] = await db
					.update(s.lessons)
					.set(body)
					.where(eq(s.lessons.id, lesson.id))
					.returning();
				if (body.status === 'cancelled' && lesson.status === 'booked')
					await refundLesson(db, lesson);
				return c.json({ lesson: serializeLesson(updated) });
			}
		)
		.get('/admin/availability', async (c) => {
			const auth = c.get('auth' as never) as { user: { id: string } };
			const [teacher] = await db
				.select()
				.from(s.teachers)
				.where(eq(s.teachers.userId, auth.user.id))
				.limit(1);
			const target = teacher ?? (await db.select().from(s.teachers).limit(1))[0];
			if (!target) return c.json({ error: 'no_teacher' }, 404);
			const rows = await db
				.select()
				.from(s.availability)
				.where(eq(s.availability.teacherId, target.id))
				.orderBy(asc(s.availability.dayOfWeek));
			return c.json({ teacher: publicTeacher(target), availability: rows });
		})
		.put(
			'/admin/availability',
			zValidator(
				'json',
				z.object({
					days: z
						.array(
							z.object({
								dayOfWeek: z.number().int().min(0).max(6),
								startMin: z.number().int().min(0).max(1439),
								endMin: z.number().int().min(1).max(1440),
								isOpen: z.boolean()
							})
						)
						.length(7)
				})
			),
			async (c) => {
				const auth = c.get('auth' as never) as { user: { id: string } };
				const [teacher] = await db
					.select()
					.from(s.teachers)
					.where(eq(s.teachers.userId, auth.user.id))
					.limit(1);
				const target = teacher ?? (await db.select().from(s.teachers).limit(1))[0];
				if (!target) return c.json({ error: 'no_teacher' }, 404);
				for (const day of c.req.valid('json').days) {
					await db
						.update(s.availability)
						.set({ startMin: day.startMin, endMin: day.endMin, isOpen: day.isOpen })
						.where(
							and(
								eq(s.availability.teacherId, target.id),
								eq(s.availability.dayOfWeek, day.dayOfWeek)
							)
						);
				}
				return c.json({ ok: true });
			}
		);

	return app;
}
export type Api = ReturnType<typeof createApi>;
