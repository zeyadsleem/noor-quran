import { and, asc, desc, eq, gte, lte, ne } from 'drizzle-orm';
import type { Db } from './db';
import * as s from './db/schema';
import { SITE } from '#lib/config.ts';
import { generateSlots, slotDecision, zonedToUtc, remainingSessions } from '#lib/shared/booking.ts';

export const parseJson = <T>(v: string, fallback: T): T => {
	try {
		return JSON.parse(v) as T;
	} catch {
		return fallback;
	}
};

export function publicTeacher(t: s.Teacher) {
	return {
		id: t.id,
		slug: t.slug,
		nameAr: t.nameAr,
		nameEn: t.nameEn,
		titleAr: t.titleAr,
		titleEn: t.titleEn,
		bioAr: t.bioAr,
		bioEn: t.bioEn,
		tracks: parseJson<string[]>(t.tracks, []),
		languages: parseJson<string[]>(t.languages, []),
		rating: t.rating,
		reviewsCount: t.reviewsCount,
		yearsExp: t.yearsExp,
		studentsCount: t.studentsCount,
		timezone: t.timezone,
		color: t.color,
		availabilityAr: t.availabilityAr,
		availabilityEn: t.availabilityEn
	};
}

export async function getProfile(db: Db, userId: string) {
	const [p] = await db.select().from(s.profiles).where(eq(s.profiles.userId, userId)).limit(1);
	return p ?? null;
}

/** Ensure a profile row exists (new signups default to student). */
export async function ensureProfile(db: Db, userId: string) {
	const existing = await getProfile(db, userId);
	if (existing) return existing;
	const [created] = await db.insert(s.profiles).values({ userId, role: 'student' }).returning();
	return created;
}

async function teacherWindows(db: Db, teacherId: string) {
	const rows = await db
		.select()
		.from(s.availability)
		.where(eq(s.availability.teacherId, teacherId));
	return rows.map((r) => ({
		dayOfWeek: r.dayOfWeek,
		startMin: r.startMin,
		endMin: r.endMin,
		isOpen: r.isOpen
	}));
}

async function lessonsAround(db: Db, teacherId: string, from: Date, to: Date) {
	return db
		.select()
		.from(s.lessons)
		.where(
			and(
				eq(s.lessons.teacherId, teacherId),
				ne(s.lessons.status, 'cancelled'),
				gte(s.lessons.startsAt, new Date(from.getTime() - 3 * 3600_000)),
				lte(s.lessons.startsAt, to)
			)
		);
}

export interface SlotOut {
	startMin: number;
	label: string;
	startsAt: string;
	available: boolean;
	seatsLeft: number;
}

/** Slots for one teacher on a date (teacher-local wall clock = Africa/Cairo). */
export async function availabilityFor(
	db: Db,
	teacher: s.Teacher,
	date: string,
	mode: 'individual' | 'group',
	track: string,
	durationMin: number
): Promise<SlotOut[]> {
	const windows = await teacherWindows(db, teacher.id);
	const dayStart = zonedToUtc(date, 0, teacher.timezone);
	const busy = await lessonsAround(
		db,
		teacher.id,
		dayStart,
		new Date(dayStart.getTime() + 36 * 3600_000)
	);
	const base = generateSlots({
		date,
		windows,
		durationMin,
		stepMin: 60,
		timeZone: teacher.timezone,
		busy: []
	});
	return base.map((slot) => {
		const decision = slotDecision(
			slot.startsAt,
			slot.endsAt,
			mode,
			track,
			busy,
			SITE.groupCapacity
		);
		const past = !slot.available; // generateSlots already applied lead time
		return {
			startMin: slot.startMin,
			label: slot.label,
			startsAt: slot.startsAt.toISOString(),
			available: !past && decision.ok,
			seatsLeft: decision.ok ? decision.seatsLeft : 0
		};
	});
}

export interface BookingInput {
	track: string;
	teacherId?: string;
	mode: 'individual' | 'group';
	isTrial: boolean;
	packageId?: string;
	date: string;
	startMin: number;
	timezone: string;
	studentName: string;
	studentEmail: string;
	studentPhone: string;
	notes?: string;
	studentUserId?: string | null;
}

export type BookingResult =
	| { ok: true; lesson: s.Lesson; teacher: s.Teacher; remaining: number | null }
	| { ok: false; error: string; status: number };

