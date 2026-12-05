import { SAINT_TREES } from '../../content/heroes/roster-batch1';
import { traceMineBeam, traceMinecart } from '../world/mine-puzzles';
import { mineCrystalDuration } from '../world/mine-light';
import {bossPlanValid,startBossPlan} from '../world/boss-equipment';
import {storageCap} from '../world/storage';
import { entryReason, MAGIC_DAMAGE_SKILLS, withParty } from '../battle/engine';
import type { ActionId, Command } from '../battle/types';
import { presetNameReason } from '../world/presets';
import { LEGACY_RESERVE, PARTY_SLOTS, PRESET_SLOTS, RESERVE_SLOTS, type TeamPreset, type GachaBook, type PetBook, type PetKind, type PetProgress, type RunPet, type GachaEntry, type GachaGrant, type GachaResult, type ActiveBattle, type CampMigration, type ExpeditionState, type MapDefinition, type Point, type Profile, type Lane, type Roster, type RunOutcome } from '../world/types';
import { waterAt } from '../world/tide';
import { EVENT_CHOICES, memoryNote, campLevel, draftOffers, skillChoices, battleState, expToNext, findTiles, levelXp, maxCampXp, type Party, newExpedition, finishBattle, fullParty, heroCatalog, heroDef, memberDef, rosterIds, tileAt, type EncounterLookup } from '../world/world';
import { affixPool, itemValid } from '../world/equipment';
import { boulderAt, openPit, passableWall } from '../world/puzzles';
import { boardOfferCount, commanderReason, defaultCamp, newProfile, reserveSlots, settle, talentsValid } from '../world/profile';
import { grantsValid, isBigTree, talentPoints } from '../world/talents';
import { classSkills } from '../world/tomes';
import { BANK_CAP, POTION_CAP, RIFT_CORE_CAP, RUN_CAP, TOME_CAP } from '../world/caps';
import { MAX_SWEEP_COUNT, MAX_SWEEP_DAY } from '../world/sweep';
import { BOARD_KINDS, MAX_BOARD_COUNT, MAX_BOARD_DAY, objectiveDone, weekOf } from '../world/board';
import { isWbBoss, MAX_WB_DAMAGE, MAX_WB_WEEK, trioLive } from '../world/world-boss';
import { TOME_LINES, TOME_SIZES, type BoardBook, type BoardSet, type SweepBook, type TomeBag, type WorldBossBook, type WorldBossTally, type WorldBossWeek, type WbBossId, WB_BOSSES } from '../world/types';
import type { EventChoice, GearSlot, GearStat, Item, MapEventDefinition, MemberProgress, Potions, Talents } from '../world/types';
import { GEAR_SLOTS, POTION_IDS, SHOP_ITEMS, type ShopItemId, type FurnitureId, type HomePiece, type HomeState } from '../world/types';
import { placeReason } from '../world/home';
import { MAX_TOWER_COMMANDS, segmentStart, towerEncounter, towerEntry, towerState } from '../world/tower';
import type { TowerBook } from '../world/types';

export interface StoragePort { getItem(key: string): string | null; setItem(key: string, value: string): void; removeItem?(key: string): void }
export const expeditionKey = 'asterveil.fateweave.expedition.v1';
// The raw save as it was before the v44 boundary, written once and never read by the game (recovery/export only).
export const legacyBackupKey = (version: number): string => `${expeditionKey}.backup.v${version}`;
// Practice-mode slots from the combat prototype. They are never read again.
export const legacyKeys = ['asterveil.fateweave.battle.v1', 'asterveil.fateweave.battle.v1.rear-ambush', 'asterveil.fateweave.battle.v1.rift-warden', 'asterveil.fateweave.encounter.v1'];
// v1 (phase 1) → v2 (phase 2A): adds resources, opened chests and the campfire flag.
// v2 → v3 (phase 2B): adds the roster. v3 → v4 (phase 2C): adds member stars/duplicates and
// the hiring board. Older saves migrate with empty resources, a lit campfire (v1), the
// starting four deployed (v1–v2), every member at ★1 and no board; the map layout is unchanged.
// v4 → v5 (lobby L1): the envelope becomes { version, profile, run }. A v1–v4 `state` becomes the
// run (its camp board is dropped) and a profile is built from its roster with an empty bank;
// a run that had already reached the goal is settled into the profile at once.
// v5 → v6 (L2): the profile gains `commander` (null until created; v5 migrates as null).
// v6 → v7 (2D-1): members may carry `level`/`exp` (missing = level 1, no EXP) and an active battle
// its monster `level` (missing = the encounter's own level). v6 data loads unchanged.
// v7 → v8 (2D-1b): members may carry `talents` (ranks per tree node; missing = none). v7 data loads unchanged.
// v8 → v9 (2D-2): members may carry `gear`; the profile gains `items`, `nextItem`, `bank.dust` and the
// last result `items`/`salvaged`; the run gains `found` and `dry`. Older data migrates empty.
// v9 → v10 (2D-3): items may carry `set`. v9 data loads unchanged.
// v10 → v11 (2D-4): items may carry `plus`; the profile gains the `forge` roll counter (older data: 0).
// v11 → v12 (2D-5): the profile gains brewed `potions`; the run gains carried `potions` and `repel` (older data: none).
// v12 → v13 (3A): the run gains `elitesDefeated`, `eventsDone` and `dust`, members a shrine `wound`, battles the
// kinds 'elite'/'event' with a `source`. A run saved on an older map version is settled home as withdrawn.
// v13 → v14: gold coins pay for hiring. Run resources, the bank and the last result gain `gold`; older data
// starts with 0 in the run and one hire's worth in the bank, so a company saved for hiring can still hire.
// v14 → v15 (3C): the run gains puzzle state: `runes`, `solved`, `levers`, `boulders` and `secrets` (older data: none).
// v15 → v16 (3D): the profile gains side-quest `quests`; the run gains picked `herbs` (older data: none).
// v16 → v17 (4A): the profile gains `shop` (market items bought this return) and `refreshes` (older data: none).
// v17 → v18: the profile gains `smelted` (veil dust smelted from ore this return; older data: 0).
// v18 → v19 (4B/4C): the run gains `visited` (camps reached) and `respawns` (optional elite returns); older
// runs start with the camp they last reached and no returns.
// v19 → v20 (map bag): run members may wear items found this run (uid 0) and the run gains `spare`, the
// company's own items taken off on the map (older runs: none). The run's own items must match the profile's.
// v20 → v21 (stats design): items may carry roll qualities `q` (older items: 100%). The `skill` and `heal` affixes
// become `support`; an affix the slot can no longer roll (or a duplicate) becomes the first stat of the slot's pool
// the item does not have yet.
// v21 → v22: optional lock and paid-enhancement ledger. Legacy items retain their shape;
// missing ledger grants credit for the remaining + through enhancementInvestment.
// v22 → v23: permanent area-earned item-Lv cap and optional exact item-level investment.
// Earlier completed expeditions unlock the chapter cap; absent item ledgers never invent level spending.
// v23 → v24: persistent overflow tray and paid permanent camp storage tiers.
// v24 → v25: per-class farming counters; absent run plan preserves legacy loot/RNG until return.
// v25 → v26: optional single-slot affix-transfer binding; missing binding stays unrestricted.
// v26 → v27: optional boss item identity and independent per-boss snapshot/progress.
// v27 → v28 (chapters): the profile gains `cleared`, the maps completed at least once. An existing company counts the
// teaching maps before the frontier as cleared (its owner never has to replay the tutorial maps) and the frontier
// too once it has a completed expedition. Runs load with the map they were started on (`maps`).
// v28 → v29: the commander gains `camp`, the ค่ายทหารรับจ้าง's name (defaults to "ค่าย" + the commander's name).
// v29 → v30: runs may carry story-recruit `guests` and `recruited` (missing = none).
// v30 → v31: lobby systems open by chapter; a company from an older save that finished the prologue is `veteran`.
// v31 → v32: the profile may record guided tasks claimed or skipped (`guides`; missing = none).
// v32 → v33: hard mode: runs may be `hard`; the profile lists `clearedHard` maps (missing = none).
// v33 → v34: big skill trees (A6). A big-tree class's old small-tree ranks are refunded, members get the tree nodes their
// stars used to unlock as `grants`, and members may carry a skill `loadout`. A run whose member lost ranks settles home.
// v34 → v35 (A7 step 2): foes stand in four slots (`f1`/`f2`/`b1`/`b2`) instead of `raider`/`brute`, and encounters
// changed. A battle in progress whose commands aim at `raider`/`brute` or no longer replay restarts from its recorded
// entry HP (its commands are dropped); nothing else changes.
// v35 → v36 (formation): a roster may carry `lanes` (the column each member was set to; missing = class lanes) and a
// battle the set lanes it started with (`lanes`). A battle saved without them keeps every hero in its class lane.
// v36 → v37 (release A trees + skill tomes): the duelist, mage, priest, spear and archer get big trees, so their old
// small-tree ranks are refunded and star skills granted (as v34 did for the Knight; a run whose member lost ranks
// settles home). Members may carry `skillLevels`; the profile `tomes`/`riftCore`; a run `tomes`/`riftCore`/`tomeWins`;
// the last result `tomes`. Missing = none.
// v37 → v38 (story recruits one at a time, owner 2026-10-23): after the prologue the guests who did not join part ways;
// a run may carry `arrivals` (hero → join level) for recruits still on their way. Missing = none, so a v37 run whose
// guests already travel keeps them until their point.
// v38 → v39 (recruit big trees, owner 2026-10-23): the alchemist, scout, warden and bard get big trees; their small-tree
// ranks are refunded and star skills granted as in v37 (a run whose member lost ranks settles home).
// v39 → v40 (owner 2026-10-23): haste moves an ally still to act this round right after the alchemist. A battle in
// progress that used haste restarts from its recorded entry HP (its commands are dropped), as in v35.
// v41: Magic Power scaling; retain owned items and restart an in-progress battle from entry.
// v43 (C12 batch 1): four optional roster members and personal talent branches. The original ten
// retain their rules, talents and replays. Preserve the already-open hiring board until its next refresh.
// v44 (P01 camp level): one level for the whole camp. The profile and a run gain `campXp`; members lose `level`/`exp`;
// `arrivals` becomes a list and a starter pick no longer carries a level. The camp's EXP is that of the most advanced
// owned member (never the sum); an expedition in progress carries on and a battle in progress restarts from its entry HP;
// the original save is kept under `legacyBackupKey` and `Game.migrated` says what happened.
// The profile may carry `archived` bench members.
// v45 (P02 team of five, OD-05/OD-11): five may be deployed and the reserve opens by chapter (3 → 4 → 5). A profile
// from v44 moves its reserve into the free fifth field slot (and any reserve above its chapter's slots), never dropping a
// member; a run in progress keeps the legacy four reserve slots. Runs gain `reserveSlots` and `fatigue`; potions gain
// the calming draught (`calm`, none carried). The campfire relights after `camp.relightWins` wins (`restWins` counts them;
// a v44 run's unlit fire starts counting from 0).
// v46 (owner 2026-11-04, logic audit 4–5): Revive levels raise its HP instead of shielding the priest, and Heal may aim at a
// full-HP ally when Afterglow/the mender set would add a barrier. The profile is unchanged; a battle in progress that used
// Revive restarts from its entry HP (old Heal commands replay the same: a full-HP target was illegal before).
// v47 (P03 Kael, OD-14): Kael joins the catalog and the hiring board's featured slot. Each profile now stores its open
// board's featured lineup (`boardFeatured`); a v46 profile keeps the v46 lineup until its next return/refresh, so loading
// never changes an open board or its paid indexes. No member, item or battle changes (old commands replay the same).
// v48 (owner 2026-11-05, skill rework): the dancer kit is reworked (cadence shields and quickens under a cap; duet echoes;
// beats feed closing step; round dance shields; deep beat steadies; no dance picks a cooling skill or recipient) and
// Astrid's turn cycle also hits. Profiles are unchanged; a battle in progress that used any of them restarts from its
// entry HP.
// v49 (owner 2026-11-06, skill rework step 2): Wynne's Life Toll becomes Pull Thread (her curse ticks once now, loosens a
// stack and lives to the next round-end) and the Toll Ring becomes the Pulling Ring (cursed foes tick once now, the others
// take a first stack); tolls are gone. Profiles are unchanged; a battle in progress that used either restarts from its entry HP.
// v50 (owner 2026-11-06, skill rework step 3): Garran's kit — brace strikes its target at once before bracing, a pierce
// runs on to the foe behind, the spear wall's counters cut later front-lane hits, hold becomes the pinning spear, halt the
// shove and warcry the charge. Profiles are unchanged; a battle in progress that used any of them restarts from its entry HP.
// v51 (owner 2026-11-06, skill rework step 4): Astrid's Deflect Fate also hits the bent foe (cooldown 4 → 3), Turn Cycle
// becomes Delay Fate (an announced big move comes one round later, once per move) and Double Dial becomes the Falling Star
// (every foe struck as the round ends). Profiles are unchanged; a battle in progress that used any of them restarts from its entry HP.
// v52 (owner 2026-11-06, skill rework step 5): Toma's Haste passes the baton (the ally's next action +20%), smoke on a
// corroded target spreads to its neighbours and the Catalyst works the acid once without spending it, splashing its
// neighbours. Profiles are unchanged; a battle in progress that used any of them restarts from its entry HP.
// v53 (owner 2026-11-06, skill rework step 6, first batch): Toma's baton 20% → 50%; Aegis's Challenge also hits and
// builds a grudge for his next hit, Rouse covers 20% lighter; Seren's Sanctuary lasts the battle (saves once and heals)
// and the Blessing heals at once and next round. Profiles are unchanged; a battle in progress that used any of them
// restarts from its entry HP.
// v54 (owner 2026-11-06, skill rework step 6, second batch): Kael's Stored Fist clashes with a move aimed at him and the
// Circle Fist costs 1 chi (or HP); Lio's Solo doubles the song and plays a note, his Finale grows with the song's rounds.
// Profiles are unchanged; a battle in progress that used any of them restarts from its entry HP.
// v55 (owner 2026-11-06, skill rework step 6, third batch): Mira's Disengage hits and dodges the next physical hit (no
// queue change), her Tracking Shot's repeat bounces to the weakest foe; Eira's Crystal Aegis strikes back when broken and
// Dispel becomes the Arcane Release (bolt charges); Brann's Rune Slam adds part of the damage he took. Profiles are
// unchanged; a battle in progress that used any of them restarts from its entry HP.
// A bolt alone only adds arcane charges, which matter once Dispel is used (listed), so it restarts nothing.
const REWORKED_V55: readonly ActionId[] = ['disengage', 'track', 'aegis', 'dispel', 'slam'];
// v56 (owner 2026-11-06, team presets): the profile may carry `presets` (up to PRESET_SLOTS named line-ups of owned
// members, `null` = an empty slot). Older profiles have none; nothing else changes (old commands replay the same).
// v57 (owner 2026-11-06, skill rework step 6, Sefa; Shadow Step kept as it was by the owner's choice): Backstab becomes the
// Blade Storm (four hits), Throwing Knives the Poison Coat and Disarm the Venom Burst. Profiles are unchanged; a battle in
// progress that used any of them restarts from its entry HP.
// v58 (owner 2026-11-06, skill rework step 6): Sefa's Shadow Step hits (8) before the dodge. Profiles are unchanged; a
// battle in progress that used it restarts from its entry HP.
// v59 (P04-02, owner OD-15–OD-24): stars cost character shards (a duplicate = 10) and universal shards replace
// contract seals. Loading an older save converts with no loss: every stored duplicate becomes 10 shards of that member,
// every seal (bank, carried on a run, last result) 10 universal shards, and a bought seal counts as the shard pack.
// Story recruits already in the company are marked as met, so the new story-duplicate payment (OD-22) is not paid twice.
// v60 (P04-03, owner OD-02/19/20/27): tree points come from the camp level and first map clears, not stars. A member who
// had spent more than the new allowance gets the whole tree back free (talents and loadout cleared, `treeReset` lists
// them for the notice); everyone else keeps their build. A run in progress gains `clears` from its camp.
// v61 (P05-02, owner OD-36–38): cross-run story state. The profile may carry `choices` (the latest choice at each map
// event), `storyQuests` (maps whose optional quest paid) and `last.events`/`last.story`; a run may carry the contract
// counters `choices` and `downed`. All are optional, so a v60 save loads unchanged (missing = none).
// v62 (P05-05): the profile may carry the sweep book `sweep` (supplies, the day's sweeps per map, the sweep serial).
// Optional, so a v61 save loads unchanged (missing = never swept).
// v63 (P05-06): the profile may carry the quest board book `board` (open daily/weekly sets, counts, claimed tasks and
// the week's contracts) and a run the device day it set out on (`day`). Optional, so a v62 save loads unchanged.
// v64 (P11-04): the profile may carry the World Boss book `worldBoss` (this week and last: finished attempts, damage,
// milestones paid). Optional, so a v63 save loads unchanged (missing = never fought).
// v65 (P11-05): the World Boss trio. Each book week keeps per-boss tallies `bosses` (kragmor/valdrakk/morvane) and the
// warden's `legacy` tally (a v64 week moves there with its attempts, so no attempt is refilled); trio shared milestone
// ids carry the boss (`kragmor:s-50`); the profile may carry `bossShards`; items may carry the trio powers
// bulwark/breaker/reaper (body/gloves/head). Older saves load unchanged otherwise.
// v66 (P10): the profile may carry the free-ticket gacha wallet `gacha` (tickets, points, serial, shards kept for
// characters not yet owned, recent history); board and trio rewards may pay tickets. Optional, so a v65 save loads
// unchanged (missing = no tickets yet).
// v67 (OD-59): the starter picks are the first fate weave (one fixed offer: a support, then an attacker) and map 1's
// first clear pays 10 gacha tickets. A v66 run still waiting on its starter picks keeps the three-offer choice.
// v68 (map 4, OD-60): the camp level cap rises with first clears (camp EXP up to the Lv30 cap); a lake run may carry the
// tide fields `tideWait`/`shore`/`boat`, lit `lanterns` and picked-up `notes`; the profile may carry the camp journal
// `notes`; `storyQuests`/`last.story` may name a map with a side story. Optional, so a v67 save loads unchanged.
// v69 (map 5): mine interactions and recruitment progress, with no changes to older maps.
// v70 (map 5 side events): a run on a map with an ore merchant may carry `sold` (trades made, 1..limit); event choices may
// name the trapped worker, ore cart, fresh vein and ore merchant. Optional, so a v69 save loads unchanged.
// v71 (PET-1, OD-63): the profile may carry the pet book `pets` (choice eggs, egg shards, hatched pets with level and
// food, the pet chosen for the next run and the maps whose first clear paid an egg) and a run the pet it brought (`pet`,
// fixed at departure). A v70 save that already cleared an egg map (map 4, map 5) gets those eggs from its history.
// v72 (PET-4): the run's pet assists in battle as every third round ends. A v71 run that brought a pet restarts its
// battle in progress from the recorded entry (its commands were chosen without the assist), so replay never diverges.
// v73 (PET-7): commands in a battle with a Lv5+ pet predate its new assist and restart from entry.
// v74: the hiring board persists its calendar period and first-day legacy rotation.
// v75 (PET-HOME H3, OD-64): the profile may carry the pet home `home` (furniture owned, the room layout, the purchase
// count, the hero walking in it and the pets resting in the nest). Optional: a v74 save loads with the starter room.
// v76: the pet home may carry `backdrops` (bought room backdrops, receipt `home:buy:<serial>`) and `backdrop` (the one in use,
// bought); optional, so a v75 save loads with the default.
// v77 (TOWER-1, OD-65): the profile may carry the Tower of Fate book `tower` (best floor cleared, next floor, carried HP
// in the segment, the floor battle in progress, replayed on load). Optional, so a v76 save loads as never entered.
// v78 (Saint rework step 1, OD-66): communion and shared wound name an ally, saint arc spreads its healing and the c2x,
// c2y and p3 nodes changed meaning. Every saint's tree (camp and run) is reset free once (`treeReset`), and a run battle
// in progress with a saint command restarts from its entry HP. Tower battles restart through the encounter versions.
// v79 (Saint rework step 2, OD-66): vow strike shields from its overflow and last light keeps the lowest ally up until the
// saint's next turn; c4 and p4 changed meaning. A saint holding c4 or p4 gets the tree back free once, and a run battle in
// progress with a saint's vow strike or last light restarts from its entry HP.
export const SAVE_VERSION = 79;
// Trees refunded by older migrations were legal under star points (at most ★5 = 4 extra).
const LEGACY_STAR_POINTS = 4;
const REWORKED_V58: readonly ActionId[] = ['evade'];
const REWORKED_V57: readonly ActionId[] = ['backstab', 'knives', 'disarm'];
const REWORKED_V54: readonly ActionId[] = ['storedfist', 'circlefist', 'solo', 'finale'];
const REWORKED_V53: readonly ActionId[] = ['haste', 'challenge', 'rouse', 'sanctuary', 'bless'];
const REWORKED_V52: readonly ActionId[] = ['haste', 'smoke', 'catalyst'];
const REWORKED_V51: readonly ActionId[] = ['deflectfate', 'turncycle', 'doubledial'];
const REWORKED_V50: readonly ActionId[] = ['brace', 'pierce', 'spearwall', 'hold', 'halt', 'warcry'];
const REWORKED_V49: readonly ActionId[] = ['lifetoll', 'tollring'];
const REWORKED_V48: readonly ActionId[] = ['cadence', 'duet', 'rounddance', 'deepbeat', 'echofoot', 'closingstep', 'turncycle'];
const BATCH_ONE_IDS = ['metta', 'thiran', 'lalin', 'wila'];
// Characters added after the v43 legacy board snapshot (P03); never part of a legacy pool or the v46 featured lineup.
const P03_IDS = ['kael', 'wynne', 'astrid'];
// The classes whose big tree arrived in v37 (release A) and in v39 (the recruits).
const RELEASE_A_TREES = ['tracer', 'weaver', 'healer', 'garran', 'mira'];
const RECRUIT_TREES = ['toma', 'sefa', 'brann', 'lio'];
// `migrated`: what loading an older save across the v44 boundary did (shown once; never written back).
export interface Game { profile: Profile; run: ExpeditionState | null; migrated?: CampMigration }
const actions: readonly ActionId[] = ['attack', 'guard', 'bash', 'mark', 'execute', 'bolt', 'ward', 'heal', 'prayer', 'brace', 'pierce', 'hinder', 'volley', 'acid', 'haste', 'ambush', 'evade', 'taunt', 'slam', 'valor', 'mend',
  'rally', 'finisher', 'sigil', 'sanctuary', 'spearwall', 'weakshot', 'bomb', 'backstab', 'quake', 'finale', 'challenge', 'bulwark', 'rouse',
  'parry', 'lunge', 'sweep', 'storm', 'aegis', 'dispel', 'revive', 'halo', 'bless', 'hold', 'halt', 'warcry', 'disengage', 'pin', 'track',
  'smoke', 'fury', 'catalyst', 'knives', 'decoy', 'disarm', 'stonearmor', 'guardstone', 'tremor', 'dread', 'note', 'solo',
  'saintstrike', 'communion', 'saintarc', 'vowstrike', 'sharewound', 'lastlight',
  'cadence', 'duet', 'rounddance', 'deepbeat', 'echofoot', 'closingstep',
  'gatherfist', 'releasefist', 'flowfist', 'circlefist', 'storedfist', 'perfectfist',
  'threadhex', 'lifetoll', 'wovenhex', 'longthread', 'tollring', 'knothex',
  'deflectfate', 'turncycle', 'starneedle', 'crossing', 'readorbit', 'doubledial'];

