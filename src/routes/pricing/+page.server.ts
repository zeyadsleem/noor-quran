import type { PageServerLoad } from './$types';
import { getDb } from '#lib/server/db/index.ts';
import { listPackages } from '#lib/server/services/catalog.ts';

export const load: PageServerLoad = async ({ platform }) => {
	return { packages: await listPackages(getDb(platform)) };
};
