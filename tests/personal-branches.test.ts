import { describe, expect, it } from 'vitest';
import { encounterById as lookup } from '../src/content/encounters/catalog';
import { veilSiege } from '../src/content/encounters/veil-siege';
import { chapterOne as map } from '../src/content/world/chapter1';
import { beginBattle, previewCommand, resolveCommand, targetOptions } from '../src/core/battle/engine';
import type { ActionId, BattleEntry, BattleEvent, BattleState, Command, EncounterDefinition, EnemyDefinition, EnemySlot, HeroDefinition, IntentDefinition, TalentCap } from '../src/core/battle/types';
import { heroCatalog, skillChoices } from '../src/core/world/world';
import { talentsValid } from '../src/core/world/talents';
import type { MapDefinition, Talents } from '../src/core/world/types';
import { talentHelp } from '../src/ui/th';

// OD-29 personal branches for the ten original characters (docs/design/PERSONAL_BRANCHES_TH.md). Each node is checked
// against the same fight without it, so a test proves exactly what the node adds; every command also checks preview = commit.
const ORIGINAL = ['guardian', 'tracer', 'weaver', 'healer', 'garran', 'mira', 'toma', 'sefa', 'brann', 'lio'] as const;
const catalog = heroCatalog(lookup, map);
const def = (id: string) => catalog.find(h => h.id === id)!;
type Caps = Partial<Record<TalentCap, number>>;
const hero = (id: string, actions: ActionId[], speed: number, caps: Caps = {}, extra: Partial<HeroDefinition> = {}): HeroDefinition =>
  ({ ...def(id), actions: ['attack', ...actions], speed, talents: { caps }, ...extra });
const foe = (id: EnemySlot, hp = 1000, row: 'front' | 'back' = id.startsWith('f') ? 'front' : 'back', speed = 1): EnemyDefinition => ({ id, row, name: id, maxHp: hp, speed, color: 0 });
const move = (sourceId: string, targetSlot: number, damage = 0, extra: Partial<IntentDefinition> = {}): IntentDefinition => ({ sourceId, targetSlot, name: 'Hit', damage, kind: 'energy', ...extra });
const fight = (heroes: HeroDefinition[], enemies: EnemyDefinition[], intents: IntentDefinition[]): EncounterDefinition => ({ ...veilSiege, heroes, enemies, intents });
function cast(d: EncounterDefinition, s: BattleState, heroId: string, action: ActionId, targetId: string, recipientId?: string) {
  const command: Command = { beat: s.beat, heroId, action, targetId, ...(recipientId ? { recipientId } : {}) };
  const result = resolveCommand(s, d, command);
  expect(previewCommand(s, d, command)).toEqual(result);
  return result;
}
const start = (d: EncounterDefinition, entry?: BattleEntry) => beginBattle(d, entry).state;
const hpOf = (s: BattleState, id: string) => [...s.heroes, ...s.enemies].find(u => u.id === id)!.hp;
const dealt = (events: BattleEvent[], source: string, target?: string) => events.filter(e => e.type === 'damage' && e.sourceId === source && (!target || e.targetId === target)).reduce((n, e) => n + (e.amount ?? 0), 0);
const healed = (events: BattleEvent[], source: string, target?: string) => events.filter(e => e.type === 'heal' && e.sourceId === source && (!target || e.targetId === target)).reduce((n, e) => n + (e.amount ?? 0), 0);

