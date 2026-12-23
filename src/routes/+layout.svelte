<script lang="ts">
	import '../app.css';
	import { onMount } from 'svelte';
	import { browser } from '$app/env';
	import { afterNavigate, goto, onNavigate } from '$app/navigation';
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

	// Page transitions: fast, app-like crossfade + a short slide in the
	// reading direction (forward enters from the inline-end side, so RTL
	// and LTR mirror each other; history-back reverses). Native View
	// Transitions where available — the keyframes live in app.css and read
	// the --vt-* offsets set here. Reduced-motion users and same-page
	// (hash/query-only) navigations stay instant.
	let shell: HTMLDivElement;
	const reducedMotion = () =>
		typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
	const viewTransitions = () =>
		typeof document !== 'undefined' && typeof document.startViewTransition === 'function';

	onNavigate((navigation) => {
		if (!viewTransitions() || reducedMotion() || navigation.willUnload) return;
		if (!navigation.from || !navigation.to) return;
		if (navigation.from.url.pathname === navigation.to.url.pathname) return;
		const back = navigation.type === 'popstate' && navigation.delta < 0;
		// Inline-end is left in RTL, right in LTR. Forward: the new page
		// enters from inline-end and the old one leaves toward inline-start.
		const enterFrom = (i18n.dir === 'rtl' ? -1 : 1) * (back ? -1 : 1);
		const root = document.documentElement.style;
		root.setProperty('--vt-enter-x', `${enterFrom * 18}px`);
		root.setProperty('--vt-exit-x', `${enterFrom * -10}px`);
		return new Promise<void>((resolve) => {
			document.startViewTransition(async () => {
				resolve();
				await navigation.complete;
			});
		});
	});

	// Fallback for browsers without View Transitions: a short opacity fade
	// on the shell (opacity only — a transform here would become the
	// containing block for fixed bars and make them jump mid-animation).
	afterNavigate((navigation) => {
		if (viewTransitions() || reducedMotion() || !shell) return;
		if (!navigation.from || !navigation.to) return;
		if (navigation.from.url.pathname === navigation.to.url.pathname) return;
		shell.classList.remove('page-enter');
		// Restart the animation on consecutive navigations.
		void shell.offsetWidth;
		shell.classList.add('page-enter');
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
	<div bind:this={shell} class="page-shell">
		{@render children()}
	</div>
</QueryClientProvider>
<Toaster richColors position="top-center" dir={i18n.dir} />
