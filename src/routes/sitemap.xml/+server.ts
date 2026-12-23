import type { RequestHandler } from './$types';
import { response } from 'super-sitemap/sveltekit';
import { SITE_URL } from '#lib/seo.ts';

/**
 * Sitemap via super-sitemap: public routes are discovered from the
 * route tree, so a new public page cannot be forgotten. Private
 * dashboards and auth pages are excluded (and noindexed + disallowed
 * in robots.txt). Server-only routes (/api/*) are excluded by the
 * library itself.
 */
export const GET: RequestHandler = async () =>
	response({
		origin: SITE_URL,
		excludeRoutePatterns: [/^\/dashboard(?:\/|$)/, /^\/teacher(?:\/|$)/, /^\/(?:login|signup)$/],
		sort: 'alpha'
	});
