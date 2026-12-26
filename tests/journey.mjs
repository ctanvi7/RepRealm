import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';

const dir = 'artifacts';
await mkdir(dir, { recursive: true });

const browser = await chromium.launch({
  channel: 'chrome',
  executablePath: process.env.CHROMIUM_PATH || undefined,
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

  // First-run NOVA language selection precedes the main menu. CI deliberately
  // skips microphone consent so the browser journey remains deterministic.
  const languageChoice = page.locator('.nova-language-grid button').filter({ hasText: 'English' }).first();
  if (await languageChoice.isVisible().catch(() => false)) {
    await languageChoice.click();
    await page.getByRole('button', { name: /Explore without microphone/i }).click();
  }

  // Wait for the actual menu control; canvas attachment alone does not prove
  // that the scene has rendered or that the loading transition has completed.
  const enterButton = page.getByRole('button', {
    name: /Enter Dawn Atoll|Continue Adventure/i,
  });
  await enterButton.waitFor({ state: 'visible', timeout: 30000 });
  await page.screenshot({ path: `${dir}/main-menu.png` });

  // Enter the world. New players are shown the four-beat Vitalis story intro.
  await enterButton.click();
  for (let beat = 0; beat < 4; beat += 1) {
    const continueButton = page.getByRole('button', { name: /Enter Dawn Atoll|Continue/i });
    await continueButton.waitFor({ state: 'visible', timeout: 10000 });
    await continueButton.click();
    if (beat < 3) await page.waitForTimeout(300);
  }

  // The autonomous director introduces the first mission after the intro.
  const beginWorkout = page.getByRole('button', { name: /Begin Vitalis Workout/i });
  await beginWorkout.waitFor({ state: 'visible', timeout: 20000 });
  await page.screenshot({ path: `${dir}/mission-1-intro.png` });

  const runMission = async () => {
    // The director schedules each subsequent mission after a recovery interval.
    await beginWorkout.waitFor({ state: 'visible', timeout: 20000 });
    await beginWorkout.click();
    await page.getByRole('button', { name: /Confirm Complete & Channel Energy/i })
      .waitFor({ state: 'visible', timeout: 10000 });
    await page.getByRole('button', { name: /Confirm Complete & Channel Energy/i }).click();
    // Recovery is intentionally part of the game loop; allow the next mission
    // to be introduced rather than racing the director's seven-second delay.
    await page.waitForTimeout(7500);
  };

  // Step 0 -> Step 1 -> Step 2 (bridge restored).
  await runMission();
  await runMission();
  await page.screenshot({ path: `${dir}/bridge-restored.png` });

  // Step 2 -> Step 3 -> chapter celebration.
  await runMission();
  await runMission();
  await page.getByRole('heading', { name: /Dawn Atoll Restored/i })
    .waitFor({ state: 'visible', timeout: 15000 });
  await page.screenshot({ path: `${dir}/celebration.png` });
  await page.getByRole('button', { name: /Admire Dawn Atoll/i }).click();

  // Verify saved world and RPG progression survive a reload.
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.getByRole('button', { name: /Continue Adventure/i })
    .waitFor({ state: 'visible', timeout: 30000 });
  const saved = await page.evaluate(() => localStorage.getItem('reprealm.world.v1'));
  assert.ok(saved && saved.includes('Sky crystal'), 'world progress should persist after reload');
  const rpg = await page.evaluate(() => localStorage.getItem('reprealm.rpg.v2'));
  assert.ok(rpg && /vitalis|kingdomRestoration/i.test(rpg), 'Vitalis/restoration progress should persist');

  // Mobile layout width check.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: /Continue Adventure/i }).click();
  await page.waitForTimeout(400);
  const noOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth,
  );
  assert.equal(noOverflow, true, 'mobile layout should not overflow horizontally');
  await page.screenshot({ path: `${dir}/mobile-gameplay.png` });

  assert.deepEqual(errors, [], 'browser should not emit uncaught page errors');
  await writeFile(
    `${dir}/result.txt`,
    JSON.stringify({ result: 'passed', errors, consoleErrors, failedRequests }, null, 2) + '\\n',
  );
} catch (error) {
  await page.screenshot({ path: `${dir}/failure.png`, fullPage: true }).catch(() => {});
  await writeFile(
    `${dir}/diagnostics.json`,
    JSON.stringify({
      error: error instanceof Error
        ? { name: error.name, message: error.message, stack: error.stack }
        : String(error),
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
