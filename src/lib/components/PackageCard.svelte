<script lang="ts">
	import Check from '@lucide/svelte/icons/check';
	import Crown from '@lucide/svelte/icons/crown';
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import type { PackageDTO } from '#lib/types.ts';
	import { i18n } from '#lib/i18n.svelte.ts';
	let { pkg }: { pkg: PackageDTO } = $props();
	const per = $derived(Math.round((pkg.priceUsd / pkg.sessions) * 10) / 10);
</script>

<article class="relative flex h-full flex-col rounded-3xl border bg-card p-5 shadow-soft {pkg.popular ? 'border-primary/50 ring-2 ring-primary/25' : ''}">
	{#if pkg.popular}
		<Badge variant="gold" class="absolute -top-3 start-5"><Crown class="h-3.5 w-3.5" />{i18n.pick('الأكثر اختيارًا', 'Most popular')}</Badge>
	{/if}
	<h3 class="font-display text-lg font-bold">{i18n.ar ? pkg.nameAr : pkg.nameEn}</h3>
	<p class="text-sm text-muted-foreground">
		{pkg.sessions} {i18n.pick('حصة مباشرة', 'live sessions')} · {pkg.durationMin} {i18n.pick('دقيقة', 'min')} · {pkg.mode === 'group' ? i18n.t('group') : i18n.t('individual')}
	</p>
	<p class="mt-4">
		<span class="font-display text-4xl font-black" dir="ltr">${pkg.priceUsd}</span>
		<span class="text-sm text-muted-foreground">/ {i18n.pick('شهريًا', 'month')}</span>
	</p>
	<p class="mt-1 text-sm text-muted-foreground">
		<span dir="ltr">${per}</span> {i18n.pick('للحصة', 'per session')}
		{#if pkg.priceEgp}· <span dir="ltr">≈ {pkg.priceEgp.toLocaleString('en-US')} EGP</span>{/if}
	</p>
	<ul class="mt-4 grid flex-1 gap-2 text-sm">
		{#each [
			i18n.pick('معلّم ثابت تتابع معه تقدمك', 'A consistent teacher who follows your progress'),
			i18n.pick('تذكير قبل كل حصة', 'Reminder before every class'),
			i18n.pick('إعادة جدولة مرنة قبل الموعد', 'Flexible rescheduling before class time'),
			pkg.mode === 'group'
				? i18n.pick('مجموعة صغيرة حتى ٦ طلاب', 'Small group of up to 6 students')
				: i18n.pick('خطة شخصية حسب مستواك وهدفك', 'A personal plan for your level and goal')
		] as f}
			<li class="flex items-start gap-2"><Check class="mt-1 h-4 w-4 shrink-0 text-primary" /><span>{f}</span></li>
		{/each}
	</ul>
	<Button href="/book?package={pkg.id}&mode={pkg.mode}" variant={pkg.popular ? 'default' : 'outline'} class="mt-5 w-full">
		{i18n.pick('اختر هذه الباقة', 'Choose this package')}
	</Button>
</article>
