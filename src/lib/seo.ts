import type { MetaTagsProps } from 'svelte-meta-tags';
import { FAQS, PACKAGES, SITE, TEACHER, TRACKS } from '#lib/domain/catalog.ts';

/**
 * SEO single source: canonical origin, per-page meta (rendered by
 * `svelte-meta-tags` via `Seo.svelte`), and JSON-LD built from the
 * domain catalog so prices/teacher can never drift from the pages.
 * Placeholder contact details are deliberately NOT published in
 * structured data until Zeyad supplies real ones.
 */
export const SITE_URL = 'https://noor.zeyadsleem1.workers.dev';
export const OG_IMAGE = `${SITE_URL}/img/hero-mushaf.webp`;

export interface PageSeo {
	/** Path only, e.g. `/pricing` (canonical + og:url are derived). */
	path: string;
	titleAr: string;
	titleEn: string;
	descriptionAr: string;
	descriptionEn: string;
	/** Private/auth pages: noindex, nofollow. */
	noindex?: boolean;
}

export function pageMetaTags(page: PageSeo, locale: 'ar' | 'en'): MetaTagsProps {
	const ar = locale === 'ar';
	const title = ar ? page.titleAr : page.titleEn;
	const description = ar ? page.descriptionAr : page.descriptionEn;
	const canonical = `${SITE_URL}${page.path === '/' ? '/' : page.path}`;
	return {
		title,
		description,
		canonical,
		robots: page.noindex ? 'noindex, nofollow' : 'index, follow',
		additionalRobotsProps: page.noindex
			? undefined
			: { maxSnippet: -1, maxImagePreview: 'large', maxVideoPreview: -1 },
		keywords: ar
			? ['تحفيظ القرآن أونلاين', 'تجويد', 'قاعدة نورانية', 'حصص قرآن مباشرة', 'الشيخ محمد الكومي']
			: ['Quran memorization online', 'tajweed', 'Noorani Qaida', 'live Quran classes'],
		openGraph: {
			type: 'website',
			url: canonical,
			title,
			description,
			locale: ar ? 'ar_EG' : 'en_US',
			siteName: ar ? SITE.nameAr : SITE.nameEn,
			images: [
				{
					url: OG_IMAGE,
					secureUrl: OG_IMAGE,
					type: 'image/webp',
					width: 1600,
					height: 900,
					alt: ar ? 'مصحف مفتوح على رحل خشبي' : 'An open mushaf on a wooden rehal'
				}
			]
		},
		twitter: {
			cardType: 'summary_large_image',
			title,
			description,
			image: OG_IMAGE,
			imageAlt: ar ? 'مصحف مفتوح على رحل خشبي' : 'An open mushaf on a wooden rehal'
		}
	};
}

/**
 * Site-wide JSON-LD graph: EducationalOrganization + WebSite + the one
 * teacher (Person) + courses with EGP offers + FAQ. No contact points:
 * SITE.whatsapp/email are still placeholders.
 */
export function siteJsonLd(locale: 'ar' | 'en'): Record<string, unknown> & { '@context': string } {
	const ar = locale === 'ar';
	const orgId = `${SITE_URL}/#organization`;
	const teacherId = `${SITE_URL}/teachers#sheikh-mohamed-elkoumi`;
	return {
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'EducationalOrganization',
				'@id': orgId,
				name: ar ? SITE.nameAr : SITE.nameEn,
				alternateName: ar ? SITE.nameEn : SITE.nameAr,
				url: `${SITE_URL}/`,
				logo: `${SITE_URL}/favicon.svg`,
				image: OG_IMAGE,
				description: ar ? SITE.taglineAr : SITE.taglineEn,
				founder: { '@id': teacherId },
				areaServed: 'EG'
			},
			{
				'@type': 'WebSite',
				'@id': `${SITE_URL}/#website`,
				url: `${SITE_URL}/`,
				name: ar ? SITE.nameAr : SITE.nameEn,
				inLanguage: ar ? 'ar-EG' : 'en',
				publisher: { '@id': orgId }
			},
			{
				'@type': 'Person',
				'@id': teacherId,
				name: ar ? TEACHER.nameAr : TEACHER.nameEn,
				jobTitle: ar ? 'معلّم قرآن كريم' : 'Quran teacher',
				description: ar ? TEACHER.titleAr : TEACHER.titleEn,
				url: `${SITE_URL}${TEACHER.profilePath}`,
				worksFor: { '@id': orgId },
				knowsLanguage: [...TEACHER.languages]
			},
			...TRACKS.map((track) => ({
				'@type': 'Course',
				name: ar ? track.ar : track.en,
				description: ar ? track.descAr : track.descEn,
				provider: { '@id': orgId },
				instructor: { '@id': teacherId },
				hasCourseInstance: {
					'@type': 'CourseInstance',
					courseMode: 'online',
					courseWorkload: `PT${SITE.lessonDurationMin}M`
				},
				offers: PACKAGES.map((pkg) => ({
					'@type': 'Offer',
					name: `${ar ? pkg.nameAr : pkg.nameEn} — ${pkg.sessions} ${ar ? 'حصة شهريًا' : 'sessions/month'}`,
					price: pkg.priceEgp,
					priceCurrency: 'EGP',
					availability: 'https://schema.org/InStock',
					url: `${SITE_URL}/pricing`
				}))
			})),
			{
				'@type': 'FAQPage',
				mainEntity: FAQS.map((faq) => ({
					'@type': 'Question',
					name: ar ? faq.q[0] : faq.q[1],
					acceptedAnswer: { '@type': 'Answer', text: ar ? faq.a[0] : faq.a[1] }
				}))
			}
		]
	};
}
