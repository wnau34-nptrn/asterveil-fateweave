import { replay, withLevel, withParty, withPet, withStrength } from '../battle/engine';
import type { BattleEntry, BattleState, Command, EncounterDefinition, HeroDefinition } from '../battle/types';
import { formation, placed } from './formation';
import { battlePet } from './pet-blessings';
import { runPet } from './pets';
import { featureOpen } from './profile';
import type { MapDefinition, Profile, ProfileResult, TowerBook, TowerFloor } from './types';
import { bossRole, memberDef, recommendedLane, type BattleReplay, type EncounterLookup } from './world';
import { payReward, rewardFits } from './world-boss';

// TOWER-1 Tower of Fate (OD-65, docs/design/TOWER_PLAN_TH.md). Pure rules shared by the device and the server; the floors
// are content (`map.tower`, `content/world/tower.ts`). The climb is fought from the camp with the camp's field team:
// - one fixed battle per floor on the same deterministic resolver as every battle; its turns are recorded in the profile
//   as they are committed (the camp is locked until the battle ends) and every turn is replayed, never trusted;
// - carried HP per hero through a segment of `segment` floors (missing = full; heroes may be swapped between floors from
//   the whole camp, and a hero at 0 HP sits out until the rest); the climb rests after a segment's last floor;
// - no fatigue (camp heroes are rested), no potions, no auto battle; the camp's chosen pet assists as on the map (T6);
// - a lost (or given up) battle sends the climb back to the segment's first floor at full HP, nothing else is lost (T4);
// - each floor's reward is paid on its first clear only (T3/T7), receipt `tower:main:<floor>` on the server (T8).

// The longest turn list one floor's battle may hold (every battle so far ends well inside it).
export const MAX_TOWER_COMMANDS = 400;

export const towerBook = (profile: Pick<Profile, 'tower'>): TowerBook => profile.tower ?? { best: 0, floor: 1 };
// The first floor of the segment `floor` stands in.
export const segmentStart = (map: Pick<MapDefinition, 'tower'>, floor: number): number => floor - (floor - 1) % map.tower.segment;
export const towerFloor = (map: Pick<MapDefinition, 'tower'>, floor: number): TowerFloor | undefined =>
  Number.isInteger(floor) && floor >= 1 ? map.tower.floors[floor - 1] : undefined;
// The highest floor open to the company: floors 1–10 with the tower itself (map 4's first clear), then each gate with its
// chapter's map; never past the floors that exist.
export function towerOpenFloors(profile: Profile, maps: readonly MapDefinition[]): number {
  const map = maps[0]; if (!map || !featureOpen(profile, maps, 'tower')) return 0;
  let open = 0;
  map.tower.gates.forEach((g, i) => {
    const m = maps.find(x => x.chapter === g.chapter);
    if (i === 0 || (m && profile.cleared.includes(m.id))) open = Math.max(open, g.floors);
  });
  return Math.min(open, map.tower.floors.length);
}

// The floor's battle as fought: the floor's encounter at its level and strength, boss mechanics only on a boss floor,
// extra traits (with the hard-mode trait numbers), the camp's field team in its lanes (no fatigue) and the camp's pet.
// The version adds the tower content version, so a battle saved under other floors restarts (see the save).
export function towerEncounter(profile: Profile, map: MapDefinition, lookup: EncounterLookup, floor: number): EncounterDefinition | undefined {
  const f = towerFloor(map, floor); const base = f && lookup(f.encounterId); const ids = profile.party.deployed;
  if (!f || !base || !ids.length) return undefined;
  const party = ids.map(id => memberDef(lookup, map, profile, id));
  if (!party.every(Boolean)) return undefined;
  const leveled = withLevel(base, f.level, map.progression.monsterLevelPercent);
  const strong = f.percent ? withStrength(leveled, f.percent) : leveled;
  const staged = bossRole(strong, f.kind === 'boss' ? 'boss' : 'elite', map);
  const traits = f.traits ?? {}; const t = map.progression.hardTraits;
  const data: EncounterDefinition = !Object.keys(traits).length ? staged : {
    ...staged,
    enemies: staged.enemies.map(e => { const add = traits[e.id]; return add ? { ...e, traits: [...new Set([...(e.traits ?? []), ...add])] } : e; }),
    rules: { ...staged.rules, traits: staged.rules.traits ?? { thornsPercent: t.thornsPercent, veilguardPercent: t.veilguardPercent, enrageBelow: t.enrageBelow, enragePercent: t.enragePercent } },
  };
  const lanes = formation({ ...profile.party, lanes: profile.party.lanes ?? {} }, recommendedLane(lookup, map));
  const fought = withPet(withParty(data, placed(party as HeroDefinition[], lanes)), battlePet({ pet: runPet(profile) }, map));
  return { ...fought, version: fought.version + 1000 * map.tower.version };
}
// Each fielded hero enters with the HP it carries in this segment (missing = full; never above its max HP now).
export function towerEntry(profile: Pick<Profile, 'tower'>, data: EncounterDefinition): BattleEntry {
  const hp = towerBook(profile).hp ?? {};
  return { hp: Object.fromEntries(data.heroes.map(h => [h.id, Math.min(h.maxHp, hp[h.id] ?? h.maxHp)])) };
}
// The floor's battle in progress, replayed from its entry (undefined without one).
export function towerState(profile: Profile, map: MapDefinition, lookup: EncounterLookup, play: BattleReplay = replay): BattleState | undefined {
  const book = towerBook(profile); const data = book.battle && towerEncounter(profile, map, lookup, book.floor);
  return data && book.battle ? play(data, book.battle.commands, towerEntry(profile, data)) : undefined;
}

