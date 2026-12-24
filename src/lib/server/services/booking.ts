import { and, desc, eq, gte, lte, ne, sql } from 'drizzle-orm';
import type { Db } from '../db';
import * as s from '../db/schema';
import { SITE } from '#lib/domain/catalog.ts';
import {
	dayOfWeek,
	generateSlots,
	slotDecision,
	zonedToUtc,
	remainingSessions
} from '#lib/domain/booking.ts';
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
	/** Client-generated per booking attempt; replay returns the original. */
	idempotencyKey?: string | undefined;
}

export type BookingResult =
	| { ok: true; lesson: s.Lesson; teacher: s.Teacher; remaining: number | null }
	| { ok: false; error: string; status: number };

const errText = (e: unknown) => String((e as { message?: string })?.message ?? e);
const isUnique = (e: unknown) => /unique constraint/i.test(errText(e));

/** Is [startMin, startMin+duration) inside an open window that day? */
async function insideAvailability(
	db: Db,
	teacherId: string,
	date: string,
	startMin: number,
	durationMin: number
) {
	const windows = await teacherWindows(db, teacherId);
	const dow = dayOfWeek(date);
	return windows.some(
		(w) =>
			w.isOpen &&
			w.dayOfWeek === dow &&
			startMin >= w.startMin &&
			startMin + durationMin <= w.endMin
	);
}

async function lessonByIdempotency(db: Db, email: string, key: string) {
	const [lesson] = await db
		.select()
		.from(s.lessons)
		.where(and(eq(s.lessons.studentEmail, email), eq(s.lessons.idempotencyKey, key)))
		.limit(1);
	return lesson ?? null;
}

async function replayResult(db: Db, lesson: s.Lesson): Promise<BookingResult> {
	const [teacher] = await db
		.select()
		.from(s.teachers)
		.where(eq(s.teachers.id, lesson.teacherId))
		.limit(1);
	let remaining: number | null = null;
	if (lesson.subscriptionId) {
		const [sub] = await db
			.select()
			.from(s.subscriptions)
			.where(eq(s.subscriptions.id, lesson.subscriptionId))
			.limit(1);
		if (sub) remaining = remainingSessions(sub.totalSessions, sub.usedSessions);
	}
	return { ok: true, lesson, teacher, remaining };
}

/**
 * Create a booking with an atomic seat claim. The read-side checks below
 * only pick a candidate and shape errors; the actual guard is inside
 * SQLite: a trigger on lessons rechecks overlap/capacity, the
 * availability version and this request's conditional balance debit
 * (debit_token) within the INSERT, and the debit + lesson + outbox run
 * in one D1 batch, so a lost race rolls everything back.
 */
