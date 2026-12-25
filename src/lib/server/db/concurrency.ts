import { sql } from 'drizzle-orm';
import type { Db } from './index';
import * as s from './schema';

/**
 * Concurrency guards that live inside SQLite/D1 itself (Zeyad's
 * 2026-12-24 race-condition rules): the booking claim is enforced by
 * triggers on `lessons`, so two simultaneous requests cannot both win
 * the same seat even if both read a free slot first. Applied on every
 * boot (idempotent) so an already-live D1 gains the guards without a
 * manual migration; fresh databases get them from migrations/0000 too.
 */

const CLASH = `
	EXISTS (
		SELECT 1 FROM lessons l
		WHERE l.teacher_id = NEW.teacher_id
			AND l.id <> NEW.id
			AND l.status <> 'cancelled'
			AND l.starts_at < NEW.ends_at
			AND NEW.starts_at < l.ends_at
			AND (NEW.mode = 'individual' OR l.mode = 'individual' OR l.track <> NEW.track)
	)`;

const GROUP_COUNT = `(
	SELECT COUNT(*) FROM lessons l
	WHERE l.teacher_id = NEW.teacher_id
		AND l.id <> NEW.id
		AND l.status <> 'cancelled'
		AND l.starts_at < NEW.ends_at
		AND NEW.starts_at < l.ends_at
		AND l.mode = 'group'
		AND l.track = NEW.track
)`;

export const CONCURRENCY_DDL: string[] = [
	`CREATE UNIQUE INDEX IF NOT EXISTS availability_teacher_day_idx
		ON availability (teacher_id, day_of_week)`,
	`CREATE UNIQUE INDEX IF NOT EXISTS lessons_idempotency_idx
		ON lessons (student_email, idempotency_key)
		WHERE idempotency_key IS NOT NULL`,
	`CREATE UNIQUE INDEX IF NOT EXISTS subs_idempotency_idx
		ON subscriptions (student_email, package_id, idempotency_key)
		WHERE idempotency_key IS NOT NULL`,
	`CREATE UNIQUE INDEX IF NOT EXISTS subs_one_active_user_idx
		ON subscriptions (student_user_id, package_id)
		WHERE status = 'active' AND student_user_id IS NOT NULL`,
	`CREATE UNIQUE INDEX IF NOT EXISTS subs_one_active_email_idx
		ON subscriptions (student_email, package_id)
		WHERE status = 'active' AND student_user_id IS NULL`,
	`CREATE UNIQUE INDEX IF NOT EXISTS contact_idempotency_idx
		ON contact_messages (email, idempotency_key)
		WHERE idempotency_key IS NOT NULL`,
	`CREATE TABLE IF NOT EXISTS rate_limits (
		key TEXT PRIMARY KEY,
		count INTEGER NOT NULL DEFAULT 0,
		window_start INTEGER NOT NULL
	)`,
	`CREATE TABLE IF NOT EXISTS bootstrap_state (
		id INTEGER PRIMARY KEY,
		version INTEGER NOT NULL DEFAULT 0,
		claimed_at INTEGER NOT NULL DEFAULT 0,
		completed_at INTEGER,
		claim_token TEXT
	)`,
	// Atomic seat claim on insert: overlap, group capacity, the
	// availability version the booking was checked against, and proof
	// that this request's conditional balance debit actually happened
	// (debit_token) are all rechecked inside the INSERT statement.
	`CREATE TRIGGER IF NOT EXISTS lessons_booking_guard_insert_v1
	BEFORE INSERT ON lessons
	WHEN NEW.status = 'booked'
	BEGIN
		SELECT RAISE(ABORT, 'slot_taken') WHERE ${CLASH};
		SELECT RAISE(ABORT, 'group_full')
			WHERE NEW.mode = 'group' AND ${GROUP_COUNT} >= NEW.capacity;
		SELECT RAISE(ABORT, 'availability_changed')
			WHERE NEW.availability_version IS NOT NULL AND NOT EXISTS (
				SELECT 1 FROM teachers t
				WHERE t.id = NEW.teacher_id AND t.active = 1
					AND t.availability_version = NEW.availability_version
			);
		SELECT RAISE(ABORT, 'balance_unavailable')
			WHERE NEW.subscription_id IS NOT NULL
				AND NEW.idempotency_key IS NOT NULL
				AND NOT EXISTS (
					SELECT 1 FROM subscriptions sub
					WHERE sub.id = NEW.subscription_id
						AND sub.debit_token = NEW.idempotency_key
				);
	END`,
	// Same claim on reschedule / revive; plain teacher reassignment by
	// the seed convergence is not a booking claim and is skipped.
	`CREATE TRIGGER IF NOT EXISTS lessons_booking_guard_update_v1
	BEFORE UPDATE OF teacher_id, starts_at, ends_at, mode, track, status, availability_version
	ON lessons
	WHEN NEW.status = 'booked' AND (
		OLD.status <> 'booked'
		OR OLD.starts_at <> NEW.starts_at
		OR OLD.ends_at <> NEW.ends_at
		OR OLD.mode <> NEW.mode
		OR OLD.track <> NEW.track
	)
	BEGIN
		SELECT RAISE(ABORT, 'slot_taken') WHERE ${CLASH};
		SELECT RAISE(ABORT, 'group_full')
			WHERE NEW.mode = 'group' AND ${GROUP_COUNT} >= NEW.capacity;
		SELECT RAISE(ABORT, 'availability_changed')
			WHERE NEW.availability_version IS NOT NULL
				AND (OLD.availability_version IS NULL
					OR NEW.availability_version <> OLD.availability_version)
				AND NOT EXISTS (
					SELECT 1 FROM teachers t
					WHERE t.id = NEW.teacher_id AND t.active = 1
						AND t.availability_version = NEW.availability_version
				);
	END`
];

