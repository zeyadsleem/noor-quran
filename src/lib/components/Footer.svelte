<script lang="ts">
	import Mail from '@lucide/svelte/icons/mail';
	import MessageCircle from '@lucide/svelte/icons/message-circle';
	import Phone from '@lucide/svelte/icons/phone';
	import Logo from './Logo.svelte';
	import { SITE, TRACKS } from '#lib/config.ts';
	import { i18n } from '#lib/i18n.svelte.ts';
</script>

<footer class="brand-panel relative mt-20 overflow-hidden">
	<div class="geo-pattern absolute inset-0 opacity-60"></div>
	<div class="relative mx-auto grid w-full max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-3">
		<div>
			<Logo light />
			<p class="mt-4 max-w-sm text-sm leading-7 text-white/80">
				{i18n.pick('منصة لتعليم القرآن الكريم أونلاين بحصص مباشرة فردية وجماعية، للكبار والأطفال، من أي مكان في العالم.', 'Online Quran learning with live 1-on-1 and group classes for adults and kids, from anywhere in the world.')}
			</p>
		</div>
		<div>
			<h3 class="font-display font-bold">{i18n.t('nav_tracks')}</h3>
			<ul class="mt-3 grid gap-1 text-sm text-white/80">
				{#each TRACKS as t}
					<li><a class="flex min-h-11 items-center hover:text-white" href="/book?track={t.id}">{i18n.ar ? t.ar : t.en}</a></li>
				{/each}
			</ul>
		</div>
		<div>
			<h3 class="font-display font-bold">{i18n.t('nav_contact')}</h3>
			<ul class="mt-3 grid gap-1 text-sm text-white/80">
				<li><a class="flex min-h-11 items-center gap-2 hover:text-white" href={SITE.whatsappLink} target="_blank" rel="noreferrer"><MessageCircle class="h-4 w-4 shrink-0" /><span dir="ltr">{SITE.whatsapp}</span></a></li>
				<li><a class="flex min-h-11 items-center gap-2 hover:text-white" href="mailto:{SITE.email}"><Mail class="h-4 w-4 shrink-0" /><span dir="ltr" class="break-all">{SITE.email}</span></a></li>
				<li><a class="flex min-h-11 items-center gap-2 hover:text-white" href="tel:{SITE.phone.replaceAll(' ', '')}"><Phone class="h-4 w-4 shrink-0" /><span dir="ltr">{SITE.phone}</span></a></li>
			</ul>
			<p class="mt-2 text-xs text-white/60">{i18n.ar ? SITE.hoursAr : SITE.hoursEn}</p>
		</div>
	</div>
	<div class="relative border-t border-white/15 px-4 py-4 text-center text-xs text-white/60">
		© {new Date().getFullYear()} {i18n.pick('نور — جميع الحقوق محفوظة', 'Noor — All rights reserved')}
	</div>
</footer>
