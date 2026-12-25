import { describe, expect, it, beforeEach, vi } from 'vite-plus/test';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createClient } from '@libsql/client/node';
import { drizzle } from 'drizzle-orm/libsql';
import { eq, sql } from 'drizzle-orm';
import * as s from '../src/lib/server/db/schema';
import type { Db } from '../src/lib/server/db';
import { ensureConcurrencySchema } from '../src/lib/server/db/concurrency';
import {
	adminUpdateLesson,
	cancelLesson,
	createBooking,
	rescheduleLesson,
	type BookingInput
} from '../src/lib/server/services/booking';
import { getAvailability, putAvailability, adminOverview } from '../src/lib/server/services/admin';
import { upsertProgress } from '../src/lib/server/services/student';
import { createContactMessage } from '../src/lib/server/services/catalog';
import { claimRateLimit } from '../src/lib/server/services/rate-limit';
import { createRetryGate, runBootstrapOnce } from '../src/lib/server/bootstrap-state';
import { withTimeout, TimeoutError } from '../src/lib/server/timeout';
import { fetchWithTimeout } from '../src/lib/rpc/client';
import { addDays, dayOfWeek, localDateStr } from '../src/lib/domain/slots';

/**
 * Extended-concurrency release gate (2026-12-25 audit): retry-storms,
 * lost-response replays (same payload = original result, changed
 * payload = 409), stale-tab CAS, atomic rate limiting, bootstrap
 * single-flight/circuit-breaker, and bounded waits. Two DB connections
 * simulate two Worker isolates, as in concurrency.test.ts.
 */

let dbA: Db;
let dbB: Db;
let teacherId: string;
let indPkg: string;
let date: string;
let studentId: string;

function makeDb(path: string): Db {
	return drizzle(createClient({ url: `file:${path}` }), { schema: s }) as unknown as Db;
}

beforeEach(async () => {
	const dir = mkdtempSync(join(tmpdir(), 'noor-ext-'));
	const path = join(dir, 'test.db');
	dbA = makeDb(path);
	dbB = makeDb(path);
	for (const db of [dbA, dbB]) {
		await db.run(sql`PRAGMA journal_mode = WAL`);
		await db.run(sql`PRAGMA busy_timeout = 5000`);
	}
	const migration = readFileSync(join(process.cwd(), 'migrations/0000_noor.sql'), 'utf8');
	for (const statement of migration.split('--> statement-breakpoint')) {
		const trimmed = statement.trim();
		if (trimmed) await dbA.run(sql.raw(trimmed));
	}
	await ensureConcurrencySchema(dbA);
	const [teacher] = await dbA
		.insert(s.teachers)
		.values({
			slug: 'mohamed-elkoumi',
			nameAr: 'الشيخ محمد الكومي',
			nameEn: 'Sheikh Mohamed El-Koumi',
			tracks: JSON.stringify(['hifz', 'tajweed', 'qaida', 'arabic']),
			active: true
		})
		.returning();
	teacherId = teacher.id;
	await dbA.insert(s.availability).values(
		[0, 1, 2, 3, 4, 5, 6].map((day) => ({
			teacherId,
			dayOfWeek: day,
			startMin: 9 * 60,
			endMin: 21 * 60,
			isOpen: day !== 5
		}))
	);
	const [pkg] = await dbA
		.insert(s.packages)
		.values({
			slug: 'ind-4',
			nameAr: 'الأساسية',
			nameEn: 'Starter',
			mode: 'individual',
			sessions: 4,
			priceUsd: 0,
			priceEgp: 300
		})
		.returning();
	indPkg = pkg.id;
	const [student] = await dbA
		.insert(s.user)
		.values({
			id: crypto.randomUUID(),
			name: 'طالب',
			email: 'student@example.com',
			createdAt: new Date(),
			updatedAt: new Date()
		})
		.returning();
	studentId = student.id;
	date = addDays(localDateStr(new Date(), 'Africa/Cairo'), 7);
	while (dayOfWeek(date) === 5) date = addDays(date, 1);
});

const booking = (over: Partial<BookingInput> = {}): BookingInput => ({
	track: 'hifz',
	teacherId,
	mode: 'individual',
	isTrial: false,
	packageId: indPkg,
	date,
	startMin: 17 * 60,
	timezone: 'Africa/Cairo',
	studentName: 'طالب',
	studentEmail: 'a@example.com',
	studentPhone: '+201000000000',
	idempotencyKey: crypto.randomUUID(),
	clientIp: '203.0.113.1',
	...over
});

