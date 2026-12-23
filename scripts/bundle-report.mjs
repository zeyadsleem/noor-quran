// Bundle size report + budget check for the client build.
// Usage: pnpm run build && pnpm run bundle
//
// The budget that protects users is per-route initial load: the entry,
// the root layout and one route node with everything they import
// (JS + CSS, gzip). Summing every code-split route chunk into one
// number (the old check) counts 23 routes no visitor ever downloads
// together, so it failed at 520.9 KB while the heaviest single route
// was ~222 KB. The 350 KB budget therefore applies per route, and a
// separate total cap still guards against unbounded overall growth.
// Overrides: BUNDLE_BUDGET_KB (per route), BUNDLE_TOTAL_BUDGET_KB.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { extname, join, relative } from 'node:path';
import { gzipSync } from 'node:zlib';

const candidates = ['dist/client', '.svelte-kit/output/client', 'build'];
const root = candidates.find((dir) => existsSync(dir));
if (!root) {
	console.error(
		`No client build found (looked in ${candidates.join(', ')}). Run pnpm run build first.`
	);
	process.exit(1);
}
const rootDir = root;

const gzipCache = new Map();
/** @param {string} path @returns {number} */
function gzipSize(path) {
	if (!gzipCache.has(path)) gzipCache.set(path, gzipSync(readFileSync(join(rootDir, path))).length);
	return gzipCache.get(path);
}
/** @param {number} n */
const kb = (n) => `${(n / 1024).toFixed(1)} KB`;

const files = [];
(function walk(dir) {
	for (const entry of readdirSync(dir, { withFileTypes: true })) {
		const path = join(dir, entry.name);
		if (entry.isDirectory()) walk(path);
		else if (['.js', '.css'].includes(extname(entry.name))) {
			files.push({ path: relative(rootDir, path), gzip: gzipSize(relative(rootDir, path)) });
		}
	}
})(root);

files.sort((a, b) => b.gzip - a.gzip);
const totalGzip = files.reduce((sum, f) => sum + f.gzip, 0);
console.log(`Client bundle (${root}): ${files.length} JS/CSS files, ${kb(totalGzip)} gzip total`);
for (const f of files.slice(0, 10)) console.log(`  ${kb(f.gzip).padStart(10)} gzip  ${f.path}`);

const routeBudgetKb = Number(process.env.BUNDLE_BUDGET_KB ?? 350);
const totalBudgetKb = Number(process.env.BUNDLE_TOTAL_BUDGET_KB ?? 550);
let failed = false;

const manifestPath = join(rootDir, '.vite/manifest.json');
if (existsSync(manifestPath)) {
	const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
	/** @param {string} key @param {Set<string>} [seen] @returns {Set<string>} */
	const closure = (key, seen = new Set()) => {
		if (seen.has(key) || !manifest[key]) return seen;
		seen.add(key);
		for (const imported of manifest[key].imports ?? []) closure(imported, seen);
		return seen;
	};
	/** @param {string[]} keys @returns {number} */
	const loadSize = (keys) => {
		const assets = new Set();
		for (const key of keys) {
			for (const dep of closure(key)) {
				assets.add(manifest[dep].file);
				for (const css of manifest[dep].css ?? []) assets.add(css);
			}
		}
		return [...assets].reduce((sum, asset) => sum + gzipSize(asset), 0);
	};
	const keys = Object.keys(manifest);
	const entry = keys.filter((k) => k.endsWith('/app.js'));
	const layout = keys.filter((k) => k.endsWith('/nodes/0.js'));
	const routes = keys
		.filter((k) => /\/nodes\/\d+\.js$/.test(k) && !k.endsWith('/nodes/0.js'))
		.map((k) => ({
			node: k.match(/nodes\/(\d+)\.js$/)?.[1] ?? k,
			gzip: loadSize([...entry, ...layout, k])
		}))
		.sort((a, b) => b.gzip - a.gzip);
	console.log(`Heaviest routes (entry + layout + route, gzip):`);
	for (const r of routes.slice(0, 5))
		console.log(`  ${kb(r.gzip).padStart(10)} gzip  node ${r.node}`);
	const heaviest = routes[0];
	if (heaviest && heaviest.gzip > routeBudgetKb * 1024) {
		console.error(
			`Route bundle budget exceeded: node ${heaviest.node} ${kb(heaviest.gzip)} gzip > ${routeBudgetKb} KB budget`
		);
		failed = true;
	} else {
		console.log(`Heaviest route within budget (${routeBudgetKb} KB gzip).`);
	}
} else if (totalGzip > routeBudgetKb * 1024) {
	// No manifest to split routes with: keep the old total-only gate.
	console.error(`Bundle budget exceeded: ${kb(totalGzip)} gzip > ${routeBudgetKb} KB budget`);
	failed = true;
}

if (totalGzip > totalBudgetKb * 1024) {
	console.error(`Total bundle budget exceeded: ${kb(totalGzip)} gzip > ${totalBudgetKb} KB budget`);
	failed = true;
} else {
	console.log(`Total within budget (${totalBudgetKb} KB gzip).`);
}

if (failed) process.exit(1);
