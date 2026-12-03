import { featureOpen } from './profile';
import type { FurnitureId, HomeCell, HomePiece, HomeRules, HomeState, MapDefinition, PetKind, Profile, ProfileResult } from './types';

// PET-HOME H3 (OD-64, save v75; docs/design/PET_HOME_PLAN_TH.md): the pet home's furniture shop and layout, the hero who
// walks in it and the pets resting in the nest. Furniture is bought with gold and is cosmetic only (no bonus anywhere).
// Pure: no clocks, randomness or platform APIs. The room is a `cols` × `rows` grid over the walkable floor; the screen
// geometry (percent of the frame) lives in `pet-home.ts`.

const blocked = (profile: Profile, reason: string): ProfileResult => ({ profile, event: { type: 'blocked', reason } });

// The home as saved, or the starter room (every starter piece owned and placed, uids 1..n).
export function homeOf(profile: Pick<Profile, 'home'>, rules: HomeRules): HomeState {
  if (profile.home) return profile.home;
  const owned: HomeState['owned'] = {};
  for (const s of rules.starter) owned[s.id] = (owned[s.id] ?? 0) + 1;
  return { owned, placed: rules.starter.map((s, i) => ({ ...s, uid: i + 1 })), next: rules.starter.length + 1, bought: 0 };
}
export const furniture = (rules: HomeRules, id: FurnitureId) => rules.furniture.find(f => f.id === id);
export const placedCount = (home: HomeState, id: FurnitureId): number => home.placed.filter(p => p.id === id).length;
export const storedCount = (home: HomeState, id: FurnitureId): number => (home.owned[id] ?? 0) - placedCount(home, id);

const cellsOf = (c: HomeCell, w: number, h: number): HomeCell[] => {
  const out: HomeCell[] = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) out.push({ col: c.col + x, row: c.row + y }); return out;
};
const key = (c: HomeCell): number => c.row * 1000 + c.col;

// '' when `id` may stand with its top-left cell at `at` (ignoring the piece `uid` being moved). Otherwise 'unknown',
// 'bounds' (off the floor), 'nest' (on the den), 'overlap' (on another piece of the same kind: solid on solid, rug on
// rug), 'door' (a solid piece on the door cells), 'path' (a solid piece would cut a free cell off from the door) or
// 'full' (`maxPlaced` pieces already stand; a move never counts as a new one).
export function placeReason(home: HomeState, rules: HomeRules, id: FurnitureId, at: HomeCell, uid?: number): string {
  const def = furniture(rules, id); if (!def) return 'unknown';
  if (!Number.isSafeInteger(at.col) || !Number.isSafeInteger(at.row) || at.col < 0 || at.row < 0 || at.col + def.w > rules.cols || at.row + def.h > rules.rows) return 'bounds';
  if (uid === undefined && home.placed.length >= rules.maxPlaced) return 'full';
  const mine = cellsOf(at, def.w, def.h);
  const nest = new Set(cellsOf(rules.nest, rules.nest.w, rules.nest.h).map(key));
  if (mine.some(c => nest.has(key(c)))) return 'nest';
  const others = home.placed.filter(p => p.uid !== uid);
  const taken = new Set<number>();
  for (const p of others) { const d = furniture(rules, p.id); if (d && d.walkable === def.walkable) cellsOf(p, d.w, d.h).forEach(c => taken.add(key(c))); }
  if (mine.some(c => taken.has(key(c)))) return 'overlap';
  if (def.walkable) return '';
  if (mine.some(c => rules.door.some(d => d.col === c.col && d.row === c.row))) return 'door';
  // Every cell that is not solid (nest or a solid piece) must stay reachable from the door, four ways.
  const solid = new Set(nest);
  for (const p of [...others, { col: at.col, row: at.row, id }]) { const d = furniture(rules, p.id); if (d && !d.walkable) cellsOf(p, d.w, d.h).forEach(c => solid.add(key(c))); }
  const seen = new Set<number>(); const queue: HomeCell[] = rules.door.filter(d => !solid.has(key(d)));
  queue.forEach(c => seen.add(key(c)));
  while (queue.length) {
    const c = queue.pop()!;
    for (const n of [{ col: c.col + 1, row: c.row }, { col: c.col - 1, row: c.row }, { col: c.col, row: c.row + 1 }, { col: c.col, row: c.row - 1 }]) {
      if (n.col < 0 || n.row < 0 || n.col >= rules.cols || n.row >= rules.rows || solid.has(key(n)) || seen.has(key(n))) continue;
      seen.add(key(n)); queue.push(n);
    }
  }
  return seen.size + solid.size === rules.cols * rules.rows ? '' : 'path';
}

