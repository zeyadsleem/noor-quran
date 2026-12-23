<script lang="ts">
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import LogOut from '@lucide/svelte/icons/log-out';
	import type { Snippet } from 'svelte';
	import Logo from '#lib/features/layout/Logo.svelte';
	import LocaleToggle from '#lib/features/layout/LocaleToggle.svelte';
	import ThemeToggle from '#lib/features/layout/ThemeToggle.svelte';
	import { signOut } from '#lib/auth-client.ts';
	import { i18n } from '#lib/i18n.svelte.ts';

	interface NavItem { href: string; labelAr: string; labelEn: string; icon: any }
	let { titleAr, titleEn, nav, userName, children }: {
		titleAr: string; titleEn: string; nav: NavItem[]; userName: string; children: Snippet;
	} = $props();

	const isActive = (href: string) =>
		href === '/dashboard' || href === '/teacher'
			? page.url.pathname === href
			: page.url.pathname.startsWith(href);
	async function logout() {
		await signOut();
		await goto('/', { invalidateAll: true });
	}
</script>

<div class="pattern-star-light min-h-dvh">
	<header class="vt-header panel-deep sticky top-0 z-40 shadow-lift">
		<div class="pattern-star pointer-events-none absolute inset-0" aria-hidden="true"></div>
		<div class="relative mx-auto flex min-h-16 w-full max-w-7xl items-center gap-2 px-4 py-1.5 sm:px-6">
			<Logo light />
			<div class="ms-auto flex items-center gap-1.5">
				<span class="hidden max-w-40 truncate text-sm font-semibold text-white/75 md:block">{userName}</span>
				<LocaleToggle />
				<span class="hidden min-[420px]:block"><ThemeToggle /></span>
				<button type="button" onclick={logout} aria-label={i18n.t('nav_logout')} title={i18n.t('nav_logout')}
					class="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-white/10 text-white transition hover:border-gold/60 hover:text-gold">
					<LogOut class="rtl-flip h-5 w-5" />
				</button>
			</div>
		</div>
		<div class="ornament-line relative" aria-hidden="true"></div>
	</header>

	<div class="mx-auto grid w-full max-w-7xl gap-6 px-4 pb-28 pt-6 sm:px-6 lg:grid-cols-[15.5rem_1fr] lg:pb-12">
		<aside class="hidden lg:block">
			<nav class="panel-deep sticky top-24 overflow-hidden rounded-[1.75rem] border border-gold/25 p-3 shadow-lift" aria-label="Dashboard">
				<div class="pattern-star pointer-events-none absolute inset-0" aria-hidden="true"></div>
				<div class="relative grid gap-1">
					<p class="px-3 pb-1 pt-2 font-display text-lg font-black"><span class="text-gold-grad">{i18n.ar ? titleAr : titleEn}</span></p>
					<p class="truncate px-3 pb-2 text-[13px] text-white/60">{userName}</p>
					<div class="ornament-line mx-3 mb-2" aria-hidden="true"></div>
					{#each nav as item}
						{@const Icon = item.icon}
						<a href={item.href} aria-current={isActive(item.href) ? 'page' : undefined}
							class="flex min-h-12 items-center gap-2.5 rounded-2xl px-3 font-bold transition {isActive(item.href) ? 'gold-cta' : 'text-white/75 hover:bg-white/10 hover:text-white'}">
							<Icon class="h-5 w-5 shrink-0" />{i18n.ar ? item.labelAr : item.labelEn}
						</a>
					{/each}
					<p class="font-ayah px-3 pb-1 pt-4 text-center text-[15px] leading-7 text-white/55"><bdi dir="rtl">﴿وَقُل رَّبِّ زِدْنِي عِلْمًا﴾</bdi></p>
				</div>
			</nav>
		</aside>
		<main class="min-w-0">{@render children()}</main>
	</div>

	<!-- Mobile bottom nav -->
	<nav class="vt-dash-nav panel-deep fixed inset-x-0 bottom-0 z-40 pb-[env(safe-area-inset-bottom)] shadow-lift lg:hidden" aria-label="Dashboard mobile">
		<div class="ornament-line" aria-hidden="true"></div>
		<div class="pattern-star pointer-events-none absolute inset-0" aria-hidden="true"></div>
		<div class="relative mx-auto grid max-w-lg" style="grid-template-columns: repeat({nav.length}, minmax(0,1fr))">
			{#each nav as item}
				{@const Icon = item.icon}
				<a href={item.href} aria-current={isActive(item.href) ? 'page' : undefined}
					class="relative flex min-h-16 flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-bold transition {isActive(item.href) ? 'text-gold' : 'text-white/60'}">
					{#if isActive(item.href)}<span class="absolute top-0 h-1 w-8 rounded-full bg-gold" aria-hidden="true"></span>{/if}
					<Icon class="h-5 w-5" />
					<span class="max-w-full truncate">{i18n.ar ? item.labelAr : item.labelEn}</span>
				</a>
			{/each}
		</div>
	</nav>
</div>
