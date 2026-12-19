<script lang="ts">
	import Video from '@lucide/svelte/icons/video';
	import Mic from '@lucide/svelte/icons/mic';
	import Ear from '@lucide/svelte/icons/ear';
	import CalendarCheck from '@lucide/svelte/icons/calendar-check';
	import Users from '@lucide/svelte/icons/users';
	import Clock from '@lucide/svelte/icons/clock';
	import Check from '@lucide/svelte/icons/check';
	import Header from '#lib/components/Header.svelte';
	import Footer from '#lib/components/Footer.svelte';
	import { i18n } from '#lib/i18n.svelte.ts';
	import type { PageData } from './$types';
	let { data }: { data: PageData } = $props();

	type Pair = readonly [string, string];
	const schedule: { day: Pair; time: Pair; title: Pair; track: Pair; teacher: Pair; seats: Pair }[] = [
		{ day: ['السبت', 'Saturday'], time: ['١٠:٠٠ صباحًا', '10:00 AM'], title: ['حلقة القاعدة النورانية للأطفال', 'Noorani Qaida halaqa for kids'], track: ['قاعدة نورانية', 'Noorani Qaida'], teacher: ['الشيخ محمد الكومي', 'Sheikh Mohamed El-Koumi'], seats: ['حتى ٦ طلاب', 'Up to 6 students'] },
		{ day: ['السبت', 'Saturday'], time: ['٧:٠٠ مساءً', '7:00 PM'], title: ['حلقة حفظ جزء عمّ وتبارك', 'Juz Amma & Tabarak hifz halaqa'], track: ['حفظ', 'Memorization'], teacher: ['الشيخ محمد الكومي', 'Sheikh Mohamed El-Koumi'], seats: ['حتى ٦ طلاب', 'Up to 6 students'] },
		{ day: ['الأحد', 'Sunday'], time: ['٥:٠٠ مساءً', '5:00 PM'], title: ['حلقة تحفة الأطفال — أحكام التجويد', 'Tuhfat al-Atfal — tajweed rules'], track: ['تلاوة وتجويد', 'Recitation & Tajweed'], teacher: ['الشيخ محمد الكومي', 'Sheikh Mohamed El-Koumi'], seats: ['حتى ٦ طلاب', 'Up to 6 students'] },
		{ day: ['الاثنين', 'Monday'], time: ['٨:٠٠ مساءً', '8:00 PM'], title: ['حلقة ورد الحفظ اليومي للكبار', 'Daily wird halaqa for adults'], track: ['حفظ', 'Memorization'], teacher: ['الشيخ محمد الكومي', 'Sheikh Mohamed El-Koumi'], seats: ['حتى ٦ طلاب', 'Up to 6 students'] },
		{ day: ['الثلاثاء', 'Tuesday'], time: ['٤:٠٠ عصرًا', '4:00 PM'], title: ['حلقة تصحيح التلاوة من المصحف', 'Mushaf recitation correction'], track: ['تلاوة وتجويد', 'Recitation & Tajweed'], teacher: ['الشيخ محمد الكومي', 'Sheikh Mohamed El-Koumi'], seats: ['حتى ٦ طلاب', 'Up to 6 students'] },
		{ day: ['الأربعاء', 'Wednesday'], time: ['٦:٠٠ مساءً', '6:00 PM'], title: ['حلقة العربية لغير الناطقين بها', 'Arabic for non-natives halaqa'], track: ['عربي لغير الناطقين', 'Arabic for non-natives'], teacher: ['الشيخ محمد الكومي', 'Sheikh Mohamed El-Koumi'], seats: ['حتى ٦ طلاب', 'Up to 6 students'] },
		{ day: ['الخميس', 'Thursday'], time: ['٧:٣٠ مساءً', '7:30 PM'], title: ['حلقة سرد ومراجعة الأجزاء', 'Ajza recitation & revision halaqa'], track: ['حفظ', 'Memorization'], teacher: ['الشيخ محمد الكومي', 'Sheikh Mohamed El-Koumi'], seats: ['حتى ٦ طلاب', 'Up to 6 students'] },
		{ day: ['الجمعة', 'Friday'], time: ['١١:٠٠ صباحًا', '11:00 AM'], title: ['حلقة سورة الكهف تلاوة وتدبرًا', 'Surah Al-Kahf recitation halaqa'], track: ['تلاوة وتجويد', 'Recitation & Tajweed'], teacher: ['الشيخ محمد الكومي', 'Sheikh Mohamed El-Koumi'], seats: ['حتى ٦ طلاب', 'Up to 6 students'] }
	];

	const steps: { icon: typeof CalendarCheck; title: Pair; desc: Pair }[] = [
		{
			icon: CalendarCheck,
			title: ['احجز مقعدك', 'Book your seat'],
			desc: ['اختر الحلقة المناسبة لمستواك ومسارك، واحجز من صفحة الحجز أو ابدأ بحصة تجريبية مجانية نرشّح لك فيها الحلقة الأنسب.', 'Pick the halaqa that fits your level and track, book from the booking page, or start with a free trial where we recommend the right halaqa for you.']
		},
		{
			icon: Video,
			title: ['ادخل برابط الحصة', 'Join with the class link'],
			desc: ['يصلك رابط الحصة المباشرة قبل الموعد مع تذكير؛ ادخل من هاتفك أو حاسوبك قبل البدء بدقائق، والمصحف بجانبك.', 'Your live class link arrives before the session with a reminder; join from phone or computer a few minutes early, mushaf beside you.']
		},
		{
			icon: Mic,
			title: ['اقرأ وسمّع على المعلّم', 'Read & recite to the teacher'],
			desc: ['يأخذ كل طالب دوره في القراءة أو التسميع، ويصحّح المعلّم مواضع الخطأ في لحظتها ويُثبّت الصواب بالتكرار.', 'Each student takes a turn reading or reciting; the teacher corrects mistakes on the spot and fixes the correct reading by repetition.']
		},
		{
			icon: Ear,
			title: ['استمع لزملائك وتعلّم', 'Listen to peers & learn'],
			desc: ['سماع تصحيح زملائك في الحلقة يرسّخ الأحكام في أذنك، وتخرج كل مرة بملاحظات واضحة لوردك القادم.', 'Hearing your peers corrected settles the rules in your ear, and you leave each time with clear notes for your next wird.']
		}
	];

	const perks: Pair[] = [
		['مجموعات صغيرة حتى ٦ طلاب ليأخذ كل طالب حقه من التسميع', 'Small groups of up to 6, so everyone gets a full turn'],
		['حلقات منفصلة للأطفال والكبار والأخوات', 'Separate halaqat for children, adults and sisters'],
		['مواعيد أسبوعية ثابتة بتوقيت القاهرة، تناسب أغلب البلدان', 'Fixed weekly times (Cairo time) that suit most countries'],
		['سعر الحلقة الجماعية نحو نصف الحصة الفردية', 'Group halaqa pricing at about half the 1-on-1 rate']
	];
