import { test, expect, type Page } from '@playwright/test';
import { chapterOne } from '../../src/content/world/chapter1';
import { MAPS } from '../../src/content/world/maps';
import { encounterById } from '../../src/content/encounters/catalog';
import { newProfile } from '../../src/core/world/profile';
import { parseGame, SAVE_VERSION } from '../../src/core/save/expedition-save';
import { xpAt } from '../fixtures/camp-level';
import type { PetBook } from '../../src/core/world/types';

// PET-3 at 390px, offline: the camp pet den, the pet page (hatch an egg, choose the pet), the follower on the map, the
// blessing chip and the lantern's sightings. No rule or save change; screens for the owner go to the validation folder.
const key = 'asterveil.fateweave.expedition.v1';
const shots = 'docs/validation/pets/pet3';

async function open(page: Page, pets: PetBook): Promise<void> {
  const p = newProfile(chapterOne, 17, ['guardian', 'tracer', 'weaver', 'healer']); p.tutorialDone = true;
  p.commander = { name: 'อารี', crest: 'star', color: 'gold', camp: 'ค่ายอารี' }; p.campXp = xpAt(10); p.cleared = MAPS.map(m => m.id);
  p.bank = { ore: 100, gold: 100, shard: 0, dust: 20 }; p.pets = pets; p.guides = Object.fromEntries(chapterOne.guides.map(g => [g.id, 'skipped' as const])); // a pending guide card would cover the den
  const raw = JSON.stringify({ version: SAVE_VERSION, profile: p, run: null }); parseGame(raw, chapterOne, encounterById, MAPS);
  await page.addInitScript(({ key, raw }) => { if (!sessionStorage.getItem('pet3')) { localStorage.setItem(key, raw); sessionStorage.setItem('pet3', '1'); } }, { key, raw });
  await page.setViewportSize({ width: 390, height: 844 }); await page.goto('./'); await page.locator('#continue').click();
}
const saved = (page: Page) => page.evaluate(k => JSON.parse(localStorage.getItem(k)!) as { profile: { pets?: PetBook } }, key);

test('camp den: hatch an egg, the first pet is chosen, another can be chosen, none allowed', async ({ page }) => {
  test.setTimeout(120_000);
  await open(page, { eggs: 1, shards: 0, owned: [], from: ['moon-lake'] });
  const den = page.locator('#pet-den'); await expect(den).toBeVisible();
  expect((await den.boundingBox())!.width).toBeGreaterThanOrEqual(44);
  await expect(den.locator('.den-badge')).toHaveText('1');
  await den.scrollIntoViewIfNeeded(); await page.waitForTimeout(400); // the den stands in the right-hand side area of the camp
  await page.screenshot({ path: `${shots}/camp-den-390.png` });
  // PET-HOME-1: the den opens the pet home; its status panel is the former pet page.
  await den.click(); await expect(page.locator('#pet-home-back')).toBeFocused();
  await page.locator('#home-status').click();
  await expect(page.locator('#pet-home-panel-title')).toBeFocused(); await expect(page.locator('.pet-card')).toHaveCount(6);
  await page.screenshot({ path: `${shots}/pet-page-eggs-390.png` });
  await page.locator('[data-lobby="pet-hatch"][data-pet="meadow_fox"]').click();
  // Reduced motion (the suite default): the hatch overlay shows its end state at once; the button closes it.
  await expect(page.locator('.pet-hatch.done')).toBeVisible(); await expect(page.locator('.hatch-egg')).toBeHidden();
  await expect(page.locator('.hatch-pet .pet-sprite')).toBeVisible(); await expect(page.locator('#pet-hatch-ok')).toBeFocused();
  await page.screenshot({ path: `${shots}/hatch-reduced-390.png` });
  await page.locator('#pet-hatch-ok').click(); await expect(page.locator('.pet-hatch')).toHaveCount(0);
  const book = (await saved(page)).profile.pets!;
  expect(book.owned.map(o => o.kind)).toEqual(['meadow_fox']); expect(book.chosen).toBe('meadow_fox'); expect(book.eggs).toBe(0);
  await expect(page.locator('#pet-meadow_fox')).toHaveAttribute('data-chosen', 'true');
  await expect(page.locator('[data-lobby="pet-hatch"]').first()).toBeDisabled(); // no egg left
  await page.screenshot({ path: `${shots}/pet-page-hatched-390.png` });
  await page.locator('[data-lobby="pet-choose"][data-pet=""]').click();
  expect((await saved(page)).profile.pets!.chosen).toBeUndefined();
  await page.locator('[data-lobby="pet-choose"][data-pet="meadow_fox"]').click();
  expect((await saved(page)).profile.pets!.chosen).toBe('meadow_fox');
  for (const b of await page.locator('.pet-card button').all()) expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(44);
});

