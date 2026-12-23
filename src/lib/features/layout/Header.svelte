<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import Menu from '@lucide/svelte/icons/menu';
	import X from '@lucide/svelte/icons/x';
	import Logo from '#lib/features/layout/Logo.svelte';
	import LocaleToggle from '#lib/features/layout/LocaleToggle.svelte';
	import ThemeToggle from '#lib/features/layout/ThemeToggle.svelte';
	import { i18n, type DictKey } from '#lib/i18n.svelte.ts';
	import { signOut } from '#lib/auth-client.ts';

	let { user = null, role = null }: { user?: { name: string } | null; role?: string | null } = $props();
	let open = $state(false);
	const links: { href: string; key: DictKey | null }[] = [
		{ href: '/', key: null },
		{ href: '/plan', key: 'nav_plan' },
		{ href: '/library', key: 'nav_library' },
		{ href: '/halaqat', key: 'nav_halaqat' },
		{ href: '/pricing', key: 'nav_pricing' },
		{ href: '/about', key: 'nav_about' },
		{ href: '/contact', key: 'nav_contact' }
	];
	const label = (key: DictKey | null) => (key ? i18n.t(key) : i18n.pick('الرئيسية', 'Home'));
	const isActive = (href: string) =>
		href === '/' ? page.url.pathname === '/' : page.url.pathname.startsWith(href);
	async function logout() {
		await signOut();
		open = false;
		await goto('/', { invalidateAll: true });
	}
</script>

<header
	class="vt-header panel-deep sticky top-0 z-40 border-b border-gold/25 shadow-[0_14px_34px_-20px_oklch(0.14_0.035_168/0.9)]"
