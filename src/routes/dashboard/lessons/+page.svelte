<script lang="ts">
	import CalendarPlus from '@lucide/svelte/icons/calendar-plus';
	import LessonCard from '#lib/features/lessons/LessonCard.svelte';
	import { i18n } from '#lib/i18n.svelte.ts';
	import type { PageData } from './$types';
	let { data }: { data: PageData } = $props();
	const now = Date.now();
	const upcoming = $derived(data.lessons.filter((l) => l.status === 'booked' && new Date(l.startsAt).getTime() > now));
	const past = $derived(data.lessons.filter((l) => !(l.status === 'booked' && new Date(l.startsAt).getTime() > now)).reverse());
</script>

<svelte:head><title>{i18n.pick('حصصي | نور', 'My classes | Noor')}</title></svelte:head>
<div class="panel-deep relative overflow-hidden rounded-[2rem] border border-gold/25 px-5 py-6 shadow-lift sm:px-7">
	<div class="pattern-star pointer-events-none absolute inset-0" aria-hidden="true"></div>
	<div class="relative flex flex-wrap items-end justify-between gap-4">
		<div class="min-w-0">
			<p class="font-ayah text-lg leading-8 text-gold/90"><bdi dir="rtl">﴿وَرَتِّلِ الْقُرْآنَ تَرْتِيلًا﴾</bdi></p>
			<h1 class="font-display text-[clamp(1.5rem,5.5vw,2.2rem)] font-black">{i18n.pick('حصصي', 'My classes')}</h1>
			<p class="mt-1 text-sm text-white/75">{upcoming.length} {i18n.pick('حصة قادمة', 'upcoming')} · {past.length} {i18n.pick('سابقة', 'past')}</p>
		</div>
		<a href="/book" class="gold-cta inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl px-6 font-display text-base font-black transition hover:brightness-105 min-[480px]:w-auto"><CalendarPlus class="h-5 w-5" />{i18n.pick('احجز حصة جديدة', 'Book a new class')}</a>
	</div>
</div>

<section class="mt-6">
	<h2 class="flex items-center gap-3 font-display text-lg font-black">{i18n.pick('القادمة', 'Upcoming')} <span class="rounded-full bg-gold/20 px-2.5 py-0.5 text-sm text-amber-800 dark:text-gold">{upcoming.length}</span><span class="ornament-line min-w-6 flex-1" aria-hidden="true"></span></h2>
	{#if upcoming.length}
		<div class="mt-3 grid gap-3">{#each upcoming as lesson (lesson.id)}<LessonCard {lesson} />{/each}</div>
	{:else}
		<p class="arch-card pattern-star-light mt-3 border border-dashed border-gold/40 bg-card px-5 pb-6 pt-6 text-center text-muted-foreground shadow-soft">{i18n.pick('لا توجد حصص قادمة.', 'No upcoming classes.')}</p>
	{/if}
</section>

<section class="mt-8">
	<h2 class="flex items-center gap-3 font-display text-lg font-black">{i18n.pick('السابقة', 'Past')} <span class="rounded-full bg-secondary px-2.5 py-0.5 text-sm text-muted-foreground">{past.length}</span><span class="ornament-line min-w-6 flex-1" aria-hidden="true"></span></h2>
	{#if past.length}
		<div class="mt-3 grid gap-3">{#each past as lesson (lesson.id)}<LessonCard {lesson} />{/each}</div>
	{:else}
		<p class="arch-card pattern-star-light mt-3 border border-dashed border-gold/40 bg-card px-5 pb-6 pt-6 text-center text-muted-foreground shadow-soft">{i18n.pick('لا توجد حصص سابقة بعد.', 'No past classes yet.')}</p>
	{/if}
</section>
