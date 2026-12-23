<script lang="ts">
	import { goto } from '$app/navigation';
	import Seo from '#lib/features/layout/Seo.svelte';
	import { page } from '$app/state';
	import { toast } from 'svelte-sonner';
	import Eye from '@lucide/svelte/icons/eye';
	import EyeOff from '@lucide/svelte/icons/eye-off';
	import GraduationCap from '@lucide/svelte/icons/graduation-cap';
	import LoaderCircle from '@lucide/svelte/icons/loader-circle';
	import LogIn from '@lucide/svelte/icons/log-in';
	import BookOpenCheck from '@lucide/svelte/icons/book-open-check';
	import Flame from '@lucide/svelte/icons/flame';
	import RotateCcw from '@lucide/svelte/icons/rotate-ccw';
	import User from '@lucide/svelte/icons/user';
	import Logo from '#lib/features/layout/Logo.svelte';
	import LocaleToggle from '#lib/features/layout/LocaleToggle.svelte';
	import { Button } from '#lib/ui/button/index.ts';
	import { Input } from '#lib/ui/input/index.ts';
	import { Label } from '#lib/ui/label/index.ts';
	import { signIn } from '#lib/auth-client.ts';
	import { i18n } from '#lib/i18n.svelte.ts';
	import { rpc } from '#lib/rpc/client.ts';

	let email = $state(page.url.searchParams.get('demo') === 'teacher' ? 'teacher@noor.app' : page.url.searchParams.get('demo') ? 'demo@noor.app' : '');
	let password = $state(page.url.searchParams.get('demo') ? 'demo1234' : '');
	let show = $state(false);
	let loading = $state(false);
	let errorMsg = $state('');

	async function doSignIn(mail: string, pass: string) {
		loading = true; errorMsg = '';
		try {
			const { error } = await signIn.email({ email: mail.trim(), password: pass });
			if (error) {
				errorMsg = i18n.pick('البريد الإلكتروني أو كلمة المرور غير صحيحة.', 'Email or password is incorrect.');
				toast.error(errorMsg);
				return;
			}
			toast.success(i18n.pick('أهلًا بعودتك إلى نور', 'Welcome back to Noor'));
			const me = await rpc.me({}).catch(() => null);
			await goto(me?.profile.role && me.profile.role !== 'student' ? '/teacher' : '/dashboard', { invalidateAll: true });
		} finally { loading = false; }
	}
</script>
<Seo
	path="/login"
	titleAr="تسجيل الدخول | نور"
	titleEn="Sign in | Noor"
	descriptionAr="تسجيل الدخول إلى حسابك في نور لمتابعة حصصك وتقدمك."
	descriptionEn="Sign in to your Noor account to follow your classes and progress."
	noindex
