import adapter from '@sveltejs/adapter-cloudflare';
import { sveltekit } from '@sveltejs/kit/vite';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, lazyPlugins } from 'vite-plus';

// SvelteKit 3: configuration lives in the Vite plugin (no svelte.config.js).
// Alchemy (alchemy.run.ts) provisions the same Worker + D1 as code for deploys;
// adapter-cloudflare + cloudflare.config.ts keep `vp dev/build` and
// `cf deploy` working as the manual path. Vite+ (vp) owns lint/fmt/test/hooks.
export default defineConfig({
	// Pre-commit (via .vite-hooks/pre-commit -> `vp staged`): lint+fmt staged files.
	staged: {
		'*': 'vp check --fix'
	},
	// Match the codebase style (tabs, single quotes) instead of reformatting it.
	fmt: {
		useTabs: true,
		singleQuote: true,
		trailingComma: 'none',
		printWidth: 100
	},
	lint: {
		jsPlugins: [{ name: 'vite-plus', specifier: 'vite-plus/oxlint-plugin' }],
		rules: { 'vite-plus/prefer-vite-plus-imports': 'error' },
		options: { typeAware: true, typeCheck: true }
	},
	plugins: lazyPlugins(() => [
		tailwindcss(),
		sveltekit({
			// Alchemy replaces the adapter with its own deploy target; declaring
			// adapter-cloudflare during an Alchemy deploy rewrites the
			// `cloudflare:workers` import to a virtual file its bundler cannot
			// load. Set ALCHEMY_DEPLOY=1 for `alchemy deploy`.
			adapter: process.env.ALCHEMY_DEPLOY ? undefined : adapter(),
			preprocess: vitePreprocess()
		})
	]),
	server: { port: 5173, host: true },
	// workerd provides `cloudflare:workers` at runtime; externalize it for
	// Alchemy deploys (adapter-cloudflare stubs it for dev/manual builds).
	build: process.env.ALCHEMY_DEPLOY
		? { rolldownOptions: { external: ['cloudflare:workers'] } }
		: undefined,
	// Unit tests via `vp test` (was vitest.config.ts; Vite+ owns test config).
	test: { include: ['tests/**/*.test.ts'] }
});
