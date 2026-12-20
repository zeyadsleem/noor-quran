import { describe, expect, it } from 'vite-plus/test';
import {
	generateSlots,
	overlaps,
	isFree,
	zonedToUtc,
	localDateStr,
	addDays,
	dayOfWeek,
	slotDecision,
	seatsLeft,
	remainingSessions,
	canBookWithPackage,
	afterBooking,
	afterCancellation,
	usagePercent,
	progressPercent,
	type WorkingWindow,
	type ExistingLesson
} from '../src/lib/shared/booking';

const windows: WorkingWindow[] = [0, 1, 2, 3, 4, 5, 6].map((day) => ({
	dayOfWeek: day,
	startMin: 9 * 60,
	endMin: 21 * 60,
	isOpen: day !== 5 // Friday off
}));

describe('timezone conversion', () => {
	it('converts Africa/Cairo wall time to UTC (UTC+2 in winter)', () => {
		expect(zonedToUtc('2026-01-15', 600, 'Africa/Cairo').toISOString()).toBe(
			'2026-01-15T08:00:00.000Z'
		);
	});
	it('round-trips local date and weekday', () => {
		expect(localDateStr(zonedToUtc('2026-06-01', 30, 'Africa/Cairo'), 'Africa/Cairo')).toBe(
			'2026-06-01'
		);
		expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
		expect(dayOfWeek('2026-12-18')).toBe(5); // Friday
	});
});

describe('generateSlots', () => {
	const now = new Date('2026-12-17T00:00:00Z'); // Thursday
	it('produces hourly 45-min slots inside working hours', () => {
		const slots = generateSlots({ date: '2026-12-19', windows, durationMin: 45, stepMin: 60, now }); // Saturday
		expect(slots[0].label).toBe('09:00');
		expect(slots.at(-1)?.label).toBe('20:00');
		expect(slots).toHaveLength(12);
		expect(slots.every((s) => s.available)).toBe(true);
	});
	it('returns nothing on the day off (Friday)', () => {
		expect(
			generateSlots({ date: '2026-12-18', windows, durationMin: 45, stepMin: 60, now })
		).toHaveLength(0);
	});
	it('hides past / inside-lead-time slots', () => {
		const slots = generateSlots({
			date: '2026-12-17',
			windows,
			durationMin: 45,
			stepMin: 60,
			now: zonedToUtc('2026-12-17', 12 * 60, 'Africa/Cairo'),
			leadMin: 30
		});
		expect(slots.find((s) => s.label === '12:00')?.available).toBe(false);
		expect(slots.find((s) => s.label === '13:00')?.available).toBe(true);
	});
});

describe('overlap primitives', () => {
	it('adjacent intervals do not overlap', () => {
		const a = new Date('2026-01-01T10:00:00Z'),
			b = new Date('2026-01-01T10:45:00Z'),
			c = new Date('2026-01-01T11:00:00Z');
		expect(overlaps(a, b, b, c)).toBe(false);
		expect(isFree(b, c, [{ startsAt: a, endsAt: b }])).toBe(true);
		expect(isFree(a, c, [{ startsAt: b, endsAt: c }])).toBe(false);
	});
});

describe('slotDecision (double-booking + group capacity)', () => {
	const start = zonedToUtc('2026-12-19', 17 * 60, 'Africa/Cairo');
	const end = new Date(start.getTime() + 45 * 60_000);
	const lesson = (
		mode: 'individual' | 'group',
		track = 'hifz',
		status = 'booked'
	): ExistingLesson => ({ startsAt: start, endsAt: end, mode, track, status });

	it('individual lesson blocks the slot completely', () => {
		expect(slotDecision(start, end, 'individual', 'hifz', [lesson('individual')], 6)).toEqual({
			ok: false,
			error: 'slot_taken'
		});
		expect(slotDecision(start, end, 'group', 'hifz', [lesson('individual')], 6)).toEqual({
			ok: false,
			error: 'slot_taken'
		});
	});
	it('cancelled lessons free the slot', () => {
		expect(
			slotDecision(start, end, 'individual', 'hifz', [lesson('individual', 'hifz', 'cancelled')], 6)
				.ok
		).toBe(true);
	});
	it('group lessons share a slot until capacity, same track only', () => {
		const two = [lesson('group'), lesson('group')];
		expect(slotDecision(start, end, 'group', 'hifz', two, 6)).toEqual({ ok: true, seatsLeft: 4 });
		expect(slotDecision(start, end, 'group', 'tajweed', two, 6)).toEqual({
			ok: false,
			error: 'slot_taken'
		});
		const full = Array.from({ length: 6 }, () => lesson('group'));
		expect(slotDecision(start, end, 'group', 'hifz', full, 6)).toEqual({
			ok: false,
			error: 'group_full'
		});
		expect(seatsLeft(6, 9)).toBe(0);
	});
	it('non-overlapping lessons do not block', () => {
		const later = {
			...lesson('individual'),
			startsAt: new Date(end.getTime() + 3600_000),
			endsAt: new Date(end.getTime() + 2 * 3600_000)
		};
		expect(slotDecision(start, end, 'individual', 'hifz', [later], 6).ok).toBe(true);
	});
});

describe('package balance', () => {
	it('remaining / can-book / reserve / refund', () => {
		expect(remainingSessions(8, 3)).toBe(5);
		expect(remainingSessions(8, 9)).toBe(0);
		expect(canBookWithPackage(8, 7)).toBe(true);
		expect(canBookWithPackage(8, 8)).toBe(false);
		expect(afterBooking(3)).toBe(4);
		expect(afterCancellation(4)).toBe(3);
		expect(afterCancellation(0)).toBe(0);
	});
	it('usage and progress percentages clamp to 0–100', () => {
		expect(usagePercent(8, 2)).toBe(25);
		expect(usagePercent(0, 0)).toBe(0);
		expect(progressPercent(18, 30)).toBe(60);
		expect(progressPercent(40, 30)).toBe(100);
	});
});
