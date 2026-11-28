import { describe, expect, it, vi } from 'vitest';
vi.mock('phaser', () => ({ default: {} }));
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createBattle, currentHeroId, PET_SOURCE, resolveCommand, withPet } from '../src/core/battle/engine';
import type { BattleEvent, EncounterDefinition, PetAssist, TurnStage } from '../src/core/battle/types';
import { veilSiege } from '../src/content/encounters/veil-siege';
import { petCues } from '../src/game/visuals/pet-assist-fx';
import { encounterAtlases } from '../src/game/visuals/battle-assets';
import { PET_IDS } from '../src/core/world/types';
import { openField } from './fixtures/open-field';

// PET-5 (ART-PET-004): the assist effect layers are routed only from events the resolver emitted with `sourceId` PET_SOURCE.
const base: EncounterDefinition = (() => { const d = openField(veilSiege); return { ...d, enemies: d.enemies.map(e => ({ ...e, maxHp: 2000 })), intents: d.intents.map(i => ({ ...i, damage: 3 })) }; })();
function roundEnd(assist: PetAssist): BattleEvent[] {
  const d = withPet(base, { kind: 'meadow_fox', assist, power: 4, every: 3 }); let s = createBattle(d); const events: BattleEvent[] = [];
  while (s.outcome === 'active' && s.round < 4) {
    const target = s.enemies.filter(e => e.hp > 0 && !e.absent).sort((a, b) => b.hp - a.hp)[0]!;
    const r = resolveCommand(s, d, { beat: s.beat, heroId: currentHeroId(s, d)!, action: 'attack', targetId: target.id }); events.push(...r.events); s = r.state;
  }
  return events;
}
const cuesOf = (events: BattleEvent[]) => petCues({ events } as TurnStage);

describe('PET-5 assist cues come from real pet events', () => {
  it.each([['strike', 'strike'], ['expose', 'expose'], ['shield', 'shield']] as const)('%s → one %s cue per real pet event', (assist, kind) => {
    const events = roundEnd(assist), pet = events.filter(e => e.sourceId === PET_SOURCE && e.targetId && (e.amount ?? 0) > 0);
    const cues = cuesOf(events);
    expect(pet.length).toBeGreaterThan(0);
    expect(cues.map(c => [c.kind, c.targetId, c.event])).toEqual(pet.map(e => [kind, e.targetId, e]));
  });
  it('a battle without pet events, or any hero/foe event, paints nothing', () => {
    const none: BattleEvent[] = [{ type: 'damage', sourceId: 'guardian', targetId: 'f1', amount: 5, text: 'x' }, { type: 'heal', sourceId: 'healer', targetId: 'guardian', amount: 5, text: 'x' }, { type: 'counter', sourceId: 'guardian', targetId: 'f1', amount: 5, text: 'x' }];
    expect(cuesOf(none)).toEqual([]);
    expect(cuesOf(roundEnd('shield').filter(e => e.sourceId !== PET_SOURCE))).toEqual([]);
  });
});

describe('PET-5 atlas package', () => {
  const read = (p: string) => readFileSync(p);
  it('is the verified ART-PET-004 file with a frame for every pet and beat', () => {
    expect(createHash('sha256').update(read('public/assets/fx/pet_assist_fx.webp')).digest('hex')).toBe(JSON.parse(read('incoming/ART-PET-004/validation.json').toString()).files['pet_assist_fx.webp'].sha256);
    const atlas = JSON.parse(read('public/assets/fx/pet_assist_fx.json').toString());
    for (const pet of PET_IDS) for (const phase of ['prepare', 'peak', 'fade']) expect(atlas.frames[`${pet}_${phase}`]?.frame).toMatchObject({ w: 256, h: 256 });
    expect(atlas.meta.size).toEqual({ w: 768, h: 1536 });
  });
  it('loads only for a battle that has a pet', () => {
    expect(encounterAtlases(base).some(a => a.key === 'pet-assist-fx')).toBe(false);
    expect(encounterAtlases(withPet(base, { kind: 'meadow_fox', assist: 'strike', power: 4, every: 3 })).some(a => a.key === 'pet-assist-fx')).toBe(true);
  });
});
