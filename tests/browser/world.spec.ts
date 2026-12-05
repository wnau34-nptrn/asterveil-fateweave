import { openTitleSetup } from './fixtures/title-setup';
import {closeTalentDetails} from './talent-navigation';
import { openForgeTools, chooseForgeTask } from './forge-navigation';
import { expect, test, type Page } from '@playwright/test';
import { encounterById } from '../../src/content/encounters/catalog';
import { chapterOne as map } from '../../src/content/world/chapter1';
import { createBattle, currentHeroId, resolveCommand, targetOptions } from '../../src/core/battle/engine';
import type { ExpeditionState, Item } from '../../src/core/world/types';
import { battleData, battleState, heroCatalog, draftPick, finishBattle, findTiles, move, newExpedition, recordBattle, reveal, startOf, startPrologue, tileAt } from '../../src/core/world/world';
import { affixPool } from '../../src/core/world/equipment';
import { boardOffers, depart, newProfile } from '../../src/core/world/profile';
import { ruinsMap } from '../../src/content/world/chapter-ruins';
import type { Commander, Profile } from '../../src/core/world/types';
const commander: Commander = { name: 'อารี', crest: 'star', color: 'gold', camp: 'ค่ายอารี' };
// seed() writes a historical v21 envelope; its hiring board keeps the old catalog until refresh.
const legacyOffers = (profile: Profile) => boardOffers({ ...profile, boardPool: heroCatalog(encounterById, map).filter(h => !['metta', 'thiran', 'lalin', 'wila', 'kael', 'wynne', 'astrid'].includes(h.id)).map(h => h.id) }, map, encounterById);
import { battleLesson } from '../../src/ui/tutorial';
import { watchPage } from './diagnostics';
import { expectStarted, installSampleProbe, startedTotal, waitForSamples } from './fixtures/sample-probe';
import { xpAt } from '../fixtures/camp-level';
import { legacyEnvelope } from '../fixtures/legacy-save';
test.beforeEach(({ page }) => watchPage(page));

const key = 'asterveil.fateweave.expedition.v1';
const full = { guardian: 76, tracer: 56, weaver: 48, healer: 46 };
function base(patch: Partial<ExpeditionState> = {}): ExpeditionState {
  const state = { ...newExpedition(map, encounterById, 77), tutorialDone: true, ...patch }; reveal(state, map); return state;
}
async function seed(page: Page, state: ExpeditionState | null, profile: Profile = { ...newProfile(map, 5), tutorialDone: true, commander }) {
  await page.addInitScript(({ raw, key }) => { if (sessionStorage.getItem('playtest-seeded')) return; localStorage.setItem(key, raw); sessionStorage.setItem('playtest-seeded', 'yes'); }, { raw: JSON.stringify(legacyEnvelope({ version: 21, profile, run: state })), key });
}
async function open(page: Page, state?: ExpeditionState) {
  const issues: string[] = []; page.on('pageerror', e => issues.push(e.message)); page.on('console', m => { if (m.type() === 'error') issues.push(m.text()); });
  if (state) await seed(page, state);
  await page.goto('./');
  await page.locator(state ? '#continue' : '#new-game').click();
  // Image-blank fix B1: a screen may wait (capped) for its images before it switches.
  await page.locator(state ? (state.battle ? '#battle-view:not(.view-off)' : '#world-view') : '#commander-view').waitFor();
  return issues;
}
const saved = (page: Page): Promise<ExpeditionState> => page.evaluate(k => JSON.parse(localStorage.getItem(k)!).run, key);
const savedProfile = (page: Page): Promise<Profile> => page.evaluate(k => JSON.parse(localStorage.getItem(k)!).profile, key);
async function reachable(page: Page, selector: string) {
  await expect.poll(() => page.locator(selector).evaluate(el => { const r = el.getBoundingClientRect(); return r.width >= 44 && r.height >= 44 && r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); })).toBe(true);
}
async function finishPlayback(page: Page) {
  // A short click timeout: when playback ends between the count and the click, the hidden skip button would
  // otherwise hold the click until the whole test timed out (the intermittent empty #beat-status failures).
  const skip = page.locator('#skip-turn'); if (await skip.count()) await skip.click({ timeout: 2500 }).catch(() => {});
  await expect(page.locator('#beat-status')).not.toContainText('กำลังแสดงผล');
}

test('a new expedition walks tile by tile with buttons, keys and adjacent taps; walls block; reload resumes', async ({ page }, info) => {
  // Pick a seed whose first three steps stay quiet so the walk is deterministic.
  let seedValue = 1; const quiet = (seed: number) => { let t = newExpedition(map, encounterById, seed); for (const d of ['left', 'right', 'right'] as const) { t = move(t, map, d).state; if (t.battle) return false; } return true; };
  while (!quiet(seedValue)) seedValue++;
  const issues = await open(page, newExpedition(map, encounterById, seedValue));
  await expect(page.locator('#world-view')).toBeVisible();
  const start = (await saved(page)).position;
  await page.locator('#move-up').click();
  await expect(page.locator('#world-message')).toContainText('ไปต่อไม่ได้'); expect((await saved(page)).position).toEqual(start);
  await page.locator('#move-left').click(); expect((await saved(page)).position).toEqual({ x: start.x - 1, y: start.y });
  await page.keyboard.press('ArrowRight'); await expect.poll(async () => (await saved(page)).position).toEqual(start);
  await page.locator('.step-hint[data-dir=right]').click();
  await expect.poll(async () => (await saved(page)).position).toEqual({ x: start.x + 1, y: start.y });
  expect((await saved(page)).steps).toBe(3);
  await page.screenshot({ path: info.outputPath('world-start.png') });
  await page.reload(); await openTitleSetup(page);
  await expect(page.locator('.title-save')).toContainText('เดินแล้ว 3 ก้าว');
  await page.locator('#continue').click();
  await expect(page.locator('#party-token')).toHaveCSS('--x', String(start.x + 1));
  expect(issues).toEqual([]);
});

test('prologue: a new commander wakes in the ruins, Vargoth speaks, and his vanguard attacks before the first step; the heroes voice the advice', async ({ page }, info) => {
  const issues: string[] = []; page.on('pageerror', e => issues.push(e.message));
  await page.goto('./'); await page.locator('#new-game').click(); await page.locator('#commander-name').fill('อารี'); await page.locator('#commander-create').click();
  const story = page.locator('#story-view');
  await expect(story).toBeVisible(); await expect(story).toHaveAttribute('data-speaker', 'narrator'); await expect(page.locator('.story-text')).toContainText('อารี');
  await expect(page.locator('#story-next')).toBeFocused(); await reachable(page, '#story-next'); await reachable(page, '[data-story=skip]');
  await page.locator('#story-next').click(); await expect(story).toHaveAttribute('data-speaker', 'guardian'); await expect(page.locator('.story-who')).toContainText('เอกิส');
  await page.locator('#story-next').click(); await expect(story).toHaveAttribute('data-speaker', 'vargoth'); await expect(page.locator('.story-who')).toContainText('วาร์กอธ');
  await page.screenshot({ path: info.outputPath('prologue-vargoth.png') });
  // The painted rift scene and Vargoth's full figure (ART-STORY-PROLOGUE-001), also on a portrait phone.
  await expect(story).toHaveAttribute('data-scene', 'rift'); await expect(page.locator('.story-vargoth')).toBeVisible(); await expect(page.locator('.story-bust')).toHaveCount(1);
  expect(await page.locator('.story-vargoth').evaluate(el => (el as HTMLImageElement).naturalWidth)).toBe(1024);
  const size = page.viewportSize()!; await page.setViewportSize({ width: 390, height: 844 });
  await reachable(page, '#story-next'); await page.screenshot({ path: info.outputPath('prologue-vargoth-phone.png') }); await page.setViewportSize(size);
  await page.locator('#story-next').click(); await expect(page.locator('#story-next')).toHaveText('เข้าสู่การต่อสู้');
  expect(await page.evaluate(() => document.scrollingElement!.scrollHeight <= innerHeight)).toBe(true);
  await page.locator('#story-next').click(); await expect(story).toBeHidden();
  await expect(page.locator('#battle-view')).not.toHaveClass(/view-off/); await expect(page.locator('#encounter-title')).toContainText('กองหน้าของวาร์กอธ');
  const run = await saved(page); expect(run.steps).toBe(0); expect(run.battle).toMatchObject({ kind: 'tutorial' });
  await page.locator('#start').click();
  await expect(page.locator('#coach-title')).toContainText('ไลรา'); await expect(page.locator('#coach-copy')).toContainText('ข้าจะติดตรา');
  await expect(page.locator('#coach-face .portrait')).toHaveCount(1);
  await page.screenshot({ path: info.outputPath('prologue-coach.png') });
  expect(issues).toEqual([]);
});
test('winning the first battle plays Vargoth\'s retreat, then the map', async ({ page }, info) => {
  const data = encounterById(map.tutorialEncounterId)!;
  let b = createBattle(data); const moves: [string, string, string][] = [];
  while (b.outcome === 'active') { const l = battleLesson(b, data)!; moves.push([l.heroId, l.action, l.targetId]); b = resolveCommand(b, data, { beat: b.beat, heroId: l.heroId, action: l.action, targetId: l.targetId }).state; }
  // Replay all but the winning move into the save; the last one is played through the UI.
  let pre = createBattle(data); const commands = [];
  for (const [heroId, action, targetId] of moves.slice(0, -1)) { const c = { beat: pre.beat, heroId, action: action as never, targetId }; commands.push(c); pre = resolveCommand(pre, data, c).state; }
  const s = newExpedition(map, encounterById, 77); reveal(s, map);
  s.battle = { kind: 'tutorial', encounterId: data.id, entry: { ...s.hp }, commands };
  await installSampleProbe(page);
  const issues = await open(page, s); await waitForSamples(page, ['victory']);
  const [hero, action, target] = moves.at(-1)!;
  await expect(page.locator(`#hero-${hero}`)).toHaveAttribute('aria-pressed', 'true');
  await page.locator(`#action-${action}`).click();await page.locator('#skill-details').click(); await page.locator('[data-ui=skill-close]').click();
  await page.locator(`#target-${action === 'prayer' ? 'party' : target}`).click(); await finishPlayback(page);
  await expect(page.locator('.result-card')).toContainText('ชนะแล้ว'); await expectStarted(page, 'victory'); await page.locator('#leave-battle').click(); if (await page.locator('.battle-rewards').isVisible()) await page.locator('.battle-rewards > button').click();
  await expect(page.locator('#story-view')).toBeVisible(); await expect(page.locator('#story-view')).toHaveAttribute('data-speaker', 'vargoth');
  await expect(page.locator('.story-text')).toContainText('ประตูรอยแยก');
  await page.screenshot({ path: info.outputPath('prologue-end.png') });
  await page.locator('#story-next').click(); await expect(page.locator('#story-next')).toHaveText('ออกเดินทาง'); await page.locator('#story-next').click();
  await expect(page.locator('#story-view')).toBeHidden(); await expect(page.locator('#world-view')).toBeVisible();
  expect((await saved(page)).tutorialDone).toBe(true);
  expect(issues).toEqual([]);
});
test('a new ค่ายทหารรับจ้าง: the Knight fights the prologue with three guests; they part ways, the Duelist joins and two mercenaries are recruited (owner 2026-10-23)', async ({ page }) => {
  const data = encounterById(ruinsMap.tutorialEncounterId)!; const profile = { ...newProfile(ruinsMap, 5, ruinsMap.firstCompany), commander };
  const s = depart(profile, ruinsMap, encounterById, 77).run; reveal(s, ruinsMap); expect(s.guests).toEqual(['tracer', 'weaver', 'healer']);
  const withParty = { ...data };
  let b = createBattle(withParty); const moves: [string, string, string][] = [];
  while (b.outcome === 'active') { const l = battleLesson(b, withParty)!; moves.push([l.heroId, l.action, l.targetId]); b = resolveCommand(b, withParty, { beat: b.beat, heroId: l.heroId, action: l.action, targetId: l.targetId }).state; }
  let pre = createBattle(withParty); const commands = [];
  for (const [heroId, action, targetId] of moves.slice(0, -1)) { const c = { beat: pre.beat, heroId, action: action as never, targetId }; commands.push(c); pre = resolveCommand(pre, withParty, c).state; }
  s.battle = { kind: 'tutorial', encounterId: data.id, entry: { ...s.hp }, commands };
  await seed(page, s, profile); const issues: string[] = []; page.on('pageerror', e => issues.push(e.message));
  await page.goto('./'); await page.locator('#continue').click();
  const [hero, action, target] = moves.at(-1)!;
  await expect(page.locator(`#hero-${hero}`)).toHaveAttribute('aria-pressed', 'true');
  await page.locator(`#action-${action}`).click(); await page.locator(`#target-${action === 'prayer' ? 'party' : target}`).click(); await finishPlayback(page);
  await page.locator('#leave-battle').click(); if (await page.locator('.battle-rewards').isVisible()) await page.locator('.battle-rewards > button').click();
  await expect(page.locator('#story-view')).toHaveAttribute('data-speaker', 'vargoth'); await page.locator('#story-next').click();
  // Aira and Seren part ways (owner 2026-10-23); Lyra's own scene follows.
  await expect(page.locator('#story-view')).toHaveAttribute('data-speaker', 'weaver'); await page.locator('#story-next').click();
  await expect(page.locator('#story-view')).toHaveAttribute('data-speaker', 'healer'); await page.locator('#story-next').click();
  await expect(page.locator('#story-view')).toHaveAttribute('data-speaker', 'narrator'); await expect(page.locator('.story-text')).toContainText('แยกย้าย'); await page.locator('#story-next').click();
  await expect(page.locator('#story-view')).toHaveAttribute('data-speaker', 'tracer'); await expect(page.locator('.story-text')).toContainText('ไลรา');
  await page.locator('#story-next').click(); await expect(page.locator('.story-text')).toContainText('เข้าร่วมทีมของผู้บัญชาการ อารี แล้ว');
  await page.locator('#story-next').click();
  // The starter recruitment is the first fate weave (OD-59): one guaranteed support, then one attacker; Escape cannot
  // skip it, each pick has its scene.
  const draft = page.locator('#draft-dialog'); await expect(draft).toBeVisible(); await expect(draft.locator('.gacha-fate')).toHaveCount(1);
  await expect(page.locator('#draft-title')).toContainText('ทอชะตาครั้งแรก 1/2'); await expect(draft).toContainText('สายสนับสนุน');
  let run = await saved(page); expect(run.recruited).toEqual(['tracer']); expect(run.guests).toBeUndefined();
  expect(run.arrivals).toEqual(['weaver']); expect(run.roster.deployed).toEqual(['guardian', 'tracer']); expect(run.draft!.left).toBe(2);
  await page.keyboard.press('Escape'); await expect(draft).toBeVisible();
  // The player presses to weave; the card shows only then (the offer was fixed already).
  await expect(draft.locator('.gacha-fate-card')).toHaveCount(0); await page.locator('#draft-pull').click(); await expect(draft.locator('.gacha-fate-card')).toHaveCount(1);
  const first = run.draft!.offers[0]!; expect(ruinsMap.draft!.support).toContain(first);
  await page.locator('#draft-0').click(); await expect(draft).toBeHidden();
  await expect(page.locator('#story-view')).toHaveAttribute('data-speaker', first); await page.locator('#story-next').click(); await page.locator('#story-next').click();
  await expect(draft).toBeVisible(); run = await saved(page); const second = run.draft!.offers[0]!; expect(ruinsMap.draft!.support).not.toContain(second);
  await page.locator('#draft-pull').click();
  await expect(page.locator('#draft-title')).toContainText('ทอชะตาครั้งแรก 2/2');
  await page.locator('#draft-0').click(); await expect(page.locator('#story-view')).toHaveAttribute('data-speaker', second);
  await page.locator('#story-next').click(); await page.locator('#story-next').click(); await expect(page.locator('#world-view')).toBeVisible(); await expect(draft).toBeHidden();
  run = await saved(page); expect(run.draft).toBeUndefined(); expect(run.roster.deployed).toEqual(['guardian', 'tracer', first, second]);
  expect(run.recruited).toEqual(['tracer', first, second]); expect(run.roster.deployed.some(id => ruinsMap.draft!.support.includes(id))).toBe(true);
  expect(issues).toEqual([]);
});
test('Aira comes back as the map 1 boss fight starts: her scene plays before the battle opens (owner 2026-10-23)', async ({ page }) => {
  const profile = { ...newProfile(ruinsMap, 5, ruinsMap.firstCompany), commander };
  let s = startPrologue(depart(profile, ruinsMap, encounterById, 77).run, ruinsMap).state;
  const data = battleData(s, ruinsMap, encounterById)!; let b = battleState(s, ruinsMap, encounterById)!;
  while (b.outcome === 'active') { const l = battleLesson(b, data)!; b = resolveCommand(b, data, { beat: b.beat, heroId: l.heroId, action: l.action, targetId: l.targetId }).state; }
  s = finishBattle(recordBattle(s, ruinsMap, encounterById, b.commands), ruinsMap, encounterById).state;
  s = draftPick(draftPick(s, ruinsMap, 0, encounterById).state, ruinsMap, 0, encounterById).state; expect(s.arrivals).toEqual(['weaver']);
  const [boss] = findTiles(ruinsMap, 'boss'); const steps = [['up', 0, 1], ['down', 0, -1], ['left', 1, 0], ['right', -1, 0]] as const;
  const [dir, dx, dy] = steps.find(([, dx, dy]) => { const k = tileAt(ruinsMap, { x: boss!.x + dx, y: boss!.y + dy })?.kind; return !!k && k !== 'wall' && k !== 'goal'; })!;
  s.position = { x: boss!.x + dx, y: boss!.y + dy }; reveal(s, ruinsMap);
  await seed(page, s, { ...profile, tutorialDone: true }); const issues: string[] = []; page.on('pageerror', e => issues.push(e.message));
  await page.goto('./'); await page.locator('#continue').click();
  await page.locator(`#move-${dir}`).click();
  await expect(page.locator('#story-view')).toHaveAttribute('data-speaker', 'weaver'); await expect(page.locator('.story-text')).toContainText('ไอรา');
  expect((await saved(page)).battle).toMatchObject({ kind: 'boss' }); expect((await saved(page)).roster.deployed).toContain('weaver'); // P02: the fifth field slot
  await page.locator('#story-next').click(); await expect(page.locator('.story-text')).toContainText('เข้าร่วมทีมของผู้บัญชาการ อารี แล้ว'); await page.locator('#story-next').click();
  await expect(page.locator('#battle-view')).not.toHaveClass(/view-off/);
  expect(issues).toEqual([]);
});
test('walking until the first encounter opens the tutorial battle in place', async ({ page }) => {
  const state = newExpedition(map, encounterById, 11);
  let probe = state; let steps = 0;
  while (!probe.battle) { probe = move(probe, map, steps % 2 ? 'right' : 'left').state; steps++; }
  const issues = await open(page, state);
  for (let i = 0; i < steps; i++) await page.locator(i % 2 ? '#move-right' : '#move-left').click();
  await expect(page.locator('#world-banner')).toContainText('กองหน้าของวาร์กอธ');
  await expect(page.locator('#battle-view')).not.toHaveClass(/view-off/);
  await expect(page.locator('#encounter-kind')).toContainText('ศึกแรก');
  expect((await saved(page)).position).toEqual(probe.position);
  expect(issues).toEqual([]);
});

