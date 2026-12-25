import { asc, desc, eq, sql } from 'drizzle-orm';
import type { Db } from '../db';
import * as s from '../db/schema';
import { remainingSessions } from '#lib/domain/booking.ts';
import { publicTeacher, serializeLesson } from './serialize';

/**
 * Teacher/admin reads + availability editor (services depend on domain + db).
 * Lists are bounded (2026-12-25 audit: unbounded lessons/subscriptions);
 * headline stats and the student rollup are SQL aggregates over the full
 * table, so bounding the page never falsifies the numbers.
 */
export async function adminOverview(db: Db) {
	const nowMs = Date.now();
	const [lessonRows, subs, teachers, outboxRows, statRows, studentRows] = await Promise.all([
		db
			.select({ lesson: s.lessons, teacher: s.teachers })
			.from(s.lessons)
			.innerJoin(s.teachers, eq(s.lessons.teacherId, s.teachers.id))
			.orderBy(desc(s.lessons.startsAt))
			.limit(500),
		db
			.select({ sub: s.subscriptions, pkg: s.packages })
			.from(s.subscriptions)
			.innerJoin(s.packages, eq(s.subscriptions.packageId, s.packages.id))
			.orderBy(desc(s.subscriptions.createdAt))
			.limit(200),
		db.select().from(s.teachers).where(eq(s.teachers.active, true)).limit(10),
		db.select().from(s.outbox).orderBy(desc(s.outbox.createdAt)).limit(30),
		db.all<{
			students: number;
			upcoming: number;
			completed: number;
			trials: number;
			active_subs: number;
		}>(sql`
			SELECT
				(SELECT COUNT(DISTINCT student_email) FROM lessons) AS students,
				(SELECT COUNT(*) FROM lessons
					WHERE status = 'booked' AND starts_at >= ${nowMs}) AS upcoming,
				(SELECT COUNT(*) FROM lessons WHERE status = 'completed') AS completed,
				(SELECT COUNT(*) FROM lessons WHERE is_trial = 1) AS trials,
				(SELECT COUNT(*) FROM subscriptions WHERE status = 'active') AS active_subs`),
		db.all<{ name: string; email: string; lessons: number; upcoming: number }>(sql`
			SELECT MAX(student_name) AS name, student_email AS email,
				COUNT(*) AS lessons,
				SUM(CASE WHEN status = 'booked' AND starts_at > ${nowMs} THEN 1 ELSE 0 END)
					AS upcoming
			FROM lessons
			GROUP BY student_email
			ORDER BY lessons DESC
			LIMIT 500`)
	]);
	const stats = statRows[0] ?? {
		students: 0,
		upcoming: 0,
		completed: 0,
		trials: 0,
		active_subs: 0
	};
	return {
		stats: {
			teachers: teachers.length,
			students: stats.students,
			upcoming: stats.upcoming,
			completed: stats.completed,
			trials: stats.trials,
			activeSubscriptions: stats.active_subs
		},
		lessons: lessonRows.reverse().map((r) => serializeLesson(r.lesson, r.teacher)),
		students: studentRows,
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
	};
}

async function targetTeacher(db: Db, userId: string) {
	const [teacher] = await db
		.select()
		.from(s.teachers)
		.where(eq(s.teachers.userId, userId))
		.limit(1);
	return teacher ?? (await db.select().from(s.teachers).limit(1))[0] ?? null;
}

export async function getAvailability(db: Db, userId: string) {
	const target = await targetTeacher(db, userId);
	if (!target) return null;
	const rows = await db
		.select()
		.from(s.availability)
		.where(eq(s.availability.teacherId, target.id))
		.orderBy(asc(s.availability.dayOfWeek));
	return {
		teacher: publicTeacher(target),
		availability: rows,
		version: target.availabilityVersion
	};
}

export interface AvailabilityDay {
	dayOfWeek: number;
	startMin: number;
	endMin: number;
	isOpen: boolean;
}

export type PutAvailabilityResult =
	| { ok: true; version: number }
	| { ok: false; error: 'no_teacher' | 'stale_version'; currentVersion?: number };

/**
 * CAS availability save. Every day upsert AND the version bump are
 * guarded by `availability_version = expectedVersion` inside the same
 * atomic batch (bump last), so a stale tab's save writes nothing at
 * all instead of wiping a newer schedule day-by-day. The bump is also
 * what in-flight booking claims are checked against. A lost-response
 * replay (same days already stored at expectedVersion+1) succeeds
 * without a second bump.
 */
export async function putAvailability(
	db: Db,
	userId: string,
	days: AvailabilityDay[],
	expectedVersion: number
): Promise<PutAvailabilityResult> {
	const target = await targetTeacher(db, userId);
	if (!target) return { ok: false, error: 'no_teacher' };
	// Ensure all seven day rows exist first (seed defaults, never the
	// caller's payload) so the CAS batch below is pure guarded UPDATEs —
	// raw statements do not batch reliably on D1.
	const existing = await db
		.select({ dayOfWeek: s.availability.dayOfWeek })
		.from(s.availability)
		.where(eq(s.availability.teacherId, target.id));
	const have = new Set(existing.map((r) => r.dayOfWeek));
	const missing = [0, 1, 2, 3, 4, 5, 6].filter((d) => !have.has(d));
	if (missing.length)
		await db
			.insert(s.availability)
			.values(
				missing.map((dayOfWeek) => ({
					teacherId: target.id,
					dayOfWeek,
					startMin: 9 * 60,
					endMin: 21 * 60,
					isOpen: dayOfWeek !== 5
				}))
			)
			.onConflictDoNothing();
	const guard = sql`EXISTS (SELECT 1 FROM teachers
		WHERE id = ${target.id} AND availability_version = ${expectedVersion})`;
	const upserts = days.map((day) =>
		db
			.update(s.availability)
			.set({ startMin: day.startMin, endMin: day.endMin, isOpen: day.isOpen })
			.where(
				sql`${s.availability.teacherId} = ${target.id}
					AND ${s.availability.dayOfWeek} = ${day.dayOfWeek}
					AND ${guard}`
			)
	);
	const bump = db
		.update(s.teachers)
		.set({ availabilityVersion: sql`${s.teachers.availabilityVersion} + 1` })
		.where(
			sql`${s.teachers.id} = ${target.id}
				AND ${s.teachers.availabilityVersion} = ${expectedVersion}`
		)
		.returning({ version: s.teachers.availabilityVersion });
	const results = await db.batch([...upserts, bump] as unknown as Parameters<Db['batch']>[0]);
	const bumped = results[results.length - 1] as Array<{ version: number }>;
	if (bumped.length) return { ok: true, version: bumped[0].version };

	// Stale or lost-response replay: succeed only if the stored
	// schedule already equals this exact payload at expectedVersion+1.
	const current = await getAvailability(db, userId);
	if (
		current &&
		current.version === expectedVersion + 1 &&
		current.availability.length === days.length &&
		days.every((day) => {
			const row = current.availability.find((a) => a.dayOfWeek === day.dayOfWeek);
			return (
				row &&
				row.startMin === day.startMin &&
				row.endMin === day.endMin &&
				row.isOpen === day.isOpen
			);
		})
	)
		return { ok: true, version: current.version };
	return { ok: false, error: 'stale_version', currentVersion: current?.version };
}
