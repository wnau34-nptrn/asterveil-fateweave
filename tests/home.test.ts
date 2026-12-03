import { describe, expect, it } from 'vitest';
import { encounterById as lookup } from '../src/content/encounters/catalog';
import { chapterOne as home } from '../src/content/world/chapter1';
import { MAPS as maps } from '../src/content/world/maps';
import { applyCommand, isRejected, parseCommand, type CommandContext } from '../src/core/command/game-command';
import { sequenceSeeds } from '../src/core/command/seed-source';
import { parseGame, SAVE_VERSION } from '../src/core/save/expedition-save';
import { buyFurniture, buyReason, homeHeroOf, homeOf, moveFurniture, placeFurniture, placeReason, backdropOf, setHomeBackdrop, buyBackdrop, setHomeHero, setPetOut, storeFurniture, storedCount } from '../src/core/world/home';
import { newProfile } from '../src/core/world/profile';
import type { Profile } from '../src/core/world/types';
import { ledgerRows } from '../src/server/ledger';

// PET-HOME H3 (OD-64, save v75): furniture bought with gold (cosmetic only), the room layout, the home hero and the
// pets resting in the nest. Draft numbers from `content/world/rules.ts` `home`.
const r = home.home;
const open = (gold = 1000): Profile => {
  const p = newProfile(home, 17, ['guardian', 'tracer']); p.tutorialDone = true; p.cleared = maps.map(m => m.id); p.bank.gold = gold;
  p.pets = { eggs: 0, shards: 0, owned: [{ kind: 'meadow_fox', level: 1, exp: 0 }], chosen: 'meadow_fox', from: [] };
  return p;
};
const ok = <T extends { event: { type: string } }>(x: T): T => { expect(x.event.type).not.toBe('blocked'); return x; };
const why = (x: { event: { type: string; reason?: string } }) => x.event.type === 'blocked' ? x.event.reason : '';

