import { describe, expect, it } from 'vitest';
import { autoCommand } from '../src/core/battle/auto';
import { createBattle, currentHeroId, hitBonus, nextPetRound, PET_SOURCE, petPlan, previewCommand, replay, resolveCommand, roundOrder, withPet } from '../src/core/battle/engine';
import type { BattlePet, BattleState, Command, EncounterDefinition, PetAssist } from '../src/core/battle/types';
import { encounterById as lookup } from '../src/content/encounters/catalog';
import { veilSiege } from '../src/content/encounters/veil-siege';
import { chapterOne } from '../src/content/world/chapter1';
import { parseGame, SAVE_VERSION } from '../src/core/save/expedition-save';
import { battlePet, petAssistPower } from '../src/core/world/pet-blessings';
import { battleData, newExpedition } from '../src/core/world/world';
import { newProfile } from '../src/core/world/profile';
import { openField } from './fixtures/open-field';

// PET-4 (OD-63, docs/design/PET_SYSTEM_ANALYSIS_TH.md §5.1/§5.2b/§5.4): the pet's deterministic round-end assist.
// Foes get a lot of HP so a battle lasts long enough to see rounds 3 and 6 end, and their moves deal no damage so a
// state read early in a round still predicts the assist (`fighting` keeps the real moves).
const base: EncounterDefinition = (() => { const d = openField(veilSiege); return { ...d, enemies: d.enemies.map(e => ({ ...e, maxHp: 2000 })), intents: d.intents.map(i => ({ ...i, damage: 0 })) }; })();
const fighting: EncounterDefinition = { ...base, intents: openField(veilSiege).intents };
const pet = (assist: PetAssist, power = 6): BattlePet => ({ kind: 'test', assist, power, every: 3 });
const standing = (s: BattleState) => s.enemies.filter(e => e.hp > 0 && !e.absent);
const order = (s: BattleState, d: EncounterDefinition): Command => ({ beat: s.beat, heroId: currentHeroId(s, d)!, action: 'attack', targetId: [...standing(s)].sort((a, b) => b.hp - a.hp)[0]!.id });
// Plays plain attacks on the foe with the most HP; returns every command and the events each committed turn produced.
function play(d: EncounterDefinition, untilRound: number, tweak?: (s: BattleState) => void) {
  let s = createBattle(d); tweak?.(s); const commands: Command[] = []; const events: { round: number; e: ReturnType<typeof resolveCommand>['events'][number] }[] = [];
  while (s.outcome === 'active' && s.round < untilRound) {
    const c = order(s, d); const round = s.round; const r = resolveCommand(s, d, c);
    commands.push(c); events.push(...r.events.map(e => ({ round, e }))); s = r.state;
  }
  return { s, commands, events };
}
const petEvents = (events: ReturnType<typeof play>['events']) => events.filter(x => x.e.sourceId === PET_SOURCE);

describe('PET-4 assist timing and identity', () => {
  it('acts only as rounds 3 and 6 end, never in the SPD queue, and a battle without a pet is unchanged', () => {
    const d = withPet(base, pet('shield', 8));
    const { s, events } = play(d, 7);
    expect(s.round).toBe(7);
    expect([...new Set(petEvents(events).map(x => x.round))]).toEqual([3, 6]);
    for (let r = 1; r <= 7; r++) expect(roundOrder(s, d, r)).not.toContain(PET_SOURCE);
    expect(s.heroes.map(h => h.id)).not.toContain(PET_SOURCE);
    // Rounds 1–2 are identical with and without the pet; withPet(undefined) is the same encounter.
    expect(play(d, 3).s).toEqual(play(base, 3).s);
    expect(withPet(base, undefined)).toBe(base);
    expect(play(base, 7).events.some(x => x.e.sourceId === PET_SOURCE)).toBe(false);
  });
  it('rejects a broken pet and reports the next assist round', () => {
    expect(() => withPet(base, { ...pet('heal'), power: -1 })).toThrow();
    expect(() => withPet(base, { ...pet('heal'), every: 0 })).toThrow();
    const d = withPet(base, pet('heal'));
    expect(nextPetRound(createBattle(d), d)).toBe(3);
    expect(nextPetRound(play(d, 4).s, d)).toBe(6);
    expect(nextPetRound(createBattle(base), base)).toBeUndefined();
  });
});

