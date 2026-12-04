import { test, expect, type Page } from '@playwright/test';
import { chapterOne } from '../../src/content/world/chapter1';
import { MAPS } from '../../src/content/world/maps';
import { encounterById } from '../../src/content/encounters/catalog';
import { newProfile } from '../../src/core/world/profile';
import { parseGame, SAVE_VERSION } from '../../src/core/save/expedition-save';
import { xpAt } from '../fixtures/camp-level';
import type { HomeState, PetBook } from '../../src/core/world/types';

// PET-HOME-1 at 390 × 844, offline: the den opens the pet home; walk, sit, cheer; several pets out with mood bubbles;
// hatch / feed / status / release panels run the existing pet commands; Escape and the back button return to the camp.
const key = 'asterveil.fateweave.expedition.v1';
const shots = 'docs/validation/pets/pet-home';

async function open(page: Page, pets: PetBook | undefined, gold = 100): Promise<void> {
  const p = newProfile(chapterOne, 17, ['guardian', 'tracer', 'weaver', 'healer']); p.tutorialDone = true;
  p.commander = { name: 'อารี', crest: 'star', color: 'gold', camp: 'ค่ายอารี' }; p.campXp = xpAt(12); p.cleared = MAPS.map(m => m.id);
  p.bank = { ore: 100, gold, shard: 0, dust: 20 }; if (pets) p.pets = pets; p.guides = Object.fromEntries(chapterOne.guides.map(g => [g.id, 'skipped' as const]));
  const raw = JSON.stringify({ version: SAVE_VERSION, profile: p, run: null }); parseGame(raw, chapterOne, encounterById, MAPS);
  await page.addInitScript(({ key, raw }) => { if (!sessionStorage.getItem('home')) { localStorage.setItem(key, raw); sessionStorage.setItem('home', '1'); } }, { key, raw });
  await page.setViewportSize({ width: 390, height: 844 }); await page.goto('./'); await page.locator('#continue').click();
}
const saved = (page: Page) => page.evaluate(k => JSON.parse(localStorage.getItem(k)!) as { version: number; profile: { pets?: PetBook; bank: { gold: number }; home?: HomeState } }, key);
// A floor tap straight on the room (a wandering pet may stand under the point).
const tap = (page: Page, x: number, y: number) => page.locator('#pet-home-room').dispatchEvent('click', { clientX: 390 * x, clientY: 844 * y, bubbles: true });
const leftPct = (page: Page, sel: string) => page.locator(sel).evaluate(el => parseFloat((el as HTMLElement).style.left));

test('pet home: empty room opens, panels explain, Escape closes panel then home', async ({ page }) => {
  test.setTimeout(120_000);
  await open(page, { eggs: 0, shards: 0, owned: [], from: [] });
  await page.locator('#pet-den').click();
  await expect(page.locator('#pet-home')).toBeVisible(); await expect(page.locator('#pet-home-back')).toBeFocused();
  await expect(page.locator('#pet-home-hint')).toContainText('ห้องยังว่าง'); await expect(page.locator('.home-pet')).toHaveCount(0);
  await expect(page.locator('#pet-home-count')).toHaveText('🐾 0/0 ตัว');
  await page.locator('#home-hatch').click(); await expect(page.locator('#home-hatch-none')).toBeVisible();
  await expect(page.locator('[data-lobby="pet-hatch"]').first()).toBeDisabled();
  await page.locator('#home-decor').click(); await expect(page.locator('#home-item-bench')).toBeVisible(); // the shop opens even with no pets
  await page.keyboard.press('Escape'); await expect(page.locator('#pet-home-panel')).toBeHidden(); await expect(page.locator('#home-decor')).toBeFocused();
  await page.keyboard.press('Escape'); await expect(page.locator('#pet-home')).toHaveCount(0); await expect(page.locator('#pet-den')).toBeFocused();
});

