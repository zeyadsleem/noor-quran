<script lang="ts">
	import Check from '@lucide/svelte/icons/check';
	import Sunrise from '@lucide/svelte/icons/sunrise';
	import Repeat from '@lucide/svelte/icons/repeat';
	import Sprout from '@lucide/svelte/icons/sprout';
	import BookOpen from '@lucide/svelte/icons/book-open';
	import CalendarDays from '@lucide/svelte/icons/calendar-days';
	import Header from '#lib/components/Header.svelte';
	import Footer from '#lib/components/Footer.svelte';
	import { i18n } from '#lib/i18n.svelte.ts';
	import type { PageData } from './$types';
	let { data }: { data: PageData } = $props();

	type Pair = readonly [string, string];
	const stages: { icon: typeof Sprout; num: string; title: Pair; desc: Pair; meta: Pair; items: Pair[] }[] = [
		{
			icon: Sprout, num: '٠١',
			title: ['التأسيس والتلقين', 'Foundations & talqeen'],
			desc: ['نبدأ من حيث أنت: قراءة صحيحة ومخارج سليمة قبل أن نُسرع في الحفظ، حتى يُبنى الحفظ على تلاوة متقنة من أول يوم.', 'We start where you are: correct reading and sound articulation before speeding up, so memorization is built on solid recitation from day one.'],
			meta: ['جزء عمّ وقصار السور', 'Juz Amma & short surahs'],
			items: [
				['تصحيح مخارج الحروف وصفاتها أثناء القراءة', 'Correcting articulation points as you read'],
				['حفظ قصار السور بالتسميع اليومي القصير', 'Short surahs with brief daily recitation'],
				['تحديد مقدار وردك المناسب لوقتك ومستواك', 'Setting a daily portion that fits your time and level']
			]
		},
		{
			icon: Sunrise, num: '٠٢',
			title: ['الورد اليومي', 'The daily wird'],
			desc: ['ورد جديد ثابت كل يوم — نصف صفحة أو صفحة أو أكثر — تحفظه وتربط آياته، ثم تُسمّعه على معلّمك في الحصة المباشرة.', 'A steady new portion every day — half a page, a page or more — memorized and linked verse to verse, then recited to your teacher live.'],
			meta: ['صفحة يوميًا في المتوسط', 'About a page a day'],
			items: [
				['حفظ الورد الجديد بربط أوائل الآيات بأواخرها', 'Linking the start of each verse to the end of the last'],
				['تسميع الورد على المعلّم وتصحيح مواضع التردد', 'Reciting to the teacher and fixing hesitation spots'],
				['مراجعة ورد الأمس قبل ورد اليوم دائمًا', 'Yesterday’s portion revised before today’s, always']
			]
		},
		{
			icon: Repeat, num: '٠٣',
			title: ['التثبيت والمراجعة', 'Consolidation & revision'],
			desc: ['الحفظ بلا مراجعة يذوب؛ لذلك ترافقك مراجعة قريبة وبعيدة وسردٌ دوري لكل جزء حتى يثبت المحفوظ كأنه يُقرأ من المصحف.', 'Memorization without revision fades, so near and far revision plus periodic full-juz recitation keep it firm, as if reading from the mushaf.'],
			meta: ['سرد جزء كامل دوريًا', 'Periodic full-juz recitation'],
			items: [
				['مراجعة قريبة: آخر خمس صفحات كل يوم', 'Near revision: the last five pages daily'],
				['مراجعة بعيدة: أجزاء سابقة بجدول أسبوعي', 'Far revision: earlier ajza on a weekly cycle'],
				['سرد الجزء كاملًا على المعلّم عند إتمامه', 'Reciting the whole juz to the teacher on completion']
			]
		}
	];

	const outcomes: Pair[] = [
		['تلاوة صحيحة بمخارج سليمة وأحكام تجويد مطبَّقة عمليًا', 'Correct recitation with sound articulation and applied tajweed'],
		['حفظ ثابت لا يتفلّت، بمراجعة قريبة وبعيدة منظمة', 'Firm memorization that does not slip, kept by organized revision'],
		['قدرة على سرد الجزء كاملًا دون توقف أو تردد', 'Reciting a full juz without stopping or hesitating'],
		['ربط متشابهات الآيات والتمييز بين مواضعها', 'Distinguishing similar verses and where each belongs'],
		['عادة ورد يومي تستمر معك بعد إتمام الحفظ', 'A daily wird habit that stays after you finish'],
		['متابعة مكتوبة لما أتممته ومواضع تحتاج تثبيتًا', 'A written record of progress and spots needing work']
	];

	const week: { day: Pair; wird: Pair; revision: Pair; note: Pair }[] = [
		{ day: ['السبت', 'Saturday'], wird: ['صفحة جديدة', 'New page'], revision: ['آخر ٥ صفحات', 'Last 5 pages'], note: ['تسميع على المعلّم', 'Recite to teacher'] },
		{ day: ['الأحد', 'Sunday'], wird: ['صفحة جديدة', 'New page'], revision: ['آخر ٥ صفحات', 'Last 5 pages'], note: ['ربط الآيات المتشابهة', 'Link similar verses'] },
		{ day: ['الاثنين', 'Monday'], wird: ['صفحة جديدة', 'New page'], revision: ['جزء سابق', 'An earlier juz'], note: ['تسميع على المعلّم', 'Recite to teacher'] },
		{ day: ['الثلاثاء', 'Tuesday'], wird: ['صفحة جديدة', 'New page'], revision: ['آخر ٥ صفحات', 'Last 5 pages'], note: ['تصحيح التجويد', 'Tajweed correction'] },
		{ day: ['الأربعاء', 'Wednesday'], wird: ['صفحة جديدة', 'New page'], revision: ['جزء سابق', 'An earlier juz'], note: ['تسميع على المعلّم', 'Recite to teacher'] },
		{ day: ['الخميس', 'Thursday'], wird: ['صفحة جديدة', 'New page'], revision: ['ورد الأسبوع كاملًا', 'The whole week’s wird'], note: ['تثبيت مواضع التردد', 'Fix hesitation spots'] },
		{ day: ['الجمعة', 'Friday'], wird: ['لا ورد جديد', 'No new wird'], revision: ['سرد ومراجعة أسبوعية', 'Weekly recitation & review'], note: ['يوم التثبيت والراحة', 'Consolidation & rest'] }
	];

	const paces: { amount: Pair; time: Pair; who: Pair }[] = [
		{ amount: ['نصف صفحة يوميًا', 'Half a page a day'], time: ['نحو ٣ سنوات ونصف', 'About 3.5 years'], who: ['للمشغولين والأطفال الصغار', 'For busy adults and young children'] },
		{ amount: ['صفحة يوميًا', 'A page a day'], time: ['نحو ٢٠ شهرًا', 'About 20 months'], who: ['الإيقاع الأشهر والأثبت', 'The most common, steadiest pace'] },
		{ amount: ['صفحتان يوميًا', 'Two pages a day'], time: ['نحو عام واحد', 'About one year'], who: ['لمن تفرّغ ويراجع بجدية', 'For those with time and serious revision'] }
	];
