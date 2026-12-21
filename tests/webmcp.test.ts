import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import { createWebMcpTools, getModelContext, registerWebMcpTools } from '../src/lib/webmcp';

const tool = (name: string, navigate: (path: string) => unknown = () => {}) => {
	const found = createWebMcpTools(navigate).find((t) => t.name === name);
	if (!found) throw new Error(`missing tool ${name}`);
	return found;
};
const run = async (
	name: string,
	input: Record<string, unknown> = {},
	navigate?: (p: string) => unknown
) => tool(name, navigate).execute(input, { signal: new AbortController().signal }) as Promise<any>;

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('webmcp tools', () => {
	it('exposes exactly the six safe tools', () => {
		expect(createWebMcpTools(() => {}).map((t) => t.name)).toEqual([
			'list_tracks',
			'get_pricing',
			'teacher_info',
			'navigate_to_booking',
			'contact_info',
			'faq'
		]);
	});

	it('list_tracks returns the four tracks with booking paths', async () => {
		const out = await run('list_tracks');
		expect(out.tracks.map((t: any) => t.id)).toEqual(['hifz', 'tajweed', 'qaida', 'arabic']);
		expect(out.tracks[0].bookingPath).toBe('/book?track=hifz');
	});

	it('get_pricing returns EGP prices, filterable by mode', async () => {
		const all = await run('get_pricing');
		expect(all.currency).toBe('EGP');
		expect(all.freeTrial.priceEgp).toBe(0);
		const ind = await run('get_pricing', { mode: 'individual' });
		expect(ind.packages.map((p: any) => p.priceEgp)).toEqual([300, 550, 750, 1100]);
		const grp = await run('get_pricing', { mode: 'group' });
		expect(grp.packages.map((p: any) => p.priceEgp)).toEqual([150, 275, 375, 550]);
		await expect(run('get_pricing', { mode: 'usd' })).rejects.toThrow(/mode must be/);
	});

	it('teacher_info is Sheikh Mohamed El-Koumi only', async () => {
		const out = await run('teacher_info');
		expect(out.nameAr).toBe('الشيخ محمد الكومي');
		expect(out.titleAr).toContain('جامعة الأزهر');
		expect(out.profilePath).toBe('/teachers');
	});

	it('navigate_to_booking only navigates, never submits', async () => {
		const navigate = vi.fn();
		const out = await run('navigate_to_booking', { track: 'tajweed', mode: 'group' }, navigate);
		expect(navigate).toHaveBeenCalledWith('/book?track=tajweed&mode=group');
		expect(out).toMatchObject({ ok: true, submitted: false });
		const trial = await run('navigate_to_booking', { trial: true }, navigate);
		expect(trial.navigatedTo).toBe('/book?trial=1');
		await expect(run('navigate_to_booking', { track: 'nope' }, navigate)).rejects.toThrow(
			/track must be one of/
		);
	});

	it('contact_info and faq read published site data', async () => {
		const contact = await run('contact_info');
		expect(contact.contactPath).toBe('/contact');
		expect(contact.timezone).toBe('Africa/Cairo');
		const faq = await run('faq');
		expect(faq.faqs.length).toBeGreaterThanOrEqual(3);
		const filtered = await run('faq', { query: 'trial' });
		expect(filtered.faqs.length).toBeGreaterThanOrEqual(1);
		expect(filtered.faqs.length).toBeLessThan(faq.faqs.length);
	});

	it('keeps the hard content rule', async () => {
		const tools = createWebMcpTools(() => {});
		const texts = tools.map((t) => `${t.name} ${t.description}`).join(' ');
		const outputs = JSON.stringify(
			await Promise.all(
				tools.filter((t) => t.name !== 'navigate_to_booking').map((t) => run(t.name))
			)
		);
		// Built from escapes so this guard itself stays out of text searches.
		const banned = [
			'ija' + 'za',
			'\u0625\u062c\u0627\u0632\u0629',
			'certi' + 'ficate',
			'\u0634\u0647\u0627\u062f\u0629'
		];
		for (const word of banned) expect(`${texts} ${outputs}`.toLowerCase()).not.toContain(word);
	});
});

describe('webmcp registration', () => {
	it('is a no-op without WebMCP support', () => {
		vi.stubGlobal('document', {});
		vi.stubGlobal('navigator', {});
		expect(getModelContext()).toBeUndefined();
		expect(() => registerWebMcpTools(() => {})()).not.toThrow();
	});

	it('registers on document.modelContext with an abort signal', () => {
		const registerTool = vi.fn(() => Promise.resolve());
		vi.stubGlobal('document', { modelContext: { registerTool } });
		const cleanup = registerWebMcpTools(() => {});
		expect(registerTool).toHaveBeenCalledTimes(6);
		const [firstTool, options] = registerTool.mock.calls[0] as any[];
		expect(firstTool.name).toBe('list_tracks');
		expect(options.signal).toBeInstanceOf(AbortSignal);
		cleanup();
		expect(options.signal.aborted).toBe(true);
	});

	it('falls back to navigator.modelContext', () => {
		const registerTool = vi.fn(() => Promise.resolve());
		vi.stubGlobal('document', {});
		vi.stubGlobal('navigator', { modelContext: { registerTool } });
		registerWebMcpTools(() => {});
		expect(registerTool).toHaveBeenCalledTimes(6);
	});
});
