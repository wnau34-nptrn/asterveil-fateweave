import { expect, test, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { chapterOne as map } from '../../src/content/world/chapter1';
import { encounterById as lookup } from '../../src/content/encounters/catalog';
import { newProfile, depart } from '../../src/core/world/profile';
import { replay, resolveCommand } from '../../src/core/battle/engine';
import { battleData } from '../../src/core/world/world';
import { parseGame, saveGame } from '../../src/core/save/expedition-save';
import type { Profile } from '../../src/core/world/types';
import { xpAt } from '../fixtures/camp-level';

// OD-66 (save v78): communion and shared wound name an ally. SAINT_SHOTS=1 also writes the 390px skill page and a battle
// video for the owner (docs/validation/saint-rework/).
const key = 'asterveil.fateweave.expedition.v1';
const shots = process.env.SAINT_SHOTS === '1';
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, ...(shots ? { reducedMotion: 'no-preference' as const } : {}) });
// Frames of the real runtime (CDP screencast) while `run` plays; SAINT_SHOTS only. ffmpeg turns them into a clip later.
async function film(page: Page, dir: string, run: () => Promise<void>): Promise<void> {
  if (!shots) { await run(); return; }
  mkdirSync(dir, { recursive: true }); const cdp = await page.context().newCDPSession(page); let n = 0;
  cdp.on('Page.screencastFrame', f => { writeFileSync(`${dir}/${String(n++).padStart(4, '0')}.jpg`, Buffer.from(f.data, 'base64')); void cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }); });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 88, everyNthFrame: 1 });
  await run(); await page.waitForTimeout(400); await cdp.send('Page.stopScreencast');
}

function profile(): Profile {
  const p = newProfile(map, 211);
  p.tutorialDone = true;
  p.commander = { name: 'อารี', crest: 'star', color: 'gold', camp: 'ค่ายอารี' };
  p.cleared = ['ruined-border', 'deep-forest', 'veil-frontier']; p.campXp = xpAt(10);
  p.company.push('metta');
  p.members.metta = { stars: 1, shards: 0, talents: { c1: 1, c1s: 1 }, loadout: ['saintstrike', 'communion', 'sharewound'] };
  p.party = { deployed: ['guardian', 'metta', 'tracer', 'weaver', 'healer'], reserve: [] };
  return p;
}
function serialize(game: Parameters<typeof saveGame>[1]): string {
  let raw = '';
  saveGame({ getItem: () => null, setItem: (_k, v) => { raw = v; } }, game);
  parseGame(raw, map, lookup);
  return raw;
}
async function open(page: Page, raw: string): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.addInitScript(({ key, raw }) => {
    if (!sessionStorage.getItem('saint-seeded')) { localStorage.setItem(key, raw); sessionStorage.setItem('saint-seeded', 'yes'); }
  }, { key, raw });
  await page.goto('./');
  await page.locator('#continue').click();
  await expect(page.locator('vite-error-overlay')).toHaveCount(0);
  return errors;
}
const saved = (page: Page) => page.evaluate(k => localStorage.getItem(k)!, key);
const commands = async (page: Page) => JSON.parse(await saved(page)).run.battle.commands as { heroId: string; action: string; targetId: string }[];
// Plays basic attacks for everyone else until Corin's turn.
async function untilCorin(page: Page): Promise<void> {
  for (let i = 0; i < 12; i++) {
    if (await page.locator('#hero-metta').getAttribute('aria-pressed') === 'true') return;
    const n = (await commands(page)).length;
    await page.locator('#action-attack').click();
    await page.locator('.field-target.valid-target').first().click();
    await expect.poll(async () => (await commands(page)).length).toBe(n + 1);
    await expect(page.locator('#skip-turn')).toBeHidden({ timeout: 12000 });
  }
  throw new Error('Corin never acted');
}

test('OD-66: the 390px skill page explains the reworked saint skills', async ({ page }, info) => {
  const errors = await open(page, serialize({ profile: profile(), run: null }));
  await page.locator('#lobby-tab-team').click();
  await page.locator('#lobby-member-metta').click();
  await page.locator('#lobby-character-open').click();
  await page.locator('#camp-character-tab-skills').click();
  await expect(page.locator('.character-skills li[data-skill=communion]')).toContainText('เลือกเพื่อน');
  await expect(page.locator('.character-skills li[data-skill=sharewound]')).toContainText('ไม่โจมตี');
  for (const skill of ['communion', 'sharewound']) await page.locator(`.character-skills li[data-skill=${skill}] summary`).first().click();
  await page.locator('.character-skills li[data-skill=communion]').scrollIntoViewIfNeeded();
  if (shots) await page.screenshot({ path: info.outputPath('saint-skills-390.png'), fullPage: false });
  await page.locator('#camp-character-tab-talents').click();
  if (shots) await page.screenshot({ path: info.outputPath('saint-tree-390.png') });
  expect(errors).toEqual([]);
});

