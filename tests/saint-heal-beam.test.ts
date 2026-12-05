import { describe, expect, it, vi } from 'vitest';
vi.mock('phaser', () => ({ default: {} }));
import { sdFixture } from './fixtures/saint-dance-fx';
import { saintBeamCues } from '../src/game/visuals/saint-heal-beam';

// Saint heal light (owner 2026-12-05 battle art direction): one light per real Saint heal, from the foe it struck.
describe('Saint heal light follows real heal events', () => {
  for (const skill of ['saintstrike', 'communion', 'saintarc', 'vowstrike', 'sharewound', 'lastlight'] as const) it(`${skill}`, () => {
    const f = sdFixture(skill), turn = f.turn, cues = saintBeamCues(turn, f.data);
    const heals = turn.events.filter(e => e.type === 'heal' && e.sourceId === f.actor.id && e.amount! > 0);
    expect(cues.map(c => c.event)).toEqual(heals);
    const struck = turn.events.find(e => e.type === 'damage' && e.sourceId === f.actor.id)?.targetId;
    for (const cue of cues) {
      expect(cue.fromId).toBe(struck ?? f.actor.id);
      expect(turn.after!.heroes.find(h => h.id === cue.targetId)!.hp).toBeGreaterThan(turn.before!.heroes.find(h => h.id === cue.targetId)!.hp);
    }
    if (skill === 'communion') expect(cues.length).toBeGreaterThan(0);
  });
  it('a non-Saint heal or a foe turn draws nothing', () => {
    const f = sdFixture('communion');
    const other = { ...f.data, heroes: f.data.heroes.map(h => ({ ...h, role: h.role === 'Saint' ? 'Knight' : h.role })) };
    expect(saintBeamCues(f.turn, other)).toEqual([]);
    for (const t of f.turns.filter(t => t.side === 'enemy')) expect(saintBeamCues(t, f.data)).toEqual([]);
  });
});