>
	<div class="pattern-star pointer-events-none absolute inset-0 opacity-60" aria-hidden="true"></div>
	<div
		class="relative mx-auto flex min-h-16 w-full max-w-[90rem] items-center gap-1 px-2.5 min-[400px]:gap-1.5 sm:px-6 xl:gap-2 xl:px-4 2xl:px-6"
	>
		<Logo light />
		<nav class="mx-auto hidden items-center gap-0 xl:flex 2xl:gap-0.5" aria-label="Main">
			{#each links as l}
				<a
					href={l.href}
					aria-current={isActive(l.href) ? 'page' : undefined}
					class="relative flex min-h-11 items-center whitespace-nowrap rounded-full px-2 text-[13px] font-semibold transition hover:bg-white/5 hover:text-white 2xl:px-2.5 2xl:text-sm {isActive(
						l.href
					)
						? 'text-gold'
						: 'text-white/75'}"
				>
					{label(l.key)}
					{#if isActive(l.href)}
						<span class="ornament-line absolute inset-x-3 bottom-1.5" aria-hidden="true"></span>
					{/if}
				</a>
			{/each}
		</nav>
		<div class="ms-auto flex shrink-0 items-center gap-1 min-[400px]:gap-1.5 xl:ms-0">
			<!-- Compact language pill, restyled for the deep bar (LocaleToggle itself is untouched) -->
			<span
				class="shrink-0 [&>button]:border-white/20 [&>button]:bg-white/10 [&>button]:p-0.5 [&>button]:shadow-none [&_.bg-accent]:bg-white/10 [&_.bg-accent]:text-gold [&_.bg-primary]:bg-gold [&_.bg-primary]:text-[oklch(0.2_0.05_80)] [&_.text-muted-foreground]:text-white/70 [&_span]:px-1.5 min-[400px]:[&_span]:px-2.5"
			>
				<LocaleToggle />
			</span>
			<span
				class="hidden xl:block [&>button]:border-white/20 [&>button]:bg-white/10 [&>button]:text-[var(--cream)] [&>button]:shadow-none"
			>
				<ThemeToggle />
			</span>
			{#if user}
				<a
					href={role && role !== 'student' ? '/teacher' : '/dashboard'}
					class="hidden min-h-11 items-center whitespace-nowrap rounded-full border border-white/25 px-4 text-sm font-semibold text-white/85 transition hover:bg-white/10 hover:text-white sm:flex"
				>
					{role && role !== 'student' ? i18n.t('nav_teacher') : i18n.t('nav_dashboard')}
				</a>
			{:else}
				<a
					href="/login"
					class="hidden min-h-11 items-center whitespace-nowrap rounded-full px-2 text-[13px] font-semibold text-white/85 transition hover:bg-white/10 hover:text-white sm:flex 2xl:px-3 2xl:text-sm"
				>
					{i18n.t('nav_login')}
				</a>
			{/if}
			<a
				href="/book?trial=1"
				class="gold-cta font-display hidden min-h-11 min-[480px]:flex items-center whitespace-nowrap rounded-full px-2.5 text-[13px] font-black transition hover:brightness-105 active:scale-[0.98] min-[400px]:px-4 sm:text-sm xl:px-3 xl:text-[13px] 2xl:px-4 2xl:text-sm"
			>
				{i18n.pick('ابدأ مجانًا', 'Start free')}
			</a>
			<button
				type="button"
				onclick={() => (open = !open)}
				aria-label="Menu"
				aria-expanded={open}
				class="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-white/5 text-[var(--cream)] transition hover:bg-white/10 xl:hidden"
			>
				{#if open}<X class="h-5 w-5" />{:else}<Menu class="h-5 w-5" />{/if}
			</button>
		</div>
	</div>
	{#if open}
		<nav class="relative border-t border-white/10 px-3 py-3 sm:px-6 xl:hidden" aria-label="Mobile">
			<div class="mx-auto grid w-full max-w-7xl gap-0.5">
				{#each links as l}
					<a
						href={l.href}
						onclick={() => (open = false)}
						aria-current={isActive(l.href) ? 'page' : undefined}
						class="font-display flex min-h-12 items-center gap-2.5 rounded-xl px-3 font-bold transition hover:bg-white/5 {isActive(
							l.href
						)
							? 'text-gold'
							: 'text-white/85'}"
					>
						<span
							class="h-1.5 w-1.5 shrink-0 rotate-45 {isActive(l.href) ? 'bg-gold' : 'bg-gold/40'}"
							aria-hidden="true"
						></span>
						{label(l.key)}
					</a>
				{/each}
				<div class="ornament-line mx-3 my-2" aria-hidden="true"></div>
				{#if user}
					<a
						href={role && role !== 'student' ? '/teacher' : '/dashboard'}
						onclick={() => (open = false)}
						class="font-display flex min-h-12 items-center rounded-xl px-3 font-bold text-white/85 transition hover:bg-white/5"
					>
						{role && role !== 'student' ? i18n.t('nav_teacher') : i18n.t('nav_dashboard')}
					</a>
					<button
						type="button"
						onclick={logout}
						class="font-display flex min-h-12 cursor-pointer items-center rounded-xl px-3 text-start font-bold text-red-300 transition hover:bg-red-400/10"
					>
						{i18n.t('nav_logout')}
					</button>
				{:else}
					<a
						href="/login"
						onclick={() => (open = false)}
						class="font-display flex min-h-12 items-center rounded-xl px-3 font-bold text-white/85 transition hover:bg-white/5"
					>
						{i18n.t('nav_login')}
					</a>
				{/if}
				<div class="flex min-h-12 items-center justify-between px-3">
					<span class="text-sm font-semibold text-white/70">{i18n.pick('المظهر', 'Appearance')}</span>
					<span
						class="[&>button]:border-white/20 [&>button]:bg-white/10 [&>button]:text-[var(--cream)] [&>button]:shadow-none"
					>
						<ThemeToggle />
					</span>
				</div>
				<a
					href="/book?trial=1"
					onclick={() => (open = false)}
					class="gold-cta font-display mt-2 flex min-h-12 w-full items-center justify-center rounded-full px-5 font-black transition hover:brightness-105 active:scale-[0.99]"
				>
					{i18n.t('nav_trial')}
				</a>
			</div>
		</nav>
	{/if}
</header>
