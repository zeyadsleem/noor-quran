<script lang="ts">
	import { goto } from '$app/navigation';
	import Seo from '#lib/features/layout/Seo.svelte';
	import { toast } from 'svelte-sonner';
	import LoaderCircle from '@lucide/svelte/icons/loader-circle';
	import UserPlus from '@lucide/svelte/icons/user-plus';
	import BookOpenCheck from '@lucide/svelte/icons/book-open-check';
	import Flame from '@lucide/svelte/icons/flame';
	import RotateCcw from '@lucide/svelte/icons/rotate-ccw';
	import Logo from '#lib/features/layout/Logo.svelte';
	import LocaleToggle from '#lib/features/layout/LocaleToggle.svelte';
	import { Input } from '#lib/ui/input/index.ts';
	import { Label } from '#lib/ui/label/index.ts';
	import { signUp } from '#lib/auth-client.ts';
	import { i18n } from '#lib/i18n.svelte.ts';

	let name = $state(''); let email = $state(''); let password = $state('');
	let loading = $state(false); let errorMsg = $state('');

	async function submit(e: Event) {
		e.preventDefault();
		if (password.length < 8) {
			errorMsg = i18n.pick('كلمة المرور ٨ أحرف على الأقل.', 'Password must be at least 8 characters.');
			return;
		}
		loading = true; errorMsg = '';
		try {
			const { error } = await signUp.email({ name: name.trim(), email: email.trim(), password });
			if (error) {
				errorMsg = error.message ?? i18n.pick('تعذّر إنشاء الحساب.', 'Could not create account.');
				toast.error(errorMsg);
				return;
			}
			toast.success(i18n.pick('أهلًا بك في نور', 'Welcome to Noor'));
			await goto('/dashboard', { invalidateAll: true });
		} finally { loading = false; }
	}
</script>
<Seo
	path="/signup"
	titleAr="إنشاء حساب | نور"
	titleEn="Create account | Noor"
	descriptionAr="أنشئ حسابك في نور واحجز حصتك التجريبية المجانية."
	descriptionEn="Create your Noor account and book your free trial class."
	noindex
/>
<main class="pattern-star-light flex min-h-dvh flex-col px-4 py-6 sm:px-6">
	<div class="mx-auto flex w-full max-w-5xl items-center justify-between"><Logo /><LocaleToggle /></div>
	<div class="mx-auto my-auto w-full max-w-5xl py-8">
		<div class="grid overflow-hidden rounded-[2rem] border border-gold/30 bg-card shadow-lift lg:grid-cols-2">
			<div class="panel-deep relative overflow-hidden">
				<div class="pattern-star pointer-events-none absolute inset-0" aria-hidden="true"></div>
				<div class="relative flex h-full flex-col p-6 sm:p-8">
					<p class="font-ayah text-xl leading-9 text-gold"><bdi dir="rtl">﴿خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ﴾</bdi></p>
					<h2 class="mt-2 font-display text-2xl font-black leading-snug">{i18n.pick('ابدأ رحلتك مع القرآن خطوة بخطوة', 'Start your Quran journey, step by step')}</h2>
					<img src="/img/hero-mushaf.webp" width="1600" height="900" alt={i18n.pick('مصحف مفتوح', 'An open mushaf')} class="arch-top mt-5 aspect-[16/9] w-full border border-gold/40 object-cover object-center shadow-lift lg:aspect-auto lg:min-h-0 lg:flex-1" loading="lazy" />
					<ul class="mt-5 grid gap-2.5 text-sm font-semibold text-white/85">
						<li class="flex items-center gap-2.5"><BookOpenCheck class="h-5 w-5 shrink-0 text-gold" />{i18n.pick('خطة حفظ ومراجعة على مقاس مستواك', 'A memorization & review plan matched to your level')}</li>
						<li class="flex items-center gap-2.5"><Flame class="h-5 w-5 shrink-0 text-gold" />{i18n.pick('ورد يومي وسلسلة أيام تحفّزك', 'A daily wird and streak to keep you going')}</li>
						<li class="flex items-center gap-2.5"><RotateCcw class="h-5 w-5 shrink-0 text-gold" />{i18n.pick('مراجعة دورية حتى يثبت الحفظ', 'Regular review until it sticks')}</li>
					</ul>
				</div>
			</div>
			<div class="pattern-star-light p-6 sm:p-8">
				<h1 class="font-display text-[clamp(1.5rem,6vw,2rem)] font-black">{i18n.pick('أنشئ حسابك في نور', 'Create your Noor account')}</h1>
				<p class="mt-1 text-sm text-muted-foreground">{i18n.pick('تابع حصصك ورصيد باقتك وتقدمك في الحفظ من مكان واحد.', 'Follow your classes, package balance and memorization progress in one place.')}</p>
				<div class="ornament-line my-5" aria-hidden="true"></div>
				<form class="grid gap-4" onsubmit={submit}>
					<div class="grid gap-1.5">
						<Label for="name">{i18n.pick('الاسم الكامل', 'Full name')}</Label>
						<Input id="name" class="min-h-12" bind:value={name} autocomplete="name" required placeholder={i18n.pick('مثال: أحمد محمد', 'e.g. Ahmed Mohamed')} />
					</div>
					<div class="grid gap-1.5">
						<Label for="email">{i18n.pick('البريد الإلكتروني', 'Email')}</Label>
						<Input id="email" type="email" dir="ltr" class="min-h-12 text-start" bind:value={email} autocomplete="email" required placeholder="you@example.com" />
					</div>
					<div class="grid gap-1.5">
						<Label for="password">{i18n.pick('كلمة المرور', 'Password')}</Label>
						<Input id="password" type="password" dir="ltr" class="min-h-12 text-start" bind:value={password} autocomplete="new-password" required placeholder="••••••••" />
						<p class="text-xs text-muted-foreground">{i18n.pick('٨ أحرف على الأقل', 'At least 8 characters')}</p>
					</div>
					{#if errorMsg}<p class="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive" role="alert">{errorMsg}</p>{/if}
					<button type="submit" disabled={loading} class="gold-cta inline-flex min-h-[52px] w-full cursor-pointer items-center justify-center gap-2 rounded-2xl font-display text-base font-black transition hover:brightness-105 active:scale-[0.98] disabled:opacity-60">
						{#if loading}<LoaderCircle class="h-5 w-5 animate-spin" />{:else}<UserPlus class="h-5 w-5" />{/if}
						{i18n.pick('إنشاء الحساب', 'Create account')}
					</button>
				</form>
				<p class="mt-5 text-center text-sm text-muted-foreground">
					{i18n.pick('عندك حساب بالفعل؟', 'Already have an account?')}
					<a href="/login" class="inline-flex min-h-11 items-center font-black text-amber-700 hover:underline dark:text-gold">{i18n.t('nav_login')}</a>
				</p>
			</div>
		</div>
	</div>
</main>
