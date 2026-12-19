<script lang="ts">
	import BookOpen from '@lucide/svelte/icons/book-open';
	import CalendarCheck from '@lucide/svelte/icons/calendar-check';
	import Video from '@lucide/svelte/icons/video';
	import TrendingUp from '@lucide/svelte/icons/trending-up';
	import Sparkles from '@lucide/svelte/icons/sparkles';
	import Mic from '@lucide/svelte/icons/mic';
	import Blocks from '@lucide/svelte/icons/blocks';
	import Globe from '@lucide/svelte/icons/globe';
	import Star from '@lucide/svelte/icons/star';
	import ShieldCheck from '@lucide/svelte/icons/shield-check';
	import Clock from '@lucide/svelte/icons/clock';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import Header from '#lib/components/Header.svelte';
	import Footer from '#lib/components/Footer.svelte';
	import TeacherCard from '#lib/components/TeacherCard.svelte';
	import PackageCard from '#lib/components/PackageCard.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import { TRACKS } from '#lib/config.ts';
	import { i18n } from '#lib/i18n.svelte.ts';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	const trackIcons = [BookOpen, Mic, Blocks, Globe];
	let mode = $state<'individual' | 'group'>('individual');
	const shownPackages = $derived(data.packages.filter((p) => p.mode === mode));
	let openFaq = $state(0);

	const faqs = [
		{ qAr: 'كيف تتم الحصة؟', qEn: 'How does a class work?', aAr: 'حصص مباشرة عبر مكالمة فيديو، مدتها ٤٥ دقيقة. يصلك رابط الحصة في لوحتك وتذكير قبل الموعد، وتتابع تقدمك بعد كل حصة.', aEn: 'Live video classes, 45 minutes each. Your join link appears in your dashboard with a reminder before class, and you track progress after every session.' },
		{ qAr: 'هل الحصة التجريبية مجانية فعلًا؟', qEn: 'Is the trial class really free?', aAr: 'نعم، حصة تجريبية مجانية مدتها ٣٠ دقيقة لتحديد مستواك والتعرف على المعلّم وطريقة التدريس قبل اختيار أي باقة.', aEn: 'Yes — a free 30-minute trial to assess your level and meet your teacher before choosing any package.' },
		{ qAr: 'ما الفرق بين الفردي والجماعي؟', qEn: '1-on-1 vs group?', aAr: 'الفردي خطة شخصية كاملة مع المعلّم. الجماعي مجموعة صغيرة حتى ٦ طلاب في نفس المسار والمستوى تقريبًا، بسعر أقل.', aEn: '1-on-1 is a fully personal plan. Group classes are small (up to 6 students) in the same track at a similar level, for less.' },
		{ qAr: 'هل أستطيع تغيير موعد الحصة؟', qEn: 'Can I reschedule?', aAr: 'نعم، من لوحتك يمكنك إعادة جدولة أو إلغاء أي حصة قادمة قبل موعدها، ويعود رصيد الحصة إلى باقتك عند الإلغاء.', aEn: 'Yes — reschedule or cancel any upcoming class from your dashboard before it starts; cancelling returns the session to your package balance.' },
		{ qAr: 'بأي لغات يتم التدريس؟', qEn: 'Which languages do teachers speak?', aAr: 'معلّمونا يدرّسون بالعربية، وكثير منهم بالإنجليزية أيضًا، وبعضهم بالفرنسية أو الأردية. يمكنك تصفية المعلّمين حسب اللغة.', aEn: 'Our teachers teach in Arabic, many also in English, and some in French or Urdu. Filter the directory by language.' },
		{ qAr: 'كيف أدفع؟', qEn: 'How do I pay?', aAr: 'الباقات شهرية بالدولار مع ما يعادلها تقريبًا بالجنيه المصري. تواصل معنا عبر واتساب لإتمام الدفع وتفعيل باقتك.', aEn: 'Monthly packages in USD with an approximate EGP equivalent. Message us on WhatsApp to complete payment and activate your package.' }
	];
	const testimonials = [
		{ nameAr: 'أم آدم — القاهرة', nameEn: 'Umm Adam — Cairo', textAr: 'ابني كان يرفض الحفظ، وبعد شهرين مع القاعدة النورانية صار يقرأ بنفسه ويطلب الحصة.', textEn: 'My son used to resist memorizing; after two months of Noorani Qaida he reads by himself and asks for class.' },
		{ nameAr: 'خالد — الرياض', nameEn: 'Khalid — Riyadh', textAr: 'خطة الحفظ المرنة ناسبت دوامي، والمتابعة الأسبوعية خلّت المراجعة ثابتة ما بتتقطعش.', textEn: 'The flexible memorization plan fits my work, and weekly follow-up keeps my revision consistent.' },
		{ nameAr: 'Sarah — London', nameEn: 'Sarah — London', textAr: 'بدأت العربية من الصفر، والآن أقرأ السور القصيرة وأفهم معانيها. المعلّمة صبورة جدًا.', textEn: 'I started Arabic from zero and now read short surahs and understand them. My teacher is so patient.' }
	];
