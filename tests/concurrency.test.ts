import { describe, expect, it, beforeEach } from 'vite-plus/test';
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
import { ensureProfile } from '../src/lib/server/services/profile';
import { putAvailability } from '../src/lib/server/services/admin';
import { addDays, dayOfWeek, localDateStr, zonedToUtc } from '../src/lib/domain/slots';

/**
 * Release-gate concurrency tests (2026-12-24 rules): every case fires two
 * simultaneous requests through two separate DB connections (simulating
 * two Worker isolates) and proves exactly one wins with no duplicate
 * side effects.
 */

let dbA: Db;
let dbB: Db;
let teacherId: string;
let indPkg: string;
let grpPkg: string;
let date: string;

function makeDb(path: string): Db {
	return drizzle(createClient({ url: `file:${path}` }), { schema: s }) as unknown as Db;
}

beforeEach(async () => {
	const dir = mkdtempSync(join(tmpdir(), 'noor-race-'));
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
	const pkgs = await dbA
		.insert(s.packages)
		.values([
			{
				slug: 'ind-4',
				nameAr: 'الأساسية',
				nameEn: 'Starter',
				mode: 'individual',
				sessions: 4,
				priceUsd: 0,
				priceEgp: 300
			},
			{
				slug: 'grp-4',
				nameAr: 'جماعية أساسية',
				nameEn: 'Group Starter',
				mode: 'group',
				sessions: 4,
				priceUsd: 0,
				priceEgp: 150
			}
		])
		.returning();
	indPkg = pkgs[0].id;
	grpPkg = pkgs[1].id;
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
	...over
});

const lessons = () => dbA.select().from(s.lessons);
const subs = () => dbA.select().from(s.subscriptions);

describe('concurrency: booking claim', () => {
	it('two simultaneous individual bookings: exactly one wins, loser not debited', async () => {
		const [r1, r2] = await Promise.all([
			createBooking(dbA, booking({ studentEmail: 'a@example.com' })),
			createBooking(dbB, booking({ studentEmail: 'b@example.com' }))
		]);
		expect([r1.ok, r2.ok].filter(Boolean)).toHaveLength(1);
		expect([r1, r2].find((r) => !r.ok)).toMatchObject({ error: 'slot_taken', status: 409 });
		expect(await lessons()).toHaveLength(1);
		const allSubs = await subs();
		expect(allSubs).toHaveLength(1);
		expect(allSubs[0].usedSessions).toBe(1);
		expect(await dbA.select().from(s.outbox)).toHaveLength(2);
	});

	it('group capacity: last seat goes to exactly one of two', async () => {
		const startsAt = zonedToUtc(date, 17 * 60, 'Africa/Cairo');
		for (let i = 0; i < 5; i++) {
			await dbA.insert(s.lessons).values({
				referenceCode: `NUR-SEED${i}`,
				teacherId,
				studentName: `طالب ${i}`,
				studentEmail: `seed${i}@example.com`,
				track: 'hifz',
				mode: 'group',
				startsAt,
				endsAt: new Date(startsAt.getTime() + 45 * 60_000),
				status: 'booked',
				capacity: 6,
				availabilityVersion: 0
			});
		}
		const group = (email: string) =>
			booking({ mode: 'group', packageId: grpPkg, studentEmail: email });
		const [r1, r2] = await Promise.all([
			createBooking(dbA, group('a@example.com')),
			createBooking(dbB, group('b@example.com'))
		]);
		expect([r1.ok, r2.ok].filter(Boolean)).toHaveLength(1);
		expect([r1, r2].find((r) => !r.ok)).toMatchObject({ error: 'group_full' });
		expect(await lessons()).toHaveLength(6);
	});

	it('same idempotency key concurrently: one lesson, one debit, same reference', async () => {
		const key = crypto.randomUUID();
		const [r1, r2] = await Promise.all([
			createBooking(dbA, booking({ idempotencyKey: key })),
			createBooking(dbB, booking({ idempotencyKey: key }))
		]);
		expect(r1.ok && r2.ok).toBe(true);
		if (r1.ok && r2.ok) expect(r1.lesson.referenceCode).toBe(r2.lesson.referenceCode);
		expect(await lessons()).toHaveLength(1);
		expect((await subs())[0].usedSessions).toBe(1);
		expect(await dbA.select().from(s.outbox)).toHaveLength(2);
		// Sequential replay after a lost response also returns the original.
		const replay = await createBooking(dbA, booking({ idempotencyKey: key }));
		expect(replay.ok).toBe(true);
		expect(await lessons()).toHaveLength(1);
	});

	it('concurrent first bookings share one subscription, debited twice', async () => {
		const [r1, r2] = await Promise.all([
			createBooking(dbA, booking({ startMin: 10 * 60 })),
			createBooking(dbB, booking({ startMin: 11 * 60 }))
		]);
		expect(r1.ok && r2.ok).toBe(true);
		const allSubs = await subs();
		expect(allSubs).toHaveLength(1);
		expect(allSubs[0].usedSessions).toBe(2);
		expect(await lessons()).toHaveLength(2);
	});

	it('last balance session is never overspent', async () => {
		const [sub] = await dbA
			.insert(s.subscriptions)
			.values({
				studentName: 'طالب',
				studentEmail: 'a@example.com',
				packageId: indPkg,
				totalSessions: 4,
				usedSessions: 3,
				status: 'active'
			})
			.returning();
		const [r1, r2] = await Promise.all([
			createBooking(dbA, booking({ startMin: 10 * 60 })),
			createBooking(dbB, booking({ startMin: 11 * 60 }))
		]);
		expect(r1.ok && r2.ok).toBe(true);
		const [after] = await dbA.select().from(s.subscriptions).where(eq(s.subscriptions.id, sub.id));
		expect(after.usedSessions).toBe(4); // never 5
		expect(after.status).toBe('exhausted');
		// The second booking started a fresh subscription instead.
		expect(await subs()).toHaveLength(2);
	});

	it('booking outside availability is rejected', async () => {
		const early = await createBooking(dbA, booking({ startMin: 7 * 60 }));
		expect(early).toMatchObject({ ok: false, error: 'slot_taken' });
		const dow = dayOfWeek(date);
		const saved = await putAvailability(
			dbA,
			'nobody',
			[0, 1, 2, 3, 4, 5, 6].map((day) => ({
				dayOfWeek: day,
				startMin: 9 * 60,
				endMin: 21 * 60,
				isOpen: day !== dow
			})),
			0
		);
		expect(saved).toMatchObject({ ok: true, version: 1 });
		const closed = await createBooking(dbB, booking());
		expect(closed).toMatchObject({ ok: false, error: 'slot_taken' });
		expect(await lessons()).toHaveLength(0);
	});
});