const COLUMNS: Array<[string, string, string]> = [
	['teachers', 'availability_version', 'INTEGER NOT NULL DEFAULT 0'],
	['subscriptions', 'idempotency_key', 'TEXT'],
	['subscriptions', 'debit_token', 'TEXT'],
	['subscriptions', 'refund_token', 'TEXT'],
	['lessons', 'idempotency_key', 'TEXT'],
	['lessons', 'availability_version', 'INTEGER'],
	['lessons', 'cancel_token', 'TEXT'],
	['lessons', 'version', 'INTEGER NOT NULL DEFAULT 0'],
	['lessons', 'idempotency_fingerprint', 'TEXT'],
	['progress', 'version', 'INTEGER NOT NULL DEFAULT 0'],
	['contact_messages', 'idempotency_key', 'TEXT'],
	['contact_messages', 'idempotency_fingerprint', 'TEXT']
];

async function addMissingColumns(db: Db) {
	for (const [table, column, type] of COLUMNS) {
		const cols = await db.all<{ name: string }>(sql.raw(`PRAGMA table_info(${table})`));
		if (cols.some((c) => c.name === column)) continue;
		try {
			await db.run(sql.raw(`ALTER TABLE ${table} ADD COLUMN ${column} ${type}`));
		} catch (error) {
			// A concurrent isolate may have added it first.
			if (!/duplicate column/i.test(String(error))) throw error;
		}
	}
}

/** Collapse duplicate availability rows (same teacher/day) before the unique index. */
async function dedupeAvailability(db: Db) {
	await db.run(sql`
		DELETE FROM availability
		WHERE rowid NOT IN (
			SELECT MAX(rowid) FROM availability GROUP BY teacher_id, day_of_week
		)`);
}

/**
 * Repair pre-guard data so the one-active-subscription indexes can be
 * created: normalize spent subscriptions, then merge duplicate active
 * ones (summing totals/used so no balance is lost) into the oldest.
 */
async function mergeDuplicateActiveSubscriptions(db: Db) {
	await db.run(sql`
		UPDATE subscriptions SET status = 'exhausted'
		WHERE status = 'active' AND used_sessions >= total_sessions`);
	const active = await db
		.select()
		.from(s.subscriptions)
		.where(sql`${s.subscriptions.status} = 'active'`)
		.orderBy(s.subscriptions.createdAt);
	const groups = new Map<string, typeof active>();
	for (const sub of active) {
		const key = `${sub.studentUserId ?? `email:${sub.studentEmail.toLowerCase()}`}|${sub.packageId}`;
		groups.set(key, [...(groups.get(key) ?? []), sub]);
	}
	for (const group of groups.values()) {
		if (group.length < 2) continue;
		const [keeper, ...dupes] = group;
		const total = group.reduce((n, x) => n + x.totalSessions, 0);
		const used = group.reduce((n, x) => n + x.usedSessions, 0);
		for (const dupe of dupes) {
			await db
				.update(s.lessons)
				.set({ subscriptionId: keeper.id })
				.where(sql`${s.lessons.subscriptionId} = ${dupe.id}`);
			await db.delete(s.subscriptions).where(sql`${s.subscriptions.id} = ${dupe.id}`);
		}
		await db
			.update(s.subscriptions)
			.set({
				totalSessions: total,
				usedSessions: used,
				status: used >= total ? 'exhausted' : 'active'
			})
			.where(sql`${s.subscriptions.id} = ${keeper.id}`);
	}
}

/** Idempotent: safe on every boot and across concurrent isolates. */
export async function ensureConcurrencySchema(db: Db) {
	await addMissingColumns(db);
	await dedupeAvailability(db);
	await mergeDuplicateActiveSubscriptions(db);
	for (const statement of CONCURRENCY_DDL) await db.run(sql.raw(statement));
}