describe('OD-29 personal branches: tree shape and rules', () => {
  const later: MapDefinition = { ...map, progression: { ...map.progression, levelCap: 20 } };
  it('every character in the game now has four paid sequential personal nodes on its own tree', () => {
    for (const id of Object.keys(map.talents)) {
      const personal = map.talents[id]!.filter(n => n.branch === 'p');
      expect(personal.map(n => [n.id, n.tier, n.needs]), id).toEqual([['p1', 1, undefined], ['p2', 2, 'p1'], ['p3', 3, 'p2'], ['p4', 4, 'p3']]);
      expect(personal.every(n => n.max === 1), id).toBe(true);
    }
  });
  it('the ten originals keep their class nodes, each personal effect is its own and explained', () => {
    const seen = new Set<string>();
    for (const id of ORIGINAL) {
      const tree = map.talents[id]!; const personal = tree.filter(n => n.branch === 'p');
      expect(tree.filter(n => n.branch !== 'p').length, id).toBeGreaterThanOrEqual(16);
      for (const n of personal) {
        const cap = 'cap' in n.effect ? n.effect.cap : undefined; expect(cap, `${id} ${n.id}`).toBeDefined();
        expect(seen.has(cap!), cap).toBe(false); seen.add(cap!);
        expect(talentHelp(n, veilSiege).length, `${id} ${n.id}`).toBeGreaterThan(10);
      }
      // A personal node never unlocks a skill, so the class kit stays the same six.
      const all = Object.fromEntries(tree.map(n => [n.id, n.max]));
      expect(skillChoices(def(id), map, all)).toEqual(skillChoices(def(id), map, Object.fromEntries(tree.filter(n => n.branch !== 'p').map(n => [n.id, n.max]))));
    }
  });
  it('personal tiers open at the tree levels and are paid in order from the same points', () => {
    for (const id of ORIGINAL) {
      const valid = (t: Talents, level = 15) => talentsValid(later, id, level, t);
      expect(valid({ p1: 1 }, 1)).toBe(false);
      expect(valid({ p1: 1 }, 2)).toBe(true);
      expect(valid({ p2: 1 })).toBe(false);
      expect(valid({ p1: 1, p2: 1 }, 4)).toBe(false);
      expect(valid({ p1: 1, p2: 1, p3: 1 }, 9)).toBe(false);
      expect(valid({ p1: 1, p2: 1, p3: 1 }, 10)).toBe(true);
      expect(valid({ p1: 1, p2: 1, p3: 1, p4: 1 }, 14)).toBe(false);
      expect(valid({ p1: 1, p2: 1, p3: 1, p4: 1 })).toBe(true);
      expect(valid({ p1: 1, p2: 1, p4: 1 })).toBe(false);
    }
  });
});

describe('Aegis (knight) personal branch', () => {
  // Aegis acts first and covers Lyra (slot 1), who stands at 10/56 HP; the foe hits her for 40.
  const d = (caps: Caps, actions: ActionId[] = ['guard']) => fight([hero('guardian', actions, 200, caps), hero('tracer', [], 0), hero('healer', [], 0)], [foe('f1')], [move('f1', 1, 40)]);
  const guarded = (caps: Caps, hp = 10) => { const x = d(caps); return cast(x, start(x, { hp: { tracer: hp } }), 'guardian', 'guard', 'tracer'); };
  it('p1 cuts a covered hit more only while the ally is below half HP', () => {
    const plain = guarded({}), promised = guarded({ aegis1: 8 });
    expect(dealt(promised.events, 'f1', 'guardian')).toBeLessThan(dealt(plain.events, 'f1', 'guardian'));
    expect(dealt(guarded({ aegis1: 8 }, 56).events, 'f1', 'guardian')).toBe(dealt(guarded({}, 56).events, 'f1', 'guardian'));
  });
  it('p2 mends him after each covered hit', () => {
    const r = guarded({ aegis2: 3 });
    expect(healed(r.events, 'guardian', 'guardian')).toBe(3);
    expect(healed(guarded({}).events, 'guardian', 'guardian')).toBe(0);
  });
  it('p3 rally covers the most hurt ally more', () => {
    const rally = (caps: Caps) => { const x = d(caps, ['rally']); const r = cast(x, start(x, { hp: { tracer: 50 } }), 'guardian', 'rally', 'guardian'); return { r, hit: dealt(r.events, 'f1', 'tracer') }; };
    const base = rally({}), low = rally({ aegis3: 10 });
    expect(low.r.state.rally?.low).toBe('tracer');
    expect(low.hit).toBeLessThan(base.hit);
  });
  it('p4 rouse covers the two most hurt allies, each by less', () => {
    const rouse = (caps: Caps, slot: number) => {
      const x = fight([hero('guardian', ['rouse'], 200, caps), hero('tracer', [], 0), hero('healer', [], 0)], [foe('f1')], [move('f1', slot, 15)]);
      const s = start(x, { hp: { tracer: 20, healer: 30 } });
      const r = cast(x, s, 'guardian', 'rouse', 'guardian');
      return r;
    };
    // Lyra (slot 1, 20/56) is the most hurt; Seren (30/46) is the second ally p4 adds.
    const plain = rouse({}, 2); const two = rouse({ aegis4: 10 }, 2);
    expect(dealt(plain.events, 'f1', 'healer')).toBe(15);
    expect(dealt(two.events, 'f1', 'healer')).toBe(0);
    expect(dealt(two.events, 'f1', 'guardian')).toBeGreaterThan(0);
    const one = rouse({}, 1), shared = rouse({ aegis4: 10 }, 1);
    expect(dealt(shared.events, 'f1', 'guardian')).toBeGreaterThan(dealt(one.events, 'f1', 'guardian'));
  });
});

