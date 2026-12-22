<script lang="ts">
	import { i18n, type DictKey } from '#lib/i18n.svelte.ts';
	let { status }: { status: string } = $props();
</script>

<span class="inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold {status === 'completed' ? 'border-emerald-600/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : status === 'cancelled' || status === 'no_show' ? 'border-destructive/25 bg-destructive/10 text-destructive' : 'border-gold/50 bg-gold/15 text-amber-800 dark:text-amber-200'}">
	<span class="h-1.5 w-1.5 rounded-full {status === 'completed' ? 'bg-emerald-600' : status === 'cancelled' || status === 'no_show' ? 'bg-destructive' : 'bg-gold'}" aria-hidden="true"></span>
	{i18n.t(`status_${status}` as DictKey)}
</span>
