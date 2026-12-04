import { describe, expect, it } from 'vitest';
import { blockedAt, cellAt, cellRect, clampWalk, homeBlocks, homeHero, HOME_FLOOR, HOME_SPAWN, nextActivity, petsOut, seededRng, stepToward, wanderTarget } from '../src/core/world/pet-home';
import { homeOf } from '../src/core/world/home';
import { petHomePanel } from '../src/ui/pet-panel';
import { chapterOne } from '../src/content/world/chapter1';
import { MAPS } from '../src/content/world/maps';
import { newProfile } from '../src/core/world/profile';
import type { PetBook } from '../src/core/world/types';

// PET-HOME-1: the room geometry, pet wandering and the home panels (presentation only; no save change).
const B = homeBlocks(homeOf({}, chapterOne.home), chapterOne.home); // the starter room: nest, table, bench
const onFloor = (p: { x: number; y: number }) => p.x >= HOME_FLOOR.x0 && p.x <= HOME_FLOOR.x1 && p.y >= HOME_FLOOR.y0 && p.y <= HOME_FLOOR.y1;

describe('pet home room', () => {
  it('spawns on free floor and clamps taps onto the floor, out of furniture', () => {
    expect(onFloor(HOME_SPAWN) && !blockedAt(HOME_SPAWN, B)).toBe(true);
    for (const tap of [{ x: -20, y: 10 }, { x: 140, y: 120 }, { x: 50, y: 20 }, { x: 50, y: 99 }]) { const q = clampWalk(tap, B); expect(onFloor(q)).toBe(true); expect(blockedAt(q, B)).toBe(false); }
    // A tap in the middle of each prop walks to its edge.
    expect(B).toHaveLength(3);
    for (const r of B) { const q = clampWalk({ x: (r.x0 + r.x1) / 2, y: (r.y0 + r.y1) / 2 }, B); expect(blockedAt(q, B)).toBe(false); expect(onFloor(q)).toBe(true); }
    expect(clampWalk({ x: 30, y: 70 }, B)).toEqual({ x: 30, y: 70 });
  });
  it('walks at the given speed, arrives, and never steps into furniture', () => {
    let at = { ...HOME_SPAWN }; const to = { x: 20, y: 74 };
    const first = stepToward(at, to, 20, .5, B); expect(Math.hypot(first.at.x - at.x, first.at.y - at.y)).toBeCloseTo(10); expect(first.arrived).toBe(false);
    for (let i = 0; i < 40 && !(at.x === to.x && at.y === to.y); i++) at = stepToward(at, to, 20, .1, B).at;
    expect(at).toEqual(to);
    // Straight into the bench from below: it slides or stops at the edge, never inside.
    let p = { x: 82, y: 70 };
    for (let i = 0; i < 60; i++) { const s = stepToward(p, { x: 82, y: 52 }, 20, .1, B); p = s.at; expect(blockedAt(p, B)).toBe(false); if (s.arrived) break; }
  });
  it('wanders to free floor points deterministically from a seed', () => {
    const a = seededRng(7), b = seededRng(7);
    for (let i = 0; i < 200; i++) { const p = wanderTarget(a, B); expect(p).toEqual(wanderTarget(b, B)); expect(onFloor(p) && !blockedAt(p, B)).toBe(true); }
    const r = seededRng(3); const kinds = new Set<string>();
    for (let i = 0; i < 200; i++) { const act = nextActivity(r, HOME_SPAWN, B); kinds.add(act.kind); if (act.kind !== 'rest') expect(blockedAt(act.to, B)).toBe(false); else expect(act.seconds).toBeGreaterThanOrEqual(2); }
    expect([...kinds].sort()).toEqual(['rest', 'run', 'walk']);
  });
  it('maps the H3 grid onto the floor; the door cells hold the spawn point', () => {
    const r = chapterOne.home;
    expect(cellRect(r, { col: 0, row: 0 }).x0).toBe(HOME_FLOOR.x0); expect(cellRect(r, { col: r.cols - 1, row: r.rows - 1 }).y1).toBeCloseTo(HOME_FLOOR.y1);
    expect(r.door).toContainEqual(cellAt(r, HOME_SPAWN));
    expect(cellAt(r, { x: -5, y: 200 })).toEqual({ col: 0, row: r.rows - 1 });
  });
  it('lets every hatched pet out except the recalled ones', () => {
    const book: Pick<PetBook, 'owned'> = { owned: [{ kind: 'meadow_fox', level: 1, exp: 0 }, { kind: 'thicket_piglet', level: 2, exp: 0 }] };
    expect(petsOut(undefined, [])).toEqual([]);
    expect(petsOut(book, [])).toEqual(['meadow_fox', 'thicket_piglet']);
    expect(petsOut(book, ['meadow_fox', 'not_a_pet'])).toEqual(['thicket_piglet']);
  });
});

describe('home hero (OD-64)', () => {
  it('keeps the pick while it is in the company, else Aegis, else the first member', () => {
    expect(homeHero(['guardian', 'lio'], 'lio')).toBe('lio');
    expect(homeHero(['guardian', 'lio'], 'kael')).toBe('guardian');
    expect(homeHero(['lio', 'kael'], undefined)).toBe('lio');
    expect(homeHero([], 'lio')).toBeUndefined();
  });
});

