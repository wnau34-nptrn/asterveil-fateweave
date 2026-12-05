import { describe, expect, it } from 'vitest';
import { encounterById as lookup } from '../src/content/encounters/catalog';
import { veilSiege } from '../src/content/encounters/veil-siege';
import { rosterBatch1 } from '../src/content/heroes/roster-batch1';
import { chapterOne as map } from '../src/content/world/chapter1';
import { MAPS } from '../src/content/world/maps';
import { autoCommand, autoScore } from '../src/core/battle/auto';
import { beginBattle, currentHeroId, lastLightOf, communionFoe, previewCommand, replay, resolveCommand, shareWound, targetOptions, validateCommand } from '../src/core/battle/engine';
import type { ActionId, BattleState, Command, EncounterDefinition, TalentCap, TurnStage } from '../src/core/battle/types';
import { parseGame, upgradeStoredGame } from '../src/core/save/expedition-save';
import { newProfile } from '../src/core/world/profile';
import { battleLesson } from '../src/ui/tutorial';
import { capXp } from '../src/core/world/world';

// OD-66 step 1 (save v78): communion protects a chosen ally, saint arc heals the whole party, shared wound gives
// Corin's own HP. Spec: docs/design/SAINT_REWORK_TH.md.
type Caps = Partial<Record<TalentCap, number>>;
// Corin first (slot 0), then guardian/tracer/weaver (slots 1–3) at 100 max HP. `aims`: the hero slot each foe's move names.
function fixture(actions: ActionId[], caps: Caps = {}, aims: Record<string, number> = { f1: 3, f2: 1 }, back = false, damage = 5): EncounterDefinition {
  const corin = rosterBatch1.find(h => h.id === 'metta')!;
  const ids = Object.keys(aims).map((id, i) => back && i === 1 ? 'b1' : id) as ('f1' | 'f2' | 'b1')[];
  return {
    ...veilSiege,
    heroes: [{ ...corin, speed: 1000, actions: ['attack', ...actions], talents: { caps } },
      ...veilSiege.heroes.filter(h => h.id !== 'healer').map((h, i) => ({ ...h, speed: 500 - i, maxHp: 100, actions: ['attack'] as ActionId[] }))],
    enemies: ids.map(id => ({ id, row: id.startsWith('f') ? 'front' as const : 'back' as const, name: id, maxHp: 1000, speed: 1, color: 0 })),
    intents: ids.map((id, i) => ({ sourceId: id, targetSlot: Object.values(aims)[i]!, name: 'Hit', damage, kind: 'physical' as const })),
  };
}
const entry = (d: EncounterDefinition, hp: Record<string, number> = {}) => ({ hp: Object.fromEntries(d.heroes.map(h => [h.id, hp[h.id] ?? (h.id === 'metta' ? h.maxHp : 40)])) });
function cast(d: EncounterDefinition, s: BattleState, action: ActionId, targetId: string): TurnStage {
  const cmd: Command = { heroId: 'metta', action, targetId, beat: s.beat };
  const result = resolveCommand(s, d, cmd);
  expect(previewCommand(s, d, cmd)).toEqual(result);
  expect(replay(d, [cmd], entry(d, Object.fromEntries(s.heroes.map(h => [h.id, h.hp]))))).toEqual(result.state);
  return result.turns[0]!;
}
const heals = (t: TurnStage) => t.events.filter(e => e.type === 'heal').map(e => [e.targetId, e.amount]);
const struck = (t: TurnStage) => t.events.filter(e => e.type === 'damage' && e.targetId !== 'metta').map(e => e.targetId);

describe('OD-66 Communion: strike the foe aiming at the chosen ally', () => {
  it('hits the first foe in the plan aimed at that ally and gives 50% only to that ally', () => {
    const d = fixture(['communion']); const s = beginBattle(d, entry(d)).state;
    expect(communionFoe(s, d, 'metta', 'guardian')).toBe('f2');
    const t = cast(d, s, 'communion', 'guardian');
    expect(struck(t)).toEqual(['f2']); expect(heals(t)).toEqual([['guardian', 6]]);
    // Nobody aims at the tracer: the first foe Corin can reach.
    expect(struck(cast(d, s, 'communion', 'tracer'))).toEqual(['f1']);
  });
  it('falls back to a reachable foe when the one aiming is screened in the back row', () => {
    const d = fixture(['communion'], {}, { f1: 3, f2: 1 }, true); const s = beginBattle(d, entry(d)).state;
    expect(communionFoe(s, d, 'metta', 'guardian')).toBe('f1');
    expect(struck(cast(d, s, 'communion', 'guardian'))).toEqual(['f1']);
  });
  it('caps at missing HP, names only another standing ally, and adds the talent percentages', () => {
    const d = fixture(['communion'], { communionRatio: 10, metta1: 5 }); const s = beginBattle(d, entry(d, { guardian: 97, tracer: 0 })).state;
    expect(heals(cast(d, s, 'communion', 'guardian'))).toEqual([['guardian', 3]]);
    const opts = Object.fromEntries(targetOptions(s, d, 'metta', 'communion').map(o => [o.id, o.reason]));
    expect(opts).toMatchObject({ metta: 'Choose another ally.', tracer: 'This hero is down.', guardian: '', weaver: '' });
    expect(validateCommand(s, d, { heroId: 'metta', action: 'communion', targetId: 'f1', beat: s.beat })).toBe('Invalid target.');
  });
});

