<script lang="ts">
	import AdminLessonCard from '#lib/components/AdminLessonCard.svelte';
	import { i18n } from '#lib/i18n.svelte.ts';
	import type { PageData } from './$types';
	let { data }: { data: PageData } = $props();
	let filter = $state<'all' | 'booked' | 'completed' | 'trial'>('all');
	const shown = $derived(data.lessons.filter((l) =>
		filter === 'all' ? true : filter === 'trial' ? l.isTrial : l.status === filter));
	const chip = (active: boolean) =>
		`min-h-11 shrink-0 cursor-pointer rounded-full border px-4 font-semibold transition ${active ? 'border-primary bg-primary text-primary-foreground' : 'bg-card text-muted-foreground'}`;
</script>

<svelte:head><title>{i18n.pick('الحصص | نور', 'Classes | Noor')}</title></svelte:head>
<h1 class="font-display text-[clamp(1.5rem,5.5vw,2.2rem)] font-black">{i18n.pick('كل الحصص', 'All classes')}</h1>
<div class="mt-4 flex gap-2 overflow-x-auto pb-1">
	<button type="button" class={chip(filter === 'all')} onclick={() => (filter = 'all')}>{i18n.pick('الكل', 'All')}</button>
	<button type="button" class={chip(filter === 'booked')} onclick={() => (filter = 'booked')}>{i18n.pick('مؤكدة', 'Booked')}</button>
	<button type="button" class={chip(filter === 'completed')} onclick={() => (filter = 'completed')}>{i18n.pick('مكتملة', 'Completed')}</button>
	<button type="button" class={chip(filter === 'trial')} onclick={() => (filter = 'trial')}>{i18n.pick('تجريبية', 'Trials')}</button>
</div>
{#if shown.length}
	<div class="mt-4 grid gap-4">{#each shown as lesson}<AdminLessonCard {lesson} />{/each}</div>
{:else}
	<p class="mt-4 rounded-3xl border bg-card px-5 py-10 text-center text-muted-foreground shadow-soft">{i18n.pick('لا توجد حصص هنا.', 'No classes here.')}</p>
{/if}