test('victory returns to the same tile with surviving HP and loot; a camp rest heals the standing by 70% and an ember revives', async ({ page }, info) => {
  // Plays a whole battle through the UI; the production build on CI needs more than the 45 s default.
  test.setTimeout(90000);
  const data = encounterById('shadow-stalker')!; const hp = { guardian: 40, tracer: 20, weaver: 30, healer: 4 };
  const camp = findTiles(map, 'camp')[1]!; const where = { x: camp.x, y: camp.y + 1 };
  const state = base({ position: where, hp, battle: { kind: 'random', encounterId: data.id, entry: hp, commands: [] } });
  let b = createBattle(data, { hp }); const moves: [string, string, string][] = [];
  while (b.outcome === 'active') { const l = battleLesson(b, data)!; moves.push([l.heroId, l.action, l.targetId]); b = resolveCommand(b, data, { beat: b.beat, heroId: l.heroId, action: l.action, targetId: l.targetId }).state; }
  expect(b.outcome).toBe('victory');
  await installSampleProbe(page);
  const issues = await open(page, state); await page.locator('#start').click(); await waitForSamples(page, ['victory']);
  for (const [hero, action, target] of moves) {
    await expect(page.locator(`#hero-${hero}`)).toHaveAttribute('aria-pressed', 'true');
    await page.locator(`#action-${action}`).click();await page.locator('#skill-details').click(); await page.locator('[data-ui=skill-close]').click();
    await page.locator(`#target-${action === 'prayer' ? 'party' : target}`).click(); await finishPlayback(page);
  }
  await expect(page.locator('.result-card')).toContainText('ชนะแล้ว'); await page.locator('#leave-battle').click(); if (await page.locator('.battle-rewards').isVisible()) await page.locator('.battle-rewards > button').click();
  await expect(page.locator('#world-view')).toBeVisible();
  const after = await saved(page);
  expect(after.position).toEqual(where); expect(after.battle).toBeNull();
  expect(after.hp).toEqual(Object.fromEntries(b.heroes.map(h => [h.id, h.hp])));
  for (const h of b.heroes) await expect(page.locator(`#world-hero-${h.id}`)).toContainText(h.hp > 0 ? `${h.hp}/` : 'ล้มแล้ว');
  await page.screenshot({ path: info.outputPath('after-victory.png') });
  await expect(page.locator('#world-message')).toContainText('ชนะศึก');
  expect(after.resources.ore).toBeGreaterThanOrEqual(6); expect(after.restReady).toBe(true);
  await page.locator('#world-pack').click();
  await expect(page.locator('#pack-content [data-resource=ore] strong')).toHaveText(String(after.resources.ore));
  await page.locator('[data-world=pack-close]').click();
  await page.locator('#move-up').click(); await expect(page.locator('#rest')).toBeEnabled();
  expect((await saved(page)).camp).toEqual(camp);
  await page.locator('#rest').click(); await expect(page.locator('#camp-dialog')).toBeVisible();
  await page.locator('#camp-rest').click();
  await expect(page.locator('#world-message')).toContainText('พักที่แคมป์แล้ว');
  const rested = await saved(page);
  expect(rested.hp).toEqual(Object.fromEntries(b.heroes.map(h => [h.id, h.hp > 0 ? Math.min(full[h.id as keyof typeof full], h.hp + Math.ceil(full[h.id as keyof typeof full] * 70 / 100)) : 0])));
  await expect(page.locator('#camp-rest')).toBeDisabled(); expect(rested.restReady).toBe(false);
  const down = b.heroes.find(h => h.hp <= 0);
  if (down) {
    await expect(page.locator(`#camp-revive-${down.id}`)).toBeDisabled();
    expect(rested.resources.ember).toBe(after.resources.ember);
  }
  expect(issues).toEqual([]);
});

test('camp revives one fallen member per ember; a chest opens once and fills the pack', async ({ page }, info) => {
  const camp = findTiles(map, 'camp')[1]!; const chest = map.chests.find(c => c.tier === 'rare')!;
  const issues = await open(page, base({ position: camp, camp, restReady: false, resources: { ore: 3, gold: 0, ember: 1, shard: 0 }, hp: { guardian: 50, tracer: 0, weaver: 0, healer: 46 } }));
  await page.locator('#rest').click(); await expect(page.locator('#camp-dialog')).toBeVisible();
  await expect(page.locator('#camp-rest')).toBeDisabled();
  await reachable(page, '#camp-revive-tracer'); await page.screenshot({ path: info.outputPath('camp.png') });
  await page.locator('#camp-revive-tracer').click();
  await expect(page.locator('#world-message')).toContainText('ชุบไลราแล้ว');
  expect((await saved(page)).hp).toMatchObject({ tracer: 17, weaver: 0 }); expect((await saved(page)).resources.ember).toBe(0);
  await expect(page.locator('#camp-revive-weaver')).toBeDisabled(); await expect(page.locator('#camp-revive-tracer')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await page.evaluate(([k, p]) => { const s = JSON.parse(localStorage.getItem(k)!); s.run.position = p; s.run.revealed = s.run.revealed.replace(/0/g, '1'); localStorage.setItem(k, JSON.stringify(s)); }, [key, { x: chest.x, y: chest.y }] as const);
  await page.reload(); await page.locator('#continue').click();
  await expect(page.locator('#rest')).toContainText('เปิด'); await page.screenshot({ path: info.outputPath('chest.png') });
  await page.locator('#rest').click();
  await expect(page.locator('#world-message')).toContainText('เปิดกล่องสมบัติ · แร่ดาว +');
  const opened = await saved(page);
  expect(opened.openedChests).toEqual([chest.id]); expect(opened.resources.shard).toBe(3); expect(opened.resources.ember).toBe(1);
  await expect(page.locator(`.chest[data-chest=${chest.id}]`)).toHaveAttribute('data-open', 'true');
  await expect(page.locator('#rest')).toBeDisabled();
  await page.locator('#world-pack').click(); await expect(page.locator('#pack-dialog')).toContainText('เศษกลาง');
  await expect(page.locator('#pack-dialog li[data-resource=shard] strong')).toHaveText('3');
  await page.screenshot({ path: info.outputPath('pack.png') });
  expect(issues).toEqual([]);
});

test('the camp team tab benches and redeploys members; the party row follows the deployed slots', async ({ page }, info) => {
  const camp = findTiles(map, 'camp')[1]!;
  const issues = await open(page, base({ position: camp, camp }));
  await page.locator('#rest').click(); await page.locator('#camp-tab-team').click();
  await expect(page.locator('#team-hint')).toContainText('ไม่ได้พาตัวสำรองมา');
  await page.locator('#team-healer').click(); await expect(page.locator('#team-healer')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('.team-card.empty[data-side=reserve]').first().click();
  await expect.poll(async () => (await saved(page)).roster).toEqual({ deployed: ['guardian', 'tracer', 'weaver'], reserve: ['healer'] });
  await expect(page.locator('#world-party .world-hero')).toHaveCount(3);
  await reachable(page, '#team-healer'); await page.screenshot({ path: info.outputPath('team.png') });
  await page.locator('#team-healer').click(); await page.locator('.team-card.empty[data-side=deployed]').first().click();
  await expect.poll(async () => (await saved(page)).roster).toEqual({ deployed: ['guardian', 'tracer', 'weaver', 'healer'], reserve: [] });
  await page.keyboard.press('Escape'); await expect(page.locator('#world-party .world-hero')).toHaveCount(4);
  expect(issues).toEqual([]);
});

test('lobby: hiring a new mercenary adds them to the reserve with full roster data; reserves do not crowd the fire', async ({ page }, info) => {
  let seedValue = 5; while (legacyOffers(newProfile(map, seedValue))[0] !== 'mira') seedValue++;
  await seed(page, null, { ...newProfile(map, seedValue), tutorialDone: true, commander, bank: { ore: 30, gold: 40, shard: 0, dust: 0 } });
  await page.goto('./'); await page.locator('#continue').click();
  // The painted camp: front members sit on logs, the middle pair has a character moment.
  await expect(page.locator('.lobby-unit[data-actor=guardian]')).toHaveAttribute('data-pose', 'sit');
  await expect(page.locator('.lobby-unit[data-actor=tracer]')).toHaveAttribute('data-pose', 'idle_alt');
  await page.locator('#lobby-tab-hire').click();
  await expect(page.locator('#hire-0')).toContainText('จ้าง · 40'); await page.locator('#hire-0').click();
  const p = await savedProfile(page);
  expect(p.members.mira).toEqual({ stars: 1, shards: 0 }); expect(p.party.reserve).toEqual(['mira']); expect(p.company).toContain('mira');
  // Reserves stay off the camp scene: only the main team (at most four) sits at the fire.
  await expect(page.locator('.lobby-unit[data-actor=mira]')).toHaveCount(0); await expect(page.locator('.lobby-unit')).toHaveCount(4);
  await page.screenshot({ path: info.outputPath('lobby-mira-cheers.png') });
  await page.keyboard.press('Escape'); await expect(page.locator('#lobby-sheet')).toHaveCount(0); await expect(page.locator('#lobby-tab-hire')).toBeFocused();
  await page.locator('#lobby-tab-team').click(); await expect(page.locator('#lobby-member-mira')).toContainText('มิร่า');
});

test('the hiring board keeps paid refreshes after reload and resets for free at 06:00', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 2, 5, 59));
  const profile = { ...newProfile(map, 5), tutorialDone: true, commander, bank: { ore: 0, gold: 200, shard: 0, dust: 0 } };
  await seed(page, null, profile);
  await page.goto('./');
  await page.locator('#continue').click();
  await page.locator('#lobby-tab-hire').click();
  const refresh = page.locator('#hire-refresh');
  await expect(refresh).toContainText('15');
  await refresh.click();
  await expect(refresh).toContainText('30');
  await refresh.click();
  await expect(refresh).toBeDisabled();
  await page.locator('#hire-0').click();
  const before = await savedProfile(page);
  expect(before).toMatchObject({ bank: { gold: 115 }, refreshes: 2, taken: [0] });
  const offers = await page.locator('.hire-list li b').allTextContents();

  await page.reload();
  await page.locator('#continue').click();
  await page.locator('#lobby-tab-hire').click();
  await expect(refresh).toBeDisabled();
  expect(await page.locator('.hire-list li b').allTextContents()).toEqual(offers);
  expect(await savedProfile(page)).toMatchObject({ hireBoardCycle: before.hireBoardCycle, refreshes: 2, taken: [0] });

  await page.clock.setFixedTime(new Date(2026, 11, 2, 6, 0));
  await expect(refresh).toBeEnabled();
  await expect(refresh).toContainText('15');
  expect(await savedProfile(page)).toMatchObject({ hireBoardCycle: { day: before.hireBoardCycle!.day + 1 }, bank: { gold: 115 }, refreshes: 0, taken: [] });
});

test('lobby market (4A): the broker sheet redraws the board for gold twice per day and sells a contract and a gear box; saved v17', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const profile = { ...newProfile(map, 5), tutorialDone: true, commander, bank: { ore: 0, gold: 400, shard: 0, dust: 0 } } as Profile;
  const issues: string[] = []; page.on('pageerror', e => issues.push(e.message));
  await seed(page, null, profile); await page.goto('./'); await page.locator('#continue').click();
  await page.locator('#lobby-tab-hire').click();
  const [c1, c2] = map.shop.refreshCosts;
  await expect(page.locator('#hire-refresh')).toContainText(`${c1}`); await reachable(page, '#hire-refresh');
  const before = await page.locator('.hire-list li b').allTextContents();
  await page.locator('#hire-refresh').click();
  await expect(page.locator('.lobby-result')).toContainText('เปลี่ยนป้ายจ้างใหม่');
  await expect.poll(() => page.locator('.hire-list li b').allTextContents()).not.toEqual(before);
  await page.locator('#hire-refresh').click(); await expect(page.locator('#hire-refresh')).toBeDisabled(); await expect(page.locator('#hire-refresh')).toContainText('ครบแล้ว');
  let p = await savedProfile(page); expect(p.refreshes).toBe(2); expect(p.bank.gold).toBe(400 - c1! - c2!);
  // The market tab: a contract for the chosen member and a gear box.
  await page.locator('#hire-tab-market').click(); await expect(page.locator('#hire-tab-market')).toHaveAttribute('aria-selected', 'true');
  for (const [item, asset, position] of [['shard', 'world/items.webp', '100% 0%'], ['contract', 'ui/market.webp', '0% 0%'],
    ['gearbox', 'ui/market.webp', '100% 0%'], ['repel', 'ui/equip/potion_items.webp', '40% 0%']] as const) {
    const art = page.locator(`.market-item[data-item="${item}"] .market-icon .equip-sprite`);
    await expect(art).toHaveCSS('background-position', position);
    await expect(art).toHaveCSS('background-image', new RegExp(asset.replace('.', '\\.')));
    expect(await art.evaluate(async el => {
      const url = getComputedStyle(el).backgroundImage.slice(5, -2);
      const img = new Image(); img.src = url; await img.decode();
      const { width, height } = el.getBoundingClientRect();
      return Math.round(width) === 38 && Math.round(height) === 38;
    })).toBe(true);
  }
  await reachable(page, '#buy-contract');
  await page.screenshot({ path: info.outputPath('lobby-market.png') });
  await page.locator('#contract-hero').selectOption('tracer'); await page.locator('#buy-contract').click();
  await expect(page.locator('.lobby-result')).toContainText('ใบเรียกตัวซ้ำ');
  await expect(page.locator('#buy-contract')).toBeDisabled();
  await page.locator('#buy-gearbox').click(); await expect(page.locator('.lobby-result')).toContainText('หีบอุปกรณ์');
  p = await savedProfile(page);
  expect(p.members.tracer!.shards).toBe(map.company.shardsPerDuplicate); expect(p.shop).toEqual({ contract: 1, gearbox: 1 }); expect(p.items).toHaveLength(1); expect(p.items[0]!.rarity).toBeGreaterThanOrEqual(2);
  expect(await page.evaluate(k => JSON.parse(localStorage.getItem(k)!).version, key)).toBe(78);
  expect(issues).toEqual([]);
});


test('background music follows the view (title camp, lobby ruins, map meadow, battle and boss) and the mute choice is kept', async ({ page }) => {
  // Title → lobby → map → boss battle with reloads; the first boot can take longer than the 5 s poll on a loaded CI shard.
  test.slow();
  const issues: string[] = []; page.on('pageerror', e => issues.push(e.message));
  const music = () => page.evaluate(() => document.documentElement.dataset.music);
  await seed(page, null); await page.goto('./');
  await expect.poll(music, { timeout: 15_000 }).toBe('camp');
  for (const t of ['camp', 'archway', 'ruins', 'meadow', 'battle', 'boss']) expect((await page.request.get(`./assets/music/bgm_${t}.mp3`)).ok()).toBe(true);
  await page.locator('#continue').click(); await expect.poll(music).toBe('ruins');
  await page.locator('#lobby-depart').click(); await expect.poll(music).toBe('meadow');
  await page.locator('#world-info-button').click(); await page.locator('#world-tab-settings').click();
  await reachable(page, '#world-music-toggle'); await page.locator('#world-music-toggle').click();
  await expect(page.locator('#world-music-toggle')).toHaveAttribute('aria-pressed', 'false'); await expect(page.locator('#world-music-volume')).toBeDisabled();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('asterveil.fateweave.audio.v1')!))).toMatchObject({ muted: true });
  await page.locator('[data-world=info-close]').click();
  // A boss battle plays the boss theme.
  const [boss] = findTiles(map, 'boss');
  await page.evaluate(([k, x, y]) => { const s = JSON.parse(localStorage.getItem(k as string)!); Object.assign(s.run, { position: { x, y: (y as number) + 1 }, elitesDefeated: ['scar-golem'], eventsDone: ['scar-rift'] }); localStorage.setItem(k as string, JSON.stringify(s)); }, [key, boss!.x, boss!.y]);
  await page.reload(); await page.locator('#continue').click(); await page.locator('#move-up').click();
  // Battle entry waits for its images before switching the view and its music together.
  await page.locator('#battle-view:not(.view-off)').waitFor();
  expect(await music()).toBe('boss');
  expect(issues).toEqual([]);
});

test('sound effects: steps, walls, chests and battle turns name their sound; the effects toggle is kept', async ({ page }) => {
  const issues: string[] = []; page.on('pageerror', e => issues.push(e.message));
  const sound = () => page.evaluate(() => document.documentElement.dataset.sfx);
  const [chest] = map.chests; const all = (st: ExpeditionState) => ({ ...st, revealed: '1'.repeat(st.revealed.length), repel: 10 });
  const from = { x: chest!.x + 1, y: chest!.y };
  // data-sfx names the cue; the probe proves the recorded WAV behind it actually started.
  await installSampleProbe(page);
  await open(page, all(base({ position: from })));
  await waitForSamples(page, ['step', 'bump', 'chest', 'chest-rare']);
  await page.locator('#move-left').click(); await expect.poll(sound).toBe('step'); await expectStarted(page, 'step');
  await page.locator('#rest').click(); await expect.poll(sound).toMatch(/^chest/); await expectStarted(page, chest!.tier === 'rare' ? 'chest-rare' : 'chest');
  // A wall bumps.
  let blocked = false;
  for (const d of ['up', 'down', 'left'] as const) { const t = { x: chest!.x + (d === 'left' ? -1 : 0), y: chest!.y + (d === 'up' ? -1 : d === 'down' ? 1 : 0) };
    if (map.rows[t.y]?.[t.x] === '#' && !map.puzzles.secrets.some(q => q.x === t.x && q.y === t.y)) { await page.locator(`#move-${d}`).click(); blocked = true; break; } }
  if (blocked) { await expect.poll(sound).toBe('bump'); await expectStarted(page, 'bump'); }
  // In-game settings remember effects mute.
  await page.locator('#world-info-button').click(); await page.locator('#world-tab-settings').click(); await page.locator('#world-sfx-toggle').click();
  await expect(page.locator('#world-sfx-toggle')).toHaveAttribute('aria-pressed', 'false'); await expect(page.locator('#world-sfx-volume')).toBeDisabled();
  // Muted: a step starts no recorded sound.
  const heard = await startedTotal(page); await page.keyboard.press('Escape'); await page.locator('#move-right').click(); await page.waitForTimeout(300);
  expect(await startedTotal(page)).toBe(heard);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('asterveil.fateweave.sfx.v1')!))).toMatchObject({ muted: true });
  await page.reload(); await page.locator('#continue').click(); await page.locator('#world-info-button').click(); await page.locator('#world-tab-settings').click(); await expect(page.locator('#world-sfx-toggle')).toHaveAttribute('aria-pressed', 'false');
  expect(issues).toEqual([]);
});

