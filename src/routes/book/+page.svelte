<script lang="ts">
	import { createMutation, createQuery } from '@tanstack/svelte-query';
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
	import Header from '#lib/components/Header.svelte';
	import Footer from '#lib/components/Footer.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import { Label } from '#lib/components/ui/label/index.ts';
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import { TRACKS, trackLabel } from '#lib/config.ts';
	import { addDays, localDateStr } from '#lib/shared/slots.ts';
	import { fmtDate, fmtTime } from '#lib/shared/format.ts';
	import { initials } from '#lib/utils.ts';
	import { i18n } from '#lib/i18n.svelte.ts';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const userTz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Cairo';
	let track = $state(data.preset.track || 'hifz');
	let teacherId = $state(data.preset.teacher || 'any');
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
		if (teacherId !== 'any' && !teachersForTrack.some((t) => t.id === teacherId)) teacherId = 'any';
		if (!isTrial && !packagesForMode.some((p) => p.id === packageId)) {
			packageId = packagesForMode.find((p) => p.popular)?.id ?? packagesForMode[0]?.id ?? '';
		}
	});

	type Slot = { startMin: number; label: string; startsAt: string; available: boolean; seatsLeft: number };
	const slotsQuery = createQuery(() => ({
		queryKey: ['noor-slots', teacherId, track, mode, date, isTrial],
		queryFn: async (): Promise<Slot[]> => {
			const qs = new URLSearchParams({ teacherId, track, mode, date, ...(isTrial ? { trial: '1' } : {}) });
			const res = await fetch(`/api/availability?${qs}`);
			if (!res.ok) throw new Error('availability failed');
			return ((await res.json()) as { slots: Slot[] }).slots;
		}
	}));
	const slots = $derived(slotsQuery.data ?? []);

	const booking = createMutation(() => ({
		mutationFn: async (payload: Record<string, unknown>) => {
			const res = await fetch('/api/bookings', {
				method: 'POST', headers: { 'content-type': 'application/json' },
				body: JSON.stringify(payload)
			});
			const json = (await res.json().catch(() => ({}))) as { message?: string; referenceCode: string; startsAt: string; teacherNameAr: string; teacherNameEn: string; remainingSessions: number | null };
			if (!res.ok) throw new Error(json.message ?? i18n.pick('تعذّر إتمام الحجز', 'Booking failed'));
			return json;
		},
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
			booking.mutate({
				track, teacherId, mode, isTrial,
				packageId: isTrial ? undefined : packageId,
				date, startMin: slot.startMin, timezone: userTz,
				studentName: value.studentName.trim(), studentEmail: value.studentEmail.trim(),
				studentPhone: value.studentPhone.trim(), notes: value.notes.trim() || undefined
			});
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
		`min-h-14 w-full cursor-pointer rounded-2xl border p-3.5 text-start transition ${active ? 'border-primary bg-primary/5 ring-2 ring-primary/30' : 'bg-card hover:border-primary/40'}`;
</script>

<svelte:head><title>{i18n.pick('احجز حصة | نور', 'Book a class | Noor')}</title></svelte:head>
<Header user={data.user} role={data.role} />

<main class="mx-auto w-full max-w-5xl px-4 pb-28 pt-10 sm:px-6 lg:pb-14">
	{#if success}
		<div class="mx-auto max-w-xl rounded-[2rem] border bg-card p-6 text-center shadow-lift sm:p-8">
			<CircleCheck class="mx-auto h-14 w-14 text-primary" />
			<h1 class="mt-4 font-display text-[clamp(1.5rem,6vw,2.2rem)] font-black">{i18n.pick('تم تأكيد حجزك', 'Your class is booked')}</h1>
			<p class="mt-2 text-muted-foreground">
				{trackLabel(track, i18n.locale)} · {i18n.ar ? success.teacherNameAr : success.teacherNameEn}<br />
				{fmtDate(success.startsAt, i18n.locale, userTz)} · {fmtTime(success.startsAt, i18n.locale, userTz)} ({userTz})
			</p>
			<button type="button" onclick={copyRef} class="mx-auto mt-5 flex min-h-12 cursor-pointer items-center gap-2 rounded-2xl bg-secondary px-5 font-display text-lg font-black" dir="ltr">
				{success.referenceCode} <Copy class="h-4 w-4" />
			</button>
			{#if success.remainingSessions !== null}
				<p class="mt-3 text-sm text-muted-foreground">{i18n.pick('المتبقي في باقتك بعد هذا الحجز:', 'Sessions left in your package after this booking:')} <b>{success.remainingSessions}</b></p>
			{/if}
			<p class="mt-3 text-sm text-muted-foreground">{i18n.pick('سنرسل لك تذكيرًا قبل الحصة، ورابط الحصة يظهر في لوحتك.', 'We will remind you before class; the join link appears in your dashboard.')}</p>
			<div class="mt-6 grid gap-2 min-[480px]:grid-cols-2">
				<Button href={data.user ? '/dashboard' : '/signup'} size="lg">{data.user ? i18n.t('nav_dashboard') : i18n.pick('أنشئ حسابًا للمتابعة', 'Create an account')}</Button>
				<Button href="/" variant="outline" size="lg">{i18n.pick('العودة للرئيسية', 'Back home')}</Button>
			</div>
		</div>
	{:else}
		<h1 class="font-display text-[clamp(1.8rem,6vw,2.8rem)] font-black">{i18n.pick('احجز حصتك', 'Book your class')}</h1>
		<p class="mt-2 flex flex-wrap items-center gap-1.5 text-muted-foreground">
			<Globe class="h-4 w-4 shrink-0 text-primary" />
			{i18n.pick('الأوقات معروضة بتوقيتك:', 'Times shown in your timezone:')} <b dir="ltr">{userTz}</b>
		</p>

		<form onsubmit={submit} class="mt-8 grid gap-8" novalidate>
			<!-- Step 1: track -->
			<section>
				<h2 class="font-display text-lg font-bold">1 · {i18n.pick('اختر المسار', 'Choose a track')}</h2>
				<div class="mt-3 grid gap-2.5 min-[560px]:grid-cols-2">
					{#each TRACKS as t}
						<button type="button" class={optionCls(track === t.id)} onclick={() => { track = t.id; slot = null; }}>
							<span class="flex items-center justify-between gap-2 font-display font-bold">
								{i18n.ar ? t.ar : t.en}
								{#if track === t.id}<Check class="h-5 w-5 shrink-0 text-primary" />{/if}
							</span>
							<span class="mt-0.5 block text-[13px] leading-6 text-muted-foreground">{i18n.ar ? t.descAr : t.descEn}</span>
						</button>
					{/each}
				</div>
			</section>

			<!-- Step 2: teacher -->
			<section>
				<h2 class="font-display text-lg font-bold">2 · {i18n.pick('اختر المعلّم', 'Choose a teacher')}</h2>
				<div class="mt-3 grid gap-2.5 min-[560px]:grid-cols-2">
					<button type="button" class={optionCls(teacherId === 'any')} onclick={() => { teacherId = 'any'; slot = null; }}>
						<span class="flex items-center gap-3">
							<span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground"><Users class="h-5 w-5" /></span>
							<span class="min-w-0">
								<span class="block font-display font-bold">{i18n.pick('أي معلّم متاح', 'Any available teacher')}</span>
								<span class="block text-[13px] text-muted-foreground">{i18n.pick('نختار لك أول معلّم متاح في الوقت المحدد', 'We pick the first teacher free at your time')}</span>
							</span>
						</span>
					</button>
					{#each teachersForTrack as t}
						<button type="button" class={optionCls(teacherId === t.id)} onclick={() => { teacherId = t.id; slot = null; }}>
							<span class="flex items-center gap-3">
								<span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl font-display font-bold text-white" style="background:{t.color}">{initials(i18n.ar ? t.nameAr : t.nameEn)}</span>
								<span class="min-w-0">
									<span class="block truncate font-display font-bold">{i18n.ar ? t.nameAr : t.nameEn}</span>
									<span class="flex items-center gap-1 text-[13px] text-muted-foreground">
										<Star class="h-3.5 w-3.5 fill-amber-500 text-amber-500" />{t.rating.toFixed(1)} · {i18n.ar ? t.availabilityAr : t.availabilityEn}
									</span>
								</span>
							</span>
						</button>
					{/each}
				</div>
			</section>

			<!-- Step 3: package / trial -->
			<section>
				<h2 class="font-display text-lg font-bold">3 · {i18n.pick('الباقة أو الحصة التجريبية', 'Package or free trial')}</h2>
				<div class="mt-3 grid gap-2.5 min-[560px]:grid-cols-2">
					<button type="button" class={optionCls(isTrial)} onclick={() => { isTrial = true; slot = null; }}>
						<span class="flex items-center justify-between gap-2 font-display font-bold">
							<span class="flex items-center gap-2"><Gift class="h-5 w-5 text-amber-600" />{i18n.pick('حصة تجريبية مجانية', 'Free trial class')}</span>
							<Badge variant="gold">{i18n.t('free')}</Badge>
						</span>
						<span class="mt-0.5 block text-[13px] text-muted-foreground">{i18n.pick('٣٠ دقيقة لتحديد مستواك والتعرف على المعلّم', '30 minutes to assess your level and meet the teacher')}</span>
					</button>
					<div class="grid grid-cols-2 gap-2.5">
						<button type="button" class={optionCls(!isTrial && mode === 'individual')} onclick={() => { isTrial = false; mode = 'individual'; slot = null; }}>
							<User class="mb-1 h-5 w-5 text-primary" />
							<span class="block font-display font-bold">{i18n.t('individual')}</span>
							<span class="block text-[13px] text-muted-foreground">{i18n.pick('خطة شخصية', 'Personal plan')}</span>
						</button>
						<button type="button" class={optionCls(!isTrial && mode === 'group')} onclick={() => { isTrial = false; mode = 'group'; slot = null; }}>
							<Users class="mb-1 h-5 w-5 text-primary" />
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
								<span class="block text-[13px] text-muted-foreground">{p.sessions} {i18n.pick('حصة', 'sessions')} · <span dir="ltr">${p.priceUsd}</span></span>
								{#if p.popular}<Badge variant="gold" class="mt-1.5">{i18n.pick('الأكثر اختيارًا', 'Most popular')}</Badge>{/if}
							</button>
						{/each}
					</div>
				{/if}
			</section>

			<!-- Step 4: date & time -->
			<section id="step-time">
				<h2 class="font-display text-lg font-bold">4 · {i18n.pick('اليوم والوقت', 'Day & time')}</h2>
				<div class="mt-3 flex gap-2 overflow-x-auto pb-2" role="group" aria-label="Date">
					{#each days as d}
						<button type="button" onclick={() => { date = d; slot = null; }}
							class="min-h-14 w-[4.4rem] shrink-0 cursor-pointer rounded-2xl border px-1 py-2 text-center transition {date === d ? 'border-primary bg-primary text-primary-foreground' : 'bg-card hover:border-primary/40'}">
							<span class="block text-[11px] font-semibold opacity-80">{fmtDate(`${d}T12:00:00Z`, i18n.locale, 'UTC').split(' ')[0]}</span>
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
								class="min-h-12 cursor-pointer rounded-xl border px-1 py-1.5 text-center transition disabled:cursor-not-allowed disabled:opacity-35 {slot?.startMin === s.startMin ? 'border-primary bg-primary font-bold text-primary-foreground' : 'bg-card hover:border-primary/40'}">
								<span class="block text-sm font-semibold leading-5">{fmtTime(s.startsAt, i18n.locale, userTz)}</span>
								{#if mode === 'group' && !isTrial && s.available}
									<span class="block text-[11px] opacity-80">{s.seatsLeft} {i18n.pick('مقاعد متبقية', 'seats left')}</span>
								{/if}
							</button>
						{/each}
					</div>
				{:else}
					<p class="rounded-2xl border bg-card px-4 py-8 text-center text-muted-foreground">{i18n.pick('لا توجد مواعيد في هذا اليوم، جرّب يومًا آخر.', 'No times on this day — try another day.')}</p>
				{/if}
			</section>

			<!-- Step 5: details -->
			<section>
				<h2 class="font-display text-lg font-bold">5 · {i18n.pick('بياناتك', 'Your details')}</h2>
				<div class="mt-3 grid gap-4 rounded-3xl border bg-card p-5 shadow-soft sm:grid-cols-2">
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
								<Input id="bp" dir="ltr" class="text-start" value={field.state.value} oninput={(e) => field.handleChange((e.target as HTMLInputElement).value)} autocomplete="tel" placeholder="+20 100 000 0000" />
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
			<div class="glass fixed inset-x-0 bottom-0 z-40 border-t px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:static lg:border-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none">
				<div class="mx-auto flex w-full max-w-5xl items-center gap-3">
					<div class="min-w-0 flex-1 text-sm">
						<p class="truncate font-display font-bold">
							{trackLabel(track, i18n.locale)} · {isTrial ? i18n.pick('تجريبية مجانية', 'Free trial') : `${mode === 'group' ? i18n.t('group') : i18n.t('individual')} · ${selectedPackage ? (i18n.ar ? selectedPackage.nameAr : selectedPackage.nameEn) : ''}`}
						</p>
						<p class="truncate text-muted-foreground">
							{selectedTeacher ? (i18n.ar ? selectedTeacher.nameAr : selectedTeacher.nameEn) : i18n.pick('أي معلّم متاح', 'Any teacher')}
							{#if slot}· {fmtDate(slot.startsAt, i18n.locale, userTz)} {fmtTime(slot.startsAt, i18n.locale, userTz)}{:else}· {i18n.pick('اختر الوقت', 'pick a time')}{/if}
						</p>
					</div>
					<Button type="submit" size="lg" variant="gold" disabled={booking.isPending} class="shrink-0">
						{#if booking.isPending}<LoaderCircle class="h-5 w-5 animate-spin" />{/if}
						{i18n.pick('تأكيد الحجز', 'Confirm booking')}
					</Button>
				</div>
			</div>
		</form>
	{/if}
</main>
<Footer />
