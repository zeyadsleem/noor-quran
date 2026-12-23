import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { call, onError } from '@orpc/server';
import { RPCHandler } from '@orpc/server/fetch';
import { getDb } from './db';
import { createRpcContext, noorRouter } from './rpc';
import {
	adminUpdateLessonInputSchema,
	availabilityInputSchema,
	bookingInputSchema,
	contactInputSchema,
	progressInputSchema,
	putAvailabilityInputSchema,
	teachersInputSchema
} from '#lib/rpc/contract.ts';

/**
 * API layer (top): Hono HTTP shell only.
 *
 * - `/api/rpc/*` — the typed oRPC router (`src/lib/server/rpc.ts`)
 *   implementing the shared contract (`src/lib/rpc/contract.ts`);
 *   the browser client (`src/lib/rpc/client.ts`) talks to this.
 * - Legacy REST routes (`/api/teachers`, `/api/bookings`, …) stay as a
 *   thin compatibility adapter: they validate with the same contract
 *   schemas and `call()` the same oRPC procedures, so auth, RBAC and
 *   business rules exist exactly once in the router + services.
 * Domain (src/lib/domain) imports nothing outside itself.
 */

const rpcHandler = new RPCHandler(noorRouter, {
	interceptors: [
		onError((error) => {
			console.error('oRPC error:', error);
		})
	]
});

interface RpcFailure {
	status: number;
	code: string;
	message?: string;
}

function rpcFailure(error: unknown): RpcFailure {
	if (error && typeof error === 'object' && 'code' in error && 'status' in error) {
		const e = error as { code: string; status: number; message?: string; data?: { code?: string } };
		return { status: e.status, code: e.data?.code ?? e.code.toLowerCase(), message: e.message };
	}
	console.error('API error:', error);
	return { status: 500, code: 'internal_error' };
}

export function createApi(platform?: App.Platform | null) {
	const db = getDb(platform);
	const contextFor = (headers: Headers) => createRpcContext(platform, db, headers);

	const app = new Hono()
		.basePath('/api')
		.use('*', async (c, next) => {
			await next();
			// Authenticated/dynamic API responses are never shared-cached.
			c.header('Cache-Control', 'no-store');
			c.header('X-Request-Id', crypto.randomUUID());
		})
		.onError((error, c) => {
			const failure = rpcFailure(error);
			return c.json(
				{ error: failure.code, ...(failure.message ? { message: failure.message } : {}) },
				failure.status as 500
			);
		})

		/* ---------- oRPC (typed contract, primary client transport) ---------- */
		.all('/rpc/*', async (c) => {
			const { response } = await rpcHandler.handle(c.req.raw, {
				prefix: '/api/rpc',
				context: contextFor(c.req.raw.headers)
			});
			return response ?? c.json({ error: 'not_found' }, 404);
		})

		/* ---------- Legacy REST adapter (same procedures) ---------- */
		.get('/health', async (c) =>
			c.json(await call(noorRouter.health, {}, { context: contextFor(c.req.raw.headers) }))
		)
		.get('/teachers', zValidator('query', teachersInputSchema), async (c) =>
			c.json(
				await call(noorRouter.teachers, c.req.valid('query'), {
					context: contextFor(c.req.raw.headers)
				})
			)
		)
		.get('/packages', async (c) =>
			c.json(await call(noorRouter.packages, {}, { context: contextFor(c.req.raw.headers) }))
		)
		.get(
			'/availability',
			zValidator('query', availabilityInputSchema.extend({ trial: z.string().optional() })),
			async (c) => {
				const q = c.req.valid('query');
				return c.json(
					await call(
						noorRouter.availability,
						{ ...q, trial: q.trial === '1' },
						{ context: contextFor(c.req.raw.headers) }
					)
				);
			}
		)
		.post('/bookings', zValidator('json', bookingInputSchema), async (c) =>
			c.json(
				await call(noorRouter.createBooking, c.req.valid('json'), {
					context: contextFor(c.req.raw.headers)
				}),
				201
			)
		)
		.post('/contact', zValidator('json', contactInputSchema), async (c) =>
			c.json(
				await call(noorRouter.contact, c.req.valid('json'), {
					context: contextFor(c.req.raw.headers)
				}),
				201
			)
		)
		.get('/me', async (c) =>
			c.json(await call(noorRouter.me, {}, { context: contextFor(c.req.raw.headers) }))
		)
		.post('/me/progress', zValidator('json', progressInputSchema), async (c) =>
			c.json(
				await call(noorRouter.upsertProgress, c.req.valid('json'), {
					context: contextFor(c.req.raw.headers)
				})
			)
		)
		.patch('/lessons/:id/cancel', async (c) =>
			c.json(
				await call(
					noorRouter.cancelLesson,
					{ id: c.req.param('id') },
					{ context: contextFor(c.req.raw.headers) }
				)
			)
		)
		.patch(
			'/lessons/:id/reschedule',
			zValidator(
				'json',
				z.object({
					date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
					startMin: z.number().int().min(0).max(1439)
				})
			),
			async (c) =>
				c.json(
					await call(
						noorRouter.rescheduleLesson,
						{ id: c.req.param('id'), ...c.req.valid('json') },
						{ context: contextFor(c.req.raw.headers) }
					)
				)
		)
		.get('/admin/overview', async (c) =>
			c.json(await call(noorRouter.admin.overview, {}, { context: contextFor(c.req.raw.headers) }))
		)
		.patch(
			'/admin/lessons/:id',
			zValidator('json', adminUpdateLessonInputSchema.omit({ id: true })),
			async (c) =>
				c.json(
					await call(
						noorRouter.admin.updateLesson,
						{ id: c.req.param('id'), ...c.req.valid('json') },
						{ context: contextFor(c.req.raw.headers) }
					)
				)
		)
		.get('/admin/availability', async (c) =>
			c.json(
				await call(
					noorRouter.admin.getAvailability,
					{},
					{
						context: contextFor(c.req.raw.headers)
					}
				)
			)
		)
		.put('/admin/availability', zValidator('json', putAvailabilityInputSchema), async (c) =>
			c.json(
				await call(noorRouter.admin.putAvailability, c.req.valid('json'), {
					context: contextFor(c.req.raw.headers)
				})
			)
		);

	return app;
}
export type Api = ReturnType<typeof createApi>;
