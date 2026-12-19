<script lang="ts">
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import { i18n, type DictKey } from '#lib/i18n.svelte.ts';
	let { status }: { status: string } = $props();
	const variant = $derived(
		status === 'completed' ? 'success' : status === 'cancelled' || status === 'no_show' ? 'danger' : 'secondary'
	) as 'success' | 'danger' | 'secondary';
</script>

<Badge {variant}>{i18n.t(`status_${status}` as DictKey)}</Badge>
