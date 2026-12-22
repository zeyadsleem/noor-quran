<script lang="ts">
	import { i18n } from '#lib/i18n.svelte.ts';
	let { compact = false, light = false }: { compact?: boolean; light?: boolean } = $props();
</script>

<a href="/" class="flex min-h-11 shrink-0 items-center gap-2 sm:gap-2.5" aria-label="Noor home">
	<span
		class="panel-keep relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl shadow-lift ring-1 ring-gold/50 sm:h-11 sm:w-11"
	>
		<span class="pattern-star absolute inset-0 opacity-70"></span>
		<!-- Gold eight-point star (khatam): two squares, one rotated 45°, around a centre dot -->
		<svg viewBox="0 0 48 48" class="relative h-7 w-7 text-gold sm:h-8 sm:w-8" fill="none" aria-hidden="true">
			<rect x="14" y="14" width="20" height="20" stroke="currentColor" stroke-width="2.4" />
			<rect
				x="14"
				y="14"
				width="20"
				height="20"
				transform="rotate(45 24 24)"
				stroke="currentColor"
				stroke-width="2.4"
			/>
			<circle cx="24" cy="24" r="3.4" fill="currentColor" />
		</svg>
	</span>
	{#if !compact}
		<span class="shrink-0 leading-tight">
			<span
				class="font-display block whitespace-nowrap text-lg font-black leading-6 sm:text-xl {light
					? 'text-[var(--cream)]'
					: ''}">{i18n.t('brand')}</span
			>
			<span
				class="hidden whitespace-nowrap text-[11px] font-medium sm:block {light
					? 'text-white/60'
					: 'text-muted-foreground'}">{i18n.t('brandSub')}</span
			>
		</span>
	{/if}
</a>