describe('PET-4 the six assists', () => {
  // Hurts heroes before the battle so heals have something to do (lane 2 lowest by HP%).
  const hurt = (s: BattleState) => { s.heroes[0]!.hp = Math.floor(s.heroes[0]!.hp * 0.8); s.heroes[1]!.hp = Math.floor(s.heroes[1]!.hp * 0.3); };
  it('heal: one hero with the lowest HP%, capped at max HP; group heal: everyone standing, never the downed', () => {
    const d = withPet(base, pet('heal', 10));
    const before = play(d, 3, hurt).s; const plan = petPlan(before, d)!;
    const low = [...before.heroes].filter(h => h.hp > 0).sort((a, b) => a.hp / d.heroes.find(x => x.id === a.id)!.maxHp - b.hp / d.heroes.find(x => x.id === b.id)!.maxHp)[0]!;
    expect(plan.targets[0]).toBe(low.id);
    const heals = petEvents(play(d, 4, hurt).events).filter(x => x.round === 3);
    expect(heals).toHaveLength(1); expect(heals[0]!.e).toMatchObject({ type: 'heal', amount: 10 });
    const g = withPet(base, pet('groupHeal', 4));
    const downed = (s: BattleState) => { hurt(s); s.heroes[2]!.hp = 0; s.heroes[2]!.fell = true; };
    const out = play(g, 4, downed);
    const group = petEvents(out.events).filter(x => x.round === 3).map(x => x.e);
    expect(group.every(e => e.type === 'heal' && (e.amount ?? 0) <= 4)).toBe(true);
    expect(group.map(e => e.targetId)).not.toContain(out.s.heroes[2]!.id);
    expect(out.s.heroes[2]!.hp).toBe(0);
  });
  it('shield: a barrier on the hero with the lowest HP%', () => {
    const d = withPet(base, pet('shield', 8));
    const at3 = play(d, 3, hurt).s; const target = petPlan(at3, d)!.targets[0]!;
    const ev = petEvents(play(d, 4, hurt).events).map(x => x.e);
    expect(ev).toEqual([{ type: 'barrier', sourceId: PET_SOURCE, targetId: target, amount: 8, text: 'Pet shield.' }]);
  });
  it('mark strike: skips without a marked foe, else hits the marked foe with the least HP (fixed number, no fatigue)', () => {
    const d = withPet(base, pet('markStrike', 6));
    expect(petEvents(play(d, 4).events)).toEqual([]);
    const markBoth = (s: BattleState) => { s.enemies[0]!.markedUntil = 99; s.enemies[0]!.hp = 900; s.enemies[1]!.markedUntil = 99; s.enemies[1]!.hp = 500; };
    const tired = { ...d, heroes: d.heroes.map(h => ({ ...h, fatigue: 50 })) };
    for (const dd of [d, tired]) {
      const at3 = play(dd, 3, markBoth).s; const foe = at3.enemies[1]!;
      const ev = petEvents(play(dd, 4, markBoth).events).map(x => x.e);
      expect(ev).toEqual([{ type: 'counter', sourceId: PET_SOURCE, targetId: foe.id, amount: 6 + hitBonus({ ...at3 }, dd, foe.id), text: 'Pet strike.' }]);
    }
  });
  it('expose: marks the foe with the most HP for the next round and adds its bonus to hero hits', () => {
    const d = withPet(base, pet('expose', 3));
    const out = play(d, 4); const ev = petEvents(out.events).map(x => x.e);
    expect(ev).toHaveLength(1); const id = ev[0]!.targetId!;
    const foe = out.s.enemies.find(e => e.id === id)!;
    expect(foe.markedUntil).toBe(5); expect(foe.exposed).toEqual({ amount: 3, until: 5 });
    const plainState = structuredClone(out.s); delete plainState.enemies.find(e => e.id === id)!.exposed;
    expect(hitBonus(out.s, d, id) - hitBonus(plainState, d, id)).toBe(3);
    const after = play(d, 6).s.enemies.find(e => e.id === id)!;
    expect(after.exposed).toBeUndefined();
  });
  it('hasten: shortens the cooling skill of the hero who waits longest by one round', () => {
    const d = withPet(base, pet('hasten', 1)); const hero = d.heroes[1]!; const skill = hero.actions.find(a => a !== 'attack' && a !== 'revive')!;
    const cool = (s: BattleState) => { s.heroes[1]!.cooldowns[skill] = 9; };
    const ev = petEvents(play(d, 4, cool).events).map(x => x.e);
    expect(ev).toEqual([{ type: 'cooldown', sourceId: PET_SOURCE, targetId: hero.id, action: skill, amount: 1, text: 'Pet hasten.' }]);
    expect(play(d, 4, cool).s.heroes[1]!.cooldowns[skill]).toBe(8);
    expect(petEvents(play(d, 4).events)).toEqual([]);
  });
});

