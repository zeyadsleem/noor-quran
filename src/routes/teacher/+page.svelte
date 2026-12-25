<script lang="ts">
	import CalendarCheck from '@lucide/svelte/icons/calendar-check';
	import Gift from '@lucide/svelte/icons/gift';
	import GraduationCap from '@lucide/svelte/icons/graduation-cap';
	import Users from '@lucide/svelte/icons/users';
	import Wallet from '@lucide/svelte/icons/wallet';
	import AdminLessonCard from '#lib/features/lessons/AdminLessonCard.svelte';
	import { localDateStr } from '#lib/domain/slots.ts';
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
<div class="panel-deep relative overflow-hidden rounded-[2rem] border border-gold/25 px-5 py-6 shadow-lift sm:px-7">
	<div class="pattern-star pointer-events-none absolute inset-0" aria-hidden="true"></div>
	<div class="relative">
		<p class="font-ayah text-lg leading-8 text-gold/90"><bdi dir="rtl">﴿خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ﴾</bdi></p>
		<h1 class="font-display text-[clamp(1.5rem,5.5vw,2.2rem)] font-black">
			{i18n.pick('حصص اليوم', "Today's classes")}
		</h1>
		<p class="mt-1 text-sm text-white/75">
			{data.myTeacher ? (i18n.ar ? data.myTeacher.nameAr : data.myTeacher.nameEn) : ''} · {i18n.pick('بتوقيت القاهرة', 'Cairo time')} · {todays.length} {i18n.pick('حصة اليوم', 'classes today')}
		</p>
	</div>
</div>

<div class="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
	{#each cards as c}
		{@const Icon = c.icon}
		<div class="pattern-star-light rounded-[1.75rem] border border-gold/25 bg-card p-4 shadow-soft">
			<span class="flex h-10 w-9 items-center justify-center rounded-t-full rounded-b-lg bg-sand text-amber-800 dark:bg-gold/15 dark:text-gold"><Icon class="h-5 w-5" /></span>
			<p class="mt-2 font-display text-2xl font-black">{c.value}</p>
			<p class="text-[13px] text-muted-foreground">{i18n.ar ? c.ar : c.en}</p>
		</div>
	{/each}
</div>

<section class="mt-8">
	<h2 class="flex items-center gap-3 font-display text-lg font-black">{i18n.pick('اليوم', 'Today')} <span class="rounded-full bg-gold/20 px-2.5 py-0.5 text-sm text-amber-800 dark:text-gold">{todays.length}</span><span class="ornament-line min-w-6 flex-1" aria-hidden="true"></span></h2>
	{#if todays.length}
		<div class="mt-3 grid gap-4">{#each todays as lesson (lesson.id)}<AdminLessonCard {lesson} />{/each}</div>
	{:else}
		<p class="arch-card pattern-star-light mt-3 border border-dashed border-gold/40 bg-card px-5 pb-6 pt-6 text-center text-muted-foreground shadow-soft">{i18n.pick('لا توجد حصص اليوم.', 'No classes today.')}</p>
	{/if}
</section>

<section class="mt-8">
	<h2 class="flex items-center gap-3 font-display text-lg font-black">{i18n.pick('أقرب الحصص القادمة', 'Next upcoming classes')}<span class="ornament-line min-w-6 flex-1" aria-hidden="true"></span></h2>
	{#if upcoming.length}
		<div class="mt-3 grid gap-4">{#each upcoming as lesson (lesson.id)}<AdminLessonCard {lesson} />{/each}</div>
	{:else}
		<p class="arch-card pattern-star-light mt-3 border border-dashed border-gold/40 bg-card px-5 pb-6 pt-6 text-center text-muted-foreground shadow-soft">{i18n.pick('لا توجد حصص قادمة.', 'No upcoming classes.')}</p>
	{/if}
</section>