describe('concurrency: transitions', () => {
	async function bookedLesson() {
		const r = await createBooking(dbA, booking());
		if (!r.ok) throw new Error('setup booking failed');
		return r.lesson;
	}

	it('double cancel: exactly one wins, refund exactly once', async () => {
		const lesson = await bookedLesson();
		const [c1, c2] = await Promise.all([
			cancelLesson(dbA, lesson, lesson.version),
			cancelLesson(dbB, lesson, lesson.version)
		]);
		// Both callers see success (one claim, one already-cancelled
		// replay) but the refund below proves exactly one effect.
		expect(c1.ok && c2.ok).toBe(true);
		expect([c1, c2].filter((c) => c.ok && !c.alreadyCancelled)).toHaveLength(1);
		expect((await subs())[0].usedSessions).toBe(0);
		const [after] = await lessons();
		expect(after.status).toBe('cancelled');
	});

	it('cancel vs complete: exactly one transition, refund only if cancel won', async () => {
		const lesson = await bookedLesson();
		const [cancelled, completed] = await Promise.all([
			cancelLesson(dbA, lesson, lesson.version),
			adminUpdateLesson(dbB, lesson, { status: 'completed', expectedVersion: lesson.version })
		]);
		const cancelWon = cancelled.ok && !cancelled.alreadyCancelled;
		expect([cancelWon, completed.ok].filter(Boolean)).toHaveLength(1);
		const [after] = await lessons();
		expect(after.status).toBe(cancelWon ? 'cancelled' : 'completed');
		expect((await subs())[0].usedSessions).toBe(cancelWon ? 0 : 1);
	});

	it('reschedule vs new booking for the target slot: exactly one wins', async () => {
		const lesson = await bookedLesson(); // 17:00
		const [moved, created] = await Promise.all([
			rescheduleLesson(dbA, lesson, date, 18 * 60, lesson.version),
			createBooking(dbB, booking({ startMin: 18 * 60, studentEmail: 'b@example.com' }))
		]);
		expect([moved.ok, created.ok].filter(Boolean)).toHaveLength(1);
		const at18 = (await lessons()).filter(
			(l) =>
				l.status === 'booked' &&
				l.startsAt.getTime() === zonedToUtc(date, 18 * 60, 'Africa/Cairo').getTime()
		);
		expect(at18).toHaveLength(1);
	});

	it('double reschedule of the same lesson: exactly one wins', async () => {
		const lesson = await bookedLesson();
		const [m1, m2] = await Promise.all([
			rescheduleLesson(dbA, lesson, date, 18 * 60, lesson.version),
			rescheduleLesson(dbB, lesson, date, 19 * 60, lesson.version)
		]);
		expect([m1.ok, m2.ok].filter(Boolean)).toHaveLength(1);
	});

	it('ensureProfile concurrently: one profile, no 500', async () => {
		const [user] = await dbA
			.insert(s.user)
			.values({
				id: crypto.randomUUID(),
				name: 'طالب',
				email: 'new@example.com',
				createdAt: new Date(),
				updatedAt: new Date()
			})
			.returning();
		const [p1, p2] = await Promise.all([ensureProfile(dbA, user.id), ensureProfile(dbB, user.id)]);
		expect(p1.id).toBe(p2.id);
		expect(await dbA.select().from(s.profiles)).toHaveLength(1);
	});
});
