<script lang="ts">
	import { createQuery } from '@tanstack/svelte-query';
	import SearchX from '@lucide/svelte/icons/search-x';
	import Header from '#lib/components/Header.svelte';
	import Footer from '#lib/components/Footer.svelte';
	import TeacherCard from '#lib/components/TeacherCard.svelte';
	import { TRACKS } from '#lib/config.ts';
	import { LANG_LABEL, type TeacherDTO } from '#lib/types.ts';
	import { i18n } from '#lib/i18n.svelte.ts';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	let track = $state('all');
	let language = $state('all');

	const query = createQuery(() => ({
		queryKey: ['teachers', track, language],
		queryFn: async (): Promise<TeacherDTO[]> => {
			const params = new URLSearchParams();
			if (track !== 'all') params.set('track', track);
			if (language !== 'all') params.set('language', language);
			const res = await fetch(`/api/teachers?${params}`);
			if (!res.ok) throw new Error('failed');
			return ((await res.json()) as { teachers: TeacherDTO[] }).teachers;
		}
	}));
	const teachers = $derived(query.data ?? data.teachers);
	const chip = (active: boolean) =>
		`min-h-11 shrink-0 cursor-pointer rounded-full border px-4 font-bold transition ${active ? 'gold-cta border-transparent' : 'bg-card text-muted-foreground hover:border-gold/60 hover:text-foreground'}`;
</script>

<svelte:head><title>{i18n.pick('المعلّمون | نور', 'Teachers | Noor')}</title></svelte:head>
<Header user={data.user} role={data.role} />
<main class="pattern-star-light mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
	<div class="panel-deep relative overflow-hidden rounded-[2rem] border border-gold/25 shadow-lift">
		<div class="pattern-star pointer-events-none absolute inset-0" aria-hidden="true"></div>
		<div class="relative grid items-center gap-5 p-6 sm:p-8 lg:grid-cols-[1fr_17rem]">
			<div class="min-w-0">
				<p class="font-ayah text-lg leading-8 text-gold/90">﴿خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ﴾</p>
				<h1 class="mt-1 font-display text-[clamp(1.7rem,6vw,2.6rem)] font-black">{i18n.pick('تعرّف على معلّمينا', 'Meet our teachers')}</h1>
				<p class="mt-2 max-w-2xl leading-8 text-white/75">
					{i18n.pick('معلّمون ومعلّمات متخصصون في الحفظ والتلاوة والتجويد والقاعدة النورانية والعربية لغير الناطقين. صفِّ حسب المسار واللغة ثم احجز حصتك التعريفية.', 'Specialist teachers in memorization, recitation & tajweed, Noorani Qaida and Arabic for non-natives. Filter by track and language, then book your intro class.')}
				</p>
				<div class="ornament-line mt-5 max-w-xs" aria-hidden="true"></div>
			</div>
			<img src="/img/live-lesson.webp" width="1000" height="1250" alt={i18n.pick('حصة قرآن مباشرة مع معلّم', 'A live Quran class with a teacher')} class="arch-top mx-auto aspect-[4/3] w-full max-w-72 border border-gold/40 object-cover shadow-lift lg:aspect-[4/5]" loading="lazy" />
		</div>
	</div>

	<div class="mt-7 grid gap-3 rounded-[1.75rem] border border-gold/25 bg-card/80 p-4 shadow-soft">
		<div class="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Track filter">
			<button type="button" class={chip(track === 'all')} onclick={() => (track = 'all')}>{i18n.pick('كل المسارات', 'All tracks')}</button>
			{#each TRACKS as t}
				<button type="button" class={chip(track === t.id)} onclick={() => (track = t.id)}>{i18n.ar ? t.ar : t.en}</button>
			{/each}
		</div>
		<div class="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Language filter">
			<button type="button" class={chip(language === 'all')} onclick={() => (language = 'all')}>{i18n.pick('كل اللغات', 'All languages')}</button>
			{#each Object.entries(LANG_LABEL) as [code, label]}
				<button type="button" class={chip(language === code)} onclick={() => (language = code)}>{label[i18n.locale]}</button>
			{/each}
		</div>
	</div>

	{#if query.isLoading}
		<p class="py-16 text-center text-muted-foreground">{i18n.t('loading')}</p>
	{:else if teachers.length}
		<div class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
			{#each teachers as teacher (teacher.id)}<TeacherCard {teacher} />{/each}
		</div>
	{:else}
		<div class="arch-card pattern-star-light mt-6 border border-dashed border-gold/40 bg-card px-5 pb-12 pt-16 text-center shadow-soft">
			<SearchX class="mx-auto h-10 w-10 text-gold" />
			<p class="mt-3 font-display font-bold">{i18n.pick('لا يوجد معلّم بهذه المواصفات بعد', 'No teacher matches yet')}</p>
			<p class="mt-1 text-sm text-muted-foreground">{i18n.pick('جرّب تغيير المسار أو اللغة، أو تواصل معنا وسنساعدك.', 'Try another track or language, or contact us and we will help.')}</p>
		</div>
	{/if}
</main>
<Footer />
