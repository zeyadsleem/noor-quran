<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { toast } from 'svelte-sonner';
	import Eye from '@lucide/svelte/icons/eye';
	import EyeOff from '@lucide/svelte/icons/eye-off';
	import GraduationCap from '@lucide/svelte/icons/graduation-cap';
	import LoaderCircle from '@lucide/svelte/icons/loader-circle';
	import LogIn from '@lucide/svelte/icons/log-in';
	import User from '@lucide/svelte/icons/user';
	import Logo from '#lib/components/Logo.svelte';
	import LocaleToggle from '#lib/components/LocaleToggle.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import { Label } from '#lib/components/ui/label/index.ts';
	import { signIn } from '#lib/auth-client.ts';
	import { i18n } from '#lib/i18n.svelte.ts';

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
			const res = await fetch('/api/me').then((r) => r.json()).catch(() => null) as { profile?: { role?: string } } | null;
			await goto(res?.profile?.role && res.profile.role !== 'student' ? '/teacher' : '/dashboard', { invalidateAll: true });
		} finally { loading = false; }
	}
</script>

<svelte:head><title>{i18n.pick('تسجيل الدخول | نور', 'Sign in | Noor')}</title></svelte:head>
<main class="mesh-bg geo-pattern-light flex min-h-dvh flex-col px-4 py-6 sm:px-6">
	<div class="mx-auto flex w-full max-w-6xl items-center justify-between">
		<Logo /><LocaleToggle />
	</div>
	<div class="mx-auto my-auto w-full max-w-md py-10">
		<div class="rounded-[2rem] border bg-card p-6 shadow-lift sm:p-8">
			<h1 class="font-display text-[clamp(1.5rem,6vw,2rem)] font-black">{i18n.pick('أهلًا بعودتك', 'Welcome back')}</h1>
			<p class="mt-1 text-sm text-muted-foreground">{i18n.pick('سجّل دخولك لمتابعة حصصك وتقدمك.', 'Sign in to follow your classes and progress.')}</p>
			<form class="mt-6 grid gap-4" onsubmit={(e) => { e.preventDefault(); doSignIn(email, password); }}>
				<div class="grid gap-1.5">
					<Label for="email">{i18n.pick('البريد الإلكتروني', 'Email')}</Label>
					<Input id="email" type="email" dir="ltr" class="text-start" bind:value={email} autocomplete="email" required placeholder="you@example.com" />
				</div>
				<div class="grid gap-1.5">
					<Label for="password">{i18n.pick('كلمة المرور', 'Password')}</Label>
					<div class="relative">
						<Input id="password" type={show ? 'text' : 'password'} dir="ltr" class="pe-12 text-start" bind:value={password} autocomplete="current-password" required placeholder="••••••••" />
						<button type="button" onclick={() => (show = !show)} aria-label="Toggle password visibility"
							class="absolute end-1 top-1/2 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-xl text-muted-foreground hover:bg-accent/60">
							{#if show}<EyeOff class="h-5 w-5" />{:else}<Eye class="h-5 w-5" />{/if}
						</button>
					</div>
				</div>
				{#if errorMsg}<p class="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive" role="alert">{errorMsg}</p>{/if}
				<Button type="submit" size="lg" disabled={loading} class="w-full">
					{#if loading}<LoaderCircle class="h-5 w-5 animate-spin" />{:else}<LogIn class="h-5 w-5" />{/if}
					{i18n.t('nav_login')}
				</Button>
			</form>
			<div class="mt-6 border-t pt-5">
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
				<a href="/signup" class="font-bold text-primary hover:underline">{i18n.pick('أنشئ حسابًا', 'Create an account')}</a>
			</p>
		</div>
	</div>
</main>