// One key for profile and run, so settling an expedition is a single atomic write.
export function saveGame(storage: StoragePort | undefined, game: Game): boolean {
  try {
    if (!storage) return false;
    storage.setItem(expeditionKey, JSON.stringify({ version: SAVE_VERSION, profile: game.profile, run: game.run }));
    return true;
  } catch { return false; }
}
export function clearLegacySaves(storage: StoragePort | undefined): void {
  try { for (const key of legacyKeys) storage?.removeItem?.(key); } catch { /* Optional cleanup. */ }
}

const isInt = (v: unknown, min = 0, max = Number.MAX_SAFE_INTEGER): v is number => Number.isInteger(v) && (v as number) >= min && (v as number) <= max;
function obj(v: unknown): Record<string, unknown> {
  if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error('Invalid save');
  return v as Record<string, unknown>;
}
// `walls` lets the party stand in a doorway or secret passage (3C); the run checks it is really passable.
function point(v: unknown, map: MapDefinition, walls = false): Point {
  const p = obj(v); const width = map.rows[0]!.length;
  if (!isInt(p.x, 0, width - 1) || !isInt(p.y, 0, map.rows.length - 1)) throw new Error('Invalid position');
  const tile = tileAt(map, { x: p.x, y: p.y });
  if (!tile || (tile.kind === 'wall' && !walls) || tile.kind === 'boss') throw new Error('Invalid position');
  return { x: p.x, y: p.y };
}
function rosterOf(v: unknown, lookup: EncounterLookup, map: MapDefinition): Roster {
  const r = obj(v); const { deployed, reserve } = r;
  if (!Array.isArray(deployed) || !Array.isArray(reserve) || Object.keys(r).length !== (r.lanes === undefined ? 2 : 3)) throw new Error('Invalid roster');
  const ids = [...deployed, ...reserve];
  if (!deployed.length || deployed.length > PARTY_SLOTS || reserve.length > RESERVE_SLOTS || new Set(ids).size !== ids.length
    || ids.some(id => typeof id !== 'string' || !heroDef(lookup, map, id))) throw new Error('Invalid roster');
  // Set lanes may name any hero (a benched member keeps its column); only the deployed ones stand on the field.
  const lanes = r.lanes === undefined ? undefined : lanesOf(r.lanes, id => !!heroDef(lookup, map, id));
  return { deployed: [...deployed] as string[], reserve: [...reserve] as string[], ...(lanes ? { lanes } : {}) };
}
// Team presets (save v56): 1..PRESET_SLOTS entries, each `null` or a named line-up of distinct owned members — a
// non-empty field of at most PARTY_SLOTS, a reserve of at most RESERVE_SLOTS and columns for those members only.
function presetsOf(v: unknown, company: readonly string[]): (TeamPreset | null)[] {
  if (!Array.isArray(v) || !v.length || v.length > PRESET_SLOTS || v[v.length - 1] === null) throw new Error('Invalid presets');
  return v.map(e => {
    if (e === null) return null;
    const p = obj(e); const { name, deployed, reserve } = p;
    if (Object.keys(p).length !== 4 || typeof name !== 'string' || name !== name.trim() || presetNameReason(name) || !Array.isArray(deployed) || !Array.isArray(reserve)) throw new Error('Invalid presets');
    const ids = [...deployed, ...reserve];
    if (!deployed.length || deployed.length > PARTY_SLOTS || reserve.length > RESERVE_SLOTS || new Set(ids).size !== ids.length || ids.some(id => typeof id !== 'string' || !company.includes(id))) throw new Error('Invalid presets');
    return { name, deployed: [...deployed] as string[], reserve: [...reserve] as string[], lanes: lanesOf(p.lanes, id => ids.includes(id)) };
  });
}
function lanesOf(v: unknown, known: (id: string) => boolean): Record<string, Lane> {
  const l = obj(v);
  if (Object.entries(l).some(([id, lane]) => !known(id) || (lane !== 'front' && lane !== 'back'))) throw new Error('Invalid lanes');
  return { ...l } as Record<string, Lane>;
}
function itemOf(v: unknown, map: MapDefinition, lookup: EncounterLookup, found = false): Item {
  const i = structuredClone(obj(v)) as unknown as Item;
  if (!itemValid(map, i, heroCatalog(lookup, map).map(h => h.id), found)) throw new Error('Invalid item');
  return i;
}
// On a run (`run`), members may also wear items found on this expedition (uid 0).
// A tome bag: every line and size present, whole numbers.
function tomesOf(v: unknown): TomeBag {
  const b = obj(v);
  if (Object.keys(b).length !== TOME_LINES.length || TOME_LINES.some(l => { const x = obj(b[l]); return Object.keys(x).length !== TOME_SIZES.length || TOME_SIZES.some(z => !isInt(x[z], 0, TOME_CAP)); })) throw new Error('Invalid tomes');
  return structuredClone(b) as unknown as TomeBag;
}
const badProfile = (): never => { throw new Error('Invalid profile'); };
const campXpOf = (v: unknown, map: MapDefinition): number => { if (!isInt(v, 0, maxCampXp(map))) throw new Error('Invalid camp EXP'); return v; };
// P04-03: the maps a run's camp had first-cleared when it set out (missing = none).
const clearsOf = (v: unknown): number => v === undefined ? 0 : isInt(v, 1, 99) ? v : badRun();
// `level`: the camp level every member fights at (talent points and tree tiers); `clears`: maps first-cleared (points).
function membersOf(v: unknown, map: MapDefinition, ids: readonly string[], lookup: EncounterLookup, level: number, run = false, clears = 0): Record<string, MemberProgress> {
  const raw = obj(v);
  if (Object.keys(raw).length !== ids.length) throw new Error('Invalid members');
  return Object.fromEntries(ids.map(id => {
    const m = obj(raw[id]); const keys = Object.keys(m);
    if (keys.some(k => !['stars', 'shards', 'talents', 'gear', 'wound', 'grants', 'loadout', 'skillLevels'].includes(k))) throw new Error('Invalid members');
    if (!isInt(m.stars, 1, map.company.maxStars) || !isInt(m.shards, 0, 9999)) throw new Error('Invalid members');
    const out: MemberProgress = { stars: m.stars, shards: m.shards };
    if ('wound' in m) { if (!isInt(m.wound, 1, map.eventRules.maxWound)) throw new Error('Invalid members'); out.wound = m.wound; }
    if ('grants' in m) { if (!grantsValid(map, id, m.grants)) throw new Error('Invalid talents'); out.grants = [...m.grants as string[]]; }
    if ('talents' in m) {
      const t = obj(m.talents) as Talents;
      if (!Object.keys(t).length || !talentsValid(map, id, level, t, clears, out.grants)) throw new Error('Invalid talents');
      out.talents = { ...t };
    }
    // Skill levels (v37): Lv2–max for skills of the member's class (a forgotten tree skill keeps its level).
    if ('skillLevels' in m) {
      const l = obj(m.skillLevels); const own = classSkills(lookup, map, id);
      if (!Object.keys(l).length || Object.entries(l).some(([a, v]) => !own.includes(a as ActionId) || !isInt(v, 2, map.progression.skillLevels.max))) throw new Error('Invalid skill levels');
      out.skillLevels = { ...l } as MemberProgress['skillLevels'];
    }
    if ('loadout' in m) {
      const base = heroDef(lookup, map, id); const choices = base ? skillChoices(base, map, out.talents, out.grants) : [];
      const l = m.loadout;
      if (!Array.isArray(l) || !l.length || l.length > map.progression.loadoutSize || new Set(l).size !== l.length || l.some(a => !choices.includes(a))) throw new Error('Invalid loadout');
      out.loadout = [...l as ActionId[]];
    }
    if ('gear' in m) {
      const g = obj(m.gear) as Record<string, unknown>;
      if (!Object.keys(g).length) throw new Error('Invalid gear');
      out.gear = {};
      for (const [slot, raw] of Object.entries(g)) {
        const item = itemOf(raw, map, lookup, run && obj(raw).uid === 0);
        if (item.slot !== slot || (item.hero !== undefined && item.hero !== id)) throw new Error('Invalid gear');
        out.gear[item.slot] = item;
      }
    }
    return [id, out];
  }));
}
function hpRecord(v: unknown, lookup: EncounterLookup, map: MapDefinition, ids: readonly string[], party: Party): Record<string, number> {
  const raw = obj(v); const full = fullParty(lookup, map, ids, party);
  if (Object.keys(raw).length !== Object.keys(full).length) throw new Error('Invalid party');
  return Object.fromEntries(Object.entries(full).map(([id, max]) => {
    if (!isInt(raw[id], 0, max)) throw new Error('Invalid party');
    return [id, raw[id]];
  }));
}
function command(v: unknown): Command {
  const c = obj(v);
  if (!isInt(c.beat, 1) || typeof c.heroId !== 'string' || typeof c.targetId !== 'string' || !actions.includes(c.action as ActionId)) throw new Error('Invalid command');
  if (c.cooldownAction !== undefined && !actions.includes(c.cooldownAction as ActionId)) throw new Error('Invalid command');
  if (c.cooldownTargetId !== undefined && typeof c.cooldownTargetId !== 'string') throw new Error('Invalid command');
  // v51: Double Dial's step count is gone (a v50 battle that used it restarts before this check).
  if ((c.recipientId !== undefined && typeof c.recipientId !== 'string') || c.steps !== undefined) throw new Error('Invalid command');
  // These selections affect the deterministic result. Keep them through save/replay;
  // the resolver validates their action, paid personal cap and current legal recipient.
  return { beat: c.beat, heroId: c.heroId, targetId: c.targetId, action: c.action as ActionId,
    ...(c.cooldownAction !== undefined ? { cooldownAction: c.cooldownAction as ActionId } : {}),
    ...(c.cooldownTargetId !== undefined ? { cooldownTargetId: c.cooldownTargetId as string } : {}),
    ...(c.recipientId !== undefined ? { recipientId: c.recipientId as string } : {}) };

}

