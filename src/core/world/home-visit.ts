import { homeHeroOf, homeOf } from './home';
import { featureOpen } from './profile';
import type { HomePiece, MapDefinition, PetKind, Profile } from './types';

// PET-HOME H4 (OD-64: visits by mutual friends only; docs/design/PET_HOME_PLAN_TH.md §H4/H5): what a visiting friend may
// see of a home — the layout, the hero who lives there, the pets out in the room (kind and level) and whether an egg
// waits in the nest. Nothing else of the profile (no gold, items, team or name) leaves the owner's account. The server
// builds it from the owner's stored game, so it works while the owner is offline. Pure.

// `open`: the owner has unlocked pets (and so the home); a closed home is not visited (the server answers `home_closed`).
export interface HomeVisitView { open: boolean; hero: string; placed: HomePiece[]; pets: { kind: PetKind; level: number }[]; egg: boolean }

export function homeVisitView(profile: Profile | null, map: MapDefinition, maps: readonly MapDefinition[] = [map]): HomeVisitView {
  if (!profile) return { open: false, hero: 'guardian', placed: homeOf({}, map.home).placed, pets: [], egg: false };
  const home = homeOf(profile, map.home); const recalled = home.recalled ?? [];
  return {
    open: featureOpen(profile, maps, 'pets'),
    hero: homeHeroOf(profile) ?? 'guardian',
    placed: home.placed.map(p => ({ ...p })),
    pets: (profile.pets?.owned ?? []).filter(p => !recalled.includes(p.kind)).map(p => ({ kind: p.kind, level: p.level })),
    egg: (profile.pets?.eggs ?? 0) > 0,
  };
}

// The device checks what the server sent before drawing it (known heroes, pets and pieces only, sane numbers).
export function parseHomeVisit(raw: unknown, map: MapDefinition, heroes: readonly string[]): HomeVisitView | undefined {
  if (typeof raw !== 'object' || raw === null) return;
  const v = raw as Record<string, unknown>;
  if (v.open !== true || typeof v.hero !== 'string' || !heroes.includes(v.hero) || typeof v.egg !== 'boolean' || !Array.isArray(v.placed) || !Array.isArray(v.pets)) return;
  if (v.placed.length > map.home.maxPlaced || v.pets.length > map.pets.kinds.length) return;
  const placed: HomePiece[] = [];
  for (const x of v.placed as unknown[]) {
    const o = x as Record<string, unknown>;
    if (typeof o !== 'object' || o === null || !map.home.furniture.some(f => f.id === o.id) || typeof o.flip !== 'boolean'
      || ![o.uid, o.col, o.row].every(n => Number.isSafeInteger(n) && (n as number) >= 0) || (o.col as number) >= map.home.cols || (o.row as number) >= map.home.rows) return;
    placed.push({ uid: o.uid as number, id: o.id as HomePiece['id'], col: o.col as number, row: o.row as number, flip: o.flip });
  }
  const pets: HomeVisitView['pets'] = [];
  for (const x of v.pets as unknown[]) {
    const o = x as Record<string, unknown>;
    if (typeof o !== 'object' || o === null || !map.pets.kinds.some(k => k.id === o.kind) || !Number.isSafeInteger(o.level) || (o.level as number) < 1 || (o.level as number) > map.pets.maxLevel) return;
    if (pets.some(p => p.kind === o.kind)) return;
    pets.push({ kind: o.kind as PetKind, level: o.level as number });
  }
  return { open: true, hero: v.hero, placed, pets, egg: v.egg };
}

// The guestbook (D1, `home_guestbook`): draft numbers. Text goes through the chat filter (`core/chat/filter.ts`).
export const GUESTBOOK = { maxChars: 120, keep: 50, perHomePerDay: 3, writesPerMinute: 4, readsPerSecond: 2 } as const;
