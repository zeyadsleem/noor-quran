/**
 * Portfolio screenshots + mobile layout checks (overflow + clipped text).
 * Usage: bun run dev (terminal 1) · BASE_URL=http://127.0.0.1:5199 bun run screenshots
 */
import { mkdirSync, existsSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import puppeteer from 'puppeteer-core';

const base = process.env.BASE_URL ?? 'http://localhost:5173';
const candidates = [
	process.env.CHROME_PATH,
	'/opt/meta-chromium/chrome',
	'/usr/bin/google-chrome',
	'/usr/bin/chromium',
	'/usr/bin/chromium-browser'
].filter(Boolean) as string[];
const executablePath = candidates.find((p) => existsSync(p));
if (!executablePath) throw new Error('Chrome/Chromium not found. Set CHROME_PATH.');

const outDir = join(process.cwd(), 'docs', 'screenshots');
mkdirSync(outDir, { recursive: true });
// Hatch Chromium requires its WebGL domain policy file at startup.
const policyPath =
	'/var/lib/hatch-browser/rootfs-base/usr/share/hatch/chromium/webgl-allowed-domains.txt';
const policyArgs = existsSync(policyPath)
	? [
			`--hatch-webgl-allowed-domains-file=${policyPath}`,
			`--hatch-webgl-allowed-domains-sha256=${createHash('sha256').update(readFileSync(policyPath)).digest('hex')}`
		]
	: [];
const browser = await puppeteer.launch({
	executablePath,
	headless: true,
	userDataDir: process.env.CHROME_PROFILE,
	args: [
		'--no-sandbox',
		'--disable-dev-shm-usage',
		'--disable-features=LocalNetworkAccessChecks,LocalNetworkAccessForNavigations,LocalNetworkAccessForSubframeNavigations,BlockInsecurePrivateNetworkRequests',
		'--allow-insecure-localhost',
		'--no-proxy-server',
		...policyArgs
	]
});
const page = await browser.newPage();

// Hatch Chromium blocks direct loopback navigation (local-network checks),
// so fulfil requests from Node instead, carrying a small cookie jar.
const jar = new Map<string, string>();
await page.setRequestInterception(true);
page.on('request', async (req) => {
	try {
		const headers: Record<string, string> = { ...req.headers() };
		delete headers.host;
		if (jar.size) headers.cookie = [...jar.entries()].map(([k, v]) => `${k}=${v}`).join('; ');
		const res = await fetch(req.url(), {
			method: req.method(),
			headers,
			body: ['GET', 'HEAD'].includes(req.method()) ? undefined : req.postData(),
			redirect: 'manual'
		});
		for (const c of res.headers.getSetCookie?.() ?? []) {
			const [pair] = c.split(';');
			const eq = pair.indexOf('=');
			if (eq > 0) jar.set(pair.slice(0, eq).trim(), pair.slice(eq + 1).trim());
		}
		const body = Buffer.from(await res.arrayBuffer());
		const resHeaders: Record<string, string> = {};
		res.headers.forEach((v, k) => {
			if (!['content-encoding', 'content-length', 'transfer-encoding', 'set-cookie'].includes(k))
				resHeaders[k] = v;
		});
		await req.respond({ status: res.status, headers: resHeaders, body });
	} catch {
		await req.abort().catch(() => {});
	}
});

async function shot(name: string, path: string, waitMs = 1100) {
	await page.goto(`${base}${path}`, { waitUntil: 'networkidle2', timeout: 60_000 });
	await new Promise((r) => setTimeout(r, waitMs));
	await page.screenshot({ path: join(outDir, `${name}.png`) });
	console.log(`✓ ${name}.png (${path})`);
}
async function login(email: string) {
	await page.goto(`${base}/login`, { waitUntil: 'networkidle2' });
	await page.evaluate(async (mail) => {
		await fetch('/api/auth/sign-in/email', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ email: mail, password: 'demo1234' })
		});
	}, email);
}

