import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { defineConfig, devices } from '@playwright/test';

// Smoke + a11y only. Uses Playwright's chromium (CI installs it); set
// PW_CHROME_PATH to reuse a specific system Chromium instead.
const systemChrome = process.env.PW_CHROME_PATH;
const baseURL = process.env.BASE_URL ?? 'http://127.0.0.1:4173';
// Some system Chromium builds require a WebGL domain policy file at startup.
const policyPath =
	'/var/lib/hatch-browser/rootfs-base/usr/share/hatch/chromium/webgl-allowed-domains.txt';
const policyArgs =
	systemChrome && existsSync(policyPath)
		? [
				`--hatch-webgl-allowed-domains-file=${policyPath}`,
				`--hatch-webgl-allowed-domains-sha256=${createHash('sha256').update(readFileSync(policyPath)).digest('hex')}`
			]
		: [];

export default defineConfig({
	testDir: 'e2e',
	timeout: 60_000,
	retries: process.env.CI ? 1 : 0,
	reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
	use: {
		baseURL,
		trace: 'retain-on-failure',
		launchOptions: systemChrome
			? {
					executablePath: systemChrome,
					args: [
						'--no-sandbox',
						'--disable-dev-shm-usage',
						'--disable-features=LocalNetworkAccessChecks,LocalNetworkAccessForNavigations,LocalNetworkAccessForSubframeNavigations,BlockInsecurePrivateNetworkRequests',
						'--allow-insecure-localhost',
						'--no-proxy-server',
						...policyArgs
					]
				}
			: undefined
	},
	projects: [
		{
			name: 'desktop',
			use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } }
		},
		{ name: 'mobile', use: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 } } }
	],
	webServer: process.env.BASE_URL
		? undefined
		: {
				command: 'pnpm exec vp dev --port 4173 --host 127.0.0.1',
				url: baseURL,
				reuseExistingServer: !process.env.CI,
				timeout: 120_000
			}
});
