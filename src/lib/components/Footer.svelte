<script lang="ts">
	import Mail from '@lucide/svelte/icons/mail';
	import MessageCircle from '@lucide/svelte/icons/message-circle';
	import Phone from '@lucide/svelte/icons/phone';
	import Clock from '@lucide/svelte/icons/clock';
	import Logo from './Logo.svelte';
	import { SITE } from '#lib/config.ts';
	import { i18n } from '#lib/i18n.svelte.ts';

	const platform = [
		{ href: '/', ar: 'الرئيسية', en: 'Home' },
		{ href: '/plan', ar: 'خطة الحفظ', en: 'Memorization plan' },
		{ href: '/library', ar: 'المكتبة والمسارات', en: 'Library & tracks' },
		{ href: '/halaqat', ar: 'الحلقات المباشرة', en: 'Live halaqat' },
		{ href: '/teachers', ar: 'الشيخ محمد الكومي', en: 'Sheikh Mohamed El-Koumi' },
		{ href: '/pricing', ar: 'الباقات', en: 'Packages' },
		{ href: '/about', ar: 'عن الشيخ محمد الكومي', en: 'About Sheikh Mohamed' }
	];
	const help = [
		{ href: '/book?trial=1', ar: 'حصة تجريبية مجانية', en: 'Free trial class' },
		{ href: '/#faq', ar: 'الأسئلة الشائعة', en: 'FAQ' },
		{ href: '/login', ar: 'تسجيل الدخول', en: 'Sign in' },
		{ href: '/contact', ar: 'تواصل معنا', en: 'Contact us' }
	];
</script>

<footer class="panel-deep relative mt-20 overflow-hidden">
	<div class="pattern-star pointer-events-none absolute inset-0 opacity-60" aria-hidden="true"></div>
	<div class="ornament-line relative" aria-hidden="true"></div>
	<div
		class="relative mx-auto grid w-full max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]"
	>
		<div>
			<Logo light />
			<p class="mt-4 max-w-sm text-sm leading-7 text-white/75">
				{i18n.pick(
					'منصة لتحفيظ القرآن الكريم وتعليمه أونلاين: خطة حفظ يومية واضحة، حلقات مباشرة فردية وجماعية، ومتابعة للورد والمراجعة — للكبار والأطفال، من أي مكان في العالم.',
					'Online Quran memorization and teaching: a clear daily plan, live 1-on-1 and group halaqat, and follow-up on your wird and revision — for adults and kids, from anywhere.'
				)}
			</p>
			<p class="font-ayah mt-5 text-xl leading-relaxed text-gold">﴿ وَقُل رَّبِّ زِدْنِي عِلْمًا ﴾</p>
		</div>
		<nav aria-label={i18n.pick('المنصة', 'Platform')}>
			<h3 class="font-display flex items-center gap-2 font-black text-gold">
				<span class="h-1.5 w-1.5 rotate-45 bg-gold" aria-hidden="true"></span>
				{i18n.pick('المنصة', 'Platform')}
			</h3>
			<ul class="mt-2 grid text-sm">
				{#each platform as l}
					<li>
						<a
							class="flex min-h-11 items-center text-white/75 transition hover:text-white"
							href={l.href}>{i18n.ar ? l.ar : l.en}</a
						>
					</li>
				{/each}
			</ul>
		</nav>
		<nav aria-label={i18n.pick('المساعدة', 'Help')}>
			<h3 class="font-display flex items-center gap-2 font-black text-gold">
				<span class="h-1.5 w-1.5 rotate-45 bg-gold" aria-hidden="true"></span>
				{i18n.pick('المساعدة', 'Help')}
			</h3>
			<ul class="mt-2 grid text-sm">
				{#each help as l}
					<li>
						<a
							class="flex min-h-11 items-center text-white/75 transition hover:text-white"
							href={l.href}>{i18n.ar ? l.ar : l.en}</a
						>
					</li>
				{/each}
			</ul>
		</nav>
		<div>
			<h3 class="font-display flex items-center gap-2 font-black text-gold">
				<span class="h-1.5 w-1.5 rotate-45 bg-gold" aria-hidden="true"></span>
				{i18n.pick('تواصل مباشر', 'Contact us directly')}
			</h3>
			<a
				href={SITE.whatsappLink}
				target="_blank"
				rel="noreferrer"
				class="gold-cta font-display mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-full px-5 font-black transition hover:brightness-105 active:scale-[0.99] sm:w-auto"
			>
				<MessageCircle class="h-5 w-5 shrink-0" />
				{i18n.pick('راسلنا على واتساب', 'Message us on WhatsApp')}
			</a>
			<ul class="mt-3 grid text-sm">
				<li>
					<a
						class="flex min-h-11 items-center gap-2 text-white/75 transition hover:text-white"
						href={SITE.whatsappLink}
						target="_blank"
						rel="noreferrer"
					>
						<MessageCircle class="h-4 w-4 shrink-0 text-gold" /><span dir="ltr">{SITE.whatsapp}</span>
					</a>
				</li>
				<li>
					<a
						class="flex min-h-11 items-center gap-2 text-white/75 transition hover:text-white"
						href="mailto:{SITE.email}"
					>
						<Mail class="h-4 w-4 shrink-0 text-gold" /><span dir="ltr" class="break-all">{SITE.email}</span>
					</a>
				</li>
				<li>
					<a
						class="flex min-h-11 items-center gap-2 text-white/75 transition hover:text-white"
						href="tel:{SITE.phone.replaceAll(' ', '')}"
					>
						<Phone class="h-4 w-4 shrink-0 text-gold" /><span dir="ltr">{SITE.phone}</span>
					</a>
				</li>
				<li class="flex min-h-11 items-center gap-2 text-white/60">
					<Clock class="h-4 w-4 shrink-0 text-gold" />
					<span>{i18n.ar ? SITE.hoursAr : SITE.hoursEn}</span>
				</li>
			</ul>
		</div>
	</div>
	<div class="relative border-t border-white/10 px-4 py-4 text-center text-xs text-white/55">
		© {new Date().getFullYear()}
		{i18n.pick('نور — جميع الحقوق محفوظة', 'Noor — All rights reserved')}
	</div>
</footer>
