<script lang="ts">
	import {
		createTable, tableFeatures, columnFilteringFeature, globalFilteringFeature, rowSortingFeature,
		createFilteredRowModel, createSortedRowModel, filterFns, sortFns, type ColumnDef
	} from '@tanstack/svelte-table';
	import Mail from '@lucide/svelte/icons/mail';
	import Phone from '@lucide/svelte/icons/phone';
	import { initials } from '#lib/utils.ts';
	import { i18n } from '#lib/i18n.svelte.ts';
	import type { PageData } from './$types';
	let { data }: { data: PageData } = $props();
	type Student = (typeof data.students)[number];
	let search = $state('');
	const filtered = $derived(data.students.filter((s) =>
		!search || s.name.toLowerCase().includes(search.toLowerCase()) || s.email.toLowerCase().includes(search.toLowerCase())));
	const features = tableFeatures({
		columnFilteringFeature, globalFilteringFeature, rowSortingFeature,
		filteredRowModel: createFilteredRowModel(),
		sortedRowModel: createSortedRowModel(),
		filterFns, sortFns
	});
	const columns: ColumnDef<typeof features, Student>[] = [
		{ accessorKey: 'name', header: 'Student' },
		{ accessorKey: 'upcoming', header: 'Upcoming' },
		{ accessorKey: 'completed', header: 'Completed' }
	];
	const table = createTable({
		features, columns,
		get data() { return filtered; },
		initialState: { sorting: [{ id: 'upcoming', desc: true }] }
	});
</script>

<svelte:head><title>{i18n.pick('الطلاب | نور', 'Students | Noor')}</title></svelte:head>
<div class="panel-deep relative overflow-hidden rounded-[2rem] border border-gold/25 px-5 py-6 shadow-lift sm:px-7">
	<div class="pattern-star pointer-events-none absolute inset-0" aria-hidden="true"></div>
	<div class="relative">
		<p class="font-ayah text-lg leading-8 text-gold/90"><bdi dir="rtl">﴿وَقُل رَّبِّ زِدْنِي عِلْمًا﴾</bdi></p>
		<h1 class="font-display text-[clamp(1.5rem,5.5vw,2.2rem)] font-black">{i18n.pick('الطلاب', 'Students')}</h1>
		<p class="mt-1 text-sm text-white/75">{data.students.length} {i18n.pick('طالب في حلقاتك', 'students in your halaqat')}</p>
	</div>
</div>
<input bind:value={search} type="search" placeholder={i18n.pick('ابحث بالاسم أو البريد…', 'Search by name or email…')}
	class="mt-5 min-h-12 w-full max-w-md rounded-2xl border border-gold/30 bg-card px-4 shadow-soft" aria-label="Search students" />

<div class="mt-5 grid gap-3 sm:grid-cols-2">
	{#each table.getSortedRowModel().rows as row (row.original.email)}
		{@const s = row.original}
		<article class="pattern-star-light rounded-[1.75rem] border border-gold/25 bg-card p-4 shadow-soft">
			<div class="flex items-center gap-3">
				<span class="panel-deep flex h-11 w-11 shrink-0 items-center justify-center rounded-t-full rounded-b-xl border border-gold/40 font-display font-bold text-gold">{initials(s.name)}</span>
				<div class="min-w-0">
					<p class="truncate font-display font-bold">{s.name}</p>
					<p dir="ltr" class="truncate text-start text-[13px] text-muted-foreground">{s.email}</p>
				</div>
			</div>
			<div class="mt-3 grid grid-cols-3 gap-2 text-center text-sm">
				<div class="rounded-xl bg-sand/70 px-1 py-2 dark:bg-gold/10"><b class="block font-display">{s.lessons}</b><span class="text-xs text-muted-foreground">{i18n.pick('حصة', 'classes')}</span></div>
				<div class="rounded-xl bg-sand/70 px-1 py-2 dark:bg-gold/10"><b class="block font-display">{s.upcoming}</b><span class="text-xs text-muted-foreground">{i18n.pick('قادمة', 'upcoming')}</span></div>
				<div class="rounded-xl bg-sand/70 px-1 py-2 dark:bg-gold/10"><b class="block font-display">{s.completed}</b><span class="text-xs text-muted-foreground">{i18n.pick('مكتملة', 'completed')}</span></div>
			</div>
			<div class="mt-3 flex flex-wrap gap-2">
				<a href="mailto:{s.email}" class="inline-flex min-h-11 items-center gap-1.5 rounded-xl border px-3 text-sm font-bold transition hover:border-gold/60"><Mail class="h-4 w-4" />{i18n.pick('بريد', 'Email')}</a>
				{#if s.phone}<a href="https://wa.me/{s.phone.replace(/\D/g, '')}" target="_blank" rel="noreferrer" class="inline-flex min-h-11 items-center gap-1.5 rounded-xl border px-3 text-sm font-bold transition hover:border-gold/60"><Phone class="h-4 w-4" />WhatsApp</a>{/if}
			</div>
		</article>
	{/each}
</div>
{#if !filtered.length}
	<p class="arch-card pattern-star-light mt-5 border border-dashed border-gold/40 bg-card px-5 pb-6 pt-6 text-center text-muted-foreground shadow-soft">{i18n.pick('لا يوجد طلاب مطابقون.', 'No matching students.')}</p>
{/if}
