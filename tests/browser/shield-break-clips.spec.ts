import { test, expect } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';

// Owner clip capture for the shield break (owner 2026-12-05 battle art direction), 390px real time, real UI/scene/resolver:
// FX_CLIPS=1 npx playwright test tests/browser/shield-break-clips.spec.ts --output=test-results/ally-fx-clips
// then python3 tests/browser/fixtures/encode-ally-fx-clips.py
test.skip(!process.env.FX_CLIPS, 'owner clip capture only');
for (const [name, skill, scenario] of [['shield-guard', 'guard', 'normal'], ['shield-barrier', 'aegis', 'blocked'], ['shield-barrier-break', 'aegis', 'partial']] as const)
  test(`ally fx clip ${name}`, async ({ browser }, info) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'no-preference' });
    const page = await ctx.newPage();
    try {
      await page.goto(`tests/browser/fixtures/defense.html?runtime=1&skill=${skill}&scenario=${scenario}`);
      await expect(page.locator('#start')).toBeEnabled();
      const dir = info.outputPath('clip'); mkdirSync(`${dir}/frames`, { recursive: true });
      const cdp = await ctx.newCDPSession(page), stamps: string[] = [];
      cdp.on('Page.screencastFrame', f => { const n = String(stamps.length).padStart(4, '0'); writeFileSync(`${dir}/frames/${n}.jpg`, Buffer.from(f.data, 'base64')); stamps.push(`${n} ${f.metadata.timestamp}`); void cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }); });
      await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 90, everyNthFrame: 1 });
      await page.locator('#start').click(); await page.waitForTimeout(800);
      await page.locator(`#action-${skill}`).click();
      await page.locator(`#target-${await page.evaluate(() => window.defenseQA.target())}`).click();
      await expect.poll(() => page.evaluate(() => window.defenseQA.shieldBreaks().length), { timeout: 15_000 }).toBeGreaterThan(0);
      await page.waitForTimeout(2000);
      await cdp.send('Page.stopScreencast'); writeFileSync(`${dir}/stamps.txt`, stamps.join('\n'));
      expect(stamps.length).toBeGreaterThan(30);
    } finally { await ctx.close(); }
  });
