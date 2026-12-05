import { expect, test, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { chapterOne as map } from '../../src/content/world/chapter1';
import { encounterById as lookup } from '../../src/content/encounters/catalog';
import { MAPS } from '../../src/content/world/maps';
import { newProfile, depart } from '../../src/core/world/profile';
import { currentSave } from '../fixtures/current-save';

// Owner clip capture for the ally battle effects (docs/validation/battle-art-direction; owner 2026-12-05 “เห็นด้วย ทำตามที่แนะนำเลย”):
// the real game at 390px, real time.
// FX_CLIPS=1 npx playwright test tests/browser/ally-fx-clips.spec.ts --output=test-results/ally-fx-clips
// then python3 tests/browser/fixtures/encode-ally-fx-clips.py
test.skip(!process.env.FX_CLIPS, 'owner clip capture only');
const key = 'asterveil.fateweave.expedition.v1', lessonKey = 'asterveil.fateweave.lessons.v1';
function battleSave(encounterId: string): string {
  const p = newProfile(map, 17, ['guardian', 'tracer', 'weaver', 'healer', 'metta']);
  p.commander = { name: 'อารี', crest: 'star', color: 'gold', camp: 'ค่ายอารี' }; p.tutorialDone = true; p.cleared = [MAPS[0]!.id];
  const game = depart(p, map, lookup, 77), run = game.run;
  run.battle = { kind: 'random', encounterId, entry: { ...run.hp }, commands: [] };
  return currentSave(game);
}
async function record(page: Page, encounterId: string, dir: string, play: () => Promise<void>): Promise<string[]> {
  await page.addInitScript(({ key, raw, lessonKey }) => {
    if (sessionStorage.getItem('clip-seed')) return;
    localStorage.setItem(lessonKey, JSON.stringify({ seen: [], off: true })); localStorage.setItem(key, raw); sessionStorage.setItem('clip-seed', '1');
  }, { key, raw: battleSave(encounterId), lessonKey });
  await page.goto('./?server=off'); await page.locator('#continue').click({ timeout: 15_000 });
  await page.locator('#battle-view').waitFor({ state: 'visible', timeout: 15_000 });
  await expect(page.locator('#start')).toBeEnabled({ timeout: 15_000 });
  mkdirSync(`${dir}/frames`, { recursive: true });
  const cdp = await page.context().newCDPSession(page), stamps: string[] = [];
  cdp.on('Page.screencastFrame', f => { const n = String(stamps.length).padStart(4, '0'); writeFileSync(`${dir}/frames/${n}.jpg`, Buffer.from(f.data, 'base64')); stamps.push(`${n} ${f.metadata.timestamp}`); void cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }); });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 90, everyNthFrame: 1 });
  await play();
  await cdp.send('Page.stopScreencast'); writeFileSync(`${dir}/stamps.txt`, stamps.join('\n'));
  return stamps;
}

test('ally fx clip turn-ring', async ({ browser }, info) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'no-preference' });
  const page = await ctx.newPage();
  try {
    const stamps = await record(page, 'thorn-host', info.outputPath('clip'), async () => {
      await page.waitForTimeout(600);
      await page.locator('#start').click(); await page.waitForTimeout(2500);
      // Two committed hero turns: the ring leaves during playback and sparkles again on the next hero.
      for (let i = 0; i < 2; i++) {
        await page.locator('[data-ui=target].valid-target').first().click();
        await expect(page.locator('.next-target-mark').first()).toBeVisible({ timeout: 20_000 });
        await page.waitForTimeout(2200);
      }
    });
    expect(stamps.length).toBeGreaterThan(30);
  } finally { await ctx.close(); }
});
