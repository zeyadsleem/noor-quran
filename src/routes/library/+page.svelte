<script lang="ts">
	import BookOpen from '@lucide/svelte/icons/book-open';
	import BookMarked from '@lucide/svelte/icons/book-marked';
	import ScrollText from '@lucide/svelte/icons/scroll-text';
	import Sprout from '@lucide/svelte/icons/sprout';
	import Layers from '@lucide/svelte/icons/layers';
	import Check from '@lucide/svelte/icons/check';
	import Header from '#lib/components/Header.svelte';
	import Footer from '#lib/components/Footer.svelte';
	import { TRACKS } from '#lib/config.ts';
	import { i18n } from '#lib/i18n.svelte.ts';
	import type { PageData } from './$types';
	let { data }: { data: PageData } = $props();

	type Pair = readonly [string, string];
	const trackIcons: Record<string, typeof BookOpen> = {
		hifz: BookOpen, tajweed: ScrollText, qaida: Sprout, arabic: BookMarked
	};
	const trackMeta: Record<string, Pair> = {
		hifz: ['ورد يومي ومراجعة وسرد', 'Daily wird, revision & recitation'],
		tajweed: ['تصحيح عملي أثناء القراءة', 'Practical correction as you read'],
		qaida: ['حروف ونطق من الصفر', 'Letters & pronunciation from zero'],
		arabic: ['قراءة وفهم ومحادثة', 'Reading, understanding & conversation']
	};

	const levels: { num: string; title: Pair; age: Pair; desc: Pair; books: Pair[] }[] = [
		{
			num: '١',
			title: ['المستوى الأول: التأسيس', 'Level 1: Foundations'],
			age: ['للأطفال والمبتدئين تمامًا', 'For children and complete beginners'],
			desc: ['الحروف وأصواتها وربطها في كلمات، ثم أولى السور القصيرة قراءةً وحفظًا.', 'Letters, their sounds and joining them into words, then the first short surahs read and memorized.'],
			books: [
				['القاعدة النورانية', 'Noorani Qaida'],
				['جزء عمّ — قصار السور', 'Juz Amma — short surahs'],
				['أذكار وأدعية يومية مختصرة', 'Short daily adhkar and duas']
			]
		},
		{
			num: '٢',
			title: ['المستوى الثاني: أحكام التجويد الأولى', 'Level 2: First tajweed rules'],
			age: ['لمن يقرأ المصحف بطلاقة أولية', 'For those reading the mushaf with basic fluency'],
			desc: ['أحكام النون الساكنة والتنوين والمدود تُدرَّس منظومةً قصيرة وتُطبَّق على التلاوة مباشرة.', 'Rules of noon sakinah, tanween and madd, studied as a short poem and applied to recitation at once.'],
			books: [
				['تحفة الأطفال والغلمان', 'Tuhfat al-Atfal'],
				['جزء تبارك — حفظًا وتلاوة', 'Juz Tabarak — memorization & recitation'],
				['مختصر أحكام التجويد المصوّر', 'Illustrated summary of tajweed rules']
			]
		},
		{
			num: '٣',
			title: ['المستوى الثالث: إتقان التلاوة', 'Level 3: Polishing recitation'],
			age: ['لمن أتمّ قدرًا من الحفظ أو التلاوة', 'For those with a base of memorization or recitation'],
			desc: ['مخارج الحروف وصفاتها وأحكام الوقف والابتداء، مع تطبيق دقيق على كل صفحة تُقرأ.', 'Articulation points, letter qualities and rules of stopping and starting, applied carefully to every page read.'],
			books: [
				['المقدمة الجزرية', 'Al-Muqaddimah al-Jazariyyah'],
				['شرح مبسّط لأبيات الجزرية', 'A simplified commentary on the Jazariyyah'],
				['ختمة تلاوة كاملة على المعلّم', 'A full recitation khatma with the teacher']
			]
		},
		{
			num: '٤',
			title: ['المستوى الرابع: الحفظ والإتقان', 'Level 4: Memorization & mastery'],
			age: ['لمن يسير في خطة الحفظ الكاملة', 'For those on the full memorization plan'],
			desc: ['حفظ متدرج بورد ومراجعة وسرد، ودراسة متشابهات الآيات ومواضع الوقف في الأجزاء المحفوظة.', 'Gradual memorization with wird, revision and recitation, plus similar verses and stopping places in the ajza memorized.'],
			books: [
				['المصحف — خطة الحفظ من جزء عمّ إلى البقرة', 'The mushaf — hifz plan from Juz Amma to Al-Baqarah'],
				['متشابهات القرآن الكريم', 'Similar verses of the Quran'],
				['متن في الوقف والابتداء', 'A text on stopping and starting']
			]
		}
	];
