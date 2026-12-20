import type { Handle } from '@sveltejs/kit/hooks';
import { building } from '$app/env';
import { env as workerEnv } from 'cloudflare:workers';
import { svelteKitHandler } from 'better-auth/svelte-kit';
import { getAuth } from '#lib/server/auth.ts';
import { registerEnv, type NoorEnv } from '#lib/server/env.ts';
import { ensureReady } from '#lib/server/bootstrap.ts';

registerEnv(workerEnv as NoorEnv);

// Security headers on every response. CSP ships report-only first so a
// missed source (inline SvelteKit bootstrap, fonts, images) shows up in
// violation reports instead of breaking the live site; promote it to
// Content-Security-Policy once reports stay clean.
const CSP_REPORT_ONLY = [
	"default-src 'self'",
	"script-src 'self' 'unsafe-inline'",
	"style-src 'self' 'unsafe-inline'",
	"img-src 'self' data: blob:",
	"font-src 'self' data:",
	"connect-src 'self'",
	"frame-ancestors 'none'",
	"base-uri 'self'",
	"form-action 'self'",
	"object-src 'none'"
].join('; ');

function withSecurityHeaders(response: Response): Response {
	const headers = new Headers(response.headers);
	headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
	headers.set('X-Content-Type-Options', 'nosniff');
	headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
	headers.set('X-Frame-Options', 'DENY');
	headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
	headers.set('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
	headers.set('Content-Security-Policy-Report-Only', CSP_REPORT_ONLY);
	return new Response(response.body, {
		status: response.status,
		statusText: response.statusText,
		headers
	});
}

export const handle: Handle = async ({ event, resolve }) => {
	if (!building) await ensureReady();
	const auth = getAuth(event.platform);
	const session = await auth.api.getSession({ headers: event.request.headers });
	event.locals.user = session?.user ?? null;
	event.locals.session = session?.session ?? null;
	const locale = event.cookies.get('noor-locale');
	const response = await svelteKitHandler({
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
	return withSecurityHeaders(response);
};
