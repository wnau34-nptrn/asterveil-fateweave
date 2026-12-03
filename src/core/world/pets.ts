import { featureOpen } from './profile';
import { levelOf } from './world';
import type { ExpeditionState, MapDefinition, PetBook, PetFood, PetKind, PetProgress, Profile, ProfileResult, RunOutcome, RunPet } from './types';

// PET-1 (OD-63, docs/design/PET_SYSTEM_ANALYSIS_TH.md §5.2): choice eggs come from first map clears (the map-4 boss
// first, then map 5…) and hatch at the camp into the kind the player picks (one of each kind, no draw). One hatched pet
// is chosen for the next expedition; the run keeps it until it settles. Map blessings, battle assists and food are
// PET-2…PET-6 (food and levels below, PET-6). Pure: no clocks, randomness or platform APIs.

const emptyBook = (): PetBook => ({ eggs: 0, shards: 0, owned: [], from: [] });
const blocked = (profile: Profile, reason: string): ProfileResult => ({ profile, event: { type: 'blocked', reason } });

export function hatchReason(profile: Profile, maps: readonly MapDefinition[], map: MapDefinition, kind: PetKind): string {
  if (!featureOpen(profile, maps, 'pets')) return 'locked';
  if (!map.pets.kinds.some(k => k.id === kind)) return 'unknown';
  const book = profile.pets;
  if (book?.owned.some(p => p.kind === kind)) return 'owned';
  return (book?.eggs ?? 0) > 0 || (book?.shards ?? 0) >= map.pets.eggShards ? '' : 'egg';
}
// A whole egg is spent before egg shards. The first pet hatched is also chosen for the next expedition.
export function hatchEgg(initial: Profile, maps: readonly MapDefinition[], map: MapDefinition, kind: PetKind): ProfileResult {
  const reason = hatchReason(initial, maps, map, kind); if (reason) return blocked(initial, reason);
  const profile = structuredClone(initial); const book = (profile.pets ??= emptyBook());
  const shards = book.eggs === 0;
  if (shards) book.shards -= map.pets.eggShards; else book.eggs--;
  book.owned.push({ kind, level: 1, exp: 0 });
  book.chosen ??= kind;
  return { profile, event: { type: 'hatched', kind, ...(shards ? { shards: true as const } : {}) } };
}
// `kind` undefined: go without a pet.
export function choosePet(initial: Profile, maps: readonly MapDefinition[], kind: PetKind | undefined): ProfileResult {
  if (!featureOpen(initial, maps, 'pets')) return blocked(initial, 'locked');
  if (kind !== undefined && !initial.pets?.owned.some(p => p.kind === kind)) return blocked(initial, 'unowned');
  const profile = structuredClone(initial);
  if (profile.pets) { if (kind === undefined) delete profile.pets.chosen; else profile.pets.chosen = kind; }
  return { profile, event: { type: 'petChosen', ...(kind ? { kind } : {}) } };
}
// The pet a departing run brings: the chosen one at its current level (missing = none).
export function runPet(profile: Profile): RunPet | undefined {
  const book = profile.pets; const p = book?.chosen ? book.owned.find(x => x.kind === book.chosen) : undefined;
  return p ? { kind: p.kind, level: p.level } : undefined;
}
// Settling: a completed normal run on an egg map pays its choice egg once per company (`from`). Mutates `profile`
// (settle works on its own copy); settling cannot be refused, so a full egg store keeps its cap.
export function settlePetEgg(profile: Profile, run: ExpeditionState, outcome: RunOutcome, map: MapDefinition): void {
  if (outcome !== 'complete' || run.hard || !map.pets.firstClearEggs.includes(run.mapId) || profile.pets?.from.includes(run.mapId)) return;
  grantEgg(profile, map, run.mapId);
}
function grantEgg(profile: Profile, map: MapDefinition, mapId: string): void {
  const book = (profile.pets ??= emptyBook());
  book.from.push(mapId); book.eggs = Math.min(map.pets.eggCap, book.eggs + 1);
}
// v70 → v71: a company that already beat an egg map's boss gets that map's egg from its clear history (map order).
export function migratePetEggs(profile: Profile, map: MapDefinition): void {
  for (const id of map.pets.firstClearEggs) if (profile.cleared.includes(id) && !profile.pets?.from.includes(id)) grantEgg(profile, map, id);
}

