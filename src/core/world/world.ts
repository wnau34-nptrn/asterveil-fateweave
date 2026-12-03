import { applyMineAction, deliverMineWorkers, type MineAction, minePressureStep, mineVisibility, recordMineStory } from './mine';
import {bossReward} from './boss-equipment';
import { clampRun, RUN_CAP } from './caps';
import {huntedReward} from './targeted-loot';
import { replay, withLevel, withParty, withPet, withStrength } from '../battle/engine';
import { boulderAt, leverPuzzleAt, openPit, passableWall, runePuzzleAt, secretAt } from './puzzles';
import { lowTide, stepsToTurn, sweptBack, tideBlock, waterAt } from './tide';
import type { EnemyDefinition, EnemyTrait, BattleEntry, BattleState, Command, EncounterDefinition, HeroDefinition, HeroTalents, ActionId, PassiveId } from '../battle/types';
import type { RecruitPoint, ActiveBattle, BattleKind, ChestDefinition, Company, Direction, ExpGain, ExpeditionState, LootTable, MapDefinition, MemberProgress, Point, PotionId, Resources, Talents, Tile, WorldEvent, WorldResult, ZoneDefinition, Gear, Item, EliteDefinition, EventChoice, MapEventDefinition, MapEventKind, GearSlot, QuestObjective } from './types';
import { affixPool, gearTotals } from './equipment';
import { effectiveTalents, isBigTree, memberTalentReason, treeClears } from './talents';
import { battleTomes, chestTomes } from './tomes';
import type { TalentNode } from './types';
import { LEGACY_RESERVE, PARTY_SLOTS, POTION_IDS, SET_IDS, type Lane, type Roster } from './types';
import { formation, laneReason, placed, withLane } from './formation';
import { battlePet, luckyTier, petBlessing, sightRadius, wardedChance } from './pet-blessings';

// Pure expedition rules: no DOM, Phaser, clocks or Math.random. Every roll is
// derived from (seed, rolls) so a reload can never re-roll an outcome.
export type EncounterLookup = (id: string) => EncounterDefinition | undefined;
const offsets: Record<Direction, Point> = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };

export function rollPercent(seed: number, index: number): number {
  let t = (seed ^ Math.imul(index + 1, 0x9e3779b9)) >>> 0;
  t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) % 100;
}
export function tileAt(map: MapDefinition, p: Point): Tile | undefined {
  const ch = map.rows[p.y]?.[p.x];
  if (ch === undefined) return undefined;
  if (ch === '#') return { kind: 'wall', zoneId: '' };
  const special = ({ S: 'start', C: 'camp', B: 'boss', G: 'goal' } as const)[ch as 'S'];
  if (special) return { kind: special, zoneId: map.specialZones[ch as 'S'] };
  return { kind: 'floor', zoneId: map.floorZones[ch] ?? '' };
}
export const zoneOf = (map: MapDefinition, id: string): ZoneDefinition | undefined => map.zones.find(z => z.id === id);
export function findTiles(map: MapDefinition, kind: Tile['kind']): Point[] {
  const found: Point[] = [];
  map.rows.forEach((row, y) => [...row].forEach((_, x) => { if (tileAt(map, { x, y })?.kind === kind) found.push({ x, y }); }));
  return found;
}
export const startOf = (map: MapDefinition): Point => findTiles(map, 'start')[0]!;
export const isRevealed = (state: ExpeditionState, map: MapDefinition, p: Point): boolean => state.revealed[p.y * map.rows[0]!.length + p.x] === '1';
// Tiles that can trigger an encounter roll; start/camp/goal and safe zones never do.
function rollingZone(map: MapDefinition, p: Point): ZoneDefinition | undefined {
  const tile = tileAt(map, p); const zone = tile && zoneOf(map, tile.zoneId);
  return tile?.kind === 'floor' && zone && !zone.safe ? zone : undefined;
}
export function encounterChance(state: ExpeditionState, map: MapDefinition, p: Point = state.position): number {
  // A repel potion stops random encounters while it lasts.
  // PET-2: the ward blessing lowers it (random encounters only).
  const zone = state.repel > 0 ? undefined : rollingZone(map, p);
  return zone ? wardedChance(state, map, Math.min(zone.cap, zone.base + state.pressure)) : 0;
}
export function visibleMineCells(state: ExpeditionState, map: MapDefinition): ReadonlySet<number> | undefined {
  const mine = map.mine;
  if (!mine) return;
  const darkAt = (point: Point): boolean => mine.darkZones.includes(tileAt(map, point)?.zoneId ?? '');
  const { x, y } = state.position;
  // An opened wall still uses the light of its passage.
  const dark = tileAt(map, state.position)?.kind === 'wall'
    ? Object.values(offsets).some(offset => darkAt({ x: x + offset.x, y: y + offset.y }))
    : darkAt(state.position);
  return mineVisibility(state, map, mine, dark);
}
export function reveal(state: ExpeditionState, map: MapDefinition): void {
  const width = map.rows[0]!.length; const cells = [...state.revealed]; const r = sightRadius(state, map);
  const visible = visibleMineCells(state, map);
  if (visible) {
    for (const index of visible) cells[index] = '1';
    state.revealed = cells.join('');
    return;
  }
  for (let y = state.position.y - r; y <= state.position.y + r; y++) for (let x = state.position.x - r; x <= state.position.x + r; x++) {
    if (y >= 0 && y < map.rows.length && x >= 0 && x < width) cells[y * width + x] = '1';
  }
  state.revealed = cells.join('');
}
// Hero definitions available to the company: the teaching encounter's party plus the map's
// hireable mercenaries (a test can also extend the teaching party through the lookup).
export function heroCatalog(lookup: EncounterLookup, map: MapDefinition): readonly HeroDefinition[] {
  const base = lookup(map.tutorialEncounterId)!.heroes;
  return [...base, ...map.mercenaries.filter(m => !base.some(h => h.id === m.id))];
}
export function heroDef(lookup: EncounterLookup, map: MapDefinition, id: string): HeroDefinition | undefined {
  return heroCatalog(lookup, map).find(h => h.id === id);
}
export const rosterIds = (state: ExpeditionState): string[] => [...state.roster.deployed, ...state.roster.reserve];
// ---- P02 (OD-11): reserve slots and fatigue ----
// The reserve this run may fill (fixed at departure; runs from before v45 keep the legacy four).
export const reserveCap = (state: Pick<ExpeditionState, 'reserveSlots'>): number => state.reserveSlots ?? LEGACY_RESERVE;
export const fatigueOf = (state: Pick<ExpeditionState, 'fatigue'>, id: string): number => state.fatigue?.[id] ?? 0;
// The percent a member's fatigue cuts from its hits and direct heals: one `stepPercent` per step reached.
export const fatigueCut = (map: Pick<MapDefinition, 'camp'>, points: number): number =>
  map.camp.fatigue.steps.filter(step => points >= step).length * map.camp.fatigue.stepPercent;