describe('OD-66 Saint Arc: the converted HP is spread over every injured ally', () => {
  it('splits evenly, gives odd points to the lowest first and never exceeds missing HP', () => {
    const d = fixture(['saintarc']); d.skills = { ...d.skills, saintarc: { ...d.skills.saintarc, power: 12 } };
    const s = beginBattle(d, entry(d, { guardian: 30, tracer: 99, weaver: 50 })).state;
    // 2 × 12 = 24 real damage → 7 → 3/2/2, lowest ratio first; the tracer misses only 1.
    expect(heals(cast(d, s, 'saintarc', 'enemies'))).toEqual([['guardian', 3], ['weaver', 2], ['tracer', 1]]);
  });
});

describe('OD-66 Shared Wound: Corin pays her own HP, the ally gets 1.5×', () => {
  it('pays 15% of max HP (68 → 10), gives 15, never more than missing, and needs HP left', () => {
    const d = fixture(['sharewound']); const s = beginBattle(d, entry(d)).state;
    const t = cast(d, s, 'sharewound', 'guardian');
    expect(t.events.filter(e => e.type === 'damage')).toMatchObject([{ targetId: 'metta', amount: 10 }]);
    expect(heals(t)).toEqual([['guardian', 15]]);
    expect(t.state.heroes.find(h => h.id === 'metta')!.hp).toBe(58);
    const near = beginBattle(d, entry(d, { guardian: 95 })).state;
    expect(heals(cast(d, near, 'sharewound', 'guardian'))).toEqual([['guardian', 5]]);
    // HP boundary: 11 pays 10 and stands at 1; 10 cannot pay.
    const low = beginBattle(d, entry(d, { metta: 11 })).state;
    expect(cast(d, low, 'sharewound', 'guardian').state.heroes.find(h => h.id === 'metta')!.hp).toBe(1);
    const broke = beginBattle(d, entry(d, { metta: 10 })).state;
    expect(targetOptions(broke, d, 'metta', 'sharewound').find(o => o.id === 'guardian')!.reason).toBe('Not enough HP to pay for it.');
    const full = beginBattle(d, entry(d, { guardian: 100 })).state;
    expect(targetOptions(full, d, 'metta', 'sharewound').find(o => o.id === 'guardian')!.reason).toBe('This ally is at full health.');
    expect(targetOptions(full, d, 'metta', 'sharewound').find(o => o.id === 'metta')!.reason).toBe('Choose another ally.');
  });
  it('c2x pays 10%, c2y gives 2× for 20%, Corin p3 pays only what the gift needs', () => {
    const s = (d: EncounterDefinition, hp = {}) => beginBattle(d, entry(d, hp)).state;
    const light = fixture(['sharewound'], { shareLight: 0 });
    expect(shareWound(s(light), light, 'metta', 'guardian')).toEqual({ cost: 6, gift: 9 });
    const deep = fixture(['sharewound'], { shareDeep: 0 });
    expect(shareWound(s(deep), deep, 'metta', 'guardian')).toEqual({ cost: 13, gift: 26 });
    const fair = fixture(['sharewound'], { metta3: 0 });
    expect(shareWound(s(fair, { guardian: 96 }), fair, 'metta', 'guardian')).toEqual({ cost: 3, gift: 4 });
    expect(shareWound(s(fair), fair, 'metta', 'guardian')).toEqual({ cost: 10, gift: 15 });
    const t = cast(fair, s(fair, { guardian: 96 }), 'sharewound', 'guardian');
    expect(t.state.heroes.find(h => h.id === 'metta')!.hp).toBe(65);
  });
  it('is not a hit: no foe loses HP and no conversion follows', () => {
    const d = fixture(['sharewound']); const t = cast(d, beginBattle(d, entry(d)).state, 'sharewound', 'tracer');
    expect(struck(t)).toEqual([]); expect(heals(t)).toEqual([['tracer', 15]]);
  });
});