describe('retry-storm: booking + contact', () => {
	it('20 sequential replays of one booking intent: one lesson, one debit', async () => {
		const key = crypto.randomUUID();
		const results = [];
		for (let i = 0; i < 20; i++)
			results.push(await createBooking(i % 2 ? dbA : dbB, booking({ idempotencyKey: key })));
		expect(results.every((r) => r.ok)).toBe(true);
		const refs = new Set(results.map((r) => (r.ok ? r.lesson.referenceCode : '')));
		expect(refs.size).toBe(1);
		expect(await dbA.select().from(s.lessons)).toHaveLength(1);
		expect((await dbA.select().from(s.subscriptions))[0].usedSessions).toBe(1);
		expect(await dbA.select().from(s.outbox)).toHaveLength(2);
	});

	it('20 concurrent same-key bookings: one lesson; rest replay or 429, never duplicate', async () => {
		const key = crypto.randomUUID();
		const results = await Promise.all(
			Array.from({ length: 20 }, (_, i) =>
				createBooking(
					i % 2 ? dbA : dbB,
					booking({ idempotencyKey: key, clientIp: `203.0.113.${i}` })
				)
			)
		);
		expect(await dbA.select().from(s.lessons)).toHaveLength(1);
		expect((await dbA.select().from(s.subscriptions))[0].usedSessions).toBe(1);
		const refs = new Set(
			results.filter((r) => r.ok).map((r) => (r.ok ? r.lesson.referenceCode : ''))
		);
		expect(refs.size).toBe(1);
		for (const r of results) if (!r.ok) expect(r.status).toBe(429);
	});

	it('10 concurrent distinct bookings for one slot: exactly one wins', async () => {
		const results = await Promise.all(
			Array.from({ length: 10 }, (_, i) =>
				createBooking(
					i % 2 ? dbA : dbB,
					booking({ studentEmail: `u${i}@example.com`, clientIp: `198.51.100.${i}` })
				)
			)
		);
		expect(results.filter((r) => r.ok)).toHaveLength(1);
		expect(await dbA.select().from(s.lessons)).toHaveLength(1);
	});

	it('same key + changed payload = 409 idempotency_conflict, original untouched', async () => {
		const key = crypto.randomUUID();
		const first = await createBooking(dbA, booking({ idempotencyKey: key }));
		expect(first.ok).toBe(true);
		const changed = await createBooking(dbB, booking({ idempotencyKey: key, startMin: 18 * 60 }));
		expect(changed).toMatchObject({ ok: false, error: 'idempotency_conflict', status: 409 });
		expect(await dbA.select().from(s.lessons)).toHaveLength(1);
	});

	it('contact: sequential replay one row; changed payload 409; concurrent storm one row', async () => {
		const key = crypto.randomUUID();
		const body = {
			name: 'زائر',
			email: 'visitor@example.com',
			message: 'أريد الاستفسار عن الحصص',
			idempotencyKey: key
		};
		for (let i = 0; i < 10; i++)
			expect(await createContactMessage(dbA, body, '203.0.113.9')).toEqual({ ok: true });
		expect(await dbA.select().from(s.contactMessages)).toHaveLength(1);
		expect(
			await createContactMessage(dbB, { ...body, message: 'رسالة مختلفة تمامًا' }, '203.0.113.9')
		).toMatchObject({ ok: false, error: 'idempotency_conflict', status: 409 });
		expect(await dbA.select().from(s.contactMessages)).toHaveLength(1);

		const stormKey = crypto.randomUUID();
		const storm = await Promise.all(
			Array.from({ length: 10 }, (_, i) =>
				createContactMessage(
					i % 2 ? dbA : dbB,
					{ ...body, email: 'storm@example.com', idempotencyKey: stormKey },
					`198.51.100.${i}`
				)
			)
		);
		const rows = await dbA
			.select()
			.from(s.contactMessages)
			.where(eq(s.contactMessages.email, 'storm@example.com'));
		expect(rows).toHaveLength(1);
		for (const r of storm) if (!r.ok) expect(r.status).toBe(429);
	});
});

