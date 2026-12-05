import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { resolveCommand, currentHeroId, targetOptions } from '../src/core/battle/engine';
import type { Command, EncounterDefinition, BattleState } from '../src/core/battle/types';
import { encounterById as lookup } from '../src/content/encounters/catalog';
import { MAPS } from '../src/content/world/maps';
import { towerRules } from '../src/content/world/tower';
import { emptyBook, type CommandReply } from '../src/core/command/command-envelope';
import { applyCommand, type CommandContext } from '../src/core/command/game-command';
import { sequenceSeeds } from '../src/core/command/seed-source';
import { parseGame, SAVE_VERSION, type Game } from '../src/core/save/expedition-save';
import { newProfile } from '../src/core/world/profile';
import {
  segmentStart, towerBattle, towerBook, towerEncounter, towerEntry, towerOpenFloors, towerRestart, towerStart, towerStartReason, towerState,
} from '../src/core/world/tower';
import type { MapDefinition, Profile, ProfileResult, TowerFloor } from '../src/core/world/types';
import { levelXp } from '../src/core/world/world';
import { GameHost, memoryStore } from '../src/server/game-host';
import { ledgerRows } from '../src/server/ledger';
import { GAME_CONTEXT } from '../src/server/worker';
import { VERSION } from './fixtures/server-fakes';
import { battleLesson } from '../src/ui/tutorial';

// TOWER-1 (OD-65, docs/design/TOWER_PLAN_TH.md): the Tower of Fate's rules. Rule tests run on a stand-in climb (easy
// floors that any team wins, one floor nobody wins) so they do not move with the draft numbers; the real floors 1–10 are
// checked for shape here and for winnability in tests/tower-sim.test.ts.
const easy = (reward: TowerFloor['reward']): TowerFloor => ({ encounterId: 'slime-pair', kind: 'battle', level: 1, reward });
const wall: TowerFloor = { encounterId: 'crystal-giant', kind: 'boss', level: 40, percent: 400, reward: { ore: 0, gold: 1 } };
const stand: MapDefinition['tower'] = { ...towerRules, floors: [
  easy({ ore: 0, gold: 5, shard: 1 }), easy({ ore: 0, gold: 5, tomes: 2 }), wall, easy({ ore: 0, gold: 5 }), easy({ ore: 0, gold: 10, shard: 2 }),
  easy({ ore: 0, gold: 5, shard: 1 }), easy({ ore: 0, gold: 5 }), easy({ ore: 0, gold: 5 }), easy({ ore: 0, gold: 5 }), easy({ ore: 30, gold: 15, dust: 10, tickets: 2 }),
] };
const maps: MapDefinition[] = MAPS.map(m => ({ ...m, tower: stand }));
const home = maps[0]!;
const lake = MAPS.find(m => m.chapter === 4)!;
const TEAM = ['guardian', 'tracer', 'weaver', 'healer', 'metta'];
const camp = (patch: Partial<Profile> = {}): Profile => {
  const p = newProfile(home, 9, TEAM);
  return { ...p, tutorialDone: true, commander: { name: 'หอ', crest: 'star', color: 'gold', camp: 'ค่ายหอ' }, campXp: levelXp(home, 16),
    cleared: MAPS.filter(m => m.chapter <= 4).map(m => m.id), bank: { ore: 0, gold: 0, shard: 0, dust: 0 }, ...patch };
};
const ok = (r: ProfileResult | { profile: Profile; event: { type: string } }): Profile => { expect(r.event.type).not.toBe('blocked'); return r.profile; };

