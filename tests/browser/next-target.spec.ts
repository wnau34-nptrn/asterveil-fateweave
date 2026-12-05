import { expect, test, type Page } from '@playwright/test';
import { chapterOne as map } from '../../src/content/world/chapter1';
import { encounterById as lookup } from '../../src/content/encounters/catalog';
import { MAPS } from '../../src/content/world/maps';
import { parseGame } from '../../src/core/save/expedition-save';
import { newProfile, depart } from '../../src/core/world/profile';
import { currentSave } from '../fixtures/current-save';
import { heroText } from '../../src/ui/th';

// Next enemy target (owner 2026-12-05 “เห็นด้วย ทำตามที่แนะนำเลย”, docs/validation/battle-art-direction): while the player
// chooses, the hero the next enemy move is aimed at wears “เป้าถัดไป” and that enemy's queue slot is framed; it reads the
// same announced intent as the #intent panel and is gone while a turn is presented.
const key = 'asterveil.fateweave.expedition.v1', lessonKey = 'asterveil.fateweave.lessons.v1';
function battleSave(encounterId: string): string {
  const p = newProfile(map, 17, ['guardian', 'tracer', 'weaver', 'healer', 'metta']);
  p.commander = { name: 'อารี', crest: 'star', color: 'gold', camp: 'ค่ายอารี' }; p.tutorialDone = true; p.cleared = [MAPS[0]!.id];
  const game = depart(p, map, lookup, 77), run = game.run;
  run.battle = { kind: 'random', encounterId, entry: { ...run.hp }, commands: [] };
  return currentSave(game);
}
async function open(page: Page, encounterId: string): Promise<string[]> {
  await page.setViewportSize({ width: 390, height: 844 });
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.addInitScript(({ key, raw, lessonKey }) => {
    if (sessionStorage.getItem('nt-seed')) return;
    localStorage.setItem(lessonKey, JSON.stringify({ seen: [], off: true })); localStorage.setItem(key, raw); sessionStorage.setItem('nt-seed', '1');
  }, { key, raw: battleSave(encounterId), lessonKey });
  await page.goto('./?server=off'); await page.locator('#continue').click({ timeout: 15_000 });
  await page.locator('#battle-view').waitFor({ state: 'visible', timeout: 15_000 });
  return errors;
}
const intentOf = async (page: Page) => (await parseGame(await page.evaluate(k => localStorage.getItem(k)!, key), map, lookup, MAPS)).run!.battle!;

test('the next enemy target is tagged on the field and its attacker framed in the queue, 5 vs 5 at 390px', async ({ page }, info) => {
  const errors = await open(page, 'thorn-host');
  await expect(page.locator('.next-target-mark')).toHaveCount(0);
  await page.locator('#start').click();
  const mark = page.locator('.next-target-mark'); await expect(mark.first()).toBeVisible({ timeout: 15_000 });
  // The tag names the same hero as the #intent panel.
  const target = await mark.first().getAttribute('data-next-target');
  const heading = await page.locator('#intent h2').innerText();
  expect(await mark.count()).toBe(heading.includes('ทั้งทีม') ? await mark.count() : 1);
  if (!heading.includes('ทั้งทีม')) expect(heading).toContain(heroText[target!]!.name);
  await expect(page.locator('.turn-slot.next-attacker')).toHaveCount(1);
  await page.waitForTimeout(400); await page.screenshot({ path: info.outputPath('next-target-390.png') });
  // A committed turn: the tag leaves during the presentation and comes back for the new intent.
  await page.locator('[data-ui=target].valid-target').first().click();
  await expect(mark).toHaveCount(0);
  await expect(mark.first()).toBeVisible({ timeout: 20_000 });
  expect((await intentOf(page)).commands.length).toBe(1);
  await page.screenshot({ path: info.outputPath('next-target-after-390.png') });
  expect(errors).toEqual([]);
});