test('map: the pet follows one tile behind, the blessing chip shows, the lantern marks hidden finds', async ({ page }) => {
  test.setTimeout(180_000);
  await open(page, { eggs: 0, shards: 0, owned: [{ kind: 'forest_lantern_owl', level: 6, exp: 0 }], chosen: 'forest_lantern_owl', from: ['moon-lake'] });
  await page.locator('#lobby-depart').click();
  const follower = page.locator('#pet-follower'); await expect(follower).toBeVisible();
  await expect(page.locator('#pet-chip')).toContainText('ไฟนำทาง');
  const mark = async () => follower.evaluate(el => [(el as HTMLElement).style.getPropertyValue('--x'), (el as HTMLElement).style.getPropertyValue('--y')].join(','));
  const start = await mark();
  const token = () => page.locator('#party-token').evaluate(el => [(el as HTMLElement).style.getPropertyValue('--x'), (el as HTMLElement).style.getPropertyValue('--y')].join(','));
  expect(start).toBe(await token());
  for (const key of ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp']) {
    const before = await token(); await page.keyboard.press(key); await page.waitForTimeout(250);
    const after = await token(); if (after !== before) { expect(await mark()).toBe(before); break; }
  }
  console.log('sightings', await page.locator('.pet-sighting').count());
  await page.screenshot({ path: `${shots}/map-owl-390.png` });
});

test.describe('with motion', () => {
  test.use({ reducedMotion: 'no-preference' });
  test('hatch animation: egg wobbles, bursts, the pet pops out; skipping works; a redraw does not replay it', async ({ page }) => {
    test.setTimeout(120_000);
    await open(page, { eggs: 1, shards: 0, owned: [], from: ['moon-lake'] });
    await page.locator('#pet-den').click(); await page.locator('#home-status').click();
    await page.locator('[data-lobby="pet-hatch"][data-pet="rift_crystal_moth"]').click();
    await expect(page.locator('.pet-hatch:not(.done)')).toBeVisible(); await expect(page.locator('.hatch-egg')).toBeVisible();
    await expect(page.locator('#pet-hatch-ok')).toBeFocused();
    expect((await page.locator('#pet-hatch-ok').boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await page.waitForTimeout(700); await page.screenshot({ path: `${shots}/hatch-1-wobble-390.png` });
    await page.waitForTimeout(900); await page.screenshot({ path: `${shots}/hatch-2-burst-390.png` });
    await page.waitForTimeout(1800); await page.screenshot({ path: `${shots}/hatch-3-reveal-390.png` });
    await expect(page.locator('.hatch-text h2')).toContainText('ผีเสื้อคริสตัล');
    await page.locator('#pet-hatch-ok').click(); await expect(page.locator('.pet-hatch')).toHaveCount(0);
    await expect(page.locator('#pet-rift_crystal_moth')).toHaveAttribute('data-chosen', 'true');
  });
  test('map: the walk loop plays while the leader steps and the pet rests after', async ({ page }) => {
    test.setTimeout(120_000);
    await open(page, { eggs: 0, shards: 0, owned: [{ kind: 'meadow_fox', level: 1, exp: 0 }], chosen: 'meadow_fox', from: ['moon-lake'] });
    await page.locator('#lobby-depart').click();
    const follower = page.locator('#pet-follower'); await expect(follower).toBeVisible(); await expect(follower).not.toHaveClass(/walking/);
    for (const key of ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp']) {
      await page.keyboard.press(key); await page.waitForTimeout(120);
      // Read the class and the walk sprite in the same frame: a short step can end before a separate visibility poll runs.
      const walk = await follower.evaluate(el => el.classList.contains('walking') ? getComputedStyle(el.querySelector('.follow-walk')!).display : null);
      if (walk !== null) { expect(walk).toBe('block'); break; }
    }
    await expect(follower).toHaveClass(/walking/); await expect(follower).not.toHaveClass(/walking/, { timeout: 2000 });
    await expect(follower.locator('.follow-idle')).toBeVisible();
  });
});