test('pet home: walk, sit, cheer, pets out with moods, hatch/feed/release through the real commands', async ({ page }) => {
  test.setTimeout(150_000); page.setDefaultTimeout(10_000);
  const owned = (['meadow_fox', 'thicket_piglet', 'rift_crystal_moth', 'gate_starveil_slime'] as const).map(kind => ({ kind, level: 1, exp: 0 }));
  await open(page, { eggs: 1, shards: 0, owned, chosen: 'meadow_fox', from: ['moon-lake', 'crystal-mine'] });
  await page.locator('#pet-den').click();
  await expect(page.locator('.home-pet')).toHaveCount(4); await expect(page.locator('#pet-home-count')).toHaveText('🐾 4/4 ตัว');
  await expect(page.locator('#home-hatch .home-badge')).toHaveText('1');
  // Touch targets and the HUD below the walkable floor (floor ends at 79 % of the frame).
  for (const b of await page.locator('.pet-home button:visible').all()) expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  const poses = (await page.locator('.home-poses').boundingBox())!; const hud = (await page.locator('.home-hud').boundingBox())!;
  expect(poses.y).toBeGreaterThan(844 * .79); expect(hud.y).toBeGreaterThan(poses.y + poses.height - 1);
  await page.screenshot({ path: `${shots}/home-pets-390.png` });
  // Tap the floor: the avatar walks there (reduced motion: at once), facing the way it went.
  await tap(page, .25, .7);
  await expect.poll(() => leftPct(page, '#home-avatar')).toBeCloseTo(25, 0);
  await expect(page.locator('#home-avatar')).toHaveClass(/face-left/);
  // A tap on furniture walks to its front, never inside it.
  await tap(page, .83, .55); await expect.poll(() => page.locator('#home-avatar').evaluate(el => parseFloat((el as HTMLElement).style.top))).toBeGreaterThanOrEqual(59);
  await page.locator('#home-sit').click(); await expect(page.locator('#home-sit')).toHaveAttribute('aria-pressed', 'true'); await expect(page.locator('#home-avatar')).toHaveAttribute('data-pose', 'sit');
  // ART-PET-HOME-002: Aegis has drawn walk/sit cels and a drawn cheer; the still body hides while they show.
  await expect(page.locator('#home-avatar')).toHaveClass(/drawn/); await expect(page.locator('#home-avatar .home-drawn')).toBeVisible(); await expect(page.locator('#home-avatar .home-body')).toBeHidden();
  await page.keyboard.press('ArrowLeft'); await expect(page.locator('#home-avatar')).not.toHaveAttribute('data-pose', 'sit'); await expect(page.locator('#home-sit')).toHaveAttribute('aria-pressed', 'false');
  await page.locator('#home-cheer').click(); await expect(page.locator('#home-avatar')).toHaveAttribute('data-pose', 'cheer'); await expect(page.locator('#home-avatar .home-cheer-art')).toBeVisible(); await expect(page.locator('#home-avatar .home-drawn')).toBeHidden();
  await page.locator('#home-pet-thicket_piglet').dispatchEvent('click'); // (its mood bubble widens the box past the body) await expect(page.locator('#home-pet-thicket_piglet .home-mood')).toBeVisible();
  await page.screenshot({ path: `${shots}/home-cheer-mood-390.png` });
  // Feed through the feed panel: the rules spend gold and the fox says 😋.
  await page.locator('#home-feed').click(); await expect(page.locator('#pet-home-panel-title')).toHaveText('ให้อาหาร');
  await page.locator('#pet-meadow_fox [data-lobby="pet-feed"][data-bags="1"][data-food="gold"]').click();
  await expect(page.locator('#pet-meadow_fox h3 small')).toHaveText('Lv2'); expect((await saved(page)).profile.bank.gold).toBe(85);
  await expect(page.locator('#home-pet-meadow_fox .home-mood')).toHaveText('😋');
  await page.screenshot({ path: `${shots}/home-feed-390.png` });
  // Release panel: call the piglet back to the nest (a device preference; the chosen pet does not change).
  await page.locator('#home-release').click(); await page.locator('#home-release-thicket_piglet').click();
  await expect(page.locator('#home-release-thicket_piglet')).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('.home-pet')).toHaveCount(3); await expect(page.locator('#pet-home-count')).toHaveText('🐾 3/4 ตัว');
  expect((await saved(page)).profile.pets!.chosen).toBe('meadow_fox'); expect((await saved(page)).profile.home!.recalled).toEqual(['thicket_piglet']); // saved (v75)
  // Hatch from the home: the overlay plays above the room, the new pet joins with 🎉.
  await page.locator('#home-hatch').click(); await page.locator('[data-lobby="pet-hatch"][data-pet="forest_lantern_owl"]').click();
  await expect(page.locator('.pet-hatch.done')).toBeVisible(); await expect(page.locator('#pet-hatch-ok')).toBeFocused();
  await page.locator('#pet-hatch-ok').click(); await expect(page.locator('.pet-hatch')).toHaveCount(0);
  await expect(page.locator('#home-pet-forest_lantern_owl .home-mood')).toHaveText('🎉'); await expect(page.locator('.home-pet')).toHaveCount(4);
  expect((await saved(page)).profile.pets!.owned.map(o => o.kind)).toContain('forest_lantern_owl');
  // OD-64: pick the hero who walks the home (a device preference until save v75).
  await expect(page.locator('#pet-home-hero')).toHaveAttribute('aria-label', /เอกิส|Aegis|ตอนนี้/);
  await page.locator('#pet-home-hero').click(); await expect(page.locator('.home-hero-row')).toHaveCount(4);
  await page.locator('#home-hero-weaver').click(); await expect(page.locator('#home-hero-weaver')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#home-avatar .hero-art')).toHaveAttribute('data-actor', 'weaver'); expect((await saved(page)).profile.home!.hero).toBe('weaver');
  await page.screenshot({ path: `${shots}/home-hero-pick-390.png` });
  await page.locator('#pet-home-back').click(); await expect(page.locator('#pet-home')).toHaveCount(0); await expect(page.locator('#pet-den')).toBeFocused();
  // The recalled pet stays in the nest next time.
  await page.locator('#pet-den').click(); await expect(page.locator('#home-pet-thicket_piglet')).toHaveCount(0);
  await expect(page.locator('#home-avatar .hero-art')).toHaveAttribute('data-actor', 'weaver');
});

