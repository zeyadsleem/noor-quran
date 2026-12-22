import { redirect } from '@sveltejs/kit';
import type { LayoutServerLoad } from './$types';
import { getDb } from '#lib/server/db/index.ts';
import { studentDashboard } from '#lib/server/services/dashboard.ts';

export const load: LayoutServerLoad = async ({ locals, platform }) => {
	if (!locals.user) redirect(302, '/login');
	const data = await studentDashboard(getDb(platform), locals.user);
	if (data.profile.role !== 'student') redirect(302, '/teacher');
	return data;
};
