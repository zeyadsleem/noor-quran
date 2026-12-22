import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { getDb } from './db';
import { getAuth } from './auth';
import { SITE } from '#lib/domain/catalog.ts';
import { ensureProfile } from './services/profile';
import { serializeLesson } from './services/serialize';
import { createContactMessage, listPackages, listTeachers } from './services/catalog';
import {
	adminUpdateLesson,
	cancelLesson,
	createBooking,
	getLesson,
	mergedAvailability,
	rescheduleLesson
} from './services/booking';
import { studentOverview, upsertProgress } from './services/student';
import { adminOverview, getAvailability, putAvailability } from './services/admin';

/**
 * API layer (top): HTTP, validation, auth only.
 * All business/DB work lives in services/*, which depend on domain + db.
 * Domain (src/lib/domain) imports nothing outside itself.
 */
const trackEnum = z.enum(['hifz', 'tajweed', 'qaida', 'arabic']);
const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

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
		.use('*', async (c, next) => {
			await next();
			// Authenticated/dynamic API responses are never shared-cached.
			c.header('Cache-Control', 'no-store');
			c.header('X-Request-Id', crypto.randomUUID());
		})
		.get('/health', (c) =>
			c.json({ ok: true, service: 'noor-api', time: new Date().toISOString() })
		)

		/* ---------- Public ---------- */
		.get(
			'/teachers',
			zValidator(
				'query',
				z.object({ track: z.string().optional(), language: z.string().optional() })
			),
			async (c) => c.json({ teachers: await listTeachers(db, c.req.valid('query')) })
		)
		.get('/packages', async (c) => c.json({ packages: await listPackages(db) }))
		.get(
			'/availability',
			zValidator(
				'query',
				z.object({
					teacherId: z.string().min(1),
					track: trackEnum,
					mode: z.enum(['individual', 'group']).default('individual'),
					date: dateStr,
					trial: z.string().optional()
				})
			),
			async (c) => {
				const q = c.req.valid('query');
				const slots = await mergedAvailability(db, { ...q, trial: q.trial === '1' });
				if (!slots) return c.json({ error: 'teacher_not_found' }, 404);
				return c.json({ date: q.date, timezone: SITE.timezone, slots });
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
					date: dateStr,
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
				await createContactMessage(db, c.req.valid('json'));
				return c.json({ ok: true }, 201);
			}
		)

		/* ---------- Student ---------- */
		.get('/me', async (c) => {
			const auth = await sessionUser(c.req.raw.headers);
			if (!auth) return c.json({ error: 'unauthorized' }, 401);
			const overview = await studentOverview(db, auth.user.id, auth.user.email);
			return c.json({
				user: { id: auth.user.id, name: auth.user.name, email: auth.user.email },
				profile: auth.profile,
				...overview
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
				return c.json({ progress: await upsertProgress(db, auth.user.id, c.req.valid('json')) });
			}
		)
		.patch('/lessons/:id/cancel', async (c) => {
			const auth = await sessionUser(c.req.raw.headers);
			if (!auth) return c.json({ error: 'unauthorized' }, 401);
			const lesson = await getLesson(db, c.req.param('id'));
			if (!lesson) return c.json({ error: 'not_found' }, 404);
			const isOwner =
				lesson.studentUserId === auth.user.id || lesson.studentEmail === auth.user.email;
			if (!isOwner && auth.profile.role === 'student') return c.json({ error: 'forbidden' }, 403);
			if (lesson.status !== 'booked') return c.json({ error: 'not_cancellable' }, 422);
			await cancelLesson(db, lesson);
			return c.json({ id: lesson.id, status: 'cancelled' });
		})
		.patch(
			'/lessons/:id/reschedule',
			zValidator('json', z.object({ date: dateStr, startMin: z.number().int().min(0).max(1439) })),
			async (c) => {
				const auth = await sessionUser(c.req.raw.headers);
				if (!auth) return c.json({ error: 'unauthorized' }, 401);
				const lesson = await getLesson(db, c.req.param('id'));
				if (!lesson) return c.json({ error: 'not_found' }, 404);
				const isOwner =
					lesson.studentUserId === auth.user.id || lesson.studentEmail === auth.user.email;
				if (!isOwner && auth.profile.role === 'student') return c.json({ error: 'forbidden' }, 403);
				if (lesson.status !== 'booked') return c.json({ error: 'not_reschedulable' }, 422);
				const { date, startMin } = c.req.valid('json');
				const result = await rescheduleLesson(db, lesson, date, startMin);
				if (!result.ok) return c.json({ error: result.error }, result.status as 409);
				return c.json({ id: lesson.id, startsAt: result.startsAt.toISOString() });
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
		.get('/admin/overview', async (c) => c.json(await adminOverview(db)))
		.patch(
			'/admin/lessons/:id',
			zValidator(
				'json',
				z.object({
					status: z.enum(['booked', 'completed', 'cancelled', 'no_show']).optional(),
					// Meeting links are rendered as hrefs: https only, fail closed.
					meetingLink: z
						.string()
						.max(300)
						.refine((v) => v === '' || v.startsWith('https://'), 'https_required')
						.optional()
				})
			),
			async (c) => {
				const lesson = await getLesson(db, c.req.param('id'));
				if (!lesson) return c.json({ error: 'not_found' }, 404);
				const updated = await adminUpdateLesson(db, lesson, c.req.valid('json'));
				return c.json({ lesson: serializeLesson(updated) });
			}
		)
		.get('/admin/availability', async (c) => {
			const auth = c.get('auth' as never) as { user: { id: string } };
			const result = await getAvailability(db, auth.user.id);
			if (!result) return c.json({ error: 'no_teacher' }, 404);
			return c.json(result);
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
						.refine((days) => days.every((d) => d.endMin > d.startMin), 'invalid_window')
				})
			),
			async (c) => {
				const auth = c.get('auth' as never) as { user: { id: string } };
				const ok = await putAvailability(db, auth.user.id, c.req.valid('json').days);
				if (!ok) return c.json({ error: 'no_teacher' }, 404);
				return c.json({ ok: true });
			}
		);

	return app;
}
export type Api = ReturnType<typeof createApi>;
