import { describe, expect, it, vi } from 'vitest';
vi.mock('phaser', () => ({ default: {} }));
import { veilSiege } from '../src/content/encounters/veil-siege';
import { heroes } from '../src/content/heroes/team';
import { beginBattle, resolveCommand, targetOptions } from '../src/core/battle/engine';
import type { ActionId, EncounterDefinition, HeroDefinition } from '../src/core/battle/types';
import { shieldBreakCues } from '../src/game/visuals/shield-break-fx';

// Shield break (owner 2026-12-05 battle art direction): cues come only from real absorbs and guard interceptions.
function fight(role: string, skill: ActionId, damage: number, onSelf = false) {
  const actor = heroes.find(h => h.role === role)!;
  const allies: HeroDefinition[] = [actor, ...heroes.filter(h => h.id !== actor.id).slice(0, 3)];
  const data: EncounterDefinition = { ...structuredClone(veilSiege),
    heroes: allies.map((h, i) => ({ ...h, speed: i === 0 ? 200 : 50, ...(i === 0 ? { actions: [...new Set<ActionId>(['attack', skill])] } : {}) })),
    enemies: veilSiege.enemies.map(e => ({ ...e, speed: 100 })),
    intents: veilSiege.enemies.map(e => ({ sourceId: e.id, targetSlot: 1, name: 'QA hit', damage, kind: 'physical' as const })) };
  const state = beginBattle(data, { hp: Object.fromEntries(data.heroes.map(h => [h.id, h.maxHp])) }).state;
  const options = targetOptions(state, data, actor.id, skill).filter(t => t.valid).map(t => t.id);
  const want = onSelf ? actor.id : data.heroes[1]!.id, targetId = options.includes(want) ? want : options[0]!;
  const turns = resolveCommand(state, data, { beat: state.beat, heroId: actor.id, action: skill, targetId }, true).turns;
  return { actor, ally: data.heroes[1]!, turns, cues: turns.flatMap(shieldBreakCues) };
}

describe('shield break follows real absorbs and interceptions', () => {
  it('a Knight guard: the shards are on the Knight, who really took the hit', () => {
    const f = fight('Knight', 'guard', 12);
    const guards = f.cues.filter(c => c.kind === 'guard');
    expect(guards.length).toBeGreaterThan(0);
    for (const cue of guards) {
      expect(cue.targetId).toBe(f.actor.id);
      expect(cue.event.type).toBe('damage'); expect(cue.event.amount).toBeGreaterThan(0);
    }
    expect(f.cues.some(c => c.targetId === f.ally.id)).toBe(false);
  });
  it('a barrier: a small hit cracks it, a heavy hit that empties it breaks it', () => {
    const small = fight('Mage', 'aegis', 4).cues;
    expect(small.length).toBeGreaterThan(0);
    expect(small.every(c => c.kind === 'barrier' && c.event.absorbed! > 0)).toBe(true);
    expect(small[0]!.broken).toBe(false);
    const heavy = fight('Mage', 'aegis', 200).cues;
    expect(heavy.some(c => c.kind === 'barrier' && c.broken)).toBe(true);
  });
  it('no shield, no shards: an unguarded hit and hero turns paint nothing', () => {
    const f = fight('Knight', 'attack', 12);
    expect(f.turns.some(t => t.side === 'enemy' && t.events.some(e => e.type === 'damage' && e.amount! > 0))).toBe(true);
    expect(f.cues).toEqual([]);
  });
});
