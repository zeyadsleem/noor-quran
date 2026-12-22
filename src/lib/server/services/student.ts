import { asc, desc, eq } from 'drizzle-orm';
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
		.orderBy(asc(s.lessons.startsAt));
	if (rows.length) return rows;
	return db
		.select({ lesson: s.lessons, teacher: s.teachers })
		.from(s.lessons)
		.innerJoin(s.teachers, eq(s.lessons.teacherId, s.teachers.id))
		.where(eq(s.lessons.studentEmail, email))
		.orderBy(asc(s.lessons.startsAt));
}

export async function studentOverview(db: Db, userId: string, email: string) {
	const [lessons, subs, prog] = await Promise.all([
		studentLessons(db, userId, email),
		db
			.select({ sub: s.subscriptions, pkg: s.packages })
			.from(s.subscriptions)
			.innerJoin(s.packages, eq(s.subscriptions.packageId, s.packages.id))
			.where(eq(s.subscriptions.studentUserId, userId))
			.orderBy(desc(s.subscriptions.createdAt)),
		db
			.select()
			.from(s.progress)
			.where(eq(s.progress.studentUserId, userId))
			.orderBy(asc(s.progress.surahNumber))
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
}

export async function upsertProgress(db: Db, userId: string, body: ProgressInput) {
	const done = Math.min(body.ayahsDone, body.ayahsTotal);
	const [row] = await db
		.insert(s.progress)
		.values({ studentUserId: userId, ...body, ayahsDone: done, updatedAt: new Date() })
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
	return row;
}