</script>

<svelte:head><title>{i18n.pick('نور | تعلّم القرآن الكريم أونلاين', 'Noor | Learn the Quran Online')}</title></svelte:head>
<Header user={data.user} role={data.role} />

<main>
	<!-- Hero -->
	<section class="mesh-bg geo-pattern-light relative overflow-hidden">
		<div class="mx-auto grid w-full max-w-7xl items-center gap-10 px-4 pb-16 pt-12 sm:px-6 lg:grid-cols-2 lg:pb-24 lg:pt-20">
			<div class="animate-fade-up min-w-0">
				<Badge variant="gold" class="mb-4"><Sparkles class="h-3.5 w-3.5" />{i18n.pick('حصص مباشرة · فردي وجماعي · من أي مكان', 'Live classes · 1-on-1 & group · from anywhere')}</Badge>
				<h1 class="font-display text-[clamp(2rem,7vw,3.6rem)] font-black leading-[1.25]">
					{i18n.pick('تعلّم القرآن الكريم', 'Learn the Quran')}
					<span class="text-gradient block">{i18n.pick('بنورٍ يهدي خطواتك', 'with light guiding your steps')}</span>
				</h1>
				<p class="mt-4 max-w-xl text-base leading-8 text-muted-foreground sm:text-lg">
					{i18n.pick('حصص مباشرة مع معلّمين متخصصين في الحفظ والتلاوة والتجويد والقاعدة النورانية والعربية لغير الناطقين — بخطة تناسب مستواك ووقتك، ومتابعة حقيقية لتقدمك.', 'Live classes with specialist teachers in memorization, recitation & tajweed, Noorani Qaida and Arabic for non-natives — a plan that fits your level and schedule, with real progress tracking.')}
				</p>
				<div class="mt-7 flex flex-col gap-3 min-[480px]:flex-row">
					<Button href="/book?trial=1" size="lg" variant="gold" class="w-full min-[480px]:w-auto">{i18n.t('nav_trial')}</Button>
					<Button href="/teachers" size="lg" variant="outline" class="w-full min-[480px]:w-auto">{i18n.pick('تعرّف على المعلّمين', 'Meet the teachers')}</Button>
				</div>
				<ul class="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
					<li class="flex items-center gap-1.5"><ShieldCheck class="h-4 w-4 text-primary" />{i18n.pick('تجربة مجانية بدون التزام', 'Free trial, no commitment')}</li>
					<li class="flex items-center gap-1.5"><Clock class="h-4 w-4 text-primary" />{i18n.pick('مواعيد مرنة لكل المناطق الزمنية', 'Flexible times for every timezone')}</li>
					<li class="flex items-center gap-1.5"><Star class="h-4 w-4 fill-amber-500 text-amber-500" />4.9 {i18n.pick('متوسط تقييم المعلّمين (تجريبي)', 'average teacher rating (demo)')}</li>
				</ul>
			</div>
			<div class="relative min-w-0">
				<div class="brand-panel relative overflow-hidden rounded-[2rem] p-6 shadow-lift sm:p-8">
					<div class="geo-pattern absolute inset-0"></div>
					<div class="relative">
						<p class="font-display text-center text-[clamp(1.4rem,5vw,2rem)] font-bold leading-[2]">
							﴿ خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ ﴾
						</p>
						<div class="mt-6 grid gap-3">
							{#each TRACKS as t, i}
								{@const Icon = trackIcons[i]}
								<a href="/book?track={t.id}" class="flex min-h-14 items-center gap-3 rounded-2xl bg-white/10 px-4 py-3 backdrop-blur transition hover:bg-white/20">
									<span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold/25 text-gold"><Icon class="h-5 w-5" /></span>
									<span class="min-w-0">
										<span class="block font-display font-bold leading-6">{i18n.ar ? t.ar : t.en}</span>
										<span class="block truncate text-xs text-white/70">{i18n.ar ? t.descAr : t.descEn}</span>
									</span>
								</a>
							{/each}
						</div>
					</div>
				</div>
			</div>
		</div>
	</section>

	<!-- How it works -->
	<section class="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6">
		<h2 class="text-center font-display text-[clamp(1.6rem,5vw,2.4rem)] font-black">{i18n.pick('كيف تبدأ؟', 'How it works')}</h2>
		<p class="mx-auto mt-2 max-w-xl text-center text-muted-foreground">{i18n.pick('ثلاث خطوات بسيطة وتكون في أول حصة.', 'Three simple steps to your first class.')}</p>
		<div class="mt-10 grid gap-4 md:grid-cols-3">
			{#each [
				{ icon: CalendarCheck, tAr: '١. احجز حصتك التجريبية', tEn: '1. Book your free trial', dAr: 'اختر المسار والمعلّم والوقت المناسب لمنطقتك الزمنية في أقل من دقيقة.', dEn: 'Pick a track, teacher and a time that suits your timezone in under a minute.' },
				{ icon: Video, tAr: '٢. قابل معلّمك مباشرة', tEn: '2. Meet your teacher live', dAr: 'حصة فيديو مباشرة لتحديد مستواك ووضع خطة تعلّم تناسب هدفك.', dEn: 'A live video class to assess your level and set a learning plan for your goal.' },
				{ icon: TrendingUp, tAr: '٣. تابع تقدمك حصة بعد حصة', tEn: '3. Track progress class by class', dAr: 'رصيد باقتك، مواعيدك القادمة، وما حفظته من سور وآيات — كلها في لوحة واحدة.', dEn: 'Package balance, upcoming classes, and the surahs and ayahs you have memorized — all in one dashboard.' }
			] as step}
				{@const Icon = step.icon}
				<div class="rounded-3xl border bg-card p-6 shadow-soft">
					<span class="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent text-accent-foreground"><Icon class="h-6 w-6" /></span>
					<h3 class="mt-4 font-display text-lg font-bold">{i18n.ar ? step.tAr : step.tEn}</h3>
					<p class="mt-1.5 text-sm leading-7 text-muted-foreground">{i18n.ar ? step.dAr : step.dEn}</p>
				</div>
			{/each}
		</div>
	</section>

	<!-- Tracks -->
	<section id="tracks" class="geo-pattern-light bg-secondary/40 py-14">
		<div class="mx-auto w-full max-w-7xl px-4 sm:px-6">
			<h2 class="text-center font-display text-[clamp(1.6rem,5vw,2.4rem)] font-black">{i18n.pick('مسارات التعلّم', 'Learning tracks')}</h2>
			<div class="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
				{#each TRACKS as t, i}
					{@const Icon = trackIcons[i]}
					<div class="flex h-full flex-col rounded-3xl border bg-card p-6 shadow-soft">
						<span class="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary"><Icon class="h-6 w-6" /></span>
						<h3 class="mt-4 font-display text-lg font-bold">{i18n.ar ? t.ar : t.en}</h3>
						<p class="mt-1.5 flex-1 text-sm leading-7 text-muted-foreground">{i18n.ar ? t.descAr : t.descEn}</p>
						<Button href="/book?track={t.id}" variant="outline" class="mt-4 w-full">{i18n.t('book_now')}</Button>
					</div>
				{/each}
			</div>
		</div>
	</section>

	<!-- Teachers preview -->
	<section class="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6">
		<div class="flex flex-wrap items-end justify-between gap-3">
			<div>
				<h2 class="font-display text-[clamp(1.6rem,5vw,2.4rem)] font-black">{i18n.pick('معلّمون يرافقونك في الرحلة', 'Teachers who walk with you')}</h2>
				<p class="mt-1 text-muted-foreground">{i18n.pick('اختر معلّمك حسب المسار واللغة والمواعيد.', 'Choose by track, language and availability.')}</p>
			</div>
			<Button href="/teachers" variant="outline">{i18n.pick('كل المعلّمين', 'All teachers')}</Button>
		</div>
		<div class="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
			{#each data.teachers.slice(0, 3) as teacher}<TeacherCard {teacher} />{/each}
		</div>
	</section>

	<!-- Pricing -->
	<section id="pricing" class="geo-pattern-light bg-secondary/40 py-14">
		<div class="mx-auto w-full max-w-7xl px-4 sm:px-6">
			<h2 class="text-center font-display text-[clamp(1.6rem,5vw,2.4rem)] font-black">{i18n.pick('باقات شهرية واضحة', 'Clear monthly packages')}</h2>
			<p class="mx-auto mt-2 max-w-xl text-center text-muted-foreground">
				{i18n.pick('ابدأ بحصة تجريبية مجانية، ثم اختر عدد الحصص المناسب. الأسعار بالدولار مع ما يعادلها تقريبًا بالجنيه.', 'Start with a free trial, then pick your session count. Prices in USD with approximate EGP equivalents.')}
			</p>
			<div class="mx-auto mt-7 flex w-fit rounded-full border bg-card p-1 shadow-soft" role="tablist" aria-label="Mode">
				<button type="button" onclick={() => (mode = 'individual')} class="min-h-11 cursor-pointer rounded-full px-5 font-bold transition {mode === 'individual' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'}">{i18n.t('individual')}</button>
				<button type="button" onclick={() => (mode = 'group')} class="min-h-11 cursor-pointer rounded-full px-5 font-bold transition {mode === 'group' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'}">{i18n.t('group')}</button>
			</div>
			<div class="mt-10 grid gap-4 pt-2 sm:grid-cols-2 xl:grid-cols-4">
				{#each shownPackages as pkg}<PackageCard {pkg} />{/each}
			</div>
		</div>
	</section>

	<!-- Testimonials (demo) -->
	<section class="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6">
		<h2 class="text-center font-display text-[clamp(1.6rem,5vw,2.4rem)] font-black">{i18n.pick('ماذا يقول طلابنا؟', 'What students say')}</h2>
		<p class="mt-2 text-center"><Badge variant="gold">{i18n.pick('آراء تجريبية للعرض', 'Demo testimonials for illustration')}</Badge></p>
		<div class="mt-8 grid gap-4 md:grid-cols-3">
			{#each testimonials as t}
				<figure class="rounded-3xl border bg-card p-6 shadow-soft">
					<div class="flex gap-0.5 text-amber-500" aria-hidden="true">
						{#each Array(5) as _}<Star class="h-4 w-4 fill-current" />{/each}
					</div>
					<blockquote class="mt-3 text-sm leading-7">{i18n.ar ? t.textAr : t.textEn}</blockquote>
					<figcaption class="mt-4 font-display text-sm font-bold">{i18n.ar ? t.nameAr : t.nameEn}</figcaption>
				</figure>
			{/each}
		</div>
	</section>

	<!-- FAQ -->
	<section id="faq" class="mx-auto w-full max-w-3xl px-4 pb-4 sm:px-6">
		<h2 class="text-center font-display text-[clamp(1.6rem,5vw,2.4rem)] font-black">{i18n.t('nav_faq')}</h2>
		<div class="mt-8 grid gap-3">
			{#each faqs as f, i}
				<div class="rounded-2xl border bg-card shadow-soft">
					<button type="button" onclick={() => (openFaq = openFaq === i ? -1 : i)} aria-expanded={openFaq === i}
						class="flex min-h-14 w-full cursor-pointer items-center justify-between gap-3 px-5 py-3 text-start font-display font-bold">
						<span>{i18n.ar ? f.qAr : f.qEn}</span>
						<ChevronDown class="h-5 w-5 shrink-0 text-primary transition {openFaq === i ? 'rotate-180' : ''}" />
					</button>
					{#if openFaq === i}
						<p class="px-5 pb-5 text-sm leading-7 text-muted-foreground">{i18n.ar ? f.aAr : f.aEn}</p>
					{/if}
				</div>
			{/each}
		</div>
	</section>

	<!-- CTA -->
	<section class="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6">
		<div class="brand-panel relative overflow-hidden rounded-[2rem] px-5 py-12 text-center shadow-lift sm:px-10">
			<div class="geo-pattern absolute inset-0"></div>
			<div class="relative">
				<h2 class="font-display text-[clamp(1.6rem,5.5vw,2.6rem)] font-black leading-snug">{i18n.pick('ابدأ اليوم بحصة تجريبية مجانية', 'Start today with a free trial class')}</h2>
				<p class="mx-auto mt-3 max-w-lg text-white/80">{i18n.pick('٣٠ دقيقة مع معلّم متخصص، بدون أي التزام. اختر وقتك الآن.', '30 minutes with a specialist teacher, no commitment. Pick your time now.')}</p>
				<Button href="/book?trial=1" size="lg" variant="gold" class="mt-7 w-full min-[480px]:w-auto">{i18n.t('nav_trial')}</Button>
			</div>
		</div>
	</section>
</main>
<Footer />