describe('OD-66 auto battle and old saves', () => {
  it('auto battle names an ally for communion and values shared wound only for a badly hurt ally', () => {
    const d = fixture(['communion']); const s = beginBattle(d, entry(d, { guardian: 10 })).state;
    const c = autoCommand(s, d, [], 0)!;
    expect(c).toMatchObject({ action: 'communion', targetId: 'guardian' }); expect(validateCommand(s, d, c)).toBe('');
    const w = fixture(['sharewound']); const ws = beginBattle(w, entry(w, { guardian: 10 })).state;
    const share = (id: string, st = ws) => autoScore(st, w, { heroId: 'metta', action: 'sharewound', targetId: id, beat: st.beat });
    expect(share('guardian')).toBeGreaterThan(0);
    const mild = beginBattle(w, entry(w, { guardian: 80 })).state;
    expect(share('guardian', mild)).toBeLessThanOrEqual(0);
  });
  it('the battle lesson points a saint at the ally an announced hit would drop', () => {
    const d = fixture(['communion', 'sharewound']); const s = beginBattle(d, entry(d, { guardian: 4 })).state;
    const lesson = battleLesson(s, d)!;
    expect(lesson.targetId).toBe('guardian'); expect(['communion', 'sharewound']).toContain(lesson.action);
    expect(validateCommand(s, d, { heroId: 'metta', action: lesson.action!, targetId: lesson.targetId!, beat: s.beat })).toBe('');
  });
  it('a v77 save resets the saint tree free once; a stored game restarts an old-shape saint battle', () => {
    const p = newProfile(map, 3, ['guardian', 'metta']); p.tutorialDone = true; p.campXp = capXp(map);
    p.members.metta = { stars: 1, shards: 0, talents: { c1: 1, c1s: 1 }, loadout: ['saintstrike', 'sharewound'] };
    const loaded = parseGame(JSON.stringify({ version: 77, profile: p, run: null }), map, lookup, MAPS).profile;
    expect(loaded.members.metta!.talents).toBeUndefined(); expect(loaded.members.metta!.loadout).toBeUndefined();
    expect(loaded.treeReset).toEqual(['metta']);
    expect(parseGame(JSON.stringify({ version: 78, profile: p, run: null }), map, lookup, MAPS).profile.members.metta!.talents).toEqual({ c1: 1, c1s: 1 });
    // v78 → v79 (step 2): only a tree holding c4 or p4 is reset again.
    const capstone = structuredClone(p); capstone.members.metta!.talents = { c1: 1, c1s: 1, c3: 1, c4: 1 }; delete capstone.members.metta!.loadout;
    const v79 = parseGame(JSON.stringify({ version: 78, profile: capstone, run: null }), map, lookup, MAPS).profile;
    expect(v79.members.metta!.talents).toBeUndefined(); expect(v79.treeReset).toEqual(['metta']);
    const stored = (targetId: string) => ({ profile: {}, run: { battle: { commands: [{ heroId: 'metta', action: 'communion', targetId, beat: 1 }] } } });
    expect(upgradeStoredGame(stored('f1'), MAPS).run.battle.commands).toEqual([]);
    const fresh = stored('guardian'); expect(upgradeStoredGame(fresh, MAPS)).toBe(fresh);
  });
});

const after = (d: EncounterDefinition, s: BattleState, action: ActionId, targetId: string) => { cast(d, s, action, targetId); return resolveCommand(s, d, { heroId: 'metta', action, targetId, beat: s.beat }).state; };
// Plays basic attacks for the other heroes until Corin's turn comes again (or the battle ends).
function untilCorin(d: EncounterDefinition, s: BattleState): BattleState {
  while (s.outcome === 'active' && currentHeroId(s, d) !== 'metta') {
    const id = currentHeroId(s, d)!; s = resolveCommand(s, d, { heroId: id, action: 'attack', targetId: s.enemies.find(e => e.hp > 0)!.id, beat: s.beat }).state;
  }
  return s;
}

