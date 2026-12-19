<script lang="ts">
	import HeartHandshake from '@lucide/svelte/icons/heart-handshake';
	import Repeat from '@lucide/svelte/icons/repeat';
	import Ear from '@lucide/svelte/icons/ear';
	import Target from '@lucide/svelte/icons/target';
	import Sunrise from '@lucide/svelte/icons/sunrise';
	import Users from '@lucide/svelte/icons/users';
	import Check from '@lucide/svelte/icons/check';
	import Header from '#lib/components/Header.svelte';
	import Footer from '#lib/components/Footer.svelte';
	import { i18n } from '#lib/i18n.svelte.ts';
	import type { PageData } from './$types';
	let { data }: { data: PageData } = $props();

	type Pair = readonly [string, string];
	const stats: { value: Pair; label: Pair }[] = [
		{ value: ['+٩', '9+'], label: ['سنوات في تعليم القرآن', 'years teaching Quran'] },
		{ value: ['+٢٤٠', '240+'], label: ['طالبًا رافقهم في الحفظ والتلاوة', 'students guided in hifz & recitation'] },
		{ value: ['٤', '4'], label: ['مسارات: حفظ وتجويد وقاعدة وعربي', 'tracks: hifz, tajweed, Qaida, Arabic'] },
		{ value: ['٤٥', '45'], label: ['دقيقة للحصة المباشرة الواحدة', 'minutes per live session'] }
	];

	const principles: { icon: typeof Ear; title: Pair; desc: Pair }[] = [
		{
			icon: Ear,
			title: ['التلقين قبل التلقين النظري', 'Listening before theory'],
			desc: ['يسمع الطالب الآية صحيحة أولًا ثم يرددها، فتثبت في الأذن واللسان قبل أن نشرح القاعدة.', 'The student hears the verse correctly first, then repeats it — it settles in ear and tongue before we explain the rule.']
		},
		{
			icon: Repeat,
			title: ['قليل ثابت خير من كثير منقطع', 'Little and steady beats much and broken'],
			desc: ['ورد صغير لا ينقطع ومراجعة لا تُترك؛ هكذا يُبنى الحفظ الذي يبقى، لا الحفظ الذي يذوب بعد أسابيع.', 'A small unbroken wird and revision that is never dropped: that is how memorization that lasts is built.']
		},
		{
			icon: HeartHandshake,
			title: ['صبر وتدرّج بلا ضغط', 'Patience and gradual pace'],
			desc: ['لكل طالب سرعته؛ الأطفال باللعب والتشجيع، والكبار بمرونة تراعي العمل والأسرة، ودون مقارنة بأحد.', 'Every student has a pace: children through play and encouragement, adults with flexibility for work and family, and no comparisons.']
		},
		{
			icon: Target,
			title: ['متابعة مكتوبة واضحة', 'Clear written follow-up'],
			desc: ['بعد كل حصة يعرف الطالب ووليّ أمره ما أُتمّ، ومواضع التردد، وورد الحصة القادمة بالضبط.', 'After every class, the student and parent know exactly what was completed, where hesitation remains, and the next wird.']
		}
	];

	const method: Pair[] = [
		['نبدأ بتحديد مستواك بدقة في حصة تجريبية مجانية، لا بتخمين', 'We pinpoint your level in a free trial class, never by guessing'],
		['ورد يومي بمقدار يناسب وقتك، ومراجعة قريبة وبعيدة لا تنقطع', 'A daily wird sized to your time, with near and far revision that never stops'],
		['تسميع مباشر وتصحيح فوري لمواضع الخطأ والتردد', 'Live recitation with immediate correction of errors and hesitation'],
		['سرد دوري لكل جزء تُتمّه حتى يثبت كاملًا', 'Periodic recitation of every juz you complete, until it is firm'],
		['تقرير قصير بعد كل حصة لك أو لولي الأمر', 'A short report after each class for you or the parent']
	];
</script>

<svelte:head><title>{i18n.pick('عن الشيخ محمد الكومي | نور', 'About Sheikh Mohamed El-Koumi | Noor')}</title></svelte:head>
<Header user={data.user} role={data.role} />

