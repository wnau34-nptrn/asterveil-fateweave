import { test, expect, type Page } from '@playwright/test';
import { chapterOne as map } from '../../src/content/world/chapter1';
import { encounterById as lookup } from '../../src/content/encounters/catalog';
import { newProfile } from '../../src/core/world/profile';
import { parseGame, SAVE_VERSION } from '../../src/core/save/expedition-save';
import type { Profile } from '../../src/core/world/types';
import { xpAt } from '../fixtures/camp-level';
import { chooseForgeTask } from './forge-navigation';
const key = 'asterveil.fateweave.expedition.v1';

// Owner 2026-12-04 (“ตอนตีบวก ต้องกดหลายจังหวะ … แลกแร่ได้ทีละ 5”): one commit reaches an enhance goal, several pieces
// recycle at once, and smelting takes any amount with one tap. Real canvas + DOM at 390 px.
async function open(page: Page): Promise<() => Promise<Profile>> {
  const p = newProfile(map, 17); p.tutorialDone = true; p.veteran = true; p.commander = { name: 'อารี', crest: 'star', color: 'gold', camp: 'ค่ายอารี' };
  p.campXp = xpAt(6); p.cleared = ['ruined-border', 'deep-forest', 'veil-frontier'];
  p.items = [{ uid: 1, slot: 'body', rarity: 1, level: 3, affixes: ['hp'] }, { uid: 2, slot: 'head', rarity: 0, level: 2, affixes: [] }, { uid: 3, slot: 'boots', rarity: 0, level: 2, affixes: [] }, { uid: 4, slot: 'gloves', rarity: 0, level: 1, affixes: [], locked: true }];
  p.nextItem = 5; p.bank.ore = 600; p.bank.dust = 120;
  const raw = JSON.stringify({ version: SAVE_VERSION, profile: p, run: null }); parseGame(raw, map, lookup);
  await page.addInitScript(({ key, raw }) => { if (!localStorage.getItem(key)) localStorage.setItem(key, raw); }, { key, raw });
  await page.setViewportSize({ width: 390, height: 844 }); await page.goto('./?server=off'); await page.locator('#continue').click();
  await page.locator('#lobby-tab-forge').click();
  return async () => (JSON.parse((await page.evaluate(k => localStorage.getItem(k), key))!) as { profile: Profile }).profile;
}

test('enhance to the furthest affordable step in one tap', async ({ page }, info) => {
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.message));
  const profile = await open(page); await chooseForgeTask(page, 'enhance'); await page.locator('#forge-item-1').click();
  await page.locator('#forge-goal-max').click(); await expect(page.locator('#forge-goal-max')).toHaveAttribute('aria-pressed', 'true');
  const target = Number(await page.locator('#forge-enhance').getAttribute('data-target')); expect(target).toBeGreaterThan(5);
  await page.screenshot({ path: info.outputPath('forge-enhance-goal-390.png') });
  await page.locator('#forge-enhance').click(); await expect(page.locator('#forge-success')).toContainText(`+0 → +${target}`);
  expect((await profile()).items.find(i => i.uid === 1)!.plus).toBe(target); expect(errors).toEqual([]);
});

test('recycle several pieces at once; locked ones cannot be ticked', async ({ page }, info) => {
  const profile = await open(page); await chooseForgeTask(page, 'recycle');
  await expect(page.locator('#forge-select-4')).toBeDisabled();
  await page.locator('#forge-select-2').click(); await page.locator('#forge-select-3').click(); await expect(page.locator('#forge-recycle-many')).toContainText('รีไซเคิล 2 ชิ้น');
  await page.screenshot({ path: info.outputPath('forge-recycle-batch-390.png') });
  await page.locator('#forge-recycle-many').click(); await expect(page.locator('.forge-batch li')).toHaveCount(2);
  const before = await profile(); await page.locator('#forge-recycle').click(); await page.locator('#forge-confirm').dblclick();
  await expect(page.locator('#forge-success')).toContainText('ทำลาย 2 ชิ้นแล้ว');
  const after = await profile(); expect(after.items.map(i => i.uid)).toEqual([1, 4]); expect(after.bank.ore).toBeGreaterThan(before.bank.ore);
});

test('smelt any amount with one tap', async ({ page }, info) => {
  const profile = await open(page); await chooseForgeTask(page, 'smelt');
  await page.locator('#forge-smelt-max').click(); await expect(page.locator('#forge-target')).toHaveValue('75');
  await page.screenshot({ path: info.outputPath('forge-smelt-390.png') });
  await page.locator('#forge-smelt').click(); await expect(page.locator('#forge-success')).toContainText('ได้รับฝุ่น 75 หน่วย');
  const after = await profile(); expect(after.bank).toMatchObject({ ore: 0, dust: 195 });
});
