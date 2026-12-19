<script lang="ts">
	import Gift from '@lucide/svelte/icons/gift';
	import Header from '#lib/components/Header.svelte';
	import Footer from '#lib/components/Footer.svelte';
	import PackageCard from '#lib/components/PackageCard.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { i18n } from '#lib/i18n.svelte.ts';
	import type { PageData } from './$types';
	let { data }: { data: PageData } = $props();
	let mode = $state<'individual' | 'group'>('individual');
	const shown = $derived(data.packages.filter((p) => p.mode === mode));
</script>

<svelte:head><title>{i18n.pick('الباقات | نور', 'Packages | Noor')}</title></svelte:head>
<Header user={data.user} role={data.role} />
<main class="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6">
	<h1 class="text-center font-display text-[clamp(1.8rem,6vw,2.8rem)] font-black">{i18n.pick('باقات تناسب هدفك ووقتك', 'Packages for your goal and schedule')}</h1>
	<p class="mx-auto mt-2 max-w-2xl text-center text-muted-foreground">
		{i18n.pick('حصص مباشرة مدتها ٤٥ دقيقة. الباقات الفردية من ٨ إلى ١٢ دولارًا للحصة، والجماعية بنصف السعر تقريبًا. الأسعار بالدولار مع ما يعادلها تقريبًا بالجنيه المصري.', 'Live 45-minute sessions. 1-on-1 from $8–12 per session; group at about half. Prices in USD with approximate EGP equivalents.')}
	</p>

	<div class="mx-auto mt-8 flex max-w-2xl flex-col items-center gap-3 rounded-3xl border border-gold/50 bg-gold/10 px-5 py-5 text-center sm:flex-row sm:text-start">
		<span class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gold/25 text-amber-700 dark:text-amber-300"><Gift class="h-6 w-6" /></span>
		<div class="min-w-0 flex-1">
			<p class="font-display font-bold">{i18n.pick('حصتك الأولى مجانية', 'Your first class is free')}</p>
			<p class="text-sm text-muted-foreground">{i18n.pick('حصة تجريبية ٣٠ دقيقة لتحديد مستواك قبل أي التزام.', 'A 30-minute trial to assess your level, with no commitment.')}</p>
		</div>
		<Button href="/book?trial=1" variant="gold" class="w-full sm:w-auto">{i18n.t('nav_trial')}</Button>
	</div>

	<div class="mx-auto mt-8 flex w-fit rounded-full border bg-card p-1 shadow-soft" role="tablist" aria-label="Mode">
		<button type="button" onclick={() => (mode = 'individual')} class="min-h-11 cursor-pointer rounded-full px-5 font-bold transition {mode === 'individual' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'}">{i18n.t('individual')}</button>
		<button type="button" onclick={() => (mode = 'group')} class="min-h-11 cursor-pointer rounded-full px-5 font-bold transition {mode === 'group' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'}">{i18n.t('group')}</button>
	</div>

	<div class="mt-10 grid gap-4 pt-2 sm:grid-cols-2 xl:grid-cols-4">
		{#each shown as pkg}<PackageCard {pkg} />{/each}
	</div>
	<p class="mx-auto mt-8 max-w-2xl text-center text-sm text-muted-foreground">
		{i18n.pick('رصيد الحصص يُحجز عند تأكيد الموعد ويعود إليك عند الإلغاء قبل الحصة. للدفع وتفعيل الباقة تواصل معنا عبر واتساب.', 'A session is reserved when you book and returned if you cancel before class. Message us on WhatsApp to pay and activate your package.')}
	</p>
</main>
<Footer />
