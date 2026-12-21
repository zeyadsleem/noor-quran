<script lang="ts">
	import '../app.css';
	import { onMount } from 'svelte';
	import { browser } from '$app/env';
	import { goto } from '$app/navigation';
	import { registerWebMcpTools } from '#lib/webmcp.ts';
	import { QueryClient, QueryClientProvider } from '@tanstack/svelte-query';
	import { ModeWatcher } from 'mode-watcher';
	import { Toaster } from 'svelte-sonner';
	import { i18n } from '#lib/i18n.svelte.ts';
	// Critical font subsets, preloaded so headings/body paint in the real
	// font on first render instead of swapping (swap + metric-matched
	// fallbacks in app.css cover everything else, e.g. Amiri ayah quotes).
	import cairoArabic from '@fontsource-variable/cairo/files/cairo-arabic-wght-normal.woff2?url';
	import tajawalArabic400 from '@fontsource/tajawal/files/tajawal-arabic-400-normal.woff2?url';
	import tajawalArabic700 from '@fontsource/tajawal/files/tajawal-arabic-700-normal.woff2?url';
	import cairoLatin from '@fontsource-variable/cairo/files/cairo-latin-wght-normal.woff2?url';
	import interLatin from '@fontsource-variable/inter/files/inter-latin-wght-normal.woff2?url';
	let { data, children } = $props();
	// Render in the cookie locale from the first byte: setting it here runs
	// during SSR and again at hydration, before any child reads i18n.
	if (data.locale) i18n.locale = data.locale;
	const queryClient = new QueryClient({
		defaultOptions: { queries: { enabled: browser, staleTime: 30_000, retry: 1 } }
	});
	onMount(() => {
		i18n.init();
		// WebMCP: expose safe read-only tools (+ booking-form navigation)
		// to browser AI agents; no-op where unsupported.
		return registerWebMcpTools((path) => goto(path));
	});
</script>

<svelte:head>
	{#if data.locale === 'en'}
		<!-- EN first paint is Latin: preload Cairo/Inter Latin, not Arabic subsets. -->
		<link rel="preload" href={cairoLatin} as="font" type="font/woff2" crossorigin="anonymous" />
		<link rel="preload" href={interLatin} as="font" type="font/woff2" crossorigin="anonymous" />
	{:else}
		<link rel="preload" href={cairoArabic} as="font" type="font/woff2" crossorigin="anonymous" />
		<link rel="preload" href={tajawalArabic400} as="font" type="font/woff2" crossorigin="anonymous" />
		<link rel="preload" href={tajawalArabic700} as="font" type="font/woff2" crossorigin="anonymous" />
	{/if}
</svelte:head>

<ModeWatcher />
<QueryClientProvider client={queryClient}>
	{@render children()}
</QueryClientProvider>
<Toaster richColors position="top-center" dir={i18n.dir} />
