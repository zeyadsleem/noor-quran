<script lang="ts">
	import Gift from '@lucide/svelte/icons/gift';
	import Crown from '@lucide/svelte/icons/crown';
	import Check from '@lucide/svelte/icons/check';
	import Minus from '@lucide/svelte/icons/minus';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import Header from '#lib/components/Header.svelte';
	import Footer from '#lib/components/Footer.svelte';
	import { i18n } from '#lib/i18n.svelte.ts';
	import type { PageData } from './$types';
	let { data }: { data: PageData } = $props();
	let mode = $state<'individual' | 'group'>('individual');
	const shown = $derived(data.packages.filter((p) => p.mode === mode));
	const per = (priceEgp: number, sessions: number) => Math.round(priceEgp / sessions);
	const fmtEgp = (n: number) => n.toLocaleString(i18n.ar ? 'ar-EG' : 'en-US');

	type Pair = readonly [string, string];
	// Comparison rows: label + whether a package (by session count / mode) includes it.
	const features: { label: Pair; has: (sessions: number, pkgMode: string) => boolean }[] = [
		{ label: ['حصص مباشرة ٤٥ دقيقة مع معلّم ثابت', 'Live 45-minute sessions with a consistent teacher'], has: () => true },
		{ label: ['خطة ورد ومراجعة حسب مستواك', 'Wird & revision plan for your level'], has: () => true },
		{ label: ['تذكير قبل كل حصة وإعادة جدولة مرنة', 'Reminders & flexible rescheduling'], has: () => true },
		{ label: ['تقرير متابعة مكتوب بعد الحصص', 'Written follow-up report after classes'], has: (s) => s >= 8 },
		{ label: ['سرد ومراجعة دورية للأجزاء المحفوظة', 'Periodic recitation & revision of memorized ajza'], has: (s) => s >= 12 },
		{ label: ['أولوية اختيار المواعيد المزدحمة', 'Priority booking of peak times'], has: (s) => s >= 20 }
	];

	const faqs: { q: Pair; a: Pair }[] = [
		{
			q: ['هل الحصة التجريبية مجانية فعلًا؟', 'Is the trial class really free?'],
			a: ['نعم، حصة مباشرة ٣٠ دقيقة دون أي التزام: نسمع تلاوتك، نحدد مستواك ومسارك المناسب، ونرسم خطة وردك قبل أن تختار أي باقة.', 'Yes — a live 30-minute class with no commitment: we hear your recitation, place your level and track, and sketch your wird plan before you choose any package.']
		},
		{
			q: ['ما الفرق بين الباقة الفردية والجماعية؟', 'What is the difference between 1-on-1 and group?'],
			a: ['الفردية حصة خاصة بك وحدك مع المعلّم بخطة شخصية كاملة. الجماعية حلقة صغيرة حتى ٦ طلاب في مستوى متقارب، تأخذ فيها دورك في التسميع وتستمع لزملائك، وبنحو نصف السعر.', '1-on-1 is a private class with a fully personal plan. Group is a small halaqa of up to 6 students at a similar level where you take your recitation turn and listen to peers, at about half the price.']
		},
		{
			q: ['ماذا لو فاتتني حصة أو احتجت تغيير الموعد؟', 'What if I miss a class or need to reschedule?'],
			a: ['رصيد الحصة يُحجز عند تأكيد الموعد ويعود إليك كاملًا عند الإلغاء أو إعادة الجدولة قبل موعد الحصة، فلا يضيع عليك شيء.', 'A session is reserved when you book and returned in full if you cancel or reschedule before class time, so nothing is lost.']
		},
		{
			q: ['كيف أدفع وأفعّل باقتي؟', 'How do I pay and activate my package?'],
			a: ['تواصل معنا عبر واتساب بعد اختيار الباقة، وسنرشدك لطريقة الدفع المناسبة لبلدك ونفعّل رصيد حصصك فور التأكيد. الأسعار بالجنيه المصري.', 'Message us on WhatsApp after choosing a package; we will guide you to the payment method for your country and activate your session balance on confirmation. Prices are in Egyptian pounds (EGP).']
		},
		{
			q: ['هل أستطيع تغيير مساري أو معلّمي لاحقًا؟', 'Can I change my track or teacher later?'],
			a: ['نعم؛ إن وجدت أن مسارًا آخر أنسب لهدفك، أو رغبت في معلّم آخر، ننقلك دون أن تفقد رصيد حصصك المتبقي.', 'Yes; if another track suits your goal better, or you would like a different teacher, we move you without losing your remaining session balance.']
		}
	];