</script>

<svelte:head><title>{i18n.pick('خطة الحفظ | نور', 'Memorization plan | Noor')}</title></svelte:head>
<Header user={data.user} role={data.role} />

<main>
	<!-- Deep hero -->
	<section class="panel-deep relative overflow-hidden">
		<div class="pattern-star absolute inset-0" aria-hidden="true"></div>
		<div class="relative mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:py-20">
			<div class="min-w-0">
				<p class="font-display text-sm font-bold text-gold-grad">{i18n.pick('خطة الحفظ في نور', 'The Noor memorization plan')}</p>
				<h1 class="mt-3 font-display text-[clamp(2rem,7vw,3.6rem)] font-black leading-[1.25]">
					{i18n.pick('من أول صفحة', 'From the first page')}<br />
					<span class="text-gold-grad">{i18n.pick('إلى ثلاثين جزءًا', 'to thirty ajza')}</span>
				</h1>
				<div class="ornament-line mt-6 w-44"></div>
				<p class="font-ayah mt-6 text-[clamp(1.35rem,4.5vw,1.9rem)] leading-[2]">
					﴿وَلَقَدْ يَسَّرْنَا الْقُرْآنَ لِلذِّكْرِ فَهَلْ مِن مُّدَّكِرٍ﴾
					<span class="text-base text-amber-200/90">{i18n.pick('[القمر: ١٧]', '[Al-Qamar: 17]')}</span>
				</p>
				<p class="mt-4 max-w-xl text-[oklch(0.9_0.02_110)]">
					{i18n.pick('خطة متدرجة بورد يومي ومراجعة لا تنقطع، يتابعها معك معلّم ثابت في حصص مباشرة حتى تُتمّ الحفظ ثابتًا متقنًا.', 'A gradual plan with a daily wird and unbroken revision, followed by a consistent teacher in live sessions until your memorization is complete and firm.')}
				</p>
				<div class="mt-8 flex flex-wrap gap-3">
					<a href="/book?trial=1" class="gold-cta inline-flex min-h-12 items-center rounded-full px-7 font-display font-black">{i18n.t('nav_trial')}</a>
					<a href="/pricing" class="inline-flex min-h-12 items-center rounded-full border border-amber-100/40 px-7 font-display font-bold text-amber-50 transition hover:bg-white/10">{i18n.pick('اطّلع على الباقات', 'See packages')}</a>
				</div>
			</div>
			<div class="min-w-0">
				<img src="/img/hero-mushaf.webp" width="1600" height="900" alt={i18n.pick('مصحف مفتوح على رحل خشبي', 'An open mushaf on a wooden rehal')} class="arch-card aspect-[4/3] w-full border border-amber-100/25 object-cover object-center shadow-lift lg:aspect-[5/4]" />
				<div class="mt-5 grid grid-cols-3 gap-3 text-center">
					{#each [['٣٠', '30', 'جزءًا كاملًا', 'full ajza'], ['ورد', 'Daily', 'جديد كل يوم', 'new wird daily'], ['سرد', 'Recitation', 'دوري لكل جزء', 'of every juz']] as s}
						<div class="rounded-2xl border border-amber-100/20 bg-white/5 px-2 py-3">
							<p class="font-display text-lg font-black text-gold-grad">{i18n.pick(s[0], s[1])}</p>
							<p class="text-xs text-[oklch(0.88_0.02_110)]">{i18n.pick(s[2], s[3])}</p>
						</div>
					{/each}
				</div>
			</div>
		</div>
	</section>

	<!-- Stages as lesson rows -->
	<section class="pattern-star-light">
		<div class="mx-auto w-full max-w-5xl px-4 py-14 sm:px-6 lg:py-20">
			<p class="text-center font-display text-sm font-bold text-primary">{i18n.pick('مراحل الخطة', 'Plan stages')}</p>
			<h2 class="mt-2 text-center font-display text-[clamp(1.6rem,5vw,2.4rem)] font-black">{i18n.pick('ثلاث مراحل ترافقك حتى الإتمام', 'Three stages that carry you to completion')}</h2>
			<div class="ornament-line mx-auto mt-5 w-44"></div>

			<div class="relative mt-12 grid grid-cols-1 gap-6">
				<div class="absolute bottom-6 start-[27px] top-6 hidden w-px bg-gradient-to-b from-transparent via-gold/60 to-transparent sm:block" aria-hidden="true"></div>
				{#each stages as stage}
					<article class="relative flex gap-4 sm:gap-6">
						<div class="panel-deep relative z-10 flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-full border border-gold/50">
							<stage.icon class="h-5 w-5 text-amber-200" />
							<span class="font-display text-[10px] font-black leading-none text-amber-100">{stage.num}</span>
						</div>
						<div class="min-w-0 flex-1 rounded-3xl border bg-card p-5 shadow-soft sm:p-7">
							<div class="flex flex-wrap items-center gap-x-3 gap-y-2">
								<h3 class="font-display text-xl font-black">{i18n.pick(...stage.title)}</h3>
								<span class="rounded-full bg-sand px-3 py-1 text-xs font-bold text-amber-900 dark:text-amber-200">{i18n.pick(...stage.meta)}</span>
							</div>
							<p class="mt-2 text-muted-foreground">{i18n.pick(...stage.desc)}</p>
							<ul class="mt-4 grid grid-cols-1 gap-2 border-t border-dashed pt-4 sm:grid-cols-3">
								{#each stage.items as item}
									<li class="flex items-start gap-2 text-sm"><Check class="mt-1 h-4 w-4 shrink-0 text-primary" /><span>{i18n.pick(...item)}</span></li>
								{/each}
							</ul>
						</div>
					</article>
				{/each}
			</div>

			<!-- Pace -->
			<h3 class="mt-16 text-center font-display text-[clamp(1.3rem,4vw,1.8rem)] font-black">{i18n.pick('اختر إيقاعك — والمدد تقريبية مع المراجعة', 'Choose your pace — durations are approximate, revision included')}</h3>
			<div class="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-3">
				{#each paces as pace, i}
					<article class="arch-top border bg-card px-5 pb-6 pt-6 text-center shadow-soft {i === 1 ? 'border-gold/70 ring-2 ring-gold/30' : ''}">
						<BookOpen class="mx-auto h-6 w-6 text-primary" />
						<p class="mt-3 font-display text-lg font-black">{i18n.pick(...pace.amount)}</p>
						<p class="mt-1 font-display font-bold text-gold-grad">{i18n.pick(...pace.time)}</p>
						<p class="mt-2 text-sm text-muted-foreground">{i18n.pick(...pace.who)}</p>
					</article>
				{/each}
			</div>
		</div>
	</section>

	<!-- Outcomes -->
	<section class="mx-auto w-full max-w-7xl px-4 pb-14 sm:px-6 lg:pb-20">
		<div class="panel-deep relative overflow-hidden rounded-[2rem] px-5 py-10 sm:px-10">
			<div class="pattern-star absolute inset-0" aria-hidden="true"></div>
			<div class="relative">
				<h2 class="font-display text-[clamp(1.5rem,5vw,2.2rem)] font-black">{i18n.pick('ما ستتقنه في نهاية الخطة', 'What you will master by the end')}</h2>
				<div class="ornament-line mt-4 w-36"></div>
				<ul class="mt-8 grid grid-cols-1 gap-x-8 gap-y-4 md:grid-cols-2">
					{#each outcomes as o}
						<li class="flex items-start gap-3">
							<span class="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gold/20 text-amber-200"><Check class="h-4 w-4" /></span>
							<span class="text-[oklch(0.93_0.015_110)]">{i18n.pick(...o)}</span>
						</li>
					{/each}
				</ul>
			</div>
		</div>
	</section>

	<!-- Weekly table -->
	<section class="mx-auto w-full max-w-5xl px-4 pb-14 sm:px-6 lg:pb-20">
		<p class="flex items-center justify-center gap-2 text-center font-display text-sm font-bold text-primary"><CalendarDays class="h-4 w-4" />{i18n.pick('جدولك الأسبوعي', 'Your weekly schedule')}</p>
		<h2 class="mt-2 text-center font-display text-[clamp(1.6rem,5vw,2.4rem)] font-black">{i18n.pick('أسبوع نموذجي في الخطة', 'A model week in the plan')}</h2>
		<p class="mx-auto mt-3 max-w-2xl text-center text-muted-foreground">{i18n.pick('مثال بإيقاع صفحة يوميًا؛ يُكيِّف معلّمك الورد والمراجعة حسب مستواك ووقتك ومواعيد حصصك.', 'An example at a page a day; your teacher adapts the wird and revision to your level, time and class schedule.')}</p>

		<div class="mt-8 overflow-x-auto rounded-3xl border bg-card shadow-soft">
			<table class="w-full min-w-[600px] border-collapse text-start text-sm">
				<thead>
					<tr class="panel-deep text-start">
						<th class="px-4 py-3.5 font-display font-black">{i18n.pick('اليوم', 'Day')}</th>
						<th class="px-4 py-3.5 font-display font-black">{i18n.pick('الورد الجديد', 'New wird')}</th>
						<th class="px-4 py-3.5 font-display font-black">{i18n.pick('المراجعة', 'Revision')}</th>
						<th class="px-4 py-3.5 font-display font-black">{i18n.pick('في الحصة', 'In class')}</th>
					</tr>
				</thead>
				<tbody>
					{#each week as row, i}
						<tr class="{i % 2 ? 'bg-sand/40 dark:bg-white/5' : ''} {i === 6 ? 'font-bold' : ''}">
							<td class="whitespace-nowrap px-4 py-3 font-display font-bold">{i18n.pick(...row.day)}</td>
							<td class="px-4 py-3">{i18n.pick(...row.wird)}</td>
							<td class="px-4 py-3">{i18n.pick(...row.revision)}</td>
							<td class="px-4 py-3 text-muted-foreground">{i18n.pick(...row.note)}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</section>

	<!-- Price / CTA card -->
	<section class="mx-auto w-full max-w-5xl px-4 pb-16 sm:px-6 lg:pb-24">
		<div class="relative overflow-hidden rounded-[2rem] border border-gold/60 bg-card shadow-lift">
			<div class="pattern-star-light absolute inset-0" aria-hidden="true"></div>
			<div class="relative grid grid-cols-1 items-center gap-6 px-6 py-10 sm:px-10 md:grid-cols-[1fr_auto]">
				<div class="min-w-0">
					<p class="font-display text-sm font-bold text-primary">{i18n.pick('ابدأ اليوم', 'Start today')}</p>
					<h2 class="mt-1 font-display text-[clamp(1.4rem,4.5vw,2rem)] font-black">{i18n.pick('حصتك التجريبية الأولى مجانية', 'Your first trial class is free')}</h2>
					<p class="mt-2 max-w-xl text-muted-foreground">
						{i18n.pick('حصة تجريبية ٣٠ دقيقة نحدد فيها مستواك ومقدار وردك، ثم تختار باقتك: حصص فردية مباشرة ٤٥ دقيقة مع الشيخ محمد الكومي من ١١٠ جنيهات للحصة.', 'A 30-minute trial to assess your level and set your wird, then choose your package: live 45-minute 1-on-1 sessions with Sheikh Mohamed El-Koumi from 110 EGP per session.')}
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
