import type { PageServerLoad } from './$types';
import { getDb } from '#lib/server/db/index.ts';
import { listTeachers } from '#lib/server/services/catalog.ts';

export const load: PageServerLoad = async ({ platform }) => {
	return { teachers: await listTeachers(getDb(platform)) };
};
