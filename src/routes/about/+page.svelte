<script lang="ts">
	import Check from '@lucide/svelte/icons/check';
	import Seo from '#lib/features/layout/Seo.svelte';
	import Header from '#lib/features/layout/Header.svelte';
	import Footer from '#lib/features/layout/Footer.svelte';
	import { i18n } from '#lib/i18n.svelte.ts';
	import type { PageData } from './$types';
	let { data }: { data: PageData } = $props();

	type Pair = readonly [string, string];


	const method: Pair[] = [
		['نبدأ بتحديد مستواك بدقة في حصة تجريبية مجانية، لا بتخمين', 'We pinpoint your level in a free trial class, never by guessing'],
		['ورد يومي بمقدار يناسب وقتك، ومراجعة قريبة وبعيدة لا تنقطع', 'A daily wird sized to your time, with near and far revision that never stops'],
		['تسميع مباشر وتصحيح فوري لمواضع الخطأ والتردد', 'Live recitation with immediate correction of errors and hesitation'],
		['سرد دوري لكل جزء تُتمّه حتى يثبت كاملًا', 'Periodic recitation of every juz you complete, until it is firm'],
		['تقرير قصير بعد كل حصة لك أو لولي الأمر', 'A short report after each class for you or the parent']
	];
</script>

<Seo
	path="/about"
	titleAr="عن الشيخ محمد الكومي | نور"
	titleEn="About Sheikh Mohamed El-Koumi | Noor"
	descriptionAr="عن الشيخ محمد الكومي، خريج كلية التربية بتفهنا الأشراف، جامعة الأزهر، ومنهجه في تحفيظ القرآن الكريم وتصحيح التلاوة ومتابعة الطلاب."
	descriptionEn="About Sheikh Mohamed El-Koumi, graduate of the Faculty of Education in Tafahna Al-Ashraf, Al-Azhar University, and his approach to Quran memorization and recitation correction."
/>
<Header user={data.user} role={data.role} />

