/** Runtime env: Worker bindings (cloudflare:workers) registered by hooks,
 *  falling back to process.env for local dev/scripts. Same pattern as Mawid. */
export interface NoorEnv {
	DB?: D1Database;
	BETTER_AUTH_SECRET?: string;
	BETTER_AUTH_URL?: string;
	SEED_DEMO?: string;
	DATABASE_URL?: string;
	REMINDER_WEBHOOK_URL?: string;
	WHATSAPP_TOKEN?: string;
	RESEND_API_KEY?: string;
}
const g = globalThis as typeof globalThis & { __noor_env?: NoorEnv };
export function registerEnv(env: NoorEnv | undefined | null) {
	if (env && Object.keys(env).length) g.__noor_env = env;
}
export function getEnv(): NoorEnv {
	const merged: NoorEnv = { ...(typeof process !== 'undefined' ? (process.env as NoorEnv) : {}) };
	for (const [k, v] of Object.entries(g.__noor_env ?? {})) {
		if (v !== undefined && v !== '') (merged as Record<string, unknown>)[k] = v;
	}
	return merged;
}
