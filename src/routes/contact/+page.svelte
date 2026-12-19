<script lang="ts">
	import { createForm } from '@tanstack/svelte-form';
	import { z } from 'zod';
	import { toast } from 'svelte-sonner';
	import Mail from '@lucide/svelte/icons/mail';
	import MessageCircle from '@lucide/svelte/icons/message-circle';
	import Phone from '@lucide/svelte/icons/phone';
	import Clock from '@lucide/svelte/icons/clock';
	import Send from '@lucide/svelte/icons/send';
	import Header from '#lib/components/Header.svelte';
	import Footer from '#lib/components/Footer.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import { Label } from '#lib/components/ui/label/index.ts';
	import { Textarea } from '#lib/components/ui/textarea/index.ts';
	import { SITE } from '#lib/config.ts';
	import { i18n } from '#lib/i18n.svelte.ts';
	import type { PageData } from './$types';
	let { data }: { data: PageData } = $props();
	let sent = $state(false);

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
			const res = await fetch('/api/contact', {
				method: 'POST', headers: { 'content-type': 'application/json' },
				body: JSON.stringify(value)
			});
			if (res.ok) { sent = true; toast.success(i18n.pick('وصلتنا رسالتك، سنرد قريبًا', 'Message received — we will reply soon')); }
			else toast.error(i18n.pick('تعذّر الإرسال، حاول مرة أخرى', 'Could not send, try again'));
		}
	}));
</script>

<svelte:head><title>{i18n.pick('تواصل معنا | نور', 'Contact | Noor')}</title></svelte:head>
<Header user={data.user} role={data.role} />
<main class="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
	<h1 class="font-display text-[clamp(1.8rem,6vw,2.8rem)] font-black">{i18n.t('nav_contact')}</h1>
	<p class="mt-2 max-w-2xl text-muted-foreground">
		{i18n.pick('عندك سؤال عن المسارات أو الباقات أو المواعيد؟ راسلنا واتساب أو املأ النموذج وسنرد عليك.', 'Questions about tracks, packages or times? Message us on WhatsApp or use the form and we will reply.')}
	</p>
	<div class="mt-8 grid gap-4 lg:grid-cols-5">
		<div class="grid content-start gap-3 lg:col-span-2">
			<a href={SITE.whatsappLink} target="_blank" rel="noreferrer" class="flex min-h-16 items-center gap-3 rounded-3xl border bg-card p-4 shadow-soft transition hover:border-primary/40">
				<span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600"><MessageCircle class="h-5 w-5" /></span>
				<span class="min-w-0"><span class="block font-display font-bold">WhatsApp</span><span dir="ltr" class="block text-sm text-muted-foreground">{SITE.whatsapp}</span></span>
			</a>
			<a href="mailto:{SITE.email}" class="flex min-h-16 items-center gap-3 rounded-3xl border bg-card p-4 shadow-soft transition hover:border-primary/40">
				<span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary"><Mail class="h-5 w-5" /></span>
				<span class="min-w-0"><span class="block font-display font-bold">{i18n.pick('البريد الإلكتروني', 'Email')}</span><span dir="ltr" class="block break-all text-sm text-muted-foreground">{SITE.email}</span></span>
			</a>
			<a href="tel:{SITE.phone.replaceAll(' ', '')}" class="flex min-h-16 items-center gap-3 rounded-3xl border bg-card p-4 shadow-soft transition hover:border-primary/40">
				<span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gold/15 text-amber-700 dark:text-amber-300"><Phone class="h-5 w-5" /></span>
				<span class="min-w-0"><span class="block font-display font-bold">{i18n.pick('الهاتف', 'Phone')}</span><span dir="ltr" class="block text-sm text-muted-foreground">{SITE.phone}</span></span>
			</a>
			<p class="flex items-center gap-2 px-1 text-sm text-muted-foreground"><Clock class="h-4 w-4 shrink-0 text-primary" />{i18n.ar ? SITE.hoursAr : SITE.hoursEn}</p>
		</div>

		<div class="rounded-3xl border bg-card p-5 shadow-soft sm:p-6 lg:col-span-3">
			{#if sent}
				<div class="py-10 text-center">
					<Send class="mx-auto h-10 w-10 text-primary" />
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
						<Input id="cp" dir="ltr" class="text-start" value={field.state.value} oninput={(e) => field.handleChange((e.target as HTMLInputElement).value)} autocomplete="tel" /></div>
					{/snippet}</form.Field>
					<form.Field name="message">{#snippet children(field)}
						<div class="grid gap-1.5"><Label for="cm">{i18n.pick('رسالتك', 'Your message')}</Label>
						<Textarea id="cm" rows={5} value={field.state.value} oninput={(e) => field.handleChange((e.target as HTMLTextAreaElement).value)} placeholder={i18n.pick('كيف نقدر نساعدك؟', 'How can we help?')} />
						{#if field.state.meta.errors.length}<p class="text-sm text-destructive">{String(field.state.meta.errors[0]?.message ?? '')}</p>{/if}</div>
					{/snippet}</form.Field>
					<Button type="submit" size="lg" class="w-full sm:w-auto"><Send class="h-4 w-4" />{i18n.pick('إرسال الرسالة', 'Send message')}</Button>
				</form>
			{/if}
		</div>
	</div>
</main>
<Footer />