</script>

<svelte:head><title>{i18n.pick('المكتبة والمسارات | نور', 'Library & tracks | Noor')}</title></svelte:head>
<Header user={data.user} role={data.role} />

<main>
	<!-- Hero -->
	<section class="panel-deep relative overflow-hidden">
		<div class="pattern-star absolute inset-0" aria-hidden="true"></div>
		<div class="relative mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:py-20">
			<div class="min-w-0">
				<p class="font-display text-sm font-bold text-gold-grad">{i18n.pick('المكتبة والمسارات', 'Library & tracks')}</p>
				<h1 class="mt-3 font-display text-[clamp(2rem,7vw,3.4rem)] font-black leading-[1.3]">
					{i18n.pick('منهج واضح،', 'A clear curriculum,')}<br />
					<span class="text-gold-grad">{i18n.pick('وكتب ترافق كل مستوى', 'with books for every level')}</span>
				</h1>
				<div class="ornament-line mt-6 w-44"></div>
				<p class="mt-5 max-w-xl text-[oklch(0.9_0.02_110)]">
					{i18n.pick('أربعة مسارات تعليمية ومكتبة متون وكتب مرتبة في مستويات متدرجة، تعرف معها أين أنت اليوم وما خطوتك التالية.', 'Four learning tracks and a library of texts and books arranged in gradual levels, so you always know where you are and what comes next.')}
				</p>
				<div class="mt-8 flex flex-wrap gap-3">
					<a href="/book?trial=1" class="gold-cta inline-flex min-h-12 items-center rounded-full px-7 font-display font-black">{i18n.t('nav_trial')}</a>
					<a href="/plan" class="inline-flex min-h-12 items-center rounded-full border border-amber-100/40 px-7 font-display font-bold text-amber-50 transition hover:bg-white/10">{i18n.pick('خطة الحفظ', 'Memorization plan')}</a>
				</div>
			</div>
			<div class="min-w-0">
				<img src="/img/library.webp" width="1200" height="900" alt={i18n.pick('رفوف مكتبة إسلامية بمجلدات مذهّبة', 'Islamic library shelves with gilt-bound volumes')} class="arch-card aspect-[4/3] w-full border border-amber-100/25 object-cover shadow-lift" />
			</div>
		</div>
	</section>

	<!-- Tracks -->
	<section class="pattern-star-light">
		<div class="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 lg:py-20">
			<p class="text-center font-display text-sm font-bold text-primary">{i18n.pick('مسارات نور الأربعة', 'The four Noor tracks')}</p>
			<h2 class="mt-2 text-center font-display text-[clamp(1.6rem,5vw,2.4rem)] font-black">{i18n.pick('اختر مسارك وابدأ من مستواك', 'Choose your track, start at your level')}</h2>
			<div class="ornament-line mx-auto mt-5 w-44"></div>

			<div class="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
				{#each TRACKS as track}
					{@const Icon = trackIcons[track.id]}
					<article class="arch-card flex h-full flex-col border bg-card px-6 pb-7 pt-12 text-center shadow-soft transition hover:border-gold/60 hover:shadow-lift">
						<span class="panel-deep mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-gold/50">
							<Icon class="h-7 w-7 text-amber-200" />
						</span>
						<h3 class="mt-5 font-display text-xl font-black">{i18n.ar ? track.ar : track.en}</h3>
						<p class="mt-1 text-xs font-bold text-primary">{i18n.pick(...trackMeta[track.id])}</p>
						<p class="mt-3 flex-1 text-sm text-muted-foreground">{i18n.ar ? track.descAr : track.descEn}</p>
						<a href="/book?trial=1&track={track.id}" class="gold-cta mt-6 inline-flex min-h-11 items-center justify-center rounded-full px-6 font-display text-sm font-black">
							{i18n.pick('جرّب حصة مجانية', 'Try a free class')}
						</a>
					</article>
				{/each}
			</div>
		</div>
	</section>

	<!-- Library levels -->
	<section class="mx-auto w-full max-w-7xl px-4 pb-14 sm:px-6 lg:pb-20">
		<p class="flex items-center justify-center gap-2 text-center font-display text-sm font-bold text-primary"><Layers class="h-4 w-4" />{i18n.pick('مكتبة المتون والكتب', 'Texts & books library')}</p>
		<h2 class="mt-2 text-center font-display text-[clamp(1.6rem,5vw,2.4rem)] font-black">{i18n.pick('مستويات المكتبة: من القاعدة إلى الإتقان', 'Library levels: from Qaida to mastery')}</h2>
		<p class="mx-auto mt-3 max-w-2xl text-center text-muted-foreground">
			{i18n.pick('مستويات تعليمية متدرجة داخل المنهج؛ يحدد معلّمك مستواك في الحصة التجريبية ويبدأ معك من الكتاب المناسب.', 'Gradual study levels within the curriculum; your teacher places you in the trial class and starts with the right book.')}
		</p>

		<div class="mt-12 grid grid-cols-1 gap-5 md:grid-cols-2">
			{#each levels as level}
				<article class="relative overflow-hidden rounded-3xl border bg-card p-6 shadow-soft sm:p-7">
					<span class="pointer-events-none absolute -top-3 end-4 font-display text-[5.5rem] font-black leading-none text-gold/15" aria-hidden="true">{level.num}</span>
					<div class="relative">
						<span class="panel-deep inline-flex h-11 w-11 items-center justify-center rounded-full border border-gold/50 font-display text-lg font-black text-amber-100">{level.num}</span>
						<h3 class="mt-4 font-display text-xl font-black">{i18n.pick(...level.title)}</h3>
						<p class="mt-1 text-xs font-bold text-primary">{i18n.pick(...level.age)}</p>
						<p class="mt-3 text-muted-foreground">{i18n.pick(...level.desc)}</p>
						<p class="mt-5 font-display text-sm font-black">{i18n.pick('كتب هذا المستوى', 'Books at this level')}</p>
						<ul class="mt-2 grid grid-cols-1 gap-2 border-t border-dashed pt-3">
							{#each level.books as book}
								<li class="flex items-start gap-2 text-sm">
									<BookMarked class="mt-0.5 h-4 w-4 shrink-0 text-gold" />
									<span>{i18n.pick(...book)}</span>
								</li>
							{/each}
						</ul>
					</div>
				</article>
			{/each}
		</div>

		<!-- CTA -->
		<div class="panel-deep relative mt-14 overflow-hidden rounded-[2rem] px-6 py-10 text-center sm:px-10">
			<div class="pattern-star absolute inset-0" aria-hidden="true"></div>
			<div class="relative">
				<p class="font-ayah text-[clamp(1.3rem,4vw,1.8rem)] leading-[2]">﴿اقْرَأْ بِاسْمِ رَبِّكَ الَّذِي خَلَقَ﴾ <span class="text-base text-amber-200/90">{i18n.pick('[العلق: ١]', '[Al-Alaq: 1]')}</span></p>
				<h2 class="mt-3 font-display text-[clamp(1.4rem,4.5vw,2rem)] font-black">{i18n.pick('لا تعرف مستواك؟ نحدده معًا مجانًا', 'Not sure of your level? We will place you, free')}</h2>
				<div class="mt-7 flex flex-wrap justify-center gap-3">
					<a href="/book?trial=1" class="gold-cta inline-flex min-h-12 items-center rounded-full px-8 font-display font-black">{i18n.t('nav_trial')}</a>
					<a href="/pricing" class="inline-flex min-h-12 items-center rounded-full border border-amber-100/40 px-8 font-display font-bold text-amber-50 transition hover:bg-white/10">{i18n.pick('قارن الباقات', 'Compare packages')}</a>
				</div>
				<p class="mt-5 flex items-center justify-center gap-2 text-sm text-[oklch(0.88_0.02_110)]"><Check class="h-4 w-4 text-amber-200" />{i18n.pick('٣٠ دقيقة مباشرة مع معلّم، دون أي التزام', '30 live minutes with a teacher, no commitment')}</p>
			</div>
		</div>
	</section>
</main>
<Footer />
