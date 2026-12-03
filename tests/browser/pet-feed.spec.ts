import { test, expect, type Page } from '@playwright/test';
import { chapterOne } from '../../src/content/world/chapter1';
import { MAPS } from '../../src/content/world/maps';
import { encounterById } from '../../src/content/encounters/catalog';
import { newProfile } from '../../src/core/world/profile';
import { parseGame, SAVE_VERSION } from '../../src/core/save/expedition-save';
import { xpAt } from '../fixtures/camp-level';
import type { PetBook } from '../../src/core/world/types';

// PET-6 at 390px, offline: feeding a pet in the camp den with gold (one bag, or enough for the next level) and with a
// spare egg shard, the camp-level cap (camp Lv9 → pet Lv3) disabling the buttons. Screens go to the validation folder.
const key = 'asterveil.fateweave.expedition.v1';
const shots = 'docs/validation/pets/pet6';

async function open(page: Page, pets: PetBook, gold: number): Promise<void> {
  const p = newProfile(chapterOne, 17, ['guardian', 'tracer', 'weaver', 'healer']); p.tutorialDone = true;
  p.commander = { name: 'อารี', crest: 'star', color: 'gold', camp: 'ค่ายอารี' }; p.campXp = xpAt(9); p.cleared = MAPS.map(m => m.id);
  p.bank = { ore: 100, gold, shard: 0, dust: 20 }; p.pets = pets; p.guides = Object.fromEntries(chapterOne.guides.map(g => [g.id, 'skipped' as const]));
  const raw = JSON.stringify({ version: SAVE_VERSION, profile: p, run: null }); parseGame(raw, chapterOne, encounterById, MAPS);
  await page.addInitScript(({ key, raw }) => { if (!sessionStorage.getItem('pet6')) { localStorage.setItem(key, raw); sessionStorage.setItem('pet6', '1'); } }, { key, raw });
  await page.setViewportSize({ width: 390, height: 844 }); await page.goto('./'); await page.locator('#continue').click();
}
const saved = (page: Page) => page.evaluate(k => JSON.parse(localStorage.getItem(k)!) as { profile: { pets?: PetBook; bank: { gold: number } } }, key);
const feed = (page: Page, bags: number, food = 'gold') => page.locator(`#pet-meadow_fox [data-lobby="pet-feed"][data-bags="${bags}"][data-food="${food}"]`);

test('camp den: feed with gold and a spare shard up to the camp-level cap', async ({ page }) => {
  test.setTimeout(120_000);
  // Every other kind hatched: the 2 shards are spare (no egg still needs them).
  const others = (['thicket_piglet', 'rift_crystal_moth', 'fort_gargoyle_pup', 'forest_lantern_owl', 'gate_starveil_slime'] as const).map(kind => ({ kind, level: 1, exp: 0 }));
  await open(page, { eggs: 0, shards: 2, owned: [{ kind: 'meadow_fox', level: 1, exp: 0 }, ...others], chosen: 'meadow_fox', from: ['moon-lake', 'crystal-mine'] }, 100);
  await page.locator('#pet-den').click(); await page.locator('#home-status').click(); await expect(page.locator('.pet-card')).toHaveCount(6);
  await expect(page.locator('#pet-food-meadow_fox')).toHaveText('อาหาร 0/1 ถุงถึง Lv2');
  await feed(page, 1).click();
  await expect(page.locator('#pet-meadow_fox h3 small')).toHaveText('Lv2');
  let s = await saved(page); expect(s.profile.pets!.owned[0]).toEqual({ kind: 'meadow_fox', level: 2, exp: 0 }); expect(s.profile.bank.gold).toBe(85);
  await page.locator('#pet-meadow_fox').scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${shots}/pet-feed-390.png` });
  await feed(page, 1, 'shards').click();
  await expect(page.locator('#pet-food-meadow_fox')).toHaveText('อาหาร 1/2 ถุงถึง Lv3');
  s = await saved(page); expect(s.profile.pets!.shards).toBe(1); expect(s.profile.bank.gold).toBe(85);
  await feed(page, 1).click(); // Lv3 = the cap at camp Lv9
  await expect(page.locator('#pet-meadow_fox h3 small')).toHaveText('Lv3');
  for (const b of await page.locator('#pet-meadow_fox [data-lobby="pet-feed"]').all()) await expect(b).toBeDisabled();
  await expect(page.locator('#pet-meadow_fox span.pet-why')).toContainText('ถึงเพดานแล้ว');
  for (const b of await page.locator('.pet-card button').all()) expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await page.locator('#pet-meadow_fox').scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${shots}/pet-feed-cap-390.png` });
  expect((await saved(page)).profile.bank.gold).toBe(70);
});