// Plays the floor's battle to its end with the advisor (else the first legal attack) and returns every committed turn.
function play(profile: Profile, mapList: readonly MapDefinition[] = maps, plain = false): Command[] {
  const data = towerEncounter(profile, mapList[0]!, lookup, towerBook(profile).floor)!; let s = towerState(profile, mapList[0]!, lookup)!;
  for (let n = 0; s.outcome === 'active' && n < 400; n++) s = resolveCommand(s, data, next(s, data, plain)).state;
  return s.commands;
}
function next(s: BattleState, data: EncounterDefinition, plain: boolean): Command {
  const l = plain ? undefined : battleLesson(s, data);
  if (l) return { beat: s.beat, heroId: l.heroId, action: l.action, targetId: l.targetId, ...(l.recipientId ? { recipientId: l.recipientId } : {}),
    ...(l.cooldownAction ? { cooldownAction: l.cooldownAction } : {}), ...(l.cooldownTargetId ? { cooldownTargetId: l.cooldownTargetId } : {}) };
  const hero = currentHeroId(s, data)!; const t = targetOptions(s, data, hero, 'attack').find(o => o.valid)!;
  return { beat: s.beat, heroId: hero, action: 'attack', targetId: t.id };
}
// Begins the next floor and fights it out.
function climb(profile: Profile, mapList: readonly MapDefinition[] = maps): ProfileResult {
  const started = ok(towerStart(profile, mapList, lookup, towerBook(profile).floor));
  return towerBattle(started, mapList, lookup, play(started, mapList)) as ProfileResult;
}

describe('TOWER-1 content: floors 1–10', () => {
  it('has ten fixed floors from maps 1–5: an elite on 5, a boss on 10, one battle each, rewards per T7', () => {
    expect(towerRules.floors).toHaveLength(10); expect(towerRules.segment).toBe(5);
    expect(towerRules.gates).toEqual([{ floors: 10, chapter: 4 }, { floors: 20, chapter: 6 }, { floors: 30, chapter: 8 }]);
    const mapEncounters = new Set(MAPS.flatMap(m => [...m.zones.flatMap(z => z.pool.map(p => p.encounterId)), ...m.elites.map(e => e.encounterId), m.bossEncounterId]));
    towerRules.floors.forEach((f, i) => {
      expect(lookup(f.encounterId), f.encounterId).toBeDefined();
      expect(mapEncounters.has(f.encounterId), f.encounterId).toBe(true);
      expect(f.kind).toBe((i + 1) % 10 === 0 ? 'boss' : (i + 1) % 5 === 0 ? 'elite' : 'battle');
      // Ordinary floors pay star shards or tomes; the boss floor tickets and materials; gold stays small everywhere.
      if (f.kind === 'boss') expect(f.reward.tickets).toBeGreaterThan(0); else expect((f.reward.shard ?? 0) + (f.reward.tomes ?? 0)).toBeGreaterThan(0);
      expect(f.reward.gold).toBeLessThanOrEqual(15);
    });
    // The boss floor keeps an announced mechanic (OD-09): a charge or another telegraphed move.
    const boss = lookup(towerRules.floors[9]!.encounterId)!;
    expect(boss.intents.some(i => i.charge || i.mend || i.unstoppable)).toBe(true);
    for (const m of MAPS) expect(m.tower).toBe(towerRules);
  });

  it('builds each floor at its fixed level and strength, whoever climbs (no scaling to the player)', () => {
    const real = MAPS; const a = camp(); const b = camp({ campXp: levelXp(home, 20) });
    for (let floor = 1; floor <= 10; floor++) {
      const x = towerEncounter(a, real[0]!, lookup, floor)!, y = towerEncounter(b, real[0]!, lookup, floor)!;
      expect(x.enemies).toEqual(y.enemies); expect(x.intents).toEqual(y.intents); expect(x.level).toBe(towerRules.floors[floor - 1]!.level);
    }
    // Traits land on the named foes with the trait numbers.
    const f2 = towerEncounter(a, real[0]!, lookup, 2)!;
    expect(f2.enemies.find(e => e.id === 'f1')!.traits).toContain('thorns'); expect(f2.rules.traits).toBeDefined();
    // Boss mechanics only on the boss floor: the elite floor's serpent fights without its boss flag.
    expect(towerEncounter(a, real[0]!, lookup, 5)!.enemies.some(e => e.boss)).toBe(false);
    expect(towerEncounter(a, real[0]!, lookup, 10)!.enemies.some(e => e.boss)).toBe(true);
  });
});