</script>

<svelte:head><title>{i18n.pick('الحلقات المباشرة | نور', 'Live halaqat | Noor')}</title></svelte:head>
<Header user={data.user} role={data.role} />

<main>
	<!-- Hero -->
	<section class="panel-deep relative overflow-hidden">
		<div class="pattern-star absolute inset-0" aria-hidden="true"></div>
		<div class="relative mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.15fr_0.85fr] lg:py-20">
			<div class="min-w-0">
				<p class="flex items-center gap-2 font-display text-sm font-bold text-gold-grad"><Users class="h-4 w-4" />{i18n.pick('الحلقات المباشرة', 'Live halaqat')}</p>
				<h1 class="mt-3 font-display text-[clamp(2rem,7vw,3.4rem)] font-black leading-[1.3]">
					{i18n.pick('مجلس قرآن حيّ،', 'A living Quran circle,')}<br />
					<span class="text-gold-grad">{i18n.pick('من بيتك كل أسبوع', 'from your home, every week')}</span>
				</h1>
				<div class="ornament-line mt-6 w-44"></div>
				<p class="font-ayah mt-6 text-[clamp(1.25rem,4vw,1.7rem)] leading-[2]">
					﴿وَرَتِّلِ الْقُرْآنَ تَرْتِيلًا﴾
					<span class="text-base text-amber-200/90">{i18n.pick('[المزمل: ٤]', '[Al-Muzzammil: 4]')}</span>
				</p>
				<p class="mt-4 max-w-xl text-[oklch(0.9_0.02_110)]">
					{i18n.pick('حلقات جماعية صغيرة عبر الإنترنت: تقرأ وتُسمّع على المعلّم، وتستمع لزملائك، وتتقدّم بثبات وبسعر أخف من الحصص الفردية.', 'Small online group halaqat: read and recite to the teacher, listen to your peers, and progress steadily at a lighter price than 1-on-1 classes.')}
				</p>
				<div class="mt-8 flex flex-wrap gap-3">
					<a href="/book?trial=1" class="gold-cta inline-flex min-h-12 items-center rounded-full px-7 font-display font-black">{i18n.t('nav_trial')}</a>
					<a href="/pricing" class="inline-flex min-h-12 items-center rounded-full border border-amber-100/40 px-7 font-display font-bold text-amber-50 transition hover:bg-white/10">{i18n.pick('باقات الحلقات الجماعية', 'Group packages')}</a>
				</div>
				<ul class="mt-9 grid grid-cols-1 gap-3 sm:grid-cols-2">
					{#each perks as perk}
						<li class="flex items-start gap-2 text-sm text-[oklch(0.92_0.015_110)]">
							<Check class="mt-1 h-4 w-4 shrink-0 text-amber-200" /><span>{i18n.pick(...perk)}</span>
						</li>
					{/each}
				</ul>
			</div>
			<div class="mx-auto w-full max-w-sm min-w-0 lg:max-w-none">
				<img src="/img/live-lesson.webp" width="1000" height="1250" alt={i18n.pick('طالب يقرأ القرآن في حصة مباشرة عبر الإنترنت', 'A student reading Quran in a live online lesson')} class="arch-card aspect-[4/5] w-full border border-amber-100/25 object-cover shadow-lift" />
			</div>
		</div>
	</section>

	<!-- Weekly schedule -->
	<section class="pattern-star-light">
		<div class="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 lg:py-20">
			<p class="flex items-center justify-center gap-2 text-center font-display text-sm font-bold text-primary"><Clock class="h-4 w-4" />{i18n.pick('جدول الأسبوع', 'Weekly schedule')}</p>
			<h2 class="mt-2 text-center font-display text-[clamp(1.6rem,5vw,2.4rem)] font-black">{i18n.pick('حلقات هذا الأسبوع', 'This week’s halaqat')}</h2>
			<p class="mx-auto mt-3 max-w-2xl text-center text-muted-foreground">
				{i18n.pick('مواعيد نموذجية بتوقيت القاهرة؛ تُؤكَّد مقاعد الحلقة وموعدها النهائي عند الحجز، وتُفتح حلقات جديدة عند اكتمال العدد.', 'Sample times in Cairo time; your seat and final time are confirmed when you book, and new halaqat open as groups fill.')}
			</p>

			<div class="mt-9 overflow-x-auto rounded-3xl border bg-card shadow-soft">
				<table class="w-full min-w-[680px] border-collapse text-start text-sm">
					<thead>
						<tr class="panel-deep">
							<th class="px-4 py-3.5 font-display font-black">{i18n.pick('اليوم', 'Day')}</th>
							<th class="px-4 py-3.5 font-display font-black">{i18n.pick('الوقت', 'Time')}</th>
							<th class="px-4 py-3.5 font-display font-black">{i18n.pick('الحلقة', 'Halaqa')}</th>
							<th class="px-4 py-3.5 font-display font-black">{i18n.pick('المسار', 'Track')}</th>
							<th class="px-4 py-3.5 font-display font-black">{i18n.pick('المعلّم', 'Teacher')}</th>
							<th class="px-4 py-3.5 font-display font-black">{i18n.pick('المقاعد', 'Seats')}</th>
						</tr>
					</thead>
					<tbody>
						{#each schedule as row, i}
							<tr class={i % 2 ? 'bg-sand/40 dark:bg-white/5' : ''}>
								<td class="whitespace-nowrap px-4 py-3.5 font-display font-bold">{i18n.pick(...row.day)}</td>
								<td class="whitespace-nowrap px-4 py-3.5">{i18n.pick(...row.time)}</td>
								<td class="px-4 py-3.5 font-semibold">{i18n.pick(...row.title)}</td>
								<td class="px-4 py-3.5"><span class="whitespace-nowrap rounded-full bg-sand px-2.5 py-1 text-xs font-bold text-amber-900 dark:text-amber-200">{i18n.pick(...row.track)}</span></td>
								<td class="whitespace-nowrap px-4 py-3.5">{i18n.pick(...row.teacher)}</td>
								<td class="whitespace-nowrap px-4 py-3.5 text-muted-foreground">{i18n.pick(...row.seats)}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</div>
	</section>

	<!-- How to join -->
	<section class="mx-auto w-full max-w-7xl px-4 pb-14 sm:px-6 lg:pb-20">
		<h2 class="text-center font-display text-[clamp(1.6rem,5vw,2.4rem)] font-black">{i18n.pick('كيف تنضم وتُسمّع؟', 'How joining & reciting works')}</h2>
		<div class="ornament-line mx-auto mt-5 w-44"></div>
		<div class="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
			{#each steps as step, i}
				<article class="arch-top border bg-card px-6 pb-7 pt-6 text-center shadow-soft">
					<span class="panel-deep mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-gold/50">
						<step.icon class="h-6 w-6 text-amber-200" />
					</span>
					<p class="mt-4 font-display text-xs font-black text-gold">{i18n.pick(`الخطوة ${['الأولى', 'الثانية', 'الثالثة', 'الرابعة'][i]}`, `Step ${i + 1}`)}</p>
					<h3 class="mt-1 font-display text-lg font-black">{i18n.pick(...step.title)}</h3>
					<p class="mt-2 text-sm text-muted-foreground">{i18n.pick(...step.desc)}</p>
				</article>
			{/each}
		</div>

		<!-- CTA -->
		<div class="panel-deep relative mt-14 overflow-hidden rounded-[2rem] px-6 py-10 text-center sm:px-10">
			<div class="pattern-star absolute inset-0" aria-hidden="true"></div>
			<div class="relative">
				<h2 class="font-display text-[clamp(1.4rem,4.5vw,2rem)] font-black">{i18n.pick('جرّب حلقة قبل أن تلتزم بباقة', 'Try a halaqa before committing to a package')}</h2>
				<p class="mx-auto mt-3 max-w-xl text-[oklch(0.9_0.02_110)]">
					{i18n.pick('احجز حصتك التجريبية المجانية، وسنرشّح لك الحلقة والمسار المناسبين لمستواك ووقتك.', 'Book your free trial class and we will recommend the halaqa and track that fit your level and schedule.')}
				</p>
				<div class="mt-7 flex flex-wrap justify-center gap-3">
					<a href="/book?trial=1" class="gold-cta inline-flex min-h-12 items-center rounded-full px-8 font-display font-black">{i18n.t('nav_trial')}</a>
					<a href="/library" class="inline-flex min-h-12 items-center rounded-full border border-amber-100/40 px-8 font-display font-bold text-amber-50 transition hover:bg-white/10">{i18n.pick('المكتبة والمسارات', 'Library & tracks')}</a>
				</div>
			</div>
		</div>
	</section>
</main>
<Footer />
