/** Seed by hitting the bootstrap path: start the dev server once, or run this
 *  after `bun run db:migrate:local`. The app also seeds on first request. */
import { ensureReady } from '../src/lib/server/bootstrap';
await ensureReady();
console.log('Seed complete (demo@noor.app / teacher@noor.app, password demo1234)');
