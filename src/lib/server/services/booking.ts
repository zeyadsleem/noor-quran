import { and, desc, eq, gte, lte, ne } from 'drizzle-orm';
import type { Db } from '../db';
import * as s from '../db/schema';
import { SITE } from '#lib/domain/catalog.ts';
import { generateSlots, slotDecision, zonedToUtc, remainingSessions } from '#lib/domain/booking.ts';
import { parseJson } from './serialize';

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
	packageId?: string | undefined;
	date: string;
	startMin: number;
	timezone: string;
	studentName: string;
	studentEmail: string;
	studentPhone: string;
	notes?: string | undefined;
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

/** Cancel a booked lesson and refund its reserved session (ownership checked by API). */
export async function cancelLesson(db: Db, lesson: s.Lesson) {
	await db.update(s.lessons).set({ status: 'cancelled' }).where(eq(s.lessons.id, lesson.id));
	await refundLesson(db, lesson);
}

export async function getLesson(db: Db, id: string) {
	const [lesson] = await db.select().from(s.lessons).where(eq(s.lessons.id, id)).limit(1);
	return lesson ?? null;
}

/** Reschedule keeping duration; returns an error code or the new start. */
export async function rescheduleLesson(
	db: Db,
	lesson: s.Lesson,
	date: string,
	startMin: number
): Promise<{ ok: true; startsAt: Date } | { ok: false; error: string; status: number }> {
	const duration = lesson.endsAt.getTime() - lesson.startsAt.getTime();
	const startsAt = zonedToUtc(date, startMin, SITE.timezone);
	const endsAt = new Date(startsAt.getTime() + duration);
	if (startsAt.getTime() < Date.now() + 15 * 60_000)
		return { ok: false, error: 'slot_in_past', status: 422 };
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
	if (!decision.ok) return { ok: false, error: decision.error, status: 409 };
	await db.update(s.lessons).set({ startsAt, endsAt }).where(eq(s.lessons.id, lesson.id));
	return { ok: true, startsAt };
}

/** Teacher/admin lesson update (status / meeting link), refunding on cancel. */
export async function adminUpdateLesson(
	db: Db,
	lesson: s.Lesson,
	body: { status?: 'booked' | 'completed' | 'cancelled' | 'no_show'; meetingLink?: string }
) {
	const [updated] = await db
		.update(s.lessons)
		.set(body)
		.where(eq(s.lessons.id, lesson.id))
		.returning();
	if (body.status === 'cancelled' && lesson.status === 'booked') await refundLesson(db, lesson);
	return updated;
}

/** Merged availability across candidate teachers for one date. */
export async function mergedAvailability(
	db: Db,
	input: {
		teacherId: string;
		track: string;
		mode: 'individual' | 'group';
		date: string;
		trial: boolean;
	}
): Promise<SlotOut[] | null> {
	const duration = input.trial ? SITE.trialDurationMin : SITE.lessonDurationMin;
	let teachers: s.Teacher[];
	if (input.teacherId === 'any') {
		const all = await db.select().from(s.teachers).where(eq(s.teachers.active, true));
		teachers = all.filter((t) => parseJson<string[]>(t.tracks, []).includes(input.track));
	} else {
		const [t] = await db
			.select()
			.from(s.teachers)
			.where(eq(s.teachers.id, input.teacherId))
			.limit(1);
		teachers = t ? [t] : [];
	}
	if (!teachers.length) return null;
	const perTeacher = await Promise.all(
		teachers.map((t) => availabilityFor(db, t, input.date, input.mode, input.track, duration))
	);
	const merged = new Map<number, SlotOut>();
	for (const slots of perTeacher)
		for (const slot of slots) {
			const prev = merged.get(slot.startMin);
			if (!prev || (slot.available && !prev.available)) merged.set(slot.startMin, slot);
		}
	return [...merged.values()].sort((a, b) => a.startMin - b.startMin);
}
