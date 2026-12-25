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
import { payloadFingerprint } from './hash';
import { bookingLimitSpecs, enforceRateLimits } from './rate-limit';
import { backoffMs, sleep } from '../timeout';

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
	/** Client-generated per booking intent (required at the API boundary);
	 * replay with the same payload returns the original, replay with a
	 * different payload is a 409 idempotency_conflict. */
	idempotencyKey?: string | undefined;
	/** Rate-limit subject; set by the API layer from cf-connecting-ip. */
	clientIp?: string | undefined;
}

export type BookingResult =
	| { ok: true; lesson: s.Lesson; teacher: s.Teacher; remaining: number | null }
	| { ok: false; error: string; status: number; retryAfterSec?: number };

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
	const fingerprint = await payloadFingerprint({
		track: input.track,
		teacherId: input.teacherId ?? 'any',
		mode: input.mode,
		isTrial: input.isTrial,
		packageId: input.packageId ?? null,
		date: input.date,
		startMin: input.startMin,
		timezone: input.timezone,
		studentName: input.studentName.trim(),
		studentEmail: email,
		studentPhone: input.studentPhone.trim(),
		notes: input.notes ?? '',
		studentUserId: input.studentUserId ?? null
	});
	const existing = await lessonByIdempotency(db, email, key);
	if (existing) {
		// Same key, different payload: never silently return the old
		// booking for a changed intent. Legacy rows predate fingerprints.
		if (existing.idempotencyFingerprint && existing.idempotencyFingerprint !== fingerprint)
			return { ok: false, error: 'idempotency_conflict', status: 409 };
		return replayResult(db, existing);
	}
	// A concurrent twin with the same key may commit while we work;
	// any rejection path must re-check for its lesson before answering.
	const checkReplay = async (): Promise<BookingResult | null> => {
		const replay = await lessonByIdempotency(db, email, key);
		if (!replay) return null;
		if (replay.idempotencyFingerprint && replay.idempotencyFingerprint !== fingerprint)
			return { ok: false, error: 'idempotency_conflict', status: 409 };
		return replayResult(db, replay);
	};
	// Public-mutation rate limit, claimed atomically in SQL. Checked
	// after the replay lookup so a lost-response retry is never
	// throttled for a booking that already exists.
	const limited = await enforceRateLimits(
		db,
		bookingLimitSpecs(input.clientIp ?? 'unknown', email, input.isTrial)
	);
	if (!limited.allowed)
		return {
			ok: false,
			error: 'rate_limited',
			status: 429,
			retryAfterSec: limited.retryAfterSec
		};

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
	let retryableError = 'state_conflict';
	for (let attempt = 0; attempt < 4; attempt++) {
		let lastError = 'slot_taken';
		let retryable = false;
		for (const teacher of candidates) {
			const startsAt = zonedToUtc(input.date, input.startMin, teacher.timezone);
			const endsAt = new Date(startsAt.getTime() + durationMin * 60_000);
			if (startsAt.getTime() < Date.now() + 15 * 60_000)
				return { ok: false, error: 'slot_in_past', status: 422 };
			if (!(await insideAvailability(db, teacher.id, input.date, input.startMin, durationMin))) {
				const replay = await checkReplay();
				if (replay) return replay;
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
				const replay = await checkReplay();
				if (replay) return replay;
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
				idempotencyFingerprint: fingerprint,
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
				// A concurrent replay with the same key won: return its
				// lesson, unless its payload differs from ours (409).
				const replay = await checkReplay();
				if (replay) return replay;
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
					retryableError = /availability_changed/.test(msg)
						? 'availability_changed'
						: 'state_conflict';
					break;
				}
				throw error;
			}
		}
		if (!retryable) return { ok: false, error: lastError, status: 409 };
		// Bounded backoff with jitter: immediate retries from many
		// isolates re-collide in lockstep (retry-storm).
		if (attempt < 3) await sleep(backoffMs(attempt, 25, 250));
		// Refresh candidate rows (availability version may have moved).
		candidates = await Promise.all(
			candidates.map(async (t) => {
				const [fresh] = await db.select().from(s.teachers).where(eq(s.teachers.id, t.id)).limit(1);
				return fresh ?? t;
			})
		);
	}
	// Retries exhausted on a race a fresh read could not resolve:
	// say so (state_conflict), do not falsely claim the slot is taken.
	return { ok: false, error: retryableError, status: 409 };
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

export type CancelResult =
	| { ok: true; version: number; alreadyCancelled: boolean }
	| { ok: false; error: 'stale_version' | 'not_cancellable'; currentVersion: number };

/**
 * Cancel a booked lesson and refund once. CAS on the version the
 * client read, inside the claim statement. A retry after a lost
 * response (already cancelled) is success, not 422, and never refunds
 * twice: the refund stays chained to the single winning claim token.
 */
