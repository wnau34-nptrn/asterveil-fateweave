import { expect, test, type Page } from '@playwright/test';
import { resolveCommand, currentHeroId, targetOptions } from '../../src/core/battle/engine';
import type { Command } from '../../src/core/battle/types';
import { encounterById as lookup } from '../../src/content/encounters/catalog';
import { MAPS } from '../../src/content/world/maps';
import { parseGame, type Game } from '../../src/core/save/expedition-save';
import { newProfile } from '../../src/core/world/profile';
import { towerBook, towerEncounter, towerStart, towerState } from '../../src/core/world/tower';
import { levelXp } from '../../src/core/world/world';
import type { Profile } from '../../src/core/world/types';
import { currentSave } from '../fixtures/current-save';

// TOWER-2 (OD-65, docs/design/TOWER_PLAN_TH.md): the tower's gate in the camp, the floor list, a floor fought in the normal
// battle view (no AUTO, a give-up button that counts as a loss), resuming a battle in progress and a floor won — at 390px.
const key = 'asterveil.fateweave.expedition.v1', lessonKey = 'asterveil.fateweave.lessons.v1';
const home = MAPS[0]!;
const TEAM = ['guardian', 'tracer', 'weaver', 'healer', 'metta'];
const camp = (): Profile => {
  const p = newProfile(home, 9, TEAM);
  return { ...p, tutorialDone: true, commander: { name: 'หอ', crest: 'star', color: 'gold', camp: 'ค่ายหอ' }, campXp: levelXp(home, 16),
    cleared: MAPS.filter(m => m.chapter <= 4).map(m => m.id) };
}
// Every turn of the current floor as plain attacks (the first legal target), so the last one can be tapped in the UI.
function plainTurns(profile: Profile): Command[] {
  const data = towerEncounter(profile, home, lookup, towerBook(profile).floor)!; let s = towerState(profile, home, lookup)!;
  for (let n = 0; s.outcome === 'active' && n < 400; n++) {
    const hero = currentHeroId(s, data)!; const t = targetOptions(s, data, hero, 'attack').find(o => o.valid)!;
    s = resolveCommand(s, data, { beat: s.beat, heroId: hero, action: 'attack', targetId: t.id }).state;
  }
  expect(s.outcome).toBe('victory');
  return s.commands;
}
function seed(mode: 'camp' | 'mid' | 'top'): string {
  let p = camp();
  if (mode === 'top') p = { ...p, tower: { best: 9, floor: 10 } };
  if (mode === 'mid') {
    const started = towerStart(p, MAPS, lookup, 1).profile; const turns = plainTurns(started);
    p = { ...started, tower: { ...started.tower!, battle: { ...started.tower!.battle!, commands: turns.slice(0, -1) } } };
    (globalThis as { lastTurn?: Command }).lastTurn = turns.at(-1);
  }
  const game: Game = { profile: p, run: null };
  return currentSave(game);
}
async function open(page: Page, raw: string): Promise<string[]> {
  await page.setViewportSize({ width: 390, height: 844 });
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.addInitScript(({ key, raw, lessonKey }) => {
    if (sessionStorage.getItem('tower-seed')) return;
    localStorage.setItem(lessonKey, JSON.stringify({ seen: [], off: true })); localStorage.setItem(key, raw); sessionStorage.setItem('tower-seed', '1');
  }, { key, raw, lessonKey });
  await page.goto('./?server=off'); await page.locator('#continue').click({ timeout: 15_000 });
  return errors;
}
const saved = async (page: Page) => parseGame(await page.evaluate(k => localStorage.getItem(k)!, key), home, lookup, MAPS);