// How many steps a member has reached (0 = fresh).
export const fatigueStep = (map: Pick<MapDefinition, 'camp'>, points: number): number => map.camp.fatigue.steps.filter(step => points >= step).length;
function setFatigue(state: ExpeditionState, id: string, points: number): void {
  if (points > 0) (state.fatigue ??= {})[id] = points;
  else if (state.fatigue) { delete state.fatigue[id]; if (!Object.keys(state.fatigue).length) delete state.fatigue; }
}
// After each battle (not the prologue): every deployed member gains a point, every reserve member sheds one.
function tire(state: ExpeditionState, map: MapDefinition): void {
  for (const id of state.roster.deployed) setFatigue(state, id, Math.min(map.camp.fatigue.cap, fatigueOf(state, id) + 1));
  for (const id of state.roster.reserve) setFatigue(state, id, fatigueOf(state, id) - 1);
}
// Story recruits (owner 2026-10-23): each joins at its own story point. A guest who fought the prologue joins for good at
// the win; the other guests then part ways (`arrivals`) and leave the roster until their point (a camp is reached, the
// boss fight starts). There a waiting recruit steps back in (a free party slot, else the reserve) at full HP. Both are
// settled into the company.
export function recruit(state: ExpeditionState, map: MapDefinition, at: RecruitPoint, lookup?: EncounterLookup): string[] {
  const ids = (map.recruits ?? []).filter(r => r.at === at && (!r.camp || (r.camp.x === state.position.x && r.camp.y === state.position.y))).map(r => r.hero);
  if (map.mine) for (const id of ids) recordMineStory(state, id);
  const arriving = ids.filter(id => state.arrivals?.includes(id));
  if (arriving.length && !lookup) throw new Error('A recruit arrives: the encounter lookup is needed');
  for (const id of arriving) {
    state.arrivals = state.arrivals!.filter(x => x !== id); if (!state.arrivals.length) delete state.arrivals;
    state.roster[state.roster.deployed.length < PARTY_SLOTS ? 'deployed' : 'reserve'].push(id);
    state.members[id] = { stars: 1, shards: 0 }; state.hp[id] = memberDef(lookup!, map, state, id)!.maxHp;
  }
  const joined = [...ids.filter(id => state.guests?.includes(id)), ...arriving];
  if (joined.length) { state.recruited = [...state.recruited ?? [], ...joined]; if (state.guests) state.guests = state.guests.filter(id => !joined.includes(id)); }
  if (at === 'prologue') disband(state, map);
  if (state.guests && !state.guests.length) delete state.guests;
  return joined;
}
// After the prologue the guests who did not join part ways (this map's recruits come back at their point, prologue-only
// guests on a later map): what they wore goes to the bag (finds) or the spare items.
function disband(state: ExpeditionState, map: MapDefinition): void {
  for (const id of state.guests ?? []) {
    if (map.recruits?.some(r => r.hero === id)) (state.arrivals ??= []).push(id);
    for (const item of Object.values(state.members[id]?.gear ?? {}) as Item[]) (item.uid ? state.spare : state.found).push(item);
    state.roster.deployed = state.roster.deployed.filter(x => x !== id); state.roster.reserve = state.roster.reserve.filter(x => x !== id);
    if (state.roster.lanes) delete state.roster.lanes[id];
    delete state.members[id]; delete state.hp[id];
  }
  delete state.guests;
}
// Starter recruitment (owner 2026-10-23): the offers for the next pick, fixed by the seed and the picks made so far (no
// encounter rolls are used). While nobody in the team is a `support` mercenary, one of them replaces the last offer.
// `legacy` (save < v67): the three-offer choice that runs saved before the first fate weave still use.
export function draftOffers(state: ExpeditionState, map: MapDefinition, legacy = false): string[] {
  const d = map.draft; if (!d) return [];
  const taken = rosterIds(state); const left = d.pool.filter(id => !taken.includes(id));
  const salt = (state.seed ^ Math.imul(taken.length + 1, 0x2545f491)) >>> 0; const offers: string[] = [];
  if (d.fate && !legacy) {
    // OD-59: one offer: a support while the party has none from the pool, then an attacker.
    const support = left.filter(id => d.support.includes(id)), attack = left.filter(id => !d.support.includes(id));
    const from = !taken.some(id => d.support.includes(id)) && support.length ? support : attack.length ? attack : left;
    return from.length ? [from[rollPercent(salt, 0) % from.length]!] : [];
  }
  for (let i = 0; offers.length < Math.min(map.company.offers, left.length); i++) {
    const rest = left.filter(id => !offers.includes(id)); offers.push(rest[(rollPercent(salt, i) * 7919 + i) % rest.length]!);
  }
  const support = left.filter(id => d.support.includes(id));
  if (offers.length && support.length && !taken.some(id => d.support.includes(id)) && !offers.some(id => d.support.includes(id)))
    offers[offers.length - 1] = support[rollPercent(salt, 99) % support.length]!;
  return offers;
}
// Takes offer `index`: the mercenary joins the party (a free slot, else the reserve) at full HP and the company when the
// run settles. Without `lookup` (settling) the HP is left out.
export function draftPick(initial: ExpeditionState, map: MapDefinition, index: number, lookup?: EncounterLookup): WorldResult {
  const id = initial.draft?.offers[index];
  if (!id || initial.battle) return { state: initial, event: { type: 'blocked', reason: 'busy' } };
  const state = structuredClone(initial); const draft = state.draft!;
  state.roster[state.roster.deployed.length < PARTY_SLOTS ? 'deployed' : 'reserve'].push(id);
  state.members[id] = { stars: 1, shards: 0 };
  if (lookup) state.hp[id] = memberDef(lookup, map, state, id)!.maxHp;
  state.recruited = [...state.recruited ?? [], id];
  if (--draft.left > 0) draft.offers = draftOffers(state, map, !!draft.legacy); else delete state.draft;
  return { state, event: { type: 'drafted', heroId: id } };
}
// Each star above ★1 adds `starStatPercent` to max HP, Attack and skill power. SPD never
// changes, so stars cannot reorder turns. Talents (2D-1b) add their stat percents and build
// `talents` for the resolver; no talents leaves the definition unchanged.
// Big skill trees (A6): the active skills a member can take into battle (the class's own plus unlocked nodes, in tree order).
export function skillChoices(base: HeroDefinition, map: MapDefinition, talents: Talents = {}, grants?: readonly TalentNode[]): ActionId[] {
  const all = effectiveTalents(map.talents[base.id] ?? [], talents, grants);
  const unlocked = (map.talents[base.id] ?? []).flatMap(n => 'unlock' in n.effect && (all[n.id] ?? 0) > 0 ? [n.effect.unlock] : []);
  return [...new Set([...base.actions.filter(a => a !== 'attack'), ...unlocked])];
}
// The battle buttons of a big-tree member: Attack plus the chosen loadout (or the first unlocked skills).
export function loadoutActions(base: HeroDefinition, map: MapDefinition, talents: Talents = {}, member?: Pick<MemberProgress, 'grants' | 'loadout'>): ActionId[] {
  const choices = skillChoices(base, map, talents, member?.grants); const picked = member?.loadout?.filter(a => choices.includes(a)) ?? [];
  return ['attack', ...(picked.length ? picked : choices).slice(0, map.progression.loadoutSize)];
}
// `member` supplies big-tree grants and the skill loadout (A6).
export function starred(base: HeroDefinition, stars: number, map: MapDefinition, level = 1, talents: Talents = {}, gear?: Gear, member?: Pick<MemberProgress, 'grants' | 'loadout' | 'skillLevels'>): HeroDefinition {
  const big = isBigTree(map.talents[base.id]);
  const actions = big ? loadoutActions(base, map, talents, member) : undefined;
  if (big) talents = effectiveTalents(map.talents[base.id]!, talents, member?.grants);
  // Stars and levels add up: each star `starStatPercent`, each level above 1 `levelStatPercent`.
  const bonus = (stars - 1) * map.company.starStatPercent + (level - 1) * map.progression.levelStatPercent;
  const gained = talentEffects(map, base.id, talents);
  // Equipment adds flat max HP and SPD, and Attack/Support/HP percents on top of stars, levels and talents
  // (stats design 2026-10-17); Armour, Resistance and Leech go to the battle as they are.
  const worn = gearTotals(map, gear);
  const equipped = !!(worn.hp || worn.hpPercent || worn.attackPercent || worn.support || worn.speed || worn.armour || worn.resist || worn.leech || worn.gear);
  const reordered = !!actions && (actions.length !== base.actions.length || actions.some((a, i) => a !== base.actions[i]));
  // Skill levels (tomes, save v37) go to the resolver as they are.
  const levels = member?.skillLevels && Object.keys(member.skillLevels).length ? { skillLevels: { ...member.skillLevels } } : {};
  if (!bonus && !gained.any && !equipped && !reordered && !levels.skillLevels) return base;
  const scale = (n: number, extra: number) => Math.round(n * (100 + bonus + extra) / 100);
  // ★3 adds the class's third skill; ★5 switches on its passive.
  // Big trees unlock these in the tree instead (A6).
  const skill = !big && stars >= 3 && base.unlocks && !base.actions.includes(base.unlocks.skill) ? [base.unlocks.skill] : [];
  // Physical skills grow with Attack; magical skills use the separately projected skillBonus.
  const damageBonus = bonus + gained.attack + worn.attackPercent;
  return { ...base, maxHp: scale(base.maxHp, gained.hp + worn.hpPercent) + worn.hp, attack: scale(base.attack, damageBonus - bonus), speed: base.speed + worn.speed,
    skillBonus: bonus + gained.skill + worn.support, damageBonus, actions: actions ?? [...base.actions, ...skill],
    ...(worn.armour + gained.armour ? { armour: worn.armour + gained.armour } : {}), ...(worn.resist ? { resist: worn.resist } : {}), ...(worn.leech ? { leech: worn.leech } : {}),
    ...(big ? (gained.passive ? { passive: gained.passive } : {}) : stars >= 5 && base.unlocks ? { passive: base.unlocks.passive } : {}), ...(gained.talents ? { talents: gained.talents } : {}), ...(worn.gear ? { gear: worn.gear } : {}), ...levels };
}
// Sums spent talent ranks into stat percents and the resolver's `HeroTalents`.
export function talentEffects(map: MapDefinition, heroId: string, talents: Talents): { any: boolean; hp: number; attack: number; skill: number; armour: number; passive?: PassiveId; talents?: HeroTalents } {
  const out: { any: boolean; hp: number; attack: number; skill: number; armour: number; passive?: PassiveId } = { any: false, hp: 0, attack: 0, skill: 0, armour: 0 }; const t: HeroTalents = {};
  for (const node of map.talents[heroId] ?? []) {
    const ranks = talents[node.id] ?? 0; if (!ranks) continue;
    const e = node.effect; out.any = true;
    if ('stat' in e) out[e.stat] += e.percent * ranks;
    else if ('power' in e) (t.power ??= {})[e.power] = (t.power[e.power] ?? 0) + e.amount * ranks;
    else if ('unlock' in e) continue;
    else if ('passive' in e) out.passive = e.passive;
    else if ('rule' in e) (t.rules ??= {})[e.rule] = Math.round(((t.rules[e.rule] ?? 0) + e.amount * ranks) * 100) / 100;
    else (t.caps ??= {})[e.cap] = e.amount ?? 0;
  }
  return Object.keys(t).length ? { ...out, talents: t } : out;
}
// The members of a profile or a run with the camp EXP they share (P01).
export interface Party { members: Record<string, MemberProgress>; campXp: number }
export function memberDef(lookup: EncounterLookup, map: MapDefinition, party: Party, id: string): HeroDefinition | undefined {
  const base = heroDef(lookup, map, id); const m = party.members[id];
  return base && wounded(starred(base, m?.stars ?? 1, map, levelOf(map, party), m?.talents, m?.gear, m), m?.wound);
}
// ---- Camp level (2D-1; P01 one level for the whole camp) ----
// EXP needed to go from `level` to the next one.
export const expToNext = (map: Pick<MapDefinition, 'progression'>, level: number): number => map.progression.nextBase + map.progression.nextPerLevel * level;
// Total camp EXP at the start of `level`: 20(L−1) + 45L(L−1)/2 with the draft numbers (Lv2 = 65, Lv10 = 2205).
export const levelXp = (map: Pick<MapDefinition, 'progression'>, level: number): number => (level - 1) * map.progression.nextBase + map.progression.nextPerLevel * level * (level - 1) / 2;
// Victories stop adding EXP at the cap. A save moved from per-member levels (v43) may keep the EXP a capped member had
// towards the next level, so the camp's EXP can sit up to one level's worth above the cap without raising it.
// OD-60 (save v68): the cap a camp has reached rises `capPerClear` levels for each map it has first-cleared past the first
// `capFreeClears` (10 → 13 after map 3, … up to `levelCap`); a run keeps the cap it set out with (`ExpeditionState.clears`).
export const capLevel = (map: Pick<MapDefinition, 'progression'>, clears = 0): number => {
  const r = map.progression; return Math.min(r.levelCap, r.capBase + r.capPerClear * Math.max(0, clears - r.capFreeClears));
};
export const capXp = (map: Pick<MapDefinition, 'progression'>, clears = 0): number => levelXp(map, capLevel(map, clears));
// The most camp EXP any save may hold: the highest cap plus one level's worth (see above).
export const maxCampXp = (map: Pick<MapDefinition, 'progression'>): number => levelXp(map, map.progression.levelCap) + expToNext(map, map.progression.levelCap) - 1;
export function campLevel(map: Pick<MapDefinition, 'progression'>, xp: number): number {
  let level = 1; while (level < map.progression.levelCap && xp >= levelXp(map, level + 1)) level++;
  return level;
}
export const levelOf = (map: Pick<MapDefinition, 'progression'>, party: Pick<Party, 'campXp'>): number => campLevel(map, party.campXp);
// The camp's progress within its level (`need` 0 at the cap).
export function campProgress(map: Pick<MapDefinition, 'progression'>, xp: number, clears = 0): { level: number; exp: number; need: number } {
  const level = campLevel(map, xp); const max = level >= capLevel(map, clears);
  return { level, exp: max ? 0 : xp - levelXp(map, level), need: max ? 0 : expToNext(map, level) };
}
// Monster level of a floor tile: the zone's low end at its southern (entrance) rows, rising to the high end in the north.
export function monsterLevelAt(map: MapDefinition, p: Point): number | undefined {
  const tile = tileAt(map, p); const zone = tile && zoneOf(map, tile.zoneId); if (!zone?.levels) return undefined;
  const ys = map.rows.flatMap((_, y) => map.rows[y]!.split('').some((_, x) => tileAt(map, { x, y })?.zoneId === zone.id) ? [y] : []);
  const [lo, hi] = zone.levels; const top = Math.min(...ys), bottom = Math.max(...ys);
  return bottom === top ? lo : lo + Math.round((bottom - p.y) / (bottom - top) * (hi - lo));
}
// EXP multiplier by how far the camp's level is above the monster's (never zero), with a catch-up bonus for fighting up.
// P04-05/06 (OD-34, draft): two levels under pays 115%, three or more 130% (was 110%), so a company that rushes maps 1–2
// reaches the rift warden nearer the map's level (docs/validation/p04-05-2026-11-14/README_TH.md).
export function expPercent(campLevel: number, monsterLevel: number): number {
  const gap = campLevel - monsterLevel;
  return gap <= -3 ? 130 : gap === -2 ? 115 : gap <= 2 ? 100 : gap === 3 ? 75 : gap === 4 ? 50 : gap === 5 ? 25 : 10;
}
// Max HP for the given members (default: the starting roster at ★1).
export function fullParty(lookup: EncounterLookup, map: MapDefinition, ids?: readonly string[], party: Party = { members: {}, campXp: 0 }): Record<string, number> {
  return Object.fromEntries((ids ?? map.startingRoster).map(id => [id, memberDef(lookup, map, party, id)!.maxHp]));
}
// An expedition starts with the team brought from the lobby (roster + their stars) at full HP.
export function newExpedition(map: MapDefinition, lookup: EncounterLookup, seed: number, company?: Company, tutorialDone = false): ExpeditionState {
  const width = map.rows[0]!.length;
  const roster = company ? structuredClone(company.roster) : { deployed: [...map.startingRoster], reserve: [] };
  const members = company ? structuredClone(company.members) : Object.fromEntries(map.startingRoster.map(id => [id, { stars: 1, shards: 0 }]));
  const state: ExpeditionState = {
    mapId: map.id, mapVersion: map.version, seed: seed >>> 0, rolls: 0, position: startOf(map), steps: 0, pressure: 0,
    revealed: '0'.repeat(width * map.rows.length), roster, members,
    hp: fullParty(lookup, map, [...roster.deployed, ...roster.reserve], { members, campXp: company?.campXp ?? 0 }), camp: null, campXp: company?.campXp ?? 0,
    resources: { ore: 0, gold: 0, ember: 0, shard: 0 }, openedChests: [], restReady: true,
    tutorialDone, bossDefeated: false, completed: false, wins: 0, defeats: 0, battle: null, found: [], dry: 0,
    potions: company?.potions ? { ...company.potions } : { salve: 0, tonic: 0, repel: 0, calm: 0 }, repel: 0,
    ...(company?.reserveSlots ? { reserveSlots: company.reserveSlots } : {}), ...(company?.clears ? { clears: company.clears } : {}),
    elitesDefeated: [], eventsDone: [], dust: 0, herbs: [], visited: [], respawns: {}, spare: [],
    runes: {}, solved: [], levers: [], boulders: {}, secrets: [],
  };
  reveal(state, map);
  return state;
}
// The battle keeps the deployed members' set lanes (formation, v36); the lanes they fight in follow from them.
const startBattle = (state: ExpeditionState, kind: BattleKind, encounterId: string, level?: number, source?: string, percent?: number): ActiveBattle =>
  ({ kind, encounterId, entry: Object.fromEntries(state.roster.deployed.map(id => [id, state.hp[id]!])), commands: [], ...(level ? { level } : {}), ...(source ? { source } : {}), ...(percent && percent !== 100 ? { percent } : {}), lanes: setLanes(state.roster) });
