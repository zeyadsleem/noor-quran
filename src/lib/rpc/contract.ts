import { oc } from '@orpc/contract';
import { z } from 'zod';

/**
 * Shared oRPC contract for Noor (contract-first).
 *
 * This is the single typed boundary between the browser client
 * (`src/lib/rpc/client.ts`), the oRPC router (`src/lib/server/rpc.ts`,
 * mounted under Hono at `/api/rpc`) and the legacy REST adapter in
 * `src/lib/server/api.ts`, which reuses these exact input schemas.
 * Prices stay EGP-only and the one teacher stays Sheikh Mohamed
 * El-Koumi — both come from `src/lib/domain/catalog.ts` via services.
 */

export const trackSchema = z.enum(['hifz', 'tajweed', 'qaida', 'arabic']);
export const modeSchema = z.enum(['individual', 'group']);
export const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const teacherSchema = z.object({
	id: z.string(),
	slug: z.string(),
	nameAr: z.string(),
	nameEn: z.string(),
	titleAr: z.string(),
	titleEn: z.string(),
	bioAr: z.string(),
	bioEn: z.string(),
	tracks: z.array(z.string()),
	languages: z.array(z.string()),
	rating: z.number(),
	reviewsCount: z.number(),
	yearsExp: z.number(),
	studentsCount: z.number(),
	timezone: z.string(),
	color: z.string(),
	availabilityAr: z.string(),
	availabilityEn: z.string()
});

export const packageSchema = z.object({
	id: z.string(),
	slug: z.string(),
	nameAr: z.string(),
	nameEn: z.string(),
	mode: z.string(),
	sessions: z.number(),
	durationMin: z.number(),
	/** Egyptian pounds — the only public price. */
	priceEgp: z.number(),
	popular: z.boolean(),
	active: z.boolean(),
	sort: z.number(),
	createdAt: z.string()
});

export const slotSchema = z.object({
	startMin: z.number(),
	label: z.string(),
	startsAt: z.string(),
	available: z.boolean(),
	seatsLeft: z.number()
});

export const lessonSchema = z.object({
	id: z.string(),
	referenceCode: z.string(),
	track: z.string(),
	mode: z.string(),
	isTrial: z.boolean(),
	status: z.string(),
	startsAt: z.string(),
	endsAt: z.string(),
	timezone: z.string(),
	meetingLink: z.string(),
	/** CAS version the client must echo back as expectedVersion. */
	version: z.number(),
	capacity: z.number(),
	studentName: z.string(),
	studentEmail: z.string(),
	studentPhone: z.string(),
	notes: z.string(),
	teacherId: z.string(),
	teacherNameAr: z.string(),
	teacherNameEn: z.string(),
	teacherColor: z.string()
});

export const profileSchema = z.object({
	id: z.string(),
	userId: z.string(),
	role: z.string(),
	phone: z.string(),
	timezone: z.string(),
	locale: z.string(),
	track: z.string(),
	createdAt: z.string()
});

export const progressSchema = z.object({
	id: z.string(),
	studentUserId: z.string(),
	surahNumber: z.number(),
	surahAr: z.string(),
	surahEn: z.string(),
	ayahsTotal: z.number(),
	ayahsDone: z.number(),
	status: z.string(),
	version: z.number(),
	updatedAt: z.string()
});

export const subscriptionSchema = z.object({
	id: z.string(),
	packageNameAr: z.string(),
	packageNameEn: z.string(),
	mode: z.string(),
	totalSessions: z.number(),
	usedSessions: z.number(),
	remaining: z.number(),
	status: z.string()
});

export const availabilityDaySchema = z.object({
	dayOfWeek: z.number().int().min(0).max(6),
	startMin: z.number().int().min(0).max(1439),
	endMin: z.number().int().min(1).max(1440),
	isOpen: z.boolean()
});

/* ---------------- Inputs (shared with the Hono REST adapter) ---------------- */

export const teachersInputSchema = z.object({
	track: z.string().optional(),
	language: z.string().optional()
});

export const availabilityInputSchema = z.object({
	teacherId: z.string().min(1),
	track: trackSchema,
	mode: modeSchema.default('individual'),
	date: dateSchema,
	trial: z.boolean().default(false)
});

export const bookingInputSchema = z.object({
	track: trackSchema,
	teacherId: z.string().min(1),
	mode: modeSchema.default('individual'),
	isTrial: z.boolean().default(false),
	packageId: z.string().optional(),
	date: dateSchema,
	startMin: z.number().int().min(0).max(1439),
	timezone: z.string().min(1).max(60).default('Africa/Cairo'),
	studentName: z.string().min(2).max(80),
	studentEmail: z.email(),
	studentPhone: z.string().min(7).max(24),
	notes: z.string().max(500).optional(),
	/** Required: one key per booking intent; replay is fingerprint-checked. */
	idempotencyKey: z.string().min(8).max(80)
});

export const contactInputSchema = z.object({
	name: z.string().min(2).max(80),
	email: z.email(),
	phone: z.string().max(24).optional(),
	message: z.string().min(5).max(2000),
	idempotencyKey: z.string().min(8).max(80)
});

export const progressInputSchema = z.object({
	surahNumber: z.number().int().min(1).max(114),
	surahAr: z.string().min(1).max(40),
	surahEn: z.string().min(1).max(40),
	ayahsTotal: z.number().int().min(1).max(300),
	ayahsDone: z.number().int().min(0).max(300),
	status: z.enum(['in_progress', 'memorized', 'revising']),
	/** CAS: version read by the client (0 = no row yet). Required. */
	expectedVersion: z.number().int().min(0)
});

