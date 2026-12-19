<script lang="ts">
	import { goto } from '$app/navigation';
	import { toast } from 'svelte-sonner';
	import LoaderCircle from '@lucide/svelte/icons/loader-circle';
	import UserPlus from '@lucide/svelte/icons/user-plus';
	import Logo from '#lib/components/Logo.svelte';
	import LocaleToggle from '#lib/components/LocaleToggle.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import { Label } from '#lib/components/ui/label/index.ts';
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

<svelte:head><title>{i18n.pick('إنشاء حساب | نور', 'Create account | Noor')}</title></svelte:head>
<main class="mesh-bg geo-pattern-light flex min-h-dvh flex-col px-4 py-6 sm:px-6">
	<div class="mx-auto flex w-full max-w-6xl items-center justify-between"><Logo /><LocaleToggle /></div>
	<div class="mx-auto my-auto w-full max-w-md py-10">
		<div class="rounded-[2rem] border bg-card p-6 shadow-lift sm:p-8">
			<h1 class="font-display text-[clamp(1.5rem,6vw,2rem)] font-black">{i18n.pick('أنشئ حسابك في نور', 'Create your Noor account')}</h1>
			<p class="mt-1 text-sm text-muted-foreground">{i18n.pick('تابع حصصك ورصيد باقتك وتقدمك في الحفظ من مكان واحد.', 'Follow your classes, package balance and memorization progress in one place.')}</p>
			<form class="mt-6 grid gap-4" onsubmit={submit}>
				<div class="grid gap-1.5">
					<Label for="name">{i18n.pick('الاسم الكامل', 'Full name')}</Label>
					<Input id="name" bind:value={name} autocomplete="name" required placeholder={i18n.pick('مثال: أحمد محمد', 'e.g. Ahmed Mohamed')} />
				</div>
				<div class="grid gap-1.5">
					<Label for="email">{i18n.pick('البريد الإلكتروني', 'Email')}</Label>
					<Input id="email" type="email" dir="ltr" class="text-start" bind:value={email} autocomplete="email" required placeholder="you@example.com" />
				</div>
				<div class="grid gap-1.5">
					<Label for="password">{i18n.pick('كلمة المرور', 'Password')}</Label>
					<Input id="password" type="password" dir="ltr" class="text-start" bind:value={password} autocomplete="new-password" required placeholder="••••••••" />
					<p class="text-xs text-muted-foreground">{i18n.pick('٨ أحرف على الأقل', 'At least 8 characters')}</p>
				</div>
				{#if errorMsg}<p class="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive" role="alert">{errorMsg}</p>{/if}
				<Button type="submit" size="lg" disabled={loading} class="w-full">
					{#if loading}<LoaderCircle class="h-5 w-5 animate-spin" />{:else}<UserPlus class="h-5 w-5" />{/if}
					{i18n.pick('إنشاء الحساب', 'Create account')}
				</Button>
			</form>
			<p class="mt-5 text-center text-sm text-muted-foreground">
				{i18n.pick('عندك حساب بالفعل؟', 'Already have an account?')}
				<a href="/login" class="font-bold text-primary hover:underline">{i18n.t('nav_login')}</a>
			</p>
		</div>
	</div>
</main>
