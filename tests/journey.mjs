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

const context = await browser.newContext({ viewport: { width: 640, height: 960 } });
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

  // The cinematic landing is visible before microphone onboarding. The
  // first-run language and privacy choices appear only after entering gameplay.
  const enterButton = page.getByRole('button', {
    name: /ENTER THE KINGDOM|CONTINUE YOUR QUEST/i,
  });
  await enterButton.waitFor({ state: 'visible', timeout: 30000 });
  for (const [width, height] of [[1366, 768], [1920, 1080], [1280, 720], [768, 1024], [390, 844], [640, 360]]) {
    await page.setViewportSize({ width, height });
    const help = page.getByRole('button', {name: 'How to Play'});
    await enterButton.focus();
    await help.focus();
    assert.equal(await help.evaluate(button => {
      const bounds = button.getBoundingClientRect();
      return bounds.bottom <= innerHeight && bounds.top >= 0 &&
        button.contains(document.elementFromPoint(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2));
    }), true, `last launch control is reachable at ${width}×${height}`);
    assert.equal(await page.locator('.nova-guardian-hud').isVisible(), false);
  }
  await page.setViewportSize({ width: 640, height: 960 });
  await enterButton.focus();
  await page.screenshot({ path: `${dir}/main-menu.png` });

  // Enter the world. First-run language and mic privacy are explicit.
  await page.getByLabel("Voice language").selectOption("en-IN");
  await enterButton.click();
  await page.getByRole('dialog', { name: 'NOVA Welcome' }).waitFor();
  await page.getByRole('heading', { name: 'Fitness Profile' }).waitFor({ timeout: 20000 });
  assert.equal(await page.evaluate(() => localStorage.getItem('reprealm.welcome.v1')), '1');
  await page.getByRole('button', { name: 'Skip profile' }).click();
  const languageChoice = page.locator('.nova-language-grid button').filter({ hasText: 'English' }).first();
  if (await languageChoice.isVisible().catch(() => false)) {
    await languageChoice.click();
    // NOVA requests microphone permission automatically after language choice.
    // Headless CI may deny it; gameplay continues with accessible controls.
  }
  // The story advances without navigation clicks, even with voice unavailable.
  const story = page.getByRole('dialog', { name: 'Realm Introduction' });
  await story.getByRole('heading', { name: 'The Floating Kingdoms' }).waitFor();
  await story.getByRole('button', { name: 'Pause story' }).press('Enter');
  await story.getByRole('button', { name: 'Resume story' }).waitFor();
  await page.screenshot({ path: `${dir}/story-cinematic.png` });
  assert.equal(await story.getByRole('button', { name: /^Continue$/i }).count(), 0);
  await story.getByRole('button', { name: 'Resume story' }).press('Enter');
  await story.getByRole('heading', { name: 'Your First Task' }).waitFor({ timeout: 45000 });
  await story.waitFor({ state: 'hidden', timeout: 20000 });

  // The first waypoint is world-space and does not block exploration.
  await page.waitForTimeout(3200);
  // The first portal is within the initial spawn's discovery radius.
  const arrival = page.locator('.quest-arrival');
  await arrival.waitFor({ state: 'visible', timeout: 20000 });
  assert.match(await arrival.innerText(), /NEW OBJECTIVE/i, 'mission should surface automatically without opening a menu');
  const ready = page.getByRole('button', { name: /I'm ready/i });
  await ready.waitFor({ state: 'visible', timeout: 20000 });
  await page.screenshot({ path: `${dir}/mission-1-waypoint.png` });
  await ready.click();

  // The first mission is timer-based. Readiness gates the countdown and the
  // mission completes from the timer event without a claim-reward click.
  await page.locator('.workout-hud').waitFor({ state: 'visible', timeout: 10000 });
  assert.equal(await page.locator('[role="dialog"]').count(), 0, 'workout should not use a blocking dialog');
  await page.waitForFunction(() => {
    const rpg = JSON.parse(localStorage.getItem('reprealm.rpg.v2') || '{}');
    return Array.isArray(rpg.completedLog) && rpg.completedLog.length >= 1;
  }, { timeout: 60000 });
  await page.screenshot({ path: `${dir}/first-mission-complete.png` });
  assert.equal(await page.locator('.workout-hud').count(), 0, 'workout HUD should dismiss after completion');
  const partialSession = await page.evaluate(() => localStorage.getItem('reprealm.workout.v5.dawn-step-0-beacon'));
  assert.equal(partialSession, null, 'completed session checkpoint should be cleared');
  const worldAfterFirstMission = await page.evaluate(() => JSON.parse(localStorage.getItem('reprealm.world.v1') || '{}'));
  assert.ok(Number(worldAfterFirstMission.world?.step) >= 1, 'first mission should advance the chapter from its completion event');

  // Verify saved world and RPG progression survive a reload.
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.getByRole('button', { name: /CONTINUE YOUR QUEST/i })
    .waitFor({ state: 'visible', timeout: 30000 });
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('reprealm.world.v1') || 'null'));
  assert.ok(saved?.world && Number(saved.world.step) >= 1, 'world progression should persist after reload');
  assert.ok(Array.isArray(saved.world.inventory), 'saved world should retain its inventory structure');
  const rpg = await page.evaluate(() => localStorage.getItem('reprealm.rpg.v2'));
  assert.ok(rpg && /vitalis|kingdomRestoration/i.test(rpg), 'Vitalis/restoration progress should persist');

  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('button', { name: 'Replay story' }).click();
  await story.getByRole('button', { name: 'Skip story' }).click();
  await story.waitFor({ state: 'hidden' });
  assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('reprealm.world.v1'))), saved);
  assert.equal(await page.evaluate(() => localStorage.getItem('reprealm.rpg.v2')), rpg);

  // Desktop and mobile layout width checks. The browser starts in the low
  // graphics preset to keep software-rendered CI responsive.
  await page.setViewportSize({ width: 1440, height: 900 });
  const desktopNoOverflow = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
  assert.equal(desktopNoOverflow, true, 'desktop layout should not overflow horizontally');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: /CONTINUE YOUR QUEST/i }).click();
  await page.waitForTimeout(400);
  const noOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth,
  );
  assert.equal(noOverflow, true, 'mobile layout should not overflow horizontally');
  await page.screenshot({ path: `${dir}/mobile-gameplay.png` });

  // Exercise the real workout control with a stubbed speech endpoint.
  const repSpeech = page.waitForRequest(request => {
    if (!request.url().endsWith('/voice/speak') || request.method() !== 'POST') return false;
    return request.postDataJSON().text === '1.';
  });
  await page.route('**/voice/speak', route => route.fulfill({
    status: 503, json: { detail: 'Intentional voice fixture outage.' },
  }));
  await page.evaluate(async () => {
    const { useGameStore } = await import('/src/state/gameStore.ts');
    const store = useGameStore.getState();
    store.setInputMode('keyboard');
    store.startMissionWorkout(1);
  });
  await page.getByRole('button', { name: 'Confirm completed movement' }).click();
  await repSpeech;
  await page.locator('.workout-hud-progress[aria-label="1 of 6 reps"]').waitFor();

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
