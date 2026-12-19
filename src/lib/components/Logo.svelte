<script lang="ts">
	import BookOpen from '@lucide/svelte/icons/book-open';
	import { i18n } from '#lib/i18n.svelte.ts';
	let { compact = false, light = false }: { compact?: boolean; light?: boolean } = $props();
</script>

<a href="/" class="flex min-h-11 items-center gap-2.5" aria-label="Noor home">
	<span class="brand-panel relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-2xl shadow-lift ring-1 ring-white/20 sm:h-11 sm:w-11">
		<span class="geo-pattern absolute inset-0"></span>
		<BookOpen class="relative h-6 w-6" strokeWidth={2.2} />
	</span>
	{#if !compact}
		<span class="leading-tight">
			<span class="font-display block text-lg font-bold leading-6 sm:text-xl {light ? 'text-white' : ''}">{i18n.t('brand')}</span>
			<span class="block text-[11px] font-medium {light ? 'text-white/70' : 'text-muted-foreground'}">{i18n.t('brandSub')}</span>
		</span>
	{/if}
</a>