describe('TOWER-1 rules', () => {
  it('opens floors 1–10 with map 4’s first clear; floors 11+ wait for maps 6/8 and content', () => {
    const before = camp({ cleared: MAPS.filter(m => m.chapter <= 3).map(m => m.id) });
    expect(towerOpenFloors(before, maps)).toBe(0); expect(towerStartReason(before, maps, lookup, 1)).toBe('locked');
    expect(camp().cleared).toContain(lake.id);
    expect(towerOpenFloors(camp(), maps)).toBe(10); expect(towerStartReason(camp(), maps, lookup, 1)).toBe('');
    expect(towerStartReason(camp(), maps, lookup, 2)).toBe('stale');
    expect(towerStartReason(camp({ tower: { best: 10, floor: 11 } }), maps, lookup, 11)).toBe('closed');
  });

  it('a won floor carries HP, pays its first clear once and moves on; the segment rests after floor 5', () => {
    const p = camp(); const r = climb(p);
    expect(r.event).toMatchObject({ type: 'towerCleared', floor: 1, first: true, reward: stand.floors[0]!.reward, rest: false });
    expect(r.profile.bank).toEqual({ ore: 0, gold: 5, shard: 1, dust: 0 });
    const book = r.profile.tower!; expect(book).toMatchObject({ best: 1, floor: 2 }); expect(book.battle).toBeUndefined();
    const data = towerEncounter(p, home, lookup, 1)!; const s = towerState(ok(towerStart(p, maps, lookup, 1)), home, lookup)!;
    expect(s.heroes.map(h => h.hp)).toEqual(data.heroes.map(h => h.maxHp));
    // The next floor enters with the HP the first one left.
    const after = towerEntry(r.profile, towerEncounter(r.profile, home, lookup, 2)!).hp;
    expect(after).toEqual(book.hp);
    // Floors 2, (skip the wall) …: put the climb at floor 4 and win 4 and 5.
    let q: Profile = { ...r.profile, tower: { best: 3, floor: 4, hp: { ...book.hp } } };
    q = climb(q).profile; const five = climb(q);
    expect(five.event).toMatchObject({ type: 'towerCleared', floor: 5, rest: true });
    expect(five.profile.tower).toEqual({ best: 5, floor: 6 });
  });

  it('a lost floor sends the climb back to the segment start at full HP; nothing is lost and nothing is paid twice', () => {
    let p = camp(); p = climb(p).profile; p = climb(p).profile; // floors 1–2 cleared, paid
    const paid = structuredClone(p.bank); const tomes = structuredClone(p.tomes);
    const lost = climb(p);
    expect(lost.event).toEqual({ type: 'towerLost', floor: 3, back: 1 });
    expect(lost.profile.tower).toEqual({ best: 2, floor: 1 });
    expect(lost.profile.bank).toEqual(paid); expect(lost.profile.items).toEqual(p.items);
    // Clearing floors 1–2 again pays nothing.
    const again = climb(lost.profile);
    expect(again.event).toMatchObject({ type: 'towerCleared', floor: 1, first: false }); expect('reward' in again.event).toBe(false);
    const twice = climb(again.profile);
    expect(twice.profile.bank).toEqual(paid); expect(twice.profile.tomes).toEqual(tomes);
    expect(segmentStart(home, 3)).toBe(1); expect(segmentStart(home, 6)).toBe(6); expect(segmentStart(home, 10)).toBe(6);
  });

  it('locks the camp while a battle is in progress; team changes between floors; downed heroes sit out until the rest', () => {
    const ctx: CommandContext = { home, maps, lookup, seeds: sequenceSeeds([1, 2, 3]) };
    const g: Game = { profile: camp({ party: { deployed: TEAM.slice(0, 4), reserve: [] } }), run: null };
    const started = applyCommand(g, { kind: 'towerStart', floor: 1 }, ctx);
    if (!('game' in started)) throw new Error(started.rejected);
    expect(started.events).toEqual([{ type: 'towerStarted', floor: 1 }]);
    expect(applyCommand(started.game, { kind: 'placeMember', heroId: 'metta', group: 'deployed' }, ctx)).toEqual({ rejected: 'inTower' });
    expect(applyCommand(started.game, { kind: 'depart', hard: false }, ctx)).toEqual({ rejected: 'inTower' });
    expect(applyCommand(started.game, { kind: 'towerStart', floor: 1 }, ctx)).toEqual({ rejected: 'battle' });
    // Turns are recorded as they are committed; a rewrite or an illegal turn is refused.
    const list = play(started.game.profile);
    const one = applyCommand(started.game, { kind: 'towerBattle', commands: list.slice(0, 1) }, ctx);
    if (!('game' in one)) throw new Error(one.rejected);
    expect(one.events).toEqual([]); expect(one.game.profile.tower!.battle!.commands).toHaveLength(1);
    expect(applyCommand(one.game, { kind: 'towerBattle', commands: [] }, ctx)).toEqual({ rejected: 'rewrite' });
    expect(applyCommand(one.game, { kind: 'towerBattle', commands: [list[0]!, { ...list[1]!, beat: 999 }] }, ctx)).toEqual({ rejected: 'illegal' });
    const won = applyCommand(one.game, { kind: 'towerBattle', commands: list }, ctx);
    if (!('game' in won)) throw new Error(won.rejected);
    expect(won.events[0]).toMatchObject({ type: 'towerCleared', floor: 1 });
    // Between floors the camp is open again: swap in the fifth hero.
    const swapped = applyCommand(won.game, { kind: 'placeMember', heroId: 'metta', group: 'deployed' }, ctx);
    expect('game' in swapped).toBe(true);
    // A hero downed in this segment cannot be fielded until the rest; benching them lets the climb go on.
    const hurt: Profile = { ...won.game.profile, tower: { ...won.game.profile.tower!, hp: { ...won.game.profile.tower!.hp, tracer: 0 } } };
    expect(towerStartReason(hurt, maps, lookup, 2)).toBe('downed');
    expect(towerStartReason({ ...hurt, party: { deployed: ['guardian', 'weaver', 'healer', 'metta'], reserve: [] } }, maps, lookup, 2)).toBe('');
  });

  it('gives up a battle as a loss, or goes back to the segment start by choice', () => {
    const started = ok(towerStart(camp(), maps, lookup, 1));
    const gaveUp = towerRestart(started, maps);
    expect(gaveUp.event).toEqual({ type: 'towerLost', floor: 1, back: 1, forfeit: true }); expect(gaveUp.profile.tower).toEqual({ best: 0, floor: 1 });
    expect(towerRestart(gaveUp.profile, maps).event).toEqual({ type: 'blocked', reason: 'fresh' });
    const two = climb(camp()).profile;
    expect(towerRestart(two, maps)).toMatchObject({ event: { type: 'towerRestarted', floor: 1 }, profile: { tower: { best: 1, floor: 1 } } });
  });

  it('refuses a first clear whose reward would not fit; replays give the same result every time', () => {
    const full = camp({ bank: { ore: 0, gold: 99_999_999, shard: 0, dust: 0 } });
    expect(towerStartReason(full, maps, lookup, 1)).toBe('full');
    const started = ok(towerStart(camp(), maps, lookup, 1)); const list = play(started);
    const a = towerBattle(started, maps, lookup, list), b = towerBattle(structuredClone(started), maps, lookup, list);
    expect(a).toEqual(b);
    // The state the device shows mid-battle (preview) equals the replay of the same turns.
    const mid = towerBattle(started, maps, lookup, list.slice(0, 3)).profile;
    const data = towerEncounter(mid, home, lookup, 1)!;
    expect(towerState(mid, home, lookup)).toEqual(list.slice(0, 3).reduce((s, c) => resolveCommand(s, data, c).state, towerState(started, home, lookup)!));
  });
});