for (const [width, height] of [[320, 568], [390, 844], [1366, 768]]) {
  test(`home and information tabs keep settings separate at ${width}x${height}`, async ({ page }, info) => {
    await page.setViewportSize({ width: width!, height: height! });
    const issues: string[] = []; page.on('pageerror', e => issues.push(e.message));
    await seed(page, base()); await page.goto('./');
    await expect(page.locator('#title-music-volume')).toBeHidden();
    await expect(page.locator('#title-sfx-volume')).toBeHidden();
    await expect(page.locator('[data-sfx-test]')).toHaveCount(0);
    await reachable(page, '#continue');
    await page.screenshot({ path: info.outputPath('bright-home.png') });
    await page.locator('#continue').click(); await page.locator('#world-info-button').click();
    await expect(page.locator('#world-panel-guide')).toBeVisible();
    await expect(page.locator('#world-panel-settings')).toBeHidden();
    await page.locator('#world-tab-settings').click();
    await reachable(page, '#world-music-toggle'); await reachable(page, '#world-sfx-toggle');
    const before = await page.evaluate(k => localStorage.getItem(k), key);
    await page.locator('#world-music-volume').fill('35');
    await expect(page.locator('#world-music-level')).toHaveText('35%');
    await page.locator('#world-sfx-volume').fill('45');
    await expect(page.locator('#world-sfx-level')).toHaveText('45%');
    await page.locator('#world-sfx-toggle').click();
    await expect(page.locator('#world-sfx-volume')).toBeDisabled();
    expect(await page.evaluate(k => localStorage.getItem(k), key)).toBe(before);
    await page.screenshot({ path: info.outputPath('world-settings-tabs.png') });
    await page.locator('#world-tab-settings').press('ArrowLeft');
    await expect(page.locator('#world-tab-guide')).toBeFocused();
    await expect(page.locator('#world-panel-guide')).toBeVisible();
    await page.keyboard.press('Escape'); await expect(page.locator('#world-info-button')).toBeFocused();
    await page.reload(); await openTitleSetup(page);
    await expect(page.locator('#title-music-volume')).toHaveValue('35');
    await expect(page.locator('#title-sfx-volume')).toHaveValue('45');
    await expect(page.locator('#title-sfx-volume')).toBeDisabled();
    await page.locator('#continue').click(); await page.locator('#world-info-button').click(); await page.locator('#world-tab-settings').click();
    await expect(page.locator('#world-sfx-volume')).toHaveValue('45');
    await expect(page.locator('#world-sfx-volume')).toBeDisabled();
    await expect(page.locator('#world-music-volume')).toHaveValue('35');
    expect(issues).toEqual([]);
  });
}
for (const [width, height] of [[390, 844], [430, 932]]) {
  test(`battle information tabs change audio without taking a turn at ${width}x${height}`, async ({ browser }, info) => {
    const context = await browser.newContext({ viewport: { width: width!, height: height! }, hasTouch: true });
    const page = await context.newPage(); watchPage(page);
    const run = { ...newExpedition(map, encounterById, 35, undefined, true) }; reveal(run, map);
    run.battle = { kind: 'random', encounterId: 'thicket-ambush', entry: { ...run.hp }, commands: [] };
    await seed(page, run); await page.goto('./'); await page.locator('#continue').tap(); await page.locator('#start').tap();
    const before = await page.evaluate(k => localStorage.getItem(k), key);
    await page.locator('#battle-info').tap(); await page.locator('#battle-tab-settings').tap();
    await reachable(page, '#battle-sfx-toggle'); await reachable(page, '#battle-music-toggle');
    await expect(page.locator('[data-sfx-test]')).toHaveCount(0);
    await page.locator('#battle-sfx-volume').fill('65'); await expect(page.locator('#battle-sfx-level')).toHaveText('65%');
    await expect(page.locator('#world-sfx-volume')).toHaveValue('65');
    await page.locator('#battle-music-toggle').tap(); await expect(page.locator('#battle-music-volume')).toBeDisabled();
    await page.screenshot({ path: info.outputPath('battle-settings-tabs.png') });
    await page.locator('#battle-tab-history').tap(); await expect(page.locator('#battle-panel-history')).toBeVisible();
    await page.locator('#battle-tab-guide').tap(); await expect(page.locator('#info-skill')).toBeVisible();
    expect(await page.evaluate(k => localStorage.getItem(k), key)).toBe(before);
    await page.locator('[data-ui=info-close]').tap(); await expect(page.locator('#battle-info')).toBeFocused();
    await page.locator('#action-attack').tap(); await page.locator('#target-f1').tap(); await finishPlayback(page);
    expect((await saved(page)).battle!.commands).toHaveLength(1);
    await context.close();
  });
}

test('battle effects recover a suspended audio context and start recorded attack and skill sounds', async ({ page }, info) => {
  // Observe real Web Audio scheduling: data-sfx alone also changes when nothing can be heard.
  await page.addInitScript(() => {
    const probe = { contexts: [] as AudioContext[], attacks: 0, zaps: 0 };
    (window as unknown as { sfxProbe: typeof probe }).sfxProbe = probe;
    const Original = window.AudioContext;
    window.AudioContext = class extends Original {
      constructor(options?: AudioContextOptions) { super(options); probe.contexts.push(this); }
      createBufferSource(): AudioBufferSourceNode {
        const source = super.createBufferSource();
        const start = source.start.bind(source);
        source.start = (when?, offset?, duration?) => {
          // The blade impact is the 260 ms WAV. Synthesised noise uses a one-second buffer.
          if (source.buffer && Math.abs(source.buffer.duration - .26) < .001) probe.attacks++;
          // Arcane Bolt's impact is the 460 ms recorded zap, not its synth fallback.
          if (source.buffer && Math.abs(source.buffer.duration - .46) < .001) probe.zaps++;
          start(when, offset, duration);
        };
        return source;
      }
    };
  });
  const run = { ...newExpedition(map, encounterById, 35, undefined, true) }; reveal(run, map);
  run.battle = { kind: 'random', encounterId: 'thicket-ambush', entry: { ...run.hp }, commands: [] };
  await seed(page, run, { ...newProfile(map, 5), tutorialDone: true, commander });
  const issues: string[] = []; page.on('pageerror', e => issues.push(e.message));
  await page.goto('./'); await page.locator('#continue').click(); await page.locator('#start').click();
  const audioState = () => page.evaluate(() => (window as unknown as { sfxProbe: { contexts: AudioContext[] } }).sfxProbe.contexts[0]?.state);
  await expect.poll(audioState).toBe('running');
  await page.evaluate(() => (window as unknown as { sfxProbe: { contexts: AudioContext[] } }).sfxProbe.contexts[0]!.suspend());
  await expect.poll(audioState).toBe('suspended');
  await page.locator('#action-attack').click();await page.locator('#skill-details').click(); await expect.poll(audioState).toBe('running');
  await page.locator('[data-ui=skill-close]').click();
  const attacks = () => page.evaluate(() => (window as unknown as { sfxProbe: { attacks: number } }).sfxProbe.attacks);
  const before = await attacks();
  await page.locator('#target-f1').click(); await expect.poll(attacks).toBeGreaterThan(before);
  await finishPlayback(page);
  await expect(page.locator('#hero-weaver')).toHaveAttribute('aria-pressed', 'true');
  await page.evaluate(() => (window as unknown as { sfxProbe: { contexts: AudioContext[] } }).sfxProbe.contexts[0]!.suspend());
  await page.locator('#action-bolt').click();await page.locator('#skill-details').click(); await expect.poll(audioState).toBe('running');
  await page.locator('[data-ui=skill-close]').click();
  const zaps = () => page.evaluate(() => (window as unknown as { sfxProbe: { zaps: number } }).sfxProbe.zaps);
  const beforeSkill = await zaps();
  await page.locator('#target-f1').click(); await expect.poll(zaps).toBeGreaterThan(beforeSkill);
  await finishPlayback(page); await page.screenshot({ path: info.outputPath('sfx-recovered-attack-skill.png') });
  expect(issues).toEqual([]);
});

test('portrait phone lobby: the painting covers both pan ends, sheets fill the screen, and a hiring offer previews skills first', async ({ browser }, info) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true }); const page = await context.newPage();
  await seed(page, null, { ...newProfile(map, 5), tutorialDone: true, commander, bank: { ore: 0, gold: 40, shard: 0, dust: 0 } } as Profile);
  await page.goto('./'); await page.locator('#continue').click();
  const pan = page.locator('.lobby-pan');
  // The backdrop's painting reaches both edges of the screen at both ends of the pan.
  const covers = () => page.evaluate(() => { const b = document.querySelector<HTMLElement>('.lobby-backdrop')!; const [x] = b.style.backgroundPosition.split(' ').map(parseFloat); const [w] = b.style.backgroundSize.split(' ').map(parseFloat); return x! <= 0.5 && x! + w! >= b.clientWidth - 0.5; });
  for (const end of [0, 1]) { await pan.evaluate((el, e) => { el.scrollLeft = e ? el.scrollWidth : 0; }, end); await expect.poll(covers).toBe(true); await page.screenshot({ path: info.outputPath(`lobby-pan-${end}.png`) }); }
  // Sheets take the whole screen.
  await page.locator('#lobby-tab-hire').click();
  const box = (await page.locator('#lobby-sheet').boundingBox())!; expect(box.x).toBe(0); expect(box.y).toBe(0); expect(box.width).toBe(390); expect(box.height).toBe(844);
  // Tapping an offer previews it: stats, every skill, star unlocks, and a hire button.
  await page.locator('#hire-open-0').click();
  await expect(page.locator('.hire-preview')).toBeVisible(); await expect(page.locator('.hire-stats dd')).toHaveCount(3);
  expect(await page.locator('.hire-skills li').count()).toBeGreaterThanOrEqual(2); // A small-tree class lists its ★3/★5 unlocks; a big-tree class (release A) points to its tree.
  expect(await page.locator('.hire-preview .member-unlocks li').count() === 2 || await page.locator('.hire-preview .member-unlocks-tree').count() === 1).toBe(true);
  await reachable(page, '#hire-preview-back'); await page.locator('#hire-0').scrollIntoViewIfNeeded(); await reachable(page, '#hire-0');
  await page.screenshot({ path: info.outputPath('hire-preview.png') });
  await page.locator('#hire-preview-back').click(); await expect(page.locator('#hire-open-0')).toBeFocused();
  await context.close();
});

test('camp travel (4B) and optional elite returns (4C): rest brings the meadow elite back, then travel free to the entrance; saved v19', async ({ page }) => {
  const [camp] = findTiles(map, 'camp').filter(c => map.rows[c.y]![c.x] === 'C'); const optional = map.elites.find(e => !e.forced && !e.mini)!;
  const issues = await open(page, base({ position: camp!, camp: camp!, visited: [`${camp!.x},${camp!.y}`], elitesDefeated: [optional.id], restReady: true, hp: { guardian: 40, tracer: 30, weaver: 30, healer: 30 } }));
  await page.locator('#rest').click(); await expect(page.locator('#camp-dialog')).toBeVisible();
  await page.locator('#camp-rest').click(); await expect(page.locator('#world-message')).toContainText('อีลิทกลับมาแล้ว');
  let run = await saved(page); expect(run.elitesDefeated).toEqual([]); expect(run.respawns).toEqual({ [optional.id]: 1 });
  if (!await page.locator('#camp-dialog').isVisible()) await page.locator('#rest').click();
  await page.locator('#camp-tab-travel').click();
  const start = findTiles(map, 'start')[0]!; await reachable(page, `#travel-${start.x}-${start.y}`); await page.locator(`#travel-${start.x}-${start.y}`).click();
  await expect(page.locator('#world-message')).toContainText('วาร์ปกลับทางเข้าด่าน');
  run = await saved(page); expect(run.position).toEqual(start);
  expect(await page.evaluate(k => JSON.parse(localStorage.getItem(k)!).version, key)).toBe(78);
  expect(issues).toEqual([]);
});

test('the smith smelts ore into veil dust in one tap, no quota (owner 2026-12-04); saved v18', async ({ page }) => {
  const f = map.equipment.forge;
  await seed(page, null, { ...newProfile(map, 5), tutorialDone: true, commander, bank: { ore: 500, gold: 0, shard: 0, dust: 0 } } as Profile);
  await page.goto('./'); await page.locator('#continue').click(); await page.locator('#lobby-tab-forge').click();
  await openForgeTools(page);await page.locator('#forge-tab-smelt').click();await page.locator('#forge-target').fill('40');await page.locator('#forge-target').press('Tab');await reachable(page,'#forge-smelt');await page.locator('#forge-smelt').click();
  await expect(page.locator('.lobby-result')).toContainText('หลอมแร่ดาวเป็นฝุ่นดาว 40');
  const p = await savedProfile(page); expect(p.bank.dust).toBe(40); expect(p.bank.ore).toBe(500 - 40 * f.smeltOre); expect(p.smelted).toBe(40);
  expect(await page.evaluate(k => JSON.parse(localStorage.getItem(k)!).version, key)).toBe(78);
});

test('commander identity replaces the legacy camp name without rewriting saves', async ({ page }) => {
  await seed(page, null);
  await page.goto('./'); await page.locator('#continue').click();
  await expect(page.locator('#lobby-commander')).toHaveText(`${commander.name} · ค่าย Lv1`);
  await expect(page.locator('#lobby-camp')).toHaveCount(0);
  await expect(page.locator('#camp-name')).toHaveCount(0);
  await expect(page.locator('.lobby-who')).not.toContainText(commander.camp);
  expect((await savedProfile(page)).commander).toEqual(commander);
});

test('lobby systems open by chapter: a new company sees which map opens each locked system (owner pacing 2026-11-07)', async ({ page }) => {
  const profile = { ...newProfile(ruinsMap, 5, ['guardian', 'tracer']), commander, tutorialDone: true, cleared: [ruinsMap.id] };
  await page.addInitScript(({ raw, key }) => { if (sessionStorage.getItem('seeded')) return; localStorage.setItem(key, raw); sessionStorage.setItem('seeded', '1'); }, { raw: JSON.stringify(legacyEnvelope({ version: 31, profile, run: null })), key });
  const issues: string[] = []; page.on('pageerror', e => issues.push(e.message));
  await page.goto('./'); await page.locator('#continue').click();
  await expect(page.locator('#lobby-tab-hire')).toContainText('🔒'); await expect(page.locator('#lobby-tab-forge')).not.toContainText('🔒');
  await page.locator('#lobby-tab-hire').click(); await expect(page.locator('.lobby-locked')).toContainText('แผนที่ 2 · เส้นทางป่าทึบ');
  await page.locator('[data-lobby=close]').click(); await page.locator('#lobby-tab-forge').click();
  await expect(page.locator('.lobby-locked')).toHaveCount(0); await expect(page.locator('#forge-tab-craft')).toBeDisabled();
  // Guided tasks (A4): the keeper's task shows first; it cannot be claimed before it is done, and skipping moves on.
  await page.locator('[data-lobby=close]').click(); await expect(page.locator('#guide-guide-wear')).toBeVisible(); await expect(page.locator('#guide-claim')).toBeDisabled();
  await page.locator('#guide-skip').click(); await expect.poll(async () => (await savedProfile(page)).guides).toEqual({ 'guide-wear': 'skipped' });
  await expect(page.locator('#guide-guide-enhance')).toBeVisible();
  expect(issues).toEqual([]);
});

test('hard mode: a cleared map offers a hard start from the map sheet; the map shows it (master plan A9)', async ({ page }) => {
  const profile = { ...newProfile(map, 5), commander, tutorialDone: true, veteran: true as const, cleared: [ruinsMap.id] };
  await page.addInitScript(({ raw, key }) => { if (sessionStorage.getItem('seeded')) return; localStorage.setItem(key, raw); sessionStorage.setItem('seeded', '1'); }, { raw: JSON.stringify(legacyEnvelope({ version: 33, profile, run: null })), key });
  const issues: string[] = []; page.on('pageerror', e => issues.push(e.message));
  await page.goto('./'); await page.locator('#continue').click(); await page.locator('#lobby-maps').click();
  await expect(page.locator('#map-hard-deep-forest')).toBeDisabled(); await page.locator('#map-node-ruined-border').click(); await reachable(page, '#map-hard-ruined-border');
  await page.locator('#map-hard-ruined-border').click(); await expect(page.locator('#world-view')).toBeVisible();
  await expect(page.locator('#map-name')).toHaveText('ซากชายแดน · ยาก'); expect((await saved(page)).hard).toBe(true);
  expect(issues).toEqual([]);
});

