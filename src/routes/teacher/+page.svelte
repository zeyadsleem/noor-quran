<script lang="ts">
	import CalendarCheck from '@lucide/svelte/icons/calendar-check';
	import Gift from '@lucide/svelte/icons/gift';
	import GraduationCap from '@lucide/svelte/icons/graduation-cap';
	import Users from '@lucide/svelte/icons/users';
	import Wallet from '@lucide/svelte/icons/wallet';
	import AdminLessonCard from '#lib/components/AdminLessonCard.svelte';
	import { localDateStr } from '#lib/shared/slots.ts';
	import { i18n } from '#lib/i18n.svelte.ts';
	import type { PageData } from './$types';
	let { data }: { data: PageData } = $props();
	const today = localDateStr(new Date(), 'Africa/Cairo');
	const todays = $derived(data.lessons.filter((l) => localDateStr(new Date(l.startsAt), 'Africa/Cairo') === today && l.status !== 'cancelled'));
	const upcoming = $derived(data.lessons.filter((l) => l.status === 'booked' && new Date(l.startsAt) > new Date()).slice(0, 5));
	const cards = $derived([
		{ icon: CalendarCheck, value: data.stats.upcoming, ar: 'حصص قادمة', en: 'Upcoming classes' },
		{ icon: Users, value: data.stats.students, ar: 'طالب', en: 'Students' },
		{ icon: GraduationCap, value: data.stats.teachers, ar: 'معلّم', en: 'Teachers' },
		{ icon: Gift, value: data.stats.trials, ar: 'حصص تجريبية', en: 'Trial classes' },
		{ icon: Wallet, value: data.stats.activeSubscriptions, ar: 'باقات نشطة', en: 'Active packages' }
	]);
</script>

<svelte:head><title>{i18n.pick('لوحة المعلّم | نور', 'Teacher panel | Noor')}</title></svelte:head>
<h1 class="font-display text-[clamp(1.5rem,5.5vw,2.2rem)] font-black">
	{i18n.pick('حصص اليوم', "Today's classes")}
</h1>
<p class="mt-1 text-muted-foreground">
	{data.myTeacher ? (i18n.ar ? data.myTeacher.nameAr : data.myTeacher.nameEn) : ''} · {i18n.pick('بتوقيت القاهرة', 'Cairo time')}
</p>

<div class="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
	{#each cards as c}
		{@const Icon = c.icon}
		<div class="rounded-3xl border bg-card p-4 shadow-soft">
			<Icon class="h-5 w-5 text-primary" />
			<p class="mt-2 font-display text-2xl font-black">{c.value}</p>
			<p class="text-[13px] text-muted-foreground">{i18n.ar ? c.ar : c.en}</p>
		</div>
	{/each}
</div>

<section class="mt-8">
	<h2 class="font-display text-lg font-bold">{i18n.pick('اليوم', 'Today')} ({todays.length})</h2>
	{#if todays.length}
		<div class="mt-3 grid gap-4">{#each todays as lesson}<AdminLessonCard {lesson} />{/each}</div>
	{:else}
		<p class="mt-3 rounded-3xl border bg-card px-5 py-8 text-center text-muted-foreground shadow-soft">{i18n.pick('لا توجد حصص اليوم.', 'No classes today.')}</p>
	{/if}
</section>

<section class="mt-8">
	<h2 class="font-display text-lg font-bold">{i18n.pick('أقرب الحصص القادمة', 'Next upcoming classes')}</h2>
	{#if upcoming.length}
		<div class="mt-3 grid gap-4">{#each upcoming as lesson}<AdminLessonCard {lesson} />{/each}</div>
	{:else}
		<p class="mt-3 rounded-3xl border bg-card px-5 py-8 text-center text-muted-foreground shadow-soft">{i18n.pick('لا توجد حصص قادمة.', 'No upcoming classes.')}</p>
	{/if}
</section>