test('OD-66: communion and shared wound commit on an ally in one tap and replay the same', async ({ page }, info) => {
  test.setTimeout(90000);
  const game = depart(profile(), map, lookup, 223);
  game.run.hp.guardian = Math.floor(game.run.hp.guardian! * 0.35); game.run.hp.weaver = Math.floor(game.run.hp.weaver! * 0.6);
  game.run.battle = { kind: 'random', encounterId: 'veil-siege', entry: Object.fromEntries(game.run.roster.deployed.map(id => [id, game.run.hp[id]!])), commands: [] };
  const errors = await open(page, serialize(game));
  await page.locator('#start').click({ timeout: 8000 });
  await untilCorin(page);
  await page.locator('#action-communion').click();
  await expect(page.locator('#target-guardian')).toHaveAttribute('aria-label', /ตี/);
  await film(page, info.outputPath('communion-frames'), async () => {
    await page.locator('#target-guardian').click();
    await expect.poll(async () => (await commands(page)).at(-1)).toMatchObject({ heroId: 'metta', action: 'communion', targetId: 'guardian' });
    await expect(page.locator('#skip-turn')).toBeHidden({ timeout: 12000 });
  });
  if (shots) await page.screenshot({ path: info.outputPath('saint-communion-390.png') });
  await untilCorin(page);
  await page.locator('#action-sharewound').click();
  await film(page, info.outputPath('sharewound-frames'), async () => {
    await page.locator('#target-weaver').click();
    await expect.poll(async () => (await commands(page)).at(-1)).toMatchObject({ heroId: 'metta', action: 'sharewound', targetId: 'weaver' });
    await expect(page.locator('#skip-turn')).toBeHidden({ timeout: 12000 });
  });
  if (shots) await page.screenshot({ path: info.outputPath('saint-sharewound-390.png') });
  const raw = await saved(page), parsed = parseGame(raw, map, lookup);
  const battle = parsed.run!.battle!, data = battleData(parsed.run!, map, lookup)!;
  for (const [i, c] of battle.commands.entries()) if (c.heroId === 'metta') {
    const turn = resolveCommand(replay(data, battle.commands.slice(0, i), { hp: battle.entry }), data, c).turns[0]!;
    expect(turn.events.some(e => e.type === 'heal' && e.targetId === c.targetId && (e.amount ?? 0) > 0)).toBe(true);
    if (c.action === 'sharewound') expect(turn.events.some(e => e.type === 'damage' && e.targetId === 'metta')).toBe(true);
  }
  expect(errors).toEqual([]);
});

test('OD-66 step 2: last light wards the lowest ally and vow strike commits on a foe', async ({ page }, info) => {
  test.setTimeout(90000);
  const p = profile(); p.members.metta = { stars: 1, shards: 0, talents: { b1: 1, b2x: 1, b3: 1, c1: 1, c1s: 1, c2x: 1, c3: 1 }, loadout: ['vowstrike', 'lastlight', 'communion'] };
  const game = depart(p, map, lookup, 227);
  game.run.hp.guardian = Math.floor(game.run.hp.guardian! * 0.25); game.run.hp.weaver = Math.floor(game.run.hp.weaver! * 0.3);
  game.run.battle = { kind: 'random', encounterId: 'veil-siege', entry: Object.fromEntries(game.run.roster.deployed.map(id => [id, game.run.hp[id]!])), commands: [] };
  const errors = await open(page, serialize(game));
  await page.locator('#start').click({ timeout: 8000 });
  await untilCorin(page);
  await page.locator('#action-lastlight').click();
  await film(page, info.outputPath('lastlight-frames'), async () => {
    await page.locator('.field-target.valid-target').first().click();
    await expect.poll(async () => (await commands(page)).at(-1)).toMatchObject({ heroId: 'metta', action: 'lastlight' });
    await expect(page.locator('#skip-turn')).toBeHidden({ timeout: 12000 });
  });
  if (shots) await page.screenshot({ path: info.outputPath('saint-lastlight-390.png') });
  await untilCorin(page);
  await page.locator('#action-vowstrike').click();
  await film(page, info.outputPath('vowstrike-frames'), async () => {
    await page.locator('.field-target.valid-target').first().click();
    await expect.poll(async () => (await commands(page)).at(-1)).toMatchObject({ heroId: 'metta', action: 'vowstrike' });
    await expect(page.locator('#skip-turn')).toBeHidden({ timeout: 12000 });
  });
  const raw = await saved(page), parsed = parseGame(raw, map, lookup);
  const battle = parsed.run!.battle!, data = battleData(parsed.run!, map, lookup)!;
  const i = battle.commands.findIndex(c => c.action === 'lastlight');
  const turn = resolveCommand(replay(data, battle.commands.slice(0, i), { hp: battle.entry }), data, battle.commands[i]!).turns[0]!;
  expect(turn.events.some(e => e.type === 'buff' && e.sourceId === 'metta')).toBe(true);
  expect(errors).toEqual([]);
});
