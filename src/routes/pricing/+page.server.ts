import type { PageServerLoad } from './$types';
import { asc, eq } from 'drizzle-orm';
import { getDb } from '#lib/server/db/index.ts';
import * as s from '#lib/server/db/schema.ts';

export const load: PageServerLoad = async ({ platform }) => {
	const packages = await getDb(platform)
		.select()
		.from(s.packages)
		.where(eq(s.packages.active, true))
		.orderBy(asc(s.packages.sort));
	return { packages };
};
