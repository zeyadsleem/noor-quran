import { asc, desc, eq, sql } from 'drizzle-orm';
import type { Db } from '../db';
import * as s from '../db/schema';
import { remainingSessions } from '#lib/domain/booking.ts';
import { ensureProfile } from './profile';
import { serializeLesson } from './serialize';
import { studentLessons } from './student';

/** Shared student dashboard load (overview / lessons / progress). */
export async function studentDashboard(db: Db, user: { id: string; email: string }) {
	const profile = await ensureProfile(db, user.id);
	const [lessons, subs, prog] = await Promise.all([
		studentLessons(db, user.id, user.email),
		db
			.select({ sub: s.subscriptions, pkg: s.packages })
			.from(s.subscriptions)
			.innerJoin(s.packages, eq(s.subscriptions.packageId, s.packages.id))
			.where(eq(s.subscriptions.studentUserId, user.id))
			.orderBy(desc(s.subscriptions.createdAt))
			.limit(50),
		db
			.select()
			.from(s.progress)
			.where(eq(s.progress.studentUserId, user.id))
			.orderBy(asc(s.progress.surahNumber))
			.limit(114)
	]);
	return {
		profile,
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
		progress: prog.map((p) => ({ ...p, updatedAt: p.updatedAt.toISOString() }))
	};
}

export async function adminDashboard(db: Db, userId: string) {
	const profile = await ensureProfile(db, userId);
	const nowMs = Date.now();
	// Bounded lists + SQL aggregates (2026-12-25 audit: every lesson and
	// subscription was loaded on each dashboard hit).
	const [lessonRows, subs, teachers, outboxRows, availabilityRows, statRows, studentRows] =
		await Promise.all([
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
			db.select().from(s.availability).orderBy(asc(s.availability.dayOfWeek)).limit(70),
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
			db.all<{
				name: string;
				email: string;
				phone: string;
				lessons: number;
				upcoming: number;
				completed: number;
			}>(sql`
				SELECT MAX(student_name) AS name, student_email AS email,
					MAX(student_phone) AS phone, COUNT(*) AS lessons,
					SUM(CASE WHEN status = 'booked' AND starts_at > ${nowMs} THEN 1 ELSE 0 END)
						AS upcoming,
					SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed
				FROM lessons
				GROUP BY student_email
				ORDER BY lessons DESC
				LIMIT 500`)
		]);
	const myTeacher = teachers.find((t) => t.userId === userId) ?? teachers[0];
	const stats = statRows[0] ?? {
		students: 0,
		upcoming: 0,
		completed: 0,
		trials: 0,
		active_subs: 0
	};
	return {
		profile,
		myTeacher: myTeacher
			? {
					id: myTeacher.id,
					nameAr: myTeacher.nameAr,
					nameEn: myTeacher.nameEn,
					availabilityVersion: myTeacher.availabilityVersion
				}
			: null,
		availability: availabilityRows.filter((a) => a.teacherId === myTeacher?.id),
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
			status: r.sub.status
		})),
		outbox: outboxRows.map((o) => ({
			id: o.id,
			channel: o.channel,
			recipient: o.recipient,
			body: o.body,
			status: o.status,
			scheduledFor: o.scheduledFor.toISOString()
		})),
		stats: {
			teachers: teachers.length,
			students: stats.students,
			upcoming: stats.upcoming,
			completed: stats.completed,
			trials: stats.trials,
			activeSubscriptions: stats.active_subs
		}
	};
}
