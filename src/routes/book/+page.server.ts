import type { PageServerLoad } from './$types';
import { getDb } from '#lib/server/db/index.ts';
import { listPackages, listTeachers } from '#lib/server/services/catalog.ts';

export const load: PageServerLoad = async ({ platform, url }) => {
	const db = getDb(platform);
	const [teachers, packages] = await Promise.all([listTeachers(db), listPackages(db)]);
	return {
		teachers,
		packages,
		preset: {
			track: url.searchParams.get('track') ?? '',
			teacher: url.searchParams.get('teacher') ?? '',
			package: url.searchParams.get('package') ?? '',
			mode: url.searchParams.get('mode') ?? '',
			trial: url.searchParams.get('trial') === '1'
		}
	};
};