const badRun = (): never => { throw new Error('Invalid run'); };
function potionsOf(v: unknown, max: number): Potions {
  const p = obj(v);
  if (Object.keys(p).length !== POTION_IDS.length || POTION_IDS.some(id => !isInt(p[id], 0, max))) throw new Error('Invalid potions');
  return Object.fromEntries(POTION_IDS.map(id => [id, p[id] as number])) as Potions;
}
// Cleared maps: a string list without repeats. Ids of maps this build does not know (a removed map, or a caller
// that passes only some maps) are dropped rather than rejecting the company.
function clearedList(v: unknown, maps: readonly MapDefinition[]): string[] {
  if (!Array.isArray(v) || v.some(id => typeof id !== 'string') || new Set(v).size !== v.length) throw new Error('Invalid profile');
  return (v as string[]).filter(id => maps.some(m => m.id === id));
}
// P05-05 (v62): the sweep book. Supplies within the cap, counts only for cleared maps that can be swept, each within the
// day's limit; a map that no longer exists is dropped like a cleared map is.
function sweepOf(v: unknown, map: MapDefinition, maps: readonly MapDefinition[], cleared: readonly string[]): SweepBook {
  const b = obj(v); const used = obj(b.used); const r = map.sweep; const out: Record<string, number> = {};
  if (!isInt(b.day, 0, MAX_SWEEP_DAY) || !isInt(b.supply, 0, r.cap) || !isInt(b.count, 0, MAX_SWEEP_COUNT) || Object.keys(b).length !== 4) throw new Error('Invalid sweep');
  for (const [id, n] of Object.entries(used)) {
    const m = maps.find(x => x.id === id); if (!m) continue;
    if (!m.sweepReward || !cleared.includes(id) || !isInt(n, 1, r.perMapDaily)) throw new Error('Invalid sweep');
    out[id] = n;
  }
  return { day: b.day, supply: b.supply, used: out, count: b.count };
}
// P05-06 (v63): the quest board book. Open days are the newest `keepDays` (oldest first, ending on `day`), weeks this
// week and at most the one before; counts are known kinds within the cap; a claimed task must exist and be done (a
// contract on a map that has contracts).
function boardOf(v: unknown, map: MapDefinition, maps: readonly MapDefinition[]): BoardBook {
  const b = obj(v); const r = map.board; const bad = (): never => { throw new Error('Invalid board'); };
  if (Object.keys(b).length !== 3 || !isInt(b.day, 0, MAX_BOARD_DAY) || !Array.isArray(b.days) || !Array.isArray(b.weeks)) bad();
  const day = b.day as number;
  const setOf = (raw: unknown, keys: readonly string[]): BoardSet => {
    const x = obj(raw); const n = obj(x.n); const out: BoardSet['n'] = {};
    if (Object.keys(x).length !== keys.length || keys.some(k => !(k in x)) || !Array.isArray(x.claimed) || new Set(x.claimed).size !== x.claimed.length) bad();
    for (const [k, c] of Object.entries(n)) { if (!BOARD_KINDS.includes(k as never) || !isInt(c, 1, MAX_BOARD_COUNT)) bad(); out[k as keyof BoardSet['n']] = c as number; }
    return { n: out, claimed: [...(x.claimed as unknown[]).map(id => typeof id === 'string' ? id : bad())] };
  };
  const days = (b.days as unknown[]).map(raw => ({ day: obj(raw).day as number, ...setOf(raw, ['day', 'n', 'claimed']) }));
  if (!days.length || days.length > r.keepDays || days.at(-1)!.day !== day || days.some((d, i) => !isInt(d.day, day - r.keepDays + 1, day) || (i && d.day <= days[i - 1]!.day))) bad();
  for (const d of days) for (const id of d.claimed) { const o = r.daily.find(x => x.id === id); if (!o || !objectiveDone(o, d)) bad(); }
  const contractMaps = maps.filter(m => m.contract).map(m => m.id);
  const weeks = (b.weeks as unknown[]).map(raw => {
    const w = obj(raw); const set = setOf(raw, ['week', 'n', 'claimed', 'jobs']); const jobs: Record<string, string[]> = {};
    for (const [id, at] of Object.entries(obj(w.jobs))) {
      if (!r.contracts.some(c => c.id === id) || !Array.isArray(at) || !at.length || new Set(at).size !== at.length || at.some(m => typeof m !== 'string')) bad();
      const known = (at as string[]).filter(m => contractMaps.includes(m)); if (known.length) jobs[id] = known;
    }
    return { week: w.week as number, ...set, jobs };
  });
  const week = weekOf(day);
  if (!weeks.length || weeks.length > 2 || weeks.at(-1)!.week !== week || (weeks.length === 2 && weeks[0]!.week !== week - 1)) bad();
  for (const w of weeks) for (const id of w.claimed) {
    const o = r.weekly.find(x => x.id === id);
    if (o ? !objectiveDone(o, w) : !w.jobs[id]) bad();
  }
  return { day, days, weeks };
}
// P11-04 (v64) / P11-05 (v65): the World Boss book: one or two consecutive weeks (oldest first). Each tally (a trio
// boss's in `bosses`, the warden's in `legacy`) has damage at most the boss's HP per attempt and best within the total;
// `attempts` is their sum within the weekly allowance; paid milestones are known and reached (a personal one by the week's
// attempt count; a shared one only with an attempt on that boss — the warden for ids without a prefix — that week).
// A v64 week is migrated first (`migrateWorldBoss`). Boss shards (v65) are 1..`trio.shardCap` per known boss.
function worldBossOf(v: unknown, map: MapDefinition): WorldBossBook {
  const b = obj(v); const r = map.worldBoss; const bad = (): never => { throw new Error('Invalid world boss'); };
  if (Object.keys(b).length !== 1 || !Array.isArray(b.weeks) || !b.weeks.length || b.weeks.length > 2) bad();
  const tally = (raw: unknown): WorldBossTally => {
    const t = obj(raw);
    if (Object.keys(t).length !== 3 || !isInt(t.attempts, 1, r.attempts) || !isInt(t.damage, 1, MAX_WB_DAMAGE)
      || !isInt(t.best, 1, t.damage as number) || (t.best as number) * (t.attempts as number) < (t.damage as number)) bad();
    return { attempts: t.attempts as number, damage: t.damage as number, best: t.best as number };
  };
  const weeks = (b.weeks as unknown[]).map(raw => {
    const w = obj(raw);
    if (Object.keys(w).length !== (w.legacy === undefined ? 4 : 5) || !isInt(w.week, 0, MAX_WB_WEEK) || !isInt(w.attempts, 0, r.attempts)
      || !Array.isArray(w.claimed) || new Set(w.claimed).size !== w.claimed.length) bad();
    const raws = obj(w.bosses); if (Object.keys(raws).some(k => !isWbBoss(k))) bad();
    const bosses: WorldBossWeek['bosses'] = {}; for (const id of WB_BOSSES) if (raws[id] !== undefined) bosses[id] = tally(raws[id]);
    const legacy = w.legacy === undefined ? undefined : tally(w.legacy);
    const attempts = w.attempts as number;
    if (attempts !== Object.values(bosses).reduce((n, t) => n + t.attempts, legacy?.attempts ?? 0)) bad();
    if (Object.keys(bosses).length && !trioLive(r, w.week as number)) bad();
    const claimed = w.claimed as unknown[];
    for (const id of claimed) {
      if (typeof id !== 'string') bad();
      const at = (id as string).indexOf(':'); const personal = r.personal.find(m => m.id === id);
      if (personal) { if (attempts < personal.attempts) bad(); continue; }
      if (at < 0) { if (!r.shared.some(m => m.id === id) || !legacy) bad(); continue; }
      const boss = (id as string).slice(0, at);
      if (!isWbBoss(boss) || !bosses[boss] || !r.trio.shared.some(m => m.id === (id as string).slice(at + 1))) bad();
    }
    if (r.personal.some(m => attempts >= m.attempts && !claimed.includes(m.id))) bad();
    return { week: w.week as number, attempts, bosses, ...(legacy ? { legacy } : {}), claimed: [...claimed as string[]] };
  });
  if (weeks.length === 2 && weeks[0]!.week !== weeks[1]!.week - 1) bad();
  return { weeks };
}
// PET-1 (v71): eggs and shards within their caps, one entry per hatched kind (level 1..max, food below the level, none
// at the top), a chosen pet that is hatched and egg maps (no repeats) the company has cleared.
function petsOf(v: unknown, map: MapDefinition, cleared: readonly string[]): PetBook {
  const g = obj(v); const r = map.pets; const bad = (): never => { throw new Error('Invalid pets'); };
  if (Object.keys(g).some(k => !['eggs', 'shards', 'owned', 'chosen', 'from'].includes(k))) bad();
  if (!isInt(g.eggs, 0, r.eggCap) || !isInt(g.shards, 0, r.shardCap) || !Array.isArray(g.owned) || g.owned.length > r.kinds.length) bad();
  const owned = (g.owned as unknown[]).map((x): PetProgress => {
    const o = obj(x);
    if (Object.keys(o).length !== 3 || !r.kinds.some(k => k.id === o.kind) || !isInt(o.level, 1, r.maxLevel)
      || !isInt(o.exp, 0, (o.level as number) >= r.maxLevel ? 0 : (o.level as number) - 1)) bad();
    return { kind: o.kind as PetKind, level: o.level as number, exp: o.exp as number };
  });
  if (new Set(owned.map(p => p.kind)).size !== owned.length) bad();
  if (g.chosen !== undefined && !owned.some(p => p.kind === g.chosen)) bad();
  const from = idList(g.from, r.firstClearEggs.filter(id => cleared.includes(id)));
  return { eggs: g.eggs as number, shards: g.shards as number, owned, ...(g.chosen !== undefined ? { chosen: g.chosen as PetKind } : {}), from };
}
// TOWER-1 (v77): `best` within the floors that exist; `floor` inside the segment after `best` (back at its first floor
// after a loss, or the floor after `best`); carried HP only away from a segment's first floor, for company members (a
// member dismissed since is dropped); a battle only on a floor that exists, with at most MAX_TOWER_COMMANDS turns.
function towerOf(v: unknown, map: MapDefinition, company: readonly string[]): TowerBook {
  const t = obj(v); const bad = (): never => { throw new Error('Invalid tower'); };
  if (Object.keys(t).some(k => !['best', 'floor', 'hp', 'battle'].includes(k))) bad();
  if (!isInt(t.best, 0, map.tower.floors.length)) bad();
  const best = t.best as number;
  if (!isInt(t.floor, segmentStart(map, best + 1), best + 1)) bad();
  const floor = t.floor as number;
  let hp: Record<string, number> | undefined;
  if (t.hp !== undefined) {
    if (floor === segmentStart(map, floor)) bad();
    const raw = obj(t.hp); hp = {};
    for (const [id, n] of Object.entries(raw)) { if (!isInt(n, 0, 99999)) bad(); if (company.includes(id)) hp[id] = n as number; }
  }
  let battle: TowerBook['battle'];
  if (t.battle !== undefined) {
    const b = obj(t.battle);
    if (floor > map.tower.floors.length || Object.keys(b).length !== 2 || !isInt(b.version, 1) || !Array.isArray(b.commands) || b.commands.length > MAX_TOWER_COMMANDS) bad();
    battle = { version: b.version as number, commands: (b.commands as unknown[]).map(command) };
  }
  return { best, floor, ...(hp ? { hp } : {}), ...(battle ? { battle } : {}) };
}
// The tower battle in progress replays from the carried HP with the camp's team as it stands (the camp is locked while it
// lasts). A battle saved under other floors (another content version) restarts on the same floor with the same HP; one
// whose turns the resolver refuses, or that has already ended, is invalid. A run and a tower battle never coexist.
function checkTower(profile: Profile, run: unknown, map: MapDefinition, lookup: EncounterLookup): void {
  const book = profile.tower; if (!book?.battle) return;
  if (run !== null && run !== undefined) throw new Error('Invalid tower');
  const data = towerEncounter(profile, map, lookup, book.floor); if (!data) throw new Error('Invalid tower');
  if (book.battle.version !== data.version) book.battle = { version: data.version, commands: [] };
  if (entryReason(data, towerEntry(profile, data))) throw new Error('Invalid tower');
  let outcome: string;
  try { outcome = towerState(profile, map, lookup)!.outcome; } catch (e) { throw new Error('Invalid tower', { cause: e }); }
  if (outcome !== 'active') throw new Error('Invalid tower');
}
// PET-HOME H3 (v75): owned pieces within each limit, a layout the rules accept piece by piece (a subset of a valid
// layout is valid, so the order does not matter), unique uids below `next`, and resting pets the company hatched.
function homeStateOf(v: unknown, map: MapDefinition, pets: PetBook | undefined): HomeState {
  const g = obj(v); const r = map.home; const bad = (): never => { throw new Error('Invalid home'); };
  if (Object.keys(g).some(k => !['owned', 'placed', 'next', 'bought', 'hero', 'recalled', 'backdrop', 'backdrops'].includes(k))) bad();
  if (!isInt(g.next, 1, 1_000_000) || !isInt(g.bought, 0, 1_000_000) || !Array.isArray(g.placed) || g.placed.length > r.maxPlaced) bad();
  const owned: HomeState['owned'] = {};
  for (const [id, n] of Object.entries(obj(g.owned))) { const def = r.furniture.find(f => f.id === id); if (!def || !isInt(n, 1, def.limit)) bad(); owned[id as FurnitureId] = n as number; }
  const home: HomeState = { owned, placed: [], next: g.next as number, bought: g.bought as number };
  for (const raw of g.placed as unknown[]) {
    const o = obj(raw);
    if (Object.keys(o).length !== 5 || !isInt(o.uid, 1, home.next - 1) || home.placed.some(p => p.uid === o.uid) || typeof o.flip !== 'boolean'
      || !isInt(o.col, 0, r.cols) || !isInt(o.row, 0, r.rows) || !r.furniture.some(f => f.id === o.id)) bad();
    const piece: HomePiece = { uid: o.uid as number, id: o.id as FurnitureId, col: o.col as number, row: o.row as number, flip: o.flip as boolean };
    if (home.placed.filter(p => p.id === piece.id).length >= (owned[piece.id] ?? 0) || placeReason(home, r, piece.id, piece)) bad();
    home.placed.push(piece);
  }
  if (g.hero !== undefined) { if (typeof g.hero !== 'string' || g.hero.length > 40) bad(); home.hero = g.hero as string; }
  if (g.backdrops !== undefined) {
    const list = idList(g.backdrops, r.backdrops.slice(1).map(b => b.id)); if (!list.length) bad(); home.backdrops = list;
  }
  if (g.backdrop !== undefined) { if (typeof g.backdrop !== 'string' || g.backdrop === r.backdrops[0]!.id || !home.backdrops?.includes(g.backdrop)) bad(); home.backdrop = g.backdrop as string; }
  if (g.recalled !== undefined) {
    const list = idList(g.recalled, (pets?.owned ?? []).map(p => p.kind)); if (!list.length) bad();
    home.recalled = list as PetKind[];
  }
  return home;
}
function migratedPets(cleared: readonly string[], map: MapDefinition): PetBook | undefined {
  const from = map.pets.firstClearEggs.filter(id => cleared.includes(id));
  return from.length ? { eggs: Math.min(map.pets.eggCap, from.length), shards: 0, owned: [], from } : undefined;
}
function runPetOf(v: unknown, map: MapDefinition): RunPet {
  const o = obj(v);
  if (Object.keys(o).length !== 2 || !map.pets.kinds.some(k => k.id === o.kind) || !isInt(o.level, 1, map.pets.maxLevel)) throw new Error('Invalid run');
  return { kind: o.kind as PetKind, level: o.level as number };
}
// P10 (v66): the gacha wallet. Pending shards belong to cabinet characters the company does not own, below the unlock
// amount; history entries are the newest `historyKeep` in serial order, each shaped as its kind makes it.
const GACHA_GRANTS: readonly GachaGrant[] = ['joined', 'duplicate', 'universal', 'shards', 'stored', 'unlocked'];
function gachaOf(v: unknown, map: MapDefinition, company: readonly string[]): GachaBook {
  const g = obj(v); const r = map.gacha; const bad = (): never => { throw new Error('Invalid gacha'); };
  if (Object.keys(g).some(k => !['tickets', 'points', 'serial', 'pending', 'history'].includes(k))) bad();
  if (!isInt(g.tickets, 0, r.ticketCap) || !isInt(g.points, 0, r.pointCap) || !isInt(g.serial, 0, 1e9) || !Array.isArray(g.history) || g.history.length > r.historyKeep) bad();
  const known = new Set([...r.pool, ...map.mercenaries.map(m => m.id), ...company]);
  let pending: Record<string, number> | undefined;
  if (g.pending !== undefined) {
    const raw = obj(g.pending); const keys = Object.keys(raw);
    if (!keys.length || keys.some(k => !r.pool.includes(k) || company.includes(k) || !isInt(raw[k], 1, r.unlockShards - 1))) bad();
    pending = Object.fromEntries(keys.map(k => [k, raw[k] as number]));
  }
  let last = 0; const max = Math.max(...r.counts);
  const history = (g.history as unknown[]).map((raw): GachaEntry => {
    const e = obj(raw);
    if (Object.keys(e).length !== 6 || !isInt(e.serial, last + 1, g.serial as number) || !isInt(e.config, 1, 1e6) || (e.kind !== 'pull' && e.kind !== 'exchange')
      || !isInt(e.tickets, 0, max * 99) || !isInt(e.points, 1, r.pointCap) || !Array.isArray(e.results) || !e.results.length || e.results.length > max) bad();
    last = e.serial as number;
    if (e.kind === 'pull' ? e.points !== (e.results as unknown[]).length : e.tickets !== 0 || (e.results as unknown[]).length !== 1) bad();
    const results = (e.results as unknown[]).map((x): GachaResult => {
      const o = obj(x);
      if (Object.keys(o).length !== 4 || typeof o.heroId !== 'string' || !known.has(o.heroId) || typeof o.full !== 'boolean' || !isInt(o.qty, 0, 999)
        || !GACHA_GRANTS.includes(o.grant as GachaGrant) || (e.kind === 'exchange' && !o.full)) bad();
      return { heroId: o.heroId as string, full: o.full as boolean, qty: o.qty as number, grant: o.grant as GachaGrant };
    });
    return { serial: e.serial as number, kind: e.kind as GachaEntry['kind'], config: e.config as number, tickets: e.tickets as number, points: e.points as number, results };
  });
  return { tickets: g.tickets as number, points: g.points as number, serial: g.serial as number, ...(pending ? { pending } : {}), history };
}
function bossShardsOf(v: unknown, map: MapDefinition): Partial<Record<WbBossId, number>> {
  const b = obj(v); const keys = Object.keys(b);
  if (!keys.length || keys.some(k => !isWbBoss(k) || !isInt(b[k], 1, map.worldBoss.trio.shardCap))) throw new Error('Invalid boss shards');
  return Object.fromEntries(WB_BOSSES.filter(k => b[k] !== undefined).map(k => [k, b[k] as number]));
}
// v77 → v78 (OD-66): saints' trees reset free once; their run battle in progress restarts from entry.
// `nodes`: only a tree holding one of them is reset; `actions`: only battles with them restart (step 2, v79).
function migrateSaintRework(envelope: Record<string, unknown>, nodes?: readonly string[], actions?: readonly string[]): void {
  const p = envelope.profile && typeof envelope.profile === 'object' ? obj(envelope.profile) : undefined;
  const reset = (members: unknown): string[] => {
    if (!members || typeof members !== 'object') return [];
    const done: string[] = [];
    for (const [id, m] of Object.entries(members as Record<string, unknown>)) {
      if (!SAINT_TREES.includes(id) || !m || typeof m !== 'object') continue;
      const mm = obj(m); if (mm.talents === undefined && mm.loadout === undefined) continue;
      if (nodes && !(mm.talents && typeof mm.talents === 'object' && nodes.some(n => n in (mm.talents as object)))) continue;
      if (mm.talents !== undefined) done.push(id);
      delete mm.talents; delete mm.loadout;
    }
    return done;
  };
  const camp = p ? reset(p.members) : [];
  if (p && camp.length) p.treeReset = [...new Set([...(Array.isArray(p.treeReset) ? p.treeReset as string[] : []), ...camp])];
  const run = envelope.run && typeof envelope.run === 'object' ? obj(envelope.run) : undefined;
  if (run) reset(run.members);
  restartSaintBattles(envelope, true, actions);
}
// A run battle whose saint commands predate the rework restarts from its entry HP. `all`: any saint command (the
// version step); otherwise only commands in the old shape (communion or shared wound aimed at a foe), which a game stored
// on the server (no version) may still hold.
function restartSaintBattles(envelope: Record<string, unknown>, all = false, actions?: readonly string[]): void {
  const run = envelope.run && typeof envelope.run === 'object' ? obj(envelope.run) : undefined;
  const b = run?.battle && typeof run.battle === 'object' ? obj(run.battle) : undefined;
  if (!b || !Array.isArray(b.commands)) return;
  const old = (c: unknown) => { if (!c || typeof c !== 'object') return false; const cmd = c as Record<string, unknown>; return SAINT_TREES.includes(cmd.heroId as string) && (all && (!actions || actions.includes(cmd.action as string)) || (['communion', 'sharewound'].includes(cmd.action as string) && /^[fb][1-3]$/.test(cmd.targetId as string))); };
  if (b.commands.some(old)) b.commands = [];
}
// v64 → v65 (P11-05): each week's warden damage moves to `legacy` with the week's attempts; no trio tallies yet. The
// attempts and paid milestones stay, so the week's allowance is not refilled by the update. No resource changes.
function migrateWorldBoss(envelope: Record<string, unknown>): void {
  const p = envelope.profile; if (!p || typeof p !== 'object') return;
  const book = (p as Record<string, unknown>).worldBoss; if (!book || typeof book !== 'object' || !Array.isArray((book as { weeks?: unknown }).weeks)) return;
  (book as { weeks: unknown[] }).weeks = (book as { weeks: unknown[] }).weeks.map(raw => {
    if (!raw || typeof raw !== 'object') return raw;
    const { damage, best, ...rest } = raw as Record<string, unknown>;
    // A week without attempts has no tally (v64 required 0 damage there; anything else stays invalid).
    return { ...rest, bosses: {}, ...(rest.attempts !== 0 || damage !== 0 || best !== 0 ? { legacy: { attempts: rest.attempts, damage, best } } : {}) };
  });
}
function idList(v: unknown, allowed: readonly string[]): string[] {
  if (!Array.isArray(v) || v.some(id => !allowed.includes(id)) || new Set(v).size !== v.length) throw new Error('Invalid run');
  return [...v as string[]];
}
// A run from an older version of this map cannot be replayed on the new board. Only what settling needs is
// validated, and the run comes home as withdrawn (no battle, no wipe).
class StaleRun extends Error { constructor(readonly run: ExpeditionState) { super('Stale run'); } }
function staleRun(s: Record<string, unknown>, map: MapDefinition, lookup: EncounterLookup): ExpeditionState {
  const roster = rosterOf(s.roster, lookup, map); const ids = [...roster.deployed, ...roster.reserve];
  const campXp = campXpOf(s.campXp, map); const clears = clearsOf(s.clears); const members = membersOf(s.members, map, ids, lookup, campLevel(map, campXp), true, clears); const r = obj(s.resources);
  if (!isInt(r.ore, 0, 999999) || !isInt(r.shard, 0, 99999) || !isInt(s.steps) || !isInt(s.wins)) throw new Error('Invalid run');
  const run = newExpedition(map, lookup, 0, { roster, members, campXp, ...(clears ? { clears } : {}) });
  const travel = (v: unknown) => Array.isArray(v) ? v.filter((id): id is string => typeof id === 'string' && ids.includes(id)) : undefined;
  const guests = travel(s.guests), recruited = travel(s.recruited);
  return { ...run, ...(guests?.length ? { guests } : {}), ...(recruited?.length ? { recruited } : {}), resources: { ore: r.ore, gold: isInt(r.gold, 0, 999999) ? r.gold : 0, ember: 0, shard: r.shard }, steps: s.steps, wins: s.wins, found: foundOf(s.found, map, lookup), spare: spareOf(s.spare, map, lookup),
    potions: potionsOf(s.potions, map.potions.carry), dust: isInt(s.dust, 0, 999999) ? s.dust : 0, tutorialDone: s.tutorialDone === true };
}
// 3C puzzle state, validated against the map's puzzles.
function puzzleState(s: Record<string, unknown>, map: MapDefinition): Pick<ExpeditionState, 'runes' | 'solved' | 'levers' | 'boulders' | 'secrets'> {
  const P = map.puzzles;
  const minePuzzles = map.mine ? [map.mine.cart.id, map.mine.beam.id] : [];
  const solved = idList(s.solved, [...P.runes, ...P.levers, ...P.boulders].map(x => x.id).concat(minePuzzles));
  const secrets = idList(s.secrets, P.secrets.map(x => x.id));
  const levers = idList(s.levers, P.levers.flatMap(l => l.levers.map((_, i) => `${l.id}:${i}`)));
  const runesRaw = obj(s.runes); const runes: Record<string, number> = {};
  for (const [id, n] of Object.entries(runesRaw)) {
    const r = P.runes.find(x => x.id === id);
    if (!r || solved.includes(id) || !isInt(n, 1, r.stones.length - 1)) throw new Error('Invalid puzzle');
    runes[id] = n;
  }
  const bRaw = obj(s.boulders); const boulders: Record<string, Point> = {};
  for (const [id, at] of Object.entries(bRaw)) {
    if (!P.boulders.some(x => x.id === id) || solved.includes(id)) throw new Error('Invalid puzzle');
    const p = point(at, map); if (tileAt(map, p)?.kind !== 'floor') throw new Error('Invalid puzzle');
    boulders[id] = p;
  }
  return { runes, solved, levers, boulders, secrets };
}
// v68 map 4: tide, lanterns and notes, only on a map that has them.
export const journalIds = (maps: readonly MapDefinition[]): string[] =>
  maps.flatMap(m => [...(m.notes ?? []).map(n => n.id), ...m.events.filter(e => e.kind === 'reflection').map(e => memoryNote(e.id))]);
