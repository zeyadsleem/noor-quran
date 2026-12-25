<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { untrack } from 'svelte';
	import { toast } from 'svelte-sonner';
	import Check from '@lucide/svelte/icons/check';
	import Link from '@lucide/svelte/icons/link';
	import UserX from '@lucide/svelte/icons/user-x';
	import Video from '@lucide/svelte/icons/video';
	import LessonCard from '#lib/features/lessons/LessonCard.svelte';
	import { Input } from '#lib/ui/input/index.ts';
	import type { LessonDTO } from '#lib/types.ts';
	import { i18n } from '#lib/i18n.svelte.ts';
	import { rpc, rpcErrorCode } from '#lib/rpc/client.ts';

	let { lesson }: { lesson: LessonDTO } = $props();
	let meetingLink = $state(untrack(() => lesson.meetingLink));
	let busy = $state(false);
	// If this card is reused for another lesson (or the lesson changed
	// elsewhere), never keep typing into the previous lesson's link.
	let syncedFor = $state(untrack(() => `${lesson.id}:${lesson.version}`));
	$effect(() => {
		const key = `${lesson.id}:${lesson.version}`;
		if (key !== syncedFor) {
			syncedFor = key;
			meetingLink = lesson.meetingLink;
		}
	});

	async function patch(
		body: { status?: 'booked' | 'completed' | 'cancelled' | 'no_show'; meetingLink?: string },
		msg: string
	) {
		busy = true;
		try {
			await rpc.admin.updateLesson({ id: lesson.id, expectedVersion: lesson.version, ...body });
			toast.success(msg);
			await invalidateAll();
		} catch (error) {
			toast.error(
				rpcErrorCode(error) === 'stale_version'
					? i18n.pick('تغيّرت الحصة من مكان آخر، حدّثنا الصفحة لك', 'This class changed elsewhere; refreshed for you')
					: i18n.pick('تعذّر التحديث', 'Update failed')
			);
			await invalidateAll();
		} finally { busy = false; }
	}
</script>

<div class="grid gap-2">
	<LessonCard {lesson} showStudent admin />
	<div class="panel-deep relative overflow-hidden rounded-[1.75rem] border border-gold/25 p-3 shadow-soft">
		<div class="pattern-star pointer-events-none absolute inset-0" aria-hidden="true"></div>
		<div class="relative flex flex-col gap-2.5 min-[640px]:flex-row min-[640px]:items-center">
			<div class="flex min-w-0 flex-1 items-center gap-2">
				<Link class="h-4 w-4 shrink-0 text-gold" />
				<Input bind:value={meetingLink} dir="ltr" class="min-h-11 text-start" placeholder="https://meet.example.com/…" aria-label="Meeting link" />
			</div>
			<div class="flex flex-wrap gap-2">
				<button type="button" disabled={busy} onclick={() => patch({ meetingLink }, i18n.pick('تم حفظ رابط الحصة', 'Meeting link saved'))}
					class="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-white/30 px-4 text-sm font-bold text-white transition hover:border-gold/70 hover:text-gold disabled:opacity-50">
					<Video class="h-4 w-4" />{i18n.pick('حفظ الرابط', 'Save link')}
				</button>
				{#if lesson.status === 'booked'}
					<button type="button" disabled={busy} onclick={() => patch({ status: 'completed' }, i18n.pick('تم تسجيل الحصة كمكتملة', 'Marked completed'))}
						class="gold-cta inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl px-4 text-sm font-black transition hover:brightness-105 disabled:opacity-50">
						<Check class="h-4 w-4" />{i18n.pick('مكتملة', 'Complete')}
					</button>
					<button type="button" disabled={busy} onclick={() => patch({ status: 'no_show' }, i18n.pick('تم تسجيل عدم الحضور', 'Marked no-show'))}
						class="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl px-3 text-sm font-bold text-red-300 transition hover:bg-white/10 disabled:opacity-50">
						<UserX class="h-4 w-4" />{i18n.pick('لم يحضر', 'No-show')}
					</button>
				{/if}
			</div>
		</div>
	</div>
</div>