describe('Lyra (duelist) personal branch', () => {
  const d = (caps: Caps, actions: ActionId[], intents = [move('f1', 1, 0)], enemies = [foe('f1'), foe('f2')]) => fight([hero('tracer', actions, 200, caps), hero('guardian', [], 0)], enemies, intents);
  it('p1 execute hits harder when its target aims at an ally, not at Lyra', () => {
    const at = (caps: Caps, slot: number) => { const x = d(caps, ['execute'], [move('f1', slot), move('f2', slot)]); return dealt(cast(x, start(x), 'tracer', 'execute', 'f1').events, 'tracer', 'f1'); };
    expect(at({ lyra1: 4 }, 1) - at({}, 1)).toBe(4);
    expect(at({ lyra1: 4 }, 0)).toBe(at({}, 0));
  });
  it('p2 lunge hits a marked foe harder', () => {
    const lunge = (caps: Caps) => { const x = d(caps, ['mark', 'lunge']); const s = start(x); s.enemies[0]!.markedUntil = s.round + 2; return dealt(cast(x, s, 'tracer', 'lunge', 'f1').events, 'tracer', 'f1'); };
    expect(lunge({ lyra2: 3 }) - lunge({})).toBe(3);
  });
  it('p3 sweep marks the two weakest foes it cut', () => {
    const sweep = (caps: Caps) => { const x = d(caps, ['sweep'], [move('f1', 1), move('f2', 1), move('f3', 1)], [foe('f1', 300), foe('f2', 200), foe('f3', 100)]); return cast(x, start(x), 'tracer', 'sweep', 'enemies').events.filter(e => e.type === 'mark').map(e => e.targetId); };
    expect(sweep({})).toEqual(['f3']);
    expect(sweep({ lyra3: 0 })).toEqual(['f3', 'f2']);
  });
  it('p4 finisher spends a mark to raise its threshold, and cools a round longer', () => {
    const finish = (caps: Caps, marked: boolean) => {
      const x = d(caps, ['finisher'], [move('f1', 1), move('f2', 1)], [foe('f1', 1000), foe('f2')]); const s = start(x); s.enemies[0]!.hp = Math.round(1000 * (x.rules.finisherThreshold + 0.05)); if (marked) s.enemies[0]!.markedUntil = s.round + 2;
      return cast(x, s, 'tracer', 'finisher', 'f1');
    };
    const plain = finish({}, true), sealed = finish({ lyra4: 10 }, true);
    expect(dealt(sealed.events, 'tracer', 'f1')).toBeGreaterThan(dealt(plain.events, 'tracer', 'f1'));
    expect(sealed.state.enemies[0]!.markedUntil).toBe(0);
    expect(sealed.state.heroes[0]!.cooldowns.finisher! - plain.state.heroes[0]!.cooldowns.finisher!).toBe(1);
    expect(finish({ lyra4: 10 }, false).state.heroes[0]!.cooldowns.finisher).toBe(plain.state.heroes[0]!.cooldowns.finisher);
  });
});

