import { sql } from 'drizzle-orm';
import type { Db } from '../db';
import { sha256Hex } from './hash';

/**
 * D1/SQLite-backed fixed-window rate limiting for public mutations
 * (2026-12-25 extended audit: createBooking/contact had none, so a
 * script could fill the teacher's schedule with trial lessons).
 *
 * The counter claim is ONE atomic upsert: the window reset and the
 * increment happen inside the same statement, so N simultaneous
 * requests get N distinct counts and exactly `limit` of them pass —
 * no read-then-write. Subjects (IP/email) are hashed before storage.
 * Rejected attempts also increment, so hammering never extends the
 * window but also never slips through. Expired rows are swept
 * opportunistically when a fresh window opens (bounded, indexed by PK
 * scan over a small table; max window is 24h so the sweep horizon is
 * 25h).
 */

export interface RateLimitResult {
	allowed: boolean;
	count: number;
	limit: number;
	retryAfterSec: number;
}

const SWEEP_HORIZON_MS = 25 * 3600_000;

export async function claimRateLimit(
	db: Db,
	bucket: string,
	subject: string,
	limit: number,
	windowMs: number,
	now = Date.now()
): Promise<RateLimitResult> {
	const key = `${bucket}:${(await sha256Hex(subject.toLowerCase())).slice(0, 32)}`;
	const rows = await db.all<{ count: number; window_start: number }>(sql`
		INSERT INTO rate_limits (key, count, window_start)
		VALUES (${key}, 1, ${now})
		ON CONFLICT(key) DO UPDATE SET
			count = CASE WHEN rate_limits.window_start <= ${now - windowMs}
				THEN 1 ELSE rate_limits.count + 1 END,
			window_start = CASE WHEN rate_limits.window_start <= ${now - windowMs}
				THEN ${now} ELSE rate_limits.window_start END
		RETURNING count, window_start`);
	const row = rows[0];
	const count = row?.count ?? 1;
	const windowStart = row?.window_start ?? now;
	if (count === 1) {
		// Fresh window: sweep counters no bucket can still be using.
		await db
			.run(sql`DELETE FROM rate_limits WHERE window_start < ${now - SWEEP_HORIZON_MS}`)
			.catch(() => {});
	}
	return {
		allowed: count <= limit,
		count,
		limit,
		retryAfterSec: Math.max(1, Math.ceil((windowStart + windowMs - now) / 1000))
	};
}

/** Client IP behind Cloudflare; never trust a bare forwarded chain. */
export function clientIp(headers: Headers): string {
	const cf = headers.get('cf-connecting-ip')?.trim();
	if (cf) return cf;
	const forwarded = headers.get('x-forwarded-for')?.split(',')[0]?.trim();
	return forwarded || 'unknown';
}

export interface PublicLimitSpec {
	bucket: string;
	subject: string;
	limit: number;
	windowMs: number;
}

/**
 * Claim every bucket; the first exhausted one decides. Buckets are
 * claimed in order (IP first) so an IP flood cannot burn a victim
 * email's quota before being stopped itself... except the IP claim
 * itself: a shared NAT IP hitting the cap blocks its users for the
 * window, which is why IP limits are generous vs email limits.
 */
export async function enforceRateLimits(
	db: Db,
	specs: PublicLimitSpec[]
): Promise<{ allowed: true } | { allowed: false; retryAfterSec: number; bucket: string }> {
	for (const spec of specs) {
		const result = await claimRateLimit(db, spec.bucket, spec.subject, spec.limit, spec.windowMs);
		if (!result.allowed)
			return { allowed: false, retryAfterSec: result.retryAfterSec, bucket: spec.bucket };
	}
	return { allowed: true };
}

const MIN = 60_000;

/** Booking attempts: generous for a human booking a package of lessons,
 * hard stop for a script filling the schedule. Trials are tighter per
 * email (free lessons are the abuse vector). */
export function bookingLimitSpecs(ip: string, email: string, isTrial: boolean): PublicLimitSpec[] {
	const specs: PublicLimitSpec[] = [
		{ bucket: 'booking-ip', subject: ip, limit: 12, windowMs: 10 * MIN },
		{ bucket: 'booking-email', subject: email, limit: 10, windowMs: 60 * MIN }
	];
	if (isTrial)
		specs.push({
			bucket: 'booking-trial-email',
			subject: email,
			limit: 2,
			windowMs: 24 * 60 * MIN
		});
	return specs;
}

export function contactLimitSpecs(ip: string, email: string): PublicLimitSpec[] {
	return [
		{ bucket: 'contact-ip', subject: ip, limit: 5, windowMs: 10 * MIN },
		{ bucket: 'contact-email', subject: email, limit: 3, windowMs: 60 * MIN }
	];
}