<main>
	<!-- Hero -->
	<section class="panel-deep relative overflow-hidden">
		<div class="pattern-star absolute inset-0" aria-hidden="true"></div>
		<div class="relative mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:py-20">
			<div class="min-w-0">
				<p class="font-display text-sm font-bold text-gold-grad">{i18n.pick('عن الشيخ محمد الكومي', 'About Sheikh Mohamed El-Koumi')}</p>
				<h1 class="mt-3 font-display text-[clamp(2rem,7vw,3.4rem)] font-black leading-[1.3]">
					{i18n.pick('الشيخ محمد الكومي', 'Sheikh Mohamed El-Koumi')}<br />
					<span class="text-gold-grad">{i18n.pick('خريج كلية التربية بتفهنا الأشراف، جامعة الأزهر', 'Graduate of the Faculty of Education in Tafahna Al-Ashraf, Al-Azhar University')}</span>
				</h1>
				<div class="ornament-line mt-6 w-44"></div>
				<p class="font-ayah mt-6 text-[clamp(1.25rem,4vw,1.7rem)] leading-[2]">
					﴿خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ﴾
					<span class="text-base text-amber-200/90">{i18n.pick('[رواه البخاري]', '[Sahih al-Bukhari]')}</span>
				</p>
				<p class="mt-4 max-w-xl text-[oklch(0.9_0.02_110)]">
					{i18n.pick('أرافق الطالب في رحلة الحفظ بخطة واضحة ومراجعة أسبوعية، مع تصحيح التلاوة أثناء القراءة حتى يثبت الحفظ ويحسُن الأداء — أطفالًا وكبارًا، من أول حرف إلى إتمام الأجزاء.', 'I guide students through memorization with a clear plan and weekly revision, correcting recitation as they read until it sticks — children and adults, from the first letter to completing ajza.')}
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

	<!-- Stats -->
	<section class="mx-auto w-full max-w-6xl px-4 pt-12 sm:px-6">
		<div class="grid grid-cols-2 gap-4 lg:grid-cols-4">
			{#each stats as stat}
				<div class="arch-top border bg-card px-4 pb-6 pt-6 text-center shadow-soft">
					<p class="font-display text-[clamp(1.8rem,6vw,2.6rem)] font-black text-gold-grad">{i18n.pick(...stat.value)}</p>
					<p class="mt-1 text-sm text-muted-foreground">{i18n.pick(...stat.label)}</p>
				</div>
			{/each}
		</div>
	</section>

	<!-- Story + method -->
	<section class="pattern-star-light mt-14">
		<div class="mx-auto grid w-full max-w-7xl grid-cols-1 gap-10 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:py-20">
			<div class="min-w-0">
				<p class="flex items-center gap-2 font-display text-sm font-bold text-primary"><Sunrise class="h-4 w-4" />{i18n.pick('حكايتي مع التعليم', 'My teaching story')}</p>
				<h2 class="mt-2 font-display text-[clamp(1.6rem,5vw,2.3rem)] font-black">{i18n.pick('بدأت طالبًا في حلقة، وأدرّس اليوم كما تعلّمت', 'I began as a student in a halaqa; I teach as I was taught')}</h2>
				<div class="ornament-line mt-5 w-36"></div>
				<div class="mt-6 grid grid-cols-1 gap-4 text-muted-foreground">
					<p>{i18n.pick('تعلّمت القرآن في حلقات المسجد صغيرًا: وردٌ يومي صغير، وتسميع على الشيخ، ومراجعة لا تُترك مهما ضاق الوقت. تلك الطريقة البسيطة الثابتة هي التي صنعت حفظًا بقي، وهي نفسها ما أبني عليه حصصي اليوم.', 'I learned the Quran in mosque halaqat as a child: a small daily wird, recitation to the sheikh, and revision never dropped however tight time was. That simple, steady method made memorization that lasted — and it is what my classes are built on today.')}</p>
					<p>{i18n.pick('على مدى سنوات من التعليم المباشر وعبر الإنترنت، رافقت أطفالًا يبدؤون من الحروف، وكبارًا مشغولين يسرقون نصف ساعة يوميًا لوردهم، وطلابًا أتمّوا أجزاء كاملة سردًا ومراجعة. القاسم المشترك بين كل من نجح لم يكن السرعة، بل الثبات.', 'Over years of teaching in person and online, I have accompanied children starting from the letters, busy adults carving out half an hour a day for their wird, and students who completed whole ajza in recitation and revision. What everyone who succeeded shared was not speed — it was steadiness.')}</p>
					<p>{i18n.pick('أنا الشيخ محمد الكومي، خريج كلية التربية بتفهنا الأشراف، جامعة الأزهر. لذلك أسّست «نور» على فكرة واحدة: منهج واضح المستويات، ومعلّم واحد ثابت يعرف طالبَه ويتابعه بنفسه، ومتابعة مكتوبة تجعل التقدّم مرئيًا أسبوعًا بعد أسبوع.', 'I am Sheikh Mohamed El-Koumi, a graduate of the Faculty of Education in Tafahna Al-Ashraf, Al-Azhar University. That is why Noor is built on one idea: a curriculum with clear levels, one consistent teacher who knows and follows the student personally, and written follow-up that makes progress visible week after week.')}</p>
				</div>
			</div>

			<div class="min-w-0">
				<div class="panel-deep relative overflow-hidden rounded-[2rem] px-6 py-9 sm:px-9">
					<div class="pattern-star absolute inset-0" aria-hidden="true"></div>
					<div class="relative">
						<p class="flex items-center gap-2 font-display text-sm font-bold text-gold-grad"><Users class="h-4 w-4" />{i18n.pick('طريقتي في التحفيظ', 'My memorization method')}</p>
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

	<!-- Principles -->
	<section class="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 lg:py-20">
		<h2 class="text-center font-display text-[clamp(1.6rem,5vw,2.4rem)] font-black">{i18n.pick('مبادئ أدرّس بها', 'Principles I teach by')}</h2>
		<div class="ornament-line mx-auto mt-5 w-44"></div>
		<div class="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
			{#each principles as principle}
				<article class="arch-top border bg-card px-6 pb-7 pt-6 text-center shadow-soft">
					<span class="panel-deep mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-gold/50">
						<principle.icon class="h-6 w-6 text-amber-200" />
					</span>
					<h3 class="mt-5 font-display text-lg font-black">{i18n.pick(...principle.title)}</h3>
					<p class="mt-2 text-sm text-muted-foreground">{i18n.pick(...principle.desc)}</p>
				</article>
			{/each}
		</div>

		<!-- CTA -->
		<div class="relative mt-14 overflow-hidden rounded-[2rem] border border-gold/60 bg-card shadow-lift">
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
