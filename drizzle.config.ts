import { defineConfig } from 'drizzle-kit';

/** One SQLite schema: local libSQL file or Cloudflare D1 in production. */
export default defineConfig({
	schema: './src/lib/server/db/schema.ts',
	out: './migrations',
	dialect: 'sqlite',
	dbCredentials: { url: process.env.DATABASE_URL ?? 'file:./local.db' }
});
