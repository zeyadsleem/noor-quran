import { and, asc, eq } from 'drizzle-orm';
import { payloadFingerprint } from './hash';
import { contactLimitSpecs, enforceRateLimits } from './rate-limit';
import type { Db } from '../db';
import * as s from '../db/schema';
import { publicTeacher } from './serialize';

/** Public catalog reads: the one teacher + EGP packages. */
export async function listTeachers(db: Db, filter: { track?: string; language?: string } = {}) {
	const rows = await db.select().from(s.teachers).where(eq(s.teachers.active, true));
	return rows
		.map(publicTeacher)
		.filter(
			(t) =>
				(!filter.track || t.tracks.includes(filter.track)) &&
				(!filter.language || t.languages.includes(filter.language))
		);
}

export async function listPackages(db: Db) {
	const rows = await db
		.select()
		.from(s.packages)
		.where(eq(s.packages.active, true))
		.orderBy(asc(s.packages.sort));
	// priceUsd is a legacy column, always 0; EGP is the only public price.
	return rows.map(({ priceUsd: _legacyUsd, ...pkg }) => pkg);
}

export type ContactResult =
	| { ok: true }
	| { ok: false; error: 'idempotency_conflict'; status: 409 }
	| { ok: false; error: 'rate_limited'; status: 429; retryAfterSec: number };

/**
 * Contact message with idempotency + rate limiting: a lost-response
 * retry replays as success with one stored message, the same key with
 * a different message is a 409, and a script is throttled atomically
 * per IP and per email. The unique (email, key) index is the guard;
 * the pre-read only shapes the replay/conflict answer.
 */
export async function createContactMessage(
	db: Db,
	body: {
		name: string;
		email: string;
		phone?: string;
		message: string;
		idempotencyKey: string;
	},
	clientIp = 'unknown'
): Promise<ContactResult> {
	const email = body.email.trim().toLowerCase();
	const fingerprint = await payloadFingerprint({
		name: body.name.trim(),
		email,
		phone: body.phone ?? '',
		message: body.message
	});
	const [existing] = await db
		.select()
		.from(s.contactMessages)
		.where(
			and(
				eq(s.contactMessages.email, email),
				eq(s.contactMessages.idempotencyKey, body.idempotencyKey)
			)
		)
		.limit(1);
	if (existing) {
		if (existing.idempotencyFingerprint && existing.idempotencyFingerprint !== fingerprint)
			return { ok: false, error: 'idempotency_conflict', status: 409 };
		return { ok: true };
	}
	const limited = await enforceRateLimits(db, contactLimitSpecs(clientIp, email));
	if (!limited.allowed)
		return { ok: false, error: 'rate_limited', status: 429, retryAfterSec: limited.retryAfterSec };
	const inserted = await db
		.insert(s.contactMessages)
		.values({
			name: body.name,
			email,
			phone: body.phone ?? '',
			message: body.message,
			idempotencyKey: body.idempotencyKey,
			idempotencyFingerprint: fingerprint
		})
		.onConflictDoNothing()
		.returning({ id: s.contactMessages.id });
	if (inserted.length) return { ok: true };
	// Concurrent replay won the unique index: verify its payload.
	const [winner] = await db
		.select()
		.from(s.contactMessages)
		.where(
			and(
				eq(s.contactMessages.email, email),
				eq(s.contactMessages.idempotencyKey, body.idempotencyKey)
			)
		)
		.limit(1);
	if (winner?.idempotencyFingerprint && winner.idempotencyFingerprint !== fingerprint)
		return { ok: false, error: 'idempotency_conflict', status: 409 };
	return { ok: true };
}