export async function cancelLesson(
	db: Db,
	lesson: s.Lesson,
	expectedVersion: number
): Promise<CancelResult> {
	if (lesson.status === 'cancelled')
		return { ok: true, version: lesson.version, alreadyCancelled: true };
	if (lesson.status !== 'booked')
		return { ok: false, error: 'not_cancellable', currentVersion: lesson.version };
	const cancelToken = crypto.randomUUID();
	const claim = db
		.update(s.lessons)
		.set({
			status: 'cancelled',
			cancelToken,
			version: sql`${s.lessons.version} + 1`
		})
		.where(
			and(
				eq(s.lessons.id, lesson.id),
				eq(s.lessons.status, 'booked'),
				eq(s.lessons.version, expectedVersion)
			)
		)
		.returning({ version: s.lessons.version });
	const results = lesson.subscriptionId
		? await db.batch([claim, refundStatement(db, lesson, cancelToken)])
		: await db.batch([claim]);
	if (results[0].length)
		return { ok: true, version: results[0][0].version, alreadyCancelled: false };
	// Lost the claim: a concurrent cancel is still the outcome the
	// caller wanted; anything else is a stale read.
	const current = await getLesson(db, lesson.id);
	if (current?.status === 'cancelled')
		return { ok: true, version: current.version, alreadyCancelled: true };
	return {
		ok: false,
		error: current?.status === 'booked' ? 'stale_version' : 'not_cancellable',
		currentVersion: current?.version ?? lesson.version
	};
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
	startMin: number,
	expectedVersion: number
): Promise<
	{ ok: true; startsAt: Date; version: number } | { ok: false; error: string; status: number }
> {
	const duration = lesson.endsAt.getTime() - lesson.startsAt.getTime();
	const startsAt = zonedToUtc(date, startMin, SITE.timezone);
	const endsAt = new Date(startsAt.getTime() + duration);
	// Lost-response replay: already at the requested time.
	if (lesson.status === 'booked' && lesson.startsAt.getTime() === startsAt.getTime())
		return { ok: true, startsAt, version: lesson.version };
	if (lesson.version !== expectedVersion) return { ok: false, error: 'stale_version', status: 409 };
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
			.set({
				startsAt,
				endsAt,
				availabilityVersion: teacher.availabilityVersion,
				version: sql`${s.lessons.version} + 1`
			})
			.where(
				and(
					eq(s.lessons.id, lesson.id),
					eq(s.lessons.status, 'booked'),
					eq(s.lessons.version, expectedVersion),
					eq(s.lessons.startsAt, lesson.startsAt),
					eq(s.lessons.endsAt, lesson.endsAt)
				)
			)
			.returning({ version: s.lessons.version });
		if (!updated.length) {
			const current = await getLesson(db, lesson.id);
			if (current?.status === 'booked' && current.startsAt.getTime() === startsAt.getTime())
				return { ok: true, startsAt, version: current.version };
			return { ok: false, error: 'stale_version', status: 409 };
		}
		return { ok: true, startsAt, version: updated[0].version };
	} catch (error) {
		const msg = errText(error);
		if (/group_full/.test(msg)) return { ok: false, error: 'group_full', status: 409 };
		if (/slot_taken|availability_changed/.test(msg))
			return { ok: false, error: 'slot_taken', status: 409 };
		throw error;
	}
}

/**
 * Teacher/admin lesson update with CAS: the expected version the
 * teacher read is checked inside the claim statement for BOTH status
 * transitions and meeting-link saves, so a stale tab cannot stamp a
 * link (or a completion) over a newer state — or, with keyed lists,
 * onto a different lesson. Replays of the already-applied outcome
 * succeed without a second effect (no double refund).
 */
export type AdminUpdateResult =
	| { ok: true; lesson: s.Lesson }
	| { ok: false; error: 'stale_version' | 'state_conflict'; currentVersion: number };

export async function adminUpdateLesson(
	db: Db,
	lesson: s.Lesson,
	body: {
		status?: 'booked' | 'completed' | 'cancelled' | 'no_show';
		meetingLink?: string;
		expectedVersion: number;
	}
): Promise<AdminUpdateResult> {
	const wantsStatus = body.status !== undefined && body.status !== lesson.status;
	const wantsLink = body.meetingLink !== undefined && body.meetingLink !== lesson.meetingLink;
	if (!wantsStatus && !wantsLink) return { ok: true, lesson }; // already applied
	if (wantsStatus && lesson.status !== 'booked')
		return { ok: false, error: 'state_conflict', currentVersion: lesson.version };
	const cancelToken = crypto.randomUUID();
	const claim = db
		.update(s.lessons)
		.set({
			...(wantsStatus ? { status: body.status } : {}),
			...(body.meetingLink !== undefined ? { meetingLink: body.meetingLink } : {}),
			...(body.status === 'cancelled' && wantsStatus ? { cancelToken } : {}),
			version: sql`${s.lessons.version} + 1`
		})
		.where(
			and(
				eq(s.lessons.id, lesson.id),
				eq(s.lessons.status, lesson.status),
				eq(s.lessons.version, body.expectedVersion)
			)
		)
		.returning();
	const results =
		wantsStatus && body.status === 'cancelled' && lesson.subscriptionId
			? await db.batch([claim, refundStatement(db, lesson, cancelToken)])
			: await db.batch([claim]);
	const updated = results[0][0] as s.Lesson | undefined;
	if (updated) return { ok: true, lesson: updated };
	const current = await getLesson(db, lesson.id);
	if (
		current &&
		(body.status === undefined || current.status === body.status) &&
		(body.meetingLink === undefined || current.meetingLink === body.meetingLink)
	)
		return { ok: true, lesson: current };
	return {
		ok: false,
		error: 'stale_version',
		currentVersion: current?.version ?? lesson.version
	};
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
