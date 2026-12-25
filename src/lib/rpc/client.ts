import type { ContractRouterClient } from '@orpc/contract';
import { createORPCClient } from '@orpc/client';
import { RPCLink } from '@orpc/client/fetch';
// Type-only: importing the contract at runtime would ship every Zod
// schema to the browser even though the client only needs its type.
import type { noorContract } from './contract.ts';

/**
 * Typed oRPC client for the browser. All client-side API calls go
 * through here (no ad-hoc fetch to /api/*); the router is implemented
 * in `src/lib/server/rpc.ts` and mounted under Hono at `/api/rpc`.
 * RPCLink needs an absolute URL — a relative path throws in browsers.
 *
 * Every request carries a 15s AbortSignal timeout (2026-12-25 audit:
 * a hung request left mutations pending forever). Retrying after a
 * timeout is safe: booking/contact carry idempotency keys and the
 * CAS-guarded mutations conflict instead of duplicating.
 */
export const RPC_TIMEOUT_MS = 15_000;

export function fetchWithTimeout(
	request: Request,
	init?: { redirect?: Request['redirect'] },
	timeoutMs = RPC_TIMEOUT_MS
): Promise<Response> {
	const signal = AbortSignal.any([request.signal, AbortSignal.timeout(timeoutMs)]);
	return fetch(new Request(request, { signal }), init);
}

const link = new RPCLink({
	url: `${globalThis.location?.origin ?? 'http://localhost'}/api/rpc`,
	fetch: (request, init) => fetchWithTimeout(request, init)
});

export const rpc: ContractRouterClient<typeof noorContract> = createORPCClient(link);

/** Extract the stable error code (`slot_taken`, `unauthorized`, …) if present. */
export function rpcErrorCode(error: unknown): string | null {
	if (error && typeof error === 'object' && 'data' in error) {
		const data = (error as { data?: { code?: unknown } }).data;
		if (data && typeof data.code === 'string') return data.code;
	}
	return null;
}