describe('pet home rules', () => {
  it('starts with the starter room, which is a valid layout', () => {
    const h = homeOf(open(), r);
    expect(h.placed.map(p => [p.uid, p.id])).toEqual([[1, 'table_fruit'], [2, 'bench'], [3, 'rug_a'], [4, 'rug_b']]);
    expect(h.next).toBe(5); expect(h.bought).toBe(0);
    for (const p of h.placed) expect(placeReason({ ...h, placed: h.placed.filter(x => x.uid !== p.uid) }, r, p.id, p)).toBe('');
  });
  it('buys with gold into storage, once per command, up to the limit', () => {
    let p = open(220);
    const out = ok(buyFurniture(p, maps, home, 'bench'));
    expect(out.event).toEqual({ type: 'furnitureBought', item: 'bench', gold: 140, serial: 1 });
    p = out.profile; expect(p.bank.gold).toBe(80); expect(storedCount(homeOf(p, r), 'bench')).toBe(1);
    expect(buyReason(p, maps, home, 'bench')).toBe('gold');
    p.bank.gold = 10_000; p = ok(buyFurniture(p, maps, home, 'bench')).profile;
    expect(buyReason(p, maps, home, 'bench')).toBe('limit'); // starter 1 + 2 bought = 3
    const locked = newProfile(home, 1, ['guardian']); locked.bank.gold = 999;
    expect(why(buyFurniture(locked, maps, home, 'rug_b'))).toBe('locked');
  });
  it('places, moves, flips and stores pieces; refuses the nest, overlaps, the door and a cut-off cell', () => {
    let p = ok(buyFurniture(open(), maps, home, 'table_fruit')).profile;
    expect(why(placeFurniture(p, maps, home, 'table_fruit', { col: 1, row: 0 }, false))).toBe('nest');
    expect(why(placeFurniture(p, maps, home, 'table_fruit', { col: 6, row: 0 }, false))).toBe('overlap');
    expect(why(placeFurniture(p, maps, home, 'table_fruit', { col: 4, row: 5 }, false))).toBe('door');
    expect(why(placeFurniture(p, maps, home, 'table_fruit', { col: 11, row: 3 }, false))).toBe('bounds');
    p = ok(placeFurniture(p, maps, home, 'table_fruit', { col: 0, row: 3 }, true)).profile;
    expect(homeOf(p, r).placed.at(-1)).toEqual({ uid: 5, id: 'table_fruit', col: 0, row: 3, flip: true });
    expect(why(placeFurniture(p, maps, home, 'table_fruit', { col: 0, row: 4 }, false))).toBe('stored');
    // Two tables boxing in the cells under the bench (cols 9–11, row 2) would cut them off from the door.
    p.bank.gold = 10_000; p = ok(buyFurniture(p, maps, home, 'table_fruit')).profile;
    p = ok(moveFurniture(p, maps, home, 5, { col: 9, row: 3 }, false)).profile;
    expect(why(placeFurniture(p, maps, home, 'table_fruit', { col: 6, row: 2 }, false))).toBe('path');
    expect(why(placeFurniture(p, maps, home, 'table_fruit', { col: 6, row: 1 }, false))).toBe('path'); // boxes in the cell between table and bench
    expect(why(placeFurniture(p, maps, home, 'table_fruit', { col: 0, row: 3 }, false))).toBe('');
    // Rugs lie flat: over the door and under walkers, only never on another rug.
    expect(placeReason(homeOf(p, r), r, 'rug_b', { col: 5, row: 5 })).toBe('overlap');
    p = ok(storeFurniture(p, maps, home, 3)).profile;
    expect(placeReason(homeOf(p, r), r, 'rug_b', { col: 5, row: 5 })).toBe('');
    expect(storedCount(homeOf(p, r), 'rug_a')).toBe(1); expect(homeOf(p, r).owned.rug_a).toBe(1);
    expect(why(moveFurniture(p, maps, home, 99, { col: 0, row: 0 }, false))).toBe('unknown');
  });
  it('keeps the home hero and resting pets; the chosen expedition pet is untouched', () => {
    let p = open();
    expect(homeHeroOf(p)).toBe('guardian');
    p = ok(setHomeHero(p, maps, home, 'tracer')).profile; expect(homeHeroOf(p)).toBe('tracer');
    expect(why(setHomeHero(p, maps, home, 'kael'))).toBe('unknown');
    p = ok(setPetOut(p, maps, home, 'meadow_fox', false)).profile; expect(p.home!.recalled).toEqual(['meadow_fox']);
    expect(p.pets!.chosen).toBe('meadow_fox');
    p = ok(setPetOut(p, maps, home, 'meadow_fox', true)).profile; expect(p.home!.recalled).toBeUndefined();
    expect(why(setPetOut(p, maps, home, 'thicket_piglet', false))).toBe('unowned');
  });
});

describe('pet home backdrop (save v76)', () => {
  const save = (p: Profile, version = SAVE_VERSION) => JSON.stringify({ version, profile: p, run: null });
  it('is bought once with gold, then switched freely; the default is free and stored as nothing; refusals', () => {
    let p = open(250); expect(backdropOf(p, r)).toBe('warm');
    expect(why(setHomeBackdrop(p, maps, home, 'dusk'))).toBe('unowned'); // not bought yet
    expect(why(buyBackdrop(p, maps, home, 'nope'))).toBe('unknown'); expect(why(buyBackdrop(p, maps, home, 'warm'))).toBe('owned');
    expect(why(buyBackdrop(open(100), maps, home, 'dusk'))).toBe('gold');
    const bought = ok(buyBackdrop(p, maps, home, 'dusk')); p = bought.profile;
    expect(bought.event).toEqual({ type: 'backdropBought', id: 'dusk', gold: 200, serial: 1 }); expect(p.bank.gold).toBe(50);
    expect(why(buyBackdrop(p, maps, home, 'dusk'))).toBe('owned'); expect(backdropOf(p, r)).toBe('warm'); // bought, not yet in use
    p = ok(setHomeBackdrop(p, maps, home, 'dusk')).profile; expect(backdropOf(p, r)).toBe('dusk'); expect(p.bank.gold).toBe(50);
    p = ok(setHomeBackdrop(p, maps, home, 'warm')).profile; expect(p.home!.backdrop).toBeUndefined(); expect(p.home!.backdrops).toEqual(['dusk']);
    expect(why(setHomeBackdrop(p, maps, home, 'nope'))).toBe('unknown');
  });
  it('saves round-trip; a v75 save has the default; a forged or unbought backdrop is refused; the ledger records the purchase', () => {
    let q = ok(buyBackdrop(open(), maps, home, 'mint')).profile; q = ok(setHomeBackdrop(q, maps, home, 'mint')).profile;
    expect(parseGame(save(q), home, lookup, maps).profile.home).toEqual(q.home);
    expect(ledgerRows([{ type: 'backdropBought', id: 'mint', gold: 200, serial: 1 }] as never, 0, 20, 7, 1)).toEqual([{ receipt: 'home:buy:1', seq: 7, kind: 'home', period: 'd20', ref: 'bg:mint', reward: { ore: 0, gold: -200 }, day: 20, at: 1 }]);
    expect(parseGame(save(open(), 75), home, lookup, maps).profile.home).toBeUndefined();
    const forge = (patch: (h: NonNullable<Profile['home']>) => void) => { const f = structuredClone(q); patch(f.home!); return () => parseGame(save(f), home, lookup, maps); };
    expect(forge(h => { h.backdrop = 'dusk'; })).toThrow(); // in use but not bought
    expect(forge(h => { h.backdrop = 'warm'; })).toThrow(); // the default is stored as nothing
    expect(forge(h => { h.backdrops = ['warm']; })).toThrow(); expect(forge(h => { h.backdrops = ['mint', 'mint']; })).toThrow(); expect(forge(h => { h.backdrops = []; })).toThrow();
  });
});

