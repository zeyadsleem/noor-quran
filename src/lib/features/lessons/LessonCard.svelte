<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { toast } from 'svelte-sonner';
	import CalendarClock from '@lucide/svelte/icons/calendar-clock';
	import Video from '@lucide/svelte/icons/video';
	import X from '@lucide/svelte/icons/x';
	import StatusBadge from '#lib/features/lessons/StatusBadge.svelte';
	import { Button } from '#lib/ui/button/index.ts';
	import { Badge } from '#lib/ui/badge/index.ts';
	import { trackLabel } from '#lib/domain/catalog.ts';
	import { fmtDate, fmtTime } from '#lib/domain/format.ts';
	import { addDays, localDateStr } from '#lib/domain/slots.ts';
	import type { LessonDTO } from '#lib/types.ts';
	import { initials } from '#lib/utils.ts';
	import { i18n } from '#lib/i18n.svelte.ts';
	import { rpc, rpcErrorCode } from '#lib/rpc/client.ts';

	let { lesson, showStudent = false, admin = false }: { lesson: LessonDTO; showStudent?: boolean; admin?: boolean } = $props();
	const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Cairo';
	const upcoming = $derived(lesson.status === 'booked' && new Date(lesson.startsAt) > new Date());
	let rescheduling = $state(false);
	let newDate = $state(addDays(localDateStr(new Date(), 'Africa/Cairo'), 1));
	let newHour = $state(17);
	let busy = $state(false);

	async function act(run: () => Promise<unknown>, okMsg?: string) {
		busy = true;
		try {
			await run();
			toast.success(okMsg ?? i18n.pick('تم بنجاح', 'Done'));
			await invalidateAll();
			return true;
		} catch (error) {
			const code = rpcErrorCode(error);
			toast.error(
				code === 'slot_taken'
					? i18n.pick('هذا الموعد محجوز، اختر وقتًا آخر', 'That time is taken, pick another')
					: code === 'stale_version'
						? i18n.pick('تغيّرت الحصة من مكان آخر، حدّثنا الصفحة لك', 'This class changed elsewhere; refreshed for you')
						: i18n.pick('تعذّر تنفيذ الطلب', 'Request failed')
			);
			if (code === 'stale_version') await invalidateAll();
			return false;
		} finally {
			busy = false;
		}
	}
</script>