export async function createBooking(db: Db, input: BookingInput): Promise<BookingResult> {
	const email = input.studentEmail.trim().toLowerCase();
	const key = input.idempotencyKey ?? crypto.randomUUID();
	const existing = await lessonByIdempotency(db, email, key);
	if (existing) return replayResult(db, existing);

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

	// Retry only races that a fresh read can resolve: balance spent by a
	// concurrent booking (then a new subscription starts), availability
	// edited mid-request, a concurrent subscription creation, or a
	// reference-code collision. Slot/capacity losses are final.
	for (let attempt = 0; attempt < 4; attempt++) {
		let lastError = 'slot_taken';
		let retryable = false;
		for (const teacher of candidates) {
			const startsAt = zonedToUtc(input.date, input.startMin, teacher.timezone);
			const endsAt = new Date(startsAt.getTime() + durationMin * 60_000);
			if (startsAt.getTime() < Date.now() + 15 * 60_000)
				return { ok: false, error: 'slot_in_past', status: 422 };
			if (!(await insideAvailability(db, teacher.id, input.date, input.startMin, durationMin))) {
				lastError = 'slot_taken';
				continue;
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

			// Pick the subscription to debit, or plan to create one in the
			// same batch. One active subscription per student+package is a
			// partial unique index, so concurrent creation cannot duplicate.
			let sub: s.Subscription | null = null;
			if (pkg) {
				const subs = await db
					.select()
					.from(s.subscriptions)
					.where(
						and(
							eq(s.subscriptions.packageId, pkg.id),
							input.studentUserId
								? eq(s.subscriptions.studentUserId, input.studentUserId)
								: eq(s.subscriptions.studentEmail, email)
						)
					)
					.orderBy(desc(s.subscriptions.createdAt));
				sub =
					subs.find(
						(x) => x.status === 'active' && remainingSessions(x.totalSessions, x.usedSessions) > 0
					) ?? null;
				const spent = subs.find(
					(x) => x.status === 'active' && remainingSessions(x.totalSessions, x.usedSessions) <= 0
				);
				if (!sub && spent) {
					// Normalize a spent-but-active row so a fresh subscription
					// may start; conditional, so a concurrent debit wins first.
					await db
						.update(s.subscriptions)
						.set({ status: 'exhausted' })
						.where(
							and(
								eq(s.subscriptions.id, spent.id),
								eq(s.subscriptions.status, 'active'),
								sql`${s.subscriptions.usedSessions} >= ${s.subscriptions.totalSessions}`
							)
						);
				}
			}

			const lessonId = crypto.randomUUID();
			const referenceCode = `NUR-${crypto
				.randomUUID()
				.replace(/-/g, '')
				.slice(0, 8)
				.toUpperCase()}`;
			const subscriptionId = pkg ? (sub?.id ?? crypto.randomUUID()) : null;
			const lessonValues = {
				id: lessonId,
				referenceCode,
				teacherId: teacher.id,
				studentUserId: input.studentUserId ?? null,
				studentName: input.studentName,
				studentEmail: email,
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
				idempotencyKey: key,
				availabilityVersion: teacher.availabilityVersion,
				notes: input.notes ?? ''
			};
			const outboxValues = [
				{
					lessonId,
					channel: 'whatsapp',
					recipient: input.studentPhone || email,
					body: `أهلًا ${input.studentName}، تم تأكيد حجزك في نور (${referenceCode}). سنذكّرك قبل الحصة.`,
					status: 'simulated',
					scheduledFor: new Date()
				},
				{
					lessonId,
					channel: 'email',
					recipient: email,
					body: `Reminder: your Noor lesson ${referenceCode} starts soon. Join: ${lessonValues.meetingLink}`,
					status: 'simulated',
					scheduledFor: new Date(startsAt.getTime() - 3600_000)
				}
			];
			// Atomic balance debit: delta + bound inside the statement, and
			// debit_token proves to the lesson trigger that THIS request paid.
			const debit = sub
				? db
						.update(s.subscriptions)
						.set({
							usedSessions: sql`${s.subscriptions.usedSessions} + 1`,
							status: sql`CASE WHEN ${s.subscriptions.usedSessions} + 1 >= ${s.subscriptions.totalSessions} THEN 'exhausted' ELSE 'active' END`,
							debitToken: key
						})
						.where(
							and(
								eq(s.subscriptions.id, sub.id),
								eq(s.subscriptions.status, 'active'),
								sql`${s.subscriptions.usedSessions} < ${s.subscriptions.totalSessions}`
							)
						)
				: pkg
					? db.insert(s.subscriptions).values({
							id: subscriptionId!,
							studentUserId: input.studentUserId ?? null,
							studentName: input.studentName,
							studentEmail: email,
							packageId: pkg.id,
							totalSessions: pkg.sessions,
							usedSessions: 1,
							status: pkg.sessions <= 1 ? 'exhausted' : 'active',
							idempotencyKey: key,
							debitToken: key
						})
					: null;
			try {
				const insertLesson = db.insert(s.lessons).values(lessonValues).returning();
				const insertOutbox = db.insert(s.outbox).values(outboxValues);
				const lesson = debit
					? (await db.batch([debit, insertLesson, insertOutbox]))[1][0]
					: (await db.batch([insertLesson, insertOutbox]))[0][0];
				let remaining: number | null = null;
				if (subscriptionId) {
					const [after] = await db
						.select()
						.from(s.subscriptions)
						.where(eq(s.subscriptions.id, subscriptionId))
						.limit(1);
					if (after) remaining = remainingSessions(after.totalSessions, after.usedSessions);
				}
				return { ok: true, lesson, teacher, remaining };
			} catch (error) {
				const msg = errText(error);
				// A concurrent replay with the same key won: return its lesson.
				const replay = await lessonByIdempotency(db, email, key);
				if (replay) return replayResult(db, replay);
				if (/group_full/.test(msg)) {
					lastError = 'group_full';
					continue;
				}
				if (/slot_taken/.test(msg)) {
					lastError = 'slot_taken';
					continue;
				}
				if (/balance_unavailable|availability_changed/.test(msg) || isUnique(error)) {
					retryable = true;
					break;
				}
				throw error;
			}
		}
		if (!retryable) return { ok: false, error: lastError, status: 409 };
		// Refresh candidate rows (availability version may have moved).
		candidates = await Promise.all(
			candidates.map(async (t) => {
				const [fresh] = await db.select().from(s.teachers).where(eq(s.teachers.id, t.id)).limit(1);
				return fresh ?? t;
			})
		);
	}
	return { ok: false, error: 'slot_taken', status: 409 };
}

/**
 * Conditional refund, chained on the cancel claim token: only the
 * request that actually flipped booked -> cancelled (stamping
 * cancel_token) can refund, exactly once, by atomic SQL delta.
 */
function refundStatement(db: Db, lesson: s.Lesson, cancelToken: string) {
	return db
		.update(s.subscriptions)
		.set({
			usedSessions: sql`MAX(${s.subscriptions.usedSessions} - 1, 0)`,
			status: 'active',
			refundToken: cancelToken
		})
		.where(
			and(
				eq(s.subscriptions.id, lesson.subscriptionId!),
				sql`${s.subscriptions.status} <> 'cancelled'`,
				sql`EXISTS (SELECT 1 FROM lessons WHERE lessons.id = ${lesson.id} AND lessons.cancel_token = ${cancelToken} AND lessons.subscription_id = ${s.subscriptions.id})`
			)
		);
}

/** Cancel a booked lesson and refund once. False when already transitioned. */
export async function cancelLesson(db: Db, lesson: s.Lesson): Promise<boolean> {
	const cancelToken = crypto.randomUUID();
	const claim = db
		.update(s.lessons)
		.set({ status: 'cancelled', cancelToken })
		.where(and(eq(s.lessons.id, lesson.id), eq(s.lessons.status, 'booked')))
		.returning({ id: s.lessons.id });
	const results = lesson.subscriptionId
		? await db.batch([claim, refundStatement(db, lesson, cancelToken)])
		: await db.batch([claim]);
	return results[0].length > 0;
}

export async function getLesson(db: Db, id: string) {
	const [lesson] = await db.select().from(s.lessons).where(eq(s.lessons.id, id)).limit(1);
	return lesson ?? null;
}

/** Reschedule with the same atomic claim as create. */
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
	const [teacher] = await db
		.select()
		.from(s.teachers)
		.where(eq(s.teachers.id, lesson.teacherId))
		.limit(1);
	if (!teacher) return { ok: false, error: 'teacher_not_found', status: 404 };
	if (!(await insideAvailability(db, teacher.id, date, startMin, duration / 60_000)))
		return { ok: false, error: 'slot_taken', status: 409 };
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
	try {
		// Conditional claim: still booked, still at the time we read (ABA
		// guard), availability version stamped for the trigger recheck.
		const updated = await db
			.update(s.lessons)
			.set({ startsAt, endsAt, availabilityVersion: teacher.availabilityVersion })
			.where(
				and(
					eq(s.lessons.id, lesson.id),
					eq(s.lessons.status, 'booked'),
					eq(s.lessons.startsAt, lesson.startsAt),
					eq(s.lessons.endsAt, lesson.endsAt)
				)
			)
			.returning({ id: s.lessons.id });
		if (!updated.length) return { ok: false, error: 'state_conflict', status: 409 };
	} catch (error) {
		const msg = errText(error);
		if (/group_full/.test(msg)) return { ok: false, error: 'group_full', status: 409 };
		if (/slot_taken|availability_changed/.test(msg))
			return { ok: false, error: 'slot_taken', status: 409 };
		throw error;
	}
	return { ok: true, startsAt };
}