test('lobby: hire a duplicate, upgrade a star, pick the team, depart, and withdraw at the entrance', async ({ page }, info) => {
  // Pick a profile seed whose first offer is a duplicate of a starting member (the board also offers new mercenaries).
  let seedValue = 5; while (!map.startingRoster.includes(legacyOffers(newProfile(map, seedValue))[0]!)) seedValue++;
  const profile = { ...newProfile(map, seedValue), tutorialDone: true, commander, bank: { ore: 120, gold: 40, shard: 0, dust: 0 } };
  const offer = legacyOffers(profile)[0]!;
  await installSampleProbe(page);
  await seed(page, null, profile);
  const issues: string[] = []; page.on('pageerror', e => issues.push(e.message));
  await page.goto('./'); await expect(page.locator('#continue')).toContainText('เข้าค่าย'); await page.locator('#continue').click();
  await expect(page.locator('#lobby-view')).toBeVisible(); await page.screenshot({ path: info.outputPath('lobby.png') });
  await page.locator('#lobby-tab-hire').click(); await expect(page.locator('#hire-0')).toContainText('จ้าง · 40');
  await page.screenshot({ path: info.outputPath('lobby-hire.png') });
  await page.locator('#hire-0').click(); await expect(page.locator('#hire-0')).toContainText('จ้างแล้ว');
  expect((await savedProfile(page)).members[offer]).toEqual({ stars: 1, shards: map.company.shardsPerDuplicate }); expect((await savedProfile(page)).bank).toMatchObject({ ore: 120, gold: 0 });
  await page.locator('[data-lobby=close]').click();
  await page.locator('#lobby-tab-team').click(); await page.locator(`#lobby-member-${offer}`).click();
  await expect(page.locator('#lobby-upgrade')).toContainText('อัปดาว · ★1'); await page.locator('#lobby-upgrade').scrollIntoViewIfNeeded(); await reachable(page, '#lobby-upgrade');
  await page.screenshot({ path: info.outputPath('lobby-upgrade.png') });
  await page.locator('#lobby-upgrade').click();
  await page.locator('#camp-star-review').click(); await page.locator('#camp-star-confirm').click();
  await expect(page.locator('#camp-star-status')).toContainText('บันทึกผลอัปดาวแล้ว'); await expectStarted(page, 'upgrade');
  await closeTalentDetails(page);await page.locator('#camp-character-dialog [data-world=character-close]').click();
  await expect.poll(async () => (await savedProfile(page)).members[offer]).toEqual({ stars: 2, shards: 0 }); expect((await savedProfile(page)).bank.ore).toBe(105);
  // Bench one member who is not the upgraded one: the expedition brings three.
  const benched = offer === 'healer' ? 'weaver' : 'healer';
  await page.locator(`#lobby-member-${offer}`).click(); await expect(page.locator(`#lobby-member-${offer}`)).toHaveAttribute('aria-pressed', 'false');
  await page.locator(`#lobby-member-${benched}`).click(); await page.locator('.team-card.empty[data-group=bench]').click();
  await expect.poll(async () => (await savedProfile(page)).party.deployed).toEqual(['guardian', 'tracer', 'weaver', 'healer'].filter(id => id !== benched));
  await page.locator('[data-lobby=close]').click();
  await page.locator('#lobby-depart').click(); await expect(page.locator('#world-view')).toBeVisible();
  const run = await saved(page); expect(run.roster.deployed).toHaveLength(3); expect(run.members[offer]!.stars).toBe(2);
  await expect(page.locator('#world-party .world-hero')).toHaveCount(3);
  await expect(page.locator('#rest')).toContainText('ทางออก'); await page.locator('#rest').click();
  await expect(page.locator('#camp-title')).toContainText('ทางเข้าด่าน'); await page.locator('#withdraw').click();
  await expect(page.locator('#withdraw')).toContainText('ยืนยันถอนตัว'); await page.locator('#withdraw').click();
  // 4F: the run summary comes first, then the lobby.
  await expect(page.locator('#summary-title')).toContainText('ถอนตัวกลับค่าย'); await page.locator('#summary-done').click();
  await expect(page.locator('#lobby-view')).toBeVisible(); await expect(page.locator('.lobby-result')).toContainText('ถอนตัวกลับค่าย');
  expect(await saved(page)).toBeNull(); expect((await savedProfile(page)).expeditions).toBe(1);
  expect(issues).toEqual([]);
});