test('pet home decorating (H3, save v75): buy with gold, place, refuse a bad spot, move, flip and store', async ({ page }) => {
  test.setTimeout(150_000); page.setDefaultTimeout(10_000);
  await open(page, { eggs: 0, shards: 0, owned: [{ kind: 'meadow_fox', level: 1, exp: 0 }], chosen: 'meadow_fox', from: [] }, 200);
  await page.locator('#pet-den').click(); await page.locator('#home-decor').click();
  await expect(page.locator('#pet-home-panel-title')).toHaveText('แต่งห้อง'); await expect(page.locator('.home-piece')).toHaveCount(4);
  await page.screenshot({ path: `${shots}/home-decor-shop-390.png` });
  await expect(page.locator('#home-buy-bench')).toBeEnabled(); await page.locator('#home-buy-rug_b').click();
  await expect(page.locator('#home-place-rug_b')).toBeVisible();
  let s = await saved(page); expect(s.version).toBe(76); expect(s.profile.bank.gold).toBe(140); expect(s.profile.home!.owned.rug_b).toBe(2);
  await expect(page.locator('#home-buy-bench')).toBeEnabled(); await page.locator('#home-buy-bench').click(); await expect(page.locator('#home-buy-bench')).toBeDisabled(); // 0 gold left
  expect((await saved(page)).profile.bank.gold).toBe(0);
  // Place the small rug: a tap on the nest is refused with the reason, a tap on open floor places it.
  await page.locator('#home-place-rug_b').click(); await expect(page.locator('.home-grid')).toBeVisible();
  await tap(page, .2, .52); await expect(page.locator('#home-place-why')).toContainText('ทับรังสัตว์');
  // The bar docks below the floor (which ends at 79 % of the frame) so every cell can be tapped.
  expect((await page.locator('#pet-home-panel').boundingBox())!.y).toBeGreaterThanOrEqual(844 * .79 - 1);
  await page.screenshot({ path: `${shots}/home-decor-place-390.png` });
  await tap(page, .82, .66); await expect(page.locator('.home-grid')).toBeHidden(); await expect(page.locator('.home-piece')).toHaveCount(5);
  s = await saved(page); expect(s.profile.home!.placed.at(-1)).toMatchObject({ id: 'rug_b', col: 9, row: 3, flip: false });
  // Move the table (uid 1) to the front left, flip it, then store the starter bench (uid 2).
  await page.locator('#home-move-1').click(); await tap(page, .2, .66);
  s = await saved(page); expect(s.profile.home!.placed.find(p => p.uid === 1)).toMatchObject({ col: 0, row: 3, flip: false });
  await page.locator('#home-flip-1').click(); await expect(page.locator('.home-piece[data-uid="1"]')).toHaveClass(/flip/);
  await page.locator('#home-store-2').click(); await expect(page.locator('.home-piece[data-uid="2"]')).toHaveCount(0);
  await expect(page.locator('#home-place-bench')).toBeVisible();
  // The walker cannot stand inside the moved table: a tap on it walks to its edge.
  await page.locator('[data-home="panel-close"]').click(); await tap(page, .2, .67);
  const top = await page.locator('#home-avatar').evaluate(el => parseFloat((el as HTMLElement).style.top)); expect(top <= 64.5 || top >= 69.33).toBe(true);
  await page.screenshot({ path: `${shots}/home-decor-moved-390.png` });
  // Reload: the layout comes back from the save.
  await page.reload(); await page.locator('#continue').click(); await page.locator('#pet-den').click();
  await expect(page.locator('.home-piece')).toHaveCount(4); await expect(page.locator('.home-piece[data-uid="1"]')).toHaveClass(/flip/);
});

