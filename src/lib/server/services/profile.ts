import { eq } from 'drizzle-orm';
import type { Db } from '../db';
import * as s from '../db/schema';

export async function getProfile(db: Db, userId: string) {
	const [p] = await db.select().from(s.profiles).where(eq(s.profiles.userId, userId)).limit(1);
	return p ?? null;
}

/** Ensure a profile row exists (new signups default to student). */
export async function ensureProfile(db: Db, userId: string) {
	const existing = await getProfile(db, userId);
	if (existing) return existing;
	const [created] = await db.insert(s.profiles).values({ userId, role: 'student' }).returning();
	return created;
}
