import { implement } from '@orpc/server';
import { noorContract } from '#lib/rpc/contract.ts';
import { SITE } from '#lib/domain/catalog.ts';
import type { Db } from './db';
import { getAuth } from './auth';
import { ensureProfile } from './services/profile';
import { serializeLesson } from './services/serialize';
import { createContactMessage, listPackages, listTeachers } from './services/catalog';
import {
	adminUpdateLesson,
	cancelLesson,
	createBooking,
	getLesson,
	mergedAvailability,
	rescheduleLesson
} from './services/booking';
import { studentOverview, upsertProgress } from './services/student';
import { adminOverview, getAvailability, putAvailability } from './services/admin';
import { clientIp } from './services/rate-limit';

/**
 * oRPC router implementing the shared contract (`src/lib/rpc/contract.ts`).
 * Mounted under Hono in `src/lib/server/api.ts` at `/api/rpc`; the legacy
 * REST routes there call these same procedures, so auth/RBAC and business
 * rules exist exactly once. Services do the DB work; this layer only
 * authenticates, authorizes and shapes DTOs (dates -> ISO strings).
 */

export interface SessionUser {
	user: { id: string; name: string; email: string };
	profile: Awaited<ReturnType<typeof ensureProfile>>;
}

export interface RpcContext {
	db: Db;
	/** Rate-limit subject for public mutations. */
	clientIp: string;
	/** Resolve the Better Auth session + profile, or null when signed out. */
	sessionUser: () => Promise<SessionUser | null>;
}

export function createRpcContext(
	platform: App.Platform | null | undefined,
	db: Db,
	headers: Headers
): RpcContext {
	return {
		db,
		clientIp: clientIp(headers),
		sessionUser: async () => {
			const session = await getAuth(platform).api.getSession({ headers });
			if (!session) return null;
			const profile = await ensureProfile(db, session.user.id);
			return {
				user: { id: session.user.id, name: session.user.name, email: session.user.email },
				profile
			};
		}
	};
}

const os = implement(noorContract).$context<RpcContext>();

const iso = (d: Date | string) => (d instanceof Date ? d.toISOString() : d);
const profileDto = (p: SessionUser['profile']) => ({ ...p, createdAt: iso(p.createdAt) });
const progressDto = <T extends { updatedAt: Date | string }>(p: T) => ({
	...p,
	updatedAt: iso(p.updatedAt)
});

/** Student-or-above gate: any signed-in profile. */
const authed = os.middleware(async ({ context, next, errors }) => {
	const auth = await context.sessionUser();
	if (!auth) throw errors.UNAUTHORIZED({ data: { code: 'unauthorized' } });
	return next({ context: { auth } });
});

/** Teacher/admin gate: RBAC enforced server-side, not just hidden UI. */
const adminOnly = os.middleware(async ({ context, next, errors }) => {
	const auth = await context.sessionUser();
	if (!auth) throw errors.UNAUTHORIZED({ data: { code: 'unauthorized' } });
	if (auth.profile.role === 'student') throw errors.FORBIDDEN({ data: { code: 'forbidden' } });
	return next({ context: { auth } });
});

