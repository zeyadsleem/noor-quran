<script lang="ts">
	import { MetaTags } from 'svelte-meta-tags';
	import LayoutDashboard from '@lucide/svelte/icons/layout-dashboard';
	import CalendarDays from '@lucide/svelte/icons/calendar-days';
	import TrendingUp from '@lucide/svelte/icons/trending-up';
	import CalendarPlus from '@lucide/svelte/icons/calendar-plus';
	import DashShell from '#lib/features/layout/DashShell.svelte';
	import type { LayoutData } from './$types';
	import type { Snippet } from 'svelte';
	let { data, children }: { data: LayoutData; children: Snippet } = $props();
	const nav = [
		{ href: '/dashboard', labelAr: 'نظرة عامة', labelEn: 'Overview', icon: LayoutDashboard },
		{ href: '/dashboard/lessons', labelAr: 'حصصي', labelEn: 'My classes', icon: CalendarDays },
		{ href: '/dashboard/progress', labelAr: 'تقدمي', labelEn: 'Progress', icon: TrendingUp },
		{ href: '/book', labelAr: 'احجز حصة', labelEn: 'Book', icon: CalendarPlus }
	];
</script>

<!-- Private area: never indexed (also disallowed in robots.txt). -->
<MetaTags robots="noindex, nofollow" />

<DashShell titleAr="لوحة الطالب" titleEn="Student dashboard" {nav} userName={data.user?.name ?? ''}>
	{@render children()}
</DashShell>
