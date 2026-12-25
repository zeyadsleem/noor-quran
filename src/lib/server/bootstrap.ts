import { eq, sql } from 'drizzle-orm';
import { getDb } from './db';
import { ensureConcurrencySchema } from './db/concurrency';
import * as s from './db/schema';
import { getEnv } from './env';
import { getAuth } from './auth';
import { seedDemo, DEMO_STUDENT_EMAIL, DEMO_TEACHER_EMAIL, DEMO_PASSWORD } from './seed';
import { createRetryGate, runBootstrapOnce } from './bootstrap-state';
import { withTimeout } from './timeout';
// Bundled migration so a fresh DB (local file or new D1) self-provisions
// on first request; Alchemy deploy needs no D1 migrations option.
import migrationSql from '../../../migrations/0000_noor.sql?raw';

/**
 * Bump whenever DDL (db/concurrency.ts), the seed, or convergence
 * rules change: bootstrap work runs once per version across all
 * isolates (bootstrap-state.ts), and a completed version is a single
 * read on cold start — no write storm, no per-request retry loop.
 * v2 (2026-12-25): rate_limits + CAS version columns + idempotency
 * fingerprints + bootstrap_state itself.
 */
const BOOTSTRAP_VERSION = 2;
const BOOTSTRAP_TIMEOUT_MS = 30_000;

const gate = createRetryGate(async () => {
	await withTimeout(bootstrap(), BOOTSTRAP_TIMEOUT_MS, 'bootstrap');
});

export function ensureReady(): Promise<void> {
	return gate.run().catch((error) => {
		console.error('[noor] bootstrap failed', error);
		throw error;
	});
}

async function ensureUser(email: string, name: string) {
	const db = getDb();
	let [u] = await db.select().from(s.user).where(eq(s.user.email, email)).limit(1);
	if (!u) {
		try {
			await getAuth().api.signUpEmail({ body: { name, email, password: DEMO_PASSWORD } });
		} catch {
			/* concurrent isolate may have created it */
		}
		[u] = await db.select().from(s.user).where(eq(s.user.email, email)).limit(1);
	}
	if (!u) throw new Error(`Failed to create demo user ${email}`);
	return u;
}

async function bootstrap() {
	const db = getDb();
	const tables = await db.all<{ name: string }>(
		sql`SELECT name FROM sqlite_master WHERE type = 'table'
			AND name IN ('teachers', 'bootstrap_state')`
	);
	const names = new Set(tables.map((t) => t.name));
	if (!names.has('teachers')) {
		for (const statement of migrationSql.split('--> statement-breakpoint')) {
			const trimmed = statement.trim();
			if (trimmed) await db.run(sql.raw(trimmed));
		}
		names.add('bootstrap_state'); // bundled migration creates it
	}
	if (!names.has('bootstrap_state')) {
		await db.run(sql`CREATE TABLE IF NOT EXISTS bootstrap_state (
			id INTEGER PRIMARY KEY,
			version INTEGER NOT NULL DEFAULT 0,
			claimed_at INTEGER NOT NULL DEFAULT 0,
			completed_at INTEGER,
			claim_token TEXT
		)`);
	}
	// The seed flag is part of the version so toggling SEED_DEMO
	// re-runs convergence exactly once instead of never (or always).
	const seed = getEnv().SEED_DEMO !== 'false';
	const version = BOOTSTRAP_VERSION * 2 + (seed ? 1 : 0);
	await runBootstrapOnce(db, version, async () => {
		// Race-condition guards (triggers/unique indexes/CAS columns)
		// on databases created before they existed.
		await ensureConcurrencySchema(db);
		if (!seed) return;
		// seedDemo is resumable/idempotent; it now runs once per
		// bootstrap version, not on every cold isolate.
		const student = await ensureUser(DEMO_STUDENT_EMAIL, 'طالب تجريبي');
		const teacher = await ensureUser(DEMO_TEACHER_EMAIL, 'الشيخ محمد الكومي');
		if (teacher.name !== 'الشيخ محمد الكومي')
			await db.update(s.user).set({ name: 'الشيخ محمد الكومي' }).where(eq(s.user.id, teacher.id));
		await seedDemo(db, student.id, teacher.id);
	});
}
