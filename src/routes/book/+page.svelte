<script lang="ts">
	import { createMutation, createQuery } from '@tanstack/svelte-query';
	import Seo from '#lib/features/layout/Seo.svelte';
	import { createForm } from '@tanstack/svelte-form';
	import { z } from 'zod';
	import { toast } from 'svelte-sonner';
	import Check from '@lucide/svelte/icons/check';
	import CircleCheck from '@lucide/svelte/icons/circle-check';
	import Copy from '@lucide/svelte/icons/copy';
	import Gift from '@lucide/svelte/icons/gift';
	import Globe from '@lucide/svelte/icons/globe';
	import LoaderCircle from '@lucide/svelte/icons/loader-circle';
	import Star from '@lucide/svelte/icons/star';
	import Users from '@lucide/svelte/icons/users';
	import User from '@lucide/svelte/icons/user';
	import Header from '#lib/features/layout/Header.svelte';
	import Footer from '#lib/features/layout/Footer.svelte';
	import { Button } from '#lib/ui/button/index.ts';
	import { Input } from '#lib/ui/input/index.ts';
	import { Label } from '#lib/ui/label/index.ts';
	import { Badge } from '#lib/ui/badge/index.ts';
	import { TRACKS, trackLabel } from '#lib/domain/catalog.ts';
	import { addDays, localDateStr } from '#lib/domain/slots.ts';
	import { fmtDate, fmtTime } from '#lib/domain/format.ts';
	import { initials } from '#lib/utils.ts';
	import { i18n } from '#lib/i18n.svelte.ts';
	import type { PageData } from './$types';
	import { rpc } from '#lib/rpc/client.ts';

	let { data }: { data: PageData } = $props();

	const userTz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Cairo';
	type Track = 'hifz' | 'tajweed' | 'qaida' | 'arabic';
	let track = $state<Track>(
		(['hifz', 'tajweed', 'qaida', 'arabic'] as const).includes(data.preset.track as Track)
			? (data.preset.track as Track)
			: 'hifz'
	);
	let teacherId = $state(data.teachers[0]?.id ?? 'any');
	let mode = $state<'individual' | 'group'>(data.preset.mode === 'group' ? 'group' : 'individual');
	let isTrial = $state(data.preset.trial);
	let packageId = $state(data.preset.package || '');
	let date = $state(addDays(localDateStr(new Date(), 'Africa/Cairo'), 1));
	let slot = $state<{ startMin: number; startsAt: string; seatsLeft: number } | null>(null);
	let success = $state<{ referenceCode: string; startsAt: string; teacherNameAr: string; teacherNameEn: string; remainingSessions: number | null } | null>(null);

	const teachersForTrack = $derived(data.teachers.filter((t) => t.tracks.includes(track)));
	const packagesForMode = $derived(data.packages.filter((p) => p.mode === mode));
	const selectedTeacher = $derived(data.teachers.find((t) => t.id === teacherId));
	const selectedPackage = $derived(data.packages.find((p) => p.id === packageId));
	const days = $derived(Array.from({ length: 14 }, (_, i) => addDays(localDateStr(new Date(), 'Africa/Cairo'), i)));

	$effect(() => {
		if (data.teachers[0] && teacherId !== data.teachers[0].id) teacherId = data.teachers[0].id;
		if (!isTrial && !packagesForMode.some((p) => p.id === packageId)) {
			packageId = packagesForMode.find((p) => p.popular)?.id ?? packagesForMode[0]?.id ?? '';
		}
	});

	type Slot = { startMin: number; label: string; startsAt: string; available: boolean; seatsLeft: number };
	const slotsQuery = createQuery(() => ({
		queryKey: ['noor-slots', teacherId, track, mode, date, isTrial],
		queryFn: async (): Promise<Slot[]> =>
			(
				await rpc.availability({
					teacherId,
					track,
					mode,
					date,
					trial: isTrial
				})
			).slots
	}));
	const slots = $derived(slotsQuery.data ?? []);

	const booking = createMutation(() => ({
		mutationFn: async (payload: Parameters<typeof rpc.createBooking>[0]) =>
			rpc.createBooking(payload),
		onSuccess: (json) => {
			success = json;
			toast.success(i18n.pick('تم تأكيد حجزك', 'Your class is booked'));
			window.scrollTo({ top: 0, behavior: 'smooth' });
		},
		onError: (e: Error) => {
			toast.error(e.message);
			slot = null;
			slotsQuery.refetch();
		}
	}));

	let bookingKey = crypto.randomUUID();
	let lastFingerprint = '';
	const detailsSchema = z.object({
		studentName: z.string().trim().min(2, 'اكتب الاسم الكامل'),
		studentEmail: z.email('اكتب بريدًا إلكترونيًا صحيحًا'),
		studentPhone: z.string().trim().regex(/^[+\d][\d\s-]{6,19}$/, 'اكتب رقم هاتف صحيحًا'),
		notes: z.string().max(500)
	});
	const form = createForm(() => ({
		defaultValues: {
			studentName: data.user?.name ?? '', studentEmail: data.user?.email ?? '',
			studentPhone: '', notes: ''
		},
		validators: { onSubmit: detailsSchema },
		onSubmit: async ({ value }) => {
			if (!slot) { toast.error(i18n.pick('اختر الوقت أولًا', 'Pick a time first')); return; }
			const payload = {
				track, teacherId, mode, isTrial,
				packageId: isTrial ? undefined : packageId,
				date, startMin: slot.startMin, timezone: userTz,
				studentName: value.studentName.trim(), studentEmail: value.studentEmail.trim(),
				studentPhone: value.studentPhone.trim(), notes: value.notes.trim() || undefined
			};
			// One idempotency key per booking intent: a retry after a lost
			// response replays the original booking instead of duplicating it.
			const fingerprint = JSON.stringify(payload);
			if (fingerprint !== lastFingerprint) {
				lastFingerprint = fingerprint;
				bookingKey = crypto.randomUUID();
			}
			booking.mutate({ ...payload, idempotencyKey: bookingKey });
		}
	}));

	function submit(e: Event) {
		e.preventDefault();
		if (!slot) {
			toast.error(i18n.pick('اختر يومًا ووقتًا متاحًا أولًا', 'Pick an available day and time first'));
			document.getElementById('step-time')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
			return;
		}
		form.handleSubmit();
	}
	async function copyRef() {
		if (!success) return;
		await navigator.clipboard.writeText(success.referenceCode).catch(() => {});
		toast.success(i18n.pick('تم نسخ رقم الحجز', 'Reference copied'));
	}
	const optionCls = (active: boolean) =>
		`min-h-14 w-full cursor-pointer rounded-2xl border p-3.5 text-start transition ${active ? 'border-gold bg-sand/60 shadow-soft ring-2 ring-gold/40 dark:bg-gold/10' : 'bg-card hover:border-gold/60'}`;