export const lessonIdInputSchema = z.object({
	id: z.string().min(1),
	expectedVersion: z.number().int().min(0)
});

export const rescheduleInputSchema = z.object({
	id: z.string().min(1),
	date: dateSchema,
	startMin: z.number().int().min(0).max(1439),
	expectedVersion: z.number().int().min(0)
});

export const adminUpdateLessonInputSchema = z.object({
	id: z.string().min(1),
	status: z.enum(['booked', 'completed', 'cancelled', 'no_show']).optional(),
	// Meeting links are rendered as hrefs: https only, fail closed.
	meetingLink: z
		.string()
		.max(300)
		.refine((v) => v === '' || v.startsWith('https://'), 'https_required')
		.optional(),
	expectedVersion: z.number().int().min(0)
});

export const putAvailabilityInputSchema = z.object({
	/** CAS: availability version read by the teacher. Required. */
	expectedVersion: z.number().int().min(0),
	days: z
		.array(availabilityDaySchema)
		.length(7)
		.refine((days) => days.every((d) => d.endMin > d.startMin), 'invalid_window')
		.refine((days) => new Set(days.map((d) => d.dayOfWeek)).size === 7, 'duplicate_day')
});

const emptyInput = z.object({});

/** Defined errors; `data.code` preserves the legacy REST error codes. */
const errors = {
	UNAUTHORIZED: { data: z.object({ code: z.literal('unauthorized') }) },
	FORBIDDEN: { data: z.object({ code: z.literal('forbidden') }) },
	NOT_FOUND: {
		data: z.object({
			code: z.enum(['not_found', 'teacher_not_found', 'no_teacher', 'package_not_found'])
		})
	},
	CONFLICT: {
		data: z.object({
			code: z.enum([
				'slot_taken',
				'group_full',
				'state_conflict',
				'stale_version',
				'idempotency_conflict'
			])
		})
	},
	TOO_MANY_REQUESTS: {
		data: z.object({ code: z.literal('rate_limited'), retryAfterSec: z.number() })
	},
	UNPROCESSABLE_CONTENT: {
		data: z.object({ code: z.enum(['not_cancellable', 'not_reschedulable', 'slot_in_past']) })
	}
} as const;

export const noorContract = oc.errors(errors).router({
	health: oc
		.input(emptyInput)
		.output(z.object({ ok: z.boolean(), service: z.string(), time: z.string() })),

	/* ---------- Public ---------- */
	teachers: oc.input(teachersInputSchema).output(z.object({ teachers: z.array(teacherSchema) })),
	packages: oc.input(emptyInput).output(z.object({ packages: z.array(packageSchema) })),
	availability: oc
		.input(availabilityInputSchema)
		.output(z.object({ date: z.string(), timezone: z.string(), slots: z.array(slotSchema) })),
	createBooking: oc.input(bookingInputSchema).output(
		z.object({
			referenceCode: z.string(),
			startsAt: z.string(),
			endsAt: z.string(),
			teacherNameAr: z.string(),
			teacherNameEn: z.string(),
			status: z.string(),
			remainingSessions: z.number().nullable()
		})
	),
	contact: oc.input(contactInputSchema).output(z.object({ ok: z.boolean() })),

	/* ---------- Student ---------- */
	me: oc.input(emptyInput).output(
		z.object({
			user: z.object({ id: z.string(), name: z.string(), email: z.string() }),
			profile: profileSchema,
			lessons: z.array(lessonSchema),
			subscriptions: z.array(subscriptionSchema),
			progress: z.array(progressSchema)
		})
	),
	upsertProgress: oc.input(progressInputSchema).output(z.object({ progress: progressSchema })),
	cancelLesson: oc
		.input(lessonIdInputSchema)
		.output(z.object({ id: z.string(), status: z.string(), version: z.number() })),
	rescheduleLesson: oc
		.input(rescheduleInputSchema)
		.output(z.object({ id: z.string(), startsAt: z.string(), version: z.number() })),

	/* ---------- Teacher / admin (RBAC enforced in the router) ---------- */
	admin: oc.router({
		overview: oc.input(emptyInput).output(
			z.object({
				stats: z.object({
					teachers: z.number(),
					students: z.number(),
					upcoming: z.number(),
					completed: z.number(),
					trials: z.number(),
					activeSubscriptions: z.number()
				}),
				lessons: z.array(lessonSchema),
				students: z.array(
					z.object({
						name: z.string(),
						email: z.string(),
						lessons: z.number(),
						upcoming: z.number()
					})
				),
				subscriptions: z.array(
					subscriptionSchema.extend({
						studentName: z.string(),
						studentEmail: z.string(),
						priceEgp: z.number(),
						createdAt: z.string()
					})
				),
				teachers: z.array(teacherSchema),
				outbox: z.array(
					z.object({
						id: z.string(),
						lessonId: z.string().nullable(),
						channel: z.string(),
						recipient: z.string(),
						body: z.string(),
						status: z.string(),
						scheduledFor: z.string(),
						createdAt: z.string()
					})
				)
			})
		),
		updateLesson: oc.input(adminUpdateLessonInputSchema).output(z.object({ lesson: lessonSchema })),
		getAvailability: oc.input(emptyInput).output(
			z.object({
				teacher: teacherSchema,
				version: z.number(),
				availability: z.array(
					availabilityDaySchema.extend({ id: z.string(), teacherId: z.string() })
				)
			})
		),
		putAvailability: oc
			.input(putAvailabilityInputSchema)
			.output(z.object({ ok: z.boolean(), version: z.number() }))
	})
});

export type NoorContract = typeof noorContract;
