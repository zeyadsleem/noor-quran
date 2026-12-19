<script lang="ts">
	import CalendarCheck from '@lucide/svelte/icons/calendar-check';
	import CalendarPlus from '@lucide/svelte/icons/calendar-plus';
	import Wallet from '@lucide/svelte/icons/wallet';
	import BookOpen from '@lucide/svelte/icons/book-open';
	import LessonCard from '#lib/components/LessonCard.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import { usagePercent, progressPercent } from '#lib/shared/booking.ts';
	import { i18n } from '#lib/i18n.svelte.ts';
	import type { PageData } from './$types';
	let { data }: { data: PageData } = $props();
	const now = Date.now();
	const upcoming = $derived(data.lessons.filter((l) => l.status === 'booked' && new Date(l.startsAt).getTime() > now));
	const completed = $derived(data.lessons.filter((l) => l.status === 'completed'));
	const activeSub = $derived(data.subscriptions.find((s) => s.remaining > 0) ?? data.subscriptions[0]);
	const memorized = $derived(data.progress.filter((p) => p.status === 'memorized').length);
	const ayahs = $derived(data.progress.reduce((sum, p) => sum + p.ayahsDone, 0));
</script>

<svelte:head><title>{i18n.pick('لوحتي | نور', 'My dashboard | Noor')}</title></svelte:head>
<div class="flex flex-wrap items-end justify-between gap-3">
	<div class="min-w-0">
		<h1 class="font-display text-[clamp(1.5rem,5.5vw,2.2rem)] font-black">
			{i18n.pick('أهلًا', 'Hello')}، {data.user?.name}
		</h1>
		<p class="mt-1 text-muted-foreground">{i18n.pick('حصصك القادمة ورصيد باقتك وتقدمك في مكان واحد.', 'Your upcoming classes, package balance and progress in one place.')}</p>
	</div>
	<Button href="/book" variant="gold" class="w-full min-[480px]:w-auto"><CalendarPlus class="h-4 w-4" />{i18n.pick('احجز حصة جديدة', 'Book a new class')}</Button>
</div>

