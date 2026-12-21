import { redirect } from '@sveltejs/kit';
import { asc, desc, eq } from 'drizzle-orm';
import { getDb } from './db';
import * as s from './db/schema';
import { ensureProfile, serializeLesson, studentLessons } from './domain';
import { remainingSessions } from '#lib/shared/booking.ts';

/** Shared student dashboard load (overview / lessons / progress). */
export async function loadStudent(locals: App.Locals, platform?: App.Platform | null) {
	if (!locals.user) redirect(302, '/login');
	const db = getDb(platform);
	const profile = await ensureProfile(db, locals.user.id);
	if (profile.role !== 'student') redirect(302, '/teacher');
	const [lessons, subs, prog] = await Promise.all([
		studentLessons(db, locals.user.id, locals.user.email),
		db
			.select({ sub: s.subscriptions, pkg: s.packages })
			.from(s.subscriptions)
			.innerJoin(s.packages, eq(s.subscriptions.packageId, s.packages.id))
			.where(eq(s.subscriptions.studentUserId, locals.user.id))
			.orderBy(desc(s.subscriptions.createdAt)),
		db
			.select()
			.from(s.progress)
			.where(eq(s.progress.studentUserId, locals.user.id))
			.orderBy(asc(s.progress.surahNumber))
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

export async function loadAdmin(locals: App.Locals, platform?: App.Platform | null) {
	if (!locals.user) redirect(302, '/login');
	const userId = locals.user.id;
	const db = getDb(platform);
	const profile = await ensureProfile(db, userId);
	if (profile.role === 'student') redirect(302, '/dashboard');
	const [allLessons, subs, teachers, outboxRows, availabilityRows] = await Promise.all([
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
		db.select().from(s.outbox).orderBy(desc(s.outbox.createdAt)).limit(30),
		db.select().from(s.availability).orderBy(asc(s.availability.dayOfWeek))
	]);
	const myTeacher = teachers.find((t) => t.userId === userId) ?? teachers[0];
	const students = new Map<
		string,
		{
			name: string;
			email: string;
			phone: string;
			lessons: number;
			upcoming: number;
			completed: number;
		}
	>();
	for (const { lesson } of allLessons) {
		const cur = students.get(lesson.studentEmail) ?? {
			name: lesson.studentName,
			email: lesson.studentEmail,
			phone: lesson.studentPhone,
			lessons: 0,
			upcoming: 0,
			completed: 0
		};
		cur.lessons++;
		if (lesson.status === 'booked' && lesson.startsAt > new Date()) cur.upcoming++;
		if (lesson.status === 'completed') cur.completed++;
		students.set(lesson.studentEmail, cur);
	}
	const now = new Date();
	return {
		profile,
		myTeacher: myTeacher
			? { id: myTeacher.id, nameAr: myTeacher.nameAr, nameEn: myTeacher.nameEn }
			: null,
		availability: availabilityRows.filter((a) => a.teacherId === myTeacher?.id),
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
			students: students.size,
			upcoming: allLessons.filter((r) => r.lesson.status === 'booked' && r.lesson.startsAt >= now)
				.length,
			completed: allLessons.filter((r) => r.lesson.status === 'completed').length,
			trials: allLessons.filter((r) => r.lesson.isTrial).length,
			activeSubscriptions: subs.filter((r) => r.sub.status === 'active').length
		}
	};
}
