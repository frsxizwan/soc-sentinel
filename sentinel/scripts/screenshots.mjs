/**
 * Captures the README screenshots and doubles as a smoke test: it fails if any
 * screen logs a console error, makes an external request, or scrolls sideways.
 *
 *   npm run build && npm run preview &     # serves http://localhost:4173
 *   npm run screenshots                    # needs Playwright + Chromium available
 */
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';

// Playwright is not a project dependency: install it yourself (npm i -D playwright)
// or rely on a global install. createRequire lets either resolve.
const { chromium } = createRequire(import.meta.url)('playwright');

const BASE = process.env.SENTINEL_URL ?? 'http://localhost:4173';
const OUT = new URL('../docs/screenshots/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });

const SCREENS = [
  ['overview', '/'],
  ['threat-intel', '/threats'],
  ['topology', '/topology'],
  ['events', '/events'],
  ['incidents', '/incidents'],
  ['vulnerabilities', '/vulnerabilities'],
  ['analytics', '/analytics'],
  ['settings', '/settings'],
];

const problems = [];
const browser = await chromium.launch();

async function open(context, path) {
  const page = await context.newPage();
  page.on('console', (m) => m.type() === 'error' && problems.push(`console error on ${path}: ${m.text()}`));
  page.on('pageerror', (e) => problems.push(`page error on ${path}: ${e.message}`));
  page.on('request', (r) => {
    const url = r.url();
    if (!url.startsWith(BASE) && !url.startsWith('data:')) problems.push(`external request on ${path}: ${url}`);
  });
  await page.goto(`${BASE}/#${path}`);
  await page.waitForSelector('[role="status"]', { state: 'detached', timeout: 10_000 }).catch(() => {});
  await page.waitForTimeout(500);
  return page;
}

async function checkOverflow(page, label) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (overflow > 1) problems.push(`horizontal overflow of ${overflow}px on ${label}`);
}

for (const [device, viewport, scale] of [
  ['desktop', { width: 1440, height: 900 }, 1],
  ['mobile', { width: 390, height: 844 }, 2],
]) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: scale });
  for (const [name, path] of SCREENS) {
    const page = await open(context, path);
    await checkOverflow(page, `${name} (${device})`);
    if (device === 'desktop') {
      // Grow the viewport to the page so the fixed sidebar spans the whole capture.
      const height = await page.evaluate(() => document.documentElement.scrollHeight);
      await page.setViewportSize({ width: viewport.width, height: Math.max(height, viewport.height) });
      await page.waitForTimeout(250);
    }
    await page.screenshot({ path: `${OUT}${device}-${name}.png` });
    await page.close();
  }

  // Interaction states.
  let page = await open(context, '/incidents');
  await page.getByRole('button', { name: /Open INC-1048/ }).click();
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}${device}-incident-detail.png` });
  await page.close();

  page = await open(context, '/events');
  await page.getByRole('searchbox', { name: 'Search events' }).fill('no-such-event');
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}${device}-events-empty.png` });
  await page.close();

  page = await open(context, '/analytics');
  await page.getByRole('tab', { name: 'Response' }).click();
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}${device}-analytics-response.png` });
  await page.close();

  if (device === 'mobile') {
    page = await open(context, '/');
    await page.getByRole('button', { name: 'Open navigation' }).click();
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${OUT}mobile-navigation.png` });
    await page.close();
  }
  await context.close();
}

// Loading and error states (desktop).
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
let page = await context.newPage();
await page.goto(`${BASE}/#/`);
await page.waitForSelector('[role="status"]');
await page.screenshot({ path: `${OUT}desktop-loading.png` });
await page.close();

page = await context.newPage();
await page.addInitScript(() => localStorage.setItem('sentinel:prefs:v1', JSON.stringify({ simulateFailure: true })));
await page.goto(`${BASE}/#/events`);
await page.waitForSelector('[role="alert"]');
await page.screenshot({ path: `${OUT}desktop-error.png` });
await page.close();

await browser.close();

if (problems.length) {
  console.error(`Smoke check found ${problems.length} problem(s):\n- ${problems.join('\n- ')}`);
  process.exit(1);
}
console.log(`Smoke check passed. Screenshots written to ${OUT}`);
