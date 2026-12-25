import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';

const dir = 'artifacts';
await mkdir(dir, { recursive: true });

const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
});

const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await context.newPage();
const errors = [];
const consoleErrors = [];
const failedRequests = [];

page.on('pageerror', (error) => errors.push(error.message));
page.on('console', (message) => {
  if (message.type() === 'error') consoleErrors.push(message.text());
});
page.on('requestfailed', (request) => {
  failedRequests.push({
    url: request.url(),
    error: request.failure()?.errorText || 'unknown request failure',
  });
});

await context.tracing.start({ screenshots: true, snapshots: true, sources: true });

try {
  await page.goto(process.env.APP_URL || 'http://127.0.0.1:5173', {
    waitUntil: 'domcontentloaded',
    timeout: 30000,
  });
  await page.locator('canvas').first().waitFor({ state: 'attached', timeout: 30000 });

  // Allow the software WebGL renderer time to compile shaders and draw its first frame.
  await page.getByRole('button', { name: /Enter Dawn Atoll|Continue Adventure/i })
    .waitFor({ state: 'visible', timeout: 30000 });
  await page.screenshot({ path: `${dir}/main-menu.png` });

  // Enter gameplay seamlessly
  await page.getByRole('button', { name: /Enter Dawn Atoll|Continue Adventure/i }).click();
  await page.getByRole('button', { name: /Mission/i }).waitFor({ timeout: 15000 });
  await page.screenshot({ path: `${dir}/gameplay.png` });

  // Step 0 -> Step 1 -> Step 2 (Bridge restored)
  for (let i = 0; i < 2; i++) {
    await page.getByRole('button', { name: /Mission/i }).click();
    await page.getByRole('button', { name: /Confirm Complete & Channel Energy/i }).click();
  }
  await page.waitForTimeout(1600);
  await page.screenshot({ path: `${dir}/bridge-restored.png` });

  // Step 2 -> Step 3 -> Celebration
  for (let i = 0; i < 2; i++) {
    await page.getByRole('button', { name: /Mission/i }).click();
    await page.getByRole('button', { name: /Confirm Complete & Channel Energy/i }).click();
  }
  await page.getByRole('heading', { name: /Dawn Atoll Restored/i }).waitFor();
  await page.screenshot({ path: `${dir}/celebration.png` });
  await page.getByRole('button', { name: /Admire Dawn Atoll/i }).click();

  // Verify persistence across reload
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: /Continue Adventure/i }).waitFor({ timeout: 30000 });
  const saved = await page.evaluate(() => localStorage.getItem('reprealm.world.v1'));
  assert.ok(saved && saved.includes('Sky crystal'));

  // Mobile layout width check
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: /Continue Adventure/i }).click();
  await page.waitForTimeout(400);
  const noOverflow = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
  assert.equal(noOverflow, true);
  await page.screenshot({ path: `${dir}/mobile-gameplay.png` });

  assert.deepEqual(errors, []);
  await writeFile(
    `${dir}/result.txt`,
    JSON.stringify({ result: 'passed', errors, consoleErrors, failedRequests }, null, 2) + '\\n',
  );
} catch (error) {
  await page.screenshot({ path: `${dir}/failure.png`, fullPage: true }).catch(() => {});
  await writeFile(
    `${dir}/diagnostics.json`,
    JSON.stringify({
      error: error instanceof Error ? { name: error.name, message: error.message, stack: error.stack } : String(error),
      url: page.url(),
      title: await page.title().catch(() => null),
      visibleText: await page.locator('body').innerText().catch(() => ''),
      canvasCount: await page.locator('canvas').count().catch(() => 0),
      errors,
      consoleErrors,
      failedRequests,
    }, null, 2),
  );
  throw error;
} finally {
  await context.tracing.stop({ path: `${dir}/journey-trace.zip` }).catch(() => {});
  await browser.close();
}
