import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';

const dir = 'artifacts';
await mkdir(dir, { recursive: true });

const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
});

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));

  await page.goto(process.env.APP_URL || 'http://127.0.0.1:5173');
  await page.locator('canvas').first().waitFor();

  // Enter the world: fresh player sees the Vitalis story intro, then the
  // first mission is introduced automatically by the mission director.
  await page.getByRole('button', { name: /Enter Dawn Atoll|Continue Adventure/i }).waitFor({ timeout: 10000 });
  await page.screenshot({ path: `${dir}/main-menu.png` });
  await page.getByRole('button', { name: /Enter Dawn Atoll|Continue Adventure/i }).click();

  // Click through the story intro beats until the first mission cinematic appears.
  for (let i = 0; i < 4; i++) {
    await page.getByRole('button', { name: /Enter Dawn Atoll|Continue/i }).click();
    await page.waitForTimeout(300);
  }

  // Requirement: first mission automatically appears upon entering Dawn Atoll.
  await page.getByRole('button', { name: /Begin Vitalis Workout/i }).waitFor({ timeout: 15000 });
  await page.screenshot({ path: `${dir}/mission-1-intro.png` });

  // Run a mission: begin the prepared workout, then channel verified completion.
  const runMission = async () => {
    await page.getByRole('button', { name: /Begin Vitalis Workout/i }).waitFor({ timeout: 15000 });
    await page.getByRole('button', { name: /Begin Vitalis Workout/i }).click();
    await page.getByRole('button', { name: /Confirm Complete & Channel Energy/i }).click();
    await page.waitForTimeout(1200);
  };

  // Step 0 -> Step 1 -> Step 2 (bridge restored)
  await runMission();
  await runMission();
  await page.screenshot({ path: `${dir}/bridge-restored.png` });

  // Step 2 -> Step 3 -> Celebration (subsequent missions appear automatically)
  await runMission();
  await runMission();
  await page.getByRole('heading', { name: /Dawn Atoll Restored/i }).waitFor();
  await page.screenshot({ path: `${dir}/celebration.png` });
  await page.getByRole('button', { name: /Admire Dawn Atoll/i }).click();

  // Persistence across reload
  await page.reload();
  await page.getByRole('button', { name: /Continue Adventure/i }).waitFor({ timeout: 10000 });
  const saved = await page.evaluate(() => localStorage.getItem('reprealm.world.v1'));
  assert.ok(saved && saved.includes('Sky crystal'));
  const rpg = await page.evaluate(() => localStorage.getItem('reprealm.rpg.v2'));
  assert.ok(rpg && /vitalis|kingdomRestoration/.test(rpg));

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
    'Passed V3 autonomous mission journey: story intro, auto first mission, workout restoration, subsequent auto missions, reload persistence, mobile check.\n',
  );
} finally {
  await browser.close();
}
