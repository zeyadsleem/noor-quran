<script lang="ts">
	import BookOpen from '@lucide/svelte/icons/book-open';
	import CalendarCheck from '@lucide/svelte/icons/calendar-check';
	import Video from '@lucide/svelte/icons/video';
	import TrendingUp from '@lucide/svelte/icons/trending-up';
	import Mic from '@lucide/svelte/icons/mic';
	import Blocks from '@lucide/svelte/icons/blocks';
	import Globe from '@lucide/svelte/icons/globe';
	import Star from '@lucide/svelte/icons/star';
	import ShieldCheck from '@lucide/svelte/icons/shield-check';
	import Clock from '@lucide/svelte/icons/clock';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import Check from '@lucide/svelte/icons/check';
	import Sunrise from '@lucide/svelte/icons/sunrise';
	import LibraryBig from '@lucide/svelte/icons/library-big';
	import Users from '@lucide/svelte/icons/users';
	import MessageCircle from '@lucide/svelte/icons/message-circle';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import Header from '#lib/components/Header.svelte';
	import Footer from '#lib/components/Footer.svelte';
	import TeacherCard from '#lib/components/TeacherCard.svelte';
	import PackageCard from '#lib/components/PackageCard.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import { SITE, TRACKS } from '#lib/config.ts';
	import { i18n } from '#lib/i18n.svelte.ts';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	const trackIcons = [BookOpen, Mic, Blocks, Globe];
	let mode = $state<'individual' | 'group'>('individual');
	const shownPackages = $derived(data.packages.filter((p) => p.mode === mode));
	let openFaq = $state(0);

	// Hero counters (demo-labelled in the UI; fallbacks keep the strip sensible before seeding)
	const studentsTotal = $derived(data.teachers.reduce((s, t) => s + t.studentsCount, 0) || 1200);
	const avgRating = $derived(
		data.teachers.length
			? data.teachers.reduce((s, t) => s + t.rating, 0) / data.teachers.length
			: 4.9
	);
	const fmt = (n: number) => n.toLocaleString(i18n.ar ? 'ar-EG' : 'en-US');

	const trackMeta = [
		{ ar: 'ورد يومي · مراجعة قريبة وبعيدة', en: 'Daily wird · near & far revision' },
		{ ar: 'مخارج الحروف · أحكام عملية', en: 'Articulation points · applied rules' },
		{ ar: 'حروف ونطق · تأسيس هادئ للأطفال', en: 'Letters & sounds · gentle kids foundation' },
		{ ar: 'قراءة وفهم · محادثة متدرجة', en: 'Reading & comprehension · graded speaking' }
	];

	const wirdRows = [
		{
			ar: 'الحفظ الجديد',
			en: 'New memorization',
			detailAr: 'سورة الكهف — الآيات ١ إلى ٥',
			detailEn: 'Surah Al-Kahf — ayahs 1 to 5',
			done: true
		},
		{
			ar: 'المراجعة القريبة',
			en: 'Recent revision',
			detailAr: 'آخر خمسة أوجه حفظتها',
			detailEn: 'The last five pages you memorized',
			done: true
		},
		{
			ar: 'المراجعة البعيدة',
			en: 'Distant revision',
			detailAr: 'جزء عمّ — تسميع ذاتي',
			detailEn: "Juz' Amma — self-recitation",
			done: false
		},
		{
			ar: 'التسميع مع المعلّم',
			en: 'Recitation with your teacher',
			detailAr: 'حصتك المباشرة القادمة',
			detailEn: 'Your next live class',
			done: false
		}
	];

	const faqs = [
		{ qAr: 'كيف تتم الحصة؟', qEn: 'How does a class work?', aAr: 'حصص مباشرة عبر مكالمة فيديو، مدتها ٤٥ دقيقة. يصلك رابط الحصة في لوحتك وتذكير قبل الموعد، وتتابع تقدمك بعد كل حصة.', aEn: 'Live video classes, 45 minutes each. Your join link appears in your dashboard with a reminder before class, and you track progress after every session.' },
		{ qAr: 'هل الحصة التجريبية مجانية فعلًا؟', qEn: 'Is the trial class really free?', aAr: 'نعم، حصة تجريبية مجانية مدتها ٣٠ دقيقة لتحديد مستواك والتعرف على المعلّم وطريقة التدريس قبل اختيار أي باقة.', aEn: 'Yes — a free 30-minute trial to assess your level and meet your teacher before choosing any package.' },
		{ qAr: 'ما الفرق بين الفردي والجماعي؟', qEn: '1-on-1 vs group?', aAr: 'الفردي خطة شخصية كاملة مع المعلّم. الجماعي مجموعة صغيرة حتى ٦ طلاب في نفس المسار والمستوى تقريبًا، بسعر أقل.', aEn: '1-on-1 is a fully personal plan. Group classes are small (up to 6 students) in the same track at a similar level, for less.' },
		{ qAr: 'هل أستطيع تغيير موعد الحصة؟', qEn: 'Can I reschedule?', aAr: 'نعم، من لوحتك يمكنك إعادة جدولة أو إلغاء أي حصة قادمة قبل موعدها، ويعود رصيد الحصة إلى باقتك عند الإلغاء.', aEn: 'Yes — reschedule or cancel any upcoming class from your dashboard before it starts; cancelling returns the session to your package balance.' },
		{ qAr: 'من الذي سيعلّمني؟', qEn: 'Who will teach me?', aAr: 'الشيخ محمد الكومي بنفسه، خريج كلية التربية بتفهنا الأشراف، جامعة الأزهر. هو من يتابع وردك وتسميعك ومراجعتك من أول حصة.', aEn: 'Sheikh Mohamed El-Koumi himself, a graduate of the Faculty of Education in Tafahna Al-Ashraf, Al-Azhar University. He follows your wird, recitation and revision from the first class.' },
		{ qAr: 'كيف أدفع؟', qEn: 'How do I pay?', aAr: 'الباقات شهرية بالجنيه المصري. تواصل معنا عبر واتساب لإتمام الدفع وتفعيل باقتك.', aEn: 'Monthly packages priced in Egyptian pounds (EGP). Message us on WhatsApp to complete payment and activate your package.' }
	];
	const testimonials = [
		{ nameAr: 'أم آدم — القاهرة', nameEn: 'Umm Adam — Cairo', textAr: 'ابني كان يرفض الحفظ، وبعد شهرين مع القاعدة النورانية صار يقرأ بنفسه ويطلب الحصة.', textEn: 'My son used to resist memorizing; after two months of Noorani Qaida he reads by himself and asks for class.' },
		{ nameAr: 'خالد — الرياض', nameEn: 'Khalid — Riyadh', textAr: 'خطة الحفظ المرنة ناسبت دوامي، والمتابعة الأسبوعية خلّت المراجعة ثابتة ما بتتقطعش.', textEn: 'The flexible memorization plan fits my work, and weekly follow-up keeps my revision consistent.' },
		{ nameAr: 'Sarah — London', nameEn: 'Sarah — London', textAr: 'بدأت العربية من الصفر، والآن أقرأ السور القصيرة وأفهم معانيها. الشيخ محمد صبور جدًا.', textEn: 'I started Arabic from zero and now read short surahs and understand them. Sheikh Mohamed is so patient.' }
	];
