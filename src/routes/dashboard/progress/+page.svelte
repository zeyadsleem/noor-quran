<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { toast } from 'svelte-sonner';
	import BookOpen from '@lucide/svelte/icons/book-open';
	import Check from '@lucide/svelte/icons/check';
	import Minus from '@lucide/svelte/icons/minus';
	import Plus from '@lucide/svelte/icons/plus';
	import BookOpenCheck from '@lucide/svelte/icons/book-open-check';
	import CalendarCheck from '@lucide/svelte/icons/calendar-check';
	import ChartColumn from '@lucide/svelte/icons/chart-column';
	import Flame from '@lucide/svelte/icons/flame';
	import MessageSquareQuote from '@lucide/svelte/icons/message-square-quote';
	import RotateCcw from '@lucide/svelte/icons/rotate-ccw';
	import Sunrise from '@lucide/svelte/icons/sunrise';
	import Target from '@lucide/svelte/icons/target';
	import { Button } from '#lib/ui/button/index.ts';
	import { Input } from '#lib/ui/input/index.ts';
	import { Label } from '#lib/ui/label/index.ts';
	import { Badge } from '#lib/ui/badge/index.ts';
	import { progressPercent } from '#lib/domain/booking.ts';
	import { i18n } from '#lib/i18n.svelte.ts';
	import type { PageData } from './$types';
	let { data }: { data: PageData } = $props();
	import { rpc, rpcErrorCode } from '#lib/rpc/client.ts';
	import { onMount, type Component } from 'svelte';

	const SURAHS = [
		{ n: 1, ar: 'الفاتحة', en: 'Al-Fatiha', ayahs: 7 }, { n: 36, ar: 'يس', en: 'Ya-Sin', ayahs: 83 },
		{ n: 55, ar: 'الرحمن', en: 'Ar-Rahman', ayahs: 78 }, { n: 56, ar: 'الواقعة', en: "Al-Waqi'ah", ayahs: 96 },
		{ n: 67, ar: 'الملك', en: 'Al-Mulk', ayahs: 30 }, { n: 78, ar: 'النبأ', en: 'An-Naba', ayahs: 40 },
		{ n: 93, ar: 'الضحى', en: 'Ad-Duhaa', ayahs: 11 }, { n: 94, ar: 'الشرح', en: 'Ash-Sharh', ayahs: 8 },
		{ n: 97, ar: 'القدر', en: 'Al-Qadr', ayahs: 5 }, { n: 105, ar: 'الفيل', en: 'Al-Fil', ayahs: 5 },
		{ n: 108, ar: 'الكوثر', en: 'Al-Kawthar', ayahs: 3 }, { n: 112, ar: 'الإخلاص', en: 'Al-Ikhlas', ayahs: 4 },
		{ n: 113, ar: 'الفلق', en: 'Al-Falaq', ayahs: 5 }, { n: 114, ar: 'الناس', en: 'An-Nas', ayahs: 6 }
	];
	let surahNumber = $state(67);
	let ayahsDone = $state(0);
	let status = $state<'in_progress' | 'memorized' | 'revising'>('in_progress');
	let busy = $state(false);
	const chosen = $derived(SURAHS.find((s) => s.n === surahNumber) ?? SURAHS[0]);
	const totalAyahs = $derived(data.progress.reduce((sum, p) => sum + p.ayahsDone, 0));
	const memorized = $derived(data.progress.filter((p) => p.status === 'memorized').length);
	const statusLabel = (s: string) =>
		s === 'memorized' ? i18n.pick('محفوظة', 'Memorized') : s === 'revising' ? i18n.pick('مراجعة', 'Revising') : i18n.pick('قيد الحفظ', 'In progress');

	async function save(payload: { surahNumber: number; surahAr: string; surahEn: string; ayahsTotal: number; ayahsDone: number; status: string }) {
		busy = true;
		try {
			try {
				await rpc.upsertProgress({
					...payload,
					status: payload.status as 'in_progress' | 'memorized' | 'revising',
					// CAS: version this tab read (0 = surah not tracked yet).
					expectedVersion:
						data.progress.find((p) => p.surahNumber === payload.surahNumber)?.version ?? 0
				});
			} catch (error) {
				toast.error(
					rpcErrorCode(error) === 'stale_version'
						? i18n.pick('تحدّث تقدمك من مكان آخر، حدّثنا الصفحة لك', 'Progress changed elsewhere; refreshed for you')
						: i18n.pick('تعذّر حفظ التقدم', 'Could not save progress')
				);
				await invalidateAll();
				return;
			}
			toast.success(i18n.pick('تم تحديث تقدمك، بارك الله فيك', 'Progress updated'));
			await invalidateAll();
		} finally { busy = false; }
	}

	/* ---- Curriculum layer derived from existing progress + lessons data ---- */
	const revising = $derived(data.progress.filter((p) => p.status === 'revising'));
	const inProgress = $derived(data.progress.filter((p) => p.status === 'in_progress'));
	const currentSurah = $derived(inProgress[0]);
	const reviewSurah = $derived(revising[0] ?? data.progress.find((p) => p.status === 'memorized'));
	const nextLesson = $derived(
		data.lessons.filter((l) => l.status === 'booked' && new Date(l.startsAt) > new Date())
			.sort((a, b) => a.startsAt.localeCompare(b.startsAt))[0]
	);
	const teacherName = $derived(
		nextLesson ? (i18n.ar ? nextLesson.teacherNameAr : nextLesson.teacherNameEn)
		: data.lessons[0] ? (i18n.ar ? data.lessons[0].teacherNameAr : data.lessons[0].teacherNameEn)
		: i18n.pick('معلّمك', 'Your teacher')
	);
	const dayKey = (d: Date) => d.toISOString().slice(0, 10);
	const activityDays = $derived(new Set([
		...data.lessons.filter((l) => l.status === 'completed').map((l) => dayKey(new Date(l.startsAt))),
		...data.progress.map((p) => dayKey(new Date(p.updatedAt)))
	]));
	const streak = $derived.by(() => {
		let count = 0;
		const cursor = new Date();
		if (!activityDays.has(dayKey(cursor))) cursor.setDate(cursor.getDate() - 1);
		while (activityDays.has(dayKey(cursor))) { count++; cursor.setDate(cursor.getDate() - 1); }
		return count;
	});
	const week = $derived(Array.from({ length: 7 }, (_, i) => {
		const d = new Date(); d.setDate(d.getDate() - (6 - i));
		return {
			label: new Intl.DateTimeFormat(i18n.ar ? 'ar-EG' : 'en-GB', { weekday: 'narrow' }).format(d),
			classes: data.lessons.filter((l) => l.status === 'completed' && dayKey(new Date(l.startsAt)) === dayKey(d)).length,
			active: activityDays.has(dayKey(d)), today: i === 6
		};
	}));
	const weekMax = $derived(Math.max(1, ...week.map((d) => d.classes)));

	// LayerChart loads lazily after mount (below-the-fold chart); the sr-only
	// data list below keeps the numbers available before/without it.
	let WeeklyReportChart = $state<Component<{ week: typeof week; weekMax: number }> | null>(null);
	onMount(async () => {
		WeeklyReportChart = (await import('#lib/features/lessons/WeeklyReportChart.svelte')).default;
	});

	/* Surah -> juz it starts in (juz start surahs; ayah-1 starts marked). */
	const JUZ_STARTS = [1,2,2,3,4,4,5,6,7,8,9,11,12,15,17,18,21,23,25,27,29,33,36,39,41,46,51,58,67,78];
	const JUZ_AT_SURAH_START = new Set([1,14,15,17,18,26,28,29,30]);
	const surahJuz = (n: number) => {
		let juz = 1;
		JUZ_STARTS.forEach((start, i) => { if (start < n || (start === n && JUZ_AT_SURAH_START.has(i + 1))) juz = i + 1; });
		return juz;
	};
	type JuzState = 'memorized' | 'review' | 'upcoming';
	const juzMap = $derived(Array.from({ length: 30 }, (_, i): { juz: number; state: JuzState; next: boolean } => {
		const inJuz = data.progress.filter((p) => surahJuz(p.surahNumber) === i + 1);
		const state: JuzState = inJuz.some((p) => p.status !== 'memorized') ? 'review'
			: inJuz.length ? 'memorized' : 'upcoming';
		return { juz: i + 1, state, next: false };
	}).map((j, i, all) => ({ ...j, next: j.state === 'upcoming' && all.slice(0, i).every((x) => x.state !== 'upcoming') })));
	const juzCounts = $derived({
		memorized: juzMap.filter((j) => j.state === 'memorized').length,
		review: juzMap.filter((j) => j.state === 'review').length,
		upcoming: juzMap.filter((j) => j.state === 'upcoming').length
	});

	/* ورد اليوم: today's tasks built from the current/review surahs + next class. */
	const wirdTasks = $derived([
		{
			icon: BookOpenCheck, kindAr: 'حفظ جديد', kindEn: 'New memorization',
			textAr: currentSurah ? `سورة ${currentSurah.surahAr}: الآيات ${currentSurah.ayahsDone + 1}–${Math.min(currentSurah.ayahsDone + 5, currentSurah.ayahsTotal)}` : 'اختر سورة وابدأ أول آياتها',
			textEn: currentSurah ? `Surah ${currentSurah.surahEn}: ayahs ${currentSurah.ayahsDone + 1}–${Math.min(currentSurah.ayahsDone + 5, currentSurah.ayahsTotal)}` : 'Pick a surah and start its first ayahs'
		},
		{
			icon: RotateCcw, kindAr: 'مراجعة', kindEn: 'Review',
			textAr: reviewSurah ? `مراجعة سورة ${reviewSurah.surahAr} كاملة غيبًا` : 'راجع آخر ما حفظته غيبًا',
			textEn: reviewSurah ? `Review Surah ${reviewSurah.surahEn} in full from memory` : 'Review your latest memorization from memory'
		},
		{
			icon: Sunrise, kindAr: 'ورد تلاوة', kindEn: 'Recitation wird',
			textAr: 'قراءة صفحتين من المصحف بتدبّر', textEn: 'Read two pages of the mushaf with reflection'
		},
		{
			icon: CalendarCheck, kindAr: 'تسميع', kindEn: 'Recite to teacher',
			textAr: nextLesson ? `حصتك القادمة مع ${teacherName}` : 'احجز حصة تسميع مع معلّمك',
			textEn: nextLesson ? `Your next class with ${teacherName}` : 'Book a recitation class with your teacher'
		}
	]);
	let wirdDone = $state<boolean[]>([false, false, false, false]);
	$effect(() => {
		try {
			// Prune stale wird keys so localStorage does not grow forever.
			const cutoff = dayKey(new Date(Date.now() - 7 * 86400_000));
			for (const key of Object.keys(localStorage))
				if (key.startsWith('noor-wird-') && key.slice(10) < cutoff)
					localStorage.removeItem(key);
			const saved = JSON.parse(localStorage.getItem(`noor-wird-${dayKey(new Date())}`) ?? 'null') as boolean[] | null;
			if (Array.isArray(saved) && saved.length === 4) wirdDone = saved;
		} catch { /* fresh wird */ }
	});
	function toggleWird(i: number) {
		wirdDone = wirdDone.map((v, j) => (j === i ? !v : v));
		try { localStorage.setItem(`noor-wird-${dayKey(new Date())}`, JSON.stringify(wirdDone)); } catch { /* ignore */ }
	}
	const wirdPercent = $derived(Math.round((wirdDone.filter(Boolean).length / wirdTasks.length) * 100));
