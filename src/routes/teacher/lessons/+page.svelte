<script lang="ts">
	import { createVirtualizer } from '@tanstack/svelte-virtual';
	import { get } from 'svelte/store';
	import AdminLessonCard from '#lib/features/lessons/AdminLessonCard.svelte';
	import { i18n } from '#lib/i18n.svelte.ts';
	import type { PageData } from './$types';
	let { data }: { data: PageData } = $props();
	let filter = $state<'all' | 'booked' | 'completed' | 'trial'>('all');
	const shown = $derived(
		data.lessons.filter((l) =>
			filter === 'all' ? true : filter === 'trial' ? l.isTrial : l.status === filter
		)
	);
	const chip = (active: boolean) =>
		`min-h-11 shrink-0 cursor-pointer rounded-full border px-4 font-bold transition ${active ? 'gold-cta border-transparent' : 'bg-card text-muted-foreground hover:border-gold/60'}`;

	/**
	 * TanStack Virtual: the all-classes list grows without bound, so only
	 * the visible AdminLessonCards are mounted. Card heights vary (mobile
	 * wrapping, meeting-link row), hence dynamic measurement; the 16px
	 * gap lives inside each measured row (pb-4).
	 */
	let scrollEl = $state<HTMLDivElement | null>(null);
	const virtualizer = createVirtualizer<HTMLDivElement, HTMLDivElement>({
		count: 0,
		getScrollElement: () => scrollEl,
		estimateSize: () => 264,
		overscan: 4,
		initialRect: { width: 800, height: 640 }
	});
	$effect(() => {
		// get() not $virtualizer: reading the store here would retrigger
		// this effect on every setOptions store update (update-depth loop).
		get(virtualizer).setOptions({
			count: shown.length,
			getItemKey: (index) => shown[index]?.id ?? index
		});
	});
	const measure = (node: HTMLDivElement) => {
		get(virtualizer).measureElement(node);
	};
</script>

<svelte:head><title>{i18n.pick('الحصص | نور', 'Classes | Noor')}</title></svelte:head>
<div class="panel-deep relative overflow-hidden rounded-[2rem] border border-gold/25 px-5 py-6 shadow-lift sm:px-7">
	<div class="pattern-star pointer-events-none absolute inset-0" aria-hidden="true"></div>
	<div class="relative">
		<p class="font-ayah text-lg leading-8 text-gold/90"><bdi dir="rtl">﴿وَرَتِّلِ الْقُرْآنَ تَرْتِيلًا﴾</bdi></p>
		<h1 class="font-display text-[clamp(1.5rem,5.5vw,2.2rem)] font-black">{i18n.pick('كل الحصص', 'All classes')}</h1>
		<p class="mt-1 text-sm text-white/75">{shown.length} {i18n.pick('حصة', 'classes')}</p>
	</div>
</div>
<div class="mt-4 flex gap-2 overflow-x-auto pb-1">
	<button type="button" class={chip(filter === 'all')} onclick={() => (filter = 'all')}>{i18n.pick('الكل', 'All')}</button>
	<button type="button" class={chip(filter === 'booked')} onclick={() => (filter = 'booked')}>{i18n.pick('مؤكدة', 'Booked')}</button>
	<button type="button" class={chip(filter === 'completed')} onclick={() => (filter = 'completed')}>{i18n.pick('مكتملة', 'Completed')}</button>
	<button type="button" class={chip(filter === 'trial')} onclick={() => (filter = 'trial')}>{i18n.pick('تجريبية', 'Trials')}</button>
</div>
{#if shown.length}
	<div
		bind:this={scrollEl}
		class="mt-4 max-h-[72dvh] overflow-y-auto overscroll-contain pe-1"
		aria-label={i18n.pick('قائمة الحصص', 'Classes list')}
	>
		<div class="relative w-full" style="height: {$virtualizer.getTotalSize()}px">
			{#each $virtualizer.getVirtualItems() as item (item.key)}
				{#if shown[item.index]}
					<div
						{@attach measure}
						data-index={item.index}
						class="absolute inset-x-0 top-0 pb-4"
						style="transform: translateY({item.start}px)"
					>
						<AdminLessonCard lesson={shown[item.index]} />
					</div>
				{/if}
			{/each}
		</div>
	</div>
{:else}
	<p class="arch-card pattern-star-light mt-4 border border-dashed border-gold/40 bg-card px-5 pb-6 pt-6 text-center text-muted-foreground shadow-soft">{i18n.pick('لا توجد حصص هنا.', 'No classes here.')}</p>
{/if}