<div class="mt-6 grid gap-3 min-[560px]:grid-cols-3">
	<div class="rounded-3xl border bg-card p-5 shadow-soft">
		<p class="flex items-center gap-2 text-sm font-semibold text-muted-foreground"><Wallet class="h-4 w-4 text-primary" />{i18n.pick('رصيد الباقة', 'Package balance')}</p>
		{#if activeSub}
			<p class="mt-2 font-display text-3xl font-black">{activeSub.remaining} <span class="text-base font-bold text-muted-foreground">/ {activeSub.totalSessions} {i18n.pick('حصة متبقية', 'sessions left')}</span></p>
			<p class="text-sm text-muted-foreground">{i18n.ar ? activeSub.packageNameAr : activeSub.packageNameEn} · {activeSub.mode === 'group' ? i18n.t('group') : i18n.t('individual')}</p>
			<div class="mt-3 h-2.5 overflow-hidden rounded-full bg-secondary" role="progressbar" aria-valuenow={usagePercent(activeSub.totalSessions, activeSub.usedSessions)} aria-valuemin="0" aria-valuemax="100">
				<div class="h-full rounded-full bg-primary transition-all" style="width:{usagePercent(activeSub.totalSessions, activeSub.usedSessions)}%"></div>
			</div>
			<p class="mt-1.5 text-xs text-muted-foreground">{i18n.pick('استخدمت', 'Used')} {activeSub.usedSessions} {i18n.pick('من', 'of')} {activeSub.totalSessions}</p>
		{:else}
			<p class="mt-2 text-sm text-muted-foreground">{i18n.pick('لا توجد باقة نشطة بعد.', 'No active package yet.')}</p>
			<Button href="/pricing" variant="outline" size="sm" class="mt-3">{i18n.pick('اختر باقة', 'Choose a package')}</Button>
		{/if}
	</div>
	<div class="rounded-3xl border bg-card p-5 shadow-soft">
		<p class="flex items-center gap-2 text-sm font-semibold text-muted-foreground"><CalendarCheck class="h-4 w-4 text-primary" />{i18n.pick('الحصص', 'Classes')}</p>
		<p class="mt-2 font-display text-3xl font-black">{upcoming.length} <span class="text-base font-bold text-muted-foreground">{i18n.pick('قادمة', 'upcoming')}</span></p>
		<p class="text-sm text-muted-foreground">{completed.length} {i18n.pick('حصة مكتملة', 'completed classes')}</p>
		<Button href="/dashboard/lessons" variant="outline" size="sm" class="mt-3">{i18n.pick('كل حصصي', 'All my classes')}</Button>
	</div>
	<div class="rounded-3xl border bg-card p-5 shadow-soft">
		<p class="flex items-center gap-2 text-sm font-semibold text-muted-foreground"><BookOpen class="h-4 w-4 text-primary" />{i18n.pick('تقدم الحفظ', 'Memorization progress')}</p>
		<p class="mt-2 font-display text-3xl font-black">{ayahs} <span class="text-base font-bold text-muted-foreground">{i18n.pick('آية', 'ayahs')}</span></p>
		<p class="text-sm text-muted-foreground">{memorized} {i18n.pick('سور محفوظة', 'surahs memorized')}</p>
		<Button href="/dashboard/progress" variant="outline" size="sm" class="mt-3">{i18n.pick('متابعة التقدم', 'Track progress')}</Button>
	</div>
</div>

{#if data.subscriptions.length > 1}
	<section class="mt-8">
		<h2 class="font-display text-lg font-bold">{i18n.pick('باقاتي', 'My packages')}</h2>
		<div class="mt-3 grid gap-3 sm:grid-cols-2">
			{#each data.subscriptions as s}
				<div class="flex items-center justify-between gap-3 rounded-3xl border bg-card p-4 shadow-soft">
					<div class="min-w-0">
						<p class="truncate font-display font-bold">{i18n.ar ? s.packageNameAr : s.packageNameEn}</p>
						<p class="text-sm text-muted-foreground">{s.remaining}/{s.totalSessions} {i18n.pick('متبقية', 'left')}</p>
					</div>
					<Badge variant={s.remaining > 0 ? 'success' : 'outline'}>{s.remaining > 0 ? i18n.pick('نشطة', 'Active') : i18n.pick('منتهية', 'Exhausted')}</Badge>
				</div>
			{/each}
		</div>
	</section>
{/if}

<section class="mt-8">
	<h2 class="font-display text-lg font-bold">{i18n.pick('حصصك القادمة', 'Upcoming classes')}</h2>
	{#if upcoming.length}
		<div class="mt-3 grid gap-3">
			{#each upcoming.slice(0, 4) as lesson}<LessonCard {lesson} />{/each}
		</div>
	{:else}
		<div class="mt-3 rounded-3xl border bg-card px-5 py-10 text-center shadow-soft">
			<p class="font-display font-bold">{i18n.pick('لا توجد حصص قادمة', 'No upcoming classes')}</p>
			<p class="mt-1 text-sm text-muted-foreground">{i18n.pick('احجز حصتك التالية واستمر في رحلتك مع القرآن.', 'Book your next class and keep going.')}</p>
			<Button href="/book" class="mt-4">{i18n.pick('احجز الآن', 'Book now')}</Button>
		</div>
	{/if}
</section>

{#if data.progress.length}
	<section class="mt-8">
		<h2 class="font-display text-lg font-bold">{i18n.pick('آخر تقدمك', 'Latest progress')}</h2>
		<div class="mt-3 grid gap-3 sm:grid-cols-2">
			{#each data.progress.slice(0, 4) as p}
				<div class="rounded-3xl border bg-card p-4 shadow-soft">
					<div class="flex items-center justify-between gap-2">
						<p class="font-display font-bold">{i18n.pick('سورة', 'Surah')} {i18n.ar ? p.surahAr : p.surahEn}</p>
						<span class="text-sm font-bold text-primary">{progressPercent(p.ayahsDone, p.ayahsTotal)}%</span>
					</div>
					<div class="mt-2 h-2 overflow-hidden rounded-full bg-secondary">
						<div class="h-full rounded-full bg-gold" style="width:{progressPercent(p.ayahsDone, p.ayahsTotal)}%"></div>
					</div>
					<p class="mt-1.5 text-xs text-muted-foreground">{p.ayahsDone}/{p.ayahsTotal} {i18n.pick('آية', 'ayahs')}</p>
				</div>
			{/each}
		</div>
	</section>
{/if}