describe('Eira (mage) personal branch', () => {
  const d = (caps: Caps, actions: ActionId[], kind: 'energy' | 'physical' = 'energy') => fight([hero('weaver', actions, 200, caps), hero('guardian', [], 0)], [foe('f1'), foe('f2')], [move('f1', 1, 0, { kind }), move('f2', 1, 0, { kind })]);
  it('p1 bolt hits harder when its target prepares an energy move', () => {
    const bolt = (caps: Caps, kind: 'energy' | 'physical') => { const x = d(caps, ['bolt'], kind); return dealt(cast(x, start(x), 'weaver', 'bolt', 'f1').events, 'weaver', 'f1'); };
    expect(bolt({ eira1: 4 }, 'energy') - bolt({}, 'energy')).toBe(4);
    expect(bolt({ eira1: 4 }, 'physical')).toBe(bolt({}, 'physical'));
  });
  it('p2 a landed seal charges the arcane release; p3 a bolt on a sealed foe charges more', () => {
    const x = d({ eira2: 1, eira3: 1 }, ['bolt', 'sigil', 'dispel']);
    let s = cast(x, start(x), 'weaver', 'sigil', 'f1').state;
    expect(s.heroes[0]!.arcane).toBe(1);
    s = structuredClone(s); s.turnIndex = s.order.indexOf('weaver'); s.enemies[0]!.interruptedRound = s.round; s.enemies[0]!.interruptedBy = 'weaver';
    expect(cast(x, s, 'weaver', 'bolt', 'f1').state.heroes[0]!.arcane).toBe(3);
    const plain = d({}, ['bolt', 'sigil', 'dispel']);
    expect(cast(plain, start(plain), 'weaver', 'sigil', 'f1').state.heroes[0]!.arcane).toBeUndefined();
  });
  it('p4 the release spends at most two charges, keeps the rest and readies sooner, for less a charge', () => {
    const release = (caps: Caps) => { const x = d(caps, ['bolt', 'dispel']); const s = start(x); s.heroes[0]!.arcane = 3; return cast(x, s, 'weaver', 'dispel', 'f1'); };
    const all = release({}), steady = release({ eira4: 2 });
    expect(all.state.heroes[0]!.arcane).toBeUndefined();
    expect(steady.state.heroes[0]!.arcane).toBe(1);
    expect(dealt(all.events, 'weaver', 'f1') - dealt(steady.events, 'weaver', 'f1')).toBe(3 * 8 - 2 * 6);
    expect(all.state.heroes[0]!.cooldowns.dispel! - steady.state.heroes[0]!.cooldowns.dispel!).toBe(1);
  });
});

describe('Seren (priest) personal branch', () => {
  const d = (caps: Caps, actions: ActionId[]) => fight([hero('healer', actions, 200, caps), hero('guardian', [], 0), hero('tracer', [], 0)], [foe('f1')], [move('f1', 1, 0)]);
  it('p1 heals more below half HP', () => {
    const heal = (caps: Caps, hp: number) => { const x = d(caps, ['heal']); return healed(cast(x, start(x, { hp: { guardian: hp } }), 'healer', 'heal', 'guardian').events, 'healer', 'guardian'); };
    expect(heal({ seren1: 4 }, 10) - heal({}, 10)).toBe(4);
    expect(heal({ seren1: 4 }, 60)).toBe(heal({}, 60));
  });
  it('p2 prays harder while an ally is down; p3 the most hurt gets more', () => {
    const pray = (caps: Caps, entry: Record<string, number>) => { const x = d(caps, ['prayer']); return cast(x, start(x, { hp: entry }), 'healer', 'prayer', 'party').events; };
    const down = { guardian: 20, tracer: 0, healer: 30 };
    expect(healed(pray({ seren2: 2 }, down), 'healer', 'guardian') - healed(pray({}, down), 'healer', 'guardian')).toBe(2);
    const hurt = { guardian: 20, tracer: 40, healer: 30 };
    expect(healed(pray({ seren2: 2 }, hurt), 'healer')).toBe(healed(pray({}, hurt), 'healer'));
    expect(healed(pray({ seren3: 3 }, hurt), 'healer', 'guardian') - healed(pray({}, hurt), 'healer', 'guardian')).toBe(3);
    expect(healed(pray({ seren3: 3 }, hurt), 'healer', 'tracer')).toBe(healed(pray({}, hurt), 'healer', 'tracer'));
  });
  it('p4 revives twice a battle, the second at half, and cools longer', () => {
    const x = d({ seren4: 2 }, ['revive']);
    let s = start(x, { hp: { tracer: 1 } }); const fell = (st: BattleState, id: string) => { const h = st.heroes.find(u => u.id === id)!; h.hp = 0; h.fell = true; };
    fell(s, 'tracer');
    let r = cast(x, s, 'healer', 'revive', 'tracer'); const first = hpOf(r.state, 'tracer');
    expect(r.state.heroes[0]!.cooldowns.revive! - s.round).toBe(x.skills.revive.cooldown + 2);
    s = structuredClone(r.state); fell(s, 'guardian'); s.round = s.heroes[0]!.cooldowns.revive!; delete s.heroes[0]!.cooldowns.revive; s.turnIndex = s.order.indexOf('healer'); s.beat = r.state.beat;
    r = cast(x, s, 'healer', 'revive', 'guardian');
    expect(hpOf(r.state, 'guardian')).toBe(Math.max(1, Math.round(def('guardian').maxHp * x.skills.revive.power / 100 / 2)));
    expect(first).toBe(Math.max(1, Math.round(def('tracer').maxHp * x.skills.revive.power / 100)));
    s = structuredClone(r.state); fell(s, 'tracer'); delete s.heroes[0]!.cooldowns.revive; s.turnIndex = s.order.indexOf('healer');
    expect(targetOptions(s, x, 'healer', 'revive').find(t => t.id === 'tracer')).toMatchObject({ valid: false });
    const once = d({}, ['revive']); const o = start(once); fell(o, 'tracer'); const after = structuredClone(cast(once, o, 'healer', 'revive', 'tracer').state);
    fell(after, 'guardian'); delete after.heroes[0]!.cooldowns.revive; after.turnIndex = after.order.indexOf('healer');
    expect(targetOptions(after, once, 'healer', 'revive').find(t => t.id === 'guardian')).toMatchObject({ valid: false });
  });
});

