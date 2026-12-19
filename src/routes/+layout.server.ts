import type { LayoutServerLoad } from './$types';
import { getDb } from '#lib/server/db/index.ts';
import { getProfile } from '#lib/server/domain.ts';

export const load: LayoutServerLoad = async ({ locals, platform }) => {
	let role: string | null = null;
	if (locals.user) {
		const profile = await getProfile(getDb(platform), locals.user.id).catch(() => null);
		role = profile?.role ?? 'student';
	}
	return {
		user: locals.user ? { id: locals.user.id, name: locals.user.name, email: locals.user.email } : null,
		role
	};
};
