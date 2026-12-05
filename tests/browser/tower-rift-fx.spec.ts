import { test, expect, type Page } from '@playwright/test';

// Tower floor 10 (owner 2026-12-05 battle art direction): on the crown backdrop the hall dims and threads pull taut while the
// warden really holds Rift Gathering; Rift Cataclysm's strike lands on the hero it really hit; the hall (`tower`) shows neither.
test.skip(process.env.PLAYWRIGHT_PAGES === 'true', 'source-only fixture');
test.setTimeout(120_000);
async function open(page: Page, query = '') {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`tests/browser/fixtures/tower-rift.html${query}`);
  await expect(page.locator('#start')).toBeEnabled({ timeout: 15_000 }); await page.locator('#start').click();
}
// Every hero attacks the warden until the wanted state shows up (bounded).
async function playUntil(page: Page, done: () => Promise<boolean>) {
  for (let i = 0; i < 80 && !(await done()); i++) {
    const target = page.locator('[data-ui=target].valid-target').first();
    if (await target.isVisible().catch(() => false)) await target.click().catch(() => {}); else await page.waitForTimeout(250);
  }
}
for (const reducedMotion of ['no-preference', 'reduce'] as const) test(`floor 10 rift gathering veil and cataclysm strike follow the real charge (${reducedMotion})`, async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion });
  const page = await ctx.newPage(), errors: string[] = []; page.on('pageerror', e => errors.push(e.message));
  try {
    await open(page);
    expect((await page.evaluate(() => window.towerRiftQA.rift())).veil).toBeUndefined();
    await playUntil(page, async () => !!(await page.evaluate(() => window.towerRiftQA.rift())).veil);
    const veil = await page.evaluate(() => window.towerRiftQA.rift());
    expect(veil.veil).toBe('f1');
    expect(await page.evaluate(() => window.towerRiftQA.intent())).toBe('Rift Cataclysm');   // the announced release
    if (reducedMotion === 'reduce') expect(veil.alpha).toBe(1);
    await playUntil(page, async () => (await page.evaluate(() => window.towerRiftQA.cataclysms())).length > 0);
    const struck = await page.evaluate(() => window.towerRiftQA.cataclysms());
    expect(struck).toHaveLength(1);
    await expect.poll(async () => (await page.evaluate(() => window.towerRiftQA.rift())).veil).toBeUndefined();
    expect(errors).toEqual([]);
  } finally { await ctx.close(); }
});
test('the tower hall (normal floors) never dims or strikes', async ({ page }) => {
  await open(page, '?scene=tower');
  await playUntil(page, async () => (await page.evaluate(() => window.towerRiftQA.round())) >= 4);
  expect((await page.evaluate(() => window.towerRiftQA.rift())).veil).toBeUndefined();
  expect(await page.evaluate(() => window.towerRiftQA.cataclysms())).toEqual([]);
});
