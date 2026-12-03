import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import idle from '../src/game/visuals/idle-atlases.json';
import { idleAtlasUrls, idleSheets, unitDrawnIdleFrame, unitRegistry } from '../src/game/visuals/unit-frames';
import { unitFrameView, type FrameImage } from '../src/game/visuals/unit-frame-view';

// LIFE-001 W1c (owner 2026-12-03 “ทำท่ายืนของสามตัวต่อเลย”): Lyra, Eira and Seren standing loops warped from their
// shipped frame 0 (build_idle_w1c.py), in small optional `<sheet>_idle` atlases.
describe('warped standing loops in optional atlases', () => {
  const entries = idle as Record<string, { image: string; atlas: string; frames: number; decodedBytes: number; downloadBytes: number }>;
  it('ships one small atlas per hero, frames 1..7 in the 512 cell, and the registry plays only frames that exist', () => {
    expect(idleSheets().sort()).toEqual(['astrid', 'brann', 'eira', 'garran', 'kael', 'lalin', 'lio', 'lyra', 'metta', 'mira', 'sefa', 'seren', 'toma', 'wynne']);   // W1c + W1d + W1e
    for (const [sheet, entry] of Object.entries(entries)) {
      expect(existsSync(`public/assets/units/${entry.image}`), sheet).toBe(true);
      expect(entry.downloadBytes, sheet).toBeLessThanOrEqual(400_000);
      expect(entry.decodedBytes, sheet).toBeLessThanOrEqual(2 * 1024 * 1024);
      expect(idleAtlasUrls(sheet as never)?.[1]).toContain(entry.atlas);
      const atlas = JSON.parse(readFileSync(`public/assets/units/${entry.atlas}`, 'utf8')) as { frames: Record<string, { sourceSize: { w: number; h: number } }> };
      expect(Object.keys(atlas.frames).sort()).toEqual(['1', '2', '3', '4', '5', '6', '7']);
      for (const f of Object.values(atlas.frames)) expect(f.sourceSize).toEqual({ w: 512, h: 512 });
      const owner = Object.entries(unitRegistry).find(([, d]) => d.sheet === sheet)!;
      const loop = (owner[1] as { drawnIdle?: { frames: readonly number[]; frameMs: number } }).drawnIdle!;
      expect(loop.frames[0]).toBe(0);
      expect(loop.frames.slice(1).every(n => String(n) in atlas.frames), sheet).toBe(true);
      expect(unitDrawnIdleFrame(owner[0], loop.frameMs * 3)).toBe(loop.frames[3]);
    }
  });
  it('plays the loop only once its atlas is ready and always returns to the main atlas for poses and resets', () => {
    const calls: string[] = [];
    const image = (name: string): FrameImage & { texture: string; frame: string } => ({
      texture: 'main', frame: '0',
      setFrame(f) { this.frame = String(f); calls.push(`${name}:frame:${f}`); },
      setTexture(key, f) { this.texture = key; this.frame = String(f); calls.push(`${name}:texture:${key}:${f}`); },
      setAlpha() {}, setVisible() {},
    });
    const a = image('a'), b = image('b'); let ready = false;
    const view = unitFrameView('tracer', a, b, () => true, () => {}, { main: 'unit-pilot-lyra', key: 'unit-idle-lyra', ready: () => ready });
    view.idle!(400 * 2); expect(a.texture).toBe('main');                  // atlas missing: nothing changes (code breath stands in)
    ready = true;
    view.idle!(400 * 2); expect([a.texture, a.frame]).toEqual(['unit-idle-lyra', '2']);
    view.idle!(400 * 8); expect([a.texture, a.frame]).toEqual(['unit-pilot-lyra', '0']); // loop frame 0 is the main frame 0
    view.idle!(400 * 9); expect(a.texture).toBe('unit-idle-lyra');
    view.show('slash', 'prepare', .5, 'attack', 210); expect(a.texture).toBe('unit-pilot-lyra');
    view.idle!(400 * 10); view.reset(); expect([a.texture, a.frame]).toEqual(['unit-pilot-lyra', '0']);
    expect(b.texture).toBe('main');
  });
});
