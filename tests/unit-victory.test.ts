import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import victory from '../src/game/visuals/victory-atlases.json';
import unitAtlases from '../src/game/visuals/unit-atlases.json';
import { unitRegistry, victoryAtlasUrls, victorySheets } from '../src/game/visuals/unit-frames';

// ART-UNIT-ANIMATION-LIFE-001 R3 (owner picks 2026-11-27: Aegis R3, Eira R3b, Seren R3): small optional cheer atlases.
// LIFE-002 trial (Kael/Wynne/Astrid) and R7 (owner 2026-12-03 “ตามที่แนะนำ เอาเข้า 3 ตัว ที่เหลือส่ง Codex แก้”: Garran, Brann, Sefa) and R8 (Mira, Toma, Corin, Cerise): sole within 2 px of the hero's own idle.
const trialSheets = new Set(['astrid', 'kael', 'wynne', 'garran', 'brann', 'sefa', 'mira', 'toma', 'metta', 'lalin']);
// R7/R8 cells keep a faint (alpha < 16) fringe up to 3 rows under the sole after resampling; their visible sole (alpha >= 16)
// is measured on row 496 like the idle frame (build_victory.py report).
const fringeSheets = new Set(['garran', 'brann', 'sefa', 'mira', 'toma', 'metta', 'lalin']);

describe('drawn victory cheers', () => {
  const entries = victory as Record<string, { image: string; atlas: string; frames: number; decodedBytes: number; downloadBytes: number }>;
  it('ships one small atlas per picked hero, kept off the main unit atlases', () => {
    expect(victorySheets().sort()).toEqual(['aegis', 'astrid', 'brann', 'eira', 'garran', 'kael', 'lalin', 'lio', 'lyra', 'metta', 'mira', 'sefa', 'seren', 'toma', 'wynne']);
    for (const [sheet, entry] of Object.entries(entries)) {
      expect(existsSync(`public/assets/units/${entry.image}`), sheet).toBe(true);
      expect(entry.downloadBytes, sheet).toBeLessThanOrEqual(500_000);
      expect(entry.decodedBytes, sheet).toBeLessThanOrEqual(1.5 * 1024 * 1024);
      expect(victoryAtlasUrls(sheet as never)?.[1]).toContain(entry.atlas);
    }
  });
  it('every cheer frame shares the idle cell (512) and sole line (496); the registry plays frames that exist', () => {
    for (const [sheet, entry] of Object.entries(entries)) {
      const atlas = JSON.parse(readFileSync(`public/assets/units/${entry.atlas}`, 'utf8')) as { frames: Record<string, { sourceSize: { w: number; h: number }; spriteSourceSize: { y: number; h: number } }> };
      const unitAtlas = unitAtlases[sheet as keyof typeof unitAtlases];
      const idle = (JSON.parse(readFileSync(`public/assets/units/${unitAtlas.atlas}`, 'utf8')) as typeof atlas).frames['0']!;
      const idleSole = idle.spriteSourceSize.y + idle.spriteSourceSize.h;
      for (const [name, f] of Object.entries(atlas.frames)) {
        expect(f.sourceSize, `${sheet} ${name}`).toEqual({ w: 512, h: 512 });
        // Sole line of the hero's own idle (frame 0). Lio's seed stands on row 497, not 496; resampling leaves a faint
        // (alpha < 16) fringe of up to 2 rows below it, so Lio may reach 499. The other heroes stay exactly on 496.
        const sole = f.spriteSourceSize.y + f.spriteSourceSize.h;
        if (sheet === 'lio') { expect(sole, `${sheet} ${name} sole`).toBeGreaterThanOrEqual(497); expect(sole, `${sheet} ${name} sole`).toBeLessThanOrEqual(499); }
        else if (trialSheets.has(sheet)) expect(Math.abs(sole - idleSole), `${sheet} ${name} sole delta`).toBeLessThanOrEqual(fringeSheets.has(sheet) ? 3 : 2);
        else expect(sole, `${sheet} ${name} sole`).toBe(496);
      }
      const owner = Object.values(unitRegistry).find(d => d.sheet === sheet) as { victory?: { frames: readonly number[]; frameMs: number } };
      expect(owner.victory?.frames.every(n => String(n) in atlas.frames), sheet).toBe(true);
      expect(owner.victory!.frames.length * owner.victory!.frameMs).toBeLessThanOrEqual(1000);
    }
  });
});