test('Garran (spear) fights from the front slot: brace strikes a foe then braces (save v50), drawn with his own mercenary art', async ({ page }, info) => {
  const roster = { deployed: ['garran', 'tracer', 'weaver', 'healer'], reserve: [] as string[] };
  const members = Object.fromEntries(roster.deployed.map(id => [id, { stars: 1, shards: 0 }]));
  const run = { ...newExpedition(map, encounterById, 31, { roster, members }, true) }; reveal(run, map);
  run.battle = { kind: 'random', encounterId: 'veil-siege', entry: { ...run.hp }, commands: [] };
  const profile = { ...newProfile(map, 5), tutorialDone: true, commander, company: ['guardian', 'tracer', 'weaver', 'healer', 'garran'], members: { ...newProfile(map, 5).members, garran: { stars: 1, shards: 0 } }, party: roster };
  await seed(page, run, profile);
  const issues: string[] = []; page.on('pageerror', e => issues.push(e.message));
  await page.goto('./'); await page.locator('#continue').click(); await page.locator('#start').click();
  for (const hero of ['tracer', 'weaver']) {
    await expect(page.locator(`#hero-${hero}`)).toHaveAttribute('aria-pressed', 'true');
    await page.locator('#action-attack').click();await page.locator('#skill-details').click(); await page.locator('[data-ui=skill-close]').click(); await page.locator('#target-f1').click(); await finishPlayback(page);
  }
  await expect(page.locator('#hero-garran')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#action-brace')).toContainText('ตั้งทวน'); await expect(page.locator('#action-pierce')).toContainText('แทงทะลวง');
  await page.locator('#action-brace').click();await page.locator('#skill-details').click(); await expect(page.locator('#skill-popover')).toContainText('แทงสวนกลับ 14');
  await page.locator('[data-ui=skill-close]').click(); await page.screenshot({ path: info.outputPath('garran-battle.png') });
  await expect(page.locator('#hero-garran .portrait img')).toHaveAttribute('src', /portraits_mercs_half\.webp\?v=[0-9a-f]{8}$/);
  await page.locator('#target-f1').click(); await finishPlayback(page);
  expect((await saved(page)).battle!.commands.map(c => [c.action, c.targetId])).toEqual([['attack', 'f1'], ['attack', 'f1'], ['brace', 'f1']]);
  expect(issues).toEqual([]);
});

test('Mira (archer) volleys every enemy by tapping any of them, and the SPD queue shows the hindered foe last', async ({ page }, info) => {
  const roster = { deployed: ['guardian', 'tracer', 'mira', 'healer'], reserve: [] as string[] };
  const members = Object.fromEntries(roster.deployed.map(id => [id, { stars: 1, shards: 0 }]));
  const run = { ...newExpedition(map, encounterById, 32, { roster, members }, true) }; reveal(run, map);
  run.battle = { kind: 'random', encounterId: 'veil-siege', entry: { ...run.hp }, commands: [] };
  const profile = { ...newProfile(map, 5), tutorialDone: true, commander, company: ['guardian', 'tracer', 'weaver', 'healer', 'mira'], members: { ...newProfile(map, 5).members, mira: { stars: 1, shards: 0 } }, party: roster };
  await seed(page, run, profile);
  const issues: string[] = []; page.on('pageerror', e => issues.push(e.message));
  await page.goto('./'); await page.locator('#continue').click(); await page.locator('#start').click();
  await page.locator('#action-attack').click();await page.locator('#skill-details').click(); await page.locator('[data-ui=skill-close]').click(); await page.locator('#target-f1').click(); await finishPlayback(page);
  await expect(page.locator('#hero-mira')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#action-hinder').click();await page.locator('#skill-details').click(); await expect(page.locator('#skill-popover')).toContainText('ท้ายสุดในรอบถัดไป');
  await page.locator('[data-ui=skill-close]').click(); await page.locator('#target-b1').click(); await finishPlayback(page);
  // The next eight turns (rest of round 1, then round 2) no longer include the Raider: it acts last in round 2.
  const order = await page.locator('.turn-slot').evaluateAll(els => els.map(e => (e as HTMLElement).dataset.actor));
  expect(order).toEqual(['guardian', 'f1', 'healer', 'tracer', 'mira', 'guardian', 'f1', 'healer']);
  await page.screenshot({ path: info.outputPath('mira-hinder.png') });
  expect((await saved(page)).battle!.commands.map(c => c.action)).toEqual(['attack', 'hinder']);
  expect(issues).toEqual([]);
});

test('Toma (alchemist) hastes an ally by tapping them; an ally still to act this round acts right after her (save v40)', async ({ page }, info) => {
  const roster = { deployed: ['guardian', 'tracer', 'toma', 'healer'], reserve: [] as string[] };
  const members = Object.fromEntries(roster.deployed.map(id => [id, { stars: 1, shards: 0 }]));
  const run = { ...newExpedition(map, encounterById, 33, { roster, members }, true) }; reveal(run, map);
  run.battle = { kind: 'random', encounterId: 'veil-siege', entry: { ...run.hp }, commands: [] };
  const profile = { ...newProfile(map, 5), tutorialDone: true, commander, company: ['guardian', 'tracer', 'weaver', 'healer', 'toma'], members: { ...newProfile(map, 5).members, toma: { stars: 1, shards: 0 } }, party: roster };
  await seed(page, run, profile);
  const issues: string[] = []; page.on('pageerror', e => issues.push(e.message));
  await page.goto('./'); await page.locator('#continue').click(); await page.locator('#start').click();
  await page.locator('#action-attack').click();await page.locator('#skill-details').click(); await page.locator('[data-ui=skill-close]').click(); await page.locator('#target-f1').click(); await finishPlayback(page);
  await expect(page.locator('#hero-toma')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#action-haste').click();await page.locator('#skill-details').click(); await expect(page.locator('#skill-popover')).toContainText('ลงมือก่อนทุกคน');
  await page.locator('[data-ui=skill-close]').click(); await page.locator('#target-healer').click(); await finishPlayback(page);
  // Seren had still to act this round: she moves up and acts next, before Aegis and the Brute (order only).
  await expect(page.locator('#hero-healer')).toHaveAttribute('aria-pressed', 'true');
  const order = await page.locator('.turn-slot').evaluateAll(els => els.map(e => (e as HTMLElement).dataset.actor));
  expect(order.slice(0, 3)).toEqual(['healer', 'guardian', 'f1']);
  await page.screenshot({ path: info.outputPath('toma-haste.png') });
  expect((await saved(page)).battle!.commands.map(c => c.action)).toEqual(['attack', 'haste']);
  expect(issues).toEqual([]);
});

test('Sefa (scout) steps aside: the announced slash at her misses and the intent panel says so', async ({ page }, info) => {
  // Two full battle playbacks; under a loaded full run this scenario has exceeded the 45 s default with a correct state on screen.
  test.slow();
  const roster = { deployed: ['tracer', 'sefa', 'weaver', 'healer'], reserve: [] as string[] };
  const members = Object.fromEntries(roster.deployed.map(id => [id, { stars: 1, shards: 0 }]));
  const run = { ...newExpedition(map, encounterById, 34, { roster, members }, true) }; reveal(run, map);
  run.battle = { kind: 'random', encounterId: 'veil-siege', entry: { ...run.hp }, commands: [] };
  const profile = { ...newProfile(map, 5), tutorialDone: true, commander, company: ['guardian', 'tracer', 'weaver', 'healer', 'sefa'], members: { ...newProfile(map, 5).members, sefa: { stars: 1, shards: 0 } }, party: roster };
  await seed(page, run, profile);
  const issues: string[] = []; page.on('pageerror', e => issues.push(e.message));
  await page.goto('./'); await page.locator('#continue').click(); await page.locator('#start').click();
  await page.locator('#action-attack').click();await page.locator('#skill-details').click(); await page.locator('[data-ui=skill-close]').click(); await page.locator('#target-f1').click(); await finishPlayback(page);
  await expect(page.locator('#hero-sefa')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#hero-sefa .portrait img')).toHaveAttribute('src', /portraits_mercs_half\.webp\?v=[0-9a-f]{8}$/);
  await page.locator('#action-ambush').click();await page.locator('#skill-details').click(); await expect(page.locator('#skill-popover')).toContainText('ยังไม่ได้ลงมือในรอบนี้');
  await page.locator('#action-evade').click();await page.locator('#skill-details').click(); await expect(page.locator('#skill-popover')).toContainText('จะพลาดทั้งหมด');
  // Save v58: the shadow step hits a foe first, then dodges.
  await page.locator('[data-ui=skill-close]').click(); await page.locator('#target-f1').click();
  await expect(page.locator('#intent')).toContainText('การโจมตีนี้พลาด');
  await page.screenshot({ path: info.outputPath('sefa-dodge.png') });
  await finishPlayback(page);
  await expect(page.locator('#hero-sefa')).toContainText('54 / 54');
  expect((await saved(page)).battle!.commands.map(c => c.action)).toEqual(['attack', 'evade']);
  expect(issues).toEqual([]);
});

test('Brann (warden) challenges: the announced hit and the forecast turn to him, and it lands lighter', async ({ page }, info) => {
  const roster = { deployed: ['brann', 'tracer', 'weaver', 'healer'], reserve: [] as string[] };
  const members = Object.fromEntries(roster.deployed.map(id => [id, { stars: 1, shards: 0 }]));
  const run = { ...newExpedition(map, encounterById, 36, { roster, members }, true) }; reveal(run, map);
  run.battle = { kind: 'random', encounterId: 'veil-siege', entry: { ...run.hp }, commands: [] };
  const profile = { ...newProfile(map, 5), tutorialDone: true, commander, company: ['guardian', 'tracer', 'weaver', 'healer', 'brann'], members: { ...newProfile(map, 5).members, brann: { stars: 1, shards: 0 } }, party: roster };
  await seed(page, run, profile);
  const issues: string[] = []; page.on('pageerror', e => issues.push(e.message));
  await page.goto('./'); await page.locator('#continue').click(); await page.locator('#start').click();
  // R1: Lyra, then Eira (the Raider acts between them), then the Brute, then Brann.
  for (const hero of ['tracer', 'weaver']) {
    await expect(page.locator(`#hero-${hero}`)).toHaveAttribute('aria-pressed', 'true');
    await page.locator('#action-attack').click();await page.locator('#skill-details').click(); await page.locator('[data-ui=skill-close]').click(); await page.locator('#target-f1').click(); await finishPlayback(page);
  }
  await expect(page.locator('#hero-brann')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#hero-brann .portrait img')).toHaveAttribute('src', /portraits_mercs_half\.webp\?v=[0-9a-f]{8}$/);
  await page.locator('#action-taunt').click();await page.locator('#skill-details').click(); await expect(page.locator('#skill-popover')).toContainText('รับเบาลง 35%');
  await page.locator('[data-ui=skill-close]').click(); await page.locator('#target-brann').click(); await finishPlayback(page);
  await expect(page.locator('#intent h2')).toContainText('แบรนน์');
  await expect(page.locator('#hero-brann')).toContainText('ยั่วยุ');
  await page.screenshot({ path: info.outputPath('brann-taunt.png') });
  expect((await saved(page)).battle!.commands.map(c => c.action)).toEqual(['attack', 'attack', 'taunt']);
  expect(issues).toEqual([]);
});

test('Lio (bard) plays a song of valor: it stays on his card and the next ally hit is stronger', async ({ page }, info) => {
  const roster = { deployed: ['guardian', 'tracer', 'lio', 'healer'], reserve: [] as string[] };
  const members = Object.fromEntries(roster.deployed.map(id => [id, { stars: 1, shards: 0 }]));
  const run = { ...newExpedition(map, encounterById, 37, { roster, members }, true) }; reveal(run, map);
  run.battle = { kind: 'random', encounterId: 'veil-siege', entry: { ...run.hp }, commands: [] };
  const profile = { ...newProfile(map, 5), tutorialDone: true, commander, company: ['guardian', 'tracer', 'weaver', 'healer', 'lio'], members: { ...newProfile(map, 5).members, lio: { stars: 1, shards: 0 } }, party: roster };
  await seed(page, run, profile);
  const issues: string[] = []; page.on('pageerror', e => issues.push(e.message));
  await page.goto('./'); await page.locator('#continue').click(); await page.locator('#start').click();
  await page.locator('#action-attack').click();await page.locator('#skill-details').click(); await page.locator('[data-ui=skill-close]').click(); await page.locator('#target-f1').click(); await finishPlayback(page);
  await expect(page.locator('#hero-lio')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#hero-lio .portrait img')).toHaveAttribute('src', /portraits_mercs_half\.webp\?v=[0-9a-f]{8}$/);
  await page.locator('#action-mend').click();await page.locator('#skill-details').click(); await expect(page.locator('#skill-popover')).toContainText('เมื่อเริ่มแต่ละรอบใหม่');
  await page.locator('#action-valor').click();await page.locator('#skill-details').click(); await expect(page.locator('#skill-popover')).toContainText('+4');
  await page.locator('[data-ui=skill-close]').click(); await page.locator('#target-lio').click(); await finishPlayback(page);
  await expect(page.locator('#hero-lio')).toContainText('เพลงกล้า');
  // Aegis attacks for 10 + 4.
  await expect(page.locator('#hero-guardian')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#action-attack').click();await page.locator('#skill-details').click(); await page.locator('[data-ui=skill-close]').click(); await page.locator('#target-f1').click(); await finishPlayback(page);
  await page.screenshot({ path: info.outputPath('lio-valor.png') });
  const s = await saved(page); expect(s.battle!.commands.map(c => c.action)).toEqual(['attack', 'valor', 'attack']);
  await expect(page.locator('[data-enemy=f1]')).toContainText(`${200 - 16 - 14} / 200`);
  expect(issues).toEqual([]);
});

test('Lio strums an attack: the recorded lyre note and hand drum start, not their synth fallbacks', async ({ page }) => {
  const roster = { deployed: ['guardian', 'tracer', 'lio', 'healer'], reserve: [] as string[] };
  const members = Object.fromEntries(roster.deployed.map(id => [id, { stars: 1, shards: 0 }]));
  const run = { ...newExpedition(map, encounterById, 37, { roster, members }, true) }; reveal(run, map);
  run.battle = { kind: 'random', encounterId: 'veil-siege', entry: { ...run.hp }, commands: [] };
  const profile = { ...newProfile(map, 5), tutorialDone: true, commander, company: ['guardian', 'tracer', 'weaver', 'healer', 'lio'], members: { ...newProfile(map, 5).members, lio: { stars: 1, shards: 0 } }, party: roster };
  // Wind-up sounds need full motion; the suite defaults to reduced motion, which plays contact sounds only.
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await installSampleProbe(page); await seed(page, run, profile);
  const issues: string[] = []; page.on('pageerror', e => issues.push(e.message));
  await page.goto('./'); await page.locator('#continue').click(); await page.locator('#start').click(); await waitForSamples(page, ['rhythm-lead', 'rhythm-hit']);
  await page.locator('#action-attack').click(); await page.locator('#target-f1').click(); await finishPlayback(page);
  await expect(page.locator('#hero-lio')).toHaveAttribute('aria-pressed', 'true');
  // Let Lio's turn play out: a skip would cancel the scheduled release sound.
  await page.locator('#action-attack').click(); await page.locator('#target-f1').click();
  await expectStarted(page, 'rhythm-lead'); await expectStarted(page, 'rhythm-hit'); await finishPlayback(page);
  expect(issues).toEqual([]);
});

test('new Veil Frontier foes fight with their own art: Mycon and the elite Thorn Matriarch', async ({ page }, info) => {
  const run = { ...newExpedition(map, encounterById, 35, undefined, true) }; reveal(run, map);
  run.battle = { kind: 'random', encounterId: 'thicket-ambush', entry: { ...run.hp }, commands: [] };
  await seed(page, run, { ...newProfile(map, 5), tutorialDone: true, commander });
  const issues: string[] = []; page.on('pageerror', e => issues.push(e.message));
  await page.goto('./'); await page.locator('#continue').click(); await page.locator('#start').click();
  await expect(page.locator('[data-enemy=f1]')).toContainText('ราชินีหนาม'); await expect(page.locator('[data-enemy=b1]')).toContainText('เห็ดหมอผีกลวง');
  await expect(page.locator('[data-enemy=f1] .portrait img')).toHaveAttribute('src', /portraits_foes_half\.webp\?v=[0-9a-f]{8}$/);
  await expect(page.locator('[data-enemy=f1] .portrait')).toHaveAttribute('data-actor', 'foe_matriarch');
  await expect(page.locator('#intent')).toContainText('คำสาปสปอร์');
  await page.screenshot({ path: info.outputPath('foes-thicket.png') });
  expect(issues).toEqual([]);
});

test('losing every brought member fails the expedition: back to the lobby with half the ore', async ({ page }) => {
  const data = encounterById('veil-siege')!; const hp = { guardian: 6, tracer: 4, weaver: 3, healer: 2 };
  const camp = findTiles(map, 'camp')[1]!;
  let b = createBattle(data, { hp }); const commands = [];
  while (b.outcome === 'active') { const reach = (s: typeof b) => targetOptions(s, data, currentHeroId(s, data)!, 'attack').find(t => t.valid)!.id; const c = { beat: b.beat, heroId: currentHeroId(b, data)!, action: 'attack' as const, targetId: reach(b) }; const next = resolveCommand(b, data, c).state; if (next.outcome !== 'active') break; commands.push(c); b = next; }
  const last = { heroId: currentHeroId(b, data)!, targetId: targetOptions(b, data, currentHeroId(b, data)!, 'attack').find(t => t.valid)!.id };
  const state = base({ position: { x: camp.x - 1, y: camp.y }, camp, hp, resources: { ore: 11, gold: 0, ember: 2, shard: 1 }, battle: { kind: 'random', encounterId: data.id, entry: hp, commands } });
  await installSampleProbe(page);
  const issues = await open(page, state); await waitForSamples(page, ['defeat']);
  await page.locator('#action-attack').click();await page.locator('#skill-details').click(); await page.locator('[data-ui=skill-close]').click(); await page.locator(`#target-${last.targetId}`).click();
  await finishPlayback(page);
  await expect(page.locator('.result-card')).toContainText('แพ้แล้ว'); await expectStarted(page, 'defeat'); await expect(page.locator('#leave-battle')).toContainText('กลับค่าย');
  expect(await saved(page)).toBeNull(); expect((await savedProfile(page)).bank).toEqual({ ore: 5, gold: 0, shard: 0, dust: 0 });
  await page.locator('#leave-battle').click(); if (await page.locator('.battle-rewards').isVisible()) await page.locator('.battle-rewards > button').click();
  await expect(page.locator('#summary-title')).toContainText('ทีมล้มทั้งหมด'); await expect(page.locator('.summary-haul')).toContainText('+5');
  await page.locator('#summary-done').click();
  await expect(page.locator('#lobby-view')).toBeVisible(); await expect(page.locator('.lobby-result')).toContainText('ได้แร่ดาว 5');
  expect(issues).toEqual([]);
});

test('the boss blocks the gate; after its defeat the goal completes the expedition', async ({ page }, info) => {
  // A whole expedition end to end: about 21 s locally, past the 45 s default on a loaded CI shard (base Pages runs 2026-12-04).
  test.slow();
  await page.addInitScript(() => performance.setResourceTimingBufferSize(2000));
  const [boss] = findTiles(map, 'boss');
  // The rift seal (3B) is broken: two of its objectives are done.
  const issues = await open(page, base({ position: { x: boss!.x, y: boss!.y + 1 }, bossDefeated: false, elitesDefeated: ['scar-golem'], eventsDone: ['scar-rift'] }));
  const bossArt = page.locator('#world-view .boss-unit');
  await expect(bossArt).toBeVisible();
  await expect(bossArt).toHaveCSS('background-image', /\/assets\/art\/units\.webp\?v=[a-f0-9]+/);
  await page.locator('#move-up').click();
  await expect(page.locator('#encounter-kind')).toContainText('บอส');
  await expect(page.locator('#start')).toBeEnabled();
  await expect.poll(() => page.evaluate(() => [...new Set(performance.getEntriesByType('resource')
    .map(entry => entry.name).filter(url => /\/assets\/art\/units\.webp(\?|$)/.test(url)))])).toHaveLength(1);
  expect((await saved(page)).battle?.kind).toBe('boss');
  await page.reload(); await page.locator('#continue').click(); await expect(page.locator('#encounter-title')).toContainText('ผู้คุมรอยแยก');
  await page.evaluate(k => { const s = JSON.parse(localStorage.getItem(k)!); s.run.battle = null; s.run.bossDefeated = true; localStorage.setItem(k, JSON.stringify(s)); }, key);
  await page.reload(); await page.locator('#continue').click();
  for (let i = 0; i < 3; i++) await page.locator('#move-up').click();
  // 4F: the first clear plays Vargoth's answer, then the summary, then the lobby.
  await expect(page.locator('#story-view')).toBeVisible(); await expect(page.locator('#story-view')).toHaveAttribute('data-speaker', 'vargoth');
  for (let i = 0; i < 3; i++) await page.locator('#story-next').click();
  await expect(page.locator('#summary-title')).toContainText('สำเร็จการเดินทาง'); await reachable(page, '#summary-done');
  await page.screenshot({ path: info.outputPath('expedition-summary.png') });
  await page.locator('#summary-done').click(); await expect(page.locator('#summary-view')).toBeHidden();
  await expect(page.locator('#lobby-view')).toBeVisible(); await expect(page.locator('.lobby-result')).toContainText('สำเร็จการเดินทาง');
  expect(await saved(page)).toBeNull(); expect((await savedProfile(page)).completes).toBe(1);
  await reachable(page, '#lobby-depart'); await page.screenshot({ path: info.outputPath('expedition-complete.png') });
  expect(issues).toEqual([]);
});

test('a landmark that changes art grows in place: its ground anchor never leaves the tile', async ({ page }) => {
  const [boss] = findTiles(map, 'boss');
  const issues = await open(page, base({ position: { x: boss!.x, y: boss!.y + 1 }, bossDefeated: true, elitesDefeated: ['scar-golem'], eventsDone: ['scar-rift'] }));
  const pedestal = page.locator('#world-view .landmark[data-kind="boss"]');
  await expect(pedestal).toBeVisible(); await page.emulateMedia({ reducedMotion: 'no-preference' });
  // The gate-open replay used to swap the sprite's translate(-50%, -100%) for a bare scale, pushing the pedestal a tile
  // right and two down for the whole animation before it snapped back.
  const samples = await pedestal.evaluate(async el => {
    const anchor = () => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.bottom]; };
    const rest = anchor(); el.classList.add('lv-gate-open'); const playing = el.getAnimations().length; const during: number[][] = [];
    for (let i = 0; i < 6; i++) { await new Promise(r => setTimeout(r, 80)); during.push(anchor()); }
    return { rest, during, playing };
  });
  expect(samples.playing).toBe(1);
  for (const [x, y] of samples.during) { expect(Math.abs(x! - samples.rest[0]!)).toBeLessThan(1); expect(Math.abs(y! - samples.rest[1]!)).toBeLessThan(1); }
  expect(issues).toEqual([]);
});

test('a forced elite holds its one-tile gate: stepping in forces the fight and the gate opens once it falls', async ({ page }, info) => {
  const elite = map.elites.find(e => e.forced)!;
  const issues = await open(page, base({ position: { x: elite.x, y: elite.y + 1 } }));
  await expect(page.locator(`.elite-unit[data-elite="${elite.id}"]`)).toBeVisible();
  await expect(page.locator('.step-hint[data-dir=up]')).toHaveClass(/boss/);
  await page.screenshot({ path: info.outputPath('elite-gate.png') });
  // The optional meadow elite wears gold; the gate's elite wears coral.
  expect(await page.locator('.elite-unit[data-forced=false]').count()).toBe(map.elites.filter(e => !e.forced).length);
  await page.locator('#move-up').click();
  await expect(page.locator('#encounter-kind')).toContainText('อีลิท');
  const run = await saved(page); expect(run.battle).toMatchObject({ kind: 'elite', source: elite.id });
  await page.evaluate(k => { const s = JSON.parse(localStorage.getItem(k)!); s.run.battle = null; s.run.elitesDefeated = ['gate-thicket']; localStorage.setItem(k, JSON.stringify(s)); }, key);
  await page.reload(); await page.locator('#continue').click();
  await expect(page.locator(`.elite-unit[data-elite="${elite.id}"]`)).toBeHidden();
  await page.locator('#move-up').click(); await expect(page.locator('#world-view')).toBeVisible();
  expect((await saved(page)).position).toEqual({ x: elite.x, y: elite.y });
  expect(issues).toEqual([]);
});
test('an optional elite wears gold with a reward badge and announces its bonus when challenged', async ({ page }, info) => {
  const elite = map.elites.find(e => !e.forced)!;
  const issues = await open(page, base({ position: { x: elite.x, y: elite.y + 1 } }));
  await expect(page.locator(`.elite-unit[data-elite="${elite.id}"] .elite-reward`)).toBeVisible();
  await expect(page.locator('.elite-unit[data-forced=true] .elite-reward')).toHaveCount(0);
  await page.screenshot({ path: info.outputPath('elite-optional.png') });
  await page.locator('#move-up').click();
  await expect(page.locator('#world-message')).toContainText(`เหรียญทอง +${map.eventRules.optionalElite.gold}`);
  await expect(page.locator('#encounter-kind')).toContainText('อีลิท');
  expect(issues).toEqual([]);
});
test('rift shard: the boss stays sealed until 2 of 3 objectives; the goal list shows them; the mini-boss guards the scar', async ({ page }, info) => {
  const [boss] = findTiles(map, 'boss'); const golem = map.elites.find(e => e.mini)!;
  const issues = await open(page, base({ position: { x: boss!.x, y: boss!.y + 1 }, camp: findTiles(map, 'camp')[0]!, elitesDefeated: ['scar-golem'] }));
  await expect(page.locator('.step-hint[data-dir=up]')).toHaveClass(/sealed/);
  await page.locator('#move-up').click();
  await expect(page.locator('#world-message')).toContainText('ยังถูกผนึก'); await expect(page.locator('#world-message')).toContainText('1/2');
  expect((await saved(page)).battle).toBeNull(); expect((await saved(page)).position).toEqual({ x: boss!.x, y: boss!.y + 1 });
  await expect(page.locator('.objective-text')).toContainText('ทำลายผนึกรอยแยก 1/2');
  await page.locator('#objective-button').click();
  await expect(page.locator('#quest-golem')).toHaveClass(/done/); await expect(page.locator('#quest-chests')).toContainText('0/6'); await expect(page.locator('#quest-rift')).not.toHaveClass(/done/);
  await page.screenshot({ path: info.outputPath('rift-seal-goals.png') });
  await page.locator('[data-world=goals-close]').click();
  // The mini-boss: purple ring and a boss badge, announced as a mini-boss.
  await page.evaluate(([k, x, y]) => { const s = JSON.parse(localStorage.getItem(k as string)!); s.run.position = { x, y: (y as number) + 1 }; s.run.elitesDefeated = []; s.run.revealed = '1'.repeat(s.run.revealed.length); localStorage.setItem(k as string, JSON.stringify(s)); }, [key, golem.x, golem.y]);
  await page.reload(); await page.locator('#continue').click();
  await expect(page.locator(`.elite-unit[data-elite="${golem.id}"][data-mini]`)).toBeVisible();
  await page.screenshot({ path: info.outputPath('mini-boss.png') });
  await page.locator('#move-up').click();
  await expect(page.locator('#world-message')).toContainText('มินิบอส'); await expect(page.locator('#encounter-kind')).toContainText('อีลิท');
  expect((await saved(page)).battle).toMatchObject({ kind: 'elite', source: golem.id });
  expect(issues).toEqual([]);
});
test('puzzles: rune stones in order open the vault door, a boulder fills its pit, a cracked wall hides a pocket; saved v16', async ({ page }, info) => {
  // Five reloads restore the large map and its saved puzzle state on the production build.
  test.setTimeout(90000);
  const P = map.puzzles; const runes = P.runes[0]!; const [a, b, c] = runes.stones;
  const all = (st: ExpeditionState) => ({ ...st, revealed: '1'.repeat(st.revealed.length), repel: 10 });
  // Start one step east of the first stone; walk onto each stone in turn (teleporting between them through the save).
  const issues = await open(page, all(base({ position: { x: a!.x + 1, y: a!.y } })));
  await expect(page.locator(`.puzzle-door[data-door="${runes.id}"]`)).not.toHaveClass(/open/);
  await page.locator('#move-left').click(); await expect(page.locator('#world-message')).toContainText('1/3');
  await expect(page.locator(`.rune-stone[data-index="0"]`)).toHaveClass(/lit/);
  for (const stone of [b!, c!]) {
    await page.evaluate(([k, x, y]) => { const s = JSON.parse(localStorage.getItem(k as string)!); s.run.position = { x: (x as number) + 1, y }; localStorage.setItem(k as string, JSON.stringify(s)); }, [key, stone.x, stone.y]);
    await page.reload(); await page.locator('#continue').click(); await page.locator('#move-left').click();
  }
  await expect(page.locator('#world-message')).toContainText('ประตูหินเปิด'); await expect(page.locator(`.puzzle-door[data-door="${runes.id}"]`)).toHaveClass(/open/);
  let raw = await page.evaluate(k => JSON.parse(localStorage.getItem(k)!), key);
  expect(raw.version).toBe(78); expect(raw.run.solved).toContain(runes.id);
  // Walk through the door to the vault chest.
  await page.evaluate(([k, x, y]) => { const s = JSON.parse(localStorage.getItem(k as string)!); s.run.position = { x: (x as number) - 1, y }; localStorage.setItem(k as string, JSON.stringify(s)); }, [key, runes.door.x, runes.door.y]);
  await page.reload(); await page.locator('#continue').click();
  await page.screenshot({ path: info.outputPath('puzzle-runes-open.png') });
  for (let i = 0; i < 3; i++) await page.locator('#move-right').click();
  await expect(page.locator('#rest')).toBeEnabled(); expect((await saved(page)).position).toEqual({ x: runes.door.x + 2, y: runes.door.y });
  // Boulder and pit.
  const bo = P.boulders[0]!;
  await page.evaluate(([k, x, y]) => { const s = JSON.parse(localStorage.getItem(k as string)!); s.run.position = { x: (x as number) - 1, y }; localStorage.setItem(k as string, JSON.stringify(s)); }, [key, bo.at.x, bo.at.y]);
  await page.reload(); await page.locator('#continue').click();
  await expect(page.locator('.pit')).toBeVisible(); await page.screenshot({ path: info.outputPath('puzzle-boulder.png') });
  await page.locator('#move-right').click(); await expect(page.locator('#world-message')).toContainText('ผลักหินลงหลุม');
  await expect(page.locator('.pit')).toHaveClass(/filled/); await expect(page.locator('.boulder')).toBeHidden();
  // Secret wall: no hint before it is found, then walk through.
  const sec = P.secrets[0]!;
  await page.evaluate(([k, x, y]) => { const s = JSON.parse(localStorage.getItem(k as string)!); s.run.position = { x: (x as number) + 1, y }; localStorage.setItem(k as string, JSON.stringify(s)); }, [key, sec.x, sec.y]);
  await page.reload(); await page.locator('#continue').click();
  await expect(page.locator('.step-hint[data-dir=left]')).toHaveCount(0);
  await page.locator('#move-left').click(); await expect(page.locator('#world-message')).toContainText('ทางลับ');
  await expect(page.locator(`.secret-wall[data-secret="${sec.id}"]`)).toHaveClass(/found/);
  raw = await page.evaluate(k => JSON.parse(localStorage.getItem(k)!), key);
  expect(raw.run.solved).toContain(bo.id); expect(raw.run.secrets).toEqual([sec.id]);
  expect(issues).toEqual([]);
});
test('map events: stepping on one opens its choices; the shrine heals with a wound, the merchant sells, saved v13', async ({ page }, info) => {
  const shrine = map.events.find(e => e.kind === 'shrine')!; const merchant = map.events.find(e => e.kind === 'merchant')!;
  const start = base({ position: { x: shrine.x, y: shrine.y + 1 } }); start.hp.guardian = 20;
  const issues = await open(page, start);
  await expect(page.locator(`.event-mark[data-event="${shrine.id}"]`)).toBeVisible();
  await page.locator('#move-up').click();
  await expect(page.locator('#event-dialog')).toBeVisible(); await expect(page.locator('#event-title')).toContainText('ศาลเก่า');
  await expect(page.locator('#event-offer')).toBeDisabled(); await expect(page.locator('#event-offer')).toContainText('แร่ดาวไม่พอ');
  await reachable(page, '#event-pray'); await page.screenshot({ path: info.outputPath('event-shrine.png') });
  // Closing leaves the choice open; the action button reopens it.
  await page.locator('[data-world=event-close]').click(); await expect(page.locator('#event-dialog')).toBeHidden();
  await expect(page.locator('#rest')).toBeEnabled(); await page.locator('#rest').click(); await expect(page.locator('#event-dialog')).toBeVisible();
  await page.locator('#event-pray').click(); await expect(page.locator('#event-dialog')).toBeHidden();
  await expect(page.locator('#world-message')).toContainText('ศาลประทานพร');
  let raw = await page.evaluate(k => JSON.parse(localStorage.getItem(k)!), key);
  expect(raw.version).toBe(78); expect(raw.run.eventsDone).toEqual([shrine.id]); expect(raw.run.members.guardian.wound).toBe(5); expect(raw.run.hp.guardian).toBeGreaterThan(20);
  await expect(page.locator(`.event-mark[data-event="${shrine.id}"]`)).toBeHidden();
  // The merchant stays open between trades.
  await page.evaluate(([k, x, y]) => { const s = JSON.parse(localStorage.getItem(k as string)!); s.run.position = { x, y: (y as number) + 1 }; s.run.resources.ore = 24; localStorage.setItem(k as string, JSON.stringify(s)); }, [key, merchant.x, merchant.y]);
  await page.reload(); await page.locator('#continue').click();
  await page.locator('#move-up').click(); await expect(page.locator('#event-dialog')).toBeVisible();
  await page.locator('#event-buy-salve').click(); await expect(page.locator('#event-dialog')).toBeVisible();
  await page.locator('#event-buy-salve').click(); await expect(page.locator('#event-buy-tonic')).toBeDisabled();
  raw = await page.evaluate(k => JSON.parse(localStorage.getItem(k)!), key);
  expect(raw.run.potions.salve).toBe(2); expect(raw.run.resources.ore).toBe(24 - 2 * map.eventRules.merchant.salve); expect(raw.run.eventsDone).toEqual([shrine.id]);
  await page.screenshot({ path: info.outputPath('event-merchant.png') });
  expect(issues).toEqual([]);
});
test('starting a new game from the title requires confirmation and resets the company', async ({ page }) => {
  const issues = await open(page, base({ steps: 9 }));
  await page.reload(); await expect(page.locator('#continue')).toContainText('เดินทางต่อ');
  await openTitleSetup(page);
  await page.locator('#new-game').click(); await expect(page.locator('#new-game')).toContainText('ยืนยัน'); expect((await saved(page)).steps).toBe(9);
  await page.keyboard.press('Escape'); await expect(page.locator('#title-setup-toggle')).toBeFocused();
  await openTitleSetup(page);
  await expect(page.locator('#new-game')).toHaveText('เริ่มเกมใหม่');
  await page.locator('#new-game').click();
  await page.locator('#new-game').click(); await expect(page.locator('#commander-view')).toBeVisible();
  // Backing out keeps the old save; confirming a commander replaces it.
  await page.locator('[data-cmd=back]').click(); expect((await saved(page)).steps).toBe(9);
  await openTitleSetup(page);
  await page.locator('#new-game').click(); await page.locator('#new-game').click();
  await page.locator('#commander-name').fill('ผู้กองใหม่'); await page.locator('#commander-create').click();
  // The new company starts with the prologue and its first battle.
  await expect(page.locator('#story-view')).toBeVisible(); await expect(page.locator('.story-text')).toContainText('ผู้กองใหม่');
  expect((await saved(page)).battle?.kind).toBe('tutorial'); expect((await saved(page)).steps).toBe(0); expect((await savedProfile(page)).expeditions).toBe(0);
  expect(issues).toEqual([]);
});

const viewports = [{ width: 320, height: 568 }, { width: 360, height: 640 }, { width: 375, height: 812 }, { width: 390, height: 844 }, { width: 414, height: 896 }, { width: 430, height: 932 }, { width: 480, height: 900 }, { width: 768, height: 1024 }, { width: 1024, height: 768 }, { width: 1366, height: 768 }, { width: 1920, height: 1080 }];
for (const viewport of viewports) {
  test(`world ${viewport.width}x${viewport.height}: full-bleed map, floating HUD and open walking targets without scroll`, async ({ browser }, info) => {
    const context = await browser.newContext({ viewport, hasTouch: viewport.width < 900, reducedMotion: 'reduce' }); const page = await context.newPage();
    const camp = findTiles(map, 'camp')[1]!;
    // A full pack (three-digit resources, potions and found gear) is the widest the bag capsule gets.
    const issues = await open(page, base({ position: camp, hp: { guardian: 50, tracer: 0, weaver: 10, healer: 46 }, resources: { ore: 128, gold: 96, ember: 3, shard: 12 },
      potions: { salve: 3, tonic: 2, repel: 1, calm: 0 }, found: [{ uid: 0, slot: 'head', rarity: 0, level: 3, affixes: [] }, { uid: 0, slot: 'boots', rarity: 0, level: 3, affixes: [] }] }));
    expect(await page.evaluate(() => ({ x: scrollX, y: scrollY, overflow: document.documentElement.scrollHeight > innerHeight || document.documentElement.scrollWidth > innerWidth }))).toEqual({ x: 0, y: 0, overflow: false });
    // The map fills the portrait game frame, including on a wider desktop viewport.
    expect(await page.locator('#map-viewport').boundingBox()).toEqual(await page.locator('#app').boundingBox());
    for (const s of ['#move-up', '#move-down', '#move-left', '#move-right', '#rest', '#world-info-button', '#objective-button', '#world-team', '#world-pack']) await reachable(page, s);
    const overlap = await page.evaluate(() => { const a = document.querySelector('#objective-button')!.getBoundingClientRect(), b = document.querySelector('#world-pack')!.getBoundingClientRect(); return a.right > b.left && a.left < b.right && a.bottom > b.top && a.top < b.bottom; });
    expect(overlap).toBe(false);
    await expect(page.locator('#rest')).toContainText('พัก'); await expect(page.locator('#rest')).toBeEnabled();
    // Every legal neighbour hint is tappable at its centre (not covered by HUD) and >=44px.
    const hints = page.locator('.step-hint');
    expect(await hints.count()).toBeGreaterThan(0);
    for (const hint of await hints.all()) expect(await hint.evaluate(el => { const r = el.getBoundingClientRect(); return r.width >= 44 && r.height >= 44 && r.top >= 0 && r.bottom <= innerHeight && el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); })).toBe(true);
    const token = (await page.locator('#party-token').boundingBox())!;
    expect(token.y).toBeGreaterThan(0); expect(token.y + token.height).toBeLessThan(viewport.height);
    for (const id of ['guardian', 'tracer', 'weaver', 'healer']) await expect(page.locator(`#world-hero-${id}`)).toBeInViewport({ ratio: 1 });
    await expect(page.locator('#world-hero-tracer')).toContainText('ล้มแล้ว'); await expect(page.locator('#world-hero-weaver')).toHaveClass(/critical/);
    // Thai text in the capsules is not clipped vertically.
    for (const sel of ['#zone-name', '#world-hero-guardian b', '.objective-text']) expect(await page.locator(sel).evaluate(el => el.scrollHeight <= el.clientHeight + 1)).toBe(true);
    await page.screenshot({ path: info.outputPath('world.png') });
    await page.locator('#objective-button').click(); await expect(page.locator('#world-goals')).toBeVisible(); await expect(page.locator('#world-goals .goal-list:not(.seal-list) li')).toHaveCount(5); await expect(page.locator('#world-goals .seal-list li')).toHaveCount(3);
    await reachable(page, '[data-world=goals-close]'); await page.screenshot({ path: info.outputPath('goals.png') }); await page.keyboard.press('Escape');
    // The camp sheet fits without page scrolling and keeps >=44px controls.
    await page.locator('#rest').click(); await expect(page.locator('#camp-dialog')).toBeVisible();
    for (const sel of ['#camp-rest', '#camp-revive-tracer', '[data-world=camp-close]', '#camp-tab-team']) await reachable(page, sel);
    expect(await page.evaluate(() => document.documentElement.scrollHeight > innerHeight)).toBe(false);
    await page.screenshot({ path: info.outputPath('camp.png') });
    await page.locator('#camp-tab-team').click();
    for (const id of ['guardian', 'tracer', 'weaver', 'healer']) { await page.locator(`#team-${id}`).scrollIntoViewIfNeeded(); await reachable(page, `#team-${id}`); }
    expect(await page.evaluate(() => document.documentElement.scrollHeight > innerHeight)).toBe(false);
    await page.locator('#withdraw').scrollIntoViewIfNeeded(); await reachable(page, '#withdraw');
    await page.screenshot({ path: info.outputPath('team.png') }); await page.keyboard.press('Escape');
    expect(issues).toEqual([]); await context.close();
  });
}

test('home → create commander → prologue: the name is required, crest and colour are chosen and saved', async ({ page }, info) => {
  const issues: string[] = []; page.on('pageerror', e => issues.push(e.message));
  await page.goto('./'); await page.locator('#new-game').click();
  await expect(page.locator('#commander-view')).toBeVisible(); await expect(page.locator('#commander-name')).toBeFocused();
  await page.locator('#commander-create').click();
  await expect(page.locator('#commander-name')).toHaveAttribute('aria-invalid', 'true'); await expect(page.locator('#commander-view')).toBeVisible();
  expect(await page.evaluate(k => localStorage.getItem(k), key)).toBeNull();
  await page.locator('#commander-name').fill('ผู้กอง อารี'); await page.locator('#crest-diamond').click(); await page.locator('#color-violet').click();
  await expect(page.locator('#commander-camp')).toHaveCount(0);
  await expect(page.locator('#commander-preview-name')).toHaveText('ผู้กอง อารี'); await page.screenshot({ path: info.outputPath('commander.png') });
  await page.locator('#commander-name').press('Enter');
  await expect(page.locator('#story-view')).toBeVisible(); await expect(page.locator('.story-text')).toContainText('ผู้กอง อารี');
  expect((await savedProfile(page)).commander).toEqual({ name: 'ผู้กอง อารี', crest: 'diamond', color: 'violet', camp: 'ผู้กอง อารี' });
  // A reload during the prologue resumes straight into the saved first battle.
  await page.reload(); await page.locator('#continue').click(); await expect(page.locator('#battle-view')).not.toHaveClass(/view-off/); await expect(page.locator('#encounter-kind')).toContainText('ศึกแรก');
  expect(issues).toEqual([]);
});

for (const viewport of viewports) {
  test(`commander ${viewport.width}x${viewport.height}: creation fits without page scroll`, async ({ browser }, info) => {
    const context = await browser.newContext({ viewport, hasTouch: viewport.width < 900, reducedMotion: 'reduce' }); const page = await context.newPage();
    await page.goto('./'); await page.locator('#new-game').click(); await expect(page.locator('#commander-view')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollHeight > innerHeight || document.documentElement.scrollWidth > innerWidth)).toBe(false);
    for (const sel of ['#commander-name', ...['star','guard','flag','bolt','heal','mark','moon','sun','mountain','diamond'].map(id => '#crest-' + id), '#color-gold', '#color-rose', '#commander-create']) { await reachable(page, sel); }
    expect(await page.locator('.commander-panel').evaluate(el => el.scrollHeight > el.clientHeight)).toBe(false);
    await page.screenshot({ path: info.outputPath('commander.png') }); await context.close();
  });
  test(`lobby ${viewport.width}x${viewport.height}: team, hire and depart fit without page scroll`, async ({ browser }, info) => {
    const context = await browser.newContext({ viewport, hasTouch: viewport.width < 900, reducedMotion: 'reduce' }); const page = await context.newPage();
    await seed(page, null, { ...newProfile(map, 5), tutorialDone: true, commander, bank: { ore: 45, gold: 0, shard: 1, dust: 0 } });
    const issues: string[] = []; page.on('pageerror', e => issues.push(e.message));
    await page.goto('./'); await page.locator('#continue').click(); await expect(page.locator('#lobby-view')).toBeVisible();
    const noScroll = () => page.evaluate(() => document.documentElement.scrollHeight > innerHeight || document.documentElement.scrollWidth > innerWidth);
    expect(await noScroll()).toBe(false);
    for (const sel of ['#lobby-depart', '#lobby-tab-team', '#lobby-tab-hire']) { await page.locator(sel).scrollIntoViewIfNeeded(); await reachable(page, sel); }
    // The team sheet leaves HUD navigation reachable; hire retains its full portrait sheet.
    // The panel scrolls internally, while the page and the portrait game frame stay fixed.
    const frame = (await page.locator('#app').boundingBox())!; const full = frame.width <= 760 && frame.height > frame.width;
    await page.locator('#lobby-tab-team').click(); for (const sel of ['#lobby-member-guardian', ...(full ? ['[data-lobby=close]'] : ['#lobby-depart'])]) { await page.locator(sel).scrollIntoViewIfNeeded(); await reachable(page, sel); }
    if (full) {
      const box = (await page.locator('#lobby-sheet').boundingBox())!;
      expect(box.width).toBe(frame.width); expect(box.x).toBe(frame.x); expect(box.y).toBe(frame.y);
      expect(box.y+box.height).toBeLessThanOrEqual((await page.locator('.lobby-menu').boundingBox())!.y);
      await expect(page.locator('.lobby-menu')).toBeVisible();
    }
    await page.screenshot({ path: info.outputPath('lobby.png') });
    // The panel scrolls inside itself on short screens; the page never does.
    if (full) await page.locator('[data-lobby=close]').click();
    await page.locator('#lobby-tab-hire').click(); for (const sel of ['#hire-0', '#hire-1', '#hire-2']) { await page.locator(sel).scrollIntoViewIfNeeded(); await reachable(page, sel); }
    expect(await noScroll()).toBe(false); await page.screenshot({ path: info.outputPath('lobby-hire.png') });
    expect(issues).toEqual([]); await context.close();
  });
}

test('map bag (2026-10-17): wear a find away from camp, take it off, read a member\'s details and bench a member; saved v20', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const epic: Item = { uid: 0, slot: 'body', rarity: 3, level: 4, affixes: affixPool(map.equipment, 'body').slice(0, 3) };
  const bow: Item = { uid: 0, slot: 'weapon', hero: 'tracer', rarity: 0, level: 2, affixes: [] };
  const start = startOf(map);
  const issues = await open(page, base({ found: [epic, bow], position: { x: start.x - 1, y: start.y } }));
  await page.locator('#world-pack').click(); await expect(page.locator('#pack-dialog')).toBeVisible();
  await expect(page.locator('#bag-tab-items')).toHaveAttribute('aria-selected', 'true');
  for (const sel of ['#bag-tab-items', '#bag-tab-gear', '[data-world=pack-close]']) await reachable(page, sel);
  await page.locator('#bag-tab-gear').click(); await page.locator('#bag-member-guardian').click();
  // The bag is a tile grid (A7): picking a tile opens its card in a popup with the wear action.
  await page.locator('#pick-found-1').click(); await expect(page.locator('#wear-found-1')).toBeDisabled(); await expect(page.locator('#wear-found-1')).toContainText('คนอื่นใช้'); await page.keyboard.press('Escape');
  await page.locator('#pick-found-0').click(); await page.locator('#wear-found-0').click();
  await expect.poll(async () => (await saved(page)).members.guardian?.gear?.body?.rarity).toBe(3);
  expect((await saved(page)).found).toEqual([bow]);
  await expect(page.locator('#bag-slot-body')).toHaveAttribute('data-rarity', '3');
  await page.screenshot({ path: info.outputPath('bag-gear.png') });
  // Taking it off puts the find back; the tracer can wear the bow.
  await page.locator('#bag-slot-body').click(); await page.locator('#bag-takeoff').click();
  await expect.poll(async () => (await saved(page)).found.length).toBe(2); expect((await saved(page)).members.guardian?.gear).toBeUndefined();
  await closeTalentDetails(page);await page.locator('#character-member-tracer').click(); await page.locator('#bag-slot-weapon').click();
  await expect(page.locator('.gear-bag [data-world=bag-pick]')).toHaveCount(1); await page.locator('.gear-bag [data-world=bag-pick]').click();
  await expect(page.locator('[data-world=bag-wear]')).toHaveCount(1);
  await page.locator('[data-world=bag-wear][data-key^="found:"]').first().click();
  await expect.poll(async () => (await saved(page)).members.tracer?.gear?.weapon?.hero).toBe('tracer');
  // Team tab: tapping a member shows their details; tapping an empty reserve seat benches them, away from any camp.
  await page.keyboard.press('Escape'); await expect(page.locator('#pack-dialog')).toBeVisible();
  await page.locator('[data-world=pack-close]').click(); await page.locator('#world-team').click(); await page.locator('#map-team-healer').click();
  await page.locator('#map-team-gear-of').click(); await closeTalentDetails(page);await page.locator('#character-tab-skills').click();
  await expect(page.locator('#character-content .hire-skills li').first()).toBeVisible();
  await page.keyboard.press('Escape'); await expect(page.locator('#team-dialog')).toBeVisible();
  await page.screenshot({ path: info.outputPath('map-team.png') });
  await page.locator('#map-team-content .team-card.empty.target[data-side=reserve]').first().click();
  await expect.poll(async () => (await saved(page)).roster).toEqual({ deployed: ['guardian', 'tracer', 'weaver'], reserve: ['healer'] });
  expect(await page.evaluate(k => JSON.parse(localStorage.getItem(k)!).version, key)).toBe(78);
  expect(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight)).toBe(true);
  expect(issues).toEqual([]);
});

test('map props (ART-WORLD-PROPS-002): herbs and events are painted props; the event badge sits in the clear top band', async ({ page }, info) => {
  const herb = map.herbs[0]!; const ev = map.events.find(e => e.kind === 'merchant')!;
  const state = base({ position: { x: herb.x, y: herb.y + 1 } }); state.revealed = '1'.repeat(state.revealed.length);
  const issues = await open(page, state);
  for (const sel of [`.herb[data-herb="${herb.id}"] b.map-prop`, `.herb[data-herb="${herb.id}"] .herb-glow`, `.event-mark[data-event="${ev.id}"] .map-prop`])
    expect(await page.locator(sel).evaluate(el => getComputedStyle(el).backgroundImage)).toContain('map_props');
  const mark = (await page.locator(`.event-mark[data-event="${ev.id}"]`).boundingBox())!; const badge = (await page.locator(`.event-mark[data-event="${ev.id}"] i`).boundingBox())!;
  expect(badge.y + badge.height).toBeLessThan(mark.y + mark.height * .4);
  await page.locator(`.herb[data-herb="${herb.id}"]`).scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath('map-props.png') });
  expect(issues).toEqual([]);
});

