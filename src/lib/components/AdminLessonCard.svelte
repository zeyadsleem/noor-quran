<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { toast } from 'svelte-sonner';
	import Check from '@lucide/svelte/icons/check';
	import Link from '@lucide/svelte/icons/link';
	import UserX from '@lucide/svelte/icons/user-x';
	import Video from '@lucide/svelte/icons/video';
	import LessonCard from './LessonCard.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import type { LessonDTO } from '#lib/types.ts';
	import { i18n } from '#lib/i18n.svelte.ts';

	let { lesson }: { lesson: LessonDTO } = $props();
	let meetingLink = $state(lesson.meetingLink);
	let busy = $state(false);

	async function patch(body: Record<string, unknown>, msg: string) {
		busy = true;
		try {
			const res = await fetch(`/api/admin/lessons/${lesson.id}`, {
				method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body)
			});
			if (!res.ok) { toast.error(i18n.pick('تعذّر التحديث', 'Update failed')); return; }
			toast.success(msg);
			await invalidateAll();
		} finally { busy = false; }
	}
</script>

<div class="grid gap-2">
	<LessonCard {lesson} showStudent admin />
	<div class="flex flex-col gap-2 rounded-3xl border bg-card p-3 shadow-soft min-[640px]:flex-row min-[640px]:items-center">
		<div class="flex min-w-0 flex-1 items-center gap-2">
			<Link class="h-4 w-4 shrink-0 text-primary" />
			<Input bind:value={meetingLink} dir="ltr" class="text-start" placeholder="https://meet.example.com/…" aria-label="Meeting link" />
		</div>
		<div class="flex flex-wrap gap-2">
			<Button variant="outline" size="sm" disabled={busy} onclick={() => patch({ meetingLink }, i18n.pick('تم حفظ رابط الحصة', 'Meeting link saved'))}>
				<Video class="h-4 w-4" />{i18n.pick('حفظ الرابط', 'Save link')}
			</Button>
			{#if lesson.status === 'booked'}
				<Button size="sm" disabled={busy} onclick={() => patch({ status: 'completed' }, i18n.pick('تم تسجيل الحصة كمكتملة', 'Marked completed'))}>
					<Check class="h-4 w-4" />{i18n.pick('مكتملة', 'Complete')}
				</Button>
				<Button variant="ghost" size="sm" disabled={busy} class="text-destructive" onclick={() => patch({ status: 'no_show' }, i18n.pick('تم تسجيل عدم الحضور', 'Marked no-show'))}>
					<UserX class="h-4 w-4" />{i18n.pick('لم يحضر', 'No-show')}
				</Button>
			{/if}
		</div>
	</div>
</div>
