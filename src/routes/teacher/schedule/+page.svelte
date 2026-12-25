<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { untrack } from 'svelte';
	import Clock from '@lucide/svelte/icons/clock';
	import { i18n } from '#lib/i18n.svelte.ts';
	import type { PageData } from './$types';
	let { data }: { data: PageData } = $props();
	import { invalidateAll } from '$app/navigation';
	import { rpc, rpcErrorCode } from '#lib/rpc/client.ts';

	const DAYS = [
		{ ar: 'الأحد', en: 'Sunday' }, { ar: 'الاثنين', en: 'Monday' }, { ar: 'الثلاثاء', en: 'Tuesday' },
		{ ar: 'الأربعاء', en: 'Wednesday' }, { ar: 'الخميس', en: 'Thursday' }, { ar: 'الجمعة', en: 'Friday' },
		{ ar: 'السبت', en: 'Saturday' }
	];
	const daysFrom = (availability: typeof data.availability) =>
		Array.from({ length: 7 }, (_, d) => {
			const row = availability.find((a) => a.dayOfWeek === d);
			return { dayOfWeek: d, startHour: (row?.startMin ?? 540) / 60, endHour: (row?.endMin ?? 1260) / 60, isOpen: row?.isOpen ?? d !== 5 };
		});
	let days = $state(daysFrom(data.availability));
	// CAS: version this tab read; a stale save gets 409, not a silent wipe.
	let expectedVersion = $state(untrack(() => data.myTeacher?.availabilityVersion ?? 0));
	let loadedVersion = $state(untrack(() => data.myTeacher?.availabilityVersion ?? 0));
	$effect(() => {
		const fresh = data.myTeacher?.availabilityVersion ?? 0;
		if (fresh !== loadedVersion) {
			loadedVersion = fresh;
			expectedVersion = fresh;
			days = daysFrom(data.availability);
		}
	});
	let busy = $state(false);
	async function save() {
		busy = true;
		try {
			try {
				const saved = await rpc.admin.putAvailability({
					expectedVersion,
					days: days.map((d) => ({
						dayOfWeek: d.dayOfWeek,
						startMin: d.startHour * 60,
						endMin: d.endHour * 60,
						isOpen: d.isOpen
					}))
				});
				expectedVersion = saved.version;
				loadedVersion = saved.version;
			} catch (error) {
				toast.error(
					rpcErrorCode(error) === 'stale_version'
						? i18n.pick('تغيّرت المواعيد من مكان آخر، حدّثنا الصفحة لك', 'Schedule changed elsewhere; refreshed for you')
						: i18n.pick('تعذّر حفظ المواعيد', 'Could not save schedule')
				);
				await invalidateAll();
				return;
			}
			toast.success(i18n.pick('تم حفظ مواعيدك', 'Schedule saved'));
		} finally { busy = false; }
	}
</script>

<svelte:head><title>{i18n.pick('مواعيدي | نور', 'My schedule | Noor')}</title></svelte:head>
<div class="panel-deep relative overflow-hidden rounded-[2rem] border border-gold/25 px-5 py-6 shadow-lift sm:px-7">
	<div class="pattern-star pointer-events-none absolute inset-0" aria-hidden="true"></div>
	<div class="relative">
		<p class="font-ayah text-lg leading-8 text-gold/90"><bdi dir="rtl">﴿إِنَّ الصَّلَاةَ كَانَتْ عَلَى الْمُؤْمِنِينَ كِتَابًا مَّوْقُوتًا﴾</bdi></p>
		<h1 class="flex items-center gap-2 font-display text-[clamp(1.5rem,5.5vw,2.2rem)] font-black">
			<Clock class="h-7 w-7 shrink-0 text-gold" />{i18n.pick('مواعيد التوفر الأسبوعية', 'Weekly availability')}
		</h1>
		<p class="mt-1 text-sm text-white/75">
			{data.myTeacher ? (i18n.ar ? data.myTeacher.nameAr : data.myTeacher.nameEn) : ''} · {i18n.pick('الأوقات بتوقيت القاهرة، وتظهر للطالب بتوقيته المحلي.', 'Times in Cairo time; students see them in their own timezone.')}
		</p>
	</div>
</div>

<div class="mt-6 grid gap-3">
	{#each days as day, i}
		<div class="pattern-star-light flex flex-wrap items-center gap-3 rounded-[1.75rem] border border-gold/25 bg-card p-4 shadow-soft">
			<label class="flex min-h-11 min-w-32 cursor-pointer items-center gap-2.5 font-display font-bold">
				<input type="checkbox" bind:checked={days[i].isOpen} class="h-5 w-5 accent-amber-600" />
				{i18n.ar ? DAYS[i].ar : DAYS[i].en}
			</label>
			{#if day.isOpen}
				<div class="flex flex-wrap items-center gap-2">
					<select bind:value={days[i].startHour} aria-label="Start hour" class="min-h-11 rounded-xl border border-input bg-card px-2">
						{#each Array.from({ length: 17 }, (_, h) => h + 6) as h}<option value={h}>{h}:00</option>{/each}
					</select>
					<span class="text-muted-foreground">–</span>
					<select bind:value={days[i].endHour} aria-label="End hour" class="min-h-11 rounded-xl border border-input bg-card px-2">
						{#each Array.from({ length: 17 }, (_, h) => h + 7) as h}<option value={h}>{h}:00</option>{/each}
					</select>
				</div>
			{:else}
				<span class="text-sm text-muted-foreground">{i18n.pick('يوم راحة', 'Day off')}</span>
			{/if}
		</div>
	{/each}
</div>
<button type="button" disabled={busy} onclick={save} class="gold-cta mt-5 inline-flex min-h-[52px] w-full cursor-pointer items-center justify-center rounded-2xl px-7 font-display text-base font-black transition hover:brightness-105 disabled:opacity-50 min-[480px]:w-auto">{i18n.pick('حفظ المواعيد', 'Save schedule')}</button>