describe('OD-66 step 2: Vow Strike turns overflow into a shield', () => {
  it('gives 45% to the ally under 40% and caps the overflow barrier at 20% of their max HP', () => {
    const d = fixture(['vowstrike']); d.skills = { ...d.skills, vowstrike: { ...d.skills.vowstrike, power: 100 } };
    const s = beginBattle(d, entry(d, { guardian: 30, tracer: 100, weaver: 100 })).state;
    const t = cast(d, s, 'vowstrike', 'f1');
    // 100 × 45% = 45 fills 30 → 75; nothing overflows.
    expect(heals(t)).toEqual([['guardian', 45]]); expect(t.events.filter(e => e.type === 'barrier')).toEqual([]);
    const big = fixture(['vowstrike'], { vowThreshold: 50 }); big.skills = { ...big.skills, vowstrike: { ...big.skills.vowstrike, power: 200 } };
    const bs = beginBattle(big, entry(big, { guardian: 45, tracer: 100, weaver: 100 })).state;
    const b = cast(big, bs, 'vowstrike', 'f1');
    // 200 × 45% = 90: 55 heals, 35 overflows → capped at 20.
    expect(heals(b)).toEqual([['guardian', 55]]);
    expect(b.events.filter(e => e.type === 'barrier').map(e => [e.targetId, e.amount])).toEqual([['guardian', 20]]);
  });
  it('without an ally under the threshold converts 30% and never shields', () => {
    const d = fixture(['vowstrike']); d.skills = { ...d.skills, vowstrike: { ...d.skills.vowstrike, power: 100 } };
    const t = cast(d, beginBattle(d, entry(d, { guardian: 95, tracer: 100, weaver: 100 })).state, 'vowstrike', 'f1');
    expect(heals(t)).toEqual([['guardian', 5]]); expect(t.events.some(e => e.type === 'barrier')).toBe(false);
  });
});

describe('OD-66 step 2: Last Light keeps the lowest ally up until Corin acts again', () => {
  it('leaves the warded ally at 1 HP from a lethal hit, without healing, and replays the same', () => {
    const d = fixture(['lastlight'], {}, { f1: 1, f2: 2 }, false, 80);
    let s = beginBattle(d, entry(d, { guardian: 10, tracer: 100, weaver: 100 })).state;
    const t = cast(d, s, 'lastlight', 'f1');
    expect(t.events.filter(e => e.type === 'buff').map(e => e.targetId)).toEqual(['guardian']);
    s = untilCorin(d, after(d, s, 'lastlight', 'f1'));
    const g = s.heroes.find(h => h.id === 'guardian')!;
    expect(g.hp).toBe(1); expect(g.lastlight).toBeUndefined();
    expect(replay(d, s.commands, entry(d, { guardian: 10, tracer: 100, weaver: 100 }))).toEqual(s);
  });
  it('lapses at Corin\'s next turn; c4 wards the two lowest; p4 lifts to 15%; it is spent before a sanctuary', () => {
    const quiet = fixture(['lastlight'], {}, { f1: 1, f2: 1 }, false, 0);
    const s = untilCorin(quiet, after(quiet, beginBattle(quiet, entry(quiet, { guardian: 10 })).state, 'lastlight', 'f1'));
    const g = s.heroes.find(h => h.id === 'guardian')!; expect(lastLightOf(s, g)).toBeDefined();
    const next = resolveCommand(s, quiet, { heroId: 'metta', action: 'attack', targetId: 'f1', beat: s.beat }).state;
    expect(next.heroes.find(h => h.id === 'guardian')!.lastlight).toBeUndefined();
    const two = fixture(['lastlight'], { lastlightTwo: 0 });
    const tt = cast(two, beginBattle(two, entry(two, { guardian: 10, tracer: 20, weaver: 90 })).state, 'lastlight', 'f1');
    expect(tt.events.filter(e => e.type === 'buff').map(e => e.targetId)).toEqual(['guardian', 'tracer']);
    const lift = fixture(['lastlight'], { metta4: 0 }, { f1: 1, f2: 2 }, false, 80);
    const ls = untilCorin(lift, after(lift, beginBattle(lift, entry(lift, { guardian: 10, tracer: 100, weaver: 100 })).state, 'lastlight', 'f1'));
    expect(ls.heroes.find(h => h.id === 'guardian')!.hp).toBe(15);
    const both = fixture(['lastlight'], {}, { f1: 1, f2: 1 }, false, 80);
    const bs = beginBattle(both, entry(both, { guardian: 10, tracer: 100, weaver: 100 })).state;
    bs.heroes.find(h => h.id === 'guardian')!.sanctum = { heroId: 'healer' };
    const kept = untilCorin(both, resolveCommand(bs, both, { heroId: 'metta', action: 'lastlight', targetId: 'f1', beat: bs.beat }).state).heroes.find(h => h.id === 'guardian')!;
    // f1 is spent on the last light; f2's hit then uses the sanctuary.
    expect(kept.hp).toBeGreaterThan(0); expect(kept.lastlight).toBeUndefined(); expect(kept.sanctum).toBeUndefined();
  });
});
