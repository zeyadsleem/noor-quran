<script lang="ts">
	import CalendarPlus from '@lucide/svelte/icons/calendar-plus';
	import LessonCard from '#lib/components/LessonCard.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { i18n } from '#lib/i18n.svelte.ts';
	import type { PageData } from './$types';
	let { data }: { data: PageData } = $props();
	const now = Date.now();
	const upcoming = $derived(data.lessons.filter((l) => l.status === 'booked' && new Date(l.startsAt).getTime() > now));
	const past = $derived(data.lessons.filter((l) => !(l.status === 'booked' && new Date(l.startsAt).getTime() > now)).reverse());
</script>

<svelte:head><title>{i18n.pick('حصصي | نور', 'My classes | Noor')}</title></svelte:head>
<div class="flex flex-wrap items-end justify-between gap-3">
	<h1 class="font-display text-[clamp(1.5rem,5.5vw,2.2rem)] font-black">{i18n.pick('حصصي', 'My classes')}</h1>
	<Button href="/book" variant="gold" class="w-full min-[480px]:w-auto"><CalendarPlus class="h-4 w-4" />{i18n.pick('احجز حصة جديدة', 'Book a new class')}</Button>
</div>

<section class="mt-6">
	<h2 class="font-display text-lg font-bold">{i18n.pick('القادمة', 'Upcoming')} ({upcoming.length})</h2>
	{#if upcoming.length}
		<div class="mt-3 grid gap-3">{#each upcoming as lesson}<LessonCard {lesson} />{/each}</div>
	{:else}
		<p class="mt-3 rounded-3xl border bg-card px-5 py-8 text-center text-muted-foreground shadow-soft">{i18n.pick('لا توجد حصص قادمة.', 'No upcoming classes.')}</p>
	{/if}
</section>

<section class="mt-8">
	<h2 class="font-display text-lg font-bold">{i18n.pick('السابقة', 'Past')} ({past.length})</h2>
	{#if past.length}
		<div class="mt-3 grid gap-3">{#each past as lesson}<LessonCard {lesson} />{/each}</div>
	{:else}
		<p class="mt-3 rounded-3xl border bg-card px-5 py-8 text-center text-muted-foreground shadow-soft">{i18n.pick('لا توجد حصص سابقة بعد.', 'No past classes yet.')}</p>
	{/if}
</section>