describe('Garran (spear) personal branch', () => {
  const d = (caps: Caps, actions: ActionId[], damage = 10) => fight([hero('garran', actions, 200, caps), hero('guardian', [], 0), hero('weaver', [], 0)], [foe('f1')], [move('f1', 1, damage, { kind: 'physical' })]);
  it('p1 the braced counter is stronger; p2 a landed counter readies the brace sooner', () => {
    const brace = (caps: Caps) => { const x = d(caps, ['brace']); return cast(x, start(x), 'garran', 'brace', 'f1'); };
    const counter = (r: ReturnType<typeof brace>) => r.events.filter(e => e.type === 'counter' && e.sourceId === 'garran').reduce((n, e) => n + (e.amount ?? 0), 0);
    expect(counter(brace({ garran1: 3 })) - counter(brace({}))).toBe(3);
    expect(brace({ garran2: 1 }).state.heroes[0]!.cooldowns.brace! - brace({}).state.heroes[0]!.cooldowns.brace!).toBe(-1);
  });
  it('p3 behind the spear wall the most hurt front ally takes less', () => {
    const wall = (caps: Caps) => { const x = d(caps, ['spearwall'], 30); return dealt(cast(x, start(x, { hp: { guardian: 30 } }), 'garran', 'spearwall', 'garran').events, 'f1', 'guardian'); };
    expect(wall({ garran3: 10 })).toBeLessThan(wall({}));
  });
  it('p4 charging out of his own brace spends it and leaves him covered', () => {
    const x = (caps: Caps) => fight([hero('garran', ['brace', 'warcry'], 200, caps), hero('guardian', [], 0)], [foe('f1')], [move('f1', 0, 20, { kind: 'physical' })]);
    const run = (caps: Caps) => { const f = x(caps); const s = start(f); s.counter = { heroId: 'garran' }; return cast(f, s, 'garran', 'warcry', 'f1'); };
    const open = run({}), covered = run({ garran4: 0 });
    expect(open.events.some(e => e.text === 'Charging and open.')).toBe(true);
    expect(covered.events.some(e => e.text === 'Charging from the brace.')).toBe(true);
    expect(dealt(covered.events, 'f1', 'garran')).toBeLessThan(dealt(open.events, 'f1', 'garran'));
    // Without a stance he charges open as before.
    const f = x({ garran4: 0 }); expect(cast(f, start(f), 'garran', 'warcry', 'f1').events.some(e => e.text === 'Charging and open.')).toBe(true);
  });
});

