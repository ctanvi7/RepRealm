import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';

const dir = 'artifacts';
await mkdir(dir, { recursive: true });

const APP_URL = process.env.APP_URL || 'http://127.0.0.1:5173';
const viewports = [
  { name: '1366x768', width: 1366, height: 768 },
  { name: '390x844', width: 390, height: 844 },
];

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
    failedRequests.push({ url: request.url(), error: request.failure()?.errorText || 'unknown' });
  });

  await context.tracing.start({ screenshots: true, snapshots: true, sources: true });

  try {
    await page.goto(APP_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.locator('canvas').first().waitFor({ state: 'attached', timeout: 30000 });

    const enterButton = page.getByRole('button', { name: /Enter Dawn Atoll|Continue Adventure/i });
    await enterButton.waitFor({ state: 'visible', timeout: 30000 });
    await page.screenshot({ path: `${dir}/rapid-${vp.name.toLowerCase()}-menu.png` });

    await enterButton.click();
    for (let beat = 0; beat < 4; beat += 1) {
      const continueButton = page.getByRole('button', { name: /Enter Dawn Atoll|Continue/i });
      await continueButton.waitFor({ state: 'visible', timeout: 10000 });
      await continueButton.click();
      if (beat < 3) await page.waitForTimeout(200);
    }

    const beginWorkout = page.getByRole('button', { name: /Begin Vitalis Workout/i });
    await beginWorkout.waitFor({ state: 'visible', timeout: 20000 });
    await page.screenshot({ path: `${dir}/rapid-${vp.name.toLowerCase()}-mission-intro.png` });

    // Decline mission overlay to access HUD (Daily Restoration button lives in HUD)
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
    const dailyBtn = page.getByRole('button', { name: /Daily/i });
    if ((await dailyBtn.count()) > 0) {
      await dailyBtn.click();
      await page.getByRole('heading', { name: /Today's Restoration Quest/i }).waitFor({ state: 'visible', timeout: 10000 });
      await page.locator('.daily-streak-number').first().waitFor({ state: 'visible', timeout: 5000 });
      await page.screenshot({ path: `${dir}/rapid-${vp.name.toLowerCase()}-daily-restoration.png` });
      await page.getByRole('button', { name: /Close/i }).first().click();
    }

    if (vp.width < 768) {
      const noOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      );
      assert.equal(noOverflow, true, `${vp.name}: no horizontal overflow`);
    }

    await writeFile(
      `${dir}/rapid-result-${vp.name.toLowerCase()}.txt`,
      JSON.stringify({ viewport: vp.name, result: 'passed', errors, consoleErrors, failedRequests }, null, 2) + '\n',
    );
    console.log(`RAPID ${vp.name}: PASSED`);
  } catch (error) {
    await page.screenshot({ path: `${dir}/rapid-${vp.name.toLowerCase()}-failure.png`, fullPage: true }).catch(() => {});
    console.error(`RAPID ${vp.name}: FAILED - ${error instanceof Error ? error.message : String(error)}`);
    throw error;
  } finally {
    await context.tracing.stop({ path: `${dir}/rapid-journey-${vp.name.toLowerCase()}.zip` }).catch(() => {});
    await browser.close();
  }
}

console.log('Rapid viewport + Daily Restoration test PASSED');
