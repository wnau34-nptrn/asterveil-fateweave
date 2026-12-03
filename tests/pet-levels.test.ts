import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { encounterById as lookup } from '../src/content/encounters/catalog';
import { chapterOne as home } from '../src/content/world/chapter1';
import { lakeMap } from '../src/content/world/chapter-lake';
import { MAPS as maps } from '../src/content/world/maps';
import { canonicalJson, emptyBook, type CommandReply } from '../src/core/command/command-envelope';
import { applyCommand, isRejected, parseCommand, type CommandContext } from '../src/core/command/game-command';
import { sequenceSeeds } from '../src/core/command/seed-source';
import { createBattle, PET_SOURCE, resolveCommand } from '../src/core/battle/engine';
import { autoCommand } from '../src/core/battle/auto';
import { parseGame, SAVE_VERSION, type Game } from '../src/core/save/expedition-save';
import { bagsEaten, bagsTo, feedPet, feedReason, petLevelCap, runPet, settlePetShards, spareShards } from '../src/core/world/pets';
import { depart, newProfile } from '../src/core/world/profile';
import type { PetBook, Profile } from '../src/core/world/types';
import { levelXp } from '../src/core/world/world';
import { wbDamage, wbEncounter } from '../src/core/world/world-boss';
import { ledgerRows } from '../src/server/ledger';
import { GameHost, memoryStore } from '../src/server/game-host';
import { GAME_CONTEXT } from '../src/server/worker';
import { VERSION } from './fixtures/server-fakes';

// PET-6 (OD-63 §5.3, owner 2026-11-28 “อัพด้วยการเอาทองไปซื้ออาหารสัตว์ ตอนนี้ทองเฟ้อไป”): food bought with gold (15 a
// bag, Lv n → n+1 eats n bags), spare egg shards as free food, a level cap of camp level / 3, elite egg shards at
// settling, the server ledger, and the World Boss pet whose own strikes are not counted.
const commander = { name: 'ทดสอบ', crest: 'star', color: 'gold', camp: 'ค่ายทดสอบ' };
const upTo = (id: string) => maps.slice(0, maps.findIndex(m => m.id === id) + 1).map(m => m.id);
const atLevel = (level: number) => levelXp(home, level);
const book = (patch: Partial<PetBook> = {}): PetBook => ({ eggs: 0, shards: 0, owned: [{ kind: 'meadow_fox', level: 1, exp: 0 }], chosen: 'meadow_fox', from: ['moon-lake'], ...patch });
const base = (camp: number, patch: Partial<Profile> = {}): Profile => {
  const p: Profile = { ...newProfile(home, 5), tutorialDone: true, commander, cleared: upTo('crystal-mine'), campXp: atLevel(camp), pets: book(), ...patch };
  p.bank = { ...p.bank, gold: 5000 }; return p;
};
const ok = <T extends { event: { type: string } }>(r: T): T => { if (r.event.type === 'blocked') throw new Error((r.event as unknown as { reason: string }).reason); return r; };
const ctx = (): CommandContext => ({ home, maps, lookup, seeds: sequenceSeeds([1]) });
const fox = (p: Profile) => p.pets!.owned.find(x => x.kind === 'meadow_fox')!;

describe('PET-6 content (draft numbers)', () => {
  it('15 gold a bag, cap camp level / 3, one egg shard per elite on maps 4 and 5', () => {
    expect(home.pets).toMatchObject({ foodGold: 15, campLevelsPerLevel: 3, eliteShards: 1, eliteShardMaps: ['moon-lake', 'crystal-mine'] });
    // Lv1 → Lv10 eats 1 + 2 + … + 9 = 45 bags = 675 gold (§5.3).
    expect(bagsTo({ level: 1, exp: 0 }, 10) * home.pets.foodGold).toBe(675);
  });
  it('the cap follows the camp level: below 6 → 1, 6 → 2, 19 → 6, 30 → 10', () => {
    expect([1, 5, 6, 8, 9, 19, 30].map(l => petLevelCap({ campXp: atLevel(l) }, home))).toEqual([1, 1, 2, 2, 3, 6, 10]);
  });
});