</script>

<Seo
	path="/book"
	titleAr="احجز حصة | نور"
	titleEn="Book a class | Noor"
	descriptionAr="احجز حصة تجريبية مجانية أو باقة شهرية مع الشيخ محمد الكومي: اختر المسار والوقت المناسب بتوقيتك، واحصل على تأكيد فوري برقم الحجز."
	descriptionEn="Book a free trial class or a monthly package with Sheikh Mohamed El-Koumi: pick your track and a time in your timezone, and get instant confirmation with a booking reference."
/>
<Header user={data.user} role={data.role} />

<main class="pattern-star-light mx-auto w-full max-w-5xl px-4 pb-32 pt-6 sm:px-6 lg:pb-14">
	{#if success}
		<div class="panel-deep arch-top relative mx-auto max-w-xl overflow-hidden border border-gold/30 p-6 pt-6 text-center shadow-lift sm:p-8 sm:pt-6">
			<div class="pattern-star pointer-events-none absolute inset-0" aria-hidden="true"></div>
			<div class="relative">
			<CircleCheck class="mx-auto h-14 w-14 text-gold" />
			<p class="font-ayah mt-3 text-lg text-white/70"><bdi dir="rtl">﴿وَقُل رَّبِّ زِدْنِي عِلْمًا﴾</bdi></p>
			<h1 class="mt-4 font-display text-[clamp(1.5rem,6vw,2.2rem)] font-black">{i18n.pick('تم تأكيد حجزك', 'Your class is booked')}</h1>
			<p class="mt-2 text-white/75">
				{trackLabel(track, i18n.locale)} · {i18n.ar ? success.teacherNameAr : success.teacherNameEn}<br />
				{fmtDate(success.startsAt, i18n.locale, userTz)} · {fmtTime(success.startsAt, i18n.locale, userTz)} ({userTz})
			</p>
			<button type="button" onclick={copyRef} class="mx-auto mt-5 flex min-h-12 cursor-pointer items-center gap-2 rounded-2xl border border-gold/50 bg-white/10 px-5 font-display text-lg font-black text-gold transition hover:bg-white/15" dir="ltr">
				{success.referenceCode} <Copy class="h-4 w-4" />
			</button>
			{#if success.remainingSessions !== null}
				<p class="mt-3 text-sm text-white/70">{i18n.pick('المتبقي في باقتك بعد هذا الحجز:', 'Sessions left in your package after this booking:')} <b>{success.remainingSessions}</b></p>
			{/if}
			<p class="mt-3 text-sm text-white/70">{i18n.pick('سنرسل لك تذكيرًا قبل الحصة، ورابط الحصة يظهر في لوحتك.', 'We will remind you before class; the join link appears in your dashboard.')}</p>
			<div class="mt-6 grid gap-2 min-[480px]:grid-cols-2">
				<a href={data.user ? '/dashboard' : '/signup'} class="gold-cta inline-flex min-h-[52px] items-center justify-center rounded-2xl px-6 font-display text-base font-black transition hover:brightness-105">{data.user ? i18n.t('nav_dashboard') : i18n.pick('أنشئ حسابًا للمتابعة', 'Create an account')}</a>
				<a href="/" class="inline-flex min-h-[52px] items-center justify-center rounded-2xl border border-white/30 px-6 font-display text-base font-bold text-white transition hover:border-gold/70 hover:text-gold">{i18n.pick('العودة للرئيسية', 'Back home')}</a>
			</div>
			</div>
		</div>
	{:else}
		<div class="panel-deep relative overflow-hidden rounded-[2rem] border border-gold/25 px-5 py-7 shadow-lift sm:px-8">
			<div class="pattern-star pointer-events-none absolute inset-0" aria-hidden="true"></div>
			<div class="relative">
				<p class="font-ayah text-lg leading-8 text-gold/90"><bdi dir="rtl">﴿خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ﴾</bdi></p>
				<h1 class="mt-1 font-display text-[clamp(1.7rem,6vw,2.6rem)] font-black">{isTrial ? i18n.pick('حجز حصة تعريفية', 'Book an intro class') : i18n.pick('احجز حصتك', 'Book your class')}</h1>
				<p class="mt-1.5 max-w-xl text-sm leading-7 text-white/75">{i18n.pick('خمس خطوات قصيرة: المسار، معلّمك الشيخ محمد الكومي، الباقة، الوقت، ثم بياناتك — ونبدأ رحلتك مع القرآن.', 'Five short steps: track, your teacher Sheikh Mohamed El-Koumi, package, time, then your details.')}</p>
				<p class="mt-2 flex flex-wrap items-center gap-1.5 text-sm text-white/70">
					<Globe class="h-4 w-4 shrink-0 text-gold" />
					{i18n.pick('الأوقات معروضة بتوقيتك:', 'Times shown in your timezone:')} <b dir="ltr" class="text-white">{userTz}</b>
				</p>
				<ol class="mt-6 flex items-start" aria-label={i18n.pick('خطوات الحجز', 'Booking steps')}>
					{#each [{ ar: 'المسار', en: 'Track', done: true }, { ar: 'المعلّم', en: 'Teacher', done: true }, { ar: 'الباقة', en: 'Package', done: true }, { ar: 'الوقت', en: 'Time', done: !!slot }, { ar: 'بياناتك', en: 'Details', done: false }] as step, i}
						<li class="relative flex flex-1 flex-col items-center gap-1.5 text-center">
							{#if i > 0}<span class="absolute end-1/2 top-5 h-px w-full {step.done || i < 4 ? 'bg-gold/60' : 'bg-white/20'}" aria-hidden="true"></span>{/if}
							<span class="relative flex h-10 w-10 items-center justify-center rounded-t-full rounded-b-xl border font-display text-sm font-black {step.done ? 'gold-cta border-transparent' : i === 3 || (i === 4 && slot) ? 'border-gold bg-white/10 text-gold ring-4 ring-gold/20' : 'border-white/25 bg-white/5 text-white/60'}">
								{#if step.done}<Check class="h-4 w-4" />{:else}{i + 1}{/if}
							</span>
							<span class="max-w-full truncate px-0.5 text-[11px] font-bold {step.done ? 'text-gold' : 'text-white/60'}">{i18n.ar ? step.ar : step.en}</span>
						</li>
					{/each}
				</ol>
			</div>
		</div>

		<form onsubmit={submit} class="mt-8 grid gap-8" novalidate>
			<!-- Step 1: track -->
			<section>
				<h2 class="flex items-center gap-3 font-display text-lg font-black"><span class="panel-deep flex h-10 w-9 shrink-0 items-center justify-center rounded-t-full rounded-b-lg border border-gold/40 font-display text-sm font-black text-gold">1</span>{i18n.pick('اختر المسار', 'Choose a track')}<span class="ornament-line min-w-6 flex-1" aria-hidden="true"></span></h2>
				<div class="mt-3 grid gap-2.5 min-[560px]:grid-cols-2">
					{#each TRACKS as t}
						<button type="button" class={optionCls(track === t.id)} onclick={() => { track = t.id; slot = null; }}>
							<span class="flex items-center justify-between gap-2 font-display font-bold">
								{i18n.ar ? t.ar : t.en}
								{#if track === t.id}<Check class="h-5 w-5 shrink-0 text-gold" />{/if}
							</span>
							<span class="mt-0.5 block text-[13px] leading-6 text-muted-foreground">{i18n.ar ? t.descAr : t.descEn}</span>
						</button>
					{/each}
				</div>
			</section>

			<!-- Step 2: the one teacher -->
			<section>
				<h2 class="flex items-center gap-3 font-display text-lg font-black"><span class="panel-deep flex h-10 w-9 shrink-0 items-center justify-center rounded-t-full rounded-b-lg border border-gold/40 font-display text-sm font-black text-gold">2</span>{i18n.pick('معلّمك', 'Your teacher')}<span class="ornament-line min-w-6 flex-1" aria-hidden="true"></span></h2>
				{#if selectedTeacher}
					<div class="mt-3 flex items-center gap-3 rounded-2xl border border-gold bg-sand/60 p-3.5 shadow-soft ring-2 ring-gold/40 dark:bg-gold/10">
						<span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-t-full rounded-b-xl font-display font-bold text-white ring-2 ring-gold/50" style="background:{selectedTeacher.color}">{initials(i18n.ar ? selectedTeacher.nameAr : selectedTeacher.nameEn)}</span>
						<span class="min-w-0 flex-1">
							<span class="block truncate font-display font-bold">{i18n.ar ? selectedTeacher.nameAr : selectedTeacher.nameEn}</span>
							<span class="block text-[13px] leading-6 text-muted-foreground">{i18n.pick('خريج كلية التربية بتفهنا الأشراف، جامعة الأزهر — يتابعك بنفسه', 'Faculty of Education in Tafahna Al-Ashraf, Al-Azhar University — follows you personally')}</span>
							<span class="flex items-center gap-1 text-[13px] text-muted-foreground">
								<Star class="h-3.5 w-3.5 fill-amber-500 text-amber-500" />{selectedTeacher.rating.toFixed(1)} · {i18n.ar ? selectedTeacher.availabilityAr : selectedTeacher.availabilityEn}
							</span>
						</span>
						<Check class="h-5 w-5 shrink-0 text-gold" />
					</div>
				{/if}
			</section>

			<!-- Step 3: package / trial -->
			<section>
				<h2 class="flex items-center gap-3 font-display text-lg font-black"><span class="panel-deep flex h-10 w-9 shrink-0 items-center justify-center rounded-t-full rounded-b-lg border border-gold/40 font-display text-sm font-black text-gold">3</span>{i18n.pick('الباقة أو الحصة التجريبية', 'Package or free trial')}<span class="ornament-line min-w-6 flex-1" aria-hidden="true"></span></h2>
				<div class="mt-3 grid gap-2.5 min-[560px]:grid-cols-2">
					<button type="button" class={optionCls(isTrial)} onclick={() => { isTrial = true; slot = null; }}>
						<span class="flex items-center justify-between gap-2 font-display font-bold">
							<span class="flex items-center gap-2"><Gift class="h-5 w-5 text-gold" />{i18n.pick('حصة تجريبية مجانية', 'Free trial class')}</span>
							<Badge variant="gold">{i18n.t('free')}</Badge>
						</span>
						<span class="mt-0.5 block text-[13px] text-muted-foreground">{i18n.pick('٣٠ دقيقة لتحديد مستواك والتعرف على الشيخ محمد', '30 minutes to assess your level and meet Sheikh Mohamed')}</span>
					</button>
					<div class="grid grid-cols-2 gap-2.5">
						<button type="button" class={optionCls(!isTrial && mode === 'individual')} onclick={() => { isTrial = false; mode = 'individual'; slot = null; }}>
							<User class="mb-1 h-5 w-5 text-gold" />
							<span class="block font-display font-bold">{i18n.t('individual')}</span>
							<span class="block text-[13px] text-muted-foreground">{i18n.pick('خطة شخصية', 'Personal plan')}</span>
						</button>
						<button type="button" class={optionCls(!isTrial && mode === 'group')} onclick={() => { isTrial = false; mode = 'group'; slot = null; }}>
							<Users class="mb-1 h-5 w-5 text-gold" />
							<span class="block font-display font-bold">{i18n.t('group')}</span>
							<span class="block text-[13px] text-muted-foreground">{i18n.pick('حتى ٦ طلاب', 'Up to 6 students')}</span>
						</button>
					</div>
				</div>
				{#if !isTrial}
					<div class="mt-2.5 grid gap-2.5 min-[560px]:grid-cols-2 lg:grid-cols-4">
						{#each packagesForMode as p}
							<button type="button" class={optionCls(packageId === p.id)} onclick={() => (packageId = p.id)}>
								<span class="block font-display font-bold">{i18n.ar ? p.nameAr : p.nameEn}</span>
								<span class="block text-[13px] text-muted-foreground">{p.sessions} {i18n.pick('حصة', 'sessions')} · <span dir="ltr">{p.priceEgp.toLocaleString(i18n.ar ? 'ar-EG' : 'en-US')}</span> {i18n.pick('ج.م', 'EGP')}</span>
								{#if p.popular}<Badge variant="gold" class="mt-1.5">{i18n.pick('الأكثر اختيارًا', 'Most popular')}</Badge>{/if}
							</button>
						{/each}
					</div>
				{/if}
			</section>

			<!-- Step 4: date & time -->
			<section id="step-time">
				<h2 class="flex items-center gap-3 font-display text-lg font-black"><span class="panel-deep flex h-10 w-9 shrink-0 items-center justify-center rounded-t-full rounded-b-lg border border-gold/40 font-display text-sm font-black text-gold">4</span>{i18n.pick('اليوم والوقت', 'Day & time')}<span class="ornament-line min-w-6 flex-1" aria-hidden="true"></span></h2>
				<div class="mt-3 flex gap-2 overflow-x-auto pb-2" role="group" aria-label="Date">
					{#each days as d}
						<button type="button" onclick={() => { date = d; slot = null; }}
							class="min-h-14 w-[4.4rem] shrink-0 cursor-pointer rounded-t-full rounded-b-2xl border px-1 pb-2 pt-3 text-center transition {date === d ? 'panel-deep border-gold/60 shadow-lift' : 'bg-card hover:border-gold/60'}">
							<span class="block text-[11px] font-semibold {date === d ? 'text-gold' : 'opacity-70'}">{fmtDate(`${d}T12:00:00Z`, i18n.locale, 'UTC').split(' ')[0]}</span>
							<span class="block font-display text-base font-black leading-6">{Number(d.slice(8))}</span>
							<span class="block text-[11px] opacity-80">{fmtDate(`${d}T12:00:00Z`, i18n.locale, 'UTC').split(' ').slice(2).join(' ')}</span>
						</button>
					{/each}
				</div>
				{#if slotsQuery.isLoading}
					<p class="flex items-center gap-2 py-8 text-muted-foreground"><LoaderCircle class="h-5 w-5 animate-spin" />{i18n.t('loading')}</p>
				{:else if slots.length}
					<div class="mt-2 grid grid-cols-3 gap-2 min-[560px]:grid-cols-4 lg:grid-cols-6">
						{#each slots as s}
							<button type="button" disabled={!s.available}
								onclick={() => (slot = { startMin: s.startMin, startsAt: s.startsAt, seatsLeft: s.seatsLeft })}
								class="min-h-12 cursor-pointer rounded-xl border px-1 py-1.5 text-center transition disabled:cursor-not-allowed disabled:opacity-35 {slot?.startMin === s.startMin ? 'gold-cta border-transparent font-black' : 'bg-card hover:border-gold/60'}">
								<span class="block text-sm font-semibold leading-5">{fmtTime(s.startsAt, i18n.locale, userTz)}</span>
								{#if mode === 'group' && !isTrial && s.available}
									<span class="block text-[11px] opacity-80">{s.seatsLeft} {i18n.pick('مقاعد متبقية', 'seats left')}</span>
								{/if}
							</button>
						{/each}
					</div>
				{:else}
					<p class="pattern-star-light rounded-3xl border border-dashed border-gold/40 bg-card px-4 py-8 text-center text-muted-foreground">{i18n.pick('لا توجد مواعيد في هذا اليوم، جرّب يومًا آخر.', 'No times on this day — try another day.')}</p>
				{/if}
			</section>

			<!-- Step 5: details -->
			<section>
				<h2 class="flex items-center gap-3 font-display text-lg font-black"><span class="panel-deep flex h-10 w-9 shrink-0 items-center justify-center rounded-t-full rounded-b-lg border border-gold/40 font-display text-sm font-black text-gold">5</span>{i18n.pick('بياناتك', 'Your details')}<span class="ornament-line min-w-6 flex-1" aria-hidden="true"></span></h2>
				<div class="pattern-star-light mt-3 grid gap-4 rounded-[1.75rem] border border-gold/30 bg-card p-5 shadow-soft sm:grid-cols-2">
					<form.Field name="studentName">
						{#snippet children(field)}
							<div class="grid gap-1.5">
								<Label for="bn">{i18n.pick('الاسم الكامل', 'Full name')}</Label>
								<Input id="bn" value={field.state.value} oninput={(e) => field.handleChange((e.target as HTMLInputElement).value)} autocomplete="name" placeholder={i18n.pick('مثال: أحمد محمد', 'e.g. Ahmed Mohamed')} />
								{#if field.state.meta.errors.length}<p class="text-sm text-destructive">{String(field.state.meta.errors[0]?.message ?? field.state.meta.errors[0])}</p>{/if}
							</div>
						{/snippet}
					</form.Field>
					<form.Field name="studentPhone">
						{#snippet children(field)}
							<div class="grid gap-1.5">
								<Label for="bp">{i18n.pick('رقم الهاتف / واتساب', 'Phone / WhatsApp')}</Label>
								<Input id="bp" dir="ltr" class="text-start" value={field.state.value} oninput={(e) => field.handleChange((e.target as HTMLInputElement).value)} autocomplete="tel" inputmode="tel" placeholder="+20 100 000 0000" />
								{#if field.state.meta.errors.length}<p class="text-sm text-destructive">{String(field.state.meta.errors[0]?.message ?? field.state.meta.errors[0])}</p>{/if}
							</div>
						{/snippet}
					</form.Field>
					<form.Field name="studentEmail">
						{#snippet children(field)}
							<div class="grid gap-1.5">
								<Label for="be">{i18n.pick('البريد الإلكتروني', 'Email')}</Label>
								<Input id="be" type="email" dir="ltr" class="text-start" value={field.state.value} oninput={(e) => field.handleChange((e.target as HTMLInputElement).value)} autocomplete="email" placeholder="you@example.com" />
								{#if field.state.meta.errors.length}<p class="text-sm text-destructive">{String(field.state.meta.errors[0]?.message ?? field.state.meta.errors[0])}</p>{/if}
							</div>
						{/snippet}
					</form.Field>
					<form.Field name="notes">
						{#snippet children(field)}
							<div class="grid gap-1.5">
								<Label for="bnotes">{i18n.pick('ملاحظات (اختياري)', 'Notes (optional)')}</Label>
								<Input id="bnotes" value={field.state.value} oninput={(e) => field.handleChange((e.target as HTMLInputElement).value)} placeholder={i18n.pick('مستواك الحالي أو هدفك…', 'Your current level or goal…')} />
							</div>
						{/snippet}
					</form.Field>
				</div>
			</section>

			<!-- Sticky confirm bar (one-thumb friendly on mobile) -->
			<div class="panel-deep fixed inset-x-0 bottom-0 z-40 overflow-hidden border-t border-gold/30 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-lift lg:relative lg:rounded-[1.75rem] lg:border lg:p-5">
				<div class="pattern-star pointer-events-none absolute inset-0" aria-hidden="true"></div>
				<div class="relative mx-auto flex w-full max-w-5xl items-center gap-3">
					<div class="min-w-0 flex-1 text-sm">
						<p class="truncate font-display font-black text-white">
							{trackLabel(track, i18n.locale)} · {isTrial ? i18n.pick('تجريبية مجانية', 'Free trial') : `${mode === 'group' ? i18n.t('group') : i18n.t('individual')} · ${selectedPackage ? (i18n.ar ? selectedPackage.nameAr : selectedPackage.nameEn) : ''}`}
						</p>
						<p class="truncate text-white/70">
							{selectedTeacher ? (i18n.ar ? selectedTeacher.nameAr : selectedTeacher.nameEn) : i18n.pick('الشيخ محمد الكومي', 'Sheikh Mohamed El-Koumi')}
							{#if slot}· {fmtDate(slot.startsAt, i18n.locale, userTz)} {fmtTime(slot.startsAt, i18n.locale, userTz)}{:else}· {i18n.pick('اختر الوقت', 'pick a time')}{/if}
						</p>
					</div>
					<button type="submit" disabled={booking.isPending} class="gold-cta inline-flex min-h-[52px] shrink-0 cursor-pointer items-center gap-2 rounded-2xl px-5 font-display text-base font-black transition hover:brightness-105 active:scale-[0.98] disabled:opacity-60 sm:px-7">
						{#if booking.isPending}<LoaderCircle class="h-5 w-5 animate-spin" />{/if}
						{isTrial ? i18n.pick('تأكيد الحصة التعريفية', 'Confirm intro class') : i18n.pick('تأكيد الحجز', 'Confirm booking')}
					</button>
				</div>
			</div>
		</form>
	{/if}
</main>
<Footer />