describe('rate limiting (atomic claim)', () => {
	it('20 parallel claims, limit 5: exactly 5 pass, counts are distinct', async () => {
		const results = await Promise.all(
			Array.from({ length: 20 }, (_, i) =>
				claimRateLimit(i % 2 ? dbA : dbB, 'test-bucket', 'subject', 5, 60_000)
			)
		);
		expect(results.filter((r) => r.allowed)).toHaveLength(5);
		expect(new Set(results.map((r) => r.count)).size).toBe(20);
		expect(results.find((r) => !r.allowed)?.retryAfterSec).toBeGreaterThan(0);
	});

	it('booking flood from one IP is throttled with 429 after the cap', async () => {
		let last;
		for (let i = 0; i < 13; i++) {
			last = await createBooking(
				dbA,
				booking({
					isTrial: true,
					packageId: undefined,
					studentEmail: `trial${i}@example.com`,
					clientIp: '192.0.2.77',
					date: addDays(date, Math.floor(i / 12)),
					startMin: (9 + (i % 12)) * 60
				})
			);
			if (i < 12) expect(last.ok).toBe(true);
		}
		expect(last).toMatchObject({ ok: false, error: 'rate_limited', status: 429 });
		expect(await dbA.select().from(s.lessons)).toHaveLength(12);
	});

	it('trial abuse per email: third trial in a day is throttled', async () => {
		const trial = (startMin: number, ip: string) =>
			createBooking(
				dbA,
				booking({
					isTrial: true,
					packageId: undefined,
					studentEmail: 'abuse@example.com',
					clientIp: ip,
					startMin
				})
			);
		expect((await trial(10 * 60, '192.0.2.1')).ok).toBe(true);
		expect((await trial(11 * 60, '192.0.2.2')).ok).toBe(true);
		expect(await trial(12 * 60, '192.0.2.3')).toMatchObject({
			ok: false,
			error: 'rate_limited',
			status: 429
		});
	});
});

