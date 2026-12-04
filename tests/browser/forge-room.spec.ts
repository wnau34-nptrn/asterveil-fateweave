import { test, expect, type Page } from '@playwright/test';
import { chapterOne as map } from '../../src/content/world/chapter1';
import { encounterById as lookup } from '../../src/content/encounters/catalog';
import { newProfile } from '../../src/core/world/profile';
import { parseGame, SAVE_VERSION } from '../../src/core/save/expedition-save';
import { xpAt } from '../fixtures/camp-level';
const key = 'asterveil.fateweave.expedition.v1';

// Forge room (owner 2026-12-04): the forge opens as a full-screen room like the rest tent. The HUD picks the same
// tasks as the launcher, the panel's ✕ folds it to show the room, “กลับค่าย” and Escape return to camp, and nothing
// is saved by looking around.
async function open(page: Page, w: number, h: number): Promise<() => Promise<string | null>> {
  const p = newProfile(map, 17); p.tutorialDone = true; p.veteran = true; p.commander = { name: 'อารี', crest: 'star', color: 'gold', camp: 'ค่ายอารี' };
  p.campXp = xpAt(6); p.cleared = ['ruined-border', 'deep-forest', 'veil-frontier'];
  p.items = [{ uid: 1, slot: 'body', rarity: 0, level: 3, affixes: [] }, { uid: 2, slot: 'head', rarity: 0, level: 2, affixes: [] }]; p.nextItem = 3;
  p.bank.ore = 400; p.bank.dust = 80;
  const raw = JSON.stringify({ version: SAVE_VERSION, profile: p, run: null }); parseGame(raw, map, lookup);
  await page.addInitScript(({ key, raw }) => { if (!localStorage.getItem(key)) localStorage.setItem(key, raw); }, { key, raw });
  await page.setViewportSize({ width: w, height: h }); await page.goto('./?server=off'); await page.locator('#continue').click();
  await page.locator('#lobby-tab-forge').click();
  return () => page.evaluate(k => localStorage.getItem(k), key);
}

test('forge room: HUD tasks, fold and return at 390x844', async ({ page }, info) => {
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.message));
  const saved = await open(page, 390, 844); const before = await saved();
  const room = page.locator('#forge-room'); await expect(room).toBeVisible();
  await expect(page.locator('#lobby-view')).toHaveAttribute('data-forge-room', 'open');
  await expect(page.locator('#forge-room-tasks')).toHaveAttribute('aria-expanded', 'true');
  // The panel sits between the header and the HUD, and every HUD button is a 44px+ target.
  const sheet = (await page.locator('#lobby-sheet').boundingBox())!, hud = (await page.locator('.forge-room-hud').boundingBox())!, top = (await page.locator('.forge-room-top').boundingBox())!;
  expect(sheet.y).toBeGreaterThanOrEqual(top.y + top.height - 1); expect(sheet.y + sheet.height).toBeLessThanOrEqual(hud.y + 1);
  for (const b of await page.locator('.forge-room-button').all()) { const r = (await b.boundingBox())!; expect(r.height).toBeGreaterThanOrEqual(44); expect(r.width).toBeGreaterThanOrEqual(44); }
  await page.screenshot({ path: info.outputPath('forge-room-tasks-390.png') });
  // HUD → the enhance item picker, the same as the launcher card.
  await page.locator('#forge-room-enhance').click();
  await expect(page.locator('#forge-room-enhance')).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#lobby-sheet-title')).toContainText('ตีบวก');
  await page.locator('#forge-item-1').click(); await expect(page.locator('.forge-enhancement')).toBeVisible();
  await page.screenshot({ path: info.outputPath('forge-room-enhance-390.png') });
  // ✕ folds the panel: the whole room shows, focus goes to the HUD button of the task that was open.
  await page.locator('#forge-room-fold').click();
  await expect(page.locator('#lobby-sheet')).toHaveCount(0); await expect(page.locator('#lobby-view')).toHaveAttribute('data-forge-room', 'folded');
  await expect(page.locator('#forge-room-enhance')).toBeFocused(); await expect(page.locator('#forge-room-hint')).toBeVisible();
  await page.screenshot({ path: info.outputPath('forge-room-folded-390.png') });
  // Keyboard: Enter on a HUD button opens its panel again.
  await page.locator('#forge-room-craft').focus(); await page.keyboard.press('Enter');
  await expect(page.locator('#forge-craft-hero')).toBeFocused();
  // Folded + Escape → camp; “กลับค่าย” also returns.
  await page.locator('#forge-room-fold').click(); await page.keyboard.press('Escape');
  await expect(room).toHaveCount(0); await expect(page.locator('#lobby-view')).not.toHaveAttribute('data-forge-room', /.*/);
  await page.locator('#lobby-tab-forge').click(); await page.locator('#forge-room-back').click(); await expect(room).toHaveCount(0);
  expect(await saved()).toBe(before); expect(errors).toEqual([]);
});

test('forge room fits a short phone with the panel under the header', async ({ page }) => {
  await open(page, 320, 568);
  const sheet = (await page.locator('#lobby-sheet').boundingBox())!, hud = (await page.locator('.forge-room-hud').boundingBox())!;
  expect(sheet.y).toBeLessThan(100); expect(sheet.y + sheet.height).toBeLessThanOrEqual(hud.y + 1);
  await page.locator('#forge-room-enhance').click(); await page.locator('#forge-item-1').click();
  const enhance = page.locator('#forge-enhance'); await expect(enhance).toBeVisible(); const b = (await enhance.boundingBox())!;
  expect(b.y + b.height).toBeLessThanOrEqual(hud.y + 1);
});