// ---- PET-6 (OD-63 §5.3): levels from food bought with gold, a cap from the camp level, elite egg shards ----
// The highest level a pet may reach now: camp level / `campLevelsPerLevel` rounded down, at least 1, at most `maxLevel`.
export function petLevelCap(profile: Pick<Profile, 'campXp'>, map: MapDefinition): number {
  return Math.max(1, Math.min(map.pets.maxLevel, Math.floor(levelOf(map, profile) / map.pets.campLevelsPerLevel)));
}
// Bags a pet eats from where it stands to `level` (Lv n → n+1 eats n bags; `exp` bags already eaten toward the next).
export function bagsTo(pet: Pick<PetProgress, 'level' | 'exp'>, level: number): number {
  let n = -pet.exp; for (let l = pet.level; l < level; l++) n += l; return Math.max(0, n);
}
// Total bags a pet has eaten since it hatched (its ledger receipt counts these, so each feeding has its own).
export const bagsEaten = (pet: Pick<PetProgress, 'level' | 'exp'>): number => bagsTo({ level: 1, exp: 0 }, pet.level) + pet.exp;
// Egg shards that are not needed for the kinds still to hatch (eggs in hand count first): these are free food.
export function spareShards(book: Pick<PetBook, 'eggs' | 'shards' | 'owned'> | undefined, map: MapDefinition): number {
  if (!book) return 0;
  const missing = Math.max(0, map.pets.kinds.length - book.owned.length - book.eggs);
  return Math.max(0, book.shards - missing * map.pets.eggShards);
}
// '' when `bags` of `food` can feed `kind`. Otherwise 'locked', 'unowned', 'bags' (not a positive whole number), 'cap'
// (the pet is at its camp-level cap, or the bags would carry it past it), 'gold' (not enough gold) or 'shards' (not
// enough spare egg shards).
export function feedReason(profile: Profile, maps: readonly MapDefinition[], map: MapDefinition, kind: PetKind, bags: number, food: PetFood): string {
  if (!featureOpen(profile, maps, 'pets')) return 'locked';
  const pet = profile.pets?.owned.find(p => p.kind === kind); if (!pet) return 'unowned';
  if (!Number.isSafeInteger(bags) || bags < 1) return 'bags';
  if (bags > bagsTo(pet, petLevelCap(profile, map))) return 'cap';
  if (food === 'gold') return profile.bank.gold >= bags * map.pets.foodGold ? '' : 'gold';
  return spareShards(profile.pets, map) >= bags ? '' : 'shards';
}
// Feeds `bags` bags at once: each level eats its own count in order, so a pet never skips a level's price.
export function feedPet(initial: Profile, maps: readonly MapDefinition[], map: MapDefinition, kind: PetKind, bags: number, food: PetFood): ProfileResult {
  const reason = feedReason(initial, maps, map, kind, bags, food); if (reason) return blocked(initial, reason);
  const profile = structuredClone(initial); const book = profile.pets!; const pet = book.owned.find(p => p.kind === kind)!;
  const gold = food === 'gold' ? bags * map.pets.foodGold : 0; const shards = food === 'shards' ? bags : 0;
  profile.bank.gold -= gold; book.shards -= shards;
  pet.exp += bags;
  while (pet.level < map.pets.maxLevel && pet.exp >= pet.level) { pet.exp -= pet.level; pet.level++; }
  return { profile, event: { type: 'petFed', kind, bags, gold, shards, level: pet.level, exp: pet.exp, fed: bagsEaten(pet) } };
}
// Settling: every elite this run beat on an elite-shard map pays its egg shards (a respawned elite beaten again counts
// again: `respawns` counts the earlier wins), whatever the outcome, once the company has a pet book (the first egg
// map's first clear opens it in the same settling). Mutates `profile`; returns the shards paid.
export function settlePetShards(profile: Profile, run: ExpeditionState, map: MapDefinition): number {
  if (!profile.pets || !map.pets.eliteShardMaps.includes(run.mapId)) return 0;
  const elites = run.elitesDefeated.length + Object.values(run.respawns).reduce((n, k) => n + k, 0);
  const before = profile.pets.shards;
  profile.pets.shards = Math.min(map.pets.shardCap, before + elites * map.pets.eliteShards);
  return profile.pets.shards - before;
}