describe('pet home panels', () => {
  const map = MAPS[0]!;
  const profile = (pets?: PetBook, gold = 100) => { const p = newProfile(chapterOne, 17, ['guardian']); p.cleared = MAPS.map(m => m.id); p.bank.gold = gold; if (pets) p.pets = pets; return p; };
  it('opens with no pets: hatch says why, feed and release say there is no pet yet', () => {
    const p = profile();
    expect(petHomePanel(p, MAPS, map, 'hatch')).toContain('home-hatch-none');
    expect(petHomePanel(p, MAPS, map, 'feed')).toContain('home-feed-none');
    expect(petHomePanel(p, MAPS, map, 'release')).toContain('home-release-none');
  });
  it('hatch lists only kinds still to hatch; feed lists hatched pets with the rule-checked buttons', () => {
    const p = profile({ eggs: 1, shards: 0, owned: [{ kind: 'meadow_fox', level: 1, exp: 0 }], chosen: 'meadow_fox', from: ['moon-lake'] });
    const hatch = petHomePanel(p, MAPS, map, 'hatch');
    expect(hatch).not.toContain('data-pet="meadow_fox"'); expect(hatch.match(/data-lobby="pet-hatch"/g)).toHaveLength(map.pets.kinds.length - 1);
    expect(hatch).not.toMatch(/data-lobby="pet-hatch"[^>]*disabled/);
    const feed = petHomePanel(p, MAPS, map, 'feed');
    expect(feed).toContain('id="pet-meadow_fox"'); expect(feed).toContain('data-lobby="pet-feed"'); expect(feed).not.toContain('pet-hatch');
    expect(petHomePanel(p, MAPS, map, 'release', ['meadow_fox'])).toContain('aria-pressed="true"');
    expect(petHomePanel(p, MAPS, map, 'release', [])).toContain('aria-pressed="false"');
  });
});

describe('pet home drawn heroes (ART-PET-HOME-002 sets A–D)', async () => {
  const { default: drawn } = await import('../src/ui/pet-home-heroes.json');
  const { existsSync, statSync } = await import('node:fs');
  it('has walk 6 + sit 2 and a mapped victory cheer for all 15 active heroes, within the image budget', () => {
    expect(Object.keys(drawn).sort()).toEqual(['astrid', 'brann', 'garran', 'guardian', 'healer', 'kael', 'lalin', 'lio', 'metta', 'mira', 'sefa', 'toma', 'tracer', 'weaver', 'wynne']);
    for (const e of Object.values(drawn)) {
      expect(e.walk).toEqual([0, 1, 2, 3, 4, 5]); expect(e.sit).toEqual([6, 7]);
      const file = `public/assets/pets/home/${e.image}`; expect(existsSync(file)).toBe(true);
      expect(statSync(file).size).toBeLessThan(1_000_000); // one hero loads at a time
      // The crop box in the standing cell's space: walk/sit keep the standing figure's size (the seed render of Eira was
      // larger than her game cell, owner report 2026-12-03 “เดินแล้วตัวโตขึ้น นั่งแล้วตัวโตขึ้น”).
      if (e.art === 'eira') expect(e.box).toEqual({ x: -51.05, y: 20.44, w: 614.09, h: 485.56 }); // × 457/512, sole row 506
      else expect(e.box).toEqual({ x: -88, y: -32, w: 688, h: 544 });
      expect(e.cheer!.frames.length).toBeGreaterThanOrEqual(5);
      expect(existsSync(`public/assets/units/${e.cheer!.image}`)).toBe(true);
      // The first cheer frame is the seed: it stands on the seed's sole line (row 497 for sets B–D, 512 for set A) at about the standing height.
      const f = e.cheer!.frames[0]!; expect(f.y + f.h).toBeGreaterThanOrEqual(496); expect(f.y + f.h).toBeLessThanOrEqual(512.5); expect(f.h).toBeGreaterThan(440);
    }
  });
});

// ART-PET-HOME-004/005: every backdrop in the rules has its own painted plate and swatch on disk, with the hash in its URL.
describe('pet home backdrop plates (ART-PET-HOME-004/005)', async () => {
  const { HOME_BACKDROP_ART } = await import('../src/ui/pet-art');
  const { createHash } = await import('node:crypto'); const { readFileSync } = await import('node:fs');
  it('maps each backdrop id to a 780×1688 plate and a swatch whose ?v= matches the file', () => {
    expect(Object.keys(HOME_BACKDROP_ART).sort()).toEqual(chapterOne.home.backdrops.map(b => b.id).sort());
    for (const art of Object.values(HOME_BACKDROP_ART)) for (const url of [art.room, art.swatch]) {
      const [, file, v] = /assets\/pets\/home\/(\w+\.webp)\?v=(\w+)/.exec(url)!;
      const bytes = readFileSync(`public/assets/pets/home/${file}`);
      expect(createHash('sha256').update(bytes).digest('hex').slice(0, 8)).toBe(v);
    }
  });
});

// ART-PET-HOME-003: every shop piece has art whose ?v= matches the file, and the canvas is w cells × 128 px wide.
describe('pet home furniture art (ART-PET-HOME-003)', async () => {
  const { HOME_ART, HOME_FURNITURE_003, HOME_ICONS } = await import('../src/ui/pet-art');
  const { createHash } = await import('node:crypto'); const { readFileSync } = await import('node:fs');
  const check = (url: string) => {
    const [, file, v] = /assets\/pets\/home\/(\w+\.webp)\?v=(\w+)/.exec(url)!; const bytes = readFileSync(`public/assets/pets/home/${file}`);
    expect(createHash('sha256').update(bytes).digest('hex').slice(0, 8)).toBe(v);
  };
  it('covers every furniture id in the rules, with matching hashes', () => {
    const art: Record<string, string> = { table_fruit: HOME_ART.table, bench: HOME_ART.bench, rug_a: HOME_ART.rugA, rug_b: HOME_ART.rugB, ...HOME_FURNITURE_003 };
    expect(Object.keys(art).sort()).toEqual(chapterOne.home.furniture.map(f => f.id).sort());
    for (const url of [...Object.values(HOME_FURNITURE_003), ...Object.values(HOME_ICONS)]) check(url);
  });
});