// '' when `floor`'s battle may begin. Otherwise: 'locked' (the tower is not open), 'battle' (a battle is in progress),
// 'stale' (`floor` is not the climb's next floor), 'closed' (the floor is not open yet, or does not exist), 'team' (no
// field team), 'downed' (a fielded hero has no HP left in this segment) or 'full' (its first-clear reward would not fit).
export function towerStartReason(profile: Profile, maps: readonly MapDefinition[], lookup: EncounterLookup, floor: number): string {
  const map = maps[0]; if (!map || !featureOpen(profile, maps, 'tower')) return 'locked';
  const book = towerBook(profile);
  if (book.battle) return 'battle';
  if (floor !== book.floor) return 'stale';
  const f = towerFloor(map, floor);
  if (!f || floor > towerOpenFloors(profile, maps)) return 'closed';
  const data = towerEncounter(profile, map, lookup, floor); if (!data) return 'team';
  if (Object.values(towerEntry(profile, data).hp).some(hp => hp <= 0)) return 'downed';
  return floor <= book.best || rewardFits(profile, map, f.reward) ? '' : 'full';
}
export function towerStart(initial: Profile, maps: readonly MapDefinition[], lookup: EncounterLookup, floor: number): ProfileResult {
  const reason = towerStartReason(initial, maps, lookup, floor);
  if (reason) return { profile: initial, event: { type: 'blocked', reason } };
  const profile = structuredClone(initial); const book = towerBook(profile);
  profile.tower = { ...book, battle: { version: towerEncounter(profile, maps[0]!, lookup, floor)!.version, commands: [] } };
  return { profile, event: { type: 'towerStarted', floor } };
}

const COMMAND_KEYS = ['beat', 'heroId', 'action', 'targetId', 'cooldownAction', 'cooldownTargetId', 'recipientId'] as const;
const sameCommand = (a: Command, b: Command) => COMMAND_KEYS.every(k => a[k] === b[k]);
// Records the battle's committed turns (the whole list: turns are only ever added) and, once it has ended, applies it.
// Blocked: 'noBattle', 'rewrite' (a committed turn changed or went missing), 'illegal' (a turn the resolver refuses, or
// too many). While the battle goes on the event is `towerTurns`; its end gives `towerCleared` or `towerLost`.
export function towerBattle(initial: Profile, maps: readonly MapDefinition[], lookup: EncounterLookup, commands: readonly Command[], play: BattleReplay = replay):
  ProfileResult | { profile: Profile; event: { type: 'towerTurns'; floor: number } } {
  const map = maps[0]; const book = towerBook(initial); const kept = book.battle?.commands;
  if (!map || !kept) return { profile: initial, event: { type: 'blocked', reason: 'noBattle' } };
  if (commands.length < kept.length || kept.some((c, i) => !sameCommand(c, commands[i]!))) return { profile: initial, event: { type: 'blocked', reason: 'rewrite' } };
  if (commands.length > MAX_TOWER_COMMANDS) return { profile: initial, event: { type: 'blocked', reason: 'illegal' } };
  const data = towerEncounter(initial, map, lookup, book.floor);
  if (!data) return { profile: initial, event: { type: 'blocked', reason: 'illegal' } };
  let state: BattleState;
  try { state = play(data, commands, towerEntry(initial, data)); } catch { return { profile: initial, event: { type: 'blocked', reason: 'illegal' } }; }
  const profile = structuredClone(initial);
  profile.tower = { ...book, battle: { version: book.battle!.version, commands: commands.map(c => ({ ...c })) } };
  if (state.outcome === 'active') return { profile, event: { type: 'towerTurns', floor: book.floor } };
  return finish(profile, map, state);
}
function finish(profile: Profile, map: MapDefinition, state: BattleState): ProfileResult {
  const book = towerBook(profile); const floor = book.floor; const f = towerFloor(map, floor)!;
  if (state.outcome !== 'victory') {
    const back = segmentStart(map, floor);
    profile.tower = { best: book.best, floor: back };
    return { profile, event: { type: 'towerLost', floor, back } };
  }
  const hp = { ...book.hp }; for (const h of state.heroes) hp[h.id] = Math.max(0, h.hp);
  const first = floor > book.best; const rest = floor % map.tower.segment === 0;
  if (first) payReward(profile, map, f.reward);
  profile.tower = { best: Math.max(book.best, floor), floor: floor + 1, ...(rest ? {} : { hp }) };
  return { profile, event: { type: 'towerCleared', floor, first, ...(first ? { reward: f.reward } : {}), rest, rounds: state.round } };
}

// Back to the segment's first floor at full HP. With a battle in progress this gives it up: a loss (T4). Without one it
// is the player's choice (a hurt team starts the segment over); 'fresh' when the climb already stands there unhurt.
export function towerRestart(initial: Profile, maps: readonly MapDefinition[]): ProfileResult {
  const map = maps[0]; if (!map || !featureOpen(initial, maps, 'tower')) return { profile: initial, event: { type: 'blocked', reason: 'locked' } };
  const book = towerBook(initial); const back = segmentStart(map, book.floor);
  if (!book.battle && book.floor === back && !book.hp) return { profile: initial, event: { type: 'blocked', reason: 'fresh' } };
  const profile = structuredClone(initial); profile.tower = { best: book.best, floor: back };
  return { profile, event: book.battle ? { type: 'towerLost', floor: book.floor, back, forfeit: true } : { type: 'towerRestarted', floor: back } };
}