/>
<main class="pattern-star-light flex min-h-dvh flex-col px-4 py-6 sm:px-6">
	<div class="mx-auto flex w-full max-w-5xl items-center justify-between">
		<Logo /><LocaleToggle />
	</div>
	<div class="mx-auto my-auto w-full max-w-5xl py-8">
		<div class="grid overflow-hidden rounded-[2rem] border border-gold/30 bg-card shadow-lift lg:grid-cols-2">
			<div class="panel-deep relative overflow-hidden">
				<div class="pattern-star pointer-events-none absolute inset-0" aria-hidden="true"></div>
				<div class="relative flex h-full flex-col p-6 sm:p-8">
					<p class="font-ayah text-xl leading-9 text-gold"><bdi dir="rtl">﴿وَرَتِّلِ الْقُرْآنَ تَرْتِيلًا﴾</bdi></p>
					<h2 class="mt-2 font-display text-2xl font-black leading-snug">{i18n.pick('وردك اليومي بانتظارك', 'Your daily wird is waiting')}</h2>
					<img src="/img/live-lesson.webp" width="1000" height="1250" alt={i18n.pick('حصة قرآن مباشرة', 'A live Quran class')} class="arch-top mt-5 aspect-[16/9] w-full border border-gold/40 object-cover shadow-lift lg:aspect-auto lg:min-h-0 lg:flex-1" loading="lazy" />
					<ul class="mt-5 grid gap-2.5 text-sm font-semibold text-white/85">
						<li class="flex items-center gap-2.5"><BookOpenCheck class="h-5 w-5 shrink-0 text-gold" />{i18n.pick('ورد اليوم: حفظ جديد ومراجعة', "Today's wird: new memorization & review")}</li>
						<li class="flex items-center gap-2.5"><Flame class="h-5 w-5 shrink-0 text-gold" />{i18n.pick('سلسلة أيامك وخريطة الأجزاء الثلاثين', 'Your day streak & the 30-juz map')}</li>
						<li class="flex items-center gap-2.5"><RotateCcw class="h-5 w-5 shrink-0 text-gold" />{i18n.pick('تقرير أسبوعي وملاحظات معلّمك', "Weekly report & your teacher's notes")}</li>
					</ul>
				</div>
			</div>
			<div class="pattern-star-light p-6 sm:p-8">
				<h1 class="font-display text-[clamp(1.5rem,6vw,2rem)] font-black">{i18n.pick('أهلًا بعودتك', 'Welcome back')}</h1>
				<p class="mt-1 text-sm text-muted-foreground">{i18n.pick('سجّل دخولك لمتابعة حصصك وتقدمك.', 'Sign in to follow your classes and progress.')}</p>
				<div class="ornament-line my-5" aria-hidden="true"></div>
				<form class="grid gap-4" onsubmit={(e) => { e.preventDefault(); doSignIn(email, password); }}>
					<div class="grid gap-1.5">
						<Label for="email">{i18n.pick('البريد الإلكتروني', 'Email')}</Label>
						<Input id="email" type="email" dir="ltr" class="min-h-12 text-start" bind:value={email} autocomplete="email" required placeholder="you@example.com" />
					</div>
					<div class="grid gap-1.5">
						<Label for="password">{i18n.pick('كلمة المرور', 'Password')}</Label>
						<div class="relative" dir="ltr">
							<Input id="password" type={show ? 'text' : 'password'} dir="ltr" class="min-h-12 pe-12 text-start" bind:value={password} autocomplete="current-password" required placeholder="••••••••" />
							<button type="button" onclick={() => (show = !show)} aria-label="Toggle password visibility"
								class="absolute end-1 top-1/2 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-xl text-muted-foreground hover:bg-accent/60">
								{#if show}<EyeOff class="h-5 w-5" />{:else}<Eye class="h-5 w-5" />{/if}
							</button>
						</div>
					</div>
					{#if errorMsg}<p class="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive" role="alert">{errorMsg}</p>{/if}
					<button type="submit" disabled={loading} class="gold-cta inline-flex min-h-[52px] w-full cursor-pointer items-center justify-center gap-2 rounded-2xl font-display text-base font-black transition hover:brightness-105 active:scale-[0.98] disabled:opacity-60">
						{#if loading}<LoaderCircle class="h-5 w-5 animate-spin" />{:else}<LogIn class="rtl-flip h-5 w-5" />{/if}
						{i18n.t('nav_login')}
					</button>
				</form>
				<div class="mt-6 border-t border-dashed border-gold/40 pt-5">
					<p class="text-center text-sm font-semibold text-muted-foreground">{i18n.pick('حسابات تجريبية للعرض', 'Demo accounts')}</p>
					<div class="mt-3 grid gap-2 min-[420px]:grid-cols-2">
						<Button variant="outline" disabled={loading} onclick={() => doSignIn('demo@noor.app', 'demo1234')}>
							<User class="h-4 w-4" />{i18n.pick('طالب تجريبي', 'Demo student')}
						</Button>
						<Button variant="outline" disabled={loading} onclick={() => doSignIn('teacher@noor.app', 'demo1234')}>
							<GraduationCap class="h-4 w-4" />{i18n.pick('معلّم / إدارة', 'Teacher / admin')}
						</Button>
					</div>
					<p class="mt-2 text-center text-xs text-muted-foreground" dir="ltr">demo@noor.app · teacher@noor.app / demo1234</p>
				</div>
				<p class="mt-5 text-center text-sm text-muted-foreground">
					{i18n.pick('جديد في نور؟', 'New to Noor?')}
					<a href="/signup" class="inline-flex min-h-11 items-center font-black text-amber-700 hover:underline dark:text-gold">{i18n.pick('أنشئ حسابًا', 'Create an account')}</a>
				</p>
			</div>
		</div>
	</div>
</main>
