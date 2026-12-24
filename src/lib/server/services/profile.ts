import { eq } from 'drizzle-orm';
import type { Db } from '../db';
import * as s from '../db/schema';

export async function getProfile(db: Db, userId: string) {
	const [p] = await db.select().from(s.profiles).where(eq(s.profiles.userId, userId)).limit(1);
	return p ?? null;
}

/** Ensure a profile row exists; concurrent first requests cannot 500. */
export async function ensureProfile(db: Db, userId: string) {
	await db
		.insert(s.profiles)
		.values({ userId, role: 'student' })
		.onConflictDoNothing({ target: s.profiles.userId });
	const profile = await getProfile(db, userId);
	if (!profile) throw new Error(`Failed to ensure profile for ${userId}`);
	return profile;
}
