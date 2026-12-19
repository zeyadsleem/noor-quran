import type { PageServerLoad } from './$types';
import { eq } from 'drizzle-orm';
import { getDb } from '#lib/server/db/index.ts';
import * as s from '#lib/server/db/schema.ts';
import { publicTeacher } from '#lib/server/domain.ts';

export const load: PageServerLoad = async ({ platform }) => {
	const rows = await getDb(platform).select().from(s.teachers).where(eq(s.teachers.active, true));
	return { teachers: rows.map(publicTeacher) };
};
