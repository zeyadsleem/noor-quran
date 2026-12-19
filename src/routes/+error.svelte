<script lang="ts">
	import { page } from '$app/state';
	import Compass from '@lucide/svelte/icons/compass';
	import Logo from '#lib/components/Logo.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { i18n } from '#lib/i18n.svelte.ts';
</script>

<main class="mesh-bg flex min-h-dvh flex-col px-4 py-6">
	<Logo />
	<div class="mx-auto my-auto max-w-md text-center">
		<Compass class="mx-auto h-14 w-14 text-primary" />
		<h1 class="mt-4 font-display text-3xl font-black">{page.status}</h1>
		<p class="mt-2 text-muted-foreground">{i18n.pick('هذه الصفحة غير موجودة أو حدث خطأ غير متوقع.', 'This page does not exist or something went wrong.')}</p>
		<Button href="/" size="lg" class="mt-6">{i18n.pick('العودة للرئيسية', 'Back home')}</Button>
	</div>
</main>
