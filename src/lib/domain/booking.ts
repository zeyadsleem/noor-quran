/** Pure booking/package logic — unit-tested in tests/booking.test.ts. */
import { overlaps, type BusyInterval } from './slots';

export {
	overlaps,
	isFree,
	generateSlots,
	zonedToUtc,
	localDateStr,
	addDays,
	dayOfWeek,
	minutesLabel
} from './slots';
export type { WorkingWindow, BusyInterval, Slot } from './slots';

export interface ExistingLesson extends BusyInterval {
	mode: string;
	track: string;
	status: string;
}

/**
 * Can a new lesson occupy [start,end) for this teacher?
 * - Individual lessons need the teacher completely free.
 * - Group lessons may share the slot with other group lessons of the same
 *   track until capacity is reached, but never with an individual lesson
 *   or a different track's group.
 */
export function slotDecision(
	start: Date,
	end: Date,
	mode: 'individual' | 'group',
	track: string,
	existing: ExistingLesson[],
	capacity: number
): { ok: true; seatsLeft: number } | { ok: false; error: 'slot_taken' | 'group_full' } {
	const clash = existing.filter(
		(l) => l.status !== 'cancelled' && overlaps(start, end, l.startsAt, l.endsAt)
	);
	if (mode === 'individual') {
		return clash.length ? { ok: false, error: 'slot_taken' } : { ok: true, seatsLeft: 1 };
	}
	if (clash.some((l) => l.mode === 'individual' || l.track !== track)) {
		return { ok: false, error: 'slot_taken' };
	}
	const taken = clash.length;
	if (taken >= capacity) return { ok: false, error: 'group_full' };
	return { ok: true, seatsLeft: capacity - taken };
}

export const seatsLeft = (capacity: number, taken: number) => Math.max(0, capacity - taken);

/* ---------------- Package balance ---------------- */
/* Balance is reserved at booking time (usedSessions +1) and refunded on
   cancellation before the lesson. Completion keeps it consumed; a no-show
   also keeps it consumed. */

export const remainingSessions = (total: number, used: number) => Math.max(0, total - used);
export const canBookWithPackage = (total: number, used: number) =>
	remainingSessions(total, used) > 0;
export const afterBooking = (used: number) => used + 1;
export const afterCancellation = (used: number) => Math.max(0, used - 1);
export const usagePercent = (total: number, used: number) =>
	total <= 0 ? 0 : Math.min(100, Math.round((used / total) * 100));

export function progressPercent(done: number, total: number): number {
	if (total <= 0) return 0;
	return Math.min(100, Math.round((Math.max(0, done) / total) * 100));
}
