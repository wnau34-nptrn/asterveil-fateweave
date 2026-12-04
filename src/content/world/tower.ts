import type { TowerRules } from '../../core/world/types';

// TOWER-1 (OD-65, docs/design/TOWER_PLAN_TH.md): the Tower of Fate's main climb, floors 1–10 (draft numbers, tuned with
// `tests/tower-sim.test.ts`). Every floor is one fixed battle — no random sets, no scaling to the player — built from map
// 1–5 encounters at a fixed level and strength, some with an extra trait. Floor 5 is an elite, floor 10 a boss that keeps
// its announced mechanics (OD-09: answering them pays, ignoring them costs HP, never an instant loss). Five floors share
// carried HP; the climb rests after floors 5 and 10. Floors 1–10 open with map 4's first clear (11–20 with map 6, 21–30
// with map 8: content arrives in TOWER-4). Rewards are first-clear only (T7): star shards and tomes on ordinary floors,
// gacha tickets and materials on the boss floor, little gold, nothing tower-only.
export const towerRules: TowerRules = {
  version: 1,
  segment: 5,
  gates: [{ floors: 10, chapter: 4 }, { floors: 20, chapter: 6 }, { floors: 30, chapter: 8 }],
  floors: [
    // 1–5: the frontier, the forest and the rift, then the lake's serpent.
    { encounterId: 'beetle-wall', kind: 'battle', level: 12, percent: 150, reward: { ore: 0, gold: 5, shard: 1 } },
    { encounterId: 'crawler-pack', kind: 'battle', level: 12, percent: 160, traits: { f1: ['thorns'] }, reward: { ore: 0, gold: 5, tomes: 2 } },
    { encounterId: 'lake-mist', kind: 'battle', level: 13, percent: 170, reward: { ore: 0, gold: 5, shard: 1 } },
    { encounterId: 'rift-legion', kind: 'battle', level: 13, percent: 170, traits: { b1: ['enrage'] }, reward: { ore: 0, gold: 5, tomes: 2 } },
    { encounterId: 'elite-shadow-serpent', kind: 'elite', level: 13, percent: 260, reward: { ore: 0, gold: 10, shard: 2, tomes: 2 } },
    // 6–10: the mine and the lake isles, then the rift warden at the top.
    { encounterId: 'mine-yard-patrol', kind: 'battle', level: 14, percent: 170, reward: { ore: 0, gold: 5, shard: 1 } },
    { encounterId: 'thorn-host', kind: 'battle', level: 14, percent: 140, reward: { ore: 0, gold: 5, tomes: 2 } },
    { encounterId: 'isle-host', kind: 'battle', level: 14, percent: 160, traits: { f1: ['thorns'], b1: ['enrage'] }, reward: { ore: 0, gold: 5, shard: 1 } },
    { encounterId: 'mine-tunnel-patrol', kind: 'battle', level: 15, percent: 180, reward: { ore: 0, gold: 5, tomes: 2 } },
    { encounterId: 'rift-warden', kind: 'boss', level: 15, percent: 165, reward: { ore: 30, gold: 15, dust: 10, tickets: 2 } },
  ],
};
