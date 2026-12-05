import { describe, expect, it, vi } from 'vitest';
vi.mock('phaser', () => ({ default: {} }));
import { riftWarden } from '../src/content/encounters/catalog';
import { beginBattle, currentHeroId, resolveCommand } from '../src/core/battle/engine';
import type { EncounterDefinition, TurnStage } from '../src/core/battle/types';
import { chargeHolds } from '../src/game/visuals/boss-signature-fx';
import { cataclysmCues, riftHold } from '../src/game/visuals/tower-rift-fx';

// Tower floor 10 (owner 2026-12-05 battle art direction): the veil follows the warden's real Gathering hold and the strike
// the real Cataclysm damage; Rift Wave and an interrupted release paint no strike.
const warden = riftWarden.enemies.find(e => e.id === 'f1')!;
const data: EncounterDefinition = { ...structuredClone(riftWarden), id: 'tower-rift-qa', phases: [],
  heroes: riftWarden.heroes.map((h, i) => ({ ...h, maxHp: 200, speed: 200 - i * 10 })),
  enemies: [{ ...warden, maxHp: 5000, speed: 50 }],
  intents: riftWarden.intents.filter(i => i.sourceId === 'f1' && ['Rift Gathering', 'Rift Cataclysm', 'Rift Wave'].includes(i.name)).map(i => ({ ...i, phase: undefined, damage: 12 })) };

describe('tower rift stage follows the real charge', () => {
  it('Gathering → hold → Cataclysm strike on the real target → Wave without a strike', () => {
    let state = beginBattle(data, { hp: Object.fromEntries(data.heroes.map(h => [h.id, 200])) }).state;
    const enemyTurns: TurnStage[] = [], held: boolean[] = [];
    while (state.round <= 3 && state.outcome === 'active') {
      const id = currentHeroId(state, data)!;
      const r = resolveCommand(state, data, { beat: state.beat, heroId: id, action: 'attack', targetId: 'f1' }, true);
      enemyTurns.push(...r.turns.filter(t => t.side === 'enemy')); state = r.state;
      held.push(!!riftHold(chargeHolds(state, data)));
    }
    const [gathering, cataclysm, wave] = enemyTurns;
    expect([gathering?.intent?.name, cataclysm?.intent?.name, wave?.intent?.name]).toEqual(['Rift Gathering', 'Rift Cataclysm', 'Rift Wave']);
    expect(held.some(Boolean)).toBe(true);
    expect(riftHold(chargeHolds(cataclysm!.before!, data))?.enemyId).toBe('f1');
    expect(cataclysmCues(gathering!)).toEqual([]);
    const cues = cataclysmCues(cataclysm!);
    expect(cues).toHaveLength(1);
    expect(cues[0]!.targetId).toBe(cataclysm!.events.find(e => e.type === 'damage')!.targetId);
    expect(cataclysmCues(wave!)).toEqual([]);
    expect(riftHold(chargeHolds(wave!.before!, data))).toBeUndefined();
  });
});
