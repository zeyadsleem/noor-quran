<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { toast } from 'svelte-sonner';
	import BookOpen from '@lucide/svelte/icons/book-open';
	import Check from '@lucide/svelte/icons/check';
	import Minus from '@lucide/svelte/icons/minus';
	import Plus from '@lucide/svelte/icons/plus';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import { Label } from '#lib/components/ui/label/index.ts';
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import { progressPercent } from '#lib/shared/booking.ts';
	import { i18n } from '#lib/i18n.svelte.ts';
	import type { PageData } from './$types';
	let { data }: { data: PageData } = $props();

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
			const res = await fetch('/api/me/progress', {
				method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload)
			});
			if (!res.ok) { toast.error(i18n.pick('تعذّر حفظ التقدم', 'Could not save progress')); return; }
			toast.success(i18n.pick('تم تحديث تقدمك، بارك الله فيك', 'Progress updated'));
			await invalidateAll();
		} finally { busy = false; }
	}
</script>

<svelte:head><title>{i18n.pick('تقدمي | نور', 'My progress | Noor')}</title></svelte:head>
<h1 class="font-display text-[clamp(1.5rem,5.5vw,2.2rem)] font-black">{i18n.pick('تقدمي في الحفظ', 'My memorization progress')}</h1>
<p class="mt-1 text-muted-foreground">
	{totalAyahs} {i18n.pick('آية محفوظة', 'ayahs memorized')} · {memorized} {i18n.pick('سور مكتملة', 'surahs completed')}
</p>

<div class="mt-6 grid gap-3 sm:grid-cols-2">
	{#each data.progress as p}
		<article class="rounded-3xl border bg-card p-5 shadow-soft">
			<div class="flex items-start justify-between gap-2">
				<div>
					<h2 class="font-display font-bold">{i18n.pick('سورة', 'Surah')} {i18n.ar ? p.surahAr : p.surahEn}</h2>
					<p class="text-sm text-muted-foreground">{p.ayahsDone}/{p.ayahsTotal} {i18n.pick('آية', 'ayahs')}</p>
				</div>
				<Badge variant={p.status === 'memorized' ? 'success' : p.status === 'revising' ? 'gold' : 'secondary'}>{statusLabel(p.status)}</Badge>
			</div>
			<div class="mt-3 h-2.5 overflow-hidden rounded-full bg-secondary" role="progressbar" aria-valuenow={progressPercent(p.ayahsDone, p.ayahsTotal)} aria-valuemin="0" aria-valuemax="100">
				<div class="h-full rounded-full bg-primary" style="width:{progressPercent(p.ayahsDone, p.ayahsTotal)}%"></div>
			</div>
			<div class="mt-4 flex flex-wrap gap-2">
				<Button variant="outline" size="sm" disabled={busy || p.ayahsDone <= 0}
					onclick={() => save({ surahNumber: p.surahNumber, surahAr: p.surahAr, surahEn: p.surahEn, ayahsTotal: p.ayahsTotal, ayahsDone: p.ayahsDone - 1, status: p.status })}>
					<Minus class="h-4 w-4" />{i18n.pick('آية', 'ayah')}
				</Button>
				<Button variant="outline" size="sm" disabled={busy || p.ayahsDone >= p.ayahsTotal}
					onclick={() => save({ surahNumber: p.surahNumber, surahAr: p.surahAr, surahEn: p.surahEn, ayahsTotal: p.ayahsTotal, ayahsDone: p.ayahsDone + 1, status: p.ayahsDone + 1 >= p.ayahsTotal ? 'memorized' : p.status })}>
					<Plus class="h-4 w-4" />{i18n.pick('أتممت آية', 'Done an ayah')}
				</Button>
				{#if p.status !== 'memorized'}
					<Button size="sm" disabled={busy}
						onclick={() => save({ surahNumber: p.surahNumber, surahAr: p.surahAr, surahEn: p.surahEn, ayahsTotal: p.ayahsTotal, ayahsDone: p.ayahsTotal, status: 'memorized' })}>
						<Check class="h-4 w-4" />{i18n.pick('أتممت السورة', 'Surah complete')}
					</Button>
				{/if}
			</div>
		</article>
	{/each}
</div>

<section class="mt-8 rounded-3xl border bg-card p-5 shadow-soft sm:p-6">
	<h2 class="flex items-center gap-2 font-display text-lg font-bold"><BookOpen class="h-5 w-5 text-primary" />{i18n.pick('أضف أو حدّث سورة', 'Add or update a surah')}</h2>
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
			<Input id="done" type="number" min="0" max={chosen.ayahs} bind:value={ayahsDone} />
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
			<Button type="submit" disabled={busy} class="w-full">{i18n.t('save')}</Button>
		</div>
	</form>
</section>
