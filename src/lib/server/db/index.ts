import { createClient } from '@libsql/client';
import { drizzle as drizzleLibsql, type LibSQLDatabase } from 'drizzle-orm/libsql';
import { drizzle as drizzleD1 } from 'drizzle-orm/d1';
import * as schema from './schema';
import { getEnv } from '../env';

export type Db = LibSQLDatabase<typeof schema>;
let localDb: Db | null = null;

/** D1 binding on Cloudflare, libSQL file locally — same schema both ways. */
export function getDb(platform?: App.Platform | null): Db {
	const d1 = platform?.env?.DB ?? getEnv().DB;
	if (d1) return drizzleD1(d1, { schema }) as unknown as Db;
	if (!localDb) {
		localDb = drizzleLibsql(createClient({ url: getEnv().DATABASE_URL ?? 'file:./local.db' }), {
			schema
		});
	}
	return localDb;
}
export { schema };