describe('stale-CAS: progress / availability / meetingLink', () => {
	const progress = (over = {}) => ({
		surahNumber: 67,
		surahAr: 'الملك',
		surahEn: 'Al-Mulk',
		ayahsTotal: 30,
		ayahsDone: 10,
		status: 'in_progress' as const,
		expectedVersion: 0,
		...over
	});

	it('progress: stale tab cannot move it backwards; replay is a no-op success', async () => {
		const created = await upsertProgress(dbA, studentId, progress());
		expect(created).toMatchObject({ ok: true, progress: { ayahsDone: 10, version: 1 } });
		// Stale tab (still expects no row) with different values.
		expect(await upsertProgress(dbB, studentId, progress({ ayahsDone: 3 }))).toMatchObject({
			ok: false,
			error: 'stale_version',
			currentVersion: 1
		});
		// Lost-response replay of the exact same save.
		expect(await upsertProgress(dbB, studentId, progress())).toMatchObject({
			ok: true,
			progress: { ayahsDone: 10, version: 1 }
		});
		// Fresh tab advances.
		expect(
			await upsertProgress(dbA, studentId, progress({ ayahsDone: 18, expectedVersion: 1 }))
		).toMatchObject({ ok: true, progress: { ayahsDone: 18, version: 2 } });
		const [row] = await dbA.select().from(s.progress);
		expect(row.ayahsDone).toBe(18);
		expect(row.version).toBe(2);
	});

	it('progress: two concurrent saves on one version — exactly one wins', async () => {
		await upsertProgress(dbA, studentId, progress());
		const [r1, r2] = await Promise.all([
			upsertProgress(dbA, studentId, progress({ ayahsDone: 20, expectedVersion: 1 })),
			upsertProgress(dbB, studentId, progress({ ayahsDone: 25, expectedVersion: 1 }))
		]);
		expect([r1.ok, r2.ok].filter(Boolean)).toHaveLength(1);
		const [row] = await dbA.select().from(s.progress);
		expect(row.version).toBe(2);
		expect([20, 25]).toContain(row.ayahsDone);
	});

	const days = (openFriday: boolean) =>
		[0, 1, 2, 3, 4, 5, 6].map((day) => ({
			dayOfWeek: day,
			startMin: 9 * 60,
			endMin: 21 * 60,
			isOpen: day === 5 ? openFriday : true
		}));

	it('availability: stale save writes nothing; replay succeeds; concurrent one wins', async () => {
		expect(await putAvailability(dbA, 'nobody', days(true), 0)).toEqual({ ok: true, version: 1 });
		// Stale tab tries to close Friday again from version 0.
		expect(await putAvailability(dbB, 'nobody', days(false), 0)).toMatchObject({
			ok: false,
			error: 'stale_version',
			currentVersion: 1
		});
		let current = await getAvailability(dbA, 'nobody');
		expect(current?.availability.find((a) => a.dayOfWeek === 5)?.isOpen).toBe(true);
		// Lost-response replay of the winning save.
		expect(await putAvailability(dbB, 'nobody', days(true), 0)).toEqual({ ok: true, version: 1 });
		// Two tabs save from version 1 concurrently.
		const [r1, r2] = await Promise.all([
			putAvailability(dbA, 'nobody', days(false), 1),
			putAvailability(dbB, 'nobody', days(true), 1)
		]);
		expect([r1.ok, r2.ok].filter(Boolean)).toHaveLength(1);
		current = await getAvailability(dbA, 'nobody');
		expect(current?.version).toBe(2);
	});

	it('meetingLink/status: stale tab gets 409, link never overwritten, replay ok', async () => {
		const booked = await createBooking(dbA, booking());
		if (!booked.ok) throw new Error('setup failed');
		const lesson = booked.lesson;
		const saved = await adminUpdateLesson(dbA, lesson, {
			meetingLink: 'https://meet.example.com/room-a',
			expectedVersion: lesson.version
		});
		expect(saved).toMatchObject({ ok: true, lesson: { version: lesson.version + 1 } });
		// Stale tab (old version) tries another link and a completion.
		expect(
			await adminUpdateLesson(dbB, lesson, {
				meetingLink: 'https://meet.example.com/room-b',
				expectedVersion: lesson.version
			})
		).toMatchObject({ ok: false, error: 'stale_version' });
		expect(
			await adminUpdateLesson(dbB, lesson, {
				status: 'completed',
				expectedVersion: lesson.version
			})
		).toMatchObject({ ok: false, error: 'stale_version' });
		// Replay of the applied link save.
		expect(
			await adminUpdateLesson(dbB, lesson, {
				meetingLink: 'https://meet.example.com/room-a',
				expectedVersion: lesson.version
			})
		).toMatchObject({ ok: true });
		const [row] = await dbA.select().from(s.lessons);
		expect(row.meetingLink).toBe('https://meet.example.com/room-a');
		expect(row.status).toBe('booked');
		expect(row.version).toBe(lesson.version + 1);
	});

	it('cancel retry after lost response: success, refund exactly once', async () => {
		const booked = await createBooking(dbA, booking());
		if (!booked.ok) throw new Error('setup failed');
		const first = await cancelLesson(dbA, booked.lesson, booked.lesson.version);
		expect(first).toMatchObject({ ok: true, alreadyCancelled: false });
		const [after] = await dbA.select().from(s.lessons);
		const retry = await cancelLesson(dbB, after, booked.lesson.version);
		expect(retry).toMatchObject({ ok: true, alreadyCancelled: true });
		expect((await dbA.select().from(s.subscriptions))[0].usedSessions).toBe(0);
	});

	it('reschedule replay to the same time succeeds; stale move conflicts', async () => {
		const booked = await createBooking(dbA, booking());
		if (!booked.ok) throw new Error('setup failed');
		const moved = await rescheduleLesson(dbA, booked.lesson, date, 18 * 60, booked.lesson.version);
		expect(moved.ok).toBe(true);
		const [after] = await dbA.select().from(s.lessons);
		const replay = await rescheduleLesson(dbB, after, date, 18 * 60, booked.lesson.version);
		expect(replay.ok).toBe(true);
		const stale = await rescheduleLesson(dbB, after, date, 19 * 60, booked.lesson.version);
		expect(stale).toMatchObject({ ok: false, error: 'stale_version', status: 409 });
	});
});

