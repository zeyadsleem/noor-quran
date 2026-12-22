import type { PageServerLoad } from './$types';
import { getDb } from '#lib/server/db/index.ts';
import { listPackages, listTeachers } from '#lib/server/services/catalog.ts';

export const load: PageServerLoad = async ({ platform }) => {
	const db = getDb(platform);
	const [teachers, packages] = await Promise.all([listTeachers(db), listPackages(db)]);
	return { teachers, packages };
};