const setLanes = (roster: Roster): Record<string, Lane> => Object.fromEntries(roster.deployed.flatMap(id => roster.lanes?.[id] ? [[id, roster.lanes[id]]] : []));
export const recommendedLane = (lookup: EncounterLookup, map: MapDefinition) => (id: string): Lane => heroDef(lookup, map, id)?.lane ?? 'front';
// The lane each deployed hero fights in. A battle saved before formations (no `lanes`) keeps every class lane.
export function battleLanes(state: ExpeditionState, map: MapDefinition, lookup: EncounterLookup): Record<string, Lane> | undefined {
  const lanes = state.battle ? state.battle.lanes : state.roster.lanes ?? {};
  return lanes && formation({ ...state.roster, lanes }, recommendedLane(lookup, map));
}
// Prologue (lore 2026-10-16): on a company's first expedition, Vargoth's vanguard attacks at the start tile
// before the first step. The battle is the ordinary tutorial battle; old saves still meet it on the first step.
export function startPrologue(initial: ExpeditionState, map: MapDefinition): WorldResult {
  if (initial.tutorialDone || initial.battle || initial.completed || initial.steps > 0) return { state: initial, event: { type: 'blocked', reason: 'busy' } };
  const state = structuredClone(initial);
  state.battle = startBattle(state, 'tutorial', map.tutorialEncounterId);
  return { state, event: { type: 'encounter', kind: 'tutorial', encounterId: map.tutorialEncounterId, chance: 100 } };
}
// ---- Phase 3A: elites and events ----
// An elite that can be walked around (not `forced`) pays the richer optional-elite reward.
export const optionalElite = (map: MapDefinition, source?: string): boolean => map.elites.some(e => e.id === source && !e.forced && !e.mini);
export const miniBoss = (map: MapDefinition, source?: string): boolean => map.elites.some(e => e.id === source && e.mini);
// The rift seal (3B): which objectives this run has done, and whether enough are done to face the boss.
export const objectiveDone = (state: ExpeditionState, o: QuestObjective): boolean =>
  o.kind === 'chests' ? state.openedChests.length >= o.count : o.kind === 'lanterns' ? (state.lanterns?.length ?? 0) >= o.count
    : o.kind === 'rescued' ? (state.mine?.rescue.rescued.length ?? 0) >= o.count
    : o.kind === 'elite' ? state.elitesDefeated.includes(o.target) : o.kind === 'chest' ? state.openedChests.includes(o.target) : state.eventsDone.includes(o.target);
export function questDone(state: ExpeditionState, map: MapDefinition): string[] {
  return map.quest.objectives.filter(o => objectiveDone(state, o)).map(o => o.id);
}
// Map 4 (save v68): the side story beside the seal; every objective in one run that comes home (profile `settle`).
export const storyDone = (state: ExpeditionState, map: MapDefinition): boolean => !!map.story && map.story.objectives.every(o => objectiveDone(state, o));
// A gazed reflection's journal page id.
export const memoryNote = (eventId: string): string => `memory:${eventId}`;
export const questComplete = (state: ExpeditionState, map: MapDefinition): boolean => questDone(state, map).length >= map.quest.need;
// P05-02: an optional quest (maps 1–2) never seals the boss.
export const bossSealed = (state: ExpeditionState, map: MapDefinition): boolean => !map.quest.optional && !state.bossDefeated && !questComplete(state, map);
// A shrine wound lowers max HP by a percent for the rest of the run.
export const wounded = (def: HeroDefinition, wound = 0): HeroDefinition => wound ? { ...def, maxHp: Math.max(1, Math.round(def.maxHp * (100 - wound) / 100)) } : def;
export const eliteAt = (map: MapDefinition, p: Point): EliteDefinition | undefined => map.elites.find(e => e.x === p.x && e.y === p.y);
export const eventAt = (map: MapDefinition, p: Point): MapEventDefinition | undefined => map.events.find(e => e.x === p.x && e.y === p.y);
// An unbeaten elite blocks its tile; an unfinished event is waiting on its tile.
export const eliteBlocks = (state: ExpeditionState, map: MapDefinition, p: Point): EliteDefinition | undefined => { const e = eliteAt(map, p); return e && !state.elitesDefeated.includes(e.id) ? e : undefined; };
export const pendingEvent = (state: ExpeditionState, map: MapDefinition, p: Point = state.position): MapEventDefinition | undefined => { const e = eventAt(map, p); return e && !state.eventsDone.includes(e.id) ? e : undefined; };

function checkMineObjective(state: ExpeditionState, map: MapDefinition, lookup?: EncounterLookup): void {
  const waits = map.recruits?.some(recruit => recruit.at === 'first-objective' && !state.mine?.stories.includes(recruit.hero));
  if (map.mine && waits && questDone(state, map).length) recruit(state, map, 'first-objective', lookup);
}

function reachMineCamp(state: ExpeditionState, map: MapDefinition, lookup?: EncounterLookup): void {
  if (!map.mine) return;
  deliverMineWorkers(state, map.mine);
  checkMineObjective(state, map, lookup);
}

export function interactMine(initial: ExpeditionState, map: MapDefinition, action: MineAction, lookup?: EncounterLookup): WorldResult {
  const blocked = (): WorldResult => ({ state: initial, event: { type: 'blocked', reason: 'busy' } });
  if (!map.mine || initial.battle || initial.completed || initial.draft || !initial.roster.deployed.some(id => initial.hp[id]! > 0)) return blocked();
  const state = structuredClone(initial);
  if (!applyMineAction(state, map, map.mine, action)) return blocked();
  checkMineObjective(state, map, lookup);
  reveal(state, map);
  return { state, event: { type: 'mine', action } };
}

