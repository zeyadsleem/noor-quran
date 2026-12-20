/// <reference types="vite/client" />
import type { Session, User } from 'better-auth';
import type { NoorEnv } from '#lib/server/env.ts';

declare global {
	namespace App {
		interface Locals {
			user: User | null;
			session: Session | null;
		}
		interface Platform {
			env: NoorEnv;
			ctx?: ExecutionContext;
			caches?: CacheStorage;
		}
	}
	namespace Cloudflare {
		interface Env extends NoorEnv {}
	}
}
export {};