test('normal motion: the pulsing step markers stay centred on their tiles (iPhone report)', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: 'no-preference' }); const page = await context.newPage();
  const issues = await open(page, newExpedition(map, encounterById, 3));
  const hints = page.locator('.step-hint'); expect(await hints.count()).toBeGreaterThan(1);
  // The marker drawn by ::before must share its tile's centre while the pulse animation runs.
  for (const hint of await hints.all()) {
    const off = await hint.evaluate(el => {
      const r = el.getBoundingClientRect(), cs = getComputedStyle(el, '::before');
      const m = new DOMMatrix(cs.transform === 'none' ? undefined : cs.transform);
      const cx = r.left + parseFloat(cs.left) + parseFloat(cs.marginLeft) + parseFloat(cs.width) / 2 + m.e;
      const cy = r.top + parseFloat(cs.top) + parseFloat(cs.marginTop) + parseFloat(cs.height) / 2 + m.f;
      return { animated: cs.animationName, dx: Math.abs(cx - (r.left + r.width / 2)), dy: Math.abs(cy - (r.top + r.height / 2)) };
    });
    expect(off.animated).toBe('veil-hint'); expect(off.dx).toBeLessThan(1); expect(off.dy).toBeLessThan(1);
  }
  expect(issues).toEqual([]); await context.close();
});

