// Bundle size report + budget check for the client build.
// Usage: pnpm run build && pnpm run bundle   (BUNDLE_BUDGET_KB overrides budget)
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

const files = [];
(function walk(dir) {
	for (const entry of readdirSync(dir, { withFileTypes: true })) {
		const path = join(dir, entry.name);
		if (entry.isDirectory()) walk(path);
		else if (['.js', '.css'].includes(extname(entry.name))) {
			const raw = readFileSync(path);
			files.push({ path: relative(root, path), raw: raw.length, gzip: gzipSync(raw).length });
		}
	}
})(root);

files.sort((a, b) => b.gzip - a.gzip);
const totalGzip = files.reduce((sum, f) => sum + f.gzip, 0);
/** @param {number} n */
const kb = (n) => `${(n / 1024).toFixed(1)} KB`;
console.log(`Client bundle (${root}): ${files.length} JS/CSS files, ${kb(totalGzip)} gzip total`);
for (const f of files.slice(0, 10)) console.log(`  ${kb(f.gzip).padStart(10)} gzip  ${f.path}`);

const budgetKb = Number(process.env.BUNDLE_BUDGET_KB ?? 350);
if (totalGzip > budgetKb * 1024) {
	console.error(`Bundle budget exceeded: ${kb(totalGzip)} gzip > ${budgetKb} KB budget`);
	process.exit(1);
}
console.log(`Within budget (${budgetKb} KB gzip).`);