// `lookup` lets gear Trail regen heal on the step (stats design); without it the step heals nobody.
export function move(initial: ExpeditionState, map: MapDefinition, dir: Direction, lookup?: EncounterLookup): WorldResult {
  // The starter recruitment comes first.
  if (initial.draft) return { state: initial, event: { type: 'blocked', reason: 'busy' } };
  if (initial.battle || initial.completed) return { state: initial, event: { type: 'blocked', reason: 'busy' } };
  const target = { x: initial.position.x + offsets[dir].x, y: initial.position.y + offsets[dir].y };
  const tile = tileAt(map, target);
  if (!tile) return { state: initial, event: { type: 'blocked', reason: 'edge' } };
  // 3C: opened puzzle doors and secret walls can be walked through; everything else that is '#' blocks.
  if (tile.kind === 'wall' && !passableWall(initial, map, target)) return { state: initial, event: { type: 'blocked', reason: 'wall' } };
  if (!initial.roster.deployed.some(id => initial.hp[id]! > 0)) return { state: initial, event: { type: 'blocked', reason: 'party' } };
  if (openPit(initial, map, target)) return { state: initial, event: { type: 'blocked', reason: 'pit' } };
  // Map 4: water by the tide (tide.ts).
  const wet = tideBlock(initial, map, target); if (wet) return { state: initial, event: { type: 'blocked', reason: wet } };
  const state = structuredClone(initial);
  // A boulder in the way is pushed one tile in the walking direction: onto plain floor, or into its pit, which it fills.
  const boulder = boulderAt(state, map, target); let pushed: WorldEvent | undefined;
  if (boulder) {
    const next = { x: target.x + offsets[dir].x, y: target.y + offsets[dir].y }; const into = tileAt(map, next);
    const pit = boulder.pit.x === next.x && boulder.pit.y === next.y;
    const free = into?.kind === 'floor' && !boulderAt(state, map, next) && !openPit(state, map, next) && !eliteAt(map, next) && !eventAt(map, next) && !chestAt(map, next)
      && !runePuzzleAt(map, next) && !leverPuzzleAt(map, next) && !waterAt(map, next, state.solved);
    if (!pit && !free) return { state: initial, event: { type: 'blocked', reason: 'stone' } };
    if (pit) { state.solved.push(boulder.id); delete state.boulders[boulder.id]; } else state.boulders[boulder.id] = next;
    pushed = { type: 'pushed', puzzleId: boulder.id, filled: pit };
  }
  // The boss is visible and blocks its tile: stepping into it starts the fight in place.
  // Until the rift seal is broken (enough objectives), the boss cannot be challenged.
  if (tile.kind === 'boss' && bossSealed(state, map)) return { state: initial, event: { type: 'blocked', reason: 'sealed' } };
  if (tile.kind === 'boss' && !state.bossDefeated) {
    // The boss's story recruit comes back as the fight starts and fights it with the party (owner 2026-10-23: a map-1
    // party of three wins the boss far too rarely, docs/validation/balance-sim/CAMPAIGN.md).
    recruit(state, map, 'boss', lookup);
    state.battle = startBattle(state, 'boss', map.bossEncounterId, map.bossLevel, undefined, map.bossPercent);
    return { state, event: { type: 'encounter', kind: 'boss', encounterId: map.bossEncounterId, chance: 100 } };
  }
  // An elite holds its gate the same way: stepping into it starts the fight; beaten, the gate is open for the run.
  const elite = eliteBlocks(state, map, target);
  if (elite) {
    state.battle = startBattle(state, 'elite', elite.encounterId, elite.level !== undefined ? elite.level + (state.respawns[elite.id] ?? 0) : undefined, elite.id, elite.percent);
    return { state, event: { type: 'encounter', kind: 'elite', encounterId: elite.encounterId, chance: 100 } };
  }
  // Map 4: stepping into shallow water remembers the dry tile left behind; the incoming tide sweeps a party on foot back there.
  if (map.tide) {
    if (!waterAt(map, target, state.solved)) delete state.shore;
    else if (!waterAt(map, state.position, state.solved)) state.shore = { ...state.position };
  }
  state.position = target; state.steps++; reveal(state, map);
  if (lookup) { trailRegen(state, map, lookup); petRenewal(state, map, lookup); }
  if (map.tide && state.shore && sweptBack(state, map)) {
    const to = state.shore; state.position = { ...to }; delete state.shore; reveal(state, map);
    return { state, event: { type: 'washed', to: { ...to } } };
  }
  // 3C: puzzle tiles answer instead of rolling an encounter on that step.
  if (pushed) return { state, event: pushed };
  // 3D: a glowing herb is picked up (once per run) instead of rolling an encounter.
  const herb = map.herbs.find(h => h.x === target.x && h.y === target.y);
  if (herb && !state.herbs.includes(herb.id)) { state.herbs.push(herb.id); return { state, event: { type: 'herb', herbId: herb.id } }; }
  // Map 4: a moon lantern is lit and a lost note picked up (once per run each).
  const lantern = map.lanterns?.find(l => l.x === target.x && l.y === target.y);
  if (!map.mine && lantern && !state.lanterns?.includes(lantern.id)) { (state.lanterns ??= []).push(lantern.id); return { state, event: { type: 'lantern', lanternId: lantern.id, lit: state.lanterns.length } }; }
  const note = map.notes?.find(n => n.x === target.x && n.y === target.y);
  if (note && !state.notes?.includes(note.id)) { (state.notes ??= []).push(note.id); return { state, event: { type: 'note', noteId: note.id } }; }
  const secret = secretAt(map, target);
  if (secret && !state.secrets.includes(secret.id)) {
    state.secrets.push(secret.id);
    if (map.mine) reveal(state, map);
    return { state, event: { type: 'secret', secretId: secret.id } };
  }
  const runes = runePuzzleAt(map, target);
  if (runes && !state.solved.includes(runes.id)) {
    // The right stone advances the sequence; a wrong one resets it (and counts as the first stone if it is the first).
    const index = runes.stones.findIndex(s => s.x === target.x && s.y === target.y); const at = state.runes[runes.id] ?? 0;
    const reset = index !== at; const step = reset ? (index === 0 ? 1 : 0) : at + 1;
    const solved = step >= runes.stones.length;
    if (solved) { state.solved.push(runes.id); delete state.runes[runes.id]; } else state.runes[runes.id] = step;
    return { state, event: { type: 'rune', puzzleId: runes.id, step, solved, reset } };
  }
  const levers = leverPuzzleAt(map, target);
  if (levers && !state.solved.includes(levers.id)) {
    const key = `${levers.id}:${levers.levers.findIndex(l => l.x === target.x && l.y === target.y)}`;
    if (!state.levers.includes(key)) {
      state.levers.push(key);
      const pulled = state.levers.filter(k => k.startsWith(`${levers.id}:`)).length; const solved = pulled >= levers.levers.length;
      if (solved) state.solved.push(levers.id);
      return { state, event: { type: 'lever', puzzleId: levers.id, pulled, solved } };
    }
  }
  // Reaching a camp makes it the defeat return point, whether or not the party rests.
  if (tile.kind === 'camp') {
    state.camp = { ...target };
    if (!state.visited.includes(key(target))) state.visited.push(key(target));
    recruit(state, map, 'camp', lookup);
    reachMineCamp(state, map, lookup);
  }
  if (tile.kind === 'goal') { state.completed = true; return { state, event: { type: 'goal' } }; }
  // An event tile asks for a choice instead of rolling an encounter.
  const waiting = pendingEvent(state, map, target);
  if (waiting) return { state, event: { type: 'event', eventId: waiting.id } };
  const zone = rollingZone(map, target);
  if (!zone) return { state, event: { type: 'moved', chance: 0 } };
  // Each step through an encounter zone uses up one step of repel, with no roll and no pressure.
  if (state.repel > 0) { state.repel--; return { state, event: { type: 'moved', chance: 0 } }; }
  const chance = encounterChance(state, map);
  if (rollPercent(state.seed, state.rolls++) < chance) {
    state.pressure = 0;
    let encounterId = map.tutorialEncounterId; let kind: BattleKind = 'tutorial';
    if (state.tutorialDone) {
      kind = 'random';
      const total = zone.pool.reduce((sum, e) => sum + e.weight, 0);
      let pick = rollPercent(state.seed, state.rolls++) % total;
      encounterId = zone.pool.find(e => (pick -= e.weight) < 0)!.encounterId;
    }
    // Random encounters take the monster level of the tile; the tutorial and boss keep their own.
    state.battle = startBattle(state, kind, encounterId, kind === 'random' ? monsterLevelAt(map, target) : undefined);
    return { state, event: { type: 'encounter', kind, encounterId, chance } };
  }
  state.pressure = Math.min(zone.cap, state.pressure + minePressureStep(initial, map, target, zone.id, zone.step));
  return { state, event: { type: 'moved', chance } };
}

export const atCamp = (state: ExpeditionState, map: MapDefinition): boolean =>
  !state.battle && !state.completed && tileAt(map, state.position)?.kind === 'camp';
// Camps and the map entrance are muster points: the brought team can be rearranged there
// and the expedition can be left (withdrawn) to return to the lobby.
export const atMuster = (state: ExpeditionState, map: MapDefinition): boolean =>
  !state.battle && !state.completed && ['camp', 'start'].includes(tileAt(map, state.position)?.kind ?? '');
export function canRest(state: ExpeditionState, map: MapDefinition): boolean { return atCamp(state, map) && state.restReady; }
// A high tide can strand the party on a dry tile. Wait only if the tide has cut every exit
// and at least one adjacent shallow tile will reopen when the water drops.
export function trappedByTide(state: ExpeditionState, map: MapDefinition): boolean {
  if (!map.tide || state.boat || state.battle || state.completed || state.draft || lowTide(state, map)) return false;
  const exits = Object.values(offsets).map(({ x, y }) => ({ x: state.position.x + x, y: state.position.y + y }))
    .filter(at => {
      const tile = tileAt(map, at);
      return tile && (tile.kind !== 'wall' || passableWall(state, map, at)) && !openPit(state, map, at);
    });
  return exits.some(at => tideBlock(state, map, at) === 'tide') && exits.every(at => tideBlock(state, map, at));
}

// Waiting advances the tide without taking a step.
export const canWaitTide = (state: ExpeditionState, map: MapDefinition): boolean =>
  !!map.tide && !state.draft && (atCamp(state, map) || trappedByTide(state, map));
