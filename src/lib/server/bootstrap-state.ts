import { sql } from 'drizzle-orm';
import type { Db } from './db';
import { backoffMs, sleep } from './timeout';

/**
 * Bootstrap single-flight + circuit breaker (2026-12-25 extended audit:
 * every cold isolate re-ran write-heavy seed/convergence, and a D1
 * outage turned each request into a fresh full bootstrap attempt —
 * a self-inflicted retry-storm).
 *
 * Cross-isolate: one row in `bootstrap_state`. The isolate that wins
 * the atomic claim runs the work exactly once per version; everyone
 * else polls the row (bounded) and then serves. A claim older than
 * the lease is presumed crashed and can be taken over with a CAS on
 * (claimed_at, claim_token). Completion stamps the version, so later
 * cold isolates do ONE read and no writes at all. Bump
 * BOOTSTRAP_VERSION in bootstrap.ts whenever DDL/seed/convergence
 * changes, otherwise the new work will not run on an existing DB.
 *
 * In-isolate: `createRetryGate` caches success forever, shares one
 * in-flight attempt across concurrent callers, and after a failure
 * fails fast for a backoff+jitter cooldown instead of letting every
 * request retry the whole bootstrap.
 */

export const BOOTSTRAP_LEASE_MS = 120_000;
const POLL_BUDGET_MS = 8_000;

interface StateRow {
	version: number;
	claimed_at: number;
	completed_at: number | null;
	claim_token: string | null;
}

async function readState(db: Db): Promise<StateRow | null> {
	const rows = await db.all<StateRow>(
		sql`SELECT version, claimed_at, completed_at, claim_token FROM bootstrap_state WHERE id = 1`
	);
	return rows[0] ?? null;
}

export type BootstrapOutcome = 'completed' | 'already-complete';

/**
 * Run `work` iff the stored version differs from `version`, exactly
 * once across isolates. Throws if another isolate holds a fresh claim
 * beyond the poll budget, or if `work` itself fails (claim released
 * so a later retry can take over immediately).
 */
export async function runBootstrapOnce(
	db: Db,
	version: number,
	work: () => Promise<void>,
	opts: { now?: () => number; pollBudgetMs?: number; leaseMs?: number } = {}
): Promise<BootstrapOutcome> {
	const now = opts.now ?? Date.now;
	const leaseMs = opts.leaseMs ?? BOOTSTRAP_LEASE_MS;
	const deadline = now() + (opts.pollBudgetMs ?? POLL_BUDGET_MS);
	const token = crypto.randomUUID();
	let attempt = 0;

	for (;;) {
		const state = await readState(db);
		if (state && state.version === version && state.completed_at !== null)
			return 'already-complete';

		const claimable =
			!state ||
			state.claimed_at <= now() - leaseMs ||
			(state.completed_at !== null && state.version !== version);
		if (claimable) {
			// Atomic claim: insert-if-absent, or CAS on the exact row we
			// read (claimed_at + token) so two takeover attempts cannot
			// both win.
			const claimed = !state
				? await db.all<{ id: number }>(sql`
						INSERT INTO bootstrap_state (id, version, claimed_at, completed_at, claim_token)
						VALUES (1, 0, ${now()}, NULL, ${token})
						ON CONFLICT(id) DO NOTHING
						RETURNING id`)
				: await db.all<{ id: number }>(sql`
						UPDATE bootstrap_state
						SET claimed_at = ${now()}, claim_token = ${token}, completed_at = NULL
						WHERE id = 1
							AND claimed_at = ${state.claimed_at}
							AND claim_token IS ${state.claim_token}
						RETURNING id`);
			if (claimed.length) {
				try {
					await work();
				} catch (error) {
					// Release the claim so the next attempt (after the
					// caller's circuit-breaker cooldown) is not stuck
					// behind our lease.
					await db
						.run(
							sql`UPDATE bootstrap_state SET claimed_at = 0, claim_token = NULL
								WHERE id = 1 AND claim_token = ${token}`
						)
						.catch(() => {});
					throw error;
				}
				const done = await db.all<{ id: number }>(sql`
					UPDATE bootstrap_state
					SET version = ${version}, completed_at = ${now()}
					WHERE id = 1 AND claim_token = ${token}
					RETURNING id`);
				if (!done.length)
					throw new Error('bootstrap claim lost before completion (lease takeover)');
				return 'completed';
			}
			// Lost the claim race: fall through to polling.
		}

		if (now() >= deadline)
			throw new Error('bootstrap in progress on another isolate; retry shortly');
		await sleep(150 + backoffMs(attempt++, 100, 600));
	}
}

export interface RetryGate {
	run(): Promise<void>;
	/** Test/diagnostic view of the breaker. */
	state(): { failures: number; cooldownUntil: number; ready: boolean };
}

/**
 * In-isolate gate: one shared attempt, success cached, failures open
 * the circuit for min(cap, base * 2^failures) + jitter during which
 * callers fail fast with the cached error and touch nothing.
 */
export function createRetryGate(
	work: () => Promise<void>,
	opts: { baseMs?: number; capMs?: number; now?: () => number; random?: () => number } = {}
): RetryGate {
	const baseMs = opts.baseMs ?? 5_000;
	const capMs = opts.capMs ?? 60_000;
	const now = opts.now ?? Date.now;
	const random = opts.random ?? Math.random;
	let ready: Promise<void> | null = null;
	let failures = 0;
	let cooldownUntil = 0;
	let lastError: unknown = null;
	let done = false;

	return {
		run() {
			if (done) return Promise.resolve();
			if (ready) return ready;
			if (now() < cooldownUntil) return Promise.reject(lastError);
			ready = work().then(
				() => {
					done = true;
					failures = 0;
					ready = null;
				},
				(error) => {
					failures++;
					lastError = error;
					cooldownUntil = now() + baseMs + backoffMs(failures, baseMs, capMs, random);
					ready = null;
					throw error;
				}
			);
			return ready;
		},
		state: () => ({ failures, cooldownUntil, ready: done })
	};
}
