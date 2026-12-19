<script lang="ts">
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import LogOut from '@lucide/svelte/icons/log-out';
	import type { Snippet } from 'svelte';
	import Logo from './Logo.svelte';
	import LocaleToggle from './LocaleToggle.svelte';
	import ThemeToggle from './ThemeToggle.svelte';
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

<div class="mesh-bg min-h-dvh">
	<header class="glass sticky top-0 z-40">
		<div class="mx-auto flex min-h-16 w-full max-w-7xl items-center gap-2 px-4 sm:px-6">
			<Logo />
			<div class="ms-auto flex items-center gap-1.5">
				<span class="hidden max-w-40 truncate text-sm font-semibold text-muted-foreground md:block">{userName}</span>
				<LocaleToggle />
				<span class="hidden min-[420px]:block"><ThemeToggle /></span>
				<button type="button" onclick={logout} aria-label={i18n.t('nav_logout')} title={i18n.t('nav_logout')}
					class="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-input bg-card shadow-soft transition hover:text-destructive">
					<LogOut class="h-5 w-5" />
				</button>
			</div>
		</div>
	</header>

	<div class="mx-auto grid w-full max-w-7xl gap-6 px-4 pb-28 pt-6 sm:px-6 lg:grid-cols-[15rem_1fr] lg:pb-12">
		<aside class="hidden lg:block">
			<nav class="sticky top-24 grid gap-1 rounded-3xl border bg-card p-3 shadow-soft" aria-label="Dashboard">
				<p class="px-3 pb-2 pt-1 font-display font-bold">{i18n.ar ? titleAr : titleEn}</p>
				{#each nav as item}
					{@const Icon = item.icon}
					<a href={item.href} aria-current={isActive(item.href) ? 'page' : undefined}
						class="flex min-h-11 items-center gap-2.5 rounded-xl px-3 font-semibold transition {isActive(item.href) ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground'}">
						<Icon class="h-5 w-5 shrink-0" />{i18n.ar ? item.labelAr : item.labelEn}
					</a>
				{/each}
			</nav>
		</aside>
		<main class="min-w-0">{@render children()}</main>
	</div>

	<!-- Mobile bottom nav -->
	<nav class="glass fixed inset-x-0 bottom-0 z-40 border-t pb-[env(safe-area-inset-bottom)] lg:hidden" aria-label="Dashboard mobile">
		<div class="mx-auto grid max-w-lg" style="grid-template-columns: repeat({nav.length}, minmax(0,1fr))">
			{#each nav as item}
				{@const Icon = item.icon}
				<a href={item.href} aria-current={isActive(item.href) ? 'page' : undefined}
					class="flex min-h-16 flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-bold {isActive(item.href) ? 'text-primary' : 'text-muted-foreground'}">
					<Icon class="h-5 w-5" />
					<span class="max-w-full truncate">{i18n.ar ? item.labelAr : item.labelEn}</span>
				</a>
			{/each}
		</div>
	</nav>
</div>
