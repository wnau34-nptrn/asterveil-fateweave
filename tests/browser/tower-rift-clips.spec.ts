import { test, expect } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';

// Owner clip capture for tower floor 10 (owner 2026-12-05 battle art direction), 390px real time, real UI/scene/resolver:
// FX_CLIPS=1 npx playwright test tests/browser/tower-rift-clips.spec.ts --output=test-results/ally-fx-clips
// then python3 tests/browser/fixtures/encode-ally-fx-clips.py
test.skip(!process.env.FX_CLIPS, 'owner clip capture only');
test.setTimeout(180_000);
test('ally fx clip tower-rift', async ({ browser }, info) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'no-preference' });
  const page = await ctx.newPage();
  try {
    await page.goto('tests/browser/fixtures/tower-rift.html');
    await expect(page.locator('#start')).toBeEnabled({ timeout: 15_000 });
    const dir = info.outputPath('clip'); mkdirSync(`${dir}/frames`, { recursive: true });
    const cdp = await ctx.newCDPSession(page), stamps: string[] = [];
    cdp.on('Page.screencastFrame', f => { const n = String(stamps.length).padStart(4, '0'); writeFileSync(`${dir}/frames/${n}.jpg`, Buffer.from(f.data, 'base64')); stamps.push(`${n} ${f.metadata.timestamp}`); void cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }); });
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 85, everyNthFrame: 1 });
    await page.locator('#start').click(); await page.waitForTimeout(600);
    // Round 1 heroes attack, the warden gathers; round 2 under the veil, then Cataclysm; then the Wave round begins.
    for (let i = 0; i < 80; i++) {
      if ((await page.evaluate(() => window.towerRiftQA.cataclysms())).length) break;
      const target = page.locator('[data-ui=target].valid-target').first();
      if (await target.isVisible().catch(() => false)) { await page.waitForTimeout(350); await target.click().catch(() => {}); } else await page.waitForTimeout(200);
    }
    await page.waitForTimeout(2500);
    await cdp.send('Page.stopScreencast'); writeFileSync(`${dir}/stamps.txt`, stamps.join('\n'));
    expect((await page.evaluate(() => window.towerRiftQA.cataclysms())).length).toBe(1);
  } finally { await ctx.close(); }
});