function tideState(s: Record<string, unknown>, map: MapDefinition): Pick<ExpeditionState, 'tideWait' | 'shore' | 'boat' | 'lanterns' | 'notes'> {
  const out: Pick<ExpeditionState, 'tideWait' | 'shore' | 'boat' | 'lanterns' | 'notes'> = {};
  if ((s.tideWait !== undefined || s.shore !== undefined || s.boat !== undefined) && !map.tide) throw new Error('Invalid run');
  if (s.tideWait !== undefined) { if (!isInt(s.tideWait, 1, 999999)) throw new Error('Invalid run'); out.tideWait = s.tideWait; }
  if (s.boat !== undefined) { if (s.boat !== true || !map.story?.boat) throw new Error('Invalid run'); out.boat = true; }
  if (s.shore !== undefined) {
    const p = point(s.shore, map); const t = tileAt(map, p);
    const solved = Array.isArray(s.solved) ? s.solved as string[] : [];
    if (!t || t.kind === 'wall' || waterAt(map, p, solved) || !waterAt(map, point(s.position, map, true), solved)) throw new Error('Invalid run');
    out.shore = p;
  }
  if (s.lanterns !== undefined) { const l = idList(s.lanterns, (map.lanterns ?? []).map(x => x.id)); if (!l.length) throw new Error('Invalid run'); out.lanterns = l; }
  if (s.notes !== undefined) { const n = idList(s.notes, journalIds([map])); if (!n.length) throw new Error('Invalid run'); out.notes = n; }
  return out;
}
function mineState(s: Record<string, unknown>, version: number, map: MapDefinition): Pick<ExpeditionState, 'mine'> {
  if (map.mine && version < 69) throw new Error('Invalid mine save version');
  if (s.mine === undefined) {
    if (map.mine && Array.isArray(s.solved) && (s.solved.includes(map.mine.cart.id) || s.solved.includes(map.mine.beam.id))) throw new Error('Missing mine puzzle state');
    return {};
  }
  if (!map.mine) throw new Error('Invalid mine progress');
  const m = obj(s.mine);
  const r = obj(m.rescue);
  const ids = map.mine.workers.map(w => w.id);
  const following = idList(r.following, ids);
  const rescued = idList(r.rescued, ids);
  if (following.some(id => rescued.includes(id))) throw new Error('Invalid mine rescue');
  const cart = m.cart;
  const beam = m.beam;
  if (!Array.isArray(cart) || cart.length !== 3 || !cart.every(v => v === 'main' || v === 'siding')
    || !Array.isArray(beam) || beam.length !== 3 || !beam.every(v => ['up', 'right', 'down', 'left'].includes(v))) throw new Error('Invalid mine controls');
  const controls = { cart: [...cart] as NonNullable<ExpeditionState['mine']>['cart'], beam: [...beam] as NonNullable<ExpeditionState['mine']>['beam'] };
  const solved = Array.isArray(s.solved) ? s.solved : [];
  if ((solved.includes(map.mine.cart.id) && !traceMinecart(map.mine.cart, controls.cart).opensWall)
    || (solved.includes(map.mine.beam.id) !== traceMineBeam(map.mine.beam, map.rows, controls.beam).opensDoor)) throw new Error('Invalid mine puzzle state');
  const stories = idList(m.stories, (map.recruits ?? []).map(recruit => recruit.hero));
  const steps = s.steps as number;
  const expiration = m.crystalExpiresAt;
  if (expiration !== undefined && !isInt(expiration, mineCrystalDuration, steps + mineCrystalDuration)) throw new Error('Invalid mine light');
  return { mine: { rescue: { following, rescued }, ...controls, stories,
    ...(expiration === undefined ? {} : { crystalExpiresAt: expiration as number }),
  } };
}
function spareOf(v: unknown, map: MapDefinition, lookup: EncounterLookup): Item[] {
  if (!Array.isArray(v) || v.length > 99) throw new Error('Invalid spare');
  return v.map(i => itemOf(i, map, lookup));
}
// The company's own items on a run (worn or taken off on the map) are exactly what its members wore when they
// left the lobby, so the map bag can neither copy nor lose them.
const travelling = (run: ExpeditionState, id: string): boolean => !!run.guests?.includes(id) || !!run.recruited?.includes(id);
function ownItemsMatch(profile: Profile, run: ExpeditionState): boolean {
  const key = (items: Item[]) => items.map(i => JSON.stringify(i)).sort().join('|');
  const ids = rosterIds(run);
  const onRun = [...run.spare, ...ids.flatMap(id => Object.values(run.members[id]?.gear ?? {}) as Item[]).filter(i => i.uid > 0)];
  const home = ids.flatMap(id => Object.values(profile.members[id]?.gear ?? {}) as Item[]);
  return key(onRun) === key(home);
}
function foundOf(v: unknown, map: MapDefinition, lookup: EncounterLookup): Item[] {
  // Bonus rewards must not invalidate an otherwise valid run crossing the former 99-find boundary.
  if (!Array.isArray(v) || v.length > 9999) throw new Error('Invalid found');
  return v.map(i => itemOf(i, map, lookup, true));
}
// Rebuilds a run field by field. Battles are validated by replaying every command under
// the current rules; any mismatch rejects the save.
// P05-02: event choices keyed by event id, each one the event kind offers. A run's log is checked against its map
// (unknown ids reject it); the profile's flags against every map, and ids no map knows any more are dropped.
function choicesOf(v: unknown, events: readonly MapEventDefinition[], dropUnknown: boolean): Record<string, EventChoice> {
  const out: Record<string, EventChoice> = {};
  for (const [id, c] of Object.entries(obj(v))) {
    const ev = events.find(e => e.id === id);
    if (!ev) { if (dropUnknown) continue; throw new Error('Invalid choices'); }
    if (!EVENT_CHOICES[ev.kind].includes(c as EventChoice)) throw new Error('Invalid choices');
    out[id] = c as EventChoice;
  }
  return out;
}
function parseRun(v: unknown, version: number, map: MapDefinition, lookup: EncounterLookup): ExpeditionState {
  const s = obj(v);
  if (version === 1) Object.assign(s, { resources: { ore: 0, ember: 0, shard: 0 }, openedChests: [], restReady: true });
  if (version < 3) s.roster = { deployed: [...map.startingRoster], reserve: [] };
  if (version < 4) {
    const r = obj(s.roster); const ids = [...(r.deployed as unknown[] ?? []), ...(r.reserve as unknown[] ?? [])];
    s.members = Object.fromEntries(ids.map(id => [String(id), { stars: 1, shards: 0 }]));
  }
  if (version === 4) delete s.board;
  if (version < 9) Object.assign(s, { found: [], dry: 0 });
  if (version < 12) Object.assign(s, { potions: { salve: 0, tonic: 0, repel: 0 }, repel: 0 });
  if (version < 13) Object.assign(s, { elitesDefeated: [], eventsDone: [], dust: 0 });
  if (version < 14 && s.resources && typeof s.resources === 'object') (s.resources as Record<string, unknown>).gold ??= 0;
  if (version < 15) Object.assign(s, { runes: {}, solved: [], levers: [], boulders: {}, secrets: [] });
  if (version < 16) s.herbs = [];
  if (version < 20) s.spare = [];
  if (version < 19) Object.assign(s, { visited: s.camp && typeof s.camp === 'object' ? [`${(s.camp as Point).x},${(s.camp as Point).y}`] : [], respawns: {} });
  if (version < 45 && s.potions && typeof s.potions === 'object') (s.potions as Record<string, unknown>).calm ??= 0;
  if (s.mapId !== map.id) throw new Error('Map changed');
  if (s.mapVersion !== map.version) throw new StaleRun(staleRun(s, map, lookup));
  const cells = map.rows.length * map.rows[0]!.length;
  if (typeof s.revealed !== 'string' || s.revealed.length !== cells || /[^01]/.test(s.revealed)) throw new Error('Invalid fog');
  for (const key of ['tutorialDone', 'bossDefeated', 'completed', 'restReady'] as const) if (typeof s[key] !== 'boolean') throw new Error('Invalid flag');
  if (!isInt(s.seed, 0, 0xffffffff) || !isInt(s.rolls) || !isInt(s.steps) || !isInt(s.pressure, 0, 100) || !isInt(s.wins) || !isInt(s.defeats)) throw new Error('Invalid counters');
  const roster = rosterOf(s.roster, lookup, map);
  const ids = [...roster.deployed, ...roster.reserve];
  // P02: the run's reserve slots (missing = the legacy four) and fatigue points of brought members only.
  const reserveSlots = s.reserveSlots === undefined ? undefined : isInt(s.reserveSlots, Math.min(...map.company.reserveSlots), RESERVE_SLOTS) ? s.reserveSlots : badRun();
  if (roster.reserve.length > (reserveSlots ?? LEGACY_RESERVE)) badRun();
  let fatigue: Record<string, number> | undefined;
  if (s.fatigue !== undefined) {
    const f = obj(s.fatigue);
    if (!Object.keys(f).length || Object.entries(f).some(([id, n]) => !ids.includes(id) || !isInt(n, 1, map.camp.fatigue.cap))) badRun();
    fatigue = { ...f } as Record<string, number>;
  }
  const campXp = campXpOf(s.campXp, map);
  const clears = clearsOf(s.clears);
  const members = membersOf(s.members, map, ids, lookup, campLevel(map, campXp), true, clears); const party = { members, campXp };
  const hp = hpRecord(s.hp, lookup, map, ids, party);
  const r = obj(s.resources);
  if (Object.keys(r).length !== 4 || !isInt(r.ore, 0, RUN_CAP.ore) || !isInt(r.gold, 0, RUN_CAP.gold) || !isInt(r.ember, 0, RUN_CAP.ember) || !isInt(r.shard, 0, RUN_CAP.shard)) throw new Error('Invalid resources');
  const chestIds = map.chests.map(c => c.id);
  if (!Array.isArray(s.openedChests) || s.openedChests.some(id => !chestIds.includes(id)) || new Set(s.openedChests).size !== s.openedChests.length) throw new Error('Invalid chests');
  let battle: ActiveBattle | null = null;
  if (s.battle !== null) {
    const b = obj(s.battle); const data = typeof b.encounterId === 'string' ? lookup(b.encounterId) : undefined;
    if (!['tutorial', 'random', 'boss', 'elite', 'event'].includes(b.kind as string) || !data) throw new Error('Invalid battle');
    if(b.kind==='boss'&&(s.bossDefeated||data.id!==map.bossEncounterId))throw new Error('Invalid boss battle');
    const source = b.source;
    if (b.kind === 'elite' && !map.elites.some(e => e.id === source && e.encounterId === data.id && !(s.elitesDefeated as unknown[]).includes(e.id))) throw new Error('Invalid battle');
    if (b.kind === 'event' && !map.events.some(e => e.id === source && !(s.eventsDone as unknown[]).includes(e.id))) throw new Error('Invalid battle');
    if (!['elite', 'event'].includes(b.kind as string) && source !== undefined) throw new Error('Invalid battle');
    if (version < 35 && Array.isArray(b.commands) && b.commands.some(c => ['raider', 'brute'].includes(obj(c).targetId as string))) b.commands = [];
    if (version < 40 && Array.isArray(b.commands) && b.commands.some(c => obj(c).action === 'haste')) b.commands = [];
    // Keep replays whose actors still have identical scaling. Changed mage gear/talents or
    // magical attacks with different Attack/Magic bonuses restart from the original entry HP.
    if (version < 41 && Array.isArray(b.commands) && b.commands.some(c => {
      const cmd = obj(c), id = cmd.heroId;
      if (typeof id !== 'string' || !roster.deployed.includes(id)) return false;
      const h = memberDef(lookup, map, party, id);
      return id === 'weaver' && (!!members[id]?.gear?.weapon || !!members[id]?.talents?.c1)
        || MAGIC_DAMAGE_SKILLS.includes(cmd.action as ActionId) && (h?.skillBonus ?? 0) !== (h?.damageBonus ?? 0);
    })) b.commands = [];
    if (version < 42 && Array.isArray(b.commands) && (b.commands.some(c => AUDIT_ACTIONS.includes(obj(c).action as ActionId)) || s.hard === true && b.kind === 'boss')) b.commands = [];
    if (version < 46 && Array.isArray(b.commands) && b.commands.some(c => obj(c).action === 'revive')) b.commands = [];
    if (version < 48 && Array.isArray(b.commands) && b.commands.some(c => REWORKED_V48.includes(obj(c).action as ActionId))) b.commands = [];
    if (version < 49 && Array.isArray(b.commands) && b.commands.some(c => REWORKED_V49.includes(obj(c).action as ActionId))) b.commands = [];
    if (version < 50 && Array.isArray(b.commands) && b.commands.some(c => REWORKED_V50.includes(obj(c).action as ActionId))) b.commands = [];
    if (version < 51 && Array.isArray(b.commands) && b.commands.some(c => REWORKED_V51.includes(obj(c).action as ActionId))) b.commands = [];
    if (version < 52 && Array.isArray(b.commands) && b.commands.some(c => REWORKED_V52.includes(obj(c).action as ActionId))) b.commands = [];
    if (version < 53 && Array.isArray(b.commands) && b.commands.some(c => REWORKED_V53.includes(obj(c).action as ActionId))) b.commands = [];
    if (version < 54 && Array.isArray(b.commands) && b.commands.some(c => REWORKED_V54.includes(obj(c).action as ActionId))) b.commands = [];
    if (version < 55 && Array.isArray(b.commands) && b.commands.some(c => REWORKED_V55.includes(obj(c).action as ActionId))) b.commands = [];
    if (version < 57 && Array.isArray(b.commands) && b.commands.some(c => REWORKED_V57.includes(obj(c).action as ActionId))) b.commands = [];
    if (version < 58 && Array.isArray(b.commands) && b.commands.some(c => REWORKED_V58.includes(obj(c).action as ActionId))) b.commands = [];
    if (version < 73 && s.pet !== undefined && b.kind !== 'tutorial' && Array.isArray(b.commands) && b.commands.length) {
      const pet = runPetOf(s.pet, map);
      if (version < 72 || pet.level >= 5) b.commands = [];
    }
    if (!Array.isArray(b.commands) || b.commands.length > 5000) throw new Error('Invalid battle');
    const entry = hpRecord(b.entry, lookup, map, roster.deployed, party);
    // Validate against the encounter as fought by this run's deployed party (stars and camp level included).
    if (entryReason(withParty(data, roster.deployed.map(id => memberDef(lookup, map, party, id)!)), { hp: entry })) throw new Error('Invalid entry');
    if (b.level !== undefined && !isInt(b.level, 1, 99)) throw new Error('Invalid battle');
    if (b.percent !== undefined && !isInt(b.percent, 1, 1000)) throw new Error('Invalid battle');
    const lanes = b.lanes === undefined ? undefined : lanesOf(b.lanes, id => roster.deployed.includes(id));
    battle = { kind: b.kind as ActiveBattle['kind'], encounterId: data.id, entry, commands: b.commands.map(command), ...(b.level !== undefined ? { level: b.level as number } : {}), ...(b.percent !== undefined ? { percent: b.percent as number } : {}), ...(typeof source === 'string' ? { source } : {}), ...(lanes ? { lanes } : {}) };
  }
  // Story recruits (v30): guests and this run's recruits are roster members from this map's recruit list, never both.
  // v38: prologue-only guests travel too, and starter picks (`map.draft`) are recruited.
  const recruitIds = (v: unknown, extra: readonly string[]): string[] | undefined => {
    if (v === undefined) return undefined;
    const allowed = [...(map.recruits ?? []).map(r => r.hero), ...extra].filter(id => [...roster.deployed, ...roster.reserve].includes(id));
    return idList(v, allowed);
  };
  const guests = recruitIds(s.guests, map.prologueGuests ?? []), recruited = recruitIds(s.recruited, map.draft?.pool ?? []);
  // v38: recruits on their way are this map's recruits who are not on the roster.
  let arrivals: string[] | undefined;
  if (s.arrivals !== undefined) {
    arrivals = idList(s.arrivals, (map.recruits ?? []).filter(r => r.at !== 'prologue' && !ids.includes(r.hero)).map(r => r.hero));
    if (!arrivals.length) throw new Error('Invalid run');
  }
  if (s.hard !== undefined && s.hard !== true) throw new Error('Invalid run');
  // Skill tomes (v37): only a map that drops them carries them.
  if ((s.tomes !== undefined || s.riftCore !== undefined || s.tomeWins !== undefined) && !map.tomes) throw new Error('Invalid run');
  if ((s.riftCore !== undefined && !isInt(s.riftCore, 1, RUN_CAP.riftCore)) || (s.tomeWins !== undefined && !isInt(s.tomeWins, 1, RUN_CAP.tomeWins))) throw new Error('Invalid run');
  const runTomes = s.tomes === undefined ? undefined : tomesOf(s.tomes);
  if (guests && recruited && guests.some(id => recruited.includes(id))) throw new Error('Invalid run');
  // v38: a starter recruitment in progress; its offers must be the ones this state deals.
  const d = s.draft === undefined ? undefined : obj(s.draft);
  // OD-59 (v67): a draft saved before v67, or one marked `legacy`, keeps the three-offer choice.
  const legacyDraft = !!d && (version < 67 || d.legacy === true);
  if (d && (!map.draft || Object.keys(d).length !== (d.legacy === undefined ? 2 : 3) || (d.legacy !== undefined && d.legacy !== true) || !isInt(d.left, 1, map.draft.picks) || battle)) throw new Error('Invalid run');
  const state: ExpeditionState = {
    ...(guests ? { guests } : {}), ...(recruited ? { recruited } : {}), ...(arrivals ? { arrivals } : {}), ...(s.hard === true ? { hard: true as const } : {}),
    ...(runTomes ? { tomes: runTomes } : {}), ...(s.riftCore !== undefined ? { riftCore: s.riftCore as number } : {}), ...(s.tomeWins !== undefined ? { tomeWins: s.tomeWins as number } : {}),
    ...(s.bossLoot===undefined?{}:{bossLoot:bossPlanOf(s.bossLoot,map)}),
    ...(reserveSlots !== undefined ? { reserveSlots } : {}), ...(fatigue ? { fatigue } : {}), ...(clears ? { clears } : {}),
    ...(s.choices !== undefined ? { choices: choicesOf(s.choices, map.events, false) } : {}),
    ...(s.pet !== undefined ? { pet: runPetOf(s.pet, map) } : {}),
    ...(s.sold !== undefined ? { sold: isInt(s.sold, 1, map.eventRules.oreTrade.limit) && map.events.some(e => e.kind === 'ore-merchant') ? s.sold : badRun() } : {}),
    ...(s.downed !== undefined ? { downed: isInt(s.downed, 1, RUN_CAP.downed) ? s.downed : badRun() } : {}),
    ...(s.day !== undefined ? { day: isInt(s.day, 0, MAX_BOARD_DAY) ? s.day : badRun() } : {}),
    ...(s.hunt===undefined?{}:{hunt:huntPlan(s.hunt,map,lookup)}),
    mapId: map.id, mapVersion: map.version, seed: s.seed as number, rolls: s.rolls as number, position: point(s.position, map, true),
    steps: s.steps as number, pressure: s.pressure as number, revealed: s.revealed, roster, members, hp, campXp,
    camp: s.camp === null ? null : point(s.camp, map),
    resources: { ore: r.ore as number, gold: r.gold as number, ember: r.ember as number, shard: r.shard as number }, openedChests: [...s.openedChests as string[]], restReady: s.restReady as boolean,
    ...(s.restWins !== undefined ? { restWins: !s.restReady && isInt(s.restWins, 1, map.camp.relightWins - 1) ? s.restWins : badRun() } : {}),
    tutorialDone: s.tutorialDone as boolean, bossDefeated: s.bossDefeated as boolean,
    completed: s.completed as boolean, wins: s.wins as number, defeats: s.defeats as number, battle,
    found: foundOf(s.found, map, lookup), spare: spareOf(s.spare, map, lookup), dry: isInt(s.dry, 0, map.equipment.pity) ? s.dry : badRun(),
    potions: potionsOf(s.potions, map.potions.carry), repel: isInt(s.repel, 0, map.potions.repelSteps) ? s.repel : badRun(),
    elitesDefeated: idList(s.elitesDefeated, map.elites.map(e => e.id)), eventsDone: idList(s.eventsDone, map.events.map(e => e.id)),
    dust: isInt(s.dust, 0, RUN_CAP.dust) ? s.dust : badRun(),
    ...puzzleState(s, map), herbs: idList(s.herbs, map.herbs.map(h => h.id)),
    visited: idList(s.visited, findTiles(map, 'camp').map(c => `${c.x},${c.y}`)), respawns: respawnsOf(s.respawns, map),
    ...tideState(s, map), ...mineState(s, version, map),
  };
  // Standing on a wall is only possible in an opened doorway or a secret passage; never inside a boulder or an open pit.
  if (tileAt(map, state.position)?.kind === 'wall' && !passableWall(state, map, state.position)) throw new Error('Invalid position');
  if (boulderAt(state, map, state.position) || openPit(state, map, state.position)) throw new Error('Invalid position');
  if (state.camp && tileAt(map, state.camp)?.kind !== 'camp') throw new Error('Invalid camp');
  if (d) {
    state.draft = { left: d.left as number, offers: [], ...(legacyDraft ? { legacy: true as const } : {}) }; state.draft.offers = draftOffers(state, map, legacyDraft);
    if (JSON.stringify(state.draft.offers) !== JSON.stringify(d.offers) || !state.draft.offers.length) throw new Error('Invalid run');
  }
  // v34 commands that no longer replay against the four-slot encounters restart the battle from its entry.
  if (version < 35 && battle?.commands.length) try { battleState(state, map, lookup); } catch { battle.commands = []; }
  // A battle can end on enemy opening turns before any command; apply it now.
  if (battle && battleState(state, map, lookup)!.outcome !== 'active') return finishBattle(state, map, lookup).state;
  return state;
}
function parseProfile(v: unknown, version: number, map: MapDefinition, lookup: EncounterLookup, maps: readonly MapDefinition[]): Profile {
  const p = obj(v);
  if (!isInt(p.seed, 0, 0xffffffff) || !isInt(p.returns) || !isInt(p.expeditions) || !isInt(p.completes) || typeof p.tutorialDone !== 'boolean') throw new Error('Invalid profile');
  const levels=map.equipment.forge.itemLevel, caps=[levels.baseCap,...levels.unlocks.map(u=>u.cap),...levels.clears.map(c=>c.cap)];
  if(version<23)p.forgeLevel=p.completes>0?Math.max(...caps):levels.baseCap;
  if(!caps.includes(p.forgeLevel as number))throw new Error('Invalid forge level');
  if(version<24){p.storageTier=0;p.overflow=[];}
  if(!isInt(p.storageTier,0,map.equipment.storage.costs.length)||!Array.isArray(p.overflow))throw new Error('Invalid storage');
  const overflow=p.overflow.map(i=>itemOf(i,map,lookup));
  if(version<25)p.hunt={pity:{}};
  const hunt=huntProfile(p.hunt,map,lookup);
  const company = p.company;
  // P01: any set of unique catalog IDs (no company cap).
  if (!Array.isArray(company) || !company.length || new Set(company).size !== company.length
    || company.some(id => typeof id !== 'string' || !heroDef(lookup, map, id))) throw new Error('Invalid company');
  // Snapshot only the legacy catalog in its original order. A new profile has no snapshot;
  // explicit refresh/return removes it, allowing newly added members onto the next board.
  const legacyPool = heroCatalog(lookup, map).map(h => h.id).filter(id => !BATCH_ONE_IDS.includes(id) && !P03_IDS.includes(id));
  if (version < 43 && p.boardPool === undefined) p.boardPool = legacyPool;
  const boardPool = p.boardPool;
  if (boardPool !== undefined && (!Array.isArray(boardPool) || boardPool.length !== legacyPool.length
    || boardPool.some((id, i) => id !== legacyPool[i]))) throw new Error('Invalid board pool');
  if (version < 47 && p.boardFeatured === undefined) p.boardFeatured = (map.company.featured ?? []).filter(id => !P03_IDS.includes(id));
  const boardFeatured = p.boardFeatured;
  if (boardFeatured !== undefined && (!Array.isArray(boardFeatured) || new Set(boardFeatured).size !== boardFeatured.length
    || boardFeatured.some(id => typeof id !== 'string' || !heroDef(lookup, map, id)))) throw new Error('Invalid board lineup');
  const cycle = p.hireBoardCycle === undefined || version < 74 ? undefined : obj(p.hireBoardCycle);
  if (cycle && (Object.keys(cycle).some(k => k !== 'day' && k !== 'legacyReturns') || !isInt(cycle.day, 0, MAX_BOARD_DAY)
    || (cycle.legacyReturns !== undefined && !isInt(cycle.legacyReturns, 0, p.returns as number)))) throw new Error('Invalid hiring board cycle');
  const hireBoardCycle = cycle ? { day: cycle.day as number, ...(cycle.legacyReturns === undefined ? {} : { legacyReturns: cycle.legacyReturns as number }) } : undefined;
  const party = rosterOf(p.party, lookup, map);
  if ([...party.deployed, ...party.reserve].some(id => !company.includes(id))) throw new Error('Invalid party');
  if(hunt.target&&!company.includes(hunt.target))throw new Error('Unowned hunt target');
  const presets = p.presets === undefined ? undefined : presetsOf(p.presets, company as string[]);
  const campXp = campXpOf(p.campXp, map);
  const members = membersOf(p.members, map, company as string[], lookup, campLevel(map, campXp), false,
    (version < 28 ? legacyCleared(p.tutorialDone === true, (p.completes as number) > 0, map, maps) : clearedList(p.cleared, maps)).length);
  // The archive (P01) holds bench members only.
  const archived = p.archived === undefined ? undefined : idList(p.archived, (company as string[]).filter(id => ![...party.deployed, ...party.reserve].includes(id)));
  if (archived && !archived.length) throw new Error('Invalid archive');
  const bank = obj(p.bank); if (version < 9) bank.dust = 0; if (version < 14 && bank.gold === undefined) bank.gold = map.company.hireCost;
  if (Object.keys(bank).length !== 4 || !isInt(bank.gold, 0, BANK_CAP.gold) || !isInt(bank.ore, 0, BANK_CAP.ore) || !isInt(bank.shard, 0, BANK_CAP.shard) || !isInt(bank.dust, 0, BANK_CAP.dust)) throw new Error('Invalid bank');
  if (version < 9) Object.assign(p, { items: [], nextItem: 1 });
  if (version < 11) p.forge = 0;
  if (version < 12) p.potions = { salve: 0, tonic: 0, repel: 0 };
  if (version < 45 && p.potions && typeof p.potions === 'object') (p.potions as Record<string, unknown>).calm ??= 0;
  if (version < 16) p.quests = {};
  if (version < 17) Object.assign(p, { shop: {}, refreshes: 0 });
  if (version < 18) p.smelted = 0;
  if (!isInt(p.smelted, 0, Number.MAX_SAFE_INTEGER)) throw new Error('Invalid forge');
  const shop = shopOf(p.shop, map);
  if (!isInt(p.refreshes, 0, map.shop.refreshCosts.length)) throw new Error('Invalid board');
  const quests = questsOf(p.quests, map);
  if (!isInt(p.forge)) throw new Error('Invalid forge');
  if (!isInt(p.nextItem, 1) || !Array.isArray(p.items) || p.items.length > storageCap({storageTier:p.storageTier as number},map)) throw new Error('Invalid items');
  const items = p.items.map(i => itemOf(i, map, lookup));
  const uids = [...items,...overflow, ...Object.values(members).flatMap(m => Object.values(m.gear ?? {}))].map(i => i!.uid);
  if (new Set(uids).size !== uids.length || uids.some(u => u >= (p.nextItem as number))) throw new Error('Invalid items');
  if (!Array.isArray(p.taken) || new Set(p.taken).size !== p.taken.length || p.taken.some(i => !isInt(i, 0, boardOfferCount(map, lookup, boardPool !== undefined, boardFeatured as string[] | undefined) - 1))) throw new Error('Invalid board');
  let last: Profile['last'] = null;
  if (p.last !== null) {
    const l = obj(p.last);
    if (version < 9) Object.assign(l, { items: 0, salvaged: 0 });
    if (version < 14 && l.gold === undefined) l.gold = 0;
    if (!['complete', 'withdrawn', 'wiped'].includes(l.outcome as string) || !isInt(l.ore) || !isInt(l.gold) || !isInt(l.shard) || !isInt(l.steps) || !isInt(l.wins) || !isInt(l.items) || !isInt(l.salvaged)) throw new Error('Invalid result');
    if (l.tomes !== undefined && !isInt(l.tomes, 1, 99999)) throw new Error('Invalid result');
    const allEvents = maps.flatMap(m => m.events.map(e => e.id));
    const events = l.events === undefined ? undefined : Array.isArray(l.events) && l.events.every(id => typeof id === 'string') && new Set(l.events).size === l.events.length
      ? (l.events as string[]).filter(id => allEvents.includes(id)) : badProfile();
    if (l.story !== undefined && (typeof l.story !== 'string' || !maps.some(m => m.id === l.story && (m.quest.optional || m.story)))) throw new Error('Invalid result');
    last = { outcome: l.outcome as RunOutcome, ore: l.ore, gold: l.gold as number, shard: l.shard, steps: l.steps, wins: l.wins, items: l.items, salvaged: l.salvaged, ...(l.tomes !== undefined ? { tomes: l.tomes as number } : {}),
      ...(events?.length ? { events } : {}), ...(l.story !== undefined ? { story: l.story as string } : {}) };
  }
  let commander: Profile['commander'] = null;
  if (p.commander !== null && p.commander !== undefined) {
    const c = obj(p.commander);
    if (version < 29 && typeof c.name === 'string' && c.camp === undefined) c.camp = defaultCamp(c.name);
    if (Object.keys(c).length !== 4 || typeof c.name !== 'string' || typeof c.crest !== 'string' || typeof c.color !== 'string' || typeof c.camp !== 'string') throw new Error('Invalid commander');
    commander = { name: c.name, crest: c.crest, color: c.color, camp: c.camp };
    if (commanderReason(commander)) throw new Error('Invalid commander');
  } else if (p.commander === undefined && version >= 6) throw new Error('Invalid commander');
  const cleared = version < 28 ? legacyCleared(p.tutorialDone === true, (p.completes as number) > 0, map, maps) : clearedList(p.cleared, maps);
  const bossLoot=bossProfileOf(p.bossLoot,map,maps);
  if (p.veteran !== undefined && p.veteran !== true) throw new Error('Invalid profile');
  let guides: Profile['guides'];
  if (p.guides !== undefined) {
    const g = obj(p.guides); const ids = map.guides.map(x => x.id);
    if (Object.entries(g).some(([id, v]) => !ids.includes(id) || (v !== 'claimed' && v !== 'skipped'))) throw new Error('Invalid guides');
    guides = { ...g } as Profile['guides'];
  }
  const veteran = p.veteran === true || (version < 31 && p.tutorialDone === true);
  const tomes = p.tomes === undefined ? undefined : tomesOf(p.tomes); const riftCore = p.riftCore === undefined ? undefined : isInt(p.riftCore, 0, RIFT_CORE_CAP) ? p.riftCore : badProfile();
  const clearedHard = p.clearedHard === undefined ? undefined : clearedList(p.clearedHard, maps);
  // P04-02 (OD-22): story recruits already met or paid once (company members only, no repeats).
  const storyShards = p.storyShards === undefined ? undefined : idList(p.storyShards, company as string[]);
  const treeReset = p.treeReset === undefined ? undefined : idList(p.treeReset, company as string[]);
  // P05-02 (v61): story flags and paid optional quests (known optional-quest maps only, no repeats).
  const choices = p.choices === undefined ? undefined : choicesOf(p.choices, maps.flatMap(m => m.events), true);
  const storyQuests = p.storyQuests === undefined ? undefined : idList(p.storyQuests, maps.filter(m => m.quest.optional || m.story).map(m => m.id));
  // v68: the camp journal (lost notes and gazed memories of every map, no repeats).
  const notes = p.notes === undefined ? undefined : idList(p.notes, journalIds(maps));
  if (clearedHard?.some(id => !cleared.includes(id))) throw new Error('Invalid profile');
  const sweep = p.sweep === undefined ? undefined : sweepOf(p.sweep, map, maps, cleared);
  const board = p.board === undefined ? undefined : boardOf(p.board, map, maps);
  const worldBoss = p.worldBoss === undefined ? undefined : worldBossOf(p.worldBoss, map);
  const bossShards = p.bossShards === undefined ? undefined : bossShardsOf(p.bossShards, map);
  const gacha = p.gacha === undefined ? undefined : gachaOf(p.gacha, map, company as string[]);
  // v71 (PET-1): the pet book; an older save gets the eggs its first clears of egg maps would have paid.
  const pets = p.pets === undefined ? (version < 71 ? migratedPets(cleared, map) : undefined) : petsOf(p.pets, map, cleared);
  // v75 (PET-HOME H3): the pet home; missing = the starter room.
  const home = p.home === undefined ? undefined : homeStateOf(p.home, map, pets);
  // v77 (TOWER-1): the tower book's shape; its battle is replayed once the whole profile is known (`checkTower`).
  const tower = p.tower === undefined ? undefined : towerOf(p.tower, map, company as string[]);
  // v44 → v45 (P02): the fifth field slot is filled from the reserve, and a reserve above the chapter's slots steps into
  // the field first (there is always room: four deployed at most before v45). Nobody leaves the team.
  const slots = reserveSlots({ cleared, ...(veteran ? { veteran: true as const } : {}) }, map);
  if (version < 45) while (party.reserve.length && party.deployed.length < PARTY_SLOTS) party.deployed.push(party.reserve.shift()!);
  if (party.reserve.length > slots) throw new Error('Invalid party');
  return {...(presets ? { presets } : {}),...(archived ? { archived } : {}),campXp,...(hireBoardCycle ? { hireBoardCycle } : {}),...(boardPool ? { boardPool: [...boardPool as string[]] } : {}),...(boardFeatured ? { boardFeatured: [...boardFeatured as string[]] } : {}),...(tomes ? { tomes } : {}),...(riftCore !== undefined ? { riftCore } : {}),...(clearedHard ? { clearedHard } : {}),...(guides ? { guides } : {}),...(veteran ? { veteran: true as const } : {}),bossLoot,hunt,overflow,storageTier:p.storageTier as number, forgeLevel:p.forgeLevel as number, seed: p.seed, returns: p.returns, tutorialDone: p.tutorialDone, commander, company: [...company as string[]], members, party, cleared,
    ...(storyShards ? { storyShards } : {}), ...(treeReset?.length ? { treeReset } : {}),
    ...(choices && Object.keys(choices).length ? { choices } : {}), ...(storyQuests?.length ? { storyQuests } : {}), ...(notes?.length ? { notes } : {}), ...(sweep ? { sweep } : {}), ...(board ? { board } : {}), ...(worldBoss ? { worldBoss } : {}), ...(bossShards ? { bossShards } : {}), ...(gacha ? { gacha } : {}), ...(pets ? { pets } : {}), ...(home ? { home } : {}), ...(tower ? { tower } : {}),
    bank: { ore: bank.ore as number, gold: bank.gold as number, shard: bank.shard as number, dust: bank.dust as number }, items, nextItem: p.nextItem as number, forge: p.forge as number, potions: potionsOf(p.potions, POTION_CAP), quests, shop, refreshes: p.refreshes as number, smelted: p.smelted as number, taken: [...p.taken as number[]], expeditions: p.expeditions, completes: p.completes, last };
}
// Optional elite returns (4C): known optional elites only, 1..99 each.
function respawnsOf(v: unknown, map: MapDefinition): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [id, n] of Object.entries(obj(v))) {
    if (!map.elites.some(e => e.id === id && !e.forced && !e.mini) || !isInt(n, 1, RUN_CAP.respawns)) throw new Error('Invalid run');
    out[id] = n;
  }
  return out;
}
// Market purchases this return (4A): known items only, within each limit.
function shopOf(v: unknown, map: MapDefinition): Profile['shop'] {
  const out: Profile['shop'] = {};
  for (const [id, n] of Object.entries(obj(v))) {
    const def = map.shop.items[id as ShopItemId];
    if (!def || !(SHOP_ITEMS as readonly string[]).includes(id) || !isInt(n, 1, def.limit)) throw new Error('Invalid shop');
    out[id as ShopItemId] = n;
  }
  return out;
}
// Side-quest progress: known quests only, progress within the target, claimed only when complete.
function questsOf(v: unknown, map: MapDefinition): Profile['quests'] {
  const out: Profile['quests'] = {};
  for (const [id, raw] of Object.entries(obj(v))) {
    const q = map.sideQuests.find(s => s.id === id); const e = obj(raw);
    if (!q || Object.keys(e).length !== 2 || !isInt(e.progress, 0, q.target) || typeof e.claimed !== 'boolean' || (e.claimed && e.progress !== q.target)) throw new Error('Invalid quests');
    out[id] = { progress: e.progress, claimed: e.claimed };
  }
  return out;
}
// A run that already reached the goal or lost every brought member is settled on load.
function settleFinished(game: Game, map: MapDefinition): Game {
  const run = game.run; if (!run) return game;
  if (run.completed) return { profile: settle(game.profile, run, 'complete', map), run: null };
  if (!run.battle && rosterIds(run).every(id => run.hp[id] === 0)) return { profile: settle(game.profile, run, 'wiped', map), run: null };
  return game;
}
// v20 → v21: rewrites every item in the envelope (bag, worn, found, spare) to the stats-design affix pools.
function migrateItems(v: unknown, map: MapDefinition): void {
  if (Array.isArray(v)) { v.forEach(x => migrateItems(x, map)); return; }
  if (!v || typeof v !== 'object') return;
  const o = v as Record<string, unknown>;
  if (typeof o.slot === 'string' && Array.isArray(o.affixes) && (GEAR_SLOTS as readonly string[]).includes(o.slot)) {
    const pool = affixPool(map.equipment, o.slot as GearSlot, typeof o.hero === 'string' ? o.hero : undefined); const out: string[] = [];
    for (const a of o.affixes as unknown[]) {
      const named = a === 'skill' || a === 'heal' ? 'support' : a;
      out.push(typeof named === 'string' && pool.includes(named as GearStat) && !out.includes(named) ? named : pool.find(p => !out.includes(p) && !(o.affixes as unknown[]).includes(p)) ?? pool.find(p => !out.includes(p)) ?? String(named));
    }
    o.affixes = out; return;
  }
  for (const x of Object.values(o)) migrateItems(x, map);
}
// Only mage weapon Attack affixes change their meaning. Preserve uid, rolls, forge investments,
// locks and every other field, across profile/run/storage/overflow/equipped copies.
function migrateMagicWeapons(v: unknown): void {
  if (Array.isArray(v)) { v.forEach(migrateMagicWeapons); return; }
  if (!v || typeof v !== 'object') return;
  const o = v as Record<string, unknown>;
  if (o.slot === 'weapon' && o.hero === 'weaver' && Array.isArray(o.affixes)) {
    o.affixes = o.affixes.map(a => a === 'attack' ? 'support' : a); return;
  }
  Object.values(o).forEach(migrateMagicWeapons);
}
// Companies saved before the chapters: the maps before `map` (the frontier) count as cleared once the prologue is
// done, and the frontier itself once an expedition was completed.
function legacyCleared(tutorialDone: boolean, completed: boolean, map: MapDefinition, maps: readonly MapDefinition[]): string[] {
  const at = maps.findIndex(m => m.id === map.id);
  return [...(tutorialDone ? maps.slice(0, Math.max(0, at)).map(m => m.id) : []), ...(completed ? [map.id] : [])];
}
// v34 (A6): refund small-tree ranks of classes that now have a big tree and grant the nodes their stars unlocked.
// A run whose member's ranks were refunded is marked stale so it settles home instead of replaying a changed hero.
// v37 does the same for the release A classes only (`ids`).
function migrateTrees(envelope: Record<string, unknown>, maps: readonly MapDefinition[], ids?: readonly string[]): void {
  const tree = (id: string) => ids && !ids.includes(id) ? undefined : maps.map(m => m.talents[id]).find(t => isBigTree(t));
  const fix = (members: unknown): boolean => {
    let refunded = false;
    for (const [id, raw] of Object.entries(members && typeof members === 'object' ? members as Record<string, Record<string, unknown>> : {})) {
      const t = tree(id); if (!t || !raw || typeof raw !== 'object') continue;
      if ('talents' in raw) { delete raw.talents; refunded = true; }
      const stars = typeof raw.stars === 'number' ? raw.stars : 1;
      const grants = t.filter(n => n.legacyStars !== undefined && stars >= n.legacyStars).map(n => n.id);
      if (grants.length) raw.grants = grants;
    }
    return refunded;
  };
  const p = envelope.profile as Record<string, unknown> | undefined; if (p && typeof p === 'object') fix(p.members);
  const r = envelope.run as Record<string, unknown> | null | undefined;
  if (r && typeof r === 'object' && fix(r.members)) r.mapVersion = -1;
}
// C11 changes these trees only. Preserve grants and tome investments; unspent points are derived from level/stars.
export const AUDIT_ACTIONS: readonly ActionId[] = ['bulwark', 'rouse', 'rally', 'sweep', 'dispel', 'sigil', 'bless', 'hold', 'halt', 'warcry', 'disengage', 'hinder', 'backstab', 'decoy', 'disarm', 'slam', 'quake', 'guardstone', 'tremor', 'dread', 'note', 'finale'];
export const AUDIT_TREES = ['guardian', 'tracer', 'weaver', 'healer', 'garran', 'mira', 'sefa', 'brann', 'lio'];
function refundAuditTrees(envelope: Record<string, unknown>, maps: readonly MapDefinition[]): void {
  for (const key of ['profile', 'run']) {
    const part = envelope[key] as Record<string, unknown> | null;
    if (!part || typeof part !== 'object') continue;
    const members = part.members as Record<string, Record<string, unknown>> | undefined;
    if (!members || typeof members !== 'object') continue;
    let changed = false;
    for (const id of AUDIT_TREES) if (members[id]?.talents && typeof members[id]!.talents === 'object' && Object.keys(members[id]!.talents as object).length) {
      const m = members[id]!;
      const map = maps.find(m => m.talents[id]);
      if (!map || !talentsValid(map, id, (m.level as number) ?? 1, m.talents as Talents, LEGACY_STAR_POINTS, m.grants as string[] | undefined)) throw new Error('Invalid talents');
      delete m.talents; delete m.loadout; changed = true;
    }
    // A changed run is settled home; a run without spent changed trees can restart its battle from its recorded entry.
    if (key === 'run' && changed) part.mapVersion = -1;
  }
}
// v43 → v44 (P01): members' own levels become one camp EXP, taken from the most advanced owned member (its total EXP:
// the levels it climbed plus the EXP it had towards the next one, kept even at the cap) and never summed. A run's members
// are the newer copies; guests and recruits still on their way are not owned and do not count; this run's recruits
// join for good when it settles, so they do. A run in progress carries on at the camp level; a battle in progress whose
// deployed members change level restarts from its recorded entry HP (its commands were chosen at each member's own level
// and are not replayed with the new one), as v35/v40–v42 did.
interface LegacyCamp { campXp: number; best?: string; battle: boolean }
function migrateCampLevels(envelope: Record<string, unknown>, map: MapDefinition): LegacyCamp {
  const total = (raw: unknown): number => {
    const m = obj(raw); if (('level' in m) !== ('exp' in m)) throw new Error('Invalid members');
    if (!('level' in m)) return 0;
    if (!isInt(m.level, 1, map.progression.levelCap) || !isInt(m.exp, 0, expToNext(map, m.level) - 1)) throw new Error('Invalid members');
    return levelXp(map, m.level) + m.exp;
  };
  // Members are missing before v3 (the starting roster at Lv1).
  const each = (members: unknown): [string, unknown][] => members && typeof members === 'object' ? Object.entries(members) : [];
  const strip = (members: unknown): void => { for (const [, m] of each(members)) { const x = obj(m); delete x.level; delete x.exp; } };
  const p = envelope.profile && typeof envelope.profile === 'object' ? envelope.profile as Record<string, unknown> : undefined;
  const r = (envelope.run ?? envelope.state) as Record<string, unknown> | null | undefined; const run = r && typeof r === 'object' ? r : undefined;
  const owned = new Set<string>(p && Array.isArray(p.company) ? p.company as string[] : []);
  const joining = run && Array.isArray(run.recruited) ? run.recruited as string[] : [];
  const candidates: [string, unknown][] = [...p ? each(p.members) : [],
    ...run ? each(run.members).filter(([id]) => !p || owned.has(id) || joining.includes(id)) : []];
  let campXp = 0, best: string | undefined;
  for (const [id, m] of candidates) { const xp = total(m); if (xp > campXp) { campXp = xp; best = id; } }
  if (p) { strip(p.members); p.campXp = campXp; }
  let battle = false;
  if (run) {
    // Members already at the camp level fight exactly as before; only a deployed member whose level changes restarts it.
    const level = campLevel(map, campXp); const deployed = run.roster && typeof run.roster === 'object' && Array.isArray((run.roster as Record<string, unknown>).deployed) ? (run.roster as { deployed: unknown[] }).deployed : [];
    const changed = each(run.members).some(([id, m]) => deployed.includes(id) && ((obj(m).level as number | undefined) ?? 1) !== level);
    strip(run.members); run.campXp = campXp;
    if (run.arrivals && typeof run.arrivals === 'object' && !Array.isArray(run.arrivals)) run.arrivals = Object.keys(run.arrivals);
    if (run.draft && typeof run.draft === 'object') delete (run.draft as Record<string, unknown>).level;
    const b = run.battle && typeof run.battle === 'object' ? run.battle as Record<string, unknown> : undefined;
    if (b && changed && Array.isArray(b.commands) && b.commands.length) { b.commands = []; battle = true; }
  }
  return { campXp, ...(best ? { best } : {}), battle };
}
// `map` is the home map (the frontier); `maps` lists every map a run may have been started on.
// P04-02: a game kept by the server before v59 (a Durable Object stores the game itself, without a save envelope) is
// converted the same way when it is read; a current game comes back unchanged.
export function upgradeStoredGame<T>(game: T, maps: readonly MapDefinition[]): T {
  if (!game || typeof game !== 'object') return game;
  const g = game as Record<string, unknown>; const bank = obj(g.profile ?? {}).bank;
  const seals = !!bank && typeof bank === 'object' && 'seal' in bank;
  const copy = structuredClone(g); if (seals) migrateShards(copy, maps);
  // P04-03: the tree-point switch is safe to repeat (it only resets a tree that is over the allowance).
  const trees = !!maps[0] && migrateTreePoints(copy, maps[0], maps);
  // OD-66: a stored battle with communion or shared wound aimed at a foe predates the saint rework.
  const before = JSON.stringify(obj(obj(copy.run ?? {}).battle ?? {}).commands ?? null); restartSaintBattles(copy);
  const saints = JSON.stringify(obj(obj(copy.run ?? {}).battle ?? {}).commands ?? null) !== before;
  return seals || trees || saints ? copy as T : game;
}
// v59 → v60 (P04-03): tree points leave stars. Runs before validation, and again on every stored server game. A member
// over the new allowance gets the whole tree back; a run in progress keeps what it had spent until it returns (its
// `clears` covers it), and settling applies the same reset then.
function migrateTreePoints(envelope: Record<string, unknown>, map: MapDefinition, maps: readonly MapDefinition[], legacyClears?: number): boolean {
  if (envelope.profile === null || typeof envelope.profile !== 'object') return false;
  const p = obj(envelope.profile); let changed = false;
  const known = new Set(maps.map(m => m.id));
  const clears = legacyClears ?? (Array.isArray(p.cleared) ? new Set((p.cleared as unknown[]).filter(id => typeof id === 'string' && known.has(id))).size : 0);
  const levelOfXp = (v: unknown) => isInt(v, 0, maxCampXp(map)) ? campLevel(map, v) : 1;
  const spent = (m: Record<string, unknown>) => m.talents && typeof m.talents === 'object' ? Object.values(m.talents as object).reduce<number>((a, b) => a + (typeof b === 'number' ? b : 0), 0) : 0;
  const members = (v: unknown): Record<string, unknown>[] => v && typeof v === 'object' ? Object.values(v).filter((m): m is Record<string, unknown> => !!m && typeof m === 'object') : [];
  const points = talentPoints(map, levelOfXp(p.campXp), clears); const reset: string[] = [];
  if (p.members && typeof p.members === 'object') for (const [id, m] of Object.entries(p.members as Record<string, unknown>)) {
    if (!m || typeof m !== 'object' || spent(obj(m)) <= points) continue;
    delete obj(m).talents; delete obj(m).loadout; reset.push(id);
  }
  if (reset.length) { p.treeReset = [...new Set([...(Array.isArray(p.treeReset) ? p.treeReset as string[] : []), ...reset])]; changed = true; }
  if (envelope.run && typeof envelope.run === 'object') {
    const run = obj(envelope.run);
    if (run.clears === undefined) {
      const base = talentPoints(map, levelOfXp(run.campXp), 0), per = Math.max(1, map.progression.treePointsPerClear);
      const need = Math.max(clears, ...members(run.members).map(m => Math.ceil((spent(m) - base) / per)));
      if (need > 0) { run.clears = need; changed = true; }
    }
  }
  return changed;
}
// v58 → v59 (P04-02): duplicates and seals become shards (10 each) before anything is validated; see SAVE_VERSION.
function migrateShards(envelope: Record<string, unknown>, maps: readonly MapDefinition[]): void {
  const per = 10; let legacy = false;
  const members = (v: unknown) => { if (!v || typeof v !== 'object') return; for (const m of Object.values(v)) { if (!m || typeof m !== 'object') continue; const x = obj(m); if ('dupes' in x) { legacy = true; x.shards = isInt(x.dupes, 0, 999) ? x.dupes * per : x.dupes; delete x.dupes; } } };
  const seal = (v: unknown) => { const x = obj(v); if ('seal' in x) { legacy = true; x.shard = isInt(x.seal, 0, 99999) ? x.seal * per : x.seal; delete x.seal; } };
  for (const key of ['state', 'run']) {
    if (envelope[key] === null || typeof envelope[key] !== 'object') continue;
    const run = obj(envelope[key]); members(run.members); if (run.resources && typeof run.resources === 'object') seal(run.resources);
  }
  if (envelope.profile === null || typeof envelope.profile !== 'object') return;
  const p = obj(envelope.profile);
  members(p.members); if (p.bank && typeof p.bank === 'object') seal(p.bank); if (p.last && typeof p.last === 'object') seal(p.last);
  if (p.shop && typeof p.shop === 'object') { const shop = obj(p.shop); if ('seal' in shop) { if (isInt(shop.seal, 1)) shop.shard = 1; delete shop.seal; } }
  const recruits = new Set(maps.flatMap(m => (m.recruits ?? []).map(r => r.hero)));
  const met = Array.isArray(p.company) ? (p.company as unknown[]).filter((id): id is string => typeof id === 'string' && recruits.has(id)) : [];
  if (legacy && met.length && p.storyShards === undefined) p.storyShards = met;
}
export function parseGame(raw: string, map: MapDefinition, lookup: EncounterLookup, maps: readonly MapDefinition[] = [map]): Game {
  const envelope = obj(JSON.parse(raw)); const version = envelope.version as number;
  if (version < 59) migrateShards(envelope, maps.length ? maps : [map]);
  if (version < 65) migrateWorldBoss(envelope);
  if (version < 41) migrateMagicWeapons(envelope);
  if (version < 21) migrateItems(envelope, map);
  if (version < 34) migrateTrees(envelope, maps.length ? maps : [map]);
  else if (version < 37) migrateTrees(envelope, maps.length ? maps : [map], [...RELEASE_A_TREES, ...RECRUIT_TREES]);
  else if (version < 39) migrateTrees(envelope, maps.length ? maps : [map], RECRUIT_TREES);
  if (version < 42) refundAuditTrees(envelope, maps.length ? maps : [map]);
  const legacy = version < 44 ? migrateCampLevels(envelope, map) : undefined;
  if (version < 78) migrateSaintRework(envelope);
  else if (version < 79) migrateSaintRework(envelope, ['c4', 'p4'], ['vowstrike', 'lastlight']);
  else restartSaintBattles(envelope);
  if (version < 60 && version >= 5) { const p = obj(envelope.profile ?? {}); migrateTreePoints(envelope, map, maps.length ? maps : [map], version < 28 ? legacyCleared(p.tutorialDone === true, (p.completes as number) > 0, map, maps).length : undefined); }
  if (![1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78, SAVE_VERSION].includes(version)) throw new Error('Unsupported save version');
  const summary = (game: Game): Game => legacy ? { ...game, migrated: { from: version, level: campLevel(map, game.profile.campXp), campXp: game.profile.campXp, ...(legacy.best ? { best: legacy.best } : {}), ...(legacy.battle ? { battle: true } : {}) } } : game;
  const runMap = (v: unknown): MapDefinition => maps.find(m => m.id === obj(v).mapId) ?? map;
  if (version < 5) {
    const home = runMap(envelope.state); const run = parseRun(envelope.state, version, home, lookup);
    const profile = newProfile(map, (run.seed ^ 0x5bd1e995) >>> 0);
    profile.company = rosterIds(run); profile.members = structuredClone(run.members); profile.party = structuredClone(run.roster); profile.campXp = run.campXp;
    profile.tutorialDone = run.tutorialDone; profile.cleared = legacyCleared(run.tutorialDone, false, map, maps);
    return summary(settleFinished({ profile, run }, home));
  }
  const profile = parseProfile(envelope.profile, version, map, lookup, maps);
  checkTower(profile, envelope.run, map, lookup);
  const home = envelope.run === null ? map : runMap(envelope.run);
  let run: ExpeditionState | null;
  try { run = envelope.run === null ? null : parseRun(envelope.run, version, home, lookup); } catch (e) {
    if (!(e instanceof StaleRun)) throw e;
    if (rosterIds(e.run).some(id => !profile.company.includes(id) && !travelling(e.run, id))) throw new Error('Run member left the company', { cause: e });
    if (!ownItemsMatch(profile, e.run)) throw new Error('Run items do not match the company', { cause: e });
    if (e.run.campXp < profile.campXp) throw new Error('Camp EXP mismatch', { cause: e });
    return summary({ profile: settle(profile, e.run, 'withdrawn', home), run: null });
  }
  // A run sets out with the camp's EXP and only adds to it.
  if (run && run.campXp < profile.campXp) throw new Error('Camp EXP mismatch');
  if (run && rosterIds(run).some(id => !profile.company.includes(id) && !travelling(run, id))) throw new Error('Run member left the company');
  if (run && [...run.guests ?? [], ...run.recruited ?? [], ...run.arrivals ?? []].some(id => profile.company.includes(id))) throw new Error('Guest already in the company');
  if(run?.hunt&&run.hunt.target!==profile.hunt?.target)throw new Error('Hunt target mismatch');
  if(run?.hunt?.target&&!profile.company.includes(run.hunt.target))throw new Error('Unowned hunt target');
  if(run?.bossLoot){const before=startBossPlan(profile,home),now=run.bossLoot;
    if(now.target!==before.target||(!run.bossDefeated&&(now.misses!==before.misses||now.rewarded!==before.rewarded))||(run.bossDefeated&&(!now.rewarded||(now.misses!==0&&now.misses!==before.misses+1))))throw new Error('Boss progress mismatch');
  }
  if (run && !ownItemsMatch(profile, run)) throw new Error('Run items do not match the company');
  return summary(settleFinished({ profile, run }, home));
}
export function loadGame(storage: StoragePort | undefined, map: MapDefinition, lookup: EncounterLookup, maps: readonly MapDefinition[] = [map]): Game | undefined {
  try {
    const raw = storage?.getItem(expeditionKey);
    if (!raw) return undefined;
    const game = parseGame(raw, map, lookup, maps);
    if (game.migrated) backupLegacySave(storage, raw, game.migrated.from);
    return game;
  } catch { return undefined; }
}
// The first load across the v44 boundary keeps the original save, untouched, beside the new one. A later load of the same
// old save (the new one was never written) keeps the first copy. A full storage leaves the original key as it was: nothing
// is written until the next successful save.
export function backupLegacySave(storage: StoragePort | undefined, raw: string, version: number): boolean {
  try {
    if (!storage) return false;
    const key = legacyBackupKey(version);
    if (storage.getItem(key) === null) storage.setItem(key, raw);
    return true;
  } catch { return false; }
}

