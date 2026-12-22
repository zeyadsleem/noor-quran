/**
 * Architecture + contrast gate (CI). Layers, top to bottom:
 *   routes (pages) -> features -> ui (UI SDK wrappers) -> domain (pure)
 *   server/api -> server/services -> server/db + domain
 * Domain imports nothing outside itself; ui never imports features/routes/
 * server; features never import routes/server; services never import
 * routes/api; api never touches db schema directly.
 * Also measures WCAG contrast of the text token pairs in both themes.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const src = join(root, 'src');
const files = [];
(function walk(dir) {
	for (const name of readdirSync(dir)) {
		const p = join(dir, name);
		if (statSync(p).isDirectory()) walk(p);
		else if (/\.(ts|svelte)$/.test(name)) files.push(p);
	}
})(src);

/** @param {string} rel */
const layerOf = (rel) => {
	if (rel.startsWith('lib/domain/')) return 'domain';
	if (rel.startsWith('lib/ui/')) return 'ui';
	if (rel.startsWith('lib/features/')) return 'features';
	if (rel.startsWith('lib/server/services/')) return 'services';
	if (rel.startsWith('lib/server/db/')) return 'db';
	if (rel === 'lib/server/api.ts') return 'api';
	if (rel.startsWith('lib/server/')) return 'server';
	if (rel.startsWith('routes/')) return 'routes';
	return 'lib';
};
// Forbidden import targets per layer (matched against the import specifier).
/** @type {Record<string, RegExp[]>} */
const FORBIDDEN = {
	domain: [
		/^#lib\/(?!domain\/)/,
		/^\$app\//,
		/^drizzle/,
		/^hono/,
		/^svelte/,
		/server/,
		/features/,
		/ui\//
	],
	ui: [/#lib\/(features|server|domain)\//, /routes\//],
	features: [/#lib\/server\//, /routes\//],
	services: [/routes\//, /server\/api/, /\$app\//, /features/, /#lib\/ui\//],
	api: [/db\/schema/, /drizzle-orm/],
	db: [/#lib\/(features|ui)\//, /routes\//, /services\//]
};

let failures = 0;
for (const file of files) {
	const rel = relative(src, file);
	const layer = layerOf(rel);
	const rules = FORBIDDEN[layer];
	if (!rules) continue;
	const text = readFileSync(file, 'utf8');
	for (const m of text.matchAll(/(?:from|import)\s+['"]([^'"]+)['"]/g)) {
		const spec = m[1];
		// Relative imports inside the same layer are fine.
		if (spec.startsWith('.') && !spec.includes('server') && !spec.includes('routes')) continue;
		if (rules.some((/** @type {RegExp} */ r) => r.test(spec))) {
			console.error(`LAYER VIOLATION ${rel} (${layer}) imports ${spec}`);
			failures++;
		}
	}
}
// bits-ui must stay gone; UI SDK is the primitive layer.
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
if (pkg.dependencies?.['bits-ui']) {
	console.error('bits-ui is back in dependencies; UI SDK replaced it');
	failures++;
}
if (!pkg.dependencies?.['@ui-sdk/svelte']) {
	console.error('@ui-sdk/svelte missing from dependencies');
	failures++;
}

/* ---- WCAG contrast of token pairs (oklch -> linear sRGB -> luminance) ---- */
const tokens = readFileSync(join(src, 'lib/ui/tokens.css'), 'utf8');
/** @param {string} selector @returns {Record<string, number[]>} */
function themeVars(selector) {
	const block = tokens.slice(tokens.indexOf(selector));
	/** @type {Record<string, number[]>} */
	const vars = {};
	for (const m of block.matchAll(/--([\w-]+):\s*oklch\(([\d.]+)\s+([\d.]+)\s+([\d.]+)/g)) {
		if (!(m[1] in vars)) vars[m[1]] = [+m[2], +m[3], +m[4]];
		if (m[1] === 'shadow-lift') break;
	}
	return vars;
}
/** @param {number[]} oklch */
function luminance([L, C, H]) {
	const h = (H * Math.PI) / 180;
	const a = C * Math.cos(h);
	const b = C * Math.sin(h);
	const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
	const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
	const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
	const rgb = [
		4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
		-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
		-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s
	].map((v) => Math.min(1, Math.max(0, v)));
	return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}
/** @param {number[]} x @param {number[]} y */
const ratio = (x, y) => {
	const [hi, lo] = [luminance(x), luminance(y)].sort((a, b) => b - a);
	return (hi + 0.05) / (lo + 0.05);
};
const PAIRS = [
	['foreground', 'background'],
	['card-foreground', 'card'],
	['muted-foreground', 'background'],
	['muted-foreground', 'muted'],
	['primary-foreground', 'primary'],
	['secondary-foreground', 'secondary'],
	['accent-foreground', 'accent'],
	['popover-foreground', 'popover']
];
for (const [name, selector] of [
	['light', ':root'],
	['dark', '.dark']
]) {
	const vars = themeVars(selector);
	for (const [fg, bg] of PAIRS) {
		if (!vars[fg] || !vars[bg]) {
			console.error(`CONTRAST ${name}: missing token --${fg} or --${bg}`);
			failures++;
			continue;
		}
		const r = ratio(vars[fg], vars[bg]);
		console.log(`contrast ${name} ${fg} on ${bg}: ${r.toFixed(2)}`);
		if (r < 4.5) {
			console.error(`CONTRAST FAIL ${name} ${fg} on ${bg}: ${r.toFixed(2)} < 4.5`);
			failures++;
		}
	}
}

if (failures) {
	console.error(`\ncheck-architecture: ${failures} failure(s)`);
	process.exit(1);
}
console.log('\ncheck-architecture: layers + contrast OK');