test('normal motion: hop, danger meter and veil-shatter encounter finish within the 800 ms budget', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: 'no-preference' }); const page = await context.newPage();
  const state = newExpedition(map, encounterById, 11);
  let probe = state; let steps = 0;
  while (!probe.battle) { probe = move(probe, map, steps % 2 ? 'right' : 'left').state; steps++; }
  const issues = await open(page, state);
  for (let i = 0; i < steps - 1; i++) { await page.locator(i % 2 ? '#move-right' : '#move-left').click(); await page.waitForTimeout(200); }
  const started = Date.now();
  await page.locator((steps - 1) % 2 ? '#move-right' : '#move-left').click();
  await expect(page.locator('.lv-veil-shatter')).toHaveCount(1);
  await expect(page.locator('#battle-view')).not.toHaveClass(/view-off/);
  expect(Date.now() - started).toBeLessThan(1500);
  expect((await saved(page)).battle?.kind).toBe('tutorial');
  expect(issues).toEqual([]); await context.close();
});

// Phone portrait is played one-handed: the D-pad is bottom-centre and the contextual action
// takes its centre cell in the same portrait frame on every supported device.
test('phone portrait centres the D-pad with the action in its middle for one-handed play', async ({ browser }) => {
  for (const [width, height, portrait] of [[390, 844, true], [320, 568, true], [480, 900, true]] as const) {
    const context = await browser.newContext({ viewport: { width, height }, hasTouch: true }); const page = await context.newPage();
    const issues = await open(page, newExpedition(map, encounterById, 11)); await expect(page.locator('#move-up')).toBeVisible();
    const box = async (sel: string) => (await page.locator(sel).boundingBox())!;
    const [up, left, right, down, act] = await Promise.all(['#move-up', '#move-left', '#move-right', '#move-down', '#rest'].map(box));
    for (const b of [up, left, right, down, act]) { expect(b!.width).toBeGreaterThanOrEqual(44); expect(b!.height).toBeGreaterThanOrEqual(44); }
    const cx = (b: { x: number; width: number }) => b.x + b.width / 2, cy = (b: { y: number; height: number }) => b.y + b.height / 2;
    if (portrait) {
      expect(Math.abs(cx(up!) - width / 2)).toBeLessThanOrEqual(1);
      expect(Math.abs(cx(act!) - cx(up!))).toBeLessThanOrEqual(1); expect(Math.abs(cy(act!) - cy(left!))).toBeLessThanOrEqual(1);
      expect(act!.y).toBeGreaterThanOrEqual(up!.y + up!.height); expect(act!.y + act!.height).toBeLessThanOrEqual(down!.y);
      expect(down!.y + down!.height).toBeLessThanOrEqual(height);
    } else {
      expect(cx(up!)).toBeLessThan(width / 3); expect(cx(act!)).toBeGreaterThan(width * 2 / 3);
    }
    expect(issues).toEqual([]); await context.close();
  }
});

test('lobby member panel shows the ★3 skill a migrated company keeps and the tree passive still to unlock', async ({ page }, info) => {
  // Big trees (A6, release A): an older ★3 duelist keeps finisher as a grant; keen eye is the tree's tier-4 node.
  const profile = { ...newProfile(map, 5), tutorialDone: true, commander }; profile.members.tracer = { stars: 3, shards: 0 };
  await seed(page, null, profile);
  await page.goto('./'); await page.locator('#continue').click();
  await page.locator('#lobby-tab-team').click(); await page.locator('#lobby-member-tracer').click();
  await page.locator('#lobby-skills-open').click();await closeTalentDetails(page);await page.locator('#camp-character-tab-skills').click();await page.locator('.skill-passives summary').click();
  await expect(page.locator('#camp-character-dialog .character-skills li[data-skill=finisher]')).toContainText('ปลิดชีพ');
  await expect(page.locator('#camp-character-dialog .character-passive')).toContainText('ตาเหยี่ยว');
  await expect(page.locator('#camp-character-dialog .character-passive')).toContainText('ยังล็อก · ปลดที่โหนด สายตาคม ชั้น 4');
  await page.screenshot({ path: info.outputPath('lobby-unlocks.png') });
});

test('lobby talent tree: its own sheet; spend points level by level, gates show, reset is free, the choice is saved', async ({ page }, info) => {
  // P04-03: the legacy seed counts two maps cleared, so Lv2 gives the three points this test spends (1 + 2).
  const profile = { ...newProfile(map, 5), tutorialDone: true, commander }; profile.members.guardian = { stars: 1, shards: 0}; profile.campXp = Math.max(profile.campXp, xpAt(2));
  await seed(page, null, profile);
  await page.goto('./'); await page.locator('#continue').click();
  await page.locator('#lobby-tab-team').click(); await page.locator('#lobby-member-guardian').click();
  await expect(page.locator('#lobby-tree-open')).toContainText('แต้มว่าง 3');
  await expect(page.locator('.talent-node')).toHaveCount(0);
  await page.locator('#lobby-tree-open').click();
  // The tree replaces the team sheet: no team cards, a back button and a member picker.
  await expect(page.locator('#camp-character-dialog')).toBeVisible();
  await expect(page.locator('#camp-character-tab-talents')).toHaveAttribute('aria-selected','true');
  await expect(page.locator('#camp-character-member-guardian')).toHaveAttribute('aria-pressed','true');
  // The Knight's big tree (A6): 3 branches × 4 tiers; tier 2 opens at Lv5.
  await expect(page.locator('.talent-node')).toHaveCount(21);
  await expect(page.locator('#camp-character-talent-a2i')).toHaveAttribute('data-state', 'locked'); await expect(page.locator('#camp-character-talent-a2i')).toHaveAttribute('aria-label', /เปิดที่ Lv5/);
  const learn = page.locator('#camp-character-talent-learn');
  await closeTalentDetails(page);await page.locator('#camp-character-talent-c1s').click(); await learn.click(); await expect(page.locator('#camp-character-talent-c1s')).toHaveAttribute('data-state', 'full');
  await closeTalentDetails(page);await page.locator('#camp-character-talent-a1').click(); await learn.click(); await learn.click();
  await expect(page.locator('#camp-character-talent-a1')).toContainText('2/2'); await expect(page.locator('.talent-points')).toContainText('แต้มเหลือ 0/3');
  // No points left: another node does nothing and says why.
  await closeTalentDetails(page);await page.locator('#camp-character-talent-b1').click(); await learn.click({ force: true }); await expect(page.locator('#camp-character-talent-b1')).toContainText('0/2'); await expect(learn).toHaveAttribute('aria-disabled', 'true');
  await expect(page.locator('#camp-character-talent-b1')).toHaveAttribute('aria-label', /แต้มไม่พอ/);
  // The new rally is in the battle loadout; switch to its own skill tab before changing the loadout.
  await closeTalentDetails(page);await page.locator('#camp-character-tab-skills').click();
  await expect(page.locator('#camp-character-loadout-rally')).toHaveAttribute('aria-pressed', 'true'); await page.locator('#camp-character-loadout-bash').click();
  await expect(page.locator('#camp-character-loadout-bash')).toHaveAttribute('aria-pressed', 'false');
  for (const b of await page.locator('#camp-character-dialog .skills-slots button, #camp-character-dialog .skill-card-action button').all()) expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await closeTalentDetails(page);await page.locator('#camp-character-tab-talents').click();
  for (const b of await page.locator('#camp-character-dialog .talent-node, #camp-character-talent-learn:visible, #camp-character-dialog .skills-slots button, #camp-character-dialog .skill-card-action button, #camp-character-reset, #camp-character-dialog .tree-member').all()) expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await page.screenshot({ path: info.outputPath('lobby-talents.png') });
  // Another member's tree from the picker.
  // P01: Lyra shares the camp level, so she has points of her own to spend.
  await closeTalentDetails(page);await page.locator('#camp-character-member-tracer').click(); await expect(page.locator('#camp-character-dialog .talent-tree')).toHaveAttribute('aria-label', /ไลรา/);
  await expect(page.locator('#camp-character-talent-a1')).toHaveAttribute('aria-label', /ลงได้ 1 แต้ม/);
  await closeTalentDetails(page);await page.locator('#camp-character-member-guardian').click();
  await page.setViewportSize({ width: 390, height: 844 }); await page.locator('#camp-character-talent-c4').scrollIntoViewIfNeeded();
  expect(await page.evaluate(() => document.scrollingElement!.scrollHeight <= innerHeight)).toBe(true);
  await page.screenshot({ path: info.outputPath('lobby-talents-phone.png') });
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('asterveil.fateweave.expedition.v1')!));
  expect(saved.version).toBe(78); expect(saved.profile.members.guardian.talents).toEqual({ c1s: 1, a1: 2 }); expect(saved.profile.members.guardian.loadout).toEqual(['guard', 'rally']);
  // Back to the team sheet: the card shows the new max HP.
  await closeTalentDetails(page);await page.locator('#camp-character-dialog [data-world=character-close]').click(); await expect(page.locator('#lobby-sheet-title')).toContainText('จัดทีม');
  await expect(page.locator('#lobby-member-guardian')).toContainText(`HP ${Math.round(76 * (100 + 3 + 10) / 100)}`);
  await page.locator('#lobby-tree-open').click(); const beforeReset=await page.evaluate(()=>localStorage.getItem('asterveil.fateweave.expedition.v1')); await page.locator('#camp-character-reset').click(); expect(await page.evaluate(()=>localStorage.getItem('asterveil.fateweave.expedition.v1'))).toBe(beforeReset); await page.locator('#camp-character-reset').click();
  await expect(page.locator('.talent-points')).toContainText('แต้มเหลือ 3/3');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('asterveil.fateweave.expedition.v1')!).profile.members.guardian.talents)).toBeUndefined();
  // Escape closes the tree sheet back to the camp.
  await page.keyboard.press('Escape'); await expect(page.locator('#camp-character-dialog')).not.toBeVisible(); await page.keyboard.press('Escape'); await expect(page.locator('#lobby-sheet')).toHaveCount(0);
});

test('lobby equipment: its own sheet; equip, class weapons, swap, unequip, salvage with confirmation; saved v9', async ({ page }, info) => {
  const items = [
    { uid: 1, slot: 'body', rarity: 2, level: 5, affixes: ['hp', 'armour'] },
    { uid: 2, slot: 'body', rarity: 0, level: 1, affixes: [] },
    { uid: 3, slot: 'weapon', rarity: 1, level: 3, hero: 'tracer', affixes: ['attack'] },
    { uid: 4, slot: 'charm', rarity: 4, level: 10, affixes: ['speed', 'support', 'luck'], special: 'laststand' },
  ];
  const profile = { ...newProfile(map, 5), tutorialDone: true, commander, items, nextItem: 5 } as Profile;
  await installSampleProbe(page);
  await seed(page, null, profile);
  await page.goto('./'); await page.locator('#continue').click(); await waitForSamples(page, ['equip', 'anvil']);
  await page.locator('#lobby-tab-team').click(); await page.locator('#lobby-member-guardian').click();
  await page.locator('#lobby-gear-open').click();
  await expect(page.locator('#camp-character-dialog')).toBeVisible(); await expect(page.locator('#camp-character-tab-gear')).toHaveAttribute('aria-selected','true');
  await expect(page.locator('.gear-slot')).toHaveCount(6); await expect(page.locator('.gear-bag li')).toHaveCount(4);
  // Another class's weapon cannot be worn.
  await page.locator('#camp-pick-owned-3').click(); await expect(page.locator('#camp-wear-owned-3')).toBeDisabled(); await expect(page.locator('#camp-wear-owned-3')).toContainText('คนอื่นใช้'); await page.keyboard.press('Escape');
  await page.locator('#camp-bag-slot-body').click(); await expect(page.locator('.gear-bag li')).toHaveCount(2);
  await page.locator('#camp-pick-owned-1').click(); await page.locator('#camp-wear-owned-1').click();
  await expect(page.locator('#camp-bag-slot-body')).toContainText('เกราะหายาก Lv5'); await expect(page.locator('.gear-bag li')).toHaveCount(1);
  // Equipping has its own cloth-and-buckle clip, not the battle guard cue.
  await expectStarted(page, 'equip'); expect(await page.locator('html').getAttribute('data-sfx')).toBe('equip');
  await expect(page.locator('.gear-stats')).toContainText(`เลือด ${76 + 15 + 8}`);
  // Swapping returns the old piece to the bag.
  await page.locator('#camp-pick-owned-2').click(); await page.locator('#camp-wear-owned-2').click(); await expect(page.locator('#camp-bag-slot-body')).toContainText('เกราะธรรมดา');
  await expect(page.locator('#camp-pick-owned-1')).toBeVisible();
  await page.locator('#camp-bag-takeoff').click(); await expect(page.locator('#camp-bag-slot-body')).toContainText('ว่าง');
  for (const b of await page.locator('#camp-character-dialog .gear-slot, #camp-character-dialog .item-card-actions button, #camp-character-dialog .bag-tile, #camp-character-dialog .ui-chip, #camp-character-dialog .tree-member').all()) expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await page.locator('#camp-bag-slot-body').click();
  await page.locator('#camp-pick-owned-4').click(); await page.locator('#camp-wear-owned-4').click(); await expect(page.locator('#camp-bag-slot-charm')).toContainText('เครื่องรางตำนาน');
  await page.screenshot({ path: info.outputPath('lobby-gear.png') });
  await closeTalentDetails(page);await page.locator('#camp-character-dialog [data-world=character-close]').click(); await page.keyboard.press('Escape'); await page.locator('#lobby-tab-gear').click();
  // Salvage stays in the camp inventory; a rare piece needs a second press.
  await page.locator('#salvage-1').click(); await expect(page.locator('#salvage-1')).toContainText('ยืนยันแยก');
  await page.locator('#salvage-1').click(); await expect(page.locator('#salvage-1')).toHaveCount(0); await expectStarted(page, 'anvil');
  await page.locator('#salvage-common').click(); await page.locator('#storage-confirm').click(); await expect(page.locator('#salvage-2')).toHaveCount(0);
  await expect(page.locator('.lobby-bank')).toHaveAttribute('aria-label', /ฝุ่นดาว 5/);
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.scrollingElement!.scrollHeight <= innerHeight)).toBe(true);
  await page.screenshot({ path: info.outputPath('lobby-gear-phone.png') });
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('asterveil.fateweave.expedition.v1')!));
  expect(saved.version).toBe(78); expect(saved.profile.members.guardian.gear.charm.uid).toBe(4); expect(saved.profile.items.map((i: { uid: number }) => i.uid)).toEqual([3]);
  expect(saved.profile.bank).toMatchObject({ ore: 7, dust: 5 });
});

test('lobby equipment sets: worn pieces light the 2- and 4-piece bonuses', async ({ page }, info) => {
  const piece = (uid: number, slot: string) => ({ uid, slot, rarity: 0, level: 1, affixes: [], set: 'dawn' });
  const profile = { ...newProfile(map, 5), tutorialDone: true, commander, items: [piece(4, 'boots')], nextItem: 5 } as Profile;
  profile.members.guardian = { stars: 1, shards: 0, gear: { head: piece(1, 'head'), body: piece(2, 'body'), gloves: piece(3, 'gloves') } } as Profile['members'][string];
  await seed(page, null, profile);
  await page.goto('./'); await page.locator('#continue').click();
  await page.locator('#lobby-tab-team').click(); await page.locator('#lobby-member-guardian').click(); await page.locator('#lobby-gear-open').click();
  await expect(page.locator('.gear-sets li')).toContainText('ชุดผู้พิทักษ์รุ่งอรุณ'); await expect(page.locator('.gear-sets li')).toContainText('3/4');
  await expect(page.locator('.gear-sets small.on')).toHaveCount(1);
  await expect(page.locator('.gear-bag li')).toContainText('ชุดผู้พิทักษ์รุ่งอรุณ');
  await page.locator('#camp-pick-owned-4').click(); await page.locator('#camp-wear-owned-4').click();
  await expect(page.locator('.gear-sets small.on')).toHaveCount(2); await expect(page.locator('.gear-sets li')).toContainText('เริ่มศึกพร้อมโล่ 12');
  await page.screenshot({ path: info.outputPath('lobby-sets.png') });
});

test('lobby forge: enhance, fuse and reroll from its own menu; saved v11', async ({ page }, info) => {
  const body = (uid: number, affixes: string[]) => ({ uid, slot: 'body', rarity: 1, level: 4, affixes });
  const profile = { ...newProfile(map, 5), tutorialDone: true, commander, bank: { ore: 100, gold: 0, shard: 10, dust: 20 },
    items: [body(1, ['hp']), body(2, ['armour']), body(3, ['resist'])], nextItem: 4, forge: 0 } as Profile;
  await seed(page, null, profile);
  await page.goto('./'); await page.locator('#continue').click();
  await page.locator('#lobby-tab-forge').click();
  await expect(page.locator('#lobby-sheet-title')).toContainText('เลือกงานโรงตีเหล็ก'); await chooseForgeTask(page,'enhance'); await expect(page.locator('.forge-pick')).toHaveCount(3);
  await page.locator('#forge-item-1').click();
  await expect(page.locator('#forge-cost')).toContainText('แร่ · ใช้ 4');
  await page.locator('#forge-enhance').click();
  await expect(page.locator('.forge-item-head')).toContainText('+1');
  await openForgeTools(page);await page.locator('#forge-mode-reroll').click();await page.locator('#forge-reroll-0').click();await page.locator('#forge-confirm').click();
  await expect(page.locator('#forge-success')).toContainText('สุ่มคุณสมบัติสำเร็จ');await page.locator('#forge-next-preview').click();await expect(page.locator('#forge-reroll-0')).toBeDisabled();await expect(page.locator('.forge-reason')).toContainText('เศษกลางไม่พอ');
  await openForgeTools(page);await page.locator('#forge-mode-fuse').click();await expect(page.locator('.forge-mats')).toContainText('จะทำลาย');
  await page.locator('#forge-fuse').click();await page.locator('#forge-confirm').click();
  await expect(page.locator('.forge-item-head')).toContainText('หายาก');await expect(page.locator('#forge-success')).toContainText('เลื่อนความหายากสำเร็จ');await page.locator('#forge-next-preview').click();
  await page.locator('#forge-change-item').click();await expect(page.locator('.forge-pick')).toHaveCount(1);
  for (const b of await page.locator('.forge-pick').all()) expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await page.screenshot({ path: info.outputPath('lobby-forge.png') });
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.scrollingElement!.scrollHeight <= innerHeight)).toBe(true);
  await page.screenshot({ path: info.outputPath('lobby-forge-phone.png') });
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('asterveil.fateweave.expedition.v1')!));
  expect(saved.version).toBe(78); expect(saved.profile.items).toHaveLength(1); expect(saved.profile.items[0]).toMatchObject({ uid: 1, rarity: 2 });
  expect(saved.profile.bank).toMatchObject({ ore: 96, gold: 0, shard: 0, dust: 19 }); expect(saved.profile.forge).toBeGreaterThan(0);
});

