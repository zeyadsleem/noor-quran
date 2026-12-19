<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { toast } from 'svelte-sonner';
	import CalendarClock from '@lucide/svelte/icons/calendar-clock';
	import Video from '@lucide/svelte/icons/video';
	import X from '@lucide/svelte/icons/x';
	import StatusBadge from './StatusBadge.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import { trackLabel } from '#lib/config.ts';
	import { fmtDate, fmtTime } from '#lib/shared/format.ts';
	import { addDays, localDateStr } from '#lib/shared/slots.ts';
	import type { LessonDTO } from '#lib/types.ts';
	import { i18n } from '#lib/i18n.svelte.ts';

	let { lesson, showStudent = false, admin = false }: { lesson: LessonDTO; showStudent?: boolean; admin?: boolean } = $props();
	const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Cairo';
	const upcoming = $derived(lesson.status === 'booked' && new Date(lesson.startsAt) > new Date());
	let rescheduling = $state(false);
	let newDate = $state(addDays(localDateStr(new Date(), 'Africa/Cairo'), 1));
	let newHour = $state(17);
	let busy = $state(false);

	async function act(url: string, method: string, body?: unknown, okMsg?: string) {
		busy = true;
		try {
			const res = await fetch(url, {
				method, headers: { 'content-type': 'application/json' },
				body: body ? JSON.stringify(body) : undefined
			});
			const json = (await res.json().catch(() => ({}))) as { error?: string };
			if (!res.ok) {
				toast.error(json.error === 'slot_taken'
					? i18n.pick('هذا الموعد محجوز، اختر وقتًا آخر', 'That time is taken, pick another')
					: i18n.pick('تعذّر تنفيذ الطلب', 'Request failed'));
				return false;
			}
			toast.success(okMsg ?? i18n.pick('تم بنجاح', 'Done'));
			await invalidateAll();
			return true;
		} finally { busy = false; }
	}
</script>

<article class="rounded-3xl border bg-card p-4 shadow-soft sm:p-5">
	<div class="flex flex-wrap items-start justify-between gap-2">
		<div class="min-w-0">
			<p class="flex flex-wrap items-center gap-2 font-display font-bold">
				{trackLabel(lesson.track, i18n.locale)}
				{#if lesson.isTrial}<Badge variant="gold">{i18n.t('trial')}</Badge>{/if}
				<Badge variant="outline">{lesson.mode === 'group' ? i18n.t('group') : i18n.t('individual')}</Badge>
			</p>
			<p class="mt-0.5 text-sm text-muted-foreground">
				{showStudent ? lesson.studentName : (i18n.ar ? lesson.teacherNameAr : lesson.teacherNameEn)}
				· <span dir="ltr">{lesson.referenceCode}</span>
			</p>
		</div>
		<StatusBadge status={lesson.status} />
	</div>
	<p class="mt-3 flex items-center gap-2 text-sm font-semibold">
		<CalendarClock class="h-4 w-4 shrink-0 text-primary" />
		{fmtDate(lesson.startsAt, i18n.locale, tz)} · {fmtTime(lesson.startsAt, i18n.locale, tz)} – {fmtTime(lesson.endsAt, i18n.locale, tz)}
	</p>
	{#if upcoming || admin}
		<div class="mt-4 flex flex-wrap gap-2">
			{#if lesson.meetingLink}
				<Button href={lesson.meetingLink} target="_blank" rel="noreferrer" size="sm"><Video class="h-4 w-4" />{i18n.t('join')}</Button>
			{/if}
			{#if upcoming && !admin}
				<Button variant="outline" size="sm" disabled={busy} onclick={() => (rescheduling = !rescheduling)}>
					<CalendarClock class="h-4 w-4" />{i18n.pick('إعادة جدولة', 'Reschedule')}
				</Button>
				<Button variant="ghost" size="sm" disabled={busy} class="text-destructive"
					onclick={() => act(`/api/lessons/${lesson.id}/cancel`, 'PATCH', undefined, i18n.pick('تم إلغاء الحصة وعاد رصيدها لباقتك', 'Class cancelled; session returned to your package'))}>
					<X class="h-4 w-4" />{i18n.pick('إلغاء الحصة', 'Cancel class')}
				</Button>
			{/if}
		</div>
	{/if}
	{#if rescheduling && upcoming}
		<div class="mt-4 grid gap-2 rounded-2xl bg-secondary/60 p-3 min-[480px]:grid-cols-[1fr_auto_auto] min-[480px]:items-end">
			<label class="grid gap-1 text-sm font-semibold">
				{i18n.pick('اليوم الجديد', 'New day')}
				<input type="date" bind:value={newDate} min={localDateStr(new Date(), 'Africa/Cairo')}
					class="min-h-11 w-full rounded-xl border border-input bg-card px-3" />
			</label>
			<label class="grid gap-1 text-sm font-semibold">
				{i18n.pick('الساعة (القاهرة)', 'Hour (Cairo)')}
				<select bind:value={newHour} class="min-h-11 rounded-xl border border-input bg-card px-3">
					{#each Array.from({ length: 14 }, (_, i) => i + 8) as h}<option value={h}>{h}:00</option>{/each}
				</select>
			</label>
			<Button disabled={busy} onclick={async () => {
				if (await act(`/api/lessons/${lesson.id}/reschedule`, 'PATCH', { date: newDate, startMin: newHour * 60 }, i18n.pick('تمت إعادة الجدولة', 'Rescheduled'))) rescheduling = false;
			}}>{i18n.pick('تأكيد الموعد الجديد', 'Confirm new time')}</Button>
		</div>
	{/if}
</article>
