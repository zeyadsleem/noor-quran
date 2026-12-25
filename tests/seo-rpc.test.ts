import { describe, expect, it } from 'vite-plus/test';
import { pageMetaTags, siteJsonLd, SITE_URL } from '../src/lib/seo';
import { bookingInputSchema, noorContract } from '../src/lib/rpc/contract';

/** Stack-gap fixes: oRPC contract + SEO must keep Noor's hard rules. */
describe('SEO (svelte-meta-tags props + JSON-LD from catalog)', () => {
	it('canonical/OG/Twitter point at the live origin with the mushaf image', () => {
		const meta = pageMetaTags(
			{
				path: '/pricing',
				titleAr: 'الباقات | نور',
				titleEn: 'Packages | Noor',
				descriptionAr: 'وصف',
				descriptionEn: 'Description'
			},
			'ar'
		);
		expect(meta.canonical).toBe(`${SITE_URL}/pricing`);
		expect(meta.openGraph?.url).toBe(`${SITE_URL}/pricing`);
		expect(meta.openGraph?.locale).toBe('ar_EG');
		expect(meta.openGraph?.images?.[0]?.url).toBe(`${SITE_URL}/img/hero-mushaf.webp`);
		expect(meta.twitter?.cardType).toBe('summary_large_image');
		expect(meta.robots).toContain('index');
	});

	it('private pages are noindex', () => {
		const meta = pageMetaTags(
			{
				path: '/login',
				titleAr: 'تسجيل الدخول | نور',
				titleEn: 'Sign in | Noor',
				descriptionAr: 'وصف',
				descriptionEn: 'Description',
				noindex: true
			},
			'en'
		);
		expect(meta.robots).toBe('noindex, nofollow');
	});

	it('JSON-LD: Sheikh Mohamed, EGP offers 300/550/750/1100 + 150/275/375/550, no placeholders', () => {
		const json = JSON.stringify(siteJsonLd('ar'));
		expect(json).toContain('الشيخ محمد الكومي');
		expect(json).toContain('كلية التربية بتفهنا الأشراف');
		expect(json).toContain('"priceCurrency":"EGP"');
		for (const price of [300, 550, 750, 1100, 150, 275, 375]) {
			expect(json).toContain(`"price":${price}`);
		}
		// Placeholder contacts must never be published as structured data.
		expect(json).not.toContain('100 000 0000');
		expect(json).not.toContain('noor-quran.example');
		expect(json).not.toMatch(/ijaza|إجازة|شهادات|certificat/i);
	});
});

describe('oRPC contract', () => {
	it('exposes public, student and admin procedures', () => {
		expect(Object.keys(noorContract)).toEqual(
			expect.arrayContaining([
				'health',
				'teachers',
				'packages',
				'availability',
				'createBooking',
				'contact',
				'me',
				'upsertProgress',
				'cancelLesson',
				'rescheduleLesson',
				'admin'
			])
		);
		expect(Object.keys(noorContract.admin)).toEqual(
			expect.arrayContaining(['overview', 'updateLesson', 'getAvailability', 'putAvailability'])
		);
	});

	it('booking input defaults mode/trial/timezone and validates email', () => {
		const parsed = bookingInputSchema.parse({
			track: 'hifz',
			teacherId: 't1',
			date: '2026-12-24',
			startMin: 1020,
			studentName: 'طالب',
			studentEmail: 'student@example.com',
			studentPhone: '+201000000000',
			idempotencyKey: 'test-key-1234'
		});
		expect(parsed.mode).toBe('individual');
		expect(parsed.isTrial).toBe(false);
		expect(parsed.timezone).toBe('Africa/Cairo');
		expect(() => bookingInputSchema.parse({ ...parsed, studentEmail: 'not-an-email' })).toThrow();
		// Idempotency key is mandatory at the boundary (2026-12-25 audit).
		const { idempotencyKey: _omit, ...withoutKey } = parsed;
		expect(() => bookingInputSchema.parse(withoutKey)).toThrow();
	});
});
