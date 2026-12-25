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

  // Wait for loading screen to transition into Main Menu
  await page.getByRole('button', { name: /Enter Dawn Atoll|Continue Adventure/i }).waitFor({ timeout: 10000 });
  await page.screenshot({ path: `${dir}/main-menu.png` });

  // Enter gameplay seamlessly
  await page.getByRole('button', { name: /Enter Dawn Atoll|Continue Adventure/i }).click();
  await page.getByRole('button', { name: /Mission/i }).waitFor();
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
  await page.reload();
  await page.getByRole('button', { name: /Continue Adventure/i }).waitFor({ timeout: 10000 });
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
    'Passed V2 full-screen game journey, bridge restoration, beacon celebration, reload persistence, and mobile viewport check.\n',
  );
} finally {
  await browser.close();
}