describe('TOWER-1 save v77', () => {
  const ctxMaps = maps; const save = (g: Game, version = SAVE_VERSION) => JSON.stringify({ version, profile: g.profile, run: g.run });
  it('round-trips the book and a battle in progress (replayed); refuses forged turns and a run beside a battle', () => {
    expect(SAVE_VERSION).toBe(78);
    const started = ok(towerStart(climb(camp()).profile, maps, lookup, 2)); const list = play(started);
    const mid = towerBattle(started, maps, lookup, list.slice(0, 2)).profile;
    const g: Game = { profile: mid, run: null };
    expect(parseGame(save(g), home, lookup, ctxMaps).profile.tower).toEqual(mid.tower);
    const forged = structuredClone(g); forged.profile.tower!.battle!.commands[1] = { ...forged.profile.tower!.battle!.commands[1]!, targetId: 'nobody' };
    expect(() => parseGame(save(forged), home, lookup, ctxMaps)).toThrow();
    const ended = structuredClone(g); ended.profile.tower!.battle!.commands = list;
    expect(() => parseGame(save(ended), home, lookup, ctxMaps)).toThrow();
    const bad = structuredClone(g); bad.profile.tower!.floor = 4;
    expect(() => parseGame(save(bad), home, lookup, ctxMaps)).toThrow();
    const hpAtStart = structuredClone(g); hpAtStart.profile.tower = { best: 5, floor: 6, hp: { guardian: 10 } };
    expect(() => parseGame(save(hpAtStart), home, lookup, ctxMaps)).toThrow();
    // A battle saved under other floors restarts on the same floor with the same HP.
    const old = structuredClone(g); old.profile.tower!.battle!.version = 1;
    expect(parseGame(save(old), home, lookup, ctxMaps).profile.tower).toEqual({ ...mid.tower, battle: { version: mid.tower!.battle!.version, commands: [] } });
    // A v76 save has no tower and loads as never entered.
    const v76: Game = { profile: camp(), run: null };
    expect(parseGame(save(v76, 76), home, lookup, ctxMaps).profile.tower).toBeUndefined();
  });
});