describe('pet home save v75 and the server ledger', () => {
  const ctx = (): CommandContext => ({ home, maps, lookup, seeds: sequenceSeeds([]) });
  const save = (p: Profile, version = SAVE_VERSION) => JSON.stringify({ version, profile: p, run: null });
  it('round-trips the home; a v74 save loads with the starter room; a forged layout or count is refused', () => {
    let p = ok(buyFurniture(open(), maps, home, 'rug_b')).profile;
    p = ok(placeFurniture(p, maps, home, 'rug_b', { col: 8, row: 2 }, true)).profile;
    p = ok(setHomeHero(p, maps, home, 'tracer')).profile; p = ok(setPetOut(p, maps, home, 'meadow_fox', false)).profile;
    expect(parseGame(save(p), home, lookup, maps).profile.home).toEqual(p.home);
    const old = open(); expect(parseGame(save(old, 74), home, lookup, maps).profile.home).toBeUndefined();
    const forge = (patch: (h: NonNullable<Profile['home']>) => void) => { const q = structuredClone(p); patch(q.home!); return () => parseGame(save(q), home, lookup, maps); };
    expect(forge(h => { h.placed[1]!.col = 6; })).toThrow(); // the bench onto the table
    expect(forge(h => { h.owned.rug_b = 1; })).toThrow(); // two small rugs placed, one owned
    expect(forge(h => { h.owned.bench = 9; })).toThrow(); // past the limit
    expect(forge(h => { h.recalled = ['thicket_piglet']; })).toThrow(); // not hatched
  });
  it('a purchase runs through the command layer and writes one ledger row; placing writes none', () => {
    const game = { profile: open(500), run: null };
    const cmd = parseCommand({ kind: 'buyFurniture', item: 'rug_a' }); expect(cmd).toBeDefined();
    expect(parseCommand({ kind: 'buyFurniture', item: 'sofa' })).toBeUndefined();
    const out = applyCommand(game, cmd!, ctx()); if (isRejected(out)) throw new Error(out.rejected);
    expect(out.game!.profile.bank.gold).toBe(380);
    expect(ledgerRows(out.events as never, 0, 20, 7, 1)).toEqual([{ receipt: 'home:buy:1', seq: 7, kind: 'home', period: 'd20', ref: 'rug_a', reward: { ore: 0, gold: -120 }, day: 20, at: 1 }]);
    const placed = applyCommand(out.game, { kind: 'placeFurniture', item: 'rug_a', col: 6, row: 2, flip: false }, ctx());
    if (isRejected(placed)) throw new Error(placed.rejected);
    expect(ledgerRows(placed.events as never, 0, 20, 8, 1)).toEqual([]);
    const poor = applyCommand({ profile: open(10), run: null }, cmd!, ctx()); expect(isRejected(poor) && poor.rejected).toBe('gold');
  });
});