/** Bounding-box audit: horizontal overflow + elements clipped past viewport. */
async function audit(path: string, width: number) {
	await page.setViewport({ width, height: 800, deviceScaleFactor: 2, isMobile: true });
	await page.goto(`${base}${path}`, { waitUntil: 'networkidle2', timeout: 60_000 });
	await new Promise((r) => setTimeout(r, 350));
	const issues = await page.evaluate((w) => {
		const out: string[] = [];
		if (document.documentElement.scrollWidth > w + 1) {
			out.push(`scrollWidth ${document.documentElement.scrollWidth} > ${w}`);
		}
		for (const el of document.querySelectorAll('h1,h2,h3,p,a,button,span,li')) {
			const r = el.getBoundingClientRect();
			if (r.width === 0 || r.height === 0) continue;
			// Skip intentionally scrollable strips (date/chip rows).
			let p: Element | null = el.parentElement;
			let inScroller = false;
			while (p) {
				if (
					getComputedStyle(p).overflowX === 'auto' ||
					getComputedStyle(p).overflowX === 'scroll'
				) {
					inScroller = true;
					break;
				}
				p = p.parentElement;
			}
			if (inScroller) continue;
			if (r.left < -1 || r.right > w + 1) {
				out.push(
					`<${el.tagName.toLowerCase()}> "${(el.textContent ?? '').trim().slice(0, 40)}" left=${Math.round(r.left)} right=${Math.round(r.right)}`
				);
			}
			if (out.length >= 8) break;
		}
		return out;
	}, width);
	console.log(
		`${issues.length ? '✗' : '✓'} audit ${path} @${width}${issues.length ? '\n   ' + issues.join('\n   ') : ''}`
	);
	return issues.length;
}

