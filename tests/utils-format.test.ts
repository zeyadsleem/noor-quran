import { describe, expect, it } from 'vite-plus/test';
import { cn, initials, referenceCode, slugify } from '../src/lib/utils';
import { fmtDateTime, money } from '../src/lib/shared/format';

describe('utils', () => {
	it('cn merges conflicting tailwind classes', () => {
		expect(cn('px-2', 'px-4')).toBe('px-4');
		expect(cn('text-sm', undefined, 'font-bold')).toContain('font-bold');
	});
	it('initials takes first two name parts', () => {
		expect(initials('  Sara Ahmed Ali ')).toBe('SA');
		expect(initials('sara')).toBe('S');
	});
	it('referenceCode has the NUR- prefix', () => {
		expect(referenceCode()).toMatch(/^NUR-[A-Z0-9]{4}$/);
	});
	it('slugify normalizes and trims', () => {
		expect(slugify('  Noor Quran School! ')).toBe('noor-quran-school');
		expect(slugify('---')).toBe('');
	});
});

describe('format', () => {
	it('money formats EGP without fractions and falls back on bad currency', () => {
		expect(money(300, 'EGP', 'en')).toContain('300');
		expect(money(10, 'NOPE!', 'en')).toBe('10 NOPE!');
	});
	it('fmtDateTime renders a Cairo date and time', () => {
		const out = fmtDateTime('2026-01-15T08:00:00.000Z', 'en');
		expect(out).toContain('15');
		expect(out).toContain('·');
	});
});