export async function createBooking(db: Db, input: BookingInput): Promise<BookingResult> {
	const durationMin = input.isTrial ? SITE.trialDurationMin : SITE.lessonDurationMin;
	let pkg: s.Package | null = null;
	if (!input.isTrial && input.packageId) {
		const [p] = await db
			.select()
			.from(s.packages)
			.where(eq(s.packages.id, input.packageId))
			.limit(1);
		if (!p || !p.active) return { ok: false, error: 'package_not_found', status: 404 };
		pkg = p;
	}

	// Candidate teachers: chosen one, or any active teacher for the track.
	let candidates: s.Teacher[];
	if (input.teacherId && input.teacherId !== 'any') {
		const [t] = await db
			.select()
			.from(s.teachers)
			.where(and(eq(s.teachers.id, input.teacherId), eq(s.teachers.active, true)))
			.limit(1);
		if (!t) return { ok: false, error: 'teacher_not_found', status: 404 };
		candidates = [t];
	} else {
		const all = await db.select().from(s.teachers).where(eq(s.teachers.active, true));
		candidates = all.filter((t) => parseJson<string[]>(t.tracks, []).includes(input.track));
		if (!candidates.length) return { ok: false, error: 'no_teacher', status: 404 };
	}

	let lastError = 'slot_taken';
	for (const teacher of candidates) {
		const startsAt = zonedToUtc(input.date, input.startMin, teacher.timezone);
		const endsAt = new Date(startsAt.getTime() + durationMin * 60_000);
		if (startsAt.getTime() < Date.now() + 15 * 60_000) {
			return { ok: false, error: 'slot_in_past', status: 422 };
		}
		const busy = await lessonsAround(db, teacher.id, startsAt, endsAt);
		const decision = slotDecision(
			startsAt,
			endsAt,
			input.mode,
			input.track,
			busy,
			SITE.groupCapacity
		);
		if (!decision.ok) {
			lastError = decision.error;
			continue;
		}

		// Package balance: reuse an active subscription with balance, else
		// start one from the chosen package (simulated purchase). Reserve 1.
		let subscriptionId: string | null = null;
		let remaining: number | null = null;
		if (pkg) {
			const subs = await db
				.select()
				.from(s.subscriptions)
				.where(
					and(
						eq(s.subscriptions.packageId, pkg.id),
						input.studentUserId
							? eq(s.subscriptions.studentUserId, input.studentUserId)
							: eq(s.subscriptions.studentEmail, input.studentEmail)
					)
				)
				.orderBy(desc(s.subscriptions.createdAt));
			let sub = subs.find(
				(x) => x.status === 'active' && remainingSessions(x.totalSessions, x.usedSessions) > 0
			);
			if (!sub) {
				[sub] = await db
					.insert(s.subscriptions)
					.values({
						studentUserId: input.studentUserId ?? null,
						studentName: input.studentName,
						studentEmail: input.studentEmail,
						packageId: pkg.id,
						totalSessions: pkg.sessions,
						usedSessions: 0
					})
					.returning();
			}
			const used = sub.usedSessions + 1;
			await db
				.update(s.subscriptions)
				.set({ usedSessions: used, status: used >= sub.totalSessions ? 'exhausted' : 'active' })
				.where(eq(s.subscriptions.id, sub.id));
			subscriptionId = sub.id;
			remaining = remainingSessions(sub.totalSessions, used);
		}

		const referenceCode = `NUR-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
		const [lesson] = await db
			.insert(s.lessons)
			.values({
				referenceCode,
				teacherId: teacher.id,
				studentUserId: input.studentUserId ?? null,
				studentName: input.studentName,
				studentEmail: input.studentEmail,
				studentPhone: input.studentPhone,
				track: input.track,
				mode: input.mode,
				isTrial: input.isTrial,
				packageId: pkg?.id ?? null,
				subscriptionId,
				startsAt,
				endsAt,
				timezone: input.timezone,
				status: 'booked',
				meetingLink: 'https://meet.example.com/noor-class',
				capacity: input.mode === 'group' ? SITE.groupCapacity : 1,
				notes: input.notes ?? ''
			})
			.returning();

		// Simulated reminders (webhook-ready outbox).
		await db.insert(s.outbox).values([
			{
				lessonId: lesson.id,
				channel: 'whatsapp',
				recipient: input.studentPhone || input.studentEmail,
				body: `أهلًا ${input.studentName}، تم تأكيد حجزك في نور (${referenceCode}). سنذكّرك قبل الحصة.`,
				status: 'simulated',
				scheduledFor: new Date()
			},
			{
				lessonId: lesson.id,
				channel: 'email',
				recipient: input.studentEmail,
				body: `Reminder: your Noor lesson ${referenceCode} starts soon. Join: ${lesson.meetingLink}`,
				status: 'simulated',
				scheduledFor: new Date(startsAt.getTime() - 3600_000)
			}
		]);
		return { ok: true, lesson, teacher, remaining };
	}
	return { ok: false, error: lastError, status: 409 };
}

/** Refund one reserved session when a booked lesson is cancelled. */
export async function refundLesson(db: Db, lesson: s.Lesson) {
	if (!lesson.subscriptionId) return;
	const [sub] = await db
		.select()
		.from(s.subscriptions)
		.where(eq(s.subscriptions.id, lesson.subscriptionId))
		.limit(1);
	if (!sub) return;
	const used = Math.max(0, sub.usedSessions - 1);
	await db
		.update(s.subscriptions)
		.set({ usedSessions: used, status: 'active' })
		.where(eq(s.subscriptions.id, sub.id));
}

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

export const serializeLesson = (l: s.Lesson, teacher?: s.Teacher) => ({
	id: l.id,
	referenceCode: l.referenceCode,
	track: l.track,
	mode: l.mode,
	isTrial: l.isTrial,
	status: l.status,
	startsAt: l.startsAt.toISOString(),
	endsAt: l.endsAt.toISOString(),
	timezone: l.timezone,
	meetingLink: l.meetingLink,
	capacity: l.capacity,
	studentName: l.studentName,
	studentEmail: l.studentEmail,
	studentPhone: l.studentPhone,
	notes: l.notes,
	teacherId: l.teacherId,
	teacherNameAr: teacher?.nameAr ?? '',
	teacherNameEn: teacher?.nameEn ?? '',
	teacherColor: teacher?.color ?? '#0f766e'
});