describe('TOWER-1 on the server', () => {
  it('receipts each first clear as tower:main:<floor> once; a re-clear writes no row', () => {
    expect(ledgerRows([{ type: 'towerCleared', floor: 3, first: true, reward: { ore: 0, gold: 5 }, rest: false, rounds: 4 }], 0, 20_000, 1, 0))
      .toEqual([{ receipt: 'tower:main:3', seq: 1, kind: 'tower', period: 'd20000', ref: '3', reward: { ore: 0, gold: 5 }, day: 20_000, at: 0 }]);
    expect(ledgerRows([{ type: 'towerCleared', floor: 3, first: false, rest: false, rounds: 4 }], 0, 20_000, 1, 0)).toEqual([]);

    const store = memoryStore(); const game: Game = { profile: camp(), run: null };
    store.state = { game, book: emptyBook() }; store.snapshots.push({ seq: 0, game, origin: 'import', at: 0 });
    const context = { ...GAME_CONTEXT, maps, home };
    let n = 0, rid = 0; const h = new GameHost(store, context, () => 101 + n++, VERSION, () => 1_800_000_000_000);
    const sha = (v: unknown) => createHash('sha256').update(JSON.stringify(v)).digest('hex');
    const send = (command: unknown) => { const seq = h.view().lastSeq + 1; return h.command({ requestId: `tower-${String(++rid).padStart(12, '0')}`, seq, command }, sha(command)).body as CommandReply; };
    const climbOnline = () => {
      expect(send({ kind: 'towerStart', floor: store.load()!.game!.profile.tower?.floor ?? 1 })).toMatchObject({ status: 'applied' });
      return send({ kind: 'towerBattle', commands: play(store.load()!.game!.profile) });
    };
    expect(climbOnline()).toMatchObject({ status: 'applied', receipts: ['tower:main:1'] });
    expect(climbOnline()).toMatchObject({ status: 'applied', receipts: ['tower:main:2'] });
    expect(climbOnline()).toMatchObject({ status: 'applied', events: [{ type: 'towerLost', floor: 3, back: 1 }] });
    const again = climbOnline(); expect(again).toMatchObject({ status: 'applied' }); expect('receipts' in again && again.receipts).toBeFalsy();
    expect(store.ledger().map(r => r.receipt)).toEqual(['tower:main:1', 'tower:main:2']);
    expect(h.verify()).toMatchObject({ ok: true });
  });
});