describe('Mira (archer) personal branch', () => {
  // Mira alone, so a command runs on to the round's end (where tracking shots fire).
  const d = (caps: Caps, actions: ActionId[], enemies = [foe('f1'), foe('f2')]) => fight([hero('mira', actions, 200, caps)], enemies, enemies.map(e => move(e.id, 0)));
  it('p1 hinder hits harder a foe not yet hindered; p2 track hits harder a hindered foe', () => {
    const shot = (caps: Caps, action: ActionId, slow: boolean) => { const x = d(caps, [action]); const s = start(x); if (slow) s.enemies[0]!.delayedRound = s.round + 1; return dealt(cast(x, s, 'mira', action, 'f1').events, 'mira', 'f1'); };
    expect(shot({ mira1: 3 }, 'hinder', false) - shot({}, 'hinder', false)).toBe(3);
    expect(shot({ mira1: 3 }, 'hinder', true)).toBe(shot({}, 'hinder', true));
    expect(shot({ mira2: 3 }, 'track', true) - shot({}, 'track', true)).toBe(3);
  });
  it('p3 the repeat tracking shot finds a hindered foe first', () => {
    const track = (caps: Caps) => { const x = d(caps, ['track'], [foe('f1'), foe('f2', 900)]); const s = start(x); s.enemies[0]!.delayedRound = s.round + 1; return cast(x, s, 'mira', 'track', 'f1').events.find(e => e.text === 'Tracking shot.')?.targetId; };
    expect(track({})).toBe('f2');
    expect(track({ mira3: 0 })).toBe('f1');
  });
  it('p4 a wounded foe is hit twice as hard but not slowed', () => {
    const hunt = (caps: Caps, hp: number) => { const x = d(caps, ['hinder']); const s = start(x); s.enemies[0]!.hp = hp; return cast(x, s, 'mira', 'hinder', 'f1'); };
    const plain = hunt({}, 400), wounded = hunt({ mira4: 0 }, 400);
    expect(dealt(wounded.events, 'mira', 'f1')).toBe(2 * dealt(plain.events, 'mira', 'f1'));
    expect(wounded.events.some(e => e.type === 'delay')).toBe(false);
    expect(hunt({ mira4: 0 }, 900).events.some(e => e.type === 'delay')).toBe(true);
  });
});

describe('Toma (alchemist) personal branch', () => {
  const enemies = [foe('f1'), foe('f2'), foe('b1')];
  const d = (caps: Caps, actions: ActionId[]) => fight([hero('toma', actions, 200, caps), hero('guardian', [], 0)], enemies, enemies.map(e => move(e.id, 1, 20)));
  it('p1 corrosion is stronger', () => {
    const x = d({ toma1: 1 }, ['acid']), y = d({}, ['acid']);
    expect(cast(x, start(x), 'toma', 'acid', 'f1').state.enemies[0]!.corrodeBonus! - cast(y, start(y), 'toma', 'acid', 'f1').state.enemies[0]!.corrodeBonus!).toBe(1);
  });
  it('p2 smoke on a corroded foe cuts its move more', () => {
    const smoke = (caps: Caps, soaked: boolean) => { const x = d(caps, ['smoke']); const s = start(x); if (soaked) { s.enemies[0]!.corrodedUntil = s.round + 2; s.enemies[0]!.corrodeBonus = 2; } return cast(x, s, 'toma', 'smoke', 'f1').turns[0]!.state.enemies[0]!.weaken; };
    expect(smoke({ toma2: 5 }, true)! - smoke({}, true)!).toBe(5);
    expect(smoke({ toma2: 5 }, false)).toBe(smoke({}, false));
  });
  it('p3 the catalyst splashes every corroded foe instead of the neighbours', () => {
    const cat = (caps: Caps) => { const x = d(caps, ['catalyst']); const s = start(x); for (const id of ['f1', 'b1']) { const e = s.enemies.find(u => u.id === id)!; e.corrodedUntil = s.round + 2; e.corrodeBonus = 2; } return cast(x, s, 'toma', 'catalyst', 'f1').events.filter(e => e.text === 'The catalyst splashes.').map(e => e.targetId); };
    expect(cat({ toma3: 0 })).toEqual(['b1']);
    expect(cat({})).not.toEqual(['b1']);
  });
  it('p4 acid splashes the whole row at half corrosion', () => {
    const acid = (caps: Caps) => { const x = d(caps, ['acid']); return cast(x, start(x), 'toma', 'acid', 'f1'); };
    const plain = acid({}), line = acid({ toma4: 0 });
    expect(plain.events.filter(e => e.type === 'damage' && e.sourceId === 'toma').map(e => e.targetId)).toEqual(['f1']);
    expect(line.events.filter(e => e.type === 'damage' && e.sourceId === 'toma').map(e => e.targetId)).toEqual(['f1', 'f2']);
    expect(line.turns[0]!.state.enemies[0]!.corrodeBonus).toBe(Math.floor(plain.turns[0]!.state.enemies[0]!.corrodeBonus! / 2));
  });
});