// Desktop
if (!process.env.AUDIT_ONLY) {
	await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
	await shot('01-landing', '/');
	await shot('02-teachers', '/teachers');
	await shot('03-pricing', '/pricing');
	await shot('04-booking', '/book?trial=1');
	await shot('15-plan', '/plan');
	await shot('16-library', '/library');
	await shot('17-halaqat', '/halaqat');
	await shot('18-about', '/about');
	await login('demo@noor.app');
	await shot('05-student-dashboard', '/dashboard');
	await shot('06-student-progress', '/dashboard/progress');
	await login('teacher@noor.app');
	await shot('07-teacher-dashboard', '/teacher');
	await shot('08-teacher-students', '/teacher/students');

	// Mobile screenshots (390 + 320)
	await login('demo@noor.app');
	await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true });
	await shot('09-landing-mobile', '/');
	await page.evaluate(() => {
		const el = [...document.querySelectorAll('h3')].find((e) =>
			e.textContent?.includes('ورد اليوم')
		);
		el?.scrollIntoView({ block: 'center' });
	});
	await new Promise((r) => setTimeout(r, 600));
	await page.screenshot({ path: join(outDir, '31-wird-mobile.png') });
	console.log('✓ 31-wird-mobile.png (landing wird card)');
	await shot('10-booking-mobile', '/book?trial=1');
	await shot('11-dashboard-mobile', '/dashboard');
	await page.setViewport({ width: 320, height: 700, deviceScaleFactor: 2, isMobile: true });
	await shot('12-landing-320', '/');
	await shot('13-booking-320', '/book?trial=1');
	await shot('14-dashboard-320', '/dashboard');
	await shot('19-plan-320', '/plan');
	await shot('20-progress-320', '/dashboard/progress');
	await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true });
	await shot('21-plan-mobile', '/plan');
	await shot('22-progress-mobile', '/dashboard/progress');
}
// ---- Dark mode: toggle actually switches, persists, readable contrast ----
async function setTheme(mode: 'light' | 'dark') {
	await page.goto(`${base}/`, { waitUntil: 'networkidle2' });
	await page.evaluate((m) => localStorage.setItem('mode-watcher-mode', m), mode);
	await page.reload({ waitUntil: 'networkidle2' });
	await new Promise((r) => setTimeout(r, 500));
}
async function themeState() {
	return page.evaluate(() => ({
		dark: document.documentElement.classList.contains('dark'),
		stored: localStorage.getItem('mode-watcher-mode'),
		bodyColor: getComputedStyle(document.body).color,
		bodyBg: getComputedStyle(document.body).backgroundColor
	}));
}
if (!process.env.AUDIT_ONLY) {
	await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true });
	await setTheme('light');
	let st = await themeState();
	console.log(
		`theme light: dark=${st.dark} stored=${st.stored} color=${st.bodyColor} bg=${st.bodyBg}`
	);
	if (st.dark) throw new Error('light mode still has .dark class');
	// Click the real toggle in the header
	await page.click('button[aria-label="Menu"]');
	await new Promise((r) => setTimeout(r, 400));
	await page.evaluate(() => {
		const btn = [...document.querySelectorAll('button[aria-label="تبديل المظهر"]')].find(
			(b) => (b as HTMLElement).offsetParent !== null
		) as HTMLElement | undefined;
		if (!btn) throw new Error('no visible theme toggle in mobile menu');
		btn.click();
	});
	await new Promise((r) => setTimeout(r, 600));
	st = await themeState();
	console.log(
		`theme after toggle click: dark=${st.dark} stored=${st.stored} color=${st.bodyColor} bg=${st.bodyBg}`
	);
	if (!st.dark || st.stored !== 'dark') throw new Error('toggle did not switch+persist dark');
	await page.reload({ waitUntil: 'networkidle2' });
	await new Promise((r) => setTimeout(r, 500));
	st = await themeState();
	console.log(`theme after reload: dark=${st.dark} stored=${st.stored}`);
	if (!st.dark) throw new Error('dark mode did not persist across reload');
	// Dark screenshots: mobile + desktop key pages
	await shot('23-landing-mobile-dark', '/');
	await page.evaluate(() => {
		const el = [...document.querySelectorAll('h3')].find((e) =>
			e.textContent?.includes('ورد اليوم')
		);
		el?.scrollIntoView({ block: 'center' });
	});
	await new Promise((r) => setTimeout(r, 600));
	await page.screenshot({ path: join(outDir, '32-wird-mobile-dark.png') });
	console.log('✓ 32-wird-mobile-dark.png (landing wird card, dark)');
	await shot('24-pricing-mobile-dark', '/pricing');
	await shot('25-booking-mobile-dark', '/book?trial=1');
	await login('demo@noor.app');
	await shot('26-dashboard-mobile-dark', '/dashboard');
	await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
	await shot('27-landing-dark', '/');
	await shot('28-pricing-dark', '/pricing');
	await shot('29-teachers-dark', '/teachers');
	await shot('30-about-dark', '/about');
	await setTheme('light');
	st = await themeState();
	console.log(
		`theme back to light: dark=${st.dark} stored=${st.stored} color=${st.bodyColor} bg=${st.bodyBg}`
	);
	if (st.dark) throw new Error('could not switch back to light');
	// Light-theme set (fully customized ivory theme): mobile + desktop key pages
	await login('demo@noor.app');
	await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true });
	await shot('33-pricing-mobile-light', '/pricing');
	await shot('34-booking-mobile-light', '/book?trial=1');
	await shot('35-about-mobile-light', '/about');
	await shot('36-dashboard-mobile-light', '/dashboard');
	await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
	await shot('37-dashboard-light', '/dashboard');
	await shot('38-about-light', '/about');
}

// Mobile audits across widths and main pages
let failures = 0;
await login('demo@noor.app');
const paths = [
	'/',
	'/plan',
	'/library',
	'/halaqat',
	'/about',
	'/teachers',
	'/pricing',
	'/book?trial=1',
	'/contact',
	'/login',
	'/signup',
	'/dashboard',
	'/dashboard/lessons',
	'/dashboard/progress'
];
for (const width of [320, 360, 390, 414]) {
	for (const path of paths) failures += await audit(path, width);
}
await login('teacher@noor.app');
for (const width of [320, 390]) {
	for (const path of [
		'/teacher',
		'/teacher/lessons',
		'/teacher/students',
		'/teacher/schedule',
		'/teacher/packages'
	]) {
		failures += await audit(path, width);
	}
}
console.log(failures ? `\nAUDIT FAILURES: ${failures}` : '\nAll mobile audits passed');
await browser.close();
if (failures) process.exit(1);