export function waitTide(initial: ExpeditionState, map: MapDefinition): WorldResult {
  if (!canWaitTide(initial, map)) return { state: initial, event: { type: 'blocked', reason: 'busy' } };
  const state = structuredClone(initial); state.tideWait = (state.tideWait ?? 0) + stepsToTurn(state, map);
  return { state, event: { type: 'waited', low: lowTide(state, map) } };
}
const percentOf = (max: number, percent: number) => Math.max(1, Math.ceil(max * percent / 100));
// A rest heals standing members by a share of max HP; the fallen need an ember each.
export function rest(initial: ExpeditionState, map: MapDefinition, lookup: EncounterLookup): WorldResult {
  if (!canRest(initial, map)) return { state: initial, event: { type: 'blocked', reason: 'busy' } };
  const state = structuredClone(initial); const full = fullParty(lookup, map, rosterIds(state), state);
  for (const [id, max] of Object.entries(full)) if (state.hp[id]! > 0) state.hp[id] = Math.min(max, state.hp[id]! + percentOf(max, map.camp.restHealPercent));
  // P02: a rest also eases everyone's fatigue.
  for (const id of rosterIds(state)) setFatigue(state, id, fatigueOf(state, id) - map.camp.fatigue.rest);
  state.pressure = 0; state.camp = { ...state.position }; state.restReady = false; delete state.restWins;
  // 4C: beaten optional elites (not gate guards, not the mini-boss) return after a rest, one level higher.
  const respawned = map.elites.filter(e => !e.forced && !e.mini && state.elitesDefeated.includes(e.id) && (state.respawns[e.id] ?? 0) < RUN_CAP.respawns).map(e => e.id);
  for (const id of respawned) { state.elitesDefeated = state.elitesDefeated.filter(e => e !== id); state.respawns[id] = (state.respawns[id] ?? 0) + 1; }
  return { state, event: { type: 'rested', ...(respawned.length ? { respawned } : {}) } };
}
export function canRevive(state: ExpeditionState, map: MapDefinition, heroId: string): boolean {
  return atCamp(state, map) && state.resources.ember > 0 && state.hp[heroId] === 0;
}
export function revive(initial: ExpeditionState, map: MapDefinition, lookup: EncounterLookup, heroId: string): WorldResult {
  if (!canRevive(initial, map, heroId)) return { state: initial, event: { type: 'blocked', reason: 'busy' } };
  const state = structuredClone(initial);
  state.hp[heroId] = percentOf(memberDef(lookup, map, state, heroId)!.maxHp, map.camp.reviveHpPercent); state.resources.ember--;
  return { state, event: { type: 'revived', heroId } };
}

// Roster management anywhere outside battle (map bag, owner 2026-10-17): a deployed member and a reserve member
// trade places, or one member moves to a free slot on the other side. At least one member stays deployed.
export const canManage = (state: ExpeditionState): boolean => !state.battle && !state.completed;
// Spend only unallocated level points during exploration. Reset remains a lobby action.
export function learnRunTalent(initial: ExpeditionState, map: MapDefinition, lookup: EncounterLookup, id: string, node: TalentNode): WorldResult {
  if (!canManage(initial) || !rosterIds(initial).includes(id) || memberTalentReason(map, id, initial.members[id], node, levelOf(map, initial), treeClears(initial))) return { state: initial, event: { type: 'blocked', reason: 'busy' } };
  const state = structuredClone(initial), m = state.members[id]!;
  m.talents = { ...m.talents, [node]: (m.talents?.[node] ?? 0) + 1 };
  // Learning a max-HP talent must not heal living or fallen heroes for free.
  capHp(state, map, lookup, id);
  return { state, event: { type: 'talent', heroId: id } };
}
// Skill loadout (A6): which unlocked active skills a big-tree member takes into battle. '' when allowed.
export function loadoutReason(lookup: EncounterLookup, map: MapDefinition, id: string, m: MemberProgress | undefined, loadout: readonly ActionId[]): string {
  const base = heroDef(lookup, map, id); if (!m || !base || !isBigTree(map.talents[id])) return 'unknown';
  if (!loadout.length || loadout.length > map.progression.loadoutSize || new Set(loadout).size !== loadout.length) return 'size';
  const choices = skillChoices(base, map, m.talents, m.grants);
  return loadout.every(a => choices.includes(a)) ? '' : 'locked';
}
export function chooseRunLoadout(initial: ExpeditionState, map: MapDefinition, lookup: EncounterLookup, id: string, loadout: readonly ActionId[]): WorldResult {
  if (!canManage(initial) || !rosterIds(initial).includes(id) || loadoutReason(lookup, map, id, initial.members[id], loadout)) return { state: initial, event: { type: 'blocked', reason: 'busy' } };
  const state = structuredClone(initial); state.members[id]!.loadout = [...loadout];
  return { state, event: { type: 'talent', heroId: id } };
}
export function swapMembers(initial: ExpeditionState, a: string, b: string): WorldResult {
  const { deployed, reserve } = initial.roster;
  const [d, r] = deployed.includes(a) ? [a, b] : [b, a];
  if (!canManage(initial) || !deployed.includes(d) || !reserve.includes(r)) return { state: initial, event: { type: 'blocked', reason: 'busy' } };
  const state = structuredClone(initial);
  state.roster.deployed[deployed.indexOf(d)] = r; state.roster.reserve[reserve.indexOf(r)] = d;
  return { state, event: { type: 'roster' } };
}
// Formation on the map (owner 2026-10-22): outside battle a deployed member moves to the other column, or trades
// columns with `other`. The next battle fights in the new formation.
export function setLane(initial: ExpeditionState, map: MapDefinition, lookup: EncounterLookup, id: string, lane: Lane, other?: string): WorldResult {
  if (!canManage(initial) || laneReason(initial.roster, recommendedLane(lookup, map), id, lane, other)) return { state: initial, event: { type: 'blocked', reason: 'busy' } };
  const state = structuredClone(initial); state.roster = withLane(state.roster, recommendedLane(lookup, map), id, lane, other);
  return { state, event: { type: 'roster', heroId: id, lane } };
}
export function moveMember(initial: ExpeditionState, id: string): WorldResult {
  const { deployed, reserve } = initial.roster;
  const toReserve = deployed.includes(id);
  const ok = canManage(initial) && (toReserve ? deployed.length > 1 && reserve.length < reserveCap(initial) : reserve.includes(id) && deployed.length < PARTY_SLOTS);
  if (!ok) return { state: initial, event: { type: 'blocked', reason: 'busy' } };
  const state = structuredClone(initial);
  const from = toReserve ? state.roster.deployed : state.roster.reserve; const to = toReserve ? state.roster.reserve : state.roster.deployed;
  from.splice(from.indexOf(id), 1); to.push(id);
  return { state, event: { type: 'roster' } };
}

// Map bag gear (owner 2026-10-17): outside battle a brought member wears an item found this run (`found`) or one
// of the company's own items taken off on the map (`spare`); the item it replaces goes back to the list it
// belongs to (uid 0 = found, else spare). HP never rises from gear and is capped at the new maximum.
export type BagList = 'found' | 'spare';
export function wearReason(state: ExpeditionState, heroId: string, from: BagList, index: number): string {
  const item = state[from][index];
  if (!canManage(state)) return 'busy';
  if (!item || !state.members[heroId]) return 'unknown';
  return item.slot === 'weapon' && item.hero !== heroId ? 'class' : '';
}
export function wear(initial: ExpeditionState, map: MapDefinition, lookup: EncounterLookup, heroId: string, from: BagList, index: number): WorldResult {
  const reason = wearReason(initial, heroId, from, index); if (reason) return { state: initial, event: { type: 'blocked', reason: 'busy' } };
  const state = structuredClone(initial); const m = state.members[heroId]!;
  const [item] = state[from].splice(index, 1); const old = m.gear?.[item!.slot];
  if (old) (old.uid ? state.spare : state.found).push(old);
  m.gear = { ...m.gear, [item!.slot]: item! };
  capHp(state, map, lookup, heroId);
  return { state, event: { type: 'equipped', heroId } };
}
export function takeOff(initial: ExpeditionState, map: MapDefinition, lookup: EncounterLookup, heroId: string, slot: GearSlot): WorldResult {
  const item = initial.members[heroId]?.gear?.[slot];
  if (!canManage(initial) || !item) return { state: initial, event: { type: 'blocked', reason: 'busy' } };
  const state = structuredClone(initial); const m = state.members[heroId]!;
  delete m.gear![slot]; if (!Object.keys(m.gear!).length) delete m.gear;
  (item.uid ? state.spare : state.found).push(item);
  capHp(state, map, lookup, heroId);
  return { state, event: { type: 'equipped', heroId } };
}
function capHp(state: ExpeditionState, map: MapDefinition, lookup: EncounterLookup, id: string): void {
  const max = memberDef(lookup, map, state, id)!.maxHp; state.hp[id] = Math.min(state.hp[id] ?? 0, max);
}