describe('Sefa (scout) personal branch', () => {
  const d = (caps: Caps, actions: ActionId[], slot = 1, enemies = [foe('f1'), foe('f2')]) =>
    fight([hero('sefa', actions, 200, caps), hero('guardian', [], 0), hero('weaver', [], 0)], enemies, enemies.map(e => move(e.id, slot)));
  it('p1 ambush hits harder a foe about to strike the back lane', () => {
    const ambush = (caps: Caps, slot: number) => { const x = d(caps, ['ambush'], slot); return dealt(cast(x, start(x), 'sefa', 'ambush', 'f1').events, 'sefa', 'f1'); };
    expect(ambush({ sefa1: 4 }, 2) - ambush({}, 2)).toBe(4);
    expect(ambush({ sefa1: 4 }, 1)).toBe(ambush({}, 1));
  });
  it('p2 every blade-storm cut on a foe still to act is stronger', () => {
    const storm = (caps: Caps) => { const x = d(caps, ['backstab']); return dealt(cast(x, start(x), 'sefa', 'backstab', 'f1').events, 'sefa', 'f1'); };
    expect(storm({ sefa2: 1 }) - storm({})).toBe(4);
  });
  it('p3 the venom splash poisons the neighbours', () => {
    const burst = (caps: Caps) => { const x = d(caps, ['disarm']); const s = start(x); s.enemies[0]!.venom = { heroId: 'sefa', stacks: 2, until: s.round + 1 }; return cast(x, s, 'sefa', 'disarm', 'f1').turns[0]!.state.enemies[1]!.venom; };
    expect(burst({})).toBeUndefined();
    expect(burst({ sefa3: 1 })).toMatchObject({ heroId: 'sefa', stacks: 1 });
  });
  it('p4 a dodge readies the blade storm sooner', () => {
    const x = (caps: Caps) => fight([hero('sefa', ['evade', 'backstab'], 200, caps), hero('guardian', [], 0)], [foe('f1')], [move('f1', 0, 10)]);
    const run = (caps: Caps) => { const f = x(caps); const s = start(f); s.heroes[0]!.cooldowns.backstab = s.round + 3; return cast(f, s, 'sefa', 'evade', 'f1').state.heroes[0]!.cooldowns.backstab; };
    expect(run({}) ! - run({ sefa4: 1 })!).toBe(1);
  });
});