export const noorRouter = os.router({
	health: os.health.handler(() => ({
		ok: true,
		service: 'noor-api',
		time: new Date().toISOString()
	})),

	/* ---------- Public ---------- */
	teachers: os.teachers.handler(async ({ input, context }) => ({
		teachers: await listTeachers(context.db, input)
	})),
	packages: os.packages.handler(async ({ context }) => ({
		packages: (await listPackages(context.db)).map((p) => ({
			...p,
			createdAt: iso(p.createdAt)
		}))
	})),
	availability: os.availability.handler(async ({ input, context, errors }) => {
		const slots = await mergedAvailability(context.db, input);
		if (!slots) throw errors.NOT_FOUND({ data: { code: 'teacher_not_found' } });
		return { date: input.date, timezone: SITE.timezone, slots };
	}),
	createBooking: os.createBooking.handler(async ({ input, context, errors }) => {
		const auth = await context.sessionUser().catch(() => null);
		const result = await createBooking(context.db, {
			...input,
			studentUserId: auth?.user.id ?? null,
			clientIp: context.clientIp
		});
		if (!result.ok) {
			if (result.status === 404)
				throw errors.NOT_FOUND({
					data: { code: result.error as 'teacher_not_found' | 'no_teacher' | 'package_not_found' }
				});
			if (result.status === 422)
				throw errors.UNPROCESSABLE_CONTENT({ data: { code: 'slot_in_past' } });
			if (result.status === 429)
				throw errors.TOO_MANY_REQUESTS({
					data: { code: 'rate_limited', retryAfterSec: result.retryAfterSec ?? 60 },
					message: 'محاولات كثيرة في وقت قصير، انتظر قليلًا ثم حاول مرة أخرى.'
				});
			throw errors.CONFLICT({
				data: {
					code:
						result.error === 'group_full'
							? 'group_full'
							: result.error === 'idempotency_conflict'
								? 'idempotency_conflict'
								: result.error === 'state_conflict' || result.error === 'availability_changed'
									? 'state_conflict'
									: 'slot_taken'
				},
				message:
					result.error === 'group_full'
						? 'اكتمل عدد هذه الحصة الجماعية، اختر وقتًا آخر.'
						: result.error === 'idempotency_conflict'
							? 'تغيّرت بيانات الحجز عن المحاولة السابقة، راجعها ثم أكّد من جديد.'
							: 'هذا الموعد لم يعد متاحًا، اختر وقتًا آخر.'
			});
		}
		return {
			referenceCode: result.lesson.referenceCode,
			startsAt: result.lesson.startsAt.toISOString(),
			endsAt: result.lesson.endsAt.toISOString(),
			teacherNameAr: result.teacher.nameAr,
			teacherNameEn: result.teacher.nameEn,
			status: result.lesson.status,
			remainingSessions: result.remaining
		};
	}),
	contact: os.contact.handler(async ({ input, context, errors }) => {
		const result = await createContactMessage(context.db, input, context.clientIp);
		if (!result.ok) {
			if (result.status === 429)
				throw errors.TOO_MANY_REQUESTS({
					data: { code: 'rate_limited', retryAfterSec: result.retryAfterSec },
					message: 'محاولات كثيرة في وقت قصير، انتظر قليلًا ثم حاول مرة أخرى.'
				});
			throw errors.CONFLICT({
				data: { code: 'idempotency_conflict' },
				message: 'تغيّرت الرسالة عن المحاولة السابقة، راجعها ثم أرسل من جديد.'
			});
		}
		return { ok: true };
	}),

	/* ---------- Student ---------- */
	me: os.me.use(authed).handler(async ({ context }) => {
		const { auth } = context;
		const overview = await studentOverview(context.db, auth.user.id, auth.user.email);
		return {
			user: auth.user,
			profile: profileDto(auth.profile),
			lessons: overview.lessons,
			subscriptions: overview.subscriptions,
			progress: overview.progress.map(progressDto)
		};
	}),
	upsertProgress: os.upsertProgress.use(authed).handler(async ({ input, context, errors }) => {
		const result = await upsertProgress(context.db, context.auth.user.id, input);
		if (!result.ok)
			throw errors.CONFLICT({
				data: { code: 'stale_version' },
				message: 'تحدّث تقدمك من مكان آخر، حدّث الصفحة ثم حاول مرة أخرى.'
			});
		return { progress: progressDto(result.progress) };
	}),
	cancelLesson: os.cancelLesson.use(authed).handler(async ({ input, context, errors }) => {
		const { auth } = context;
		const lesson = await getLesson(context.db, input.id);
		if (!lesson) throw errors.NOT_FOUND({ data: { code: 'not_found' } });
		const isOwner =
			lesson.studentUserId === auth.user.id || lesson.studentEmail === auth.user.email;
		if (!isOwner && auth.profile.role === 'student')
			throw errors.FORBIDDEN({ data: { code: 'forbidden' } });
		const result = await cancelLesson(context.db, lesson, input.expectedVersion);
		if (!result.ok) {
			if (result.error === 'stale_version')
				throw errors.CONFLICT({
					data: { code: 'stale_version' },
					message: 'تغيّرت الحصة من مكان آخر، حدّث الصفحة ثم حاول مرة أخرى.'
				});
			throw errors.UNPROCESSABLE_CONTENT({ data: { code: 'not_cancellable' } });
		}
		return { id: lesson.id, status: 'cancelled', version: result.version };
	}),
	rescheduleLesson: os.rescheduleLesson.use(authed).handler(async ({ input, context, errors }) => {
		const { auth } = context;
		const lesson = await getLesson(context.db, input.id);
		if (!lesson) throw errors.NOT_FOUND({ data: { code: 'not_found' } });
		const isOwner =
			lesson.studentUserId === auth.user.id || lesson.studentEmail === auth.user.email;
		if (!isOwner && auth.profile.role === 'student')
			throw errors.FORBIDDEN({ data: { code: 'forbidden' } });
		if (lesson.status !== 'booked')
			throw errors.UNPROCESSABLE_CONTENT({ data: { code: 'not_reschedulable' } });
		const result = await rescheduleLesson(
			context.db,
			lesson,
			input.date,
			input.startMin,
			input.expectedVersion
		);
		if (!result.ok) {
			if (result.status === 422)
				throw errors.UNPROCESSABLE_CONTENT({ data: { code: 'slot_in_past' } });
			throw errors.CONFLICT({
				data: {
					code:
						result.error === 'group_full'
							? 'group_full'
							: result.error === 'stale_version'
								? 'stale_version'
								: result.error === 'state_conflict'
									? 'state_conflict'
									: 'slot_taken'
				}
			});
		}
		return { id: lesson.id, startsAt: result.startsAt.toISOString(), version: result.version };
	}),
	/* ---------- Teacher / admin ---------- */
	admin: {
		overview: os.admin.overview.use(adminOnly).handler(async ({ context }) => {
			const overview = await adminOverview(context.db);
			return {
				...overview,
				outbox: overview.outbox.map((o) => ({
					id: o.id,
					lessonId: o.lessonId,
					channel: o.channel,
					recipient: o.recipient,
					body: o.body,
					status: o.status,
					scheduledFor: o.scheduledFor,
					createdAt: o.createdAt
				}))
			};
		}),
		updateLesson: os.admin.updateLesson
			.use(adminOnly)
			.handler(async ({ input, context, errors }) => {
				const lesson = await getLesson(context.db, input.id);
				if (!lesson) throw errors.NOT_FOUND({ data: { code: 'not_found' } });
				const result = await adminUpdateLesson(context.db, lesson, {
					status: input.status,
					meetingLink: input.meetingLink,
					expectedVersion: input.expectedVersion
				});
				if (!result.ok)
					throw errors.CONFLICT({
						data: { code: result.error },
						message: 'تغيّرت الحصة من مكان آخر، حدّث الصفحة ثم حاول مرة أخرى.'
					});
				return { lesson: serializeLesson(result.lesson) };
			}),
		getAvailability: os.admin.getAvailability
			.use(adminOnly)
			.handler(async ({ context, errors }) => {
				const result = await getAvailability(context.db, context.auth.user.id);
				if (!result) throw errors.NOT_FOUND({ data: { code: 'no_teacher' } });
				return result;
			}),
		putAvailability: os.admin.putAvailability
			.use(adminOnly)
			.handler(async ({ input, context, errors }) => {
				const result = await putAvailability(
					context.db,
					context.auth.user.id,
					input.days,
					input.expectedVersion
				);
				if (!result.ok) {
					if (result.error === 'no_teacher')
						throw errors.NOT_FOUND({ data: { code: 'no_teacher' } });
					throw errors.CONFLICT({
						data: { code: 'stale_version' },
						message: 'تغيّرت المواعيد من مكان آخر، حدّث الصفحة ثم حاول مرة أخرى.'
					});
				}
				return { ok: true, version: result.version };
			})
	}
});
