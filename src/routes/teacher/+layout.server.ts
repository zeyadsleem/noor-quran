import { redirect } from '@sveltejs/kit';
import type { LayoutServerLoad } from './$types';
import { getDb } from '#lib/server/db/index.ts';
import { adminDashboard } from '#lib/server/services/dashboard.ts';

export const load: LayoutServerLoad = async ({ locals, platform }) => {
	if (!locals.user) redirect(302, '/login');
	const data = await adminDashboard(getDb(platform), locals.user.id);
	if (data.profile.role === 'student') redirect(302, '/dashboard');
	return data;
};
