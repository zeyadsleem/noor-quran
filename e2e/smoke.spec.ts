import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// Smoke + accessibility checks for the public pages (AR default, EN via cookie).
const FORBIDDEN = /ijaza|إجازة|شهادات|certificat/i;

test('home (AR) loads with brand, RTL, and no horizontal overflow', async ({ page }) => {
	await page.goto('/');
	await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
	await expect(page.getByRole('link', { name: 'Noor home' }).first()).toContainText('نور');
	const overflow = await page.evaluate(
		() => document.documentElement.scrollWidth - document.documentElement.clientWidth
	);
	expect(overflow).toBeLessThanOrEqual(1);
	expect(await page.locator('body').innerText()).not.toMatch(FORBIDDEN);
});

test('pricing shows EGP packages', async ({ page }) => {
	await page.goto('/pricing');
	await expect(page.locator('body')).toContainText(/300|٣٠٠/);
	await expect(page.locator('body')).toContainText(/ج\.م|EGP/);
	expect(await page.locator('body').innerText()).not.toMatch(FORBIDDEN);
});

test('EN desktop header shows the full brand name (no truncation)', async ({
	page,
	context
}, testInfo) => {
	test.skip(testInfo.project.name !== 'desktop', 'desktop-only header check');
	await context.addCookies([
		{ name: 'noor-locale', value: 'en', url: testInfo.project.use.baseURL as string }
	]);
	await page.goto('/');
	await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
	const brand = page.getByRole('link', { name: 'Noor home' }).first();
	await expect(brand).toContainText('Noor');
	// The brand text must not be clipped by its container.
	const clipped = await brand.evaluate((el) => {
		const spans = [...el.querySelectorAll('span')];
		return spans.some((s) => s.scrollWidth > s.clientWidth + 1);
	});
	expect(clipped).toBe(false);
	const overflow = await page.evaluate(
		() => document.documentElement.scrollWidth - document.documentElement.clientWidth
	);
	expect(overflow).toBeLessThanOrEqual(1);
});

test('home has no critical accessibility violations', async ({ page }) => {
	await page.goto('/');
	const results = await new AxeBuilder({ page }).analyze();
	const critical = results.violations.filter((v) => v.impact === 'critical');
	expect(critical, JSON.stringify(critical.map((v) => v.id))).toEqual([]);
});