function bossPlanOf(v:unknown,map:MapDefinition):NonNullable<ExpeditionState['bossLoot']> {
  if(!bossPlanValid(v,map))throw new Error('Invalid boss plan');return structuredClone(v);
}
// Boss charm progress is kept per boss: the home map's boss and every map that pays the charm.
function bossProfileOf(v:unknown,home:MapDefinition,maps:readonly MapDefinition[]):NonNullable<Profile['bossLoot']> {
  if(v===undefined)return {};const raw=obj(v),out:NonNullable<Profile['bossLoot']>={};
  for(const [boss,progress]of Object.entries(raw)){const p=obj(progress);const map=[home,...maps.filter(m=>m.bossCharm)].find(m=>m.bossEncounterId===boss);if(!map||Object.keys(p).length!==3)throw new Error('Invalid boss progress');
    const plan=bossPlanOf({version:1,boss,...p},map);out[boss]={target:plan.target,misses:plan.misses,rewarded:plan.rewarded};}
  return out;
}
function huntProfile(v:unknown,map:MapDefinition,lookup:EncounterLookup):NonNullable<Profile['hunt']> {
  const h=obj(v),pity=obj(h.pity),ids=heroCatalog(lookup,map).map(h=>h.id);
  if(Object.keys(h).some(k=>!['target','pity'].includes(k))||(h.target!==undefined&&(typeof h.target!=='string'||!ids.includes(h.target))))throw new Error('Invalid hunt');
  for(const [id,n] of Object.entries(pity))if(!ids.includes(id)||!isInt(n,0,map.equipment.hunt.pityDrops-1))throw new Error('Invalid hunt pity');
  return {pity:{...pity} as Record<string,number>,...(h.target?{target:h.target as string}:{})};
}
function huntPlan(v:unknown,map:MapDefinition,lookup:EncounterLookup):NonNullable<ExpeditionState['hunt']> {
  const p=obj(v),h=huntProfile({target:p.target,pity:{}},map,lookup);
  if(Object.keys(p).some(k=>!['target','misses'].includes(k))||!isInt(p.misses,0,map.equipment.hunt.pityDrops-1)||(!h.target&&p.misses!==0))throw new Error('Invalid hunt plan');
  return {misses:p.misses,...(h.target?{target:h.target}:{})};
}