// Loot consumes rolls from the same (seed, rolls) stream, so it is fixed once saved.
function rollLoot(state: ExpeditionState, table: LootTable): Resources {
  const range = ([lo, hi]: readonly [number, number]) => lo + (hi > lo ? rollPercent(state.seed, state.rolls++) % (hi - lo + 1) : 0);
  const extra = ([base, chance]: readonly [number, number]) => base + (chance > 0 && rollPercent(state.seed, state.rolls++) < chance ? 1 : 0);
  // Gold rolls last so the ore, ember and shard (formerly seal) rolls of earlier saves keep their order.
  const ore = range(table.ore); const ember = extra(table.ember); const shard = extra(table.shard); const gold = range(table.gold);
  const loot = { ore, gold, ember, shard };
  state.resources = { ore: state.resources.ore + ore, gold: state.resources.gold + gold, ember: state.resources.ember + ember, shard: state.resources.shard + shard };
  clampRun(state);
  return loot;
}
export const chestAt = (map: MapDefinition, p: Point): ChestDefinition | undefined => map.chests.find(c => c.x === p.x && c.y === p.y);
export function canOpenChest(state: ExpeditionState, map: MapDefinition): boolean {
  const chest = chestAt(map, state.position);
  return !!chest && !state.battle && !state.completed && !state.openedChests.includes(chest.id);
}
export function openChest(initial: ExpeditionState, map: MapDefinition): WorldResult {
  if (!canOpenChest(initial, map)) return { state: initial, event: { type: 'blocked', reason: 'busy' } };
  const state = structuredClone(initial); const chest = chestAt(map, state.position)!;
  state.openedChests.push(chest.id);
  // PET-2 luck: a common chest may open as rare (its loot, potion and tome tables); forage adds ore.
  const tier = luckyTier(state, map, chest.tier, s => rollPercent(s.seed, s.rolls++));
  const loot = rollLoot(state, map.loot.chest[tier]);
  const forage = petBlessing(state, map, 'forage');
  if (forage) { loot.ore += forage; state.resources.ore += forage; clampRun(state); }
  // Chests may also hold one potion (2D-5) when the party can still carry it.
  const table = map.potions.chest[tier]; let potion: PotionId | undefined;
  if (rollPercent(state.seed, state.rolls++) < table.chance) {
    const total = POTION_IDS.reduce((sum, id) => sum + table.weights[id], 0); let pick = rollPercent(state.seed, state.rolls++) % total;
    const id = POTION_IDS.find(p => (pick -= table.weights[p]) < 0)!;
    if (state.potions[id] < map.potions.carry) { state.potions[id]++; potion = id; }
  }
  const tomes = chestTomes(state, map, tier);
  return { state, event: { type: 'chest', chestId: chest.id, loot, ...(potion ? { potion } : {}), ...(tomes ? { tomes } : {}), ...(tier !== chest.tier ? { lucky: true as const } : {}), ...(forage ? { forage } : {}) } };
}
// ---- Map potions (2D-5): used outside battle only ----
export function potionReason(state: ExpeditionState, map: MapDefinition, lookup: EncounterLookup, potion: PotionId, targetId?: string): string {
  if (state.battle || state.completed) return 'busy';
  if (state.potions[potion] <= 0) return 'none';
  const hurt = (id: string) => state.hp[id]! > 0 && state.hp[id]! < memberDef(lookup, map, state, id)!.maxHp;
  if (potion === 'salve') return !targetId || !rosterIds(state).includes(targetId) ? 'target' : state.hp[targetId] === 0 ? 'down' : hurt(targetId) ? '' : 'full';
  if (potion === 'tonic') return rosterIds(state).some(hurt) ? '' : 'full';
  if (potion === 'calm') return !targetId || !rosterIds(state).includes(targetId) ? 'target' : fatigueOf(state, targetId) > 0 ? '' : 'rested';
  return state.repel > 0 ? 'active' : '';
}
export function usePotion(initial: ExpeditionState, map: MapDefinition, lookup: EncounterLookup, potion: PotionId, targetId?: string): WorldResult {
  const reason = potionReason(initial, map, lookup, potion, targetId); if (reason) return { state: initial, event: { type: 'blocked', reason: 'busy' } };
  const state = structuredClone(initial); state.potions[potion]--;
  if (potion === 'repel') { state.repel = map.potions.repelSteps; return { state, event: { type: 'potion', potion } }; }
  if (potion === 'calm') { setFatigue(state, targetId!, fatigueOf(state, targetId!) - map.potions.calmRecover); return { state, event: { type: 'potion', potion } }; }
  const heal: Record<string, number> = {};
  for (const id of potion === 'salve' ? [targetId!] : rosterIds(state)) {
    const max = memberDef(lookup, map, state, id)!.maxHp; if (!state.hp[id]) continue;
    const amount = Math.min(max - state.hp[id]!, Math.ceil(max * (potion === 'salve' ? map.potions.salvePercent : map.potions.tonicPercent) / 100));
    if (amount > 0) { state.hp[id]! += amount; heal[id] = amount; }
  }
  return { state, event: { type: 'potion', potion, heal } };
}
const noLoot: LootTable = { ore: [0, 0], gold: [0, 0], ember: [0, 0], shard: [0, 0] };
function battleLoot(state: ExpeditionState, map: MapDefinition, kind: BattleKind): LootTable {
  if (kind === 'tutorial') return map.loot.tutorial;
  if (kind === 'boss') return map.loot.boss;
  return zoneOf(map, tileAt(map, state.position)?.zoneId ?? '')?.loot ?? noLoot;
}

// The choices each event kind offers (P05-02: the traveller can be pointed the way; the abandoned camp has three).
export const EVENT_CHOICES: Readonly<Record<MapEventKind, readonly EventChoice[]>> = {
  bandits: ['fight', 'sneak'], shrine: ['pray', 'offer'], merchant: ['buy-salve', 'buy-tonic', 'buy-repel'], traveller: ['help', 'guide'], rift: ['fight'],
  abandoned: ['shelter', 'search', 'pass'], reflection: ['gaze', 'away'],
  trapped: ['free', 'pass'], cart: ['rummage', 'pass'], vein: ['dig', 'pass'], 'ore-merchant': ['sell-ore', 'buy-salve', 'buy-tonic', 'buy-repel'],
};
// Merchants stay open for more trades; every other event finishes with its choice.
export const shopEvent = (kind: MapEventKind | undefined): boolean => kind === 'merchant' || kind === 'ore-merchant';
// Event choices (3A). Valid only while standing on the unfinished event and outside battle. Fights start a battle
// that finishes the event on victory; other choices finish it at once (the merchant stays open for more trades).
export function eventChoiceReason(state: ExpeditionState, map: MapDefinition, choice: EventChoice): string {
  const ev = pendingEvent(state, map); const r = map.eventRules;
  if (!ev || state.battle || state.completed) return 'busy';
  if (!EVENT_CHOICES[ev.kind].includes(choice)) return 'choice';
  if (choice === 'offer' && state.resources.ore < r.offerOre) return 'ore';
  if (choice === 'help' && state.potions.salve < 1) return 'salve';
  if (choice === 'sell-ore') { if ((state.sold ?? 0) >= r.oreTrade.limit) return 'sold'; if (state.resources.ore < r.oreTrade.ore) return 'ore'; }
  if (choice.startsWith('buy-')) {
    const potion = choice.slice(4) as PotionId;
    if (state.potions[potion] >= map.potions.carry) return 'carry';
    if (state.resources.ore < r.merchant[potion]) return 'ore';
  }
  return '';
}
export function chooseEvent(initial: ExpeditionState, map: MapDefinition, lookup: EncounterLookup, choice: EventChoice): WorldResult {
  if (eventChoiceReason(initial, map, choice)) return { state: initial, event: { type: 'blocked', reason: 'busy' } };
  const state = structuredClone(initial); const ev = pendingEvent(state, map)!; const r = map.eventRules;
  const zone = zoneOf(map, tileAt(map, state.position)!.zoneId); const level = monsterLevelAt(map, state.position) ?? 1;
  // P05-02: the contract log keeps the latest choice made at each event this run (the merchant's last trade).
  (state.choices ??= {})[ev.id] = choice;
  // Searching an abandoned camp may wake what sleeps there first (the dust comes after the win).
  const ambush = choice === 'search' && rollPercent(state.seed, state.rolls++) < r.abandoned.searchFightPercent;
  if (choice === 'fight' || ambush) {
    let encounterId = r.riftEncounterId; let lv = level;
    if (ev.kind === 'bandits' || ambush) {
      const pool = zone?.pool ?? []; const total = pool.reduce((sum, e) => sum + e.weight, 0);
      let pick = rollPercent(state.seed, state.rolls++) % Math.max(1, total);
      encounterId = pool.find(e => (pick -= e.weight) < 0)?.encounterId ?? r.riftEncounterId; lv = ambush ? level : level + r.banditLevelBonus;
    }
    state.battle = startBattle(state, 'event', encounterId, lv, ev.id);
    return { state, event: { type: 'encounter', kind: 'event', encounterId, chance: 100 } };
  }
  const heal: Record<string, number> = {};
  if (choice === 'sneak') state.pressure = zone?.cap ?? state.pressure;
  if (choice === 'pray') {
    // Healing first at the old maximum, then the wound lowers every brought member's maximum for the run.
    for (const id of rosterIds(state)) {
      const max = memberDef(lookup, map, state, id)!.maxHp; if (!state.hp[id]) continue;
      const amount = Math.min(max - state.hp[id]!, Math.ceil(max * r.prayHeal / 100)); if (amount > 0) { state.hp[id]! += amount; heal[id] = amount; }
    }
    for (const id of rosterIds(state)) {
      const m = state.members[id]!; state.members[id] = { ...m, wound: Math.min(r.maxWound, (m.wound ?? 0) + r.prayWound) };
      state.hp[id] = Math.min(state.hp[id]!, memberDef(lookup, map, state, id)!.maxHp);
    }
  }
  if (choice === 'offer') { state.resources.ore -= r.offerOre; state.resources.shard += r.offerShard; }
  if (choice === 'help') { state.potions.salve--; state.resources.ore += r.traveller.ore; state.resources.shard += r.traveller.shard; }
  if (choice === 'guide') state.resources.ore += r.travellerGuide.ore;
  // PET-2 forage: searching also finds the blessing's ore.
  if (choice === 'search') { state.dust += r.abandoned.searchDust; state.resources.ore += petBlessing(state, map, 'forage'); }
  // Map 4: a gazed memory joins the camp journal; remembering tires everyone brought.
  if (choice === 'gaze') {
    const page = memoryNote(ev.id); if (!state.notes?.includes(page)) (state.notes ??= []).push(page);
    for (const id of rosterIds(state)) setFatigue(state, id, fatigueOf(state, id) + r.reflection.fatigue);
  }
  if (choice === 'shelter') {
    for (const id of rosterIds(state)) {
      const max = memberDef(lookup, map, state, id)!.maxHp; if (!state.hp[id]) continue;
      const amount = Math.min(max - state.hp[id]!, Math.ceil(max * r.abandoned.healPercent / 100)); if (amount > 0) { state.hp[id]! += amount; heal[id] = amount; }
    }
    state.pressure = zone?.cap ?? state.pressure;
  }
  if (choice.startsWith('buy-')) { const potion = choice.slice(4) as PotionId; state.resources.ore -= r.merchant[potion]; state.potions[potion]++; }
  // Map 5: dig the worker out (everyone tires), rummage the cart (one random potion that still fits, else ore), mine the
  // vein (the zone's threat rises up to its cap) or sell ore to the ore merchant.
  let found: PotionId | undefined;
  if (choice === 'free') {
    state.resources.ore += r.trapped.ore; state.resources.shard += r.trapped.shard;
    for (const id of rosterIds(state)) setFatigue(state, id, fatigueOf(state, id) + r.trapped.fatigue);
  }
  if (choice === 'rummage') {
    const fits = (['salve', 'tonic', 'repel'] as const).filter(p => state.potions[p] < map.potions.carry);
    if (fits.length) { found = fits[rollPercent(state.seed, state.rolls++) % fits.length]!; state.potions[found]++; } else state.resources.ore += r.cart.ore;
  }
  if (choice === 'dig') { state.resources.ore += r.vein.ore; state.pressure = Math.min(zone?.cap ?? state.pressure, state.pressure + r.vein.pressure); }
  if (choice === 'sell-ore') { state.resources.ore -= r.oreTrade.ore; state.resources.gold += r.oreTrade.gold; state.sold = (state.sold ?? 0) + 1; }
  if (!shopEvent(ev.kind)) state.eventsDone.push(ev.id);
  clampRun(state);
  return { state, event: { type: 'eventDone', eventId: ev.id, choice, ...(Object.keys(heal).length ? { heal } : {}), ...(found ? { potion: found } : {}) } };
}
// Map stats from gear (stats design 2026-10-17): every `regenSteps` steps each standing brought member heals its
// Trail regen; the deployed members' Luck adds to the battle drop chance, capped.
function trailRegen(state: ExpeditionState, map: MapDefinition, lookup: EncounterLookup): void {
  if (state.steps % map.equipment.regenSteps) return;
  for (const id of rosterIds(state)) {
    const regen = gearTotals(map, state.members[id]?.gear).regen; const hp = state.hp[id] ?? 0;
    if (regen && hp > 0) state.hp[id] = Math.min(memberDef(lookup, map, state, id)!.maxHp, hp + regen);
  }
}
// PET-2 renewal: every `renewalSteps` steps each standing brought member heals the blessing's percent of max HP.
function petRenewal(state: ExpeditionState, map: MapDefinition, lookup: EncounterLookup): void {
  const percent = petBlessing(state, map, 'renewal'); if (!percent || state.steps % map.pets.renewalSteps) return;
  for (const id of rosterIds(state)) {
    const hp = state.hp[id] ?? 0; if (hp <= 0) continue;
    const max = memberDef(lookup, map, state, id)!.maxHp; state.hp[id] = Math.min(max, hp + percentOf(max, percent));
  }
}
export const partyLuck = (state: Pick<ExpeditionState,'members'|'roster'>, map: MapDefinition): number =>
  Math.min(map.equipment.luckCap, state.roster.deployed.reduce((n, id) => n + gearTotals(map, state.members[id]?.gear).luck, 0));
