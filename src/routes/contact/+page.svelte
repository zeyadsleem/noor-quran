<script lang="ts">
	import { createForm } from '@tanstack/svelte-form';
	import Seo from '#lib/features/layout/Seo.svelte';
	import { z } from 'zod';
	import { toast } from 'svelte-sonner';
	import Mail from '@lucide/svelte/icons/mail';
	import MessageCircle from '@lucide/svelte/icons/message-circle';
	import Phone from '@lucide/svelte/icons/phone';
	import Clock from '@lucide/svelte/icons/clock';
	import Send from '@lucide/svelte/icons/send';
	import Header from '#lib/features/layout/Header.svelte';
	import Footer from '#lib/features/layout/Footer.svelte';
	import { Input } from '#lib/ui/input/index.ts';
	import { Label } from '#lib/ui/label/index.ts';
	import { Textarea } from '#lib/ui/textarea/index.ts';
	import { SITE } from '#lib/domain/catalog.ts';
	import { i18n } from '#lib/i18n.svelte.ts';
	import type { PageData } from './$types';
	let { data }: { data: PageData } = $props();
	let sent = $state(false);
	import { rpc } from '#lib/rpc/client.ts';
	// One idempotency key per message intent: a retry after a lost
	// response replays instead of storing the message twice.
	let contactKey = crypto.randomUUID();
	let lastFingerprint = '';

	const form = createForm(() => ({
		defaultValues: { name: '', email: '', phone: '', message: '' },
		validators: {
			onSubmit: z.object({
				name: z.string().trim().min(2, 'اكتب اسمك'),
				email: z.email('اكتب بريدًا صحيحًا'),
				phone: z.string().max(24),
				message: z.string().trim().min(5, 'اكتب رسالتك')
			})
		},
		onSubmit: async ({ value }) => {
			try {
				const fingerprint = JSON.stringify(value);
				if (fingerprint !== lastFingerprint) {
					lastFingerprint = fingerprint;
					contactKey = crypto.randomUUID();
				}
				await rpc.contact({
					...value,
					phone: value.phone || undefined,
					idempotencyKey: contactKey
				});
				sent = true;
				toast.success(i18n.pick('وصلتنا رسالتك، سنرد قريبًا', 'Message received — we will reply soon'));
			} catch {
				toast.error(i18n.pick('تعذّر الإرسال، حاول مرة أخرى', 'Could not send, try again'));
			}
		}
	}));
</script>

<Seo
	path="/contact"
	titleAr="تواصل معنا | نور"
	titleEn="Contact | Noor"
	descriptionAr="تواصل مع نور للاستفسار عن حصص تحفيظ القرآن الكريم أونلاين والباقات الفردية والجماعية والحصة التجريبية المجانية."
	descriptionEn="Contact Noor about live online Quran memorization classes, 1-on-1 and group packages, and the free trial class."
