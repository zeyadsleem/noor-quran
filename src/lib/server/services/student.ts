import { and, asc, desc, eq, sql } from 'drizzle-orm';
import type { Db } from '../db';
import * as s from '../db/schema';
import { remainingSessions } from '#lib/domain/booking.ts';
import { serializeLesson } from './serialize';

export async function studentLessons(db: Db, userId: string, email: string) {
	const rows = await db
		.select({ lesson: s.lessons, teacher: s.teachers })
		.from(s.lessons)
		.innerJoin(s.teachers, eq(s.lessons.teacherId, s.teachers.id))
		.where(eq(s.lessons.studentUserId, userId))
		.orderBy(desc(s.lessons.startsAt))
		.limit(200);
	if (rows.length) return rows.reverse();
	return db
		.select({ lesson: s.lessons, teacher: s.teachers })
		.from(s.lessons)
		.innerJoin(s.teachers, eq(s.lessons.teacherId, s.teachers.id))
		.where(eq(s.lessons.studentEmail, email))
		.orderBy(desc(s.lessons.startsAt))
		.limit(200)
		.then((r) => r.reverse());
}

export async function studentOverview(db: Db, userId: string, email: string) {
	const [lessons, subs, prog] = await Promise.all([
		studentLessons(db, userId, email),
		db
			.select({ sub: s.subscriptions, pkg: s.packages })
			.from(s.subscriptions)
			.innerJoin(s.packages, eq(s.subscriptions.packageId, s.packages.id))
			.where(eq(s.subscriptions.studentUserId, userId))
			.orderBy(desc(s.subscriptions.createdAt))
			.limit(50),
		db
			.select()
			.from(s.progress)
			.where(eq(s.progress.studentUserId, userId))
			.orderBy(asc(s.progress.surahNumber))
			.limit(114)
	]);
	return {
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
	};
}

export interface ProgressInput {
	surahNumber: number;
	surahAr: string;
	surahEn: string;
	ayahsTotal: number;
	ayahsDone: number;
	status: 'in_progress' | 'memorized' | 'revising';
	/** Version the client read (0 = no row yet). Required: an absent
	 * expected version would silently disable the CAS guard. */
	expectedVersion: number;
}

export type ProgressResult =
	| { ok: true; progress: typeof s.progress.$inferSelect }
	| { ok: false; error: 'stale_version'; currentVersion: number };

/**
 * CAS progress save: the version check lives inside the upsert
 * statement (`setWhere`), so a stale tab cannot move progress
 * backwards over a newer save. A lost-response replay of the exact
 * same values at expectedVersion+1 returns success with no second
 * effect; anything else stale is a 409 for the client to refresh.
 */
export async function upsertProgress(
	db: Db,
	userId: string,
	body: ProgressInput
): Promise<ProgressResult> {
	const done = Math.min(body.ayahsDone, body.ayahsTotal);
	const { expectedVersion } = body;
	// One statement: insert only when the client expected no row
	// (expectedVersion 0); otherwise the conflict-update is guarded by
	// the exact version read. No read-then-write window.
	const rows = await db.all<typeof s.progress.$inferSelect>(sql`
		INSERT INTO progress
			(id, student_user_id, surah_number, surah_ar, surah_en,
			 ayahs_total, ayahs_done, status, version, updated_at)
		SELECT ${crypto.randomUUID()}, ${userId}, ${body.surahNumber},
			${body.surahAr}, ${body.surahEn}, ${body.ayahsTotal}, ${done},
			${body.status}, 1, ${Date.now()}
		WHERE ${expectedVersion} = 0
			OR EXISTS (SELECT 1 FROM progress
				WHERE student_user_id = ${userId} AND surah_number = ${body.surahNumber})
		ON CONFLICT(student_user_id, surah_number) DO UPDATE SET
			ayahs_done = excluded.ayahs_done,
			ayahs_total = excluded.ayahs_total,
			status = excluded.status,
			surah_ar = excluded.surah_ar,
			surah_en = excluded.surah_en,
			version = progress.version + 1,
			updated_at = excluded.updated_at
		WHERE progress.version = ${expectedVersion}
		RETURNING *`);
	// Raw rows carry DB column values; normalize the timestamp column.
	const raw = rows[0] as unknown as Record<string, unknown> | undefined;
	const row = raw
		? ({
				id: raw.id,
				studentUserId: raw.student_user_id,
				surahNumber: raw.surah_number,
				surahAr: raw.surah_ar,
				surahEn: raw.surah_en,
				ayahsTotal: raw.ayahs_total,
				ayahsDone: raw.ayahs_done,
				status: raw.status,
				version: raw.version,
				updatedAt: new Date(raw.updated_at as number)
			} as typeof s.progress.$inferSelect)
		: undefined;
	if (row) return { ok: true, progress: row };
	const [current] = await db
		.select()
		.from(s.progress)
		.where(and(eq(s.progress.studentUserId, userId), eq(s.progress.surahNumber, body.surahNumber)))
		.limit(1);
	if (
		current &&
		current.version === expectedVersion + 1 &&
		current.ayahsDone === done &&
		current.ayahsTotal === body.ayahsTotal &&
		current.status === body.status
	)
		return { ok: true, progress: current };
	return { ok: false, error: 'stale_version', currentVersion: current?.version ?? 0 };
}