describe('PET-6 feeding', () => {
  it('Lv n → n+1 eats n bags; a partial bag count is kept as food toward the next level', () => {
    let p = base(30);
    p = ok(feedPet(p, maps, home, 'meadow_fox', 1, 'gold')).profile; expect(fox(p)).toMatchObject({ level: 2, exp: 0 });
    p = ok(feedPet(p, maps, home, 'meadow_fox', 1, 'gold')).profile; expect(fox(p)).toMatchObject({ level: 2, exp: 1 });
    const r = ok(feedPet(p, maps, home, 'meadow_fox', 4, 'gold'));
    // 1 more bag finishes Lv2 → 3, then 3 bags make Lv3 → 4.
    expect(fox(r.profile)).toMatchObject({ level: 4, exp: 0 });
    expect(r.event).toEqual({ type: 'petFed', kind: 'meadow_fox', bags: 4, gold: 60, shards: 0, level: 4, exp: 0, fed: 6 });
    expect(r.profile.bank.gold).toBe(5000 - 6 * 15);
    expect(bagsEaten(fox(r.profile))).toBe(6);
  });
  it('feeding to the top: 45 bags, 675 gold, exp 0 at Lv10, then capped', () => {
    const r = ok(feedPet(base(30), maps, home, 'meadow_fox', 45, 'gold'));
    expect(fox(r.profile)).toEqual({ kind: 'meadow_fox', level: 10, exp: 0 }); expect(r.profile.bank.gold).toBe(5000 - 675);
    expect(feedReason(r.profile, maps, home, 'meadow_fox', 1, 'gold')).toBe('cap');
    expect(feedReason(base(30), maps, home, 'meadow_fox', 46, 'gold')).toBe('cap');
  });
  it('the camp-level cap stops food that would carry the pet past it', () => {
    const p = base(9); // cap 3: 1 + 2 = 3 bags
    expect(feedReason(p, maps, home, 'meadow_fox', 4, 'gold')).toBe('cap');
    const r = ok(feedPet(p, maps, home, 'meadow_fox', 3, 'gold')); expect(fox(r.profile)).toMatchObject({ level: 3, exp: 0 });
    expect(feedReason(r.profile, maps, home, 'meadow_fox', 1, 'gold')).toBe('cap');
    expect(feedReason(base(5), maps, home, 'meadow_fox', 1, 'gold')).toBe('cap');
  });
  it('refuses without gold, an unhatched kind, a bad count, or before pets open', () => {
    const poor = base(30); poor.bank.gold = 29;
    expect(feedReason(poor, maps, home, 'meadow_fox', 2, 'gold')).toBe('gold');
    expect(feedReason(poor, maps, home, 'meadow_fox', 1, 'gold')).toBe('');
    expect(feedReason(base(30), maps, home, 'thicket_piglet', 1, 'gold')).toBe('unowned');
    for (const bags of [0, -1, 1.5]) expect(feedReason(base(30), maps, home, 'meadow_fox', bags, 'gold')).toBe('bags');
    expect(feedReason(base(30, { cleared: upTo('rift-line') }), maps, home, 'meadow_fox', 1, 'gold')).toBe('locked');
    expect(feedPet(poor, maps, home, 'meadow_fox', 2, 'gold')).toEqual({ profile: poor, event: { type: 'blocked', reason: 'gold' } });
  });
  it('spare egg shards are free food; shards still needed for the kinds to hatch are kept', () => {
    // Five kinds still to hatch, one egg in hand: 4 × 10 shards are kept for eggs.
    expect(spareShards(book({ eggs: 1, shards: 43 }), home)).toBe(3);
    expect(spareShards(book({ shards: 50 }), home)).toBe(0);
    const p = base(30, { pets: book({ eggs: 1, shards: 43 }) });
    expect(feedReason(p, maps, home, 'meadow_fox', 4, 'shards')).toBe('shards');
    const r = ok(feedPet(p, maps, home, 'meadow_fox', 3, 'shards'));
    expect(r.event).toMatchObject({ gold: 0, shards: 3, level: 3, exp: 0 }); expect(r.profile.pets!.shards).toBe(40); expect(r.profile.bank.gold).toBe(5000);
  });
  it('the run brings the fed level; the save keeps level and food', () => {
    const p = ok(feedPet(base(30), maps, home, 'meadow_fox', 7, 'gold')).profile;
    expect(runPet(p)).toEqual({ kind: 'meadow_fox', level: 4 });
    expect(fox(p)).toMatchObject({ level: 4, exp: 1 });
    const game: Game = { profile: p, run: null };
    expect(parseGame(JSON.stringify({ version: SAVE_VERSION, profile: p, run: null }), home, lookup, maps).profile.pets).toEqual(game.profile.pets);
  });
  it('is a camp command with a checked shape and refused on the map', () => {
    expect(parseCommand({ kind: 'feedPet', pet: 'meadow_fox', bags: 2, food: 'gold' })).toEqual({ kind: 'feedPet', pet: 'meadow_fox', bags: 2, food: 'gold' });
    expect(parseCommand({ kind: 'feedPet', pet: 'meadow_fox', bags: 2, food: 'ore' })).toBeUndefined();
    expect(parseCommand({ kind: 'feedPet', pet: 'wolf', bags: 2, food: 'gold' })).toBeUndefined();
    const p = base(30); const run = depart(p, lakeMap, lookup, 9);
    const r = applyCommand({ profile: run.profile, run: run.run }, { kind: 'feedPet', pet: 'meadow_fox', bags: 1, food: 'gold' }, ctx());
    expect(isRejected(r)).toBe(true);
  });
});

