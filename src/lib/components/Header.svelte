<script lang="ts">
	import { goto } from '$app/navigation';
	import Menu from '@lucide/svelte/icons/menu';
	import X from '@lucide/svelte/icons/x';
	import Logo from './Logo.svelte';
	import LocaleToggle from './LocaleToggle.svelte';
	import ThemeToggle from './ThemeToggle.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { i18n } from '#lib/i18n.svelte.ts';
	import { signOut } from '#lib/auth-client.ts';

	let { user = null, role = null }: { user?: { name: string } | null; role?: string | null } = $props();
	let open = $state(false);
	const links = [
		{ href: '/#tracks', key: 'nav_tracks' as const },
		{ href: '/teachers', key: 'nav_teachers' as const },
		{ href: '/pricing', key: 'nav_pricing' as const },
		{ href: '/#faq', key: 'nav_faq' as const },
		{ href: '/contact', key: 'nav_contact' as const }
	];
	async function logout() {
		await signOut();
		open = false;
		await goto('/', { invalidateAll: true });
	}
</script>

<header class="glass sticky top-0 z-40">
	<div class="mx-auto flex min-h-16 w-full max-w-7xl items-center gap-2 px-4 sm:px-6">
		<Logo />
		<nav class="mx-auto hidden items-center gap-1 lg:flex" aria-label="Main">
			{#each links as l}
				<a href={l.href} class="flex min-h-11 items-center rounded-xl px-3 text-sm font-semibold text-muted-foreground transition hover:bg-accent/60 hover:text-foreground">{i18n.t(l.key)}</a>
			{/each}
		</nav>
		<div class="ms-auto flex items-center gap-1.5 lg:ms-0">
			<LocaleToggle />
			<span class="hidden min-[420px]:block"><ThemeToggle /></span>
			{#if user}
				<Button href={role && role !== 'student' ? '/teacher' : '/dashboard'} variant="outline" class="hidden sm:inline-flex">
					{role && role !== 'student' ? i18n.t('nav_teacher') : i18n.t('nav_dashboard')}
				</Button>
			{:else}
				<Button href="/login" variant="ghost" class="hidden sm:inline-flex">{i18n.t('nav_login')}</Button>
			{/if}
			<Button href="/book?trial=1" variant="gold" class="hidden md:inline-flex">{i18n.t('nav_trial')}</Button>
			<button type="button" onclick={() => (open = !open)} aria-label="Menu" aria-expanded={open}
				class="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-input bg-card shadow-soft lg:hidden">
				{#if open}<X class="h-5 w-5" />{:else}<Menu class="h-5 w-5" />{/if}
			</button>
		</div>
	</div>
	{#if open}
		<nav class="border-t px-4 py-3 lg:hidden" aria-label="Mobile">
			<div class="grid gap-1">
				{#each links as l}
					<a href={l.href} onclick={() => (open = false)} class="flex min-h-11 items-center rounded-xl px-3 font-semibold hover:bg-accent/60">{i18n.t(l.key)}</a>
				{/each}
				{#if user}
					<a href={role && role !== 'student' ? '/teacher' : '/dashboard'} onclick={() => (open = false)} class="flex min-h-11 items-center rounded-xl px-3 font-semibold hover:bg-accent/60">
						{role && role !== 'student' ? i18n.t('nav_teacher') : i18n.t('nav_dashboard')}
					</a>
					<button type="button" onclick={logout} class="flex min-h-11 cursor-pointer items-center rounded-xl px-3 text-start font-semibold text-destructive hover:bg-destructive/10">{i18n.t('nav_logout')}</button>
				{:else}
					<a href="/login" onclick={() => (open = false)} class="flex min-h-11 items-center rounded-xl px-3 font-semibold hover:bg-accent/60">{i18n.t('nav_login')}</a>
				{/if}
				<Button href="/book?trial=1" variant="gold" class="mt-2 w-full">{i18n.t('nav_trial')}</Button>
			</div>
		</nav>
	{/if}
</header>