<main>
	<!-- Hero -->
	<section class="panel-deep relative overflow-hidden">
		<div class="pattern-star absolute inset-0" aria-hidden="true"></div>
		<div class="relative mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:py-20">
			<div class="min-w-0">
				<h1 class="mt-3 font-display text-[clamp(2rem,7vw,3.4rem)] font-black leading-[1.3]">
					{i18n.pick('الشيخ محمد الكومي', 'Sheikh Mohamed El-Koumi')}<br />
					<span class="text-gold-grad">{i18n.pick('خريج كلية التربية بتفهنا الأشراف، جامعة الأزهر', 'Graduate of the Faculty of Education in Tafahna Al-Ashraf, Al-Azhar University')}</span>
				</h1>
				<div class="ornament-line mt-6 w-44"></div>
				<p class="font-ayah mt-6 text-[clamp(1.25rem,4vw,1.7rem)] leading-[2]">
					<bdi dir="rtl">﴿خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ﴾</bdi>
					<span class="text-base text-amber-200/90">{i18n.pick('[رواه البخاري]', '[Sahih al-Bukhari]')}</span>
				</p>
				<p class="mt-4 max-w-xl text-[oklch(0.9_0.02_110)]">
					{i18n.pick('خطة واضحة ومراجعة أسبوعية وتصحيح للتلاوة — للأطفال والكبار.', 'A clear plan, weekly revision and recitation correction — for kids and adults.')}
				</p>
				<div class="mt-8 flex flex-wrap gap-3">
					<a href="/book?trial=1" class="gold-cta inline-flex min-h-12 items-center rounded-full px-7 font-display font-black">{i18n.pick('احجز حصة تجريبية معي', 'Book a trial class with me')}</a>
					<a href="/plan" class="inline-flex min-h-12 items-center rounded-full border border-amber-100/40 px-7 font-display font-bold text-amber-50 transition hover:bg-white/10">{i18n.pick('شاهد خطة الحفظ', 'See the memorization plan')}</a>
				</div>
			</div>
			<div class="mx-auto w-full max-w-md min-w-0 lg:max-w-none">
				<img src="/img/live-lesson.webp" width="1000" height="1250" alt={i18n.pick('حصة قرآن مباشرة عبر الإنترنت', 'A live online Quran lesson')} class="arch-card aspect-[4/5] w-full border border-amber-100/25 object-cover shadow-lift" />
			</div>
		</div>
	</section>

	<!-- Story + method -->
	<section class="pattern-star-light mt-14">
		<div class="mx-auto grid w-full max-w-7xl grid-cols-1 gap-10 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:py-20">
			<div class="min-w-0">
				<h2 class="mt-2 font-display text-[clamp(1.6rem,5vw,2.3rem)] font-black">{i18n.pick('بدأت طالبًا في حلقة، وأدرّس اليوم كما تعلّمت', 'I began as a student in a halaqa; I teach as I was taught')}</h2>
				<div class="ornament-line mt-5 w-36"></div>
				<div class="mt-6 grid grid-cols-1 gap-4 text-muted-foreground">
					<p>{i18n.pick('تعلّمت القرآن في حلقات المسجد صغيرًا: وردٌ يومي صغير، وتسميع على الشيخ، ومراجعة لا تُترك مهما ضاق الوقت. تلك الطريقة البسيطة الثابتة هي التي صنعت حفظًا بقي، وهي نفسها ما أبني عليه حصصي اليوم.', 'I learned the Quran in mosque halaqat as a child: a small daily wird, recitation to the sheikh, and revision never dropped however tight time was. That simple, steady method made memorization that lasted — and it is what my classes are built on today.')}</p>
					
					
				</div>
			</div>

			<div class="min-w-0">
				<div class="panel-deep relative overflow-hidden rounded-[2rem] px-6 py-9 sm:px-9">
					<div class="pattern-star absolute inset-0" aria-hidden="true"></div>
					<div class="relative">
						<h3 class="mt-2 font-display text-[clamp(1.35rem,4vw,1.8rem)] font-black">{i18n.pick('خمس خطوات تتكرر كل أسبوع', 'Five steps, repeated every week')}</h3>
						<ul class="mt-7 grid grid-cols-1 gap-4">
							{#each method as step, i}
								<li class="flex items-start gap-3">
									<span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-gold/60 bg-gold/15 font-display text-sm font-black text-amber-100">{i + 1}</span>
									<span class="pt-1 text-[oklch(0.93_0.015_110)]">{i18n.pick(...step)}</span>
								</li>
							{/each}
						</ul>
						<a href="/plan" class="gold-cta mt-8 inline-flex min-h-12 items-center rounded-full px-7 font-display font-black">{i18n.pick('اطّلع على خطة الحفظ كاملة', 'See the full memorization plan')}</a>
					</div>
				</div>
			</div>
		</div>
	</section>

	<section class="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6">
		<!-- CTA -->
		<div class="relative overflow-hidden rounded-[2rem] border border-gold/60 bg-card shadow-lift">
			<div class="pattern-star-light absolute inset-0" aria-hidden="true"></div>
			<div class="relative grid grid-cols-1 items-center gap-6 px-6 py-10 sm:px-10 md:grid-cols-[1fr_auto]">
				<div class="min-w-0">
					<h2 class="font-display text-[clamp(1.4rem,4.5vw,2rem)] font-black">{i18n.pick('تعرّف عليّ في حصة تجريبية مجانية', 'Meet me in a free trial class')}</h2>
					<p class="mt-2 flex max-w-xl items-start gap-2 text-muted-foreground">
						<Check class="mt-1 h-4 w-4 shrink-0 text-primary" />
						<span>{i18n.pick('٣٠ دقيقة مباشرة: نسمع تلاوتك، نحدد مستواك، ونرسم معًا خطة وردك — دون أي التزام بعدها.', '30 live minutes: we hear your recitation, place your level, and draw your wird plan together — with no commitment after.')}</span>
					</p>
				</div>
				<div class="grid grid-cols-1 gap-3">
					<a href="/book?trial=1" class="gold-cta inline-flex min-h-12 items-center justify-center rounded-full px-8 font-display font-black">{i18n.t('nav_trial')}</a>
					<a href="/pricing" class="inline-flex min-h-12 items-center justify-center rounded-full border border-primary/40 px-8 font-display font-bold text-primary transition hover:bg-accent/50">{i18n.pick('قارن الباقات', 'Compare packages')}</a>
				</div>
			</div>
		</div>
	</section>
</main>
<Footer />