test('the tower gate opens the floor list; a floor starts without AUTO and giving up counts as a loss', async ({ page }, info) => {
  const errors = await open(page, seed('camp'));
  const gate = page.locator('#tower-gate'); await expect(gate).toBeVisible({ timeout: 15_000 });
  // ART-WORLD-TOWER-001 R1: the landmark art is loaded and stands on the painting; its plank carries the DOM label.
  await gate.scrollIntoViewIfNeeded(); await expect(gate.locator('.tower-sign b')).toHaveText('หอคอยแห่งชะตา'); await expect(gate.locator('.tower-sign small')).toHaveText('ชั้น 1');
  expect(await gate.locator('img.tower-art').evaluate((i: HTMLImageElement) => i.decode().then(() => i.naturalWidth))).toBe(540);
  const box = (await gate.boundingBox())!; expect(box.width).toBeGreaterThanOrEqual(64); expect(box.height).toBeGreaterThanOrEqual(64);
  await page.waitForTimeout(400); await page.screenshot({ path: info.outputPath('tower-camp-390.png') });
  await gate.click();
  await expect(page.locator('#lobby-sheet-title')).toContainText('หอคอยแห่งชะตา');
  await expect(page.locator('.tower-floor')).toHaveCount(10);
  await expect(page.locator('#tower-floor-1')).toHaveAttribute('data-state', 'next'); await expect(page.locator('#tower-floor-2')).toHaveAttribute('data-state', 'locked');
  await expect(page.locator('#tower-floor-10')).toHaveAttribute('data-kind', 'boss'); await expect(page.locator('.tower-hero')).toHaveCount(5);
  await page.screenshot({ path: info.outputPath('tower-list-390.png') });
  const start = page.locator('#tower-start-1'); expect((await start.boundingBox())!.height).toBeGreaterThanOrEqual(44); await start.click();
  await page.locator('#battle-view').waitFor({ state: 'visible', timeout: 15_000 });
  expect((await saved(page)).profile.tower?.battle?.commands).toEqual([]);
  await expect(page.locator('#battle-view')).toHaveAttribute('data-scene', 'tower');
  await expect(page.locator('#battle-auto')).toBeHidden();
  await page.locator('#start').click(); const give = page.locator('#battle-giveup'); await expect(give).toBeVisible();
  expect((await give.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await page.screenshot({ path: info.outputPath('tower-battle-390.png') });
  await give.click(); await expect(give).toHaveAttribute('data-armed', 'true'); await give.click();
  await expect(page.locator('#lobby-view')).toBeVisible({ timeout: 15_000 }); await expect(page.locator('#tower-floor-1')).toHaveAttribute('data-state', 'next');
  const t = (await saved(page)).profile.tower; expect(t?.battle).toBeUndefined(); expect(t?.best ?? 0).toBe(0); expect(t?.floor ?? 1).toBe(1);
  expect(errors).toEqual([]);
});

test('a battle in progress resumes after a reload; the last turn wins floor 1 and the list shows it cleared', async ({ page }, info) => {
  const raw = seed('mid'); const last = (globalThis as { lastTurn?: Command }).lastTurn!;
  const errors = await open(page, raw);
  await page.locator('#battle-view').waitFor({ state: 'visible', timeout: 15_000 });
  await expect(page.locator('#battle-auto')).toBeHidden();
  if (await page.locator('#start').isVisible()) await page.locator('#start').click();
  await page.locator(`[data-ui=target][data-value="${last.targetId}"]`).first().click({ timeout: 15_000 });
  await expect(page.locator('#leave-battle')).toBeVisible({ timeout: 30_000 });
  await page.screenshot({ path: info.outputPath('tower-win-390.png') });
  await page.locator('#leave-battle').click();
  await expect(page.locator('#tower-floor-1')).toHaveAttribute('data-state', 'cleared', { timeout: 15_000 });
  await expect(page.locator('#tower-floor-2')).toHaveAttribute('data-state', 'next');
  const t = (await saved(page)).profile.tower; expect(t?.best).toBe(1); expect(t?.floor).toBe(2); expect(t?.battle).toBeUndefined();
  await page.screenshot({ path: info.outputPath('tower-after-win-390.png') });
  expect(errors).toEqual([]);
});

test('the boss floor fights on the tower crown backdrop; the floor list shows the floor icons', async ({ page }, info) => {
  const errors = await open(page, seed('top'));
  const gate = page.locator('#tower-gate'); await expect(gate).toBeVisible({ timeout: 15_000 }); await expect(gate.locator('.tower-sign small')).toHaveText('ชั้น 10');
  // The HUD shortcut (owner 2026-12-05) opens the same sheet without panning the camp.
  const hud = page.locator('#lobby-tower'); await expect(hud).toBeVisible(); await expect(hud.locator('small')).toHaveText('ชั้น 10');
  const hb = (await hud.boundingBox())!; expect(hb.width).toBeGreaterThanOrEqual(44); expect(hb.height).toBeGreaterThanOrEqual(44);
  await page.screenshot({ path: info.outputPath('tower-hud-390.png') });
  await hud.click();
  await expect(page.locator('#tower-floor-1 .tower-num img')).toHaveAttribute('src', /stamp_cleared\.webp/);
  await expect(page.locator('#tower-floor-10 .tower-num img')).toHaveAttribute('src', /floor_boss\.webp/);
  await expect(page.locator('.tower-rest img').first()).toHaveAttribute('src', /floor_rest\.webp/);
  await page.locator('#tower-floor-10').scrollIntoViewIfNeeded(); await page.screenshot({ path: info.outputPath('tower-list-top-390.png') });
  await page.locator('#tower-start-10').click();
  await page.locator('#battle-view').waitFor({ state: 'visible', timeout: 15_000 });
  await expect(page.locator('#battle-view')).toHaveAttribute('data-scene', 'tower_top');
  await page.waitForTimeout(800); await page.screenshot({ path: info.outputPath('tower-boss-390.png') });
  expect(errors).toEqual([]);
});
