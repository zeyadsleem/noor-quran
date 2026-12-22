import type { LayoutServerLoad } from './$types';
import { getDb } from '#lib/server/db/index.ts';
import { getProfile } from '#lib/server/services/profile.ts';

export const load: LayoutServerLoad = async ({ locals, platform, cookies }) => {
	let role: string | null = null;
	if (locals.user) {
		const profile = await getProfile(getDb(platform), locals.user.id).catch(() => null);
		role = profile?.role ?? 'student';
	}
	const cookieLocale: 'ar' | 'en' | null =
		cookies.get('noor-locale') === 'en' ? 'en' : cookies.get('noor-locale') === 'ar' ? 'ar' : null;
	return {
		locale: cookieLocale,
		user: locals.user
			? { id: locals.user.id, name: locals.user.name, email: locals.user.email }
			: null,
		role
	};
};