</script>

<svelte:head><title>{i18n.pick('لوحة التقدم | نور', 'Progress board | Noor')}</title></svelte:head>

<!-- Deep hero: streak + headline stats -->
<div class="panel-deep relative overflow-hidden rounded-[2rem] border border-gold/25 px-5 py-6 shadow-lift sm:px-7">
	<div class="pattern-star pointer-events-none absolute inset-0" aria-hidden="true"></div>
	<div class="relative flex flex-wrap items-center justify-between gap-5">
		<div class="min-w-0">
			<p class="font-ayah text-lg leading-8 text-gold/90"><bdi dir="rtl">﴿وَقُل رَّبِّ زِدْنِي عِلْمًا﴾</bdi></p>
			<h1 class="font-display text-[clamp(1.6rem,5.5vw,2.3rem)] font-black">{i18n.pick('لوحة التقدم', 'Progress board')}</h1>
			<p class="mt-1 text-sm text-white/75">
				{totalAyahs} {i18n.pick('آية محفوظة', 'ayahs memorized')} · {memorized} {i18n.pick('سور مكتملة', 'surahs completed')} · {revising.length} {i18n.pick('في المراجعة', 'in review')}
			</p>
			<div class="mt-4 flex items-center gap-1.5" aria-label={i18n.pick('نشاط آخر ٧ أيام', 'Last 7 days activity')}>
				{#each week as d}
					<span class="flex flex-col items-center gap-1">
						<span class="flex h-8 w-8 items-center justify-center rounded-t-full rounded-b-lg border text-[11px] font-black {d.active ? 'gold-cta border-transparent' : 'border-white/20 bg-white/5 text-white/50'} {d.today ? 'ring-2 ring-gold/60' : ''}">{d.label}</span>
					</span>
				{/each}
			</div>
		</div>
		<div class="flex items-center gap-4 rounded-[1.75rem] border border-gold/35 bg-white/5 px-5 py-4">
			<Flame class="h-11 w-11 shrink-0 text-gold" />
			<div>
				<p class="font-display text-4xl font-black leading-none"><span class="text-gold-grad">{streak}</span></p>
				<p class="mt-1 text-[13px] font-bold text-white/75">{i18n.pick('سلسلة أيام متتالية', 'day streak')}</p>
			</div>
		</div>
	</div>
</div>

<div class="mt-5 grid gap-4 lg:grid-cols-5">
	<!-- ورد اليوم -->
	<section class="pattern-star-light rounded-[1.75rem] border border-gold/30 bg-card p-5 shadow-soft lg:col-span-3" aria-label={i18n.pick('ورد اليوم', "Today's wird")}>
		<div class="flex items-center justify-between gap-3">
			<h2 class="flex items-center gap-2.5 font-display text-lg font-black">
				<span class="panel-deep flex h-10 w-9 items-center justify-center rounded-t-full rounded-b-lg border border-gold/40 text-gold"><Sunrise class="h-5 w-5" /></span>
				{i18n.pick('ورد اليوم', "Today's wird")}
			</h2>
			<div class="relative h-[4.5rem] w-[4.5rem] shrink-0" role="progressbar" aria-valuenow={wirdPercent} aria-valuemin="0" aria-valuemax="100" aria-label={i18n.pick('نسبة إنجاز ورد اليوم', "Today's wird completion")}>
				<svg viewBox="0 0 84 84" class="h-full w-full -rotate-90">
					<circle cx="42" cy="42" r="34" fill="none" stroke-width="9" class="stroke-secondary" />
					<circle cx="42" cy="42" r="34" fill="none" stroke-width="9" stroke-linecap="round" class="stroke-gold transition-all duration-500" stroke-dasharray="213.6" stroke-dashoffset={213.6 - (213.6 * wirdPercent) / 100} />
				</svg>
				<span class="absolute inset-0 flex items-center justify-center font-display text-base font-black">{wirdPercent}%</span>
			</div>
		</div>
		<ul class="mt-3 grid gap-2">
			{#each wirdTasks as task, i}
				{@const Icon = task.icon}
				<li>
					<button type="button" onclick={() => toggleWird(i)} aria-pressed={wirdDone[i]}
						class="flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-2xl border p-3 text-start transition {wirdDone[i] ? 'border-gold/60 bg-sand/60 dark:bg-gold/10' : 'bg-card hover:border-gold/50'}">
						<span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-t-full rounded-b-xl border {wirdDone[i] ? 'gold-cta border-transparent' : 'border-gold/40 bg-sand/70 text-amber-800 dark:bg-gold/10 dark:text-gold'}">
							{#if wirdDone[i]}<Check class="h-5 w-5" />{:else}<Icon class="h-5 w-5" />{/if}
						</span>
						<span class="min-w-0">
							<span class="block text-[12px] font-black text-amber-700 dark:text-gold">{i18n.ar ? task.kindAr : task.kindEn}</span>
							<span class="block truncate font-display font-bold {wirdDone[i] ? 'text-muted-foreground line-through' : ''}">{i18n.ar ? task.textAr : task.textEn}</span>
						</span>
					</button>
				</li>
			{/each}
		</ul>
		{#if wirdPercent === 100}
			<p class="font-ayah mt-3 text-center text-lg text-amber-800 dark:text-gold"><bdi dir="rtl">﴿إِنَّ هَٰذَا الْقُرْآنَ يَهْدِي لِلَّتِي هِيَ أَقْوَمُ﴾</bdi></p>
		{/if}
	</section>

	<!-- Teacher note -->
	<section class="panel-deep relative overflow-hidden rounded-[1.75rem] border border-gold/30 p-5 shadow-lift lg:col-span-2" aria-label={i18n.pick('ملاحظة المعلّم', "Teacher's note")}>
		<div class="pattern-star pointer-events-none absolute inset-0" aria-hidden="true"></div>
		<div class="relative flex h-full flex-col">
			<h2 class="flex items-center gap-2.5 font-display text-lg font-black">
				<MessageSquareQuote class="h-5 w-5 text-gold" />{i18n.pick('ملاحظة المعلّم', "Teacher's note")}
			</h2>
			<blockquote class="mt-3 flex-1 leading-8 text-white/85">
				{#if currentSurah}
					{i18n.pick(`أحسنت في سورة ${currentSurah.surahAr}، واصل وردك اليومي بنفس الوتيرة${reviewSurah ? `، ولا تنسَ مراجعة سورة ${reviewSurah.surahAr} قبل حصتنا القادمة` : ''}. الثبات القليل خير من الكثير المنقطع.`,
					`Great work on Surah ${currentSurah.surahEn} — keep the same daily pace${reviewSurah ? `, and review Surah ${reviewSurah.surahEn} before our next class` : ''}. Small and steady beats a lot, then stopping.`)}
				{:else}
					{i18n.pick('ابدأ ورد اليوم، وسنبني خطتك خطوة بخطوة في الحصة القادمة بإذن الله.', "Start today's wird, and we will build your plan step by step in the next class.")}
				{/if}
			</blockquote>
			<div class="ornament-line my-4" aria-hidden="true"></div>
			<p class="font-display font-black text-gold">{teacherName}</p>
			{#if nextLesson}
				<p class="mt-0.5 text-[13px] text-white/65">{i18n.pick('الحصة القادمة:', 'Next class:')} {new Intl.DateTimeFormat(i18n.ar ? 'ar-EG' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }).format(new Date(nextLesson.startsAt))}</p>
			{/if}
		</div>
	</section>
</div>

<div class="mt-4 grid gap-4 lg:grid-cols-5">
	<!-- 30-juz map -->
	<section class="rounded-[1.75rem] border border-gold/30 bg-card p-5 shadow-soft lg:col-span-5" aria-label={i18n.pick('خريطة الأجزاء الثلاثين', '30-juz map')}>
		<div class="flex flex-wrap items-center justify-between gap-2">
			<h2 class="flex items-center gap-2.5 font-display text-lg font-black">
				<span class="panel-deep flex h-10 w-9 items-center justify-center rounded-t-full rounded-b-lg border border-gold/40 text-gold"><Target class="h-5 w-5" /></span>
				{i18n.pick('خريطة الأجزاء الثلاثين', 'The 30-juz map')}
			</h2>
			<ul class="flex flex-wrap gap-3 text-[12px] font-bold text-muted-foreground">
				<li class="flex items-center gap-1.5"><span class="h-3 w-3 rounded bg-emerald-700" aria-hidden="true"></span>{i18n.pick('محفوظ', 'Memorized')} ({juzCounts.memorized})</li>
				<li class="flex items-center gap-1.5"><span class="h-3 w-3 rounded bg-gold" aria-hidden="true"></span>{i18n.pick('مراجعة', 'Review')} ({juzCounts.review})</li>
				<li class="flex items-center gap-1.5"><span class="h-3 w-3 rounded border border-gold/50 bg-sand dark:bg-card" aria-hidden="true"></span>{i18n.pick('قادم', 'Upcoming')} ({juzCounts.upcoming})</li>
			</ul>
		</div>
		<div class="mt-4 grid grid-cols-5 gap-2 min-[560px]:grid-cols-6 xl:grid-cols-10">
			{#each juzMap as j}
				<div title="{i18n.pick('الجزء', 'Juz')} {j.juz} · {j.state === 'memorized' ? i18n.pick('محفوظ', 'Memorized') : j.state === 'review' ? i18n.pick('مراجعة', 'Review') : i18n.pick('قادم', 'Upcoming')}"
					class="flex aspect-[4/5] flex-col items-center justify-center gap-0.5 rounded-t-full rounded-b-xl border px-0.5 py-1.5 text-center {j.state === 'memorized' ? 'panel-deep border-gold/50' : j.state === 'review' ? 'gold-cta border-transparent' : j.next ? 'border-2 border-dashed border-gold bg-sand/60 dark:bg-gold/10' : 'border-gold/25 bg-sand/40 text-muted-foreground dark:bg-card'}">
					<span class="font-display text-base font-black leading-none {j.state === 'memorized' ? 'text-gold' : ''}">{j.juz}</span>
					<span class="text-[10px] font-bold leading-tight {j.state === 'memorized' ? 'text-white/75' : ''}">{j.state === 'memorized' ? i18n.pick('محفوظ', 'Done') : j.state === 'review' ? i18n.pick('مراجعة', 'Review') : j.next ? i18n.pick('التالي', 'Next') : i18n.pick('قادم', 'Soon')}</span>
				</div>
			{/each}
		</div>
	</section>
</div>


<!-- Weekly report chart (LayerChart) -->
<section
	class="mt-4 rounded-[1.75rem] border border-gold/30 bg-card p-5 shadow-soft"
	aria-label={i18n.pick('التقرير الأسبوعي', 'Weekly report')}
>
	<div class="flex flex-wrap items-center justify-between gap-2">
		<h2 class="flex items-center gap-2.5 font-display text-lg font-black">
			<span class="panel-deep flex h-10 w-9 items-center justify-center rounded-t-full rounded-b-lg border border-gold/40 text-gold"><ChartColumn class="h-5 w-5" /></span>
			{i18n.pick('التقرير الأسبوعي', 'Weekly report')}
		</h2>
		<p class="text-sm font-bold text-muted-foreground">
			{week.reduce((sum, d) => sum + d.classes, 0)}
			{i18n.pick('حصة مكتملة في آخر ٧ أيام', 'classes completed in the last 7 days')}
		</p>
	</div>
	<div
		class="mt-4 h-56 w-full"
		role="img"
		aria-label={i18n.pick('رسم بياني للحصص المكتملة كل يوم في آخر سبعة أيام', 'Bar chart of completed classes per day over the last seven days')}
	>
		{#if WeeklyReportChart}
			<WeeklyReportChart {week} {weekMax} />
		{/if}
	</div>
	<ul class="sr-only">
		{#each week as d}
			<li>{d.label}: {d.classes}</li>
		{/each}
	</ul>
</section>

<!-- Surah cards (existing tracking controls) -->
<h2 class="mt-8 flex items-center gap-3 font-display text-lg font-black">{i18n.pick('سُوَري', 'My surahs')}<span class="ornament-line min-w-6 flex-1" aria-hidden="true"></span></h2>
<div class="mt-3 grid gap-3 sm:grid-cols-2">
	{#each data.progress as p (p.surahNumber)}
		<article class="pattern-star-light relative overflow-hidden rounded-[1.75rem] border border-gold/25 bg-card p-5 shadow-soft">
			<span class="gold-cta absolute inset-y-0 start-0 w-1.5" aria-hidden="true"></span>
			<div class="flex items-start justify-between gap-2 ps-1">
				<div class="min-w-0">
					<h3 class="font-ayah text-2xl font-bold leading-9">{i18n.pick('سورة', 'Surah')} {i18n.ar ? p.surahAr : p.surahEn}</h3>
					<p class="text-sm text-muted-foreground">{p.ayahsDone}/{p.ayahsTotal} {i18n.pick('آية', 'ayahs')} · {i18n.pick('الجزء', 'Juz')} {surahJuz(p.surahNumber)} · {progressPercent(p.ayahsDone, p.ayahsTotal)}%</p>
				</div>
				<Badge variant={p.status === 'memorized' ? 'success' : p.status === 'revising' ? 'gold' : 'secondary'}>{statusLabel(p.status)}</Badge>
			</div>
			<div class="mt-3 h-2.5 overflow-hidden rounded-full bg-secondary ps-0" role="progressbar" aria-valuenow={progressPercent(p.ayahsDone, p.ayahsTotal)} aria-valuemin="0" aria-valuemax="100">
				<div class="gold-cta h-full rounded-full transition-all" style="width:{progressPercent(p.ayahsDone, p.ayahsTotal)}%"></div>
			</div>
			<div class="mt-4 flex flex-wrap gap-2 ps-1">
				<Button variant="outline" disabled={busy || p.ayahsDone <= 0}
					onclick={() => save({ surahNumber: p.surahNumber, surahAr: p.surahAr, surahEn: p.surahEn, ayahsTotal: p.ayahsTotal, ayahsDone: p.ayahsDone - 1, status: p.status })}>
					<Minus class="h-4 w-4" />{i18n.pick('آية', 'ayah')}
				</Button>
				<Button variant="outline" disabled={busy || p.ayahsDone >= p.ayahsTotal}
					onclick={() => save({ surahNumber: p.surahNumber, surahAr: p.surahAr, surahEn: p.surahEn, ayahsTotal: p.ayahsTotal, ayahsDone: p.ayahsDone + 1, status: p.ayahsDone + 1 >= p.ayahsTotal ? 'memorized' : p.status })}>
					<Plus class="h-4 w-4" />{i18n.pick('أتممت آية', 'Done an ayah')}
				</Button>
				{#if p.status !== 'memorized'}
					<button type="button" disabled={busy}
						class="gold-cta inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl px-4 text-sm font-black transition hover:brightness-105 disabled:opacity-50"
						onclick={() => save({ surahNumber: p.surahNumber, surahAr: p.surahAr, surahEn: p.surahEn, ayahsTotal: p.ayahsTotal, ayahsDone: p.ayahsTotal, status: 'memorized' })}>
						<Check class="h-4 w-4" />{i18n.pick('أتممت السورة', 'Surah complete')}
					</button>
				{/if}
			</div>
		</article>
	{/each}
</div>
{#if !data.progress.length}
	<p class="arch-card pattern-star-light mt-3 border border-dashed border-gold/40 bg-card px-5 pb-6 pt-6 text-center text-muted-foreground shadow-soft">{i18n.pick('لا توجد سور مسجلة بعد — أضف أول سورة من النموذج بالأسفل وابدأ وردك.', 'No surahs recorded yet — add your first below and start your wird.')}</p>
{/if}

<section class="pattern-star-light mt-8 rounded-[1.75rem] border border-gold/30 bg-card p-5 shadow-soft sm:p-6">
	<h2 class="flex items-center gap-2.5 font-display text-lg font-black"><span class="panel-deep flex h-10 w-9 items-center justify-center rounded-t-full rounded-b-lg border border-gold/40 text-gold"><BookOpen class="h-5 w-5" /></span>{i18n.pick('أضف أو حدّث سورة', 'Add or update a surah')}</h2>
	<form class="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4" onsubmit={(e) => {
		e.preventDefault();
		save({ surahNumber: chosen.n, surahAr: chosen.ar, surahEn: chosen.en, ayahsTotal: chosen.ayahs, ayahsDone: Math.min(ayahsDone, chosen.ayahs), status });
	}}>
		<div class="grid gap-1.5">
			<Label for="surah">{i18n.pick('السورة', 'Surah')}</Label>
			<select id="surah" bind:value={surahNumber} class="min-h-11 w-full rounded-xl border border-input bg-card px-3">
				{#each SURAHS as s}<option value={s.n}>{s.n}. {i18n.ar ? s.ar : s.en} ({s.ayahs})</option>{/each}
			</select>
		</div>
		<div class="grid gap-1.5">
			<Label for="done">{i18n.pick('آيات أتممتها', 'Ayahs done')} / {chosen.ayahs}</Label>
			<Input id="done" type="number" dir="ltr" inputmode="numeric" class="text-start" min="0" max={chosen.ayahs} bind:value={ayahsDone} />
		</div>
		<div class="grid gap-1.5">
			<Label for="pstatus">{i18n.pick('الحالة', 'Status')}</Label>
			<select id="pstatus" bind:value={status} class="min-h-11 w-full rounded-xl border border-input bg-card px-3">
				<option value="in_progress">{i18n.pick('قيد الحفظ', 'In progress')}</option>
				<option value="memorized">{i18n.pick('محفوظة', 'Memorized')}</option>
				<option value="revising">{i18n.pick('مراجعة', 'Revising')}</option>
			</select>
		</div>
		<div class="flex items-end">
			<button type="submit" disabled={busy} class="gold-cta inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-xl px-5 font-display font-black transition hover:brightness-105 disabled:opacity-50">{i18n.t('save')}</button>
		</div>
	</form>
</section>
