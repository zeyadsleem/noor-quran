/**
 * Bounded waits (2026-12-25 extended audit: no timeouts meant a hung
 * dependency froze requests — and retries — forever). `withTimeout`
 * rejects after `ms`; the underlying work may still finish in the
 * background, which is safe here because every mutation it wraps is
 * idempotent (booking/contact keys) or CAS-guarded (progress,
 * availability, lesson updates), so a client retry after a timeout
 * replays/conflicts instead of duplicating.
 */
export class TimeoutError extends Error {
	constructor(label: string, ms: number) {
		super(`${label} timed out after ${ms}ms`);
		this.name = 'TimeoutError';
	}
}

export function withTimeout<T>(work: Promise<T>, ms: number, label = 'operation'): Promise<T> {
	let timer: ReturnType<typeof setTimeout> | undefined;
	const deadline = new Promise<never>((_, reject) => {
		timer = setTimeout(() => reject(new TimeoutError(label, ms)), ms);
	});
	return Promise.race([work, deadline]).finally(() => clearTimeout(timer));
}

export const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Exponential backoff with full jitter, bounded by `capMs`. */
export function backoffMs(
	attempt: number,
	baseMs = 25,
	capMs = 1000,
	random = Math.random
): number {
	const ceiling = Math.min(capMs, baseMs * 2 ** attempt);
	return Math.floor(random() * ceiling);
}