/>
<Header user={data.user} role={data.role} />
<main class="pattern-star-light mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
	<div class="panel-deep relative overflow-hidden rounded-[2rem] border border-gold/25 px-6 py-7 shadow-lift sm:px-8">
		<div class="pattern-star pointer-events-none absolute inset-0" aria-hidden="true"></div>
		<div class="relative">
			<p class="font-ayah text-lg leading-8 text-gold/90"><bdi dir="rtl">﴿وَقُل رَّبِّ زِدْنِي عِلْمًا﴾</bdi></p>
			<h1 class="mt-1 font-display text-[clamp(1.7rem,6vw,2.6rem)] font-black">{i18n.t('nav_contact')}</h1>
			<p class="mt-2 max-w-2xl leading-8 text-white/75">
				{i18n.pick('راسلنا واتساب أو املأ النموذج.', 'Message us on WhatsApp or use the form.')}
			</p>
		</div>
	</div>
	<div class="mt-8 grid gap-4 lg:grid-cols-5">
		<div class="grid content-start gap-3 lg:col-span-2">
			<a href={SITE.whatsappLink} target="_blank" rel="noreferrer" class="panel-deep relative flex min-h-16 items-center gap-3 overflow-hidden rounded-[1.75rem] border border-gold/30 p-4 shadow-lift transition hover:border-gold/60">
				<span class="pattern-star pointer-events-none absolute inset-0" aria-hidden="true"></span>
				<span class="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-t-full rounded-b-xl border border-gold/50 bg-white/10 text-gold"><MessageCircle class="h-5 w-5" /></span>
				<span class="relative min-w-0"><span class="block font-display font-black text-white">WhatsApp</span><span dir="ltr" class="block text-sm text-white/70">{SITE.whatsapp}</span></span>
			</a>
			<a href="mailto:{SITE.email}" class="flex min-h-16 items-center gap-3 rounded-[1.75rem] border bg-card p-4 shadow-soft transition hover:border-gold/60">
				<span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-t-full rounded-b-xl bg-sand text-amber-800 dark:bg-gold/15 dark:text-gold"><Mail class="h-5 w-5" /></span>
				<span class="min-w-0"><span class="block font-display font-bold">{i18n.pick('البريد الإلكتروني', 'Email')}</span><span dir="ltr" class="block break-all text-sm text-muted-foreground">{SITE.email}</span></span>
			</a>
			<a href="tel:{SITE.phone.replaceAll(' ', '')}" class="flex min-h-16 items-center gap-3 rounded-[1.75rem] border bg-card p-4 shadow-soft transition hover:border-gold/60">
				<span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-t-full rounded-b-xl bg-sand text-amber-800 dark:bg-gold/15 dark:text-gold"><Phone class="h-5 w-5" /></span>
				<span class="min-w-0"><span class="block font-display font-bold">{i18n.pick('الهاتف', 'Phone')}</span><span dir="ltr" class="block text-sm text-muted-foreground">{SITE.phone}</span></span>
			</a>
			<p class="flex items-center gap-2 px-1 text-sm text-muted-foreground"><Clock class="h-4 w-4 shrink-0 text-gold" />{i18n.ar ? SITE.hoursAr : SITE.hoursEn}</p>
		</div>

		<div class="pattern-star-light rounded-[1.75rem] border border-gold/30 bg-card p-5 shadow-soft sm:p-6 lg:col-span-3">
			{#if sent}
				<div class="py-10 text-center">
					<Send class="rtl-flip mx-auto h-10 w-10 text-gold" />
					<p class="mt-3 font-display text-lg font-bold">{i18n.pick('شكرًا لتواصلك مع نور', 'Thanks for contacting Noor')}</p>
					<p class="mt-1 text-sm text-muted-foreground">{i18n.pick('سنرد عليك في أقرب وقت خلال ساعات العمل.', 'We will reply as soon as possible during working hours.')}</p>
				</div>
			{:else}
				<form onsubmit={(e) => { e.preventDefault(); form.handleSubmit(); }} class="grid gap-4" novalidate>
					<div class="grid gap-4 sm:grid-cols-2">
						<form.Field name="name">{#snippet children(field)}
							<div class="grid gap-1.5"><Label for="cn">{i18n.pick('الاسم', 'Name')}</Label>
							<Input id="cn" value={field.state.value} oninput={(e) => field.handleChange((e.target as HTMLInputElement).value)} autocomplete="name" />
							{#if field.state.meta.errors.length}<p class="text-sm text-destructive">{String(field.state.meta.errors[0]?.message ?? '')}</p>{/if}</div>
						{/snippet}</form.Field>
						<form.Field name="email">{#snippet children(field)}
							<div class="grid gap-1.5"><Label for="ce">{i18n.pick('البريد الإلكتروني', 'Email')}</Label>
							<Input id="ce" type="email" dir="ltr" class="text-start" value={field.state.value} oninput={(e) => field.handleChange((e.target as HTMLInputElement).value)} autocomplete="email" />
							{#if field.state.meta.errors.length}<p class="text-sm text-destructive">{String(field.state.meta.errors[0]?.message ?? '')}</p>{/if}</div>
						{/snippet}</form.Field>
					</div>
					<form.Field name="phone">{#snippet children(field)}
						<div class="grid gap-1.5"><Label for="cp">{i18n.pick('الهاتف (اختياري)', 'Phone (optional)')}</Label>
						<Input id="cp" dir="ltr" class="text-start" value={field.state.value} oninput={(e) => field.handleChange((e.target as HTMLInputElement).value)} autocomplete="tel" inputmode="tel" /></div>
					{/snippet}</form.Field>
					<form.Field name="message">{#snippet children(field)}
						<div class="grid gap-1.5"><Label for="cm">{i18n.pick('رسالتك', 'Your message')}</Label>
						<Textarea id="cm" rows={5} value={field.state.value} oninput={(e) => field.handleChange((e.target as HTMLTextAreaElement).value)} placeholder={i18n.pick('كيف نقدر نساعدك؟', 'How can we help?')} />
						{#if field.state.meta.errors.length}<p class="text-sm text-destructive">{String(field.state.meta.errors[0]?.message ?? '')}</p>{/if}</div>
					{/snippet}</form.Field>
					<button type="submit" class="gold-cta inline-flex min-h-[52px] w-full cursor-pointer items-center justify-center gap-2 rounded-2xl px-7 font-display text-base font-black transition hover:brightness-105 active:scale-[0.98] sm:w-auto"><Send class="rtl-flip h-4 w-4" />{i18n.pick('إرسال الرسالة', 'Send message')}</button>
				</form>
			{/if}
		</div>
	</div>
</main>
<Footer />
