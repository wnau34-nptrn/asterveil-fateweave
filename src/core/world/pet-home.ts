import type { PetBook, PetKind } from './types';

// PET-HOME-1 (owner 2026-12-03 “ตามที่แนะนำ เปิดงานบ้านสัตว์เลี้ยง”, docs/design/PET_HOME_PLAN_TH.md): the pet home room.
// Phase 1 is presentation only: the room, where people and pets may stand, and how pets wander are not saved and never
// touch the rules (hatching and feeding still run through `pets.ts`). Pure: no clocks, randomness or platform APIs;
// callers pass a seeded `Rng`. Coordinates are percent of the home frame: x across, y down; an actor stands with its
// feet on (x, y).

export interface HomePoint { x: number; y: number }
export interface HomeRect { x0: number; y0: number; x1: number; y1: number }
export type Rng = () => number;

// The walkable floor (below the back wall, above the pose buttons and the HUD) and the furniture feet that block it.
export const HOME_FLOOR: HomeRect = { x0: 7, y0: 50, x1: 93, y1: 79 };
export const HOME_PROPS: readonly ({ id: 'nest' | 'table' | 'bench' } & HomeRect)[] = [
  { id: 'nest', x0: 7, y0: 50, x1: 36, y1: 56 },
  { id: 'table', x0: 46, y0: 50, x1: 66, y1: 54 },
  { id: 'bench', x0: 72, y0: 50, x1: 93, y1: 59 },
];
// Where the player appears (the door at the front of the room): always free.
export const HOME_SPAWN: HomePoint = { x: 50, y: 72 };

const inside = (p: HomePoint, r: HomeRect): boolean => p.x > r.x0 && p.x < r.x1 && p.y > r.y0 && p.y < r.y1;
export const blockedAt = (p: HomePoint): boolean => HOME_PROPS.some(r => inside(p, r));

// The nearest standing point to a tap: clamped onto the floor, then pushed out of furniture through its nearest edge
// that stays on the floor (a tap on a prop walks to its front).
export function clampWalk(p: HomePoint): HomePoint {
  const q = { x: Math.min(HOME_FLOOR.x1, Math.max(HOME_FLOOR.x0, p.x)), y: Math.min(HOME_FLOOR.y1, Math.max(HOME_FLOOR.y0, p.y)) };
  const hit = HOME_PROPS.find(r => inside(q, r)); if (!hit) return q;
  const exits: HomePoint[] = [{ x: hit.x0, y: q.y }, { x: hit.x1, y: q.y }, { x: q.x, y: hit.y1 }]
    .filter(e => e.x >= HOME_FLOOR.x0 && e.x <= HOME_FLOOR.x1 && !blockedAt(e));
  return exits.reduce((a, b) => Math.hypot(b.x - q.x, b.y - q.y) < Math.hypot(a.x - q.x, a.y - q.y) ? b : a, { x: q.x, y: hit.y1 });
}

// One movement step toward `to` at `speed` percent per second over `dt` seconds. Furniture is not walked through: a
// blocked step slides along one axis, or stops. Returns the new point and whether it arrived.
export function stepToward(from: HomePoint, to: HomePoint, speed: number, dt: number): { at: HomePoint; arrived: boolean } {
  const dx = to.x - from.x, dy = to.y - from.y, d = Math.hypot(dx, dy), len = Math.max(0, speed * dt);
  if (d <= len || d < 1e-6) return { at: { ...to }, arrived: true };
  const next = { x: from.x + dx / d * len, y: from.y + dy / d * len };
  if (!blockedAt(next)) return { at: next, arrived: false };
  for (const slide of [{ x: next.x, y: from.y }, { x: from.x, y: next.y }]) if (!blockedAt(slide) && (slide.x !== from.x || slide.y !== from.y)) return { at: slide, arrived: false };
  return { at: { ...from }, arrived: true };
}

// A free floor point for a wandering pet: near `around` (within `reach`) when given, else anywhere on the floor.
export function wanderTarget(rng: Rng, around?: HomePoint, reach = 18): HomePoint {
  for (let i = 0; i < 12; i++) {
    const p = around ? { x: around.x + (rng() * 2 - 1) * reach, y: around.y + (rng() * 2 - 1) * reach * .6 }
      : { x: HOME_FLOOR.x0 + rng() * (HOME_FLOOR.x1 - HOME_FLOOR.x0), y: HOME_FLOOR.y0 + rng() * (HOME_FLOOR.y1 - HOME_FLOOR.y0) };
    const q = clampWalk(p); if (!blockedAt(q)) return q;
  }
  return { ...HOME_SPAWN };
}

// What a pet does next: walk or run to a new spot, or rest a while. Durations in seconds; speeds in percent per second.
export type PetActivity = { kind: 'walk' | 'run'; to: HomePoint; speed: number } | { kind: 'rest'; seconds: number };
export function nextActivity(rng: Rng, at: HomePoint): PetActivity {
  const r = rng();
  if (r < .35) return { kind: 'rest', seconds: 2 + rng() * 3 };
  if (r < .55) return { kind: 'run', to: wanderTarget(rng), speed: 24 };
  return { kind: 'walk', to: wanderTarget(rng, at), speed: 9 };
}

// Mood bubbles over a pet: what happened → the emoji shown for a moment.
export type HomeMood = 'love' | 'joy' | 'yum' | 'sleepy' | 'new' | 'play';
export const MOOD_EMOJI: Readonly<Record<HomeMood, string>> = { love: '❤️', joy: '✨', yum: '😋', sleepy: '💤', new: '🎉', play: '🎵' };

// The pets out in the room: every hatched pet except those the player called back (a device preference in phase 1;
// unknown or unowned kinds in it are ignored). Room order is hatch order.
export function petsOut(book: Pick<PetBook, 'owned'> | undefined, recalled: readonly string[]): PetKind[] {
  return (book?.owned ?? []).map(p => p.kind).filter(k => !recalled.includes(k));
}

// OD-64 (owner 2026-12-03 “ให้ผู้เล่นเลือกฮีโร่เอง”): the hero walking in the home is the player's pick when it is still
// in the company, else Aegis when owned, else the first company member.
export function homeHero(company: readonly string[], picked: string | undefined): string | undefined {
  return picked && company.includes(picked) ? picked : company.includes('guardian') ? 'guardian' : company[0];
}

// A small seeded generator (mulberry32) so tests and the room can share one deterministic source.
export function seededRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