describe('PET-6 elite egg shards', () => {
  const settled = (p: Profile, mapId: string, elites: string[], respawns: Record<string, number> = {}) => {
    const run = { ...depart(p, lakeMap, lookup, 9).run, mapId, elitesDefeated: elites, respawns };
    const q = structuredClone(p); return { paid: settlePetShards(q, run, lakeMap), profile: q };
  };
  it('each elite beaten on maps 4/5 pays one shard (a respawned elite beaten again counts again)', () => {
    expect(settled(base(20), 'moon-lake', ['e1', 'e2']).paid).toBe(2);
    expect(settled(base(20), 'crystal-mine', ['e1'], { e1: 2, e2: 1 }).paid).toBe(4);
    expect(settled(base(20), 'rift-line', ['e1']).paid).toBe(0);
    expect(settled(base(20, { pets: undefined }), 'moon-lake', ['e1']).paid).toBe(0);
    const full = settled(base(20, { pets: book({ shards: home.pets.shardCap - 1 }) }), 'moon-lake', ['e1', 'e2']);
    expect(full.paid).toBe(1); expect(full.profile.pets!.shards).toBe(home.pets.shardCap);
  });
  it('settling reports them and the ledger writes one receipt for the expedition', () => {
    const rows = ledgerRows([{ type: 'petShards', shards: 2, serial: 14 }], 0, 100, 3, 0);
    expect(rows).toEqual([{ receipt: 'pet:shards:14', seq: 3, kind: 'pet', period: 'd100', ref: 'elite', reward: { ore: 0, gold: 0 }, day: 100, at: 0, shards: 2 }]);
  });
});

describe('PET-6 server ledger', () => {
  it('each feeding commits its own receipt with the gold spent, and the log replays', () => {
    const game: Game = { profile: base(30), run: null };
    const store = memoryStore(); store.state = { game, book: emptyBook() }; store.snapshots.push({ seq: 0, game, origin: 'import', at: 0 });
    let n = 0, rid = 0;
    const host = new GameHost(store, GAME_CONTEXT, () => 7001 + 13 * n++, VERSION, () => 1_800_000_000_000);
    const sha = (v: unknown) => createHash('sha256').update(canonicalJson(v)).digest('hex');
    const send = (command: unknown) => host.command({ requestId: `req-${String(++rid).padStart(16, '0')}`, seq: host.view().lastSeq + 1, command }, sha(command)).body as CommandReply;
    const a = send({ kind: 'feedPet', pet: 'meadow_fox', bags: 3, food: 'gold' }); if (a.status !== 'applied') throw new Error(a.status);
    expect(a.receipts).toEqual(['pet:feed:meadow_fox:3']);
    const b = send({ kind: 'feedPet', pet: 'meadow_fox', bags: 1, food: 'gold' }); if (b.status !== 'applied') throw new Error(b.status);
    expect(b.receipts).toEqual(['pet:feed:meadow_fox:4']);
    expect(send({ kind: 'feedPet', pet: 'meadow_fox', bags: 99, food: 'gold' }).status).toBe('rejected');
    expect(b.view.profile.pets!.owned[0]).toEqual({ kind: 'meadow_fox', level: 3, exp: 1 });
    expect(b.view.profile.bank.gold).toBe(5000 - 4 * 15);
    expect(store.ledger().filter(r => r.kind === 'pet').map(r => [r.receipt, r.ref, r.reward.gold])).toEqual([['pet:feed:meadow_fox:3', 'meadow_fox:3:gold', -45], ['pet:feed:meadow_fox:4', 'meadow_fox:1:gold', -15]]);
    expect(host.verify()).toMatchObject({ ok: true });
  });
});

describe('PET-6 World Boss pet (OD-63 Q5: usable, its own damage not counted)', () => {
  const team = (p: Profile) => p;
  it('the chosen pet comes along at its level; none chosen = no pet', () => {
    const p = team(ok(feedPet(base(30), maps, home, 'meadow_fox', 45, 'gold')).profile);
    const data = wbEncounter(p, home, lookup)!;
    expect(data.pet).toEqual({ kind: 'meadow_fox', assist: 'strike', power: 10, every: 3, level: 10 });
    const none = structuredClone(p); delete none.pets!.chosen;
    const petless = wbEncounter(none, home, lookup)!;
    expect(petless.pet).toBeUndefined();
    expect(data.version).toBe(petless.version + 1);
  });
  it("the fox's strikes on the boss are left out of the attempt's damage", () => {
    const p = ok(feedPet(base(30), maps, home, 'meadow_fox', 45, 'gold')).profile;
    // Only the boss stands: the fox's strike lands on it.
    const full = wbEncounter(p, home, lookup)!; const data = { ...full, enemies: full.enemies.filter(e => e.boss), intents: full.intents.filter(i => i.sourceId === full.enemies.find(e => e.boss)!.id) };
    let s = createBattle(data); let petHits = 0;
    while (s.outcome === 'active' && s.round <= 6) {
      const r = resolveCommand(s, data, autoCommand(s, data)!); s = r.state;
      petHits += r.events.filter(e => e.sourceId === PET_SOURCE && e.type === 'counter').reduce((a, e) => a + (e.amount ?? 0), 0);
    }
    expect(petHits).toBeGreaterThan(0);
    const boss = data.enemies.find(e => e.boss)!; const lost = boss.maxHp - s.enemies.find(e => e.id === boss.id)!.hp;
    expect(wbDamage(s, data)).toBe(lost - petHits);
  });
});
