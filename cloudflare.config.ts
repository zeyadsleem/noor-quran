import { bindings, defineConfig } from 'cf/config';

/** Manual deploy path (adapter-cloudflare 10 / `cf` CLI); Alchemy is primary. */
export default defineConfig({
	worker: {
		name: 'noor-quran',
		compatibilityDate: '2026-12-01',
		compatibilityFlags: ['nodejs_compat'],
		env: {
			DB: bindings.d1({ name: 'noor-db' }),
			BETTER_AUTH_SECRET: bindings.secret(),
			BETTER_AUTH_URL: bindings.text('https://noor-quran.example.workers.dev'),
			SEED_DEMO: bindings.text('true')
		}
	}
});