</script>

<svelte:head><title>{i18n.pick('نور | تحفيظ القرآن الكريم أونلاين', 'Noor | Quran Memorization Online')}</title></svelte:head>
<Header user={data.user} role={data.role} />

<main>
	<!-- Hero: deep green-black panel, mushaf visual under a dark overlay, gold CTAs -->
	<section class="panel-deep relative overflow-hidden">
		<div class="pattern-star pointer-events-none absolute inset-0 opacity-60" aria-hidden="true"></div>
		<div
			class="relative mx-auto grid w-full max-w-7xl items-center gap-10 px-4 pb-14 pt-12 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:pb-20 lg:pt-16"
		>
			<div class="animate-fade-up min-w-0">
				<p
					class="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-white/5 px-3.5 py-1.5 text-[13px] font-bold text-gold"
				>
					<span class="h-1.5 w-1.5 rotate-45 bg-gold" aria-hidden="true"></span>
					{i18n.pick('منصة نور لتحفيظ القرآن الكريم', 'Noor — Quran memorization platform')}
				</p>
				<h1 class="font-display mt-5 text-[clamp(2.1rem,7vw,3.7rem)] font-black leading-[1.3]">
					{#if i18n.ar}
						احفظ القرآن على <span class="text-gold-grad">خطة يومية</span> واضحة
					{:else}
						Memorize the Quran on a <span class="text-gold-grad">clear daily plan</span>
					{/if}
				</h1>
				<p class="mt-4 max-w-xl text-base leading-8 text-white/75 sm:text-lg sm:leading-9">
					{i18n.pick(
						'وردٌ يومي محسوب، مراجعة لا تنقطع، وحصص مباشرة فردية وجماعية مع الشيخ محمد الكومي، خريج كلية التربية بتفهنا الأشراف، جامعة الأزهر — يتابعك بنفسه في الحفظ والتلاوة والتجويد والقاعدة النورانية.',
						'A measured daily wird, revision that never breaks, and live 1-on-1 and group classes with Sheikh Mohamed El-Koumi, graduate of the Faculty of Education in Tafahna Al-Ashraf, Al-Azhar University — following you personally.'
					)}
				</p>
				<p class="font-ayah mt-6 text-[clamp(1.35rem,4.5vw,1.8rem)] leading-relaxed text-[var(--cream)]">
					﴿ وَرَتِّلِ الْقُرْآنَ تَرْتِيلًا ﴾
					<span class="ms-2 align-middle text-sm text-gold">{i18n.pick('المزّمّل ٤', 'Al-Muzzammil 4')}</span>
				</p>
				<div class="mt-7 flex flex-col gap-3 min-[480px]:flex-row">
					<a
						href="/book?trial=1"
						class="gold-cta font-display flex min-h-[52px] items-center justify-center rounded-full px-7 text-base font-black transition hover:brightness-105 active:scale-[0.98]"
					>
						{i18n.pick('ابدأ بحصة تجريبية مجانية', 'Start with a free trial class')}
					</a>
					<a
						href="/plan"
						class="font-display flex min-h-[52px] items-center justify-center gap-2 rounded-full border border-white/30 px-7 text-base font-bold text-[var(--cream)] transition hover:border-gold/60 hover:bg-white/5 active:scale-[0.98]"
					>
						{i18n.pick('شاهد خطة الحفظ', 'See the memorization plan')}
						<ArrowLeft class="h-4 w-4 text-gold ltr:rotate-180" />
					</a>
				</div>
				<ul class="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-sm text-white/65">
					<li class="flex items-center gap-1.5">
						<ShieldCheck class="h-4 w-4 text-gold" />{i18n.pick('تجربة مجانية بدون التزام', 'Free trial, no commitment')}
					</li>
					<li class="flex items-center gap-1.5">
						<Clock class="h-4 w-4 text-gold" />{i18n.pick('مواعيد مرنة لكل المناطق الزمنية', 'Flexible times for every timezone')}
					</li>
				</ul>
				<!-- Counters (demo) -->
				<div class="mt-10 border-t border-white/10 pt-6">
					<dl class="grid max-w-lg grid-cols-3 gap-3 text-center sm:gap-4">
						<div>
							<dd class="font-display text-gold-grad text-2xl font-black sm:text-3xl" dir="ltr">
								{fmt(studentsTotal)}+
							</dd>
							<dt class="mt-1 text-xs leading-5 text-white/60">{i18n.pick('طالب وطالبة', 'students')}</dt>
						</div>
						<div>
							<dd class="font-display text-gold-grad whitespace-nowrap text-base font-black leading-9 min-[400px]:text-lg sm:text-xl">
								{i18n.pick('متابعة شخصية', 'Personal follow-up')}
							</dd>
							<dt class="mt-1 text-xs leading-5 text-white/60">{i18n.pick('من الشيخ محمد الكومي بنفسه', 'by Sheikh Mohamed El-Koumi himself')}</dt>
						</div>
						<div>
							<dd
								class="font-display text-gold-grad flex items-center justify-center gap-1 text-2xl font-black sm:text-3xl"
								dir="ltr"
							>
								{avgRating.toFixed(1)}<Star class="h-5 w-5 fill-gold text-gold" />
							</dd>
							<dt class="mt-1 text-xs leading-5 text-white/60">{i18n.pick('متوسط التقييم', 'average rating')}</dt>
						</div>
					</dl>
					<p class="mt-3 max-w-lg text-center text-[11px] text-white/40">
						{i18n.pick('أرقام تجريبية للعرض', 'Demo figures for illustration')}
					</p>
				</div>
			</div>
			<div class="relative min-w-0">
				<figure
					class="arch-card relative overflow-hidden shadow-lift ring-1 ring-gold/40"
				>
					<img
						src="/img/hero-mushaf.webp"
						alt={i18n.pick('مصحف مفتوح على صفحات القرآن الكريم', 'An open mushaf showing pages of the Quran')}
						width="1600"
						height="760"
						fetchpriority="high"
						class="h-64 w-full object-cover object-[68%_center] min-[480px]:h-80 lg:h-[30rem] lg:object-[72%_center]"
					/>
					<div
						class="absolute inset-0 bg-gradient-to-t from-[oklch(0.14_0.035_168/0.88)] via-transparent to-transparent"
						aria-hidden="true"
					></div>
					<figcaption class="absolute inset-x-0 bottom-0 px-4 pb-4 text-center sm:px-8 sm:pb-5">
						<p class="font-ayah inline-block max-w-full rounded-full border border-gold/35 bg-[oklch(0.1_0.03_168/0.55)] px-4 py-1.5 text-[clamp(1.05rem,3.6vw,1.45rem)] leading-relaxed text-[var(--cream)] backdrop-blur-sm sm:px-5">
							﴿ خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ ﴾
						</p>
					</figcaption>
				</figure>
			</div>
		</div>
		<div class="ornament-line relative" aria-hidden="true"></div>
	</section>

	<!-- How it works -->
	<section class="pattern-star-light relative">
		<div class="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 lg:py-20">
			<div class="text-center">
				<p class="text-sm font-black text-amber-700 dark:text-amber-400">
					{i18n.pick('طريق الحفظ', 'The path')}
				</p>
				<h2 class="font-display mt-2 text-[clamp(1.6rem,5vw,2.4rem)] font-black">
					{i18n.pick('كيف تبدأ رحلتك مع القرآن؟', 'How your journey begins')}
				</h2>
				<div class="mx-auto mt-4 flex w-40 items-center gap-2" aria-hidden="true">
					<span class="ornament-line flex-1"></span>
					<span class="h-2 w-2 rotate-45 bg-gold"></span>
					<span class="ornament-line flex-1"></span>
				</div>
			</div>
			<div class="relative mt-12 grid gap-4 md:grid-cols-3">
				<div
					class="ornament-line absolute inset-x-16 top-10 hidden md:block"
					aria-hidden="true"
				></div>
				{#each [{ icon: CalendarCheck, nAr: '١', nEn: '1', tAr: 'احجز حصتك التجريبية', tEn: 'Book your free trial', dAr: 'اختر المسار والوقت المناسب لمنطقتك الزمنية في أقل من دقيقة، وحصتك مع الشيخ محمد الكومي.', dEn: 'Pick a track and a time that suits your timezone in under a minute — your class is with Sheikh Mohamed El-Koumi.' }, { icon: Video, nAr: '٢', nEn: '2', tAr: 'قابل الشيخ محمد وحدّد مستواك', tEn: 'Meet Sheikh Mohamed, set your level', dAr: 'حصة فيديو مباشرة لتحديد مستواك ووضع خطة ورد يومية تناسب هدفك ووقتك.', dEn: 'A live video class to assess your level and set a daily wird plan for your goal and schedule.' }, { icon: TrendingUp, nAr: '٣', nEn: '3', tAr: 'تابع وردك ومراجعتك', tEn: 'Follow your wird & revision', dAr: 'ما حفظته، ما تراجعه، ومواعيد حصصك القادمة — كلها في لوحة واحدة واضحة.', dEn: 'What you memorized, what you revise, and your upcoming classes — all in one clear dashboard.' }] as step}
					{@const Icon = step.icon}
					<div
						class="relative rounded-[1.75rem] border border-gold/25 bg-card p-6 pt-8 text-center shadow-soft"
					>
						<span
							class="panel-deep font-display relative mx-auto flex h-16 w-16 items-center justify-center rounded-full text-2xl font-black text-gold ring-2 ring-gold/50"
						>
							{i18n.ar ? step.nAr : step.nEn}
							<span
								class="absolute -bottom-1 -end-1 flex h-7 w-7 items-center justify-center rounded-full bg-sand text-amber-700 ring-1 ring-gold/50 dark:text-amber-400"
							>
								<Icon class="h-4 w-4" />
							</span>
						</span>
						<h3 class="font-display mt-5 text-lg font-black">{i18n.ar ? step.tAr : step.tEn}</h3>
						<p class="mx-auto mt-1.5 max-w-xs text-sm leading-7 text-muted-foreground">
							{i18n.ar ? step.dAr : step.dEn}
						</p>
					</div>
				{/each}
			</div>
		</div>
	</section>

	<!-- Tracks as curriculum arch cards -->
	<section id="tracks" class="bg-sand/50 py-14 lg:py-20">
		<div class="mx-auto w-full max-w-7xl px-4 sm:px-6">
			<div class="text-center">
				<p class="text-sm font-black text-amber-700 dark:text-amber-400">
					{i18n.pick('المنهج', 'Curriculum')}
				</p>
				<h2 class="font-display mt-2 text-[clamp(1.6rem,5vw,2.4rem)] font-black">
					{i18n.pick('مسارات التعلّم', 'Learning tracks')}
				</h2>
				<p class="mx-auto mt-2 max-w-xl text-muted-foreground">
					{i18n.pick(
						'أربعة مسارات متدرجة، من تأسيس الحروف إلى إتقان التلاوة والحفظ.',
						'Four graded tracks, from letter foundations to mastered recitation and memorization.'
					)}
				</p>
				<div class="mx-auto mt-4 flex w-40 items-center gap-2" aria-hidden="true">
					<span class="ornament-line flex-1"></span>
					<span class="h-2 w-2 rotate-45 bg-gold"></span>
					<span class="ornament-line flex-1"></span>
				</div>
			</div>
			<div class="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
				{#each TRACKS as t, i}
					{@const Icon = trackIcons[i]}
					<article
						class="arch-card relative flex h-full flex-col overflow-hidden border border-gold/30 bg-card px-5 pb-5 pt-6 text-center shadow-soft transition duration-300 hover:-translate-y-0.5 hover:shadow-lift"
					>
						<div
							class="pattern-star-light pointer-events-none absolute inset-x-0 top-0 h-28 opacity-80"
							aria-hidden="true"
						></div>
						<span
							class="arch-top panel-deep relative mx-auto flex h-16 w-14 items-center justify-center text-gold ring-1 ring-gold/50"
						>
							<Icon class="h-7 w-7" />
						</span>
						<h3 class="font-display relative mt-4 text-lg font-black">{i18n.ar ? t.ar : t.en}</h3>
						<p class="relative mt-1 text-xs font-bold text-amber-700 dark:text-amber-400">
							{i18n.ar ? trackMeta[i].ar : trackMeta[i].en}
						</p>
						<div class="ornament-line relative mx-auto my-4 w-20" aria-hidden="true"></div>
						<p class="relative flex-1 text-sm leading-7 text-muted-foreground">
							{i18n.ar ? t.descAr : t.descEn}
						</p>
						<a
							href="/book?track={t.id}"
							class="font-display relative mt-5 flex min-h-11 w-full items-center justify-center gap-2 rounded-full border-2 border-primary/70 font-black text-primary transition hover:bg-primary hover:text-primary-foreground active:scale-[0.99]"
						>
							{i18n.pick('ابدأ هذا المسار', 'Start this track')}
							<ArrowLeft class="h-4 w-4 ltr:rotate-180" />
						</a>
					</article>
				{/each}
			</div>
			<p class="mt-8 text-center">
				<a
					href="/library"
					class="inline-flex min-h-11 items-center gap-2 font-bold text-primary underline decoration-gold decoration-2 underline-offset-8 transition hover:text-foreground"
				>
					<LibraryBig class="h-5 w-5 text-amber-700 dark:text-amber-400" />
					{i18n.pick('تصفّح المكتبة والمسارات كاملة', 'Browse the full library & tracks')}
				</a>
			</p>
		</div>
	</section>

	<!-- Daily wird preview -->
	<section class="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 lg:py-20">
		<div class="panel-deep relative overflow-hidden rounded-[2rem] shadow-lift">
			<div class="pattern-star pointer-events-none absolute inset-0 opacity-60" aria-hidden="true"></div>
			<div class="relative grid items-center gap-10 px-5 py-10 sm:px-10 lg:grid-cols-2 lg:py-14">
				<div class="min-w-0">
					<p
						class="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-white/5 px-3.5 py-1.5 text-[13px] font-bold text-gold"
					>
						<Sunrise class="h-4 w-4" />
						{i18n.pick('ورد اليوم', "Today's wird")}
					</p>
					<h2 class="font-display mt-4 text-[clamp(1.6rem,5vw,2.4rem)] font-black leading-snug">
						{i18n.pick('كل يوم تعرف بالضبط: ماذا تحفظ، وماذا تراجع', 'Every day you know exactly what to memorize and what to revise')}
					</h2>
					<p class="mt-3 max-w-lg leading-8 text-white/75">
						{i18n.pick(
							'الخطة تقسّم يومك إلى حفظ جديد ومراجعة قريبة وبعيدة وتسميع مع المعلّم، فلا يضيع ما حفظته ولا تتوقف عند أول تعثّر.',
							'Your plan splits the day into new memorization, near and far revision, and recitation with your teacher — so nothing you memorized is lost.'
						)}
					</p>
					<div class="mt-6 flex flex-col gap-3 min-[480px]:flex-row">
						<a
							href="/plan"
							class="gold-cta font-display flex min-h-12 items-center justify-center rounded-full px-6 font-black transition hover:brightness-105 active:scale-[0.98]"
						>
							{i18n.pick('اكتشف خطة الحفظ', 'Explore the memorization plan')}
						</a>
						<a
							href="/halaqat"
							class="font-display flex min-h-12 items-center justify-center gap-2 rounded-full border border-white/30 px-6 font-bold text-[var(--cream)] transition hover:border-gold/60 hover:bg-white/5 active:scale-[0.98]"
						>
							<Users class="h-4 w-4 text-gold" />
							{i18n.pick('الحلقات المباشرة', 'Live halaqat')}
						</a>
					</div>
				</div>
				<div
					class="relative rounded-[1.75rem] bg-[var(--cream)] px-5 py-5 text-[oklch(0.19_0.03_165)] shadow-lift ring-1 ring-gold/50 sm:px-6"
				>
					<div class="flex items-center justify-between gap-3">
						<h3 class="font-display font-black">{i18n.pick('ورد اليوم — مثال', "Today's wird — example")}</h3>
						<Badge variant="gold" class="border border-gold/40">
							{i18n.pick('عرض تجريبي', 'Demo preview')}
						</Badge>
					</div>
					<div class="ornament-line my-3" aria-hidden="true"></div>
					<ul class="grid gap-2">
						{#each wirdRows as row}
							<li
								class="flex min-h-12 items-center gap-3 rounded-2xl border border-gold/25 bg-white/70 px-3.5 py-2"
							>
								<span
									class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full {row.done
										? 'bg-primary text-primary-foreground'
										: 'border-2 border-gold/60 text-transparent'}"
									aria-hidden="true"
								>
									<Check class="h-4 w-4" strokeWidth={3} />
								</span>
								<span class="min-w-0">
									<span class="font-display block font-bold leading-6 {row.done ? 'opacity-60' : ''}">
										{i18n.ar ? row.ar : row.en}
									</span>
									<span class="block truncate text-xs text-[oklch(0.45_0.03_180)]">
										{i18n.ar ? row.detailAr : row.detailEn}
									</span>
								</span>
							</li>
						{/each}
					</ul>
					<div class="mt-4">
						<div class="flex items-center justify-between text-xs font-bold">
							<span>{i18n.pick('إنجاز اليوم', "Today's progress")}</span>
							<span dir="ltr">50%</span>
						</div>
						<div
							class="mt-2 h-2.5 overflow-hidden rounded-full bg-[oklch(0.9_0.03_95)]"
							role="progressbar"
							aria-valuenow="50"
							aria-valuemin="0"
							aria-valuemax="100"
							aria-label={i18n.pick('إنجاز اليوم', "Today's progress")}
						>
							<div
								class="h-full w-1/2 rounded-full bg-gradient-to-l from-[oklch(0.66_0.13_78)] to-[oklch(0.8_0.13_85)]"
							></div>
						</div>
					</div>
				</div>
			</div>
		</div>
	</section>

	<!-- Library & halaqat teasers -->
	<section class="mx-auto w-full max-w-7xl px-4 pb-14 sm:px-6 lg:pb-20">
		<div class="grid gap-4 md:grid-cols-2">
			<a
				href="/library"
				class="group relative block overflow-hidden rounded-[1.75rem] shadow-soft ring-1 ring-gold/30 transition hover:shadow-lift"
			>
				<img
					src="/img/library.webp"
					alt={i18n.pick('رفوف مكتبة مليئة بكتب التفسير والتجويد', 'Library shelves of tafsir and tajweed books')}
					width="1200"
					height="900"
					loading="lazy"
					class="h-64 w-full object-cover transition duration-500 group-hover:scale-[1.03] sm:h-72"
				/>
				<div
					class="absolute inset-0 bg-gradient-to-t from-[oklch(0.14_0.035_168/0.92)] via-[oklch(0.14_0.035_168/0.35)] to-transparent"
					aria-hidden="true"
				></div>
				<div class="absolute inset-x-0 bottom-0 px-5 pb-5 sm:px-6">
					<h3 class="font-display flex items-center gap-2 text-xl font-black text-[var(--cream)]">
						<LibraryBig class="h-5 w-5 text-gold" />
						{i18n.t('nav_library')}
					</h3>
					<p class="mt-1 max-w-md text-sm leading-6 text-white/75">
						{i18n.pick(
							'مناهج متدرجة ومصادر مرافقة لكل مسار، ترجع إليها بين الحصص.',
							'Graded curricula and companion resources for every track, between classes.'
						)}
					</p>
				</div>
			</a>
			<a
				href="/halaqat"
				class="group relative block overflow-hidden rounded-[1.75rem] shadow-soft ring-1 ring-gold/30 transition hover:shadow-lift"
			>
				<img
					src="/img/live-lesson.webp"
					alt={i18n.pick('طالب في حلقة مباشرة عبر مكالمة فيديو', 'A student in a live halaqa over video call')}
					width="1000"
					height="1250"
					loading="lazy"
					class="h-64 w-full object-cover transition duration-500 group-hover:scale-[1.03] sm:h-72"
				/>
				<div
					class="absolute inset-0 bg-gradient-to-t from-[oklch(0.14_0.035_168/0.92)] via-[oklch(0.14_0.035_168/0.35)] to-transparent"
					aria-hidden="true"
				></div>
				<div class="absolute inset-x-0 bottom-0 px-5 pb-5 sm:px-6">
					<h3 class="font-display flex items-center gap-2 text-xl font-black text-[var(--cream)]">
						<Users class="h-5 w-5 text-gold" />
						{i18n.t('nav_halaqat')}
					</h3>
					<p class="mt-1 max-w-md text-sm leading-6 text-white/75">
						{i18n.pick(
							'حلقات جماعية صغيرة وحصص فردية مباشرة، بمواعيد تناسب منطقتك الزمنية.',
							'Small group halaqat and live 1-on-1 classes, at times that fit your timezone.'
						)}
					</p>
				</div>
			</a>
		</div>
	</section>

	<!-- Teachers preview -->
	<section class="pattern-star-light relative">
		<div class="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 lg:py-20">
			<div class="flex flex-wrap items-end justify-between gap-4">
				<div class="min-w-0">
					<p class="text-sm font-black text-amber-700 dark:text-amber-400">
						{i18n.pick('معلّمك في نور', 'Your teacher at Noor')}
					</p>
					<h2 class="font-display mt-2 text-[clamp(1.6rem,5vw,2.4rem)] font-black">
						{i18n.pick('تعرّف على الشيخ محمد الكومي', 'Meet Sheikh Mohamed El-Koumi')}
					</h2>
					<p class="mt-1 text-muted-foreground">
						{i18n.pick('خريج كلية التربية بتفهنا الأشراف، جامعة الأزهر — يتابع كل طالب بنفسه، من أول ورد إلى إتمام الحفظ.', 'Graduate of the Faculty of Education in Tafahna Al-Ashraf, Al-Azhar University — he follows every student personally, from the first wird to completing memorization.')}
					</p>
				</div>
				<div class="flex flex-wrap gap-2">
					<Button href="/about" variant="outline" class="rounded-full">{i18n.t('nav_about')}</Button>
					<Button href="/teachers" variant="outline" class="rounded-full">
						{i18n.pick('صفحة الشيخ محمد', 'Sheikh Mohamed profile')}
					</Button>
				</div>
			</div>
			<div class="mx-auto mt-10 max-w-xl">
				{#each data.teachers.slice(0, 1) as teacher}<TeacherCard {teacher} />{/each}
			</div>
		</div>
	</section>

	<!-- Pricing preview -->
	<section id="pricing" class="bg-sand/50 py-14 lg:py-20">
		<div class="mx-auto w-full max-w-7xl px-4 sm:px-6">
			<div class="text-center">
				<p class="text-sm font-black text-amber-700 dark:text-amber-400">
					{i18n.pick('الاشتراك', 'Subscription')}
				</p>
				<h2 class="font-display mt-2 text-[clamp(1.6rem,5vw,2.4rem)] font-black">
					{i18n.pick('باقات شهرية واضحة', 'Clear monthly packages')}
				</h2>
				<p class="mx-auto mt-2 max-w-xl text-muted-foreground">
					{i18n.pick(
						'ابدأ بحصة تجريبية مجانية، ثم اختر عدد الحصص المناسب. كل الأسعار بالجنيه المصري.',
						'Start with a free trial, then pick your session count. All prices in Egyptian pounds (EGP).'
					)}
				</p>
				<div class="mx-auto mt-4 flex w-40 items-center gap-2" aria-hidden="true">
					<span class="ornament-line flex-1"></span>
					<span class="h-2 w-2 rotate-45 bg-gold"></span>
					<span class="ornament-line flex-1"></span>
				</div>
			</div>
			<div
				class="panel-deep mx-auto mt-8 flex w-fit rounded-full p-1 shadow-soft ring-1 ring-gold/40"
				role="tablist"
				aria-label="Mode"
			>
				<button
					type="button"
					onclick={() => (mode = 'individual')}
					role="tab"
					aria-selected={mode === 'individual'}
					class="font-display min-h-11 cursor-pointer rounded-full px-6 font-black transition {mode ===
					'individual'
						? 'gold-cta'
						: 'text-white/70 hover:text-white'}">{i18n.t('individual')}</button
				>
				<button
					type="button"
					onclick={() => (mode = 'group')}
					role="tab"
					aria-selected={mode === 'group'}
					class="font-display min-h-11 cursor-pointer rounded-full px-6 font-black transition {mode === 'group'
						? 'gold-cta'
						: 'text-white/70 hover:text-white'}">{i18n.t('group')}</button
				>
			</div>
			<div class="mt-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
				{#each shownPackages as pkg}<PackageCard {pkg} />{/each}
			</div>
			<p class="mt-8 text-center">
				<a
					href="/pricing"
					class="inline-flex min-h-11 items-center gap-2 font-bold text-primary underline decoration-gold decoration-2 underline-offset-8 transition hover:text-foreground"
				>
					{i18n.pick('قارن كل الباقات', 'Compare all packages')}
					<ArrowLeft class="h-4 w-4 ltr:rotate-180" />
				</a>
			</p>
		</div>
	</section>

	<!-- Testimonials (demo) -->
	<section class="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 lg:py-20">
		<div class="text-center">
			<h2 class="font-display text-[clamp(1.6rem,5vw,2.4rem)] font-black">
				{i18n.pick('ماذا يقول طلابنا؟', 'What students say')}
			</h2>
			<p class="mt-3">
				<Badge variant="gold" class="border border-gold/40">
					{i18n.pick('آراء تجريبية للعرض', 'Demo testimonials for illustration')}
				</Badge>
			</p>
		</div>
		<div class="mt-10 grid gap-4 md:grid-cols-3">
			{#each testimonials as t}
				<article
					class="arch-card relative overflow-hidden border border-gold/30 bg-card px-6 pb-6 pt-6 shadow-soft"
				>
					<div
						class="pattern-star-light pointer-events-none absolute inset-x-0 top-0 h-24 opacity-80"
						aria-hidden="true"
					></div>
					<div class="relative">
						<span class="font-ayah block text-center text-4xl leading-none text-gold" aria-hidden="true"
							>”</span
						>
						<div class="mt-2 flex justify-center gap-0.5 text-amber-500" aria-hidden="true">
							{#each Array(5) as _}<Star class="h-4 w-4 fill-current" />{/each}
						</div>
						<blockquote class="mt-3 text-center text-sm leading-7">
							{i18n.ar ? t.textAr : t.textEn}
						</blockquote>
						<div class="ornament-line mx-auto my-4 w-20" aria-hidden="true"></div>
						<p class="font-display text-center text-sm font-black">
							{i18n.ar ? t.nameAr : t.nameEn}
						</p>
					</div>
				</article>
			{/each}
		</div>
	</section>

	<!-- FAQ -->
	<section id="faq" class="mx-auto w-full max-w-3xl px-4 pb-4 sm:px-6">
		<div class="text-center">
			<h2 class="font-display text-[clamp(1.6rem,5vw,2.4rem)] font-black">{i18n.t('nav_faq')}</h2>
			<div class="mx-auto mt-4 flex w-40 items-center gap-2" aria-hidden="true">
				<span class="ornament-line flex-1"></span>
				<span class="h-2 w-2 rotate-45 bg-gold"></span>
				<span class="ornament-line flex-1"></span>
			</div>
		</div>
		<div class="mt-10 grid gap-3">
			{#each faqs as f, i}
				<div
					class="overflow-hidden rounded-2xl border bg-card shadow-soft {openFaq === i
						? 'border-gold/50'
						: 'border-gold/25'}"
				>
					<button
						type="button"
						onclick={() => (openFaq = openFaq === i ? -1 : i)}
						aria-expanded={openFaq === i}
						class="font-display flex min-h-14 w-full cursor-pointer items-center justify-between gap-3 px-5 py-3 text-start font-bold"
					>
						<span>{i18n.ar ? f.qAr : f.qEn}</span>
						<span
							class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sand text-amber-700 transition dark:text-amber-400 {openFaq ===
							i
								? 'rotate-180'
								: ''}"
						>
							<ChevronDown class="h-4 w-4" />
						</span>
					</button>
					{#if openFaq === i}
						<p class="px-5 pb-5 text-sm leading-7 text-muted-foreground">{i18n.ar ? f.aAr : f.aEn}</p>
					{/if}
				</div>
			{/each}
		</div>
	</section>

	<!-- Final CTA -->
	<section class="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 lg:py-20">
		<div class="panel-deep relative overflow-hidden rounded-[2rem] px-5 py-12 text-center shadow-lift sm:px-10 lg:py-16">
			<div class="pattern-star pointer-events-none absolute inset-0 opacity-60" aria-hidden="true"></div>
			<div class="relative">
				<p class="font-ayah text-[clamp(1.3rem,4.5vw,1.9rem)] leading-relaxed text-gold">
					﴿ إِنَّ هَٰذَا الْقُرْآنَ يَهْدِي لِلَّتِي هِيَ أَقْوَمُ ﴾
				</p>
				<h2 class="font-display mx-auto mt-5 max-w-2xl text-[clamp(1.6rem,5.5vw,2.6rem)] font-black leading-snug">
					{i18n.pick('ابدأ اليوم بحصة تجريبية مجانية', 'Start today with a free trial class')}
				</h2>
				<p class="mx-auto mt-3 max-w-lg leading-8 text-white/75">
					{i18n.pick(
						'٣٠ دقيقة مع الشيخ محمد الكومي، بدون أي التزام. اختر وقتك الآن وابدأ أول ورد.',
						'30 minutes with Sheikh Mohamed El-Koumi, no commitment. Pick your time now and start your first wird.'
					)}
				</p>
				<div class="mt-7 flex flex-col justify-center gap-3 min-[480px]:flex-row">
					<a
						href="/book?trial=1"
						class="gold-cta font-display flex min-h-[52px] items-center justify-center rounded-full px-7 text-base font-black transition hover:brightness-105 active:scale-[0.98]"
					>
						{i18n.t('nav_trial')}
					</a>
					<a
						href={SITE.whatsappLink}
						target="_blank"
						rel="noreferrer"
						class="font-display flex min-h-[52px] items-center justify-center gap-2 rounded-full border border-white/30 px-7 text-base font-bold text-[var(--cream)] transition hover:border-gold/60 hover:bg-white/5 active:scale-[0.98]"
					>
						<MessageCircle class="h-5 w-5 text-gold" />
						{i18n.pick('اسألنا على واتساب', 'Ask us on WhatsApp')}
					</a>
				</div>
			</div>
		</div>
	</section>
</main>
<Footer />
