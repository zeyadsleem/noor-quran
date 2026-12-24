import { eq, sql } from 'drizzle-orm';
import { getDb } from './db';
import { ensureConcurrencySchema } from './db/concurrency';
import * as s from './db/schema';
import { getEnv } from './env';
import { getAuth } from './auth';
import { seedDemo, DEMO_STUDENT_EMAIL, DEMO_TEACHER_EMAIL, DEMO_PASSWORD } from './seed';
// Bundled migration so a fresh DB (local file or new D1) self-provisions
// on first request; Alchemy deploy needs no D1 migrations option.
import migrationSql from '../../../migrations/0000_noor.sql?raw';

let ready: Promise<void> | null = null;

export function ensureReady(): Promise<void> {
	if (!ready) {
		ready = bootstrap().catch((error) => {
			ready = null;
			console.error('[noor] bootstrap failed', error);
			throw error;
		});
	}
	return ready;
}

async function ensureUser(email: string, name: string) {
	const db = getDb();
	let [u] = await db.select().from(s.user).where(eq(s.user.email, email)).limit(1);
	if (!u) {
		try {
			await getAuth().api.signUpEmail({ body: { name, email, password: DEMO_PASSWORD } });
		} catch {
			/* concurrent isolate may have created it */
		}
		[u] = await db.select().from(s.user).where(eq(s.user.email, email)).limit(1);
	}
	if (!u) throw new Error(`Failed to create demo user ${email}`);
	return u;
}

async function bootstrap() {
	const db = getDb();
	const tables = await db.all<{ name: string }>(
		sql`SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'teachers'`
	);
	if (!tables.length) {
		for (const statement of migrationSql.split('--> statement-breakpoint')) {
			const trimmed = statement.trim();
			if (trimmed) await db.run(sql.raw(trimmed));
		}
	}
	// Race-condition guards (triggers/unique indexes) on every boot,
	// including already-live databases created before they existed.
	await ensureConcurrencySchema(db);
	if (getEnv().SEED_DEMO === 'false') return;
	// seedDemo is resumable/idempotent and returns fast once complete.
	const student = await ensureUser(DEMO_STUDENT_EMAIL, 'طالب تجريبي');
	const teacher = await ensureUser(DEMO_TEACHER_EMAIL, 'الشيخ محمد الكومي');
	if (teacher.name !== 'الشيخ محمد الكومي')
		await db.update(s.user).set({ name: 'الشيخ محمد الكومي' }).where(eq(s.user.id, teacher.id));
	await seedDemo(db, student.id, teacher.id);
}
