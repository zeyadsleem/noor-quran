<script lang="ts">
	import Header from '#lib/features/layout/Header.svelte';
	import Seo from '#lib/features/layout/Seo.svelte';
	import Footer from '#lib/features/layout/Footer.svelte';
	import TeacherCard from '#lib/features/teachers/TeacherCard.svelte';
	import { Button } from '#lib/ui/button/index.ts';
	import { i18n } from '#lib/i18n.svelte.ts';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	const sheikh = $derived(data.teachers[0]);
</script>

<Seo
	path="/teachers"
	titleAr="الشيخ محمد الكومي | نور"
	titleEn="Sheikh Mohamed El-Koumi | Noor"
	descriptionAr="الشيخ محمد الكومي، خريج كلية التربية بتفهنا الأشراف، جامعة الأزهر، يتابع كل طالب بنفسه بخطة ورد يومية وتسميع وتصحيح تلاوة ومراجعة أسبوعية."
	descriptionEn="Sheikh Mohamed El-Koumi, graduate of the Faculty of Education in Tafahna Al-Ashraf, Al-Azhar University, follows every student personally with a daily wird plan and weekly revision."
/>
<Header user={data.user} role={data.role} />
<main class="pattern-star-light mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
	<div class="panel-deep relative overflow-hidden rounded-[2rem] border border-gold/25 shadow-lift">
		<div class="pattern-star pointer-events-none absolute inset-0" aria-hidden="true"></div>
		<div class="relative grid items-center gap-5 p-6 sm:p-8 lg:grid-cols-[1fr_17rem]">
			<div class="min-w-0">
				<p class="font-ayah text-lg leading-8 text-gold/90"><bdi dir="rtl">﴿خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ﴾</bdi></p>
				<h1 class="mt-1 font-display text-[clamp(1.7rem,6vw,2.6rem)] font-black">{i18n.pick('الشيخ محمد الكومي', 'Sheikh Mohamed El-Koumi')}</h1>
				<p class="mt-2 max-w-2xl leading-8 text-white/75">
					{i18n.pick('خريج كلية التربية بتفهنا الأشراف، جامعة الأزهر. في «نور» معلّم واحد فقط: الشيخ محمد يتابع كل طالب بنفسه في الحفظ والتلاوة والتجويد والقاعدة النورانية والعربية لغير الناطقين، من أول ورد إلى إتمام الحفظ.', 'Graduate of the Faculty of Education in Tafahna Al-Ashraf, Al-Azhar University. At Noor there is one teacher: Sheikh Mohamed follows every student personally in memorization, recitation & tajweed, Noorani Qaida and Arabic for non-natives.')}
				</p>
				<div class="mt-5 flex flex-wrap gap-3">
					<Button href="/book?trial=1" class="gold-cta min-h-12 rounded-full px-7 font-display font-black">{i18n.t('nav_trial')}</Button>
					<Button href="/about" variant="outline" class="min-h-12 rounded-full px-7">{i18n.pick('عن الشيخ محمد وطريقته', 'About Sheikh Mohamed & his method')}</Button>
				</div>
			</div>
			<img src="/img/live-lesson.webp" width="1000" height="1250" alt={i18n.pick('حصة قرآن مباشرة مع الشيخ محمد الكومي', 'A live Quran class with Sheikh Mohamed El-Koumi')} class="arch-top mx-auto aspect-[4/3] w-full max-w-72 border border-gold/40 object-cover shadow-lift lg:aspect-[4/5]" loading="lazy" />
		</div>
	</div>

	{#if sheikh}
		<div class="mx-auto mt-8 max-w-xl"><TeacherCard teacher={sheikh} /></div>
	{/if}
</main>
<Footer />