test('potions: brew in the lobby, pack 3 on departure, drink a salve and a repel on the map', async ({ page }, info) => {
  const profile = { ...newProfile(map, 5), tutorialDone: true, commander, bank: { ore: 200, gold: 0, shard: 0, dust: 40 }, potions: { salve: 3, tonic: 0, repel: 0, calm: 0 } } as Profile;
  await seed(page, null, profile);
  await page.goto('./'); await page.locator('#continue').click();
  await page.locator('#lobby-tab-brew').click();
  await expect(page.locator('#lobby-sheet-title')).toContainText('นักปรุงยา');
  await page.locator('#brew-salve').click(); await page.locator('#brew-repel').click();
  await expect(page.locator('.brew-list li').first()).toContainText('มีที่ค่าย 4 ขวด · จะพาไป 3');
  for (const b of await page.locator('.brew-list button, .lobby-menu-button').all()) expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.scrollingElement!.scrollHeight <= innerHeight)).toBe(true);
  await page.screenshot({ path: info.outputPath('lobby-brew-phone.png') });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.locator('[data-lobby="close"]').click(); await page.locator('#lobby-depart').click();
  await expect(page.locator('#world-pack')).toHaveAttribute('aria-label', /กระเป๋า/);
  let saved = await page.evaluate(() => JSON.parse(localStorage.getItem('asterveil.fateweave.expedition.v1')!));
  expect(saved.run.potions).toEqual({ salve: 3, tonic: 0, repel: 1, calm: 0 }); expect(saved.profile.potions).toEqual({ salve: 1, tonic: 0, repel: 0, calm: 0 });
  // Hurt the knight in the save, reload, and drink a salve from the pack.
  saved.run.hp.guardian = 10; await page.evaluate(raw => localStorage.setItem('asterveil.fateweave.expedition.v1', raw), JSON.stringify(saved));
  await page.evaluate(() => sessionStorage.setItem('playtest-seeded', 'yes')); await page.reload(); await page.locator('#continue').click();
  await page.locator('#world-pack').click();
  await expect(page.locator('#potion-tonic')).toBeDisabled(); await expect(page.locator('#potion-tonic')).toContainText('ไม่มีแล้ว');
  await page.locator('#potion-salve').click(); await expect(page.locator('.salve-target')).toHaveCount(1);
  await page.screenshot({ path: info.outputPath('map-potions.png') });
  await page.locator('#salve-guardian').click();
  await expect(page.locator('.pack-potions li').first()).toContainText('2');
  await page.locator('#potion-repel').click(); await expect(page.locator('#potion-repel')).toBeDisabled();
  await page.locator('[data-world="pack-close"]').click();
  await expect(page.locator('#danger-chip')).toContainText('ไล่อสูร 10 ก้าว');
  saved = await page.evaluate(() => JSON.parse(localStorage.getItem('asterveil.fateweave.expedition.v1')!));
  expect(saved.version).toBe(78); expect(saved.run.potions).toEqual({ salve: 2, tonic: 0, repel: 0, calm: 0 }); expect(saved.run.repel).toBe(10); expect(saved.run.hp.guardian).toBeGreaterThan(10);
});

test('camp NPCs stand at their stations, open their service when tapped and greet with a line', async ({ page }, info) => {
  // Opens and closes six sheets; the CI runner needed more than the 45 s default (16 s locally).
  test.slow();
  const profile = { ...newProfile(map, 5), tutorialDone: true, commander, bank: { ore: 50, gold: 0, shard: 0, dust: 10 } } as Profile;
  // NPCs move only without reduced motion (the suite default is reduced).
  await page.emulateMedia({ reducedMotion: 'no-preference' }); await seed(page, null, profile);
  await page.goto('./'); await page.locator('#continue').click();
  await expect(page.locator('.lobby-npc')).toHaveCount(6); await expect(page.locator('.npc-hit')).toHaveCount(6);
  for (const b of await page.locator('.npc-hit').all()) { const box = (await b.boundingBox())!; expect(box.width).toBeGreaterThanOrEqual(44); expect(box.height).toBeGreaterThanOrEqual(44); }
  await page.waitForTimeout(600);
  await page.screenshot({ path: info.outputPath('camp-npcs.png') });
  for (const [npc, title, line] of [['smith', 'เลือกงานโรงตีเหล็ก', 'ลุงบอร์ก'], ['broker', 'ป้ายจ้าง', 'พีโน่'], ['herbalist', 'นักปรุงยา', 'เฟิร์น'], ['keeper', 'อุปกรณ์', 'มิมี่'], ['trainer', 'ผังสกิล', 'ครูฮัลดา'], ['scout', 'จัดทีม', 'คาเอล']] as const) {
    await page.locator(`#npc-${npc}`).click();
    if(npc==='keeper')await page.locator('.storage-keeper summary').click();
    if(npc==='trainer'){await expect(page.locator('#camp-character-dialog')).toBeVisible();await expect(page.locator('#camp-character-tab-talents')).toHaveAttribute('aria-selected','true');await expect(page.locator('#npc-art-trainer')).toHaveAttribute('data-act','greet');await closeTalentDetails(page);await page.locator('#camp-character-dialog [data-world=character-close]').click();continue;}
    await expect(page.locator('#lobby-sheet-title')).toContainText(title); if(npc==='smith')await expect(page.locator('.forge-workbench')).toBeVisible();else await expect(page.locator('.npc-line')).toContainText(line);
    if (npc === 'smith') { await expect(page.locator(`#npc-art-${npc}`)).toHaveAttribute('data-act', 'greet'); await page.waitForTimeout(400); await page.screenshot({ path: info.outputPath('camp-npc-sheet.png') }); }
    await page.locator('[data-lobby="close"]').click();
  }
  await page.locator('#lobby-tab-team').click();await expect(page.locator('.npc-line')).toHaveCount(0);await page.locator('[data-lobby="close"]').click();
  // Brewing makes the herbalist cheer.
  await page.locator('#npc-herbalist').click(); await page.locator('#brew-salve').click();
  await expect(page.locator('#npc-art-herbalist')).toHaveAttribute('data-act', 'cheer');
  await page.locator('[data-lobby="close"]').click();
  // NPC frames change by transform, never by background-position (that repainted the atlas and flickered on iOS).
  // Staff take turns working, so the smith may be idling or working at this moment; check both animations.
  expect(['npc-idle', 'npc-work']).toContain(await page.locator('#npc-art-smith i').evaluate(el => getComputedStyle(el).animationName));
  const frames = await page.evaluate(() => [...document.styleSheets].flatMap(sheet => [...sheet.cssRules])
    .flatMap(r => r instanceof CSSMediaRule ? [...r.cssRules] : [r]).filter((r): r is CSSKeyframesRule => r instanceof CSSKeyframesRule && /^npc-(idle|work)$/.test(r.name))
    .flatMap(r => [...r.cssRules].map(k => ({ name: r.name, transform: !!(k as CSSKeyframeRule).style.transform, background: !!(k as CSSKeyframeRule).style.backgroundPosition }))));
  expect(new Set(frames.map(f => f.name))).toEqual(new Set(['npc-idle', 'npc-work']));
  for (const f of frames) expect(f).toMatchObject({ transform: true, background: false });
  await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(300);
  expect(await page.evaluate(() => document.scrollingElement!.scrollHeight <= innerHeight)).toBe(true);
  // Portrait: the camp pans sideways. It opens on the fire with the team; the staff are off to the sides.
  const pan = page.locator('.lobby-pan');
  await page.reload(); await page.locator('#continue').click(); await page.waitForTimeout(300);
  const centred = await pan.evaluate(el => Math.abs(el.scrollLeft - (el.scrollWidth - el.clientWidth) / 2) < 2 && el.scrollWidth > el.clientWidth * 2);
  expect(centred).toBe(true);
  await expect(page.locator('#npc-smith')).not.toBeInViewport();
  await page.screenshot({ path: info.outputPath('camp-npcs-phone.png') });
  await page.locator('.lobby-pan-button[data-dir="-1"]').click(); await page.locator('.lobby-pan-button[data-dir="-1"]').click({ force: true });
  await expect.poll(() => pan.evaluate(el => el.scrollLeft)).toBeLessThan(5);
  await expect(page.locator('#npc-smith')).toBeInViewport(); await expect(page.locator('#npc-art-trainer')).toBeInViewport();
  await page.screenshot({ path: info.outputPath('camp-npcs-phone-left.png') });
  await page.locator('#npc-smith').click(); await expect(page.locator('#lobby-sheet-title')).toContainText('เลือกงานโรงตีเหล็ก');
  // Redraws keep the pan where the player left it.
  await page.locator('[data-lobby="close"]').click(); expect(await pan.evaluate(el => el.scrollLeft)).toBeLessThan(5);
  await pan.evaluate(el => { el.scrollLeft = el.scrollWidth; }); await expect(page.locator('#npc-scout')).toBeInViewport();
  await page.screenshot({ path: info.outputPath('camp-npcs-phone-right.png') });
  await page.setViewportSize({ width: 1366, height: 768 }); await page.waitForTimeout(300);
  await page.screenshot({ path: info.outputPath('camp-npcs-desktop.png') });
});

test('side quests: a herb is picked on the map; at camp the herbalist shows "!", and her reward is claimed once; saved v17', async ({ page }, info) => {
  const h = map.herbs[0]!;
  const issues = await open(page, base({ position: { x: h.x + 1, y: h.y }, repel: 10, revealed: '1'.repeat(base().revealed.length) }));
  await expect(page.locator(`.herb[data-herb="${h.id}"]`)).toBeVisible();
  await page.locator('#move-left').click();
  await expect(page.locator('#world-message')).toContainText('สมุนไพรเรืองแสง');
  await expect(page.locator(`.herb[data-herb="${h.id}"]`)).toBeHidden();
  expect((await saved(page)).herbs).toEqual([h.id]);
  // In the lobby with the herbalist's quest complete.
  const q = map.sideQuests.find(s => s.npc === 'herbalist')!;
  await page.evaluate(([k, id, target]) => { const s = JSON.parse(localStorage.getItem(k as string)!); s.run = null; s.profile.quests = { [id as string]: { progress: target, claimed: false } }; localStorage.setItem(k as string, JSON.stringify(s)); }, [key, q.id, q.target]);
  await page.reload(); await page.locator('#continue').click();
  await expect(page.locator('#npc-herbalist')).toHaveClass(/quest-ready/); await expect(page.locator('#npc-smith')).not.toHaveClass(/quest-ready/);
  // Side quests live on the camp quest board; the herbalist's sheet only points to it.
  await page.locator('#npc-herbalist').click(); await expect(page.locator('#quest-hint-herbalist')).toBeVisible(); await page.locator('[data-lobby="close"]').click();
  await expect(page.locator('#lobby-board .trip-badge')).toHaveText('1'); await page.locator('#lobby-board').click();
  // P05-06: the camp's one-time side quests are the board's fourth tab.
  await page.locator('#quest-tab-camp').click();
  await expect(page.locator(`#quest-${q.id}`)).toHaveAttribute('data-state', 'ready');
  await reachable(page, `#quest-claim-${q.id}`);
  await page.screenshot({ path: info.outputPath('side-quest-ready.png') });
  await page.locator(`#quest-claim-${q.id}`).click();
  await expect(page.locator('.lobby-result')).toContainText('ได้รับรางวัลเควสต์');
  await expect(page.locator(`#quest-${q.id}`)).toHaveAttribute('data-state', 'claimed');
  await expect(page.locator('#npc-herbalist')).not.toHaveClass(/quest-ready/);
  const p = await savedProfile(page);
  expect(p.quests[q.id]).toEqual({ progress: q.target, claimed: true }); expect(p.potions.salve).toBe(q.reward.potions!.salve);
  // Another NPC's quest shows its progress and a disabled claim with the reason.
  await expect(page.locator('#quest-claim-smith-rare-ore')).toBeDisabled(); await expect(page.locator('#quest-claim-smith-rare-ore')).toContainText(`0/${map.sideQuests.find(s => s.npc === 'smith')!.target}`);
  expect(issues).toEqual([]);
});

test('levels: the map shows the monster level here and members’ levels; battles show enemy levels', async ({ page }, info) => {
  const state = newExpedition(map, encounterById, 11); state.tutorialDone = true;
  const issues = await open(page, state);
  // A10: veil-frontier opens at Lv6–7, so a Lv1 party sees the danger note.
  await expect(page.locator('#zone-name .zone-level')).toHaveText(/^Lv[67] · อันตราย$/);
  await expect(page.locator('#world-hero-guardian')).toContainText('Lv1');
  await page.screenshot({ path: info.outputPath('levels-map.png') });
  let s = state; let steps = 0; while (!s.battle && steps < 80) { s = move(s, map, steps % 2 ? 'right' : 'left').state; steps++; }
  for (let i = 0; i < steps; i++) await page.locator(i % 2 ? '#move-right' : '#move-left').click();
  await expect(page.locator('#battle-view')).not.toHaveClass(/view-off/);
  await expect(page.locator('#enemy-roster')).toContainText(`Lv${s.battle!.level}`);
  expect(issues).toEqual([]);
});


// Safari may already exclude its status bar while still reporting env(top)=0.
// Keep that case separate from a genuinely edge-to-edge viewport.
for (const [mode, width, height, envTop, fallback] of [
  ['browser', 390, 785, 0, 0], ['edge', 390, 844, 0, 50],
  ['island', 390, 844, 59, 0], ['narrow', 320, 568, 0, 0],
] as const) {
  test(`world HUD ${mode}: one safe inset and bounded long Thai heading`, async ({ browser }, info) => {
    const context = await browser.newContext({ viewport: { width, height }, screen: { width, height: width === 390 ? 844 : 568 }, hasTouch: true,
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 Version/26.0 Mobile/15E148 Safari/604.1', reducedMotion: 'reduce' });
    const page = await context.newPage();
    // This Chromium lacks CDP safe-area emulation. Inject the reported env value
    // into both the measurement probe and CSS; this is a synthetic layout check.
    if (envTop) await page.addInitScript(top => {
      document.addEventListener('DOMContentLoaded', () => {
        const style = document.createElement('style');
        style.textContent = `:root { --safe-top: max(${top}px, var(--safe-top-fallback, 0px)); } [style*="safe-area-inset-top"] { height: ${top}px !important; }`;
        document.head.append(style); window.dispatchEvent(new Event('resize'));
      }, { once: true });
    }, envTop);
    const position = findTiles(map, 'floor').find(p => tileAt(map, p)?.zoneId === 'thicket')!;
    // Current save, hard mode and the exact long zone from the owner's screenshot.
    const state = base({ position, hard: true });
    const profile = { ...newProfile(map, 5), tutorialDone: true, commander, veteran: true, cleared: [ruinsMap.id, 'deep-forest', map.id] };
    await page.addInitScript(({ raw, key }) => localStorage.setItem(key, raw), { raw: JSON.stringify({ version: 45, profile, run: state }), key });
    const issues: string[] = []; page.on('pageerror', e => issues.push(e.message));
    page.on('console', m => { if (m.type() === 'error') issues.push(m.text()); });
    await page.goto('./'); await page.locator('#continue').click();
    await expect(page.locator('#map-name')).toHaveText('แนวรอยแยก · ยาก');
    await expect(page).toHaveTitle('Asterveil · Fateweave');
    await expect(page.locator('#zone-name')).toContainText('พงหนามชายแดน');
    await expect(page.locator('#zone-name .danger')).toContainText('อันตราย');
    await expect(page.locator('vite-error-overlay')).toHaveCount(0);
    const before = await page.evaluate(k => localStorage.getItem(k), key);
    await expect.poll(() => page.evaluate(() => document.documentElement.style.getPropertyValue('--safe-top-fallback'))).toBe(`${fallback}px`);
    const geometry = await page.evaluate(() => {
      const rect = (s: string) => document.querySelector(s)!.getBoundingClientRect();
      const a = rect('.hud-location'), b = rect('.hud-top-right'), party = rect('.hud-party');
      return { top: a.top - rect('#app').top, gap: b.left - a.right, partyGap: party.top - a.bottom,
        bounded: [...document.querySelectorAll('.hud-location #map-name, .hud-location .zone-title, .zone-level')].every(el => {
          const r = el.getBoundingClientRect(); return r.left >= a.left && r.right <= a.right && r.bottom <= a.bottom;
        }), scroll: document.documentElement.scrollHeight > innerHeight || document.documentElement.scrollWidth > innerWidth };
    });
    expect(geometry.top).toBe(Math.max(width <= 360 ? 8 : 12, envTop, fallback));
    expect(geometry.gap).toBeGreaterThanOrEqual(8); expect(geometry.partyGap).toBeGreaterThanOrEqual(0);
    expect(geometry.bounded).toBe(true); expect(geometry.scroll).toBe(false);
    for (const selector of ['#world-info-button', '#objective-button', '#world-team', '#world-pack']) await reachable(page, selector);
    await page.keyboard.press('i'); await expect(page.locator('#world-info')).toBeVisible();
    await page.keyboard.press('Escape'); await expect(page.locator('#world-info')).not.toBeVisible();
    expect(await page.evaluate(k => localStorage.getItem(k), key)).toBe(before);
    await page.locator('#world-info-button').evaluate(el => (el as HTMLElement).blur());
    await page.screenshot({ path: info.outputPath(`hud-${mode}.png`) });
    expect(issues).toEqual([]); await context.close();
  });
}
