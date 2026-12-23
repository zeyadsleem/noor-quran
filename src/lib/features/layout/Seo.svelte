<script lang="ts">
	import { JsonLd, MetaTags } from 'svelte-meta-tags';
	import { i18n } from '#lib/i18n.svelte.ts';
	import { pageMetaTags, siteJsonLd, type PageSeo } from '#lib/seo.ts';

	/**
	 * Per-page SEO via svelte-meta-tags: title, description, canonical,
	 * robots, Open Graph + Twitter cards. Public pages also carry the
	 * site JSON-LD graph (organization, Sheikh Mohamed, EGP course
	 * offers, FAQ) built from the domain catalog in `src/lib/seo.ts`.
	 */
	let { jsonLd = true, ...page }: PageSeo & { jsonLd?: boolean } = $props();
	const metaTags = $derived(pageMetaTags(page, i18n.locale));
	const schema = $derived(siteJsonLd(i18n.locale));
</script>

<MetaTags {...metaTags} />
{#if jsonLd && !page.noindex}
	<JsonLd {schema} />
{/if}
