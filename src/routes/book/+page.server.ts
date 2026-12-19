import type { PageServerLoad } from './$types';
import { asc, eq } from 'drizzle-orm';
import { getDb } from '#lib/server/db/index.ts';
import * as s from '#lib/server/db/schema.ts';
import { publicTeacher } from '#lib/server/domain.ts';

export const load: PageServerLoad = async ({ platform, url }) => {
	const db = getDb(platform);
	const [teachers, packages] = await Promise.all([
		db.select().from(s.teachers).where(eq(s.teachers.active, true)),
		db.select().from(s.packages).where(eq(s.packages.active, true)).orderBy(asc(s.packages.sort))
	]);
	return {
		teachers: teachers.map(publicTeacher),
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
