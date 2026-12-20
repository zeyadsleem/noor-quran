import * as Alchemy from 'alchemy';
import * as Cloudflare from '@alchemy.run/cloudflare';
import * as Effect from 'effect/Effect';
import * as Config from 'effect/Config';

/**
 * Noor infrastructure as code (Alchemy v2, exact-pinned beta).
 * Provisions a D1 database + the SvelteKit app as a Worker on Cloudflare's
 * free tier. No D1 `migrations` option: the app bootstrap
 * (src/lib/server/bootstrap.ts) migrates + seeds on first request.
 *   ALCHEMY_DEPLOY=1 CI=true bunx alchemy deploy --stage prod
 */
export const Database = Cloudflare.D1.Database('Database', {});

export const Site = Cloudflare.Website.SvelteKit('Site', {
	name: 'noor',
	env: {
		DB: Database,
		BETTER_AUTH_SECRET: Config.Redacted('BETTER_AUTH_SECRET'),
		BETTER_AUTH_URL: Config.String('BETTER_AUTH_URL'),
		SEED_DEMO: Config.String('SEED_DEMO').pipe(Config.withDefault('true'))
	}
});

export default Alchemy.Stack(
	'Noor',
	// Local state: Cloudflare.state() needs a Secrets Store permission on the
	// deploy token; local state keeps deploys working with a Workers+D1 token.
	{ providers: Cloudflare.providers(), state: Alchemy.localState() },
	Effect.gen(function* () {
		const site = yield* Site;
		const database = yield* Database;
		return { url: site.url, databaseId: database.databaseId };
	})
);