<article class="relative overflow-hidden rounded-[1.75rem] border bg-card shadow-soft">
	<span class="gold-cta absolute inset-y-0 start-0 w-1.5" aria-hidden="true"></span>
	<div class="p-4 ps-5 sm:p-5 sm:ps-6">
		<div class="flex items-start gap-3">
			<div class="panel-deep relative hidden w-14 shrink-0 overflow-hidden rounded-t-full rounded-b-2xl px-1 pb-2 pt-3 text-center min-[420px]:block" aria-hidden="true">
				<div class="pattern-star pointer-events-none absolute inset-0"></div>
				<span class="relative block text-[11px] font-bold text-gold">{new Intl.DateTimeFormat(i18n.ar ? 'ar-EG' : 'en-GB', { weekday: 'short', timeZone: tz }).format(new Date(lesson.startsAt))}</span>
				<span class="relative block font-display text-xl font-black leading-6">{new Intl.DateTimeFormat(i18n.ar ? 'ar-EG' : 'en-GB', { day: 'numeric', timeZone: tz }).format(new Date(lesson.startsAt))}</span>
				<span class="relative block text-[11px] text-white/70">{new Intl.DateTimeFormat(i18n.ar ? 'ar-EG' : 'en-GB', { month: 'short', timeZone: tz }).format(new Date(lesson.startsAt))}</span>
			</div>
			<div class="min-w-0 flex-1">
				<div class="flex flex-wrap items-start justify-between gap-2">
					<p class="flex flex-wrap items-center gap-2 font-display font-bold">
						{trackLabel(lesson.track, i18n.locale)}
						{#if lesson.isTrial}<Badge variant="gold">{i18n.t('trial')}</Badge>{/if}
						<Badge variant="outline">{lesson.mode === 'group' ? i18n.t('group') : i18n.t('individual')}</Badge>
					</p>
					<StatusBadge status={lesson.status} />
				</div>
				<p class="mt-1.5 flex items-center gap-2 text-sm text-muted-foreground">
					{#if !showStudent}<span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white ring-2 ring-gold/40" style="background:{lesson.teacherColor}" aria-hidden="true">{initials(i18n.ar ? lesson.teacherNameAr : lesson.teacherNameEn)}</span>{/if}
					<span class="min-w-0 truncate">{showStudent ? lesson.studentName : (i18n.ar ? lesson.teacherNameAr : lesson.teacherNameEn)} · <span dir="ltr">{lesson.referenceCode}</span></span>
				</p>
				<p class="mt-2 flex items-center gap-2 text-sm font-semibold">
					<CalendarClock class="h-4 w-4 shrink-0 text-gold" />
					{fmtDate(lesson.startsAt, i18n.locale, tz)} · {fmtTime(lesson.startsAt, i18n.locale, tz)} – {fmtTime(lesson.endsAt, i18n.locale, tz)}
				</p>
			</div>
		</div>
		{#if upcoming || admin}
			<div class="mt-4 flex flex-wrap gap-2">
				{#if lesson.meetingLink}
					<a href={lesson.meetingLink} target="_blank" rel="noreferrer" class="gold-cta inline-flex min-h-11 items-center gap-2 rounded-xl px-5 text-sm font-black transition hover:brightness-105 active:scale-[0.98]"><Video class="h-4 w-4" />{i18n.t('join')}</a>
				{/if}
				{#if upcoming && !admin}
					<Button variant="outline" disabled={busy} onclick={() => (rescheduling = !rescheduling)}>
						<CalendarClock class="h-4 w-4" />{i18n.pick('إعادة جدولة', 'Reschedule')}
					</Button>
					<Button variant="ghost" disabled={busy} class="text-destructive"
						onclick={() => act(() => rpc.cancelLesson({ id: lesson.id, expectedVersion: lesson.version }), i18n.pick('تم إلغاء الحصة وعاد رصيدها لباقتك', 'Class cancelled; session returned to your package'))}>
						<X class="h-4 w-4" />{i18n.pick('إلغاء الحصة', 'Cancel class')}
					</Button>
				{/if}
			</div>
		{/if}
		{#if rescheduling && upcoming}
			<div class="pattern-star-light mt-4 grid gap-2 rounded-2xl border border-gold/30 bg-sand/50 p-3 min-[480px]:grid-cols-[1fr_auto_auto] min-[480px]:items-end dark:bg-card">
				<label class="grid gap-1 text-sm font-semibold">
					{i18n.pick('اليوم الجديد', 'New day')}
					<input type="date" dir="ltr" bind:value={newDate} min={localDateStr(new Date(), 'Africa/Cairo')}
						class="min-h-11 w-full rounded-xl border border-input bg-card px-3" />
				</label>
				<label class="grid gap-1 text-sm font-semibold">
					{i18n.pick('الساعة (القاهرة)', 'Hour (Cairo)')}
					<select bind:value={newHour} class="min-h-11 rounded-xl border border-input bg-card px-3">
						{#each Array.from({ length: 14 }, (_, i) => i + 8) as h}<option value={h}>{h}:00</option>{/each}
					</select>
				</label>
				<button type="button" disabled={busy} class="gold-cta inline-flex min-h-11 items-center justify-center rounded-xl px-5 text-sm font-black transition hover:brightness-105 disabled:opacity-50"
					onclick={async () => {
						if (await act(() => rpc.rescheduleLesson({ id: lesson.id, date: newDate, startMin: newHour * 60, expectedVersion: lesson.version }), i18n.pick('تمت إعادة الجدولة', 'Rescheduled'))) rescheduling = false;
					}}>{i18n.pick('تأكيد الموعد الجديد', 'Confirm new time')}</button>
			</div>
		{/if}
	</div>
</article>
