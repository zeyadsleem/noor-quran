import { describe, expect, it } from 'vite-plus/test';
import { PACKAGES, SITE, TEACHER, TRACKS } from '../src/lib/domain/catalog';

/** Characterization: the hard rules Zeyad set for Noor. */
describe('domain catalog (single source of truth)', () => {
	it('prices are EGP only, individual 300/550/750/1100, group 150/275/375/550', () => {
		const byMode = (mode: string) => PACKAGES.filter((p) => p.mode === mode).map((p) => p.priceEgp);
		expect(byMode('individual')).toEqual([300, 550, 750, 1100]);
		expect(byMode('group')).toEqual([150, 275, 375, 550]);
		expect(PACKAGES.map((p) => p.sessions)).toEqual([4, 8, 12, 20, 4, 8, 12, 20]);
	});

	it('the one teacher is Sheikh Mohamed El-Koumi', () => {
		expect(TEACHER.nameAr).toBe('الشيخ محمد الكومي');
		expect(TEACHER.titleAr).toContain('كلية التربية بتفهنا الأشراف');
		expect(SITE.taglineAr).toContain('الشيخ محمد الكومي');
	});

	it('never mentions ijaza or certificates anywhere in the catalog', () => {
		const all = JSON.stringify({ PACKAGES, SITE, TEACHER, TRACKS });
		expect(all).not.toMatch(/ijaza|إجازة|شهادات|certificat/i);
	});
});
