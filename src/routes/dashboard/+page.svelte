<script lang="ts">
	import CalendarCheck from '@lucide/svelte/icons/calendar-check';
	import CalendarPlus from '@lucide/svelte/icons/calendar-plus';
	import Wallet from '@lucide/svelte/icons/wallet';
	import BookOpen from '@lucide/svelte/icons/book-open';
	import Flame from '@lucide/svelte/icons/flame';
	import RotateCcw from '@lucide/svelte/icons/rotate-ccw';
	import Sunrise from '@lucide/svelte/icons/sunrise';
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
	const revising = $derived(data.progress.filter((p) => p.status === 'revising').length);
	const currentSurah = $derived(data.progress.find((p) => p.status === 'in_progress'));
</script>

<svelte:head><title>{i18n.pick('لوحتي | نور', 'My dashboard | Noor')}</title></svelte:head>
<div class="panel-deep relative overflow-hidden rounded-[2rem] border border-gold/25 px-5 py-6 shadow-lift sm:px-7">
	<div class="pattern-star pointer-events-none absolute inset-0" aria-hidden="true"></div>
	<div class="relative flex flex-wrap items-end justify-between gap-4">
		<div class="min-w-0">
			<p class="font-ayah text-lg leading-8 text-gold/90">﴿وَقُل رَّبِّ زِدْنِي عِلْمًا﴾</p>
			<h1 class="font-display text-[clamp(1.5rem,5.5vw,2.2rem)] font-black">
				{i18n.pick('أهلًا', 'Hello')}، {data.user?.name}
			</h1>
			<p class="mt-1 flex items-center gap-2 text-sm text-white/75"><Sunrise class="h-4 w-4 shrink-0 text-gold" />
				{#if currentSurah}{i18n.pick('ورد اليوم:', "Today's wird:")} {i18n.pick('سورة', 'Surah')} {i18n.ar ? currentSurah.surahAr : currentSurah.surahEn} · {currentSurah.ayahsDone}/{currentSurah.ayahsTotal} {i18n.pick('آية', 'ayahs')}{:else}{i18n.pick('حصصك القادمة ورصيد باقتك وتقدمك في مكان واحد.', 'Your upcoming classes, package balance and progress in one place.')}{/if}
			</p>
			<div class="mt-4 flex flex-wrap gap-2 text-[13px] font-bold">
				<span class="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-gold/40 bg-white/10 px-3 text-gold"><Flame class="h-4 w-4" />{completed.length} {i18n.pick('حصة مكتملة', 'classes done')}</span>
				<span class="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-3 text-white/85"><BookOpen class="h-4 w-4 text-gold" />{ayahs} {i18n.pick('آية محفوظة', 'ayahs memorized')}</span>
				<span class="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-3 text-white/85"><RotateCcw class="h-4 w-4 text-gold" />{revising} {i18n.pick('سورة في المراجعة', 'surahs in review')}</span>
			</div>
		</div>
		<a href="/book" class="gold-cta inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl px-6 font-display text-base font-black transition hover:brightness-105 min-[480px]:w-auto"><CalendarPlus class="h-5 w-5" />{i18n.pick('احجز حصة جديدة', 'Book a new class')}</a>
	</div>
</div>

<div class="mt-6 grid gap-3 min-[560px]:grid-cols-3">
	<div class="pattern-star-light rounded-[1.75rem] border border-gold/25 bg-card p-5 shadow-soft">
		<p class="flex items-center gap-2 text-sm font-semibold text-muted-foreground"><span class="flex h-9 w-8 items-center justify-center rounded-t-full rounded-b-lg bg-sand text-amber-800 dark:bg-gold/15 dark:text-gold"><Wallet class="h-4 w-4" /></span>{i18n.pick('رصيد الباقة', 'Package balance')}</p>
		{#if activeSub}
			<p class="mt-2 font-display text-3xl font-black">{activeSub.remaining} <span class="text-base font-bold text-muted-foreground">/ {activeSub.totalSessions} {i18n.pick('حصة متبقية', 'sessions left')}</span></p>
			<p class="text-sm text-muted-foreground">{i18n.ar ? activeSub.packageNameAr : activeSub.packageNameEn} · {activeSub.mode === 'group' ? i18n.t('group') : i18n.t('individual')}</p>
			<div class="mt-3 h-2.5 overflow-hidden rounded-full bg-secondary" role="progressbar" aria-valuenow={usagePercent(activeSub.totalSessions, activeSub.usedSessions)} aria-valuemin="0" aria-valuemax="100">
				<div class="gold-cta h-full rounded-full transition-all" style="width:{usagePercent(activeSub.totalSessions, activeSub.usedSessions)}%"></div>
			</div>
			<p class="mt-1.5 text-xs text-muted-foreground">{i18n.pick('استخدمت', 'Used')} {activeSub.usedSessions} {i18n.pick('من', 'of')} {activeSub.totalSessions}</p>
		{:else}
			<p class="mt-2 text-sm text-muted-foreground">{i18n.pick('لا توجد باقة نشطة بعد.', 'No active package yet.')}</p>
			<Button href="/pricing" variant="outline" size="sm" class="mt-3">{i18n.pick('اختر باقة', 'Choose a package')}</Button>
		{/if}
	</div>
	<div class="pattern-star-light rounded-[1.75rem] border border-gold/25 bg-card p-5 shadow-soft">
		<p class="flex items-center gap-2 text-sm font-semibold text-muted-foreground"><span class="flex h-9 w-8 items-center justify-center rounded-t-full rounded-b-lg bg-sand text-amber-800 dark:bg-gold/15 dark:text-gold"><CalendarCheck class="h-4 w-4" /></span>{i18n.pick('الحصص', 'Classes')}</p>
		<p class="mt-2 font-display text-3xl font-black">{upcoming.length} <span class="text-base font-bold text-muted-foreground">{i18n.pick('قادمة', 'upcoming')}</span></p>
		<p class="text-sm text-muted-foreground">{completed.length} {i18n.pick('حصة مكتملة', 'completed classes')}</p>
		<Button href="/dashboard/lessons" variant="outline" size="sm" class="mt-3">{i18n.pick('كل حصصي', 'All my classes')}</Button>
	</div>
	<div class="pattern-star-light rounded-[1.75rem] border border-gold/25 bg-card p-5 shadow-soft">
		<p class="flex items-center gap-2 text-sm font-semibold text-muted-foreground"><span class="flex h-9 w-8 items-center justify-center rounded-t-full rounded-b-lg bg-sand text-amber-800 dark:bg-gold/15 dark:text-gold"><BookOpen class="h-4 w-4" /></span>{i18n.pick('تقدم الحفظ', 'Memorization progress')}</p>
		<p class="mt-2 font-display text-3xl font-black">{ayahs} <span class="text-base font-bold text-muted-foreground">{i18n.pick('آية', 'ayahs')}</span></p>
		<p class="text-sm text-muted-foreground">{memorized} {i18n.pick('سور محفوظة', 'surahs memorized')}</p>
		<Button href="/dashboard/progress" variant="outline" size="sm" class="mt-3">{i18n.pick('متابعة التقدم', 'Track progress')}</Button>
	</div>
</div>

{#if data.subscriptions.length > 1}
	<section class="mt-8">
		<h2 class="flex items-center gap-3 font-display text-lg font-black">{i18n.pick('باقاتي', 'My packages')}<span class="ornament-line min-w-6 flex-1" aria-hidden="true"></span></h2>
		<div class="mt-3 grid gap-3 sm:grid-cols-2">
			{#each data.subscriptions as s}
				<div class="flex items-center justify-between gap-3 rounded-[1.75rem] border border-gold/25 bg-card p-4 shadow-soft">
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
	<h2 class="flex items-center gap-3 font-display text-lg font-black">{i18n.pick('حصصك القادمة', 'Upcoming classes')}<span class="ornament-line min-w-6 flex-1" aria-hidden="true"></span></h2>
	{#if upcoming.length}
		<div class="mt-3 grid gap-3">
			{#each upcoming.slice(0, 4) as lesson}<LessonCard {lesson} />{/each}
		</div>
	{:else}
		<div class="arch-card pattern-star-light mt-3 border border-dashed border-gold/40 bg-card px-5 pb-10 pt-14 text-center shadow-soft">
			<p class="font-display font-bold">{i18n.pick('لا توجد حصص قادمة', 'No upcoming classes')}</p>
			<p class="mt-1 text-sm text-muted-foreground">{i18n.pick('احجز حصتك التالية واستمر في رحلتك مع القرآن.', 'Book your next class and keep going.')}</p>
			<Button href="/book" class="mt-4">{i18n.pick('احجز الآن', 'Book now')}</Button>
		</div>
	{/if}
</section>

{#if data.progress.length}
	<section class="mt-8">
		<h2 class="flex items-center gap-3 font-display text-lg font-black">{i18n.pick('آخر تقدمك', 'Latest progress')}<span class="ornament-line min-w-6 flex-1" aria-hidden="true"></span></h2>
		<div class="mt-3 grid gap-3 sm:grid-cols-2">
			{#each data.progress.slice(0, 4) as p}
				<div class="pattern-star-light rounded-[1.75rem] border border-gold/25 bg-card p-4 shadow-soft">
					<div class="flex items-center justify-between gap-2">
						<p class="font-display font-bold">{i18n.pick('سورة', 'Surah')} {i18n.ar ? p.surahAr : p.surahEn}</p>
						<span class="text-sm font-black text-amber-700 dark:text-gold">{progressPercent(p.ayahsDone, p.ayahsTotal)}%</span>
					</div>
					<div class="mt-2 h-2 overflow-hidden rounded-full bg-secondary">
						<div class="gold-cta h-full rounded-full" style="width:{progressPercent(p.ayahsDone, p.ayahsTotal)}%"></div>
					</div>
					<p class="mt-1.5 text-xs text-muted-foreground">{p.ayahsDone}/{p.ayahsTotal} {i18n.pick('آية', 'ayahs')}</p>
				</div>
			{/each}
		</div>
	</section>
{/if}