const writable = (profile: Profile, rules: HomeRules): { profile: Profile; home: HomeState } => {
  const next = structuredClone(profile); next.home = structuredClone(homeOf(profile, rules)); return { profile: next, home: next.home };
};

// '' when one more `id` can be bought: 'locked', 'unknown', 'limit' (the company owns `limit`) or 'gold'.
export function buyReason(profile: Profile, maps: readonly MapDefinition[], map: MapDefinition, id: FurnitureId): string {
  if (!featureOpen(profile, maps, 'pets')) return 'locked';
  const def = furniture(map.home, id); if (!def) return 'unknown';
  if ((homeOf(profile, map.home).owned[id] ?? 0) >= def.limit) return 'limit';
  return profile.bank.gold >= def.price ? '' : 'gold';
}
// A purchase goes to storage; the server's ledger records it under `home:buy:<serial>` (one row per purchase).
export function buyFurniture(initial: Profile, maps: readonly MapDefinition[], map: MapDefinition, id: FurnitureId): ProfileResult {
  const reason = buyReason(initial, maps, map, id); if (reason) return blocked(initial, reason);
  const { profile, home } = writable(initial, map.home); const price = furniture(map.home, id)!.price;
  profile.bank.gold -= price; home.owned[id] = (home.owned[id] ?? 0) + 1; home.bought++;
  return { profile, event: { type: 'furnitureBought', item: id, gold: price, serial: home.bought } };
}
// Places a stored piece (a new uid), or moves/flips a placed one (`uid`).
export function placeFurniture(initial: Profile, maps: readonly MapDefinition[], map: MapDefinition, id: FurnitureId, at: HomeCell, flip: boolean): ProfileResult {
  if (!featureOpen(initial, maps, 'pets')) return blocked(initial, 'locked');
  const current = homeOf(initial, map.home);
  if (!furniture(map.home, id)) return blocked(initial, 'unknown');
  if (storedCount(current, id) < 1) return blocked(initial, 'stored');
  const reason = placeReason(current, map.home, id, at); if (reason) return blocked(initial, reason);
  const { profile, home } = writable(initial, map.home);
  home.placed.push({ uid: home.next++, id, col: at.col, row: at.row, flip });
  return { profile, event: { type: 'homeChanged', change: 'place' } };
}
export function moveFurniture(initial: Profile, maps: readonly MapDefinition[], map: MapDefinition, uid: number, at: HomeCell, flip: boolean): ProfileResult {
  if (!featureOpen(initial, maps, 'pets')) return blocked(initial, 'locked');
  const piece = homeOf(initial, map.home).placed.find(p => p.uid === uid); if (!piece) return blocked(initial, 'unknown');
  const reason = placeReason(homeOf(initial, map.home), map.home, piece.id, at, uid); if (reason) return blocked(initial, reason);
  const { profile, home } = writable(initial, map.home); const p = home.placed.find(x => x.uid === uid)!;
  p.col = at.col; p.row = at.row; p.flip = flip;
  return { profile, event: { type: 'homeChanged', change: 'move' } };
}
// Takes a placed piece back into storage (it stays owned).
export function storeFurniture(initial: Profile, maps: readonly MapDefinition[], map: MapDefinition, uid: number): ProfileResult {
  if (!featureOpen(initial, maps, 'pets')) return blocked(initial, 'locked');
  if (!homeOf(initial, map.home).placed.some(p => p.uid === uid)) return blocked(initial, 'unknown');
  const { profile, home } = writable(initial, map.home); home.placed = home.placed.filter(p => p.uid !== uid);
  return { profile, event: { type: 'homeChanged', change: 'store' } };
}
// v76: the room's backdrop (cosmetic). The default one is free and stored as nothing; the others are bought once with
// gold (`home.backdrops`, receipt `home:buy:<serial>` like furniture) and then switched freely.
export const backdropOwned = (profile: Pick<Profile, 'home'>, rules: HomeRules, id: string): boolean => id === rules.backdrops[0]!.id || !!profile.home?.backdrops?.includes(id);
export const backdropOf = (profile: Pick<Profile, 'home'>, rules: HomeRules): string => {
  const id = profile.home?.backdrop; return id && backdropOwned(profile, rules, id) ? id : rules.backdrops[0]!.id;
};
// '' when the backdrop can be bought: 'locked', 'unknown', 'owned' or 'gold'.
export function buyBackdropReason(profile: Profile, maps: readonly MapDefinition[], map: MapDefinition, id: string): string {
  if (!featureOpen(profile, maps, 'pets')) return 'locked';
  const def = map.home.backdrops.find(b => b.id === id); if (!def) return 'unknown';
  if (backdropOwned(profile, map.home, id)) return 'owned';
  return profile.bank.gold >= def.price ? '' : 'gold';
}
export function buyBackdrop(initial: Profile, maps: readonly MapDefinition[], map: MapDefinition, id: string): ProfileResult {
  const reason = buyBackdropReason(initial, maps, map, id); if (reason) return blocked(initial, reason);
  const { profile, home } = writable(initial, map.home); const price = map.home.backdrops.find(b => b.id === id)!.price;
  profile.bank.gold -= price; home.backdrops = [...(home.backdrops ?? []), id]; home.bought++;
  return { profile, event: { type: 'backdropBought', id, gold: price, serial: home.bought } };
}
export function setHomeBackdrop(initial: Profile, maps: readonly MapDefinition[], map: MapDefinition, id: string): ProfileResult {
  if (!featureOpen(initial, maps, 'pets')) return blocked(initial, 'locked');
  if (!map.home.backdrops.some(b => b.id === id)) return blocked(initial, 'unknown');
  if (!backdropOwned(initial, map.home, id)) return blocked(initial, 'unowned');
  const { profile, home } = writable(initial, map.home);
  if (id === map.home.backdrops[0]!.id) delete home.backdrop; else home.backdrop = id;
  return { profile, event: { type: 'homeChanged', change: 'backdrop' } };
}
// OD-64: the hero walking in the home is any company member (missing = Aegis, else the first member).
export function setHomeHero(initial: Profile, maps: readonly MapDefinition[], map: MapDefinition, heroId: string): ProfileResult {
  if (!featureOpen(initial, maps, 'pets')) return blocked(initial, 'locked');
  if (!initial.company.includes(heroId)) return blocked(initial, 'unknown');
  const { profile, home } = writable(initial, map.home); home.hero = heroId;
  return { profile, event: { type: 'homeChanged', change: 'hero' } };
}
// A hatched pet plays in the room (`out`) or rests in the nest; it never changes the pet chosen for expeditions.
export function setPetOut(initial: Profile, maps: readonly MapDefinition[], map: MapDefinition, pet: PetKind, out: boolean): ProfileResult {
  if (!featureOpen(initial, maps, 'pets')) return blocked(initial, 'locked');
  if (!initial.pets?.owned.some(p => p.kind === pet)) return blocked(initial, 'unowned');
  const { profile, home } = writable(initial, map.home);
  const rest = (home.recalled ?? []).filter(k => k !== pet); if (!out) rest.push(pet);
  if (rest.length) home.recalled = rest; else delete home.recalled;
  return { profile, event: { type: 'homeChanged', change: 'pet' } };
}
// The hero shown in the home: the saved pick while it is in the company, else Aegis, else the first member.
export function homeHeroOf(profile: Pick<Profile, 'home' | 'company'>): string | undefined {
  const picked = profile.home?.hero;
  return picked && profile.company.includes(picked) ? picked : profile.company.includes('guardian') ? 'guardian' : profile.company[0];
}
export type { HomePiece };