</script>

<svelte:head><title>{i18n.pick('الباقات | نور', 'Packages | Noor')}</title></svelte:head>
<Header user={data.user} role={data.role} />

<main>
	<!-- Deep hero band -->
	<section class="panel-deep relative overflow-hidden">
		<div class="pattern-star absolute inset-0" aria-hidden="true"></div>
		<div class="relative mx-auto w-full max-w-7xl px-4 py-14 text-center sm:px-6 lg:py-20">
			<p class="font-display text-sm font-bold text-gold-grad">{i18n.pick('باقات نور', 'Noor packages')}</p>
			<h1 class="mx-auto mt-3 max-w-3xl font-display text-[clamp(2rem,7vw,3.4rem)] font-black leading-[1.3]">
				{i18n.pick('باقات تناسب هدفك ووقتك،', 'Packages for your goal and schedule,')}
				<span class="text-gold-grad">{i18n.pick('ووردك لا ينقطع', 'and a wird that never breaks')}</span>
			</h1>
			<div class="ornament-line mx-auto mt-6 w-44"></div>
			<p class="mx-auto mt-5 max-w-2xl text-[oklch(0.9_0.02_110)]">
				{i18n.pick('حصص مباشرة مدتها ٤٥ دقيقة مع الشيخ محمد الكومي. الباقات الفردية من ١١٠ إلى ١٥٠ جنيهًا للحصة، والجماعية بنصف السعر تقريبًا. كل الأسعار بالجنيه المصري.', 'Live 45-minute sessions with Sheikh Mohamed El-Koumi. 1-on-1 from 110–150 EGP per session; group at about half. All prices in Egyptian pounds.')}
			</p>

			<div class="mx-auto mt-9 flex max-w-2xl flex-col items-center gap-4 rounded-3xl border border-gold/50 bg-white/5 px-6 py-5 text-center sm:flex-row sm:text-start">
				<span class="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gold/20 text-amber-200"><Gift class="h-6 w-6" /></span>
				<div class="min-w-0 flex-1">
					<p class="font-display font-black">{i18n.pick('حصتك الأولى مجانية', 'Your first class is free')}</p>
					<p class="text-sm text-[oklch(0.88_0.02_110)]">{i18n.pick('حصة تجريبية ٣٠ دقيقة لتحديد مستواك قبل أي التزام.', 'A 30-minute trial to assess your level, with no commitment.')}</p>
				</div>
				<a href="/book?trial=1" class="gold-cta inline-flex min-h-12 w-full shrink-0 items-center justify-center rounded-full px-7 font-display font-black sm:w-auto">{i18n.t('nav_trial')}</a>
			</div>
		</div>
	</section>

	<section class="pattern-star-light">
		<div class="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
			<!-- Mode toggle -->
			<div class="mx-auto flex w-fit max-w-full rounded-full border bg-card p-1 shadow-soft" role="tablist" aria-label="Mode">
				<button type="button" role="tab" aria-selected={mode === 'individual'} onclick={() => (mode = 'individual')} class="min-h-11 cursor-pointer rounded-full px-6 font-display font-bold transition {mode === 'individual' ? 'gold-cta' : 'text-muted-foreground'}">{i18n.t('individual')}</button>
				<button type="button" role="tab" aria-selected={mode === 'group'} onclick={() => (mode = 'group')} class="min-h-11 cursor-pointer rounded-full px-6 font-display font-bold transition {mode === 'group' ? 'gold-cta' : 'text-muted-foreground'}">{i18n.t('group')}</button>
			</div>

			<!-- Package cards -->
			<div class="mt-12 grid grid-cols-1 items-stretch gap-5 pt-3 sm:grid-cols-2 xl:grid-cols-4">
				{#each shown as pkg}
					<article class="relative flex h-full flex-col rounded-[1.75rem] p-6 {pkg.popular
						? 'panel-deep border border-gold/70 shadow-lift xl:-my-3 xl:py-9'
						: 'border bg-card shadow-soft'}">
						{#if pkg.popular}
							<div class="pattern-star pointer-events-none absolute inset-0 rounded-[1.75rem]" aria-hidden="true"></div>
							<span class="gold-cta absolute -top-3.5 start-6 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-display text-xs font-black">
								<Crown class="h-3.5 w-3.5" />{i18n.pick('الأكثر اختيارًا', 'Most popular')}
							</span>
						{/if}
						<div class="relative flex h-full flex-col">
							<h2 class="font-display text-lg font-black">{i18n.ar ? pkg.nameAr : pkg.nameEn}</h2>
							<p class="mt-0.5 text-sm {pkg.popular ? 'text-[oklch(0.87_0.02_110)]' : 'text-muted-foreground'}">
								{pkg.sessions} {i18n.pick('حصة مباشرة', 'live sessions')} · {pkg.durationMin} {i18n.pick('دقيقة', 'min')} · {pkg.mode === 'group' ? i18n.t('group') : i18n.t('individual')}
							</p>
							<p class="mt-5">
								<span class="font-display text-[2.6rem] font-black leading-none {pkg.popular ? 'text-gold-grad' : ''}" dir="ltr">{fmtEgp(pkg.priceEgp)}</span> <span class="text-sm font-bold">{i18n.pick('ج.م', 'EGP')}</span>
								<span class="text-sm {pkg.popular ? 'text-[oklch(0.87_0.02_110)]' : 'text-muted-foreground'}">/ {i18n.pick('شهريًا', 'month')}</span>
							</p>
							<p class="mt-1.5 text-sm {pkg.popular ? 'text-[oklch(0.87_0.02_110)]' : 'text-muted-foreground'}">
								<span dir="ltr">{fmtEgp(per(pkg.priceEgp, pkg.sessions))}</span> {i18n.pick('ج.م للحصة', 'EGP per session')}
							</p>
							<div class="ornament-line my-5"></div>
							<ul class="grid flex-1 grid-cols-1 content-start gap-2.5 text-sm">
								{#each [
									i18n.pick('معلّم ثابت تتابع معه تقدمك', 'A consistent teacher who follows your progress'),
									i18n.pick('تذكير قبل كل حصة', 'Reminder before every class'),
									i18n.pick('إعادة جدولة مرنة قبل الموعد', 'Flexible rescheduling before class time'),
									pkg.mode === 'group'
										? i18n.pick('مجموعة صغيرة حتى ٦ طلاب', 'Small group of up to 6 students')
										: i18n.pick('خطة شخصية حسب مستواك وهدفك', 'A personal plan for your level and goal')
								] as f}
									<li class="flex items-start gap-2">
										<Check class="mt-1 h-4 w-4 shrink-0 {pkg.popular ? 'text-amber-200' : 'text-primary'}" /><span>{f}</span>
									</li>
								{/each}
							</ul>
							<a href="/book?package={pkg.id}&mode={pkg.mode}"
								class="mt-7 inline-flex min-h-12 items-center justify-center rounded-full px-6 font-display font-black transition {pkg.popular
									? 'gold-cta'
									: 'border border-primary/40 text-primary hover:bg-accent/50'}">
								{i18n.pick('اختر هذه الباقة', 'Choose this package')}
							</a>
						</div>
					</article>
				{/each}
			</div>

			<p class="mx-auto mt-10 max-w-2xl text-center text-sm text-muted-foreground">
				{i18n.pick('رصيد الحصص يُحجز عند تأكيد الموعد ويعود إليك عند الإلغاء قبل الحصة. للدفع وتفعيل الباقة تواصل معنا عبر واتساب.', 'A session is reserved when you book and returned if you cancel before class. Message us on WhatsApp to pay and activate your package.')}
			</p>

			<!-- Comparison table -->
			<h2 class="mt-16 text-center font-display text-[clamp(1.5rem,5vw,2.2rem)] font-black">
				{i18n.pick(mode === 'individual' ? 'قارن الباقات الفردية' : 'قارن الباقات الجماعية', mode === 'individual' ? 'Compare 1-on-1 packages' : 'Compare group packages')}
			</h2>
			<div class="ornament-line mx-auto mt-5 w-44"></div>

			<div class="mx-auto mt-9 max-w-5xl overflow-x-auto rounded-3xl border bg-card shadow-soft">
				<table class="w-full min-w-[620px] border-collapse text-start text-sm">
					<thead>
						<tr class="panel-deep">
							<th class="px-4 py-4 font-display font-black">{i18n.pick('المزية', 'Feature')}</th>
							{#each shown as pkg}
								<th class="px-4 py-4 text-center font-display font-black">
									{i18n.ar ? pkg.nameAr : pkg.nameEn}
									{#if pkg.popular}<span class="mt-0.5 block text-[11px] font-bold text-amber-200">{i18n.pick('الأكثر اختيارًا', 'Most popular')}</span>{/if}
								</th>
							{/each}
						</tr>
					</thead>
					<tbody>
						<tr class="bg-sand/40 dark:bg-white/5">
							<td class="px-4 py-3.5 font-semibold">{i18n.pick('عدد الحصص شهريًا', 'Sessions per month')}</td>
							{#each shown as pkg}<td class="px-4 py-3.5 text-center font-display font-black">{pkg.sessions}</td>{/each}
						</tr>
						<tr>
							<td class="px-4 py-3.5 font-semibold">{i18n.pick('السعر الشهري', 'Monthly price')}</td>
							{#each shown as pkg}
								<td class="px-4 py-3.5 text-center">
									<span class="font-display font-black" dir="ltr">{fmtEgp(pkg.priceEgp)}</span> <span class="text-sm font-bold">{i18n.pick('ج.م', 'EGP')}</span>
									<span class="block text-xs text-muted-foreground" dir="ltr">{fmtEgp(per(pkg.priceEgp, pkg.sessions))} {i18n.pick('ج.م', 'EGP')} / {i18n.pick('حصة', 'session')}</span>
								</td>
							{/each}
						</tr>
						{#each features as feature, i}
							<tr class={i % 2 ? 'bg-sand/40 dark:bg-white/5' : ''}>
								<td class="px-4 py-3.5">{i18n.pick(...feature.label)}</td>
								{#each shown as pkg}
									<td class="px-4 py-3.5 text-center">
										{#if feature.has(pkg.sessions, pkg.mode)}
											<Check class="mx-auto h-5 w-5 text-primary" aria-label={i18n.pick('متوفر', 'Included')} />
										{:else}
											<Minus class="mx-auto h-5 w-5 text-muted-foreground/50" aria-label={i18n.pick('غير متوفر', 'Not included')} />
										{/if}
									</td>
								{/each}
							</tr>
						{/each}
					</tbody>
				</table>
			</div>

			<!-- FAQ -->
			<h2 class="mt-16 text-center font-display text-[clamp(1.5rem,5vw,2.2rem)] font-black">{i18n.t('nav_faq')}</h2>
			<div class="ornament-line mx-auto mt-5 w-44"></div>
			<div class="mx-auto mt-9 grid max-w-3xl grid-cols-1 gap-3">
				{#each faqs as faq}
					<details class="group rounded-3xl border bg-card shadow-soft">
						<summary class="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-6 py-4 font-display font-black [&::-webkit-details-marker]:hidden">
							<span>{i18n.pick(...faq.q)}</span>
							<ChevronDown class="h-5 w-5 shrink-0 text-gold transition group-open:rotate-180" />
						</summary>
						<p class="px-6 pb-6 text-muted-foreground">{i18n.pick(...faq.a)}</p>
					</details>
				{/each}
			</div>

			<!-- Bottom CTA -->
			<div class="panel-deep relative mx-auto mt-14 max-w-5xl overflow-hidden rounded-[2rem] px-6 py-10 text-center sm:px-10">
				<div class="pattern-star absolute inset-0" aria-hidden="true"></div>
				<div class="relative">
					<p class="font-ayah text-[clamp(1.25rem,4vw,1.7rem)] leading-[2]">﴿وَقُل رَّبِّ زِدْنِي عِلْمًا﴾ <span class="text-base text-amber-200/90">{i18n.pick('[طه: ١١٤]', '[Ta-Ha: 114]')}</span></p>
					<h2 class="mt-3 font-display text-[clamp(1.4rem,4.5vw,2rem)] font-black">{i18n.pick('ابدأ بحصة مجانية، واختر باقتك بعدها', 'Start with a free class, choose your package after')}</h2>
					<a href="/book?trial=1" class="gold-cta mt-7 inline-flex min-h-12 items-center rounded-full px-9 font-display font-black">{i18n.t('nav_trial')}</a>
				</div>
			</div>
		</div>
	</section>
</main>
<Footer />
