import { asc, desc, eq, sql } from 'drizzle-orm';
import type { Db } from '../db';
import * as s from '../db/schema';
import { remainingSessions } from '#lib/domain/booking.ts';
import { publicTeacher, serializeLesson } from './serialize';

/** Teacher/admin reads + availability editor (services depend on domain + db). */
export async function adminOverview(db: Db) {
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
	return {
		stats: {
			teachers: teachers.length,
			students: students.size,
			upcoming: allLessons.filter((r) => r.lesson.status === 'booked' && r.lesson.startsAt >= now)
				.length,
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
	return { teacher: publicTeacher(target), availability: rows };
}

export interface AvailabilityDay {
	dayOfWeek: number;
	startMin: number;
	endMin: number;
	isOpen: boolean;
}

export async function putAvailability(db: Db, userId: string, days: AvailabilityDay[]) {
	const target = await targetTeacher(db, userId);
	if (!target) return false;
	// One atomic batch: all seven days plus the availability version bump
	// that in-flight booking claims are checked against. A concurrent
	// save can no longer interleave day-by-day into a mixed schedule.
	const upserts = days.map((day) =>
		db
			.insert(s.availability)
			.values({
				teacherId: target.id,
				dayOfWeek: day.dayOfWeek,
				startMin: day.startMin,
				endMin: day.endMin,
				isOpen: day.isOpen
			})
			.onConflictDoUpdate({
				target: [s.availability.teacherId, s.availability.dayOfWeek],
				set: { startMin: day.startMin, endMin: day.endMin, isOpen: day.isOpen }
			})
	);
	const bump = db
		.update(s.teachers)
		.set({ availabilityVersion: sql`${s.teachers.availabilityVersion} + 1` })
		.where(eq(s.teachers.id, target.id));
	await db.batch([...upserts, bump] as unknown as Parameters<Db['batch']>[0]);
	return true;
}
