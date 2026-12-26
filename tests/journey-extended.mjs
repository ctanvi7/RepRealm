import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';

const dir = 'artifacts';
await mkdir(dir, { recursive: true });

const APP_URL = process.env.APP_URL || 'http://127.0.0.1:5173';
const viewports = [
  { name: '1920x1080', width: 1920, height: 1080 },
  { name: '1440x900', width: 1440, height: 900 },
  { name: '1366x768', width: 1366, height: 768 },
  { name: '390x844', width: 390, height: 844 },
];

const allErrors = [];
const allConsoleErrors = [];
const allFailedRequests = [];

for (const vp of viewports) {
  const browser = await chromium.launch({
    channel: 'chrome',
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  });
  const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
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
    await page.goto(APP_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.locator('canvas').first().waitFor({ state: 'attached', timeout: 30000 });

    // Main menu
    const enterButton = page.getByRole('button', { name: /Enter Dawn Atoll|Continue Adventure/i });
    await enterButton.waitFor({ state: 'visible', timeout: 30000 });
    await page.screenshot({ path: `${dir}/extended-${vp.name.toLowerCase()}-menu.png` });

    // Enter world + intro (4 beats)
    await enterButton.click();
    for (let beat = 0; beat < 4; beat += 1) {
      const continueButton = page.getByRole('button', { name: /Enter Dawn Atoll|Continue/i });
      await continueButton.waitFor({ state: 'visible', timeout: 10000 });
      await continueButton.click();
      if (beat < 3) await page.waitForTimeout(300);
    }

    // Mission 1 intro
    const beginWorkout = page.getByRole('button', { name: /Begin Vitalis Workout/i });
    await beginWorkout.waitFor({ state: 'visible', timeout: 20000 });
    await page.screenshot({ path: `${dir}/extended-${vp.name.toLowerCase()}-mission-intro.png` });

    // Complete missions 0->1 (bridge)
    for (let i = 0; i < 2; i += 1) {
      await beginWorkout.waitFor({ state: 'visible', timeout: 20000 });
      await beginWorkout.click();
      await page.getByRole('button', { name: /Confirm Complete & Channel Energy/i }).waitFor({ state: 'visible', timeout: 10000 });
      await page.getByRole('button', { name: /Confirm Complete & Channel Energy/i }).click();
      await page.waitForTimeout(7500);
    }
    await page.screenshot({ path: `${dir}/extended-${vp.name.toLowerCase()}-bridge.png` });

    // Complete missions 2->3 (celebration)
    for (let i = 0; i < 2; i += 1) {
      await beginWorkout.waitFor({ state: 'visible', timeout: 20000 });
      await beginWorkout.click();
      await page.getByRole('button', { name: /Confirm Complete & Channel Energy/i }).waitFor({ state: 'visible', timeout: 10000 });
      await page.getByRole('button', { name: /Confirm Complete & Channel Energy/i }).click();
      await page.waitForTimeout(7500);
    }
    await page.getByRole('heading', { name: /Dawn Atoll Restored/i }).waitFor({ state: 'visible', timeout: 15000 });
    await page.screenshot({ path: `${dir}/extended-${vp.name.toLowerCase()}-celebration.png` });
    await page.getByRole('button', { name: /Admire Dawn Atoll/i }).click();

    // Daily Restoration UI (V6)
    const dailyBtn = page.getByRole('button', { name: /Daily/i });
    if ((await dailyBtn.count()) > 0) {
      await dailyBtn.click();
      await page.getByRole('heading', { name: /Today's Restoration Quest/i }).waitFor({ state: 'visible', timeout: 10000 });
      await page.screenshot({ path: `${dir}/extended-${vp.name.toLowerCase()}-daily-restoration.png` });
      // Verify streak and quest render
      const streak = await page.locator('.daily-streak-number').first();
      await streak.waitFor({ state: 'visible', timeout: 5000 });
      await page.getByRole('button', { name: /Close/i }).first().click();
    }

    // Reload + persistence
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.getByRole('button', { name: /Continue Adventure/i }).waitFor({ state: 'visible', timeout: 30000 });
    const saved = await page.evaluate(() => localStorage.getItem('reprealm.world.v1'));
    assert.ok(saved && saved.includes('Sky crystal'), `${vp.name}: world progress should persist`);

    // Mobile horizontal overflow check
    if (vp.width < 768) {
      const noOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      );
      assert.equal(noOverflow, true, `${vp.name}: no horizontal overflow`);
    }

    await page.screenshot({ path: `${dir}/extended-${vp.name.toLowerCase()}-final.png` });
    allErrors.push(...errors.map((e) => `[${vp.name}] ${e}`));
    allConsoleErrors.push(...consoleErrors.map((e) => `[${vp.name}] ${e}`));
    allFailedRequests.push(...failedRequests.map((r) => `[${vp.name}] ${r.url} ${r.error}`));

    await writeFile(
      `${dir}/result-${vp.name.toLowerCase()}.txt`,
      JSON.stringify({ viewport: vp.name, result: 'passed', errors, consoleErrors, failedRequests }, null, 2) + '\n',
    );
  } catch (error) {
    await page.screenshot({ path: `${dir}/extended-${vp.name.toLowerCase()}-failure.png`, fullPage: true }).catch(() => {});
    await writeFile(
      `${dir}/diagnostics-${vp.name.toLowerCase()}.json`,
      JSON.stringify({
        viewport: vp.name,
        error: error instanceof Error ? { name: error.name, message: error.message } : String(error),
        url: page.url(),
        errors,
        consoleErrors,
        failedRequests,
      }, null, 2),
    );
    allErrors.push(`[${vp.name}] FAILED: ${error instanceof Error ? error.message : String(error)}`);
    throw error;
  } finally {
    await context.tracing.stop({ path: `${dir}/extended-journey-${vp.name.toLowerCase()}.zip` }).catch(() => {});
    await browser.close();
  }
}

assert.deepEqual(allErrors, [], 'no uncaught page errors across viewports');
await writeFile(
  `${dir}/result-all.txt`,
  JSON.stringify({ result: 'passed', viewports: viewports.map((v) => v.name), errors: allErrors, consoleErrors: allConsoleErrors, failedRequests: allFailedRequests }, null, 2) + '\n',
);
console.log('Extended Playwright journey PASSED across all viewports');
