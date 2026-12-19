<script lang="ts">
	import Star from '@lucide/svelte/icons/star';
	import Languages from '@lucide/svelte/icons/languages';
	import Clock from '@lucide/svelte/icons/clock';
	import Users from '@lucide/svelte/icons/users';
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { trackLabel } from '#lib/config.ts';
	import { LANG_LABEL, type TeacherDTO } from '#lib/types.ts';
	import { initials } from '#lib/utils.ts';
	import { i18n } from '#lib/i18n.svelte.ts';
	let { teacher }: { teacher: TeacherDTO } = $props();
	const name = $derived(i18n.ar ? teacher.nameAr : teacher.nameEn);
</script>

<article class="flex h-full flex-col rounded-3xl border bg-card p-5 shadow-soft transition hover:shadow-lift">
	<div class="flex items-start gap-3">
		<span class="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl font-display text-lg font-bold text-white" style="background:{teacher.color}">{initials(name)}</span>
		<div class="min-w-0">
			<h3 class="font-display text-lg font-bold leading-6">{name}</h3>
			<p class="text-sm text-muted-foreground">{i18n.ar ? teacher.titleAr : teacher.titleEn}</p>
			<p class="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm">
				<span class="inline-flex items-center gap-1 font-bold text-amber-600 dark:text-amber-400">
					<Star class="h-4 w-4 fill-current" />{teacher.rating.toFixed(1)}
				</span>
				<span class="text-muted-foreground">({teacher.reviewsCount} {i18n.pick('تقييم تجريبي', 'demo reviews')})</span>
			</p>
		</div>
	</div>
	<p class="mt-3 flex-1 text-sm leading-7 text-muted-foreground">{i18n.ar ? teacher.bioAr : teacher.bioEn}</p>
	<div class="mt-3 flex flex-wrap gap-1.5">
		{#each teacher.tracks as tr}<Badge variant="secondary">{trackLabel(tr, i18n.locale)}</Badge>{/each}
	</div>
	<ul class="mt-4 grid gap-1.5 text-[13px] text-muted-foreground">
		<li class="flex items-center gap-2"><Languages class="h-4 w-4 shrink-0 text-primary" />{teacher.languages.map((l) => LANG_LABEL[l]?.[i18n.locale] ?? l).join(' · ')}</li>
		<li class="flex items-center gap-2"><Clock class="h-4 w-4 shrink-0 text-primary" />{i18n.ar ? teacher.availabilityAr : teacher.availabilityEn}</li>
		<li class="flex items-center gap-2"><Users class="h-4 w-4 shrink-0 text-primary" />{teacher.yearsExp} {i18n.pick('سنوات خبرة', 'years experience')} · {teacher.studentsCount}+ {i18n.pick('طالب', 'students')}</li>
	</ul>
	<Button href="/book?teacher={teacher.id}&track={teacher.tracks[0]}" class="mt-5 w-full">
		{i18n.pick('احجز مع', 'Book with')} {name}
	</Button>
</article>