// Equipment drop (2D-2): random victories drop at `dropPercent`, guaranteed after `pity` dry wins; the boss
// always drops `bossDrops` items with better rarity weights; the tutorial never drops. The item's level is the monster level,
// and a weapon is made for one of the brought members. Found items ride with the run until it is settled.
function dropItems(state: ExpeditionState, map: MapDefinition, kind: BattleKind, level: number, source?: string): Item[] {
  const rules = map.equipment;
  if (kind === 'tutorial') {
    const f = map.firstFind; if (!f) return [];
    const affixes = affixPool(rules, f.slot).slice(0, rules.affixCount[f.rarity]);
    const item: Item = { uid: 0, slot: f.slot, rarity: f.rarity, level: 1, affixes, q: { main: 100, affixes: affixes.map(() => 100) } };
    state.found.push(item); return [item];
  }
  // Event fights: bandits always drop an item; a rift and an abandoned camp pay in veil dust instead.
  if (kind === 'event' && !state.eventsDone.includes(source ?? '')) return [];
  if (kind === 'event' && ['rift', 'abandoned'].includes(map.events.find(e => e.id === source)?.kind ?? '')) return [];
  if (kind === 'random') {
    const lucky = rollPercent(state.seed, state.rolls++) < rules.dropPercent + partyLuck(state, map) || state.dry + 1 >= rules.pity;
    if (!lucky) { state.dry++; return []; }
    state.dry = 0;
  }
  // Sets come from the zone the battle was fought in; the boss can drop any set.
  const zoneSets = [...new Set(map.zones.flatMap(z => z.sets ?? []))];
  const sets = kind === 'boss' ? (map.bossDrop?.zoneSets && !state.hard ? zoneSets : SET_IDS) : zoneOf(map, tileAt(map, state.position)?.zoneId ?? '')?.sets ?? [];
  const weights = kind === 'boss' ? (state.hard ? rules.bossRarityWeights : map.bossDrop?.weights ?? rules.bossRarityWeights) : kind === 'random' && state.hard ? rules.hardRarityWeights : kind === 'elite' ? (miniBoss(map, source) ? map.eventRules.miniBoss.rarityWeights : optionalElite(map, source) ? map.eventRules.optionalElite.rarityWeights : map.eventRules.eliteRarityWeights) : rules.rarityWeights;
  const items = Array.from({ length: kind === 'boss' ? rules.bossDrops : 1 }, () => huntedReward(rules, () => rollPercent(state.seed, state.rolls++), level, weights, rosterIds(state), sets,state.hunt));
  if(kind==='boss'&&state.bossLoot){let bonusRoll=0;const bonus=bossReward(map,state.bossLoot,()=>rollPercent((state.seed^0x6b05d017)>>>0,bonusRoll++),level);if(bonus)items.push(bonus);}
  state.found.push(...items);
  return items;
}
// The encounter as fought by the deployed party, in slot order.
// Hard mode (A9 part 2): foes get one trait each, fixed by the encounter and its position; a boss gets enrage and
// veilguard plus one extra move, a heavier copy of its heaviest move in the other damage kind.
const TRAITS: readonly EnemyTrait[] = ['thorns', 'veilguard', 'enrage'];
const toughest = (data: EncounterDefinition) => data.enemies.filter(e => !e.reserve).sort((a, b) => b.maxHp - a.maxHp);
export function hardEncounter(data: EncounterDefinition, kind: BattleKind, map: MapDefinition): EncounterDefinition {
  const t = map.progression.hardTraits; const salt = [...data.id].reduce((n, c) => n + c.charCodeAt(0), 0);
  // Four-slot battles (A7 step 2): only the two toughest foes take a trait, so a swarm is not buried in them.
  // The boss (`boss`, else the toughest foe) takes enrage + veilguard.
  const boss = kind === 'boss' ? (data.enemies.find(e => e.boss) ?? toughest(data)[0]!).id : undefined;
  const marked = toughest(data).filter(e => e.id !== boss).slice(0, boss ? 1 : 2).map(e => e.id);
  // P05-04: a foe's own traits (a normal-mode bark) stay; hard mode adds its trait to them instead of replacing them.
  const add = (e: EnemyDefinition, hard: readonly EnemyTrait[]) => ({ traits: [...hard, ...(e.traits ?? []).filter(t => !hard.includes(t))] });
  const enemies = data.enemies.map((e, i) => ({ ...e, ...(e.id === boss ? add(e, ['enrage', 'veilguard']) : marked.includes(e.id) ? add(e, [TRAITS[(salt + i) % TRAITS.length]!]) : {}) }));
  let intents = data.intents;
  if (boss) {
    const source = boss;
    const heaviest = [...data.intents].filter(i => i.sourceId === source).sort((a, b) => b.damage - a.damage)[0]!;
    intents = [...data.intents, { sourceId: source, targetSlot: 0, name: 'Rift Fury', damage: Math.ceil(heaviest.damage * t.bossMovePercent / 100), kind: heaviest.kind === 'physical' ? 'energy' : 'physical', unstoppable: true }];
  }
  // Boss phases begin 10% earlier and call their hard-mode reserves too (owner 2026-10-22).
  const phases = data.phases?.map(p => ({ ...p, below: Math.min(100, p.below + 10), summon: [...p.summon ?? [], ...p.hardSummon ?? []] }));
  return { ...data, enemies, intents, ...(phases ? { phases } : {}), rules: { ...data.rules, traits: { thornsPercent: t.thornsPercent, veilguardPercent: t.veilguardPercent, enrageBelow: t.enrageBelow, enragePercent: t.enragePercent } } };
}
// Boss mechanics follow the fight's role (owner 2026-10-22): a boss fight keeps them all (steadfast, unstoppable
// signature moves, summons and phases); a mini-boss is steadfast only; any other fight that reuses a boss encounter
// (an elite gate) fights without them, and its reserves never arrive.
export function bossRole(data: EncounterDefinition, kind: BattleKind, map: MapDefinition, source?: string): EncounterDefinition {
  if (kind === 'boss' || !data.enemies.some(e => e.boss)) return data;
  const mini = kind === 'elite' && miniBoss(map, source);
  return { ...data, phases: undefined, intents: data.intents.map(i => i.unstoppable ? { ...i, unstoppable: false } : i),
    enemies: mini ? data.enemies : data.enemies.map(e => e.boss ? { ...e, boss: false, leader: true } : e) };
}
export function battleData(state: ExpeditionState, map: MapDefinition, lookup: EncounterLookup): EncounterDefinition | undefined {
  const base = state.battle && lookup(state.battle.encounterId);
  // Hard mode (A9): every battle but the prologue fights `hardLevels` higher, a boss `hardTraits.bossLevels` more (A10).
  const hard = state.hard && state.battle!.kind !== 'tutorial' ? map.progression.hardLevels + (state.battle!.kind === 'boss' ? map.progression.hardTraits.bossLevels : 0) : 0;
  const leveled = base && withLevel(base, (state.battle!.level ?? base.level ?? 1) + hard, map.progression.monsterLevelPercent);
  // A10: the map strength the battle started with (`map.bossPercent`, `EliteDefinition.percent`).
  const strong = leveled && state.battle!.percent ? withStrength(leveled, state.battle!.percent) : leveled;
  const staged = strong && bossRole(strong, state.battle!.kind, map, state.battle!.source);
  const data = staged && hard ? hardEncounter(staged, state.battle!.kind, map) : staged;
  // Fatigue (P02) only changes between battles, so the battle replays with the cut it started with.
  const party = state.roster.deployed.map(id => { const def = memberDef(lookup, map, state, id); const cut = fatigueCut(map, fatigueOf(state, id));
    return def && cut ? { ...def, fatigue: cut } : def; });
  // PET-4: the run's pet assists in every battle but the prologue (save v72; an older save's battle restarts from its entry).
  const pet = state.battle!.kind === 'tutorial' ? undefined : battlePet(state, map);
  return data && party.every(Boolean) ? withPet(withParty(data, placed(party as HeroDefinition[], battleLanes(state, map, lookup))), pet) : undefined;
}
// The battle's committed commands are replayed from the recorded entry; the world
// never trusts a supplied HP snapshot.
// How a battle's committed commands become its state. `replay` (the default) resolves every turn from the start; a
// caller may pass an equivalent that reuses turns it already resolved (P09-02f `battleMemo`), never different rules.
export type BattleReplay = (data: EncounterDefinition, commands: readonly Command[], entry: BattleEntry) => BattleState;
export function battleState(state: ExpeditionState, map: MapDefinition, lookup: EncounterLookup, play: BattleReplay = replay): BattleState | undefined {
  const data = battleData(state, map, lookup);
  return state.battle && data ? play(data, state.battle.commands, { hp: state.battle.entry }) : undefined;
}
export function recordBattle(initial: ExpeditionState, map: MapDefinition, lookup: EncounterLookup, commands: readonly Command[], play: BattleReplay = replay): ExpeditionState {
  if (!initial.battle) throw new Error('No active battle.');
  const state = structuredClone(initial); state.battle!.commands = commands.map(c => ({ ...c }));
  battleState(state, map, lookup, play);
  return state;
}
// P01: a victory pays the camp once, whoever was brought (no share per member), tapered by the camp level against the
// monster level and rounded once. Victories add nothing at the cap. Level-ups raise every roster member's max HP; the
// standing ones gain the difference, the fallen stay down.
function gainExp(state: ExpeditionState, map: MapDefinition, lookup: EncounterLookup, data: EncounterDefinition, kind: BattleKind, source?: string, summoned: readonly string[] = []): ExpGain {
  const rules = map.progression; const level = data.level ?? 1;
  // A7 step 2: EXP follows the foes' total HP (one foe's worth per `expFoeHp` at Lv1, grown by the monster-level rule),
  // so a swarm of small foes pays like one sturdy foe.
  // Summoned minions pay a small share (`summonExpPercent`); reserves never summoned pay nothing.
  const hpWorth = data.enemies.reduce((n, e) => n + (!e.reserve ? e.maxHp : summoned.includes(e.id) ? e.maxHp * rules.summonExpPercent / 100 : 0), 0);
  const worth = hpWorth / (rules.expFoeHp * (1 + (level - 1) * rules.monsterLevelPercent / 100));
  const base = worth * (rules.expBase + rules.expPerLevel * level) * (kind === 'boss' ? rules.bossExpMultiplier : kind === 'elite' ? (miniBoss(map, source) ? map.eventRules.miniBoss.exp : optionalElite(map, source) ? map.eventRules.optionalElite.exp : map.eventRules.eliteExp) : 1);
  const start = levelOf(map, state); const percent = expPercent(start, level);
  // OD-54 (owner 2026-11-19, R1): the prologue win always reaches camp Lv2, so a new company has its first tree point to
  // learn right after the prologue (docs/design/TUTORIAL_FLOW_TH.md).
  const cap = capXp(map, state.clears);
  const earned = state.campXp >= cap ? 0 : Math.min(Math.round(base * percent / 100), cap - state.campXp);
  const gained = kind === 'tutorial' ? Math.max(earned, Math.min(cap, levelXp(map, 2)) - state.campXp) : earned;
  const before = Object.fromEntries(rosterIds(state).map(id => [id, memberDef(lookup, map, state, id)!.maxHp]));
  state.campXp += gained;
  const lv = levelOf(map, state);
  if (lv > start) for (const id of rosterIds(state)) {
    const after = memberDef(lookup, map, state, id)!.maxHp;
    if (state.hp[id]! > 0) state.hp[id] = Math.min(after, state.hp[id]! + after - before[id]!);
  }
  return { gained, percent, level: lv, levelsUp: lv - start };
}
// Applies a finished battle. Victory keeps the surviving HP, rolls loot and relights
// the campfire; defeat leaves the deployed members down at the last camp (or entrance).
// A lost tutorial simply restarts at full HP.
export function finishBattle(initial: ExpeditionState, map: MapDefinition, lookup: EncounterLookup, play: BattleReplay = replay): WorldResult {
  const result = battleState(initial, map, lookup, play);
  if (!initial.battle || !result || result.outcome === 'active') throw new Error('The battle has not finished.');
  const state = structuredClone(initial); const { kind, encounterId } = initial.battle;
  // P05-02: every brought member who stood at the start and fell in this battle counts once (not the prologue).
  const fell = kind === 'tutorial' ? 0 : result.heroes.filter(h => h.hp <= 0 && (initial.battle!.entry[h.id] ?? 0) > 0).length;
  if (fell) state.downed = (state.downed ?? 0) + fell;
  if (result.outcome === 'victory') {
    for (const h of result.heroes) state.hp[h.id] = h.hp;
    state.battle = null; state.wins++;
    // The campfire relights after `relightWins` won battles since the last rest (P02, owner 2026-10-31).
    if (!state.restReady) { const wins = (state.restWins ?? 0) + 1; if (wins >= map.camp.relightWins) { state.restReady = true; delete state.restWins; } else state.restWins = wins; }
    // The guests part ways after the prologue win; the pair left behind patches up first (owner 2026-10-23: two
    // hurt heroes before the first camp wiped too often, docs/validation/balance-sim/CAMPAIGN.md).
    if (kind === 'tutorial') {
      state.tutorialDone = true;
      if (recruit(state, map, 'prologue').length) {
        for (const id of rosterIds(state)) state.hp[id] = memberDef(lookup, map, state, id)!.maxHp;
        // A new company then recruits its first mercenaries (map.draft) before setting out.
        if (map.draft) { state.draft = { left: map.draft.picks, offers: [] }; state.draft.offers = draftOffers(state, map); }
      }
    }
    // A save before v38 may still carry the boss's recruit as a guest until the win.
    if (kind === 'boss') { state.bossDefeated = true; recruit(state, map, 'boss'); }
    // Elites stay beaten and events finished for the rest of the run; a rift pays veil dust.
    const source = initial.battle.source; let dust = 0;
    if (kind === 'elite' && source) state.elitesDefeated.push(source);
    if (kind === 'event' && source) {
      state.eventsDone.push(source);
      const evKind = map.events.find(e => e.id === source)?.kind;
      if (evKind === 'rift') { dust = map.eventRules.riftDust; state.dust += dust; }
      if (evKind === 'abandoned') { dust = map.eventRules.abandoned.searchDust; state.dust += dust; }
    }
    const data = battleData(initial, map, lookup)!;
    const summoned = data.enemies.filter(e => e.reserve && !result.enemies.find(x => x.id === e.id)?.absent).map(e => e.id);
    const exp = gainExp(state, map, lookup, data, kind, source, summoned);
    // A mini-boss pays its own loot table instead of the zone's.
    const loot = rollLoot(state, miniBoss(map, source) ? map.eventRules.miniBoss.loot : battleLoot(state, map, kind));
    if (kind === 'elite' && optionalElite(map, source) && !state.respawns[source ?? '']) {
      const { gold, shard } = map.eventRules.optionalElite;
      loot.gold += gold; loot.shard += shard; state.resources.gold += gold; state.resources.shard += shard;
    }
    const items = dropItems(state, map, kind, data.level ?? 1, source);
    const surrenderedOre = data.enemies.reduce((total, foe) => total + (result.enemies.some(enemy => enemy.id === foe.id && enemy.surrendered) ? foe.surrenderOre ?? 0 : 0), 0);
    loot.ore += surrenderedOre;
    state.resources.ore += surrenderedOre;
    // Skill tomes on maps that drop them (no rolls, so loot and items are unchanged).
    const tomes = battleTomes(state, map, kind, state.roster.deployed);
    // P02 (OD-11, A6c): standing reserve members patch themselves up after a win; then fatigue moves on.
    if (kind !== 'tutorial') {
      for (const id of state.roster.reserve) { const max = memberDef(lookup, map, state, id)!.maxHp; if (state.hp[id]! > 0) state.hp[id] = Math.min(max, state.hp[id]! + percentOf(max, map.camp.reserveHealPercent)); }
      tire(state, map);
    }
    clampRun(state);
    checkMineObjective(state, map, lookup);
    return { state, event: { type: 'victory', kind, encounterId, loot, exp, ...(items[0] ? { item: items[0] } : {}), ...(items.length > 1 ? { items } : {}), ...(dust ? { dust } : {}), ...tomes } };
  }
  state.defeats++;
  if (kind === 'tutorial') {
    state.battle = { kind: 'tutorial', encounterId, entry: fullParty(lookup, map, state.roster.deployed, state), commands: [], ...(state.battle!.lanes ? { lanes: state.battle!.lanes } : {}) };
    return { state, event: { type: 'defeat', kind, encounterId } };
  }
  // The fallen stay fallen; the party retreats to the last camp reached (or the entrance).
  // When every brought member is down the expedition has failed (`wiped`) and the shell
  // settles it back to the lobby in the same write.
  for (const h of result.heroes) state.hp[h.id] = 0;
  state.battle = null; state.pressure = 0; tire(state, map);
  state.position = state.camp ? { ...state.camp } : startOf(map); reveal(state, map);
  const wiped = rosterIds(state).every(id => state.hp[id] === 0);
  return { state, event: { type: 'defeat', kind, encounterId, ...(wiped ? { wiped } : {}) } };
}

// ---- 4B: free camp travel. From a camp or the entrance, the party travels to any camp reached this run (or the
// entrance) with no encounter roll; it becomes the return point like walking there would.
const key = (p: Point): string => `${p.x},${p.y}`;
export function travelTargets(state: ExpeditionState, map: MapDefinition): Point[] {
  if (!atMuster(state, map)) return [];
  return [startOf(map), ...findTiles(map, 'camp').filter(c => state.visited.includes(key(c)))].filter(p => p.x !== state.position.x || p.y !== state.position.y);
}
export function travel(initial: ExpeditionState, map: MapDefinition, to: Point, lookup?: EncounterLookup): WorldResult {
  if (!travelTargets(initial, map).some(p => p.x === to.x && p.y === to.y)) return { state: initial, event: { type: 'blocked', reason: 'busy' } };
  const state = structuredClone(initial);
  state.position = { ...to }; state.pressure = 0;
  if (tileAt(map, to)?.kind === 'camp') {
    state.camp = { ...to };
    reachMineCamp(state, map, lookup);
  }
  reveal(state, map);
  return { state, event: { type: 'travelled', to: { ...to } } };
}