describe('PET-4 preview, replay, forecast and auto battle', () => {
  for (const assist of ['markStrike', 'heal', 'expose', 'shield', 'hasten', 'groupHeal'] as const) {
    it(`${assist}: preview equals the committed turn, and replay rebuilds the state`, () => {
      const d = withPet(base, pet(assist, 5));
      // The marked foe has less HP, so the plain attacks (on the foe with the most HP) never spend its mark.
      const mark = (s: BattleState) => { s.enemies[0]!.markedUntil = 99; s.enemies[0]!.hp = 1000; s.heroes[0]!.hp -= 20; };
      let s = play(d, 3, mark).s; let assisted = false;
      while (s.round === 3 && s.outcome === 'active') {
        const c = order(s, d); const preview = previewCommand(s, d, c); const real = resolveCommand(s, d, c);
        expect(preview).toEqual(real); s = real.state; assisted ||= real.events.some(e => e.sourceId === PET_SOURCE);
      }
      expect(s.round).toBe(4); expect(assisted).toBe(assist !== 'hasten');
      // The set-up above is not a command, so replay is checked on an untouched battle through two assists.
      const plain = play(d, 7);
      expect(replay(d, plain.commands)).toEqual(plain.s);
    });
  }
  it('the forecast plan is what the assist does when nothing else changes', () => {
    const d = withPet(base, pet('heal', 7));
    const hurt = (s: BattleState) => { s.heroes[3]!.hp = 5; };
    const at3 = play(d, 3, hurt).s; const plan = petPlan(at3, d)!;
    expect(plan.round).toBe(3);
    const ev = petEvents(play(d, 4, hurt).events).map(x => [x.e.targetId, x.e.amount]);
    expect(ev).toEqual(plan.targets.map((t, i) => [t, plan.amounts[i]]));
  });
  it('auto battle with a pet is deterministic and replays to the same state', () => {
    for (const assist of ['markStrike', 'heal', 'shield', 'groupHeal'] as const) {
      const d = withPet({ ...fighting, enemies: openField(veilSiege).enemies }, pet(assist, 6));
      let s = createBattle(d); const commands: Command[] = [];
      for (let i = 0; i < 400 && s.outcome === 'active'; i++) { const c = autoCommand(s, d); if (!c) break; commands.push(c); s = resolveCommand(s, d, c).state; }
      expect(replay(d, commands)).toEqual(s);
    }
  });
});

describe('PET-4 world and save', () => {
  const map = chapterOne;
  it('pet power runs from at1 (Lv1) to at10 (Lv10), and the run pet joins every battle but the prologue', () => {
    for (const def of map.pets.kinds) {
      expect(petAssistPower(def, 1, 10)).toBe(def.assist.at1); expect(petAssistPower(def, 10, 10)).toBe(def.assist.at10);
      for (let l = 2; l <= 10; l++) expect(petAssistPower(def, l, 10)).toBeGreaterThanOrEqual(petAssistPower(def, l - 1, 10));
    }
    expect(petAssistPower(map.pets.kinds[0]!, 5, 10)).toBe(6 + Math.floor(4 * 4 / 9));
    expect(battlePet({ pet: { kind: 'thicket_piglet', level: 10 } }, map)).toEqual({ kind: 'thicket_piglet', assist: 'heal', power: 10, every: 3 });
    expect(battlePet({}, map)).toBeUndefined();
    const run = newExpedition(map, lookup, 5, undefined, true); run.pet = { kind: 'fort_gargoyle_pup', level: 1 };
    run.battle = { kind: 'random', encounterId: map.tutorialEncounterId, entry: { ...run.hp }, commands: [] };
    expect(battleData(run, map, lookup)!.pet).toEqual({ kind: 'fort_gargoyle_pup', assist: 'shield', power: 8, every: 3 });
    run.battle = { ...run.battle, kind: 'tutorial' };
    expect(battleData(run, map, lookup)!.pet).toBeUndefined();
  });
  it('save v72: a v71 battle in progress with a pet restarts from its entry; without a pet it keeps its commands', () => {
    expect(SAVE_VERSION).toBe(72);
    const profile = newProfile(map, 1); const run = newExpedition(map, lookup, 9, undefined, true);
    run.battle = { kind: 'random', encounterId: map.tutorialEncounterId, entry: { ...run.hp }, commands: [] };
    const d = battleData(run, map, lookup)!; const s = createBattle(d);
    run.battle.commands = [{ beat: s.beat, heroId: currentHeroId(s, d)!, action: 'attack', targetId: standing(s).find(e => e.id.startsWith('f'))!.id }];
    const old = (r: typeof run) => JSON.stringify({ version: 71, profile, run: r });
    expect(parseGame(old(run), map, lookup)!.run!.battle!.commands).toHaveLength(1);
    const withPetRun = { ...structuredClone(run), pet: { kind: 'meadow_fox' as const, level: 1 } };
    expect(parseGame(old(withPetRun), map, lookup)!.run!.battle!.commands).toEqual([]);
    expect(parseGame(JSON.stringify({ version: 72, profile, run: withPetRun }), map, lookup)!.run!.battle!.commands).toHaveLength(1);
  });
});