/**
 * Teacher/admin lesson update. Status moves are conditional claims out
 * of 'booked' only; cancelling refunds exactly once via the claim token.
 * Returns null when a concurrent transition already won.
 */
export async function adminUpdateLesson(
	db: Db,
	lesson: s.Lesson,
	body: { status?: 'booked' | 'completed' | 'cancelled' | 'no_show'; meetingLink?: string }
): Promise<s.Lesson | null> {
	if (!body.status || body.status === lesson.status) {
		if (body.meetingLink === undefined) return lesson;
		const [updated] = await db
			.update(s.lessons)
			.set({ meetingLink: body.meetingLink })
			.where(and(eq(s.lessons.id, lesson.id), eq(s.lessons.status, lesson.status)))
			.returning();
		return updated ?? null;
	}
	if (lesson.status !== 'booked') return null;
	const cancelToken = crypto.randomUUID();
	const claim = db
		.update(s.lessons)
		.set({
			status: body.status,
			...(body.meetingLink !== undefined ? { meetingLink: body.meetingLink } : {}),
			...(body.status === 'cancelled' ? { cancelToken } : {})
		})
		.where(and(eq(s.lessons.id, lesson.id), eq(s.lessons.status, 'booked')))
		.returning();
	const results =
		body.status === 'cancelled' && lesson.subscriptionId
			? await db.batch([claim, refundStatement(db, lesson, cancelToken)])
			: await db.batch([claim]);
	return results[0][0] ?? null;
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
