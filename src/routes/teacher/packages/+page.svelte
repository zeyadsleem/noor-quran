<script lang="ts">
	import BellRing from '@lucide/svelte/icons/bell-ring';
	import Wallet from '@lucide/svelte/icons/wallet';
	import { Badge } from '#lib/ui/badge/index.ts';
	import { fmtDateTime } from '#lib/domain/format.ts';
	import { usagePercent } from '#lib/domain/booking.ts';
	import { i18n } from '#lib/i18n.svelte.ts';
	import type { PageData } from './$types';
	let { data }: { data: PageData } = $props();
</script>

<svelte:head><title>{i18n.pick('الباقات والاشتراكات | نور', 'Packages & subscriptions | Noor')}</title></svelte:head>
<div class="panel-deep relative overflow-hidden rounded-[2rem] border border-gold/25 px-5 py-6 shadow-lift sm:px-7">
	<div class="pattern-star pointer-events-none absolute inset-0" aria-hidden="true"></div>
	<div class="relative">
		<p class="font-ayah text-lg leading-8 text-gold/90"><bdi dir="rtl">﴿وَقُل رَّبِّ زِدْنِي عِلْمًا﴾</bdi></p>
		<h1 class="flex items-center gap-2 font-display text-[clamp(1.5rem,5.5vw,2.2rem)] font-black">
			<Wallet class="h-7 w-7 shrink-0 text-gold" />{i18n.pick('الباقات والاشتراكات', 'Packages & subscriptions')}
		</h1>
		<p class="mt-1 text-sm text-white/75">{data.subscriptions.length} {i18n.pick('اشتراك', 'subscriptions')}</p>
	</div>
</div>

<div class="mt-6 grid gap-3 sm:grid-cols-2">
	{#each data.subscriptions as s}
		<article class="pattern-star-light rounded-[1.75rem] border border-gold/25 bg-card p-4 shadow-soft">
			<div class="flex items-start justify-between gap-2">
				<div class="min-w-0">
					<p class="truncate font-display font-bold">{s.studentName}</p>
					<p dir="ltr" class="truncate text-start text-[13px] text-muted-foreground">{s.studentEmail}</p>
				</div>
				<Badge variant={s.remaining > 0 ? 'success' : 'outline'}>{s.remaining > 0 ? i18n.pick('نشطة', 'Active') : i18n.pick('منتهية', 'Exhausted')}</Badge>
			</div>
			<p class="mt-2 text-sm">
				{i18n.ar ? s.packageNameAr : s.packageNameEn} · {s.mode === 'group' ? i18n.t('group') : i18n.t('individual')}
				· <span dir="ltr">{s.priceEgp.toLocaleString(i18n.ar ? 'ar-EG' : 'en-US')}</span> {i18n.pick('ج.م', 'EGP')}
			</p>
			<div class="mt-2 h-2.5 overflow-hidden rounded-full bg-secondary" role="progressbar" aria-valuenow={usagePercent(s.totalSessions, s.usedSessions)} aria-valuemin="0" aria-valuemax="100">
				<div class="gold-cta h-full rounded-full" style="width:{usagePercent(s.totalSessions, s.usedSessions)}%"></div>
			</div>
			<p class="mt-1.5 text-xs text-muted-foreground">
				{i18n.pick('استُخدم', 'Used')} {s.usedSessions}/{s.totalSessions} · {i18n.pick('المتبقي', 'remaining')} {s.remaining}
			</p>
		</article>
	{/each}
</div>
{#if !data.subscriptions.length}
	<p class="arch-card pattern-star-light mt-6 border border-dashed border-gold/40 bg-card px-5 pb-6 pt-6 text-center text-muted-foreground shadow-soft">{i18n.pick('لا توجد اشتراكات بعد.', 'No subscriptions yet.')}</p>
{/if}

<section class="mt-10">
	<h2 class="flex items-center gap-2.5 font-display text-lg font-black">
		<BellRing class="h-5 w-5 text-gold" />{i18n.pick('صندوق التذكيرات', 'Reminders outbox')}
	</h2>
	<p class="mt-1 text-sm text-muted-foreground">
		{i18n.pick('تذكيرات محاكاة جاهزة للربط عبر Webhook أو واتساب/بريد عند توفر مفاتيح الإرسال.', 'Simulated reminders, ready to wire to a webhook or WhatsApp/email provider once send keys are configured.')}
	</p>
	<div class="mt-4 grid gap-3">
		{#each data.outbox as o}
			<div class="rounded-[1.75rem] border border-gold/25 bg-card p-4 shadow-soft">
				<div class="flex flex-wrap items-center gap-2 text-sm">
					<Badge variant="secondary">{o.channel}</Badge>
					<Badge variant="gold">{o.status}</Badge>
					<span dir="ltr" class="text-muted-foreground">{o.recipient}</span>
					<span class="text-muted-foreground">{fmtDateTime(o.scheduledFor, i18n.locale)}</span>
				</div>
				<p class="mt-2 text-sm leading-7">{o.body}</p>
			</div>
		{/each}
	</div>
</section>
