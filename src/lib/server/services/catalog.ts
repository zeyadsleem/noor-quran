import { asc, eq } from 'drizzle-orm';
import type { Db } from '../db';
import * as s from '../db/schema';
import { publicTeacher } from './serialize';

/** Public catalog reads: the one teacher + EGP packages. */
export async function listTeachers(db: Db, filter: { track?: string; language?: string } = {}) {
	const rows = await db.select().from(s.teachers).where(eq(s.teachers.active, true));
	return rows
		.map(publicTeacher)
		.filter(
			(t) =>
				(!filter.track || t.tracks.includes(filter.track)) &&
				(!filter.language || t.languages.includes(filter.language))
		);
}

export async function listPackages(db: Db) {
	const rows = await db
		.select()
		.from(s.packages)
		.where(eq(s.packages.active, true))
		.orderBy(asc(s.packages.sort));
	// priceUsd is a legacy column, always 0; EGP is the only public price.
	return rows.map(({ priceUsd: _legacyUsd, ...pkg }) => pkg);
}

export async function createContactMessage(
	db: Db,
	body: { name: string; email: string; phone?: string; message: string }
) {
	await db.insert(s.contactMessages).values({ ...body, phone: body.phone ?? '' });
}