describe('bootstrap single-flight + circuit breaker', () => {
	it('two isolates race: work runs exactly once, both serve', async () => {
		let runs = 0;
		const work = async () => {
			runs++;
			await new Promise((r) => setTimeout(r, 120));
		};
		const [r1, r2] = await Promise.all([
			runBootstrapOnce(dbA, 5, work),
			runBootstrapOnce(dbB, 5, work)
		]);
		expect(runs).toBe(1);
		expect([r1, r2].sort()).toEqual(['already-complete', 'completed']);
		// Later cold isolate: read-only, no work.
		expect(await runBootstrapOnce(dbB, 5, work)).toBe('already-complete');
		expect(runs).toBe(1);
		// Version bump re-runs exactly once.
		expect(await runBootstrapOnce(dbA, 7, work)).toBe('completed');
		expect(runs).toBe(2);
	});

	it('failure releases the claim; the next attempt can succeed', async () => {
		let runs = 0;
		await expect(
			runBootstrapOnce(dbA, 5, async () => {
				runs++;
				throw new Error('d1 down');
			})
		).rejects.toThrow('d1 down');
		expect(
			await runBootstrapOnce(dbB, 5, async () => {
				runs++;
			})
		).toBe('completed');
		expect(runs).toBe(2);
	});

	it('stale claim (crashed isolate) is taken over; fresh claim blocks bounded', async () => {
		await dbA.run(sql`INSERT INTO bootstrap_state (id, version, claimed_at, completed_at, claim_token)
			VALUES (1, 0, ${Date.now() - 10 * 60_000}, NULL, 'crashed')`);
		let runs = 0;
		expect(
			await runBootstrapOnce(dbB, 5, async () => {
				runs++;
			})
		).toBe('completed');
		expect(runs).toBe(1);

		await dbA.run(sql`UPDATE bootstrap_state
			SET version = 0, claimed_at = ${Date.now()}, completed_at = NULL, claim_token = 'busy'`);
		await expect(
			runBootstrapOnce(
				dbB,
				9,
				async () => {
					runs++;
				},
				{ pollBudgetMs: 300 }
			)
		).rejects.toThrow(/in progress/);
		expect(runs).toBe(1);
	});

	it('retry gate: shared attempt, fail-fast cooldown, then recovery', async () => {
		let now = 1_000_000;
		let runs = 0;
		let fail = true;
		const gate = createRetryGate(
			async () => {
				runs++;
				if (fail) throw new Error('down');
			},
			{ baseMs: 1000, capMs: 4000, now: () => now, random: () => 0 }
		);
		// 50 concurrent callers share one attempt — no retry-storm.
		const settled = await Promise.allSettled(Array.from({ length: 50 }, () => gate.run()));
		expect(settled.every((r) => r.status === 'rejected')).toBe(true);
		expect(runs).toBe(1);
		// During cooldown: fail fast, zero new attempts.
		await expect(gate.run()).rejects.toThrow('down');
		expect(runs).toBe(1);
		// After cooldown the next caller retries; success is cached.
		now += 60_000;
		fail = false;
		await gate.run();
		await gate.run();
		expect(runs).toBe(2);
		expect(gate.state().ready).toBe(true);
	});
});

describe('bounded waits + admin aggregates', () => {
	it('withTimeout rejects a hung operation', async () => {
		await expect(withTimeout(new Promise(() => {}), 20, 'test')).rejects.toBeInstanceOf(
			TimeoutError
		);
		await expect(withTimeout(Promise.resolve(7), 1000)).resolves.toBe(7);
	});

	it('RPC client fetch aborts at the timeout', async () => {
		const stub = vi.fn(
			(request: Request) =>
				new Promise<Response>((_, reject) => {
					request.signal.addEventListener('abort', () => reject(request.signal.reason));
				})
		);
		vi.stubGlobal('fetch', stub);
		try {
			await expect(
				fetchWithTimeout(new Request('http://localhost/api/rpc'), undefined, 20)
			).rejects.toThrow();
		} finally {
			vi.unstubAllGlobals();
		}
	});

	it('adminOverview stats come from aggregates, lists stay bounded', async () => {
		await createBooking(dbA, booking());
		const overview = await adminOverview(dbA);
		expect(overview.stats.upcoming).toBe(1);
		expect(overview.stats.students).toBe(1);
		expect(overview.lessons).toHaveLength(1);
		expect(overview.lessons[0].version).toBe(0);
		expect(overview.students[0]).toMatchObject({ email: 'a@example.com', lessons: 1, upcoming: 1 });
	});
});