describe('Brann (warden) personal branch', () => {
  const d = (caps: Caps, actions: ActionId[], intents: IntentDefinition[], enemies = [foe('f1'), foe('f2'), foe('b1')]) => fight([hero('brann', actions, 200, caps), hero('guardian', [], 0)], enemies, intents);
  it('p1 slam hits harder a foe about to make a big move', () => {
    const slam = (caps: Caps, big: boolean) => { const x = d(caps, ['slam'], [move('f1', 1, 10, big ? { all: true } : {}), move('f2', 1), move('b1', 1)]); return dealt(cast(x, start(x), 'brann', 'slam', 'f1').events, 'brann', 'f1'); };
    expect(slam({ brann1: 4 }, true) - slam({}, true)).toBe(4);
    expect(slam({ brann1: 4 }, false)).toBe(slam({}, false));
  });
  it('p2 a taunt below half HP cuts more', () => {
    const taunt = (caps: Caps, hp: number) => { const x = d(caps, ['taunt'], [move('f1', 1, 40), move('f2', 1), move('b1', 1)]); return dealt(cast(x, start(x, { hp: { brann: hp } }), 'brann', 'taunt', 'brann').events, 'f1', 'brann'); };
    expect(taunt({ brann2: 8 }, 40)).toBeLessThan(taunt({}, 40));
    expect(taunt({ brann2: 8 }, 92)).toBe(taunt({}, 92));
  });
  it('p3 quake mends him for each foe it hits that is about to strike him', () => {
    const quake = (caps: Caps) => { const x = d(caps, ['quake'], [move('f1', 0), move('f2', 1), move('b1', 0)]); return healed(cast(x, start(x, { hp: { brann: 50 } }), 'brann', 'quake', 'enemies').turns[0]!.events, 'brann', 'brann'); };
    expect(quake({ brann3: 2 }) - quake({})).toBe(2);
  });
  it('p4 tremor draws the back row instead of the foes it hit', () => {
    const tremor = (caps: Caps) => { const x = d(caps, ['tremor'], [move('f1', 1), move('f2', 1), move('b1', 1)]); return cast(x, start(x), 'brann', 'tremor', 'enemies').turns[0]!.state.enemies.filter(e => e.drawnBy).map(e => e.id); };
    expect(tremor({})).toEqual(['f1', 'f2']);
    expect(tremor({ brann4: 0 })).toEqual(['b1']);
  });
});

describe('Lio (bard) personal branch', () => {
  const d = (caps: Caps, actions: ActionId[]) => fight([hero('lio', actions, 200, caps), hero('guardian', [], 0), hero('tracer', [], 0)], [foe('f1')], [move('f1', 1)]);
  it('p1 a song that follows his own counts one round already', () => {
    const play = (caps: Caps) => { const x = d(caps, ['valor', 'mend']); const s = start(x); s.song = { heroId: 'lio', action: 'mend', since: s.round }; return cast(x, s, 'lio', 'valor', 'lio').turns[0]!.state.song!.since ?? 0; };
    expect(play({}) - play({ lio1: 0 })).toBe(1);
  });
  it('p2 a held song of valor strikes harder from its third round', () => {
    const swing = (caps: Caps, since: number) => { const x = d(caps, ['valor']); const s = start(x); s.song = { heroId: 'lio', action: 'valor', since: s.round - since }; return dealt(cast(x, s, 'lio', 'attack', 'f1').events, 'lio', 'f1'); };
    expect(swing({ lio2: 1 }, 2) - swing({}, 2)).toBe(1);
    expect(swing({ lio2: 1 }, 1)).toBe(swing({}, 1));
  });
  it('p3 the solo is shared with the hardest-hitting other ally, each at half the extra', () => {
    const solo = (caps: Caps) => { const x = d(caps, ['valor', 'solo']); const s = start(x); s.song = { heroId: 'lio', action: 'valor', since: s.round }; return cast(x, s, 'lio', 'solo', 'guardian').turns[0]!.state.heroes; };
    expect(solo({}).filter(h => h.solo).map(h => [h.id, !!h.solo!.half])).toEqual([['guardian', false]]);
    expect(solo({ lio3: 0 }).filter(h => h.solo).map(h => [h.id, h.solo!.half])).toEqual([['guardian', true], ['tracer', true]]);
  });
  it('p4 the finale is weaker but the song plays on from a fresh count', () => {
    const finale = (caps: Caps) => { const x = d(caps, ['valor', 'finale']); const s = start(x); s.song = { heroId: 'lio', action: 'valor', since: s.round - 1 }; return cast(x, s, 'lio', 'finale', 'lio'); };
    const plain = finale({}), on = finale({ lio4: 30 });
    expect(plain.turns[0]!.state.song).toBeNull();
    expect(on.turns[0]!.state.song).toMatchObject({ heroId: 'lio', action: 'valor', since: on.turns[0]!.round });
    expect(dealt(on.turns[0]!.events, 'lio', 'f1')).toBeLessThan(dealt(plain.turns[0]!.events, 'lio', 'f1'));
  });
});
