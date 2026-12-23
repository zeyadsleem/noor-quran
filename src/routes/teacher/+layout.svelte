<script lang="ts">
	import { MetaTags } from 'svelte-meta-tags';
	import LayoutDashboard from '@lucide/svelte/icons/layout-dashboard';
	import CalendarDays from '@lucide/svelte/icons/calendar-days';
	import Users from '@lucide/svelte/icons/users';
	import Clock from '@lucide/svelte/icons/clock';
	import Wallet from '@lucide/svelte/icons/wallet';
	import DashShell from '#lib/features/layout/DashShell.svelte';
	import type { LayoutData } from './$types';
	import type { Snippet } from 'svelte';
	let { data, children }: { data: LayoutData; children: Snippet } = $props();
	const nav = [
		{ href: '/teacher', labelAr: 'اليوم', labelEn: 'Today', icon: LayoutDashboard },
		{ href: '/teacher/lessons', labelAr: 'الحصص', labelEn: 'Classes', icon: CalendarDays },
		{ href: '/teacher/students', labelAr: 'الطلاب', labelEn: 'Students', icon: Users },
		{ href: '/teacher/schedule', labelAr: 'المواعيد', labelEn: 'Schedule', icon: Clock },
		{ href: '/teacher/packages', labelAr: 'الباقات', labelEn: 'Packages', icon: Wallet }
	];
</script>

<!-- Private area: never indexed (also disallowed in robots.txt). -->
<MetaTags robots="noindex, nofollow" />

<DashShell titleAr="لوحة المعلّم / الإدارة" titleEn="Teacher / admin panel" {nav} userName={data.user?.name ?? ''}>
	{@render children()}
</DashShell>
