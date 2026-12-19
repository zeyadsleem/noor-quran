<script lang="ts">
	import Star from '@lucide/svelte/icons/star';
	import Languages from '@lucide/svelte/icons/languages';
	import Clock from '@lucide/svelte/icons/clock';
	import Users from '@lucide/svelte/icons/users';
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import { trackLabel } from '#lib/config.ts';
	import { LANG_LABEL, type TeacherDTO } from '#lib/types.ts';
	import { initials } from '#lib/utils.ts';
	import { i18n } from '#lib/i18n.svelte.ts';
	let { teacher }: { teacher: TeacherDTO } = $props();
	const name = $derived(i18n.ar ? teacher.nameAr : teacher.nameEn);
</script>

<article
	class="arch-card relative flex h-full flex-col overflow-hidden border border-gold/30 bg-card px-5 pb-5 pt-6 shadow-soft transition duration-300 hover:-translate-y-0.5 hover:shadow-lift"
>
	<div class="pattern-star-light pointer-events-none absolute inset-x-0 top-0 h-28 opacity-80" aria-hidden="true"></div>
	<div class="relative text-center">
		<span
			class="arch-top font-display mx-auto flex h-20 w-16 items-center justify-center text-xl font-black text-white shadow-soft ring-2 ring-gold/60"
			style="background:{teacher.color}">{initials(name)}</span
		>
		<h3 class="font-display mt-4 text-xl font-black leading-7">{name}</h3>
		<p class="mt-0.5 text-sm text-muted-foreground">{i18n.ar ? teacher.titleAr : teacher.titleEn}</p>
		<p class="mt-2 flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-sm">
			<span class="inline-flex items-center gap-1 font-bold text-amber-700 dark:text-amber-400">
				<Star class="h-4 w-4 fill-current" />{teacher.rating.toFixed(1)}
			</span>
			<span class="text-muted-foreground"
				>({teacher.reviewsCount} {i18n.pick('تقييم تجريبي', 'demo reviews')})</span
			>
		</p>
		<div class="ornament-line mx-auto mt-4 w-24" aria-hidden="true"></div>
	</div>
	<p class="relative mt-4 flex-1 text-sm leading-7 text-muted-foreground">
		{i18n.ar ? teacher.bioAr : teacher.bioEn}
	</p>
	<div class="relative mt-3 flex flex-wrap gap-1.5">
		{#each teacher.tracks as tr}
			<Badge variant="gold" class="border border-gold/40">{trackLabel(tr, i18n.locale)}</Badge>
		{/each}
	</div>
	<ul class="relative mt-4 grid gap-1.5 text-[13px] text-muted-foreground">
		<li class="flex items-center gap-2">
			<Languages class="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" />
			{teacher.languages.map((l) => LANG_LABEL[l]?.[i18n.locale] ?? l).join(' · ')}
		</li>
		<li class="flex items-center gap-2">
			<Clock class="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" />
			{i18n.ar ? teacher.availabilityAr : teacher.availabilityEn}
		</li>
		<li class="flex items-center gap-2">
			<Users class="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" />
			{teacher.yearsExp}
			{i18n.pick('سنوات خبرة', 'years experience')} · {teacher.studentsCount}+
			{i18n.pick('طالب', 'students')}
		</li>
	</ul>
	<a
		href="/book?teacher={teacher.id}&track={teacher.tracks[0]}"
		class="gold-cta font-display relative mt-5 flex min-h-12 w-full items-center justify-center rounded-full px-5 text-center font-black transition hover:brightness-105 active:scale-[0.99]"
	>
		{i18n.pick('احجز مع', 'Book with')}
		{name}
	</a>
</article>
