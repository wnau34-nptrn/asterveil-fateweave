import { test, expect } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';

// Owner clip capture for the Saint heal light (owner 2026-12-05 battle art direction), 390px real time, real UI/scene/resolver:
// FX_CLIPS=1 npx playwright test tests/browser/saint-beam-clips.spec.ts --output=test-results/ally-fx-clips
// then python3 tests/browser/fixtures/encode-ally-fx-clips.py
test.skip(!process.env.FX_CLIPS, 'owner clip capture only');
for (const skill of ['communion', 'saintarc', 'sharewound'] as const)
  test(`ally fx clip saint-${skill}`, async ({ browser }, info) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'no-preference' });
    const page = await ctx.newPage();
    try {
      await page.goto(`tests/browser/fixtures/saint-dance-fx.html?skill=${skill}`);
      await page.waitForFunction(() => window.sdQA.atlasReady());
      const start = page.locator('#start'); await start.waitFor();
      const dir = info.outputPath('clip'); mkdirSync(`${dir}/frames`, { recursive: true });
      const cdp = await ctx.newCDPSession(page), stamps: string[] = [];
      cdp.on('Page.screencastFrame', f => { const n = String(stamps.length).padStart(4, '0'); writeFileSync(`${dir}/frames/${n}.jpg`, Buffer.from(f.data, 'base64')); stamps.push(`${n} ${f.metadata.timestamp}`); void cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }); });
      await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 90, everyNthFrame: 1 });
      await start.click(); await page.waitForTimeout(800);
      await page.locator(`#action-${skill}`).click();
      await page.locator(`#target-${await page.evaluate(() => window.sdQA.target())}`).click();
      await expect.poll(() => page.evaluate(() => window.sdQA.saintBeams().length), { timeout: 15_000 }).toBeGreaterThan(0);
      await page.waitForTimeout(1800);
      await cdp.send('Page.stopScreencast'); writeFileSync(`${dir}/stamps.txt`, stamps.join('\n'));
      expect(stamps.length).toBeGreaterThan(30);
    } finally { await ctx.close(); }
  });
