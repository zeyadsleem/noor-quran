<script lang="ts">
	import Check from '@lucide/svelte/icons/check';
	import Crown from '@lucide/svelte/icons/crown';
	import type { PackageDTO } from '#lib/types.ts';
	import { i18n } from '#lib/i18n.svelte.ts';
	let { pkg }: { pkg: PackageDTO } = $props();
	const per = $derived(Math.round(pkg.priceEgp / pkg.sessions));
	const fmtEgp = (n: number) => n.toLocaleString(i18n.ar ? 'ar-EG' : 'en-US');
</script>

<article
	class="arch-card relative flex h-full flex-col overflow-hidden px-6 pb-6 pt-7 shadow-soft transition duration-300 hover:-translate-y-0.5 hover:shadow-lift {pkg.popular
		? 'panel-deep ring-1 ring-gold/60'
		: 'border border-gold/30 bg-card'}"
>
	{#if pkg.popular}
		<div class="pattern-star pointer-events-none absolute inset-0 opacity-60" aria-hidden="true"></div>
		<div class="pointer-events-none absolute inset-x-0 top-4 flex justify-center">
			<span
				class="gold-cta font-display inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-black"
			>
				<Crown class="h-3.5 w-3.5" />{i18n.pick('الأكثر اختيارًا', 'Most popular')}
			</span>
		</div>
	{:else}
		<div class="pattern-star-light pointer-events-none absolute inset-x-0 top-0 h-24 opacity-80" aria-hidden="true"></div>
	{/if}
	<div class="relative flex h-full flex-col">
		<h3 class="font-display text-center text-xl font-black {pkg.popular ? 'mt-4' : ''}">
			{i18n.ar ? pkg.nameAr : pkg.nameEn}
		</h3>
		<p class="mt-1 text-center text-sm {pkg.popular ? 'text-white/70' : 'text-muted-foreground'}">
			{pkg.sessions}
			{i18n.pick('حصة مباشرة', 'live sessions')} · {pkg.durationMin}
			{i18n.pick('دقيقة', 'min')} · {pkg.mode === 'group' ? i18n.t('group') : i18n.t('individual')}
		</p>
		<p class="mt-4 text-center">
			<span
				class="font-display text-5xl font-black {pkg.popular ? 'text-gold-grad' : ''}"
				dir="ltr">{fmtEgp(pkg.priceEgp)}</span>
			<span class="ms-1.5 text-base font-bold {pkg.popular ? 'text-white/80' : 'text-muted-foreground'}">{i18n.pick('ج.م', 'EGP')}</span>
			<span class="text-sm {pkg.popular ? 'text-white/70' : 'text-muted-foreground'}"
				>/ {i18n.pick('شهريًا', 'month')}</span
			>
		</p>
		<p class="mt-1 text-center text-sm {pkg.popular ? 'text-white/70' : 'text-muted-foreground'}">
			<span dir="ltr">{fmtEgp(per)}</span> {i18n.pick('ج.م', 'EGP')}
			{i18n.pick('للحصة', 'per session')}
		</p>
		<div class="ornament-line mx-auto my-5 w-24" aria-hidden="true"></div>
		<ul class="grid flex-1 content-start gap-2.5 text-sm">
			{#each [i18n.pick('الشيخ محمد الكومي يتابع تقدمك بنفسه', 'Sheikh Mohamed El-Koumi follows your progress personally'), i18n.pick('تذكير قبل كل حصة', 'Reminder before every class'), i18n.pick('إعادة جدولة مرنة قبل الموعد', 'Flexible rescheduling before class time'), pkg.mode === 'group' ? i18n.pick('مجموعة صغيرة حتى ٦ طلاب', 'Small group of up to 6 students') : i18n.pick('خطة شخصية حسب مستواك وهدفك', 'A personal plan for your level and goal')] as f}
				<li class="flex items-start gap-2.5">
					<span
						class="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full {pkg.popular
							? 'bg-gold/20 text-gold'
							: 'bg-sand text-amber-700 dark:text-amber-400'}"
					>
						<Check class="h-3.5 w-3.5" strokeWidth={3} />
					</span>
					<span>{f}</span>
				</li>
			{/each}
		</ul>
		{#if pkg.popular}
			<a
				href="/book?package={pkg.id}&mode={pkg.mode}"
				class="gold-cta font-display mt-6 flex min-h-12 w-full items-center justify-center rounded-full px-5 font-black transition hover:brightness-105 active:scale-[0.99]"
			>
				{i18n.pick('اختر هذه الباقة', 'Choose this package')}
			</a>
		{:else}
			<a
				href="/book?package={pkg.id}&mode={pkg.mode}"
				class="font-display mt-6 flex min-h-12 w-full items-center justify-center rounded-full border-2 border-primary/70 px-5 font-black text-primary transition hover:bg-primary hover:text-primary-foreground active:scale-[0.99]"
			>
				{i18n.pick('اختر هذه الباقة', 'Choose this package')}
			</a>
		{/if}
	</div>
</article>
