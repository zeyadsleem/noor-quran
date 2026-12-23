<script lang="ts">
	import { BarChart } from 'layerchart';
	import { i18n } from '#lib/i18n.svelte.ts';

	// LayerChart is heavy and this chart sits below the fold, so the progress
	// page dynamic-imports this component after mount instead of shipping the
	// chart library in the route's initial bundle.
	let {
		week,
		weekMax
	}: {
		week: { label: string; classes: number }[];
		weekMax: number;
	} = $props();
</script>

<BarChart
	data={week}
	x="label"
	y="classes"
	yDomain={[0, weekMax]}
	series={[
		{
			key: 'classes',
			label: i18n.pick('حصص مكتملة', 'Completed classes'),
			color: 'var(--gold)'
		}
	]}
	padding={{ left: 28, right: 12, top: 12, bottom: 28 }}
/>
