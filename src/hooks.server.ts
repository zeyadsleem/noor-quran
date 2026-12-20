import type { Handle } from '@sveltejs/kit/hooks';
import { building } from '$app/env';
import { env as workerEnv } from 'cloudflare:workers';
import { svelteKitHandler } from 'better-auth/svelte-kit';
import { getAuth } from '#lib/server/auth.ts';
import { registerEnv, type NoorEnv } from '#lib/server/env.ts';
import { ensureReady } from '#lib/server/bootstrap.ts';

registerEnv(workerEnv as NoorEnv);

export const handle: Handle = async ({ event, resolve }) => {
	if (!building) await ensureReady();
	const auth = getAuth(event.platform);
	const session = await auth.api.getSession({ headers: event.request.headers });
	event.locals.user = session?.user ?? null;
	event.locals.session = session?.session ?? null;
	const locale = event.cookies.get('noor-locale');
	return svelteKitHandler({
		auth,
		event,
		building,
		resolve: (e) =>
			resolve(e, {
				transformPageChunk: ({ html }) =>
					locale === 'en'
						? html.replace('<html lang="ar" dir="rtl">', '<html lang="en" dir="ltr">')
						: html
			})
	});
};