test('pet home backdrop (save v76): buy a backdrop with gold, switch to it, it survives a reload', async ({ page }) => {
  test.setTimeout(90_000); page.setDefaultTimeout(10_000);
  await open(page, { eggs: 0, shards: 0, owned: [{ kind: 'meadow_fox', level: 1, exp: 0 }], chosen: 'meadow_fox', from: [] }, 300);
  await page.locator('#pet-den').click(); await page.locator('#home-decor').click();
  await expect(page.locator('#home-backdrop-warm')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#home-backdrop-dusk')).toContainText('200 ทอง');
  await page.locator('#home-backdrop-dusk').click(); // buys it (no change of room yet)
  await expect(page.locator('#home-backdrop-dusk')).toContainText('เลือก'); await expect(page.locator('.home-backdrop')).toHaveCSS('background-image', /room_bg\.webp/);
  expect((await saved(page)).profile.bank.gold).toBe(100);
  await expect(page.locator('#home-backdrop-mint')).toBeDisabled(); // 100 gold is not enough
  await page.locator('#home-backdrop-dusk').click();
  await expect(page.locator('#home-backdrop-dusk')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.home-backdrop')).toHaveCSS('background-image', /room_dusk\.webp/);
  await page.waitForTimeout(400); await page.screenshot({ path: `${shots}/home-backdrop-dusk-390.png` });
  await page.reload(); await page.locator('#continue').click(); await page.locator('#pet-den').click();
  await expect(page.locator('.home-backdrop')).toHaveCSS('background-image', /room_dusk\.webp/);
});

test.describe('with motion', () => {
  test.use({ reducedMotion: 'no-preference' });
  test('pet home: pets wander and the avatar walks over time', async ({ page }) => {
    test.setTimeout(120_000);
    const owned = (['meadow_fox', 'thicket_piglet', 'rift_crystal_moth', 'gate_starveil_slime', 'fort_gargoyle_pup'] as const).map(kind => ({ kind, level: 1, exp: 0 }));
    await open(page, { eggs: 0, shards: 0, owned, chosen: 'meadow_fox', from: ['moon-lake', 'crystal-mine'] });
    await page.locator('#pet-den').click(); await expect(page.locator('.home-pet')).toHaveCount(5);
    const where = () => page.locator('.home-pet').evaluateAll(els => els.map(e => `${(e as HTMLElement).style.left},${(e as HTMLElement).style.top}`).join(';'));
    const first = await where();
    await tap(page, .8, .72);
    await page.waitForTimeout(600);
    const mid = await leftPct(page, '#home-avatar'); expect(mid).toBeGreaterThan(50); expect(mid).toBeLessThan(80);
    await expect(page.locator('#home-avatar')).toHaveAttribute('data-pose', 'walk');
    await expect.poll(where, { timeout: 15_000 }).not.toBe(first);
    await page.locator('#home-cheer').click(); await page.waitForTimeout(250);
    await page.screenshot({ path: `${shots}/home-motion-390.png` });
  });
});
