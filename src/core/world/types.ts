import type { MineAction, MineDefinition, MineProgress } from './mine';
import type { ActionId, PetAssist, BossPower, CharmPower, Command, EnemySlot, EnemyTrait, TrioPower, GearSpecial, HeroDefinition, Outcome, PassiveId, TalentCap, TalentRule } from '../battle/types';

export type Direction = 'up' | 'down' | 'left' | 'right';
export interface Point { x: number; y: number }
export type TileKind = 'wall' | 'floor' | 'start' | 'camp' | 'boss' | 'goal';
export interface Tile { kind: TileKind; zoneId: string }

// Encounter chance per step = min(cap, base + pressure). Pressure grows by `step`
// after every quiet step and resets after an encounter or a camp rest.
export interface ZoneDefinition {
  id: string; name: string; safe: boolean; base: number; step: number; cap: number;
  pool: readonly { encounterId: string; weight: number }[];
  loot?: LootTable;
  // Monster levels (2D-1): the zone's entrance side has the low end, its far (north) side the high end.
  levels?: readonly [number, number];
  // Equipment sets that drop here (2D-3).
  sets?: readonly SetId[];
}
// Map-collected resources. Ore will pay for hiring, embers revive one fallen
// member at a camp, and universal shards (P04-02, OD-15–18: they replaced contract seals) pay for any star.
// `gold` (gold coins) pays only for hiring; ore stays for star upgrades, brewing and the forge.
export type ResourceId = 'ore' | 'gold' | 'ember' | 'shard';
export type Resources = Record<ResourceId, number>;
// A roll gives `min..max` ore; ember/shard give `[guaranteed, percent chance of one more]`.
// `ore` and `gold` are [min, max]; `ember` and `shard` are [base, chance of one more %].
export interface LootTable { ore: readonly [number, number]; gold: readonly [number, number]; ember: readonly [number, number]; shard: readonly [number, number] }
export type ChestTier = 'common' | 'rare';
export interface ChestDefinition { id: string; x: number; y: number; tier: ChestTier }
export interface MapDefinition {
  id: string; version: number; name: string;
  // Chapters (2026-10-17): the map's place in the campaign and a one-line pitch for the Lobby's map choice;
  // `clearStory` plays a closing story the first time the map is completed.
  chapter: number; summary: string; clearStory?: 'warden';
  // Skill tomes (save v37): the boss's tome reward on maps that drop tomes (missing = no tomes on this map).
  tomes?: MapTomes;
  // P05-05: the repeat rewards one sweep of this cleared map pays (missing = the map cannot be swept).
  sweepReward?: { normal: SweepReward; hard: SweepReward };
  // P05-06: contracts on this map pay `reward` (once per contract per week) and the swift contract needs at most
  // `swiftSteps` steps (missing = no contract counts here).
  contract?: { reward: SweepReward; swiftSteps: number };
  // `firstFind`: the tutorial (prologue) win leaves this plain piece in the bag (map 1 teaches wearing gear).
  // `bossCharm`: the boss pays the targeted boss charm (boss-equipment.ts); teaching maps leave it out.
  firstFind?: { slot: GearSlot; rarity: number }; bossCharm?: boolean;
  // `bossDrop`: a teaching boss's lighter rarity weights, with sets limited to this map's zones (missing = the shared boss rules).
  bossDrop?: { weights: readonly number[]; zoneSets: boolean };
  // Names shown on the map, in messages and in the summary: the boss and the goal it guards.
  bossName: string; goalName: string;
  // Story recruits (master plan A2, owner 2026-10-23): heroes not yet in the company fight the prologue as guests, then
  // part ways and join one at a time: at the prologue win, on reaching a camp, or as the boss fight starts. `firstCompany`: a new company's only member.
  // `camp` (map 4): a camp recruit who joins only at that camp (missing = the first camp reached).
  recruits?: readonly { hero: string; at: RecruitPoint; camp?: Point }[]; firstCompany: readonly string[];
  // Starter recruitment (owner 2026-10-23): after a new company's prologue, `picks` free picks, each one of
  // `company.offers` mercenaries from `pool`; while the team has no `support` member, every offer includes one.
  // `fate` (OD-59, save v67): the starter picks are the first fate weave instead of a choice: one fixed offer each, a
  // support first, then an attacker (random among `pool` by the run seed; free, outside the gacha rates and wallet).
  draft?: { pool: readonly string[]; support: readonly string[]; picks: number; fate?: boolean };
  // OD-59: free gacha tickets paid once, on this map's first normal clear (missing = none).
  firstClearTickets?: number;
  // Heroes who fight this map's prologue as guests but join on a later map (they part ways after it).
  prologueGuests?: readonly string[];
  // Lobby systems open by chapter (master plan A3): the chapter number whose map must be cleared first.
  unlocks: Readonly<Record<LobbyFeature, number>>;
  guides: readonly GuideDefinition[];
  rows: readonly string[];
  // Floor characters map to zones; S/C/B/G take the zone of `specialZone` entries.
  floorZones: Readonly<Record<string, string>>;
  specialZones: Readonly<Record<'S' | 'C' | 'B' | 'G', string>>;
  zones: readonly ZoneDefinition[];
  tutorialEncounterId: string; bossEncounterId: string;
  // The boss's fight level (4E tuning; missing = the encounter's own level). Monster levels scale HP and damage only.
  bossLevel?: number;
  // A10: the boss's foes fight with this percent of their HP and move damage (missing = 100), like `EliteDefinition.percent`.
  bossPercent?: number;
  revealRadius: number;
  // Chests sit on floor tiles; loot tables are drafts until playtested.
  chests: readonly ChestDefinition[];
  loot: { tutorial: LootTable; boss: LootTable; chest: Readonly<Record<ChestTier, LootTable>> };
  // P02 (OD-11, draft numbers): after a won battle every standing reserve member heals `reserveHealPercent` of max HP
  // (A6c). Fatigue: each battle a deployed member gains one point and a reserve member loses one (0..`cap`); from each
  // entry of `steps` reached its hits and direct heals are cut by another `stepPercent` (never SPD or turns). A camp rest
  // takes `rest` points from everyone brought.
  camp: { restHealPercent: number; reviveHpPercent: number; reserveHealPercent: number; relightWins: number;
    fatigue: { cap: number; steps: readonly number[]; stepPercent: number; rest: number } };
  // Hero ids that join free at ★1, deployed in this slot order.
  startingRoster: readonly string[];
  // Hireable mercenaries beyond the teaching party (the hero catalog is both together).
  mercenaries: readonly HeroDefinition[];
  company: CompanyRules;
  // 4A: the camp market (paid in gold coins) and paid hiring-board refreshes.
  shop: ShopRules;
  progression: ProgressionRules;
  potions: PotionRules;
  // Phase 3A: forced elites in one-tile gates and one-time event tiles.
  elites: readonly EliteDefinition[];
  // The rift seal (3B): the boss can be challenged only once `need` of these objectives are done.
  quest: QuestDefinition;
  // 3C: puzzles and secret walls (doors, secret walls and pits sit on '#'/floor tiles of `rows`).
  puzzles: PuzzleDefinitions;
  // 3D: side quests from the camp NPCs, and the herbs one of them asks for.
  sideQuests: readonly SideQuestDefinition[];
  sweep: SweepRules;
  board: BoardRules;
  // P11-04 World Boss (shared by every map, `content/world/rules.ts`).
  worldBoss: WorldBossRules;
  // P10 free-ticket gacha (shared by every map; docs/design/GACHA_P10_SPEC_TH.md).
  gacha: GachaRules;
  // PET-1 (OD-63, save v71): the six pets, their eggs and levels (shared by every map, `content/world/rules.ts`).
  pets: PetRules;
  // PET-HOME H3 (OD-64, save v75): the pet home's furniture shop and room grid (shared by every map).
  home: HomeRules;
  // TOWER-1 (OD-65): the Tower of Fate's floors (shared by every map, `content/world/tower.ts`).
  tower: TowerRules;
  herbs: readonly (Point & { id: string })[];
  // Map 4 (save v68): the tide (`tide.ts`), moon lanterns (stepped on once per run; a seal objective), lost notes
  // (stepped on once per run; they come home into the camp journal whatever the outcome) and a side story that runs
  // beside the seal (done in one run that comes home: pays `reward` once, like an optional quest; missing = none).
  tide?: TideDefinition;
  mine?: MineDefinition;
  lanterns?: readonly (Point & { id: string })[];
  notes?: readonly (Point & { id: string })[];
  story?: { objectives: readonly QuestObjective[]; reward: SideQuestDefinition['reward']; boat?: true };
  events: readonly MapEventDefinition[];
  eventRules: EventRules;
  // Passive talent tree per hero id (2D-1b).
  talents: Readonly<Record<string, TalentTree>>;
  equipment: EquipmentRules;
}
// ---- Equipment (2D-2, draft numbers) ----
// Six slots: a class weapon (`Item.hero`) and five pieces anyone can wear.
export type GearSlot = 'weapon' | 'head' | 'body' | 'gloves' | 'boots' | 'charm';
export const GEAR_SLOTS: readonly GearSlot[] = ['weapon', 'head', 'body', 'gloves', 'boots', 'charm'];
// Stats design (2026-10-17): hp, barrier (starting shield) and speed (SPD) are flat; attack and support are
// percents; armour/resist/leech are battle percents (capped by the battle rules); regen (HP every
// `regenSteps` steps on the map) and luck (+points on the battle drop chance, capped) work on the map.
export type GearStat = 'hp' | 'attack' | 'support' | 'speed' | 'armour' | 'resist' | 'leech' | 'barrier' | 'regen' | 'luck';
// Rarity 0 common … 4 legendary. Stat values come from (stat, level) through the rules, so an item stores
// only what was rolled. `uid` is 0 while the item is still on the expedition (`found`).
// `plus` (2D-4): forge enhance level (missing = +0).
// `q` (stats design): roll quality in percent (80–120) of the main stats and of each affix, in affix order;
// missing = 100 (items made before the rolls).
// locked protects destruction; investment is the paid enhancement credit, preserved across equipment moves.
export interface Item { uid: number; slot: GearSlot; rarity: number; level: number; hero?: string; affixes: GearStat[]; special?: GearSpecial; set?: SetId; plus?: number;
  boss?:BossPower;
  transferSlot?:number;
  q?: { main: number; affixes: number[] }; locked?: true; investment?: { ore: number; dust: number };
  // Actual paid item-Lv costs only; the original dropped level never grants credit.
  levelInvestment?: {ore:number;dust:number} }
// ---- Equipment sets (2D-3, draft numbers): 2 pieces give a stat, 4 pieces a rule. ----
export type SetId = 'dawn' | 'wind' | 'shadow' | 'thorn' | 'starveil' | 'mender';
export const SET_IDS: readonly SetId[] = ['dawn', 'wind', 'shadow', 'thorn', 'starveil', 'mender'];
// `two`: hp/attack/support are percent, speed is flat SPD. `four`: see `HeroGear`.
export interface SetDefinition {
  two: readonly { stat: 'hp' | 'attack' | 'support' | 'speed'; value: number }[];
  four: { kind: 'barrier' | 'firstStrike' | 'freshHit' | 'thorns' | 'freeCast' | 'overflow'; amount: number };
}
// A value at item level L = round(base + perLevel × (L − 1)).
export type StatCurve = readonly [base: number, perLevel: number];
export interface HuntPlan {target?:string;misses:number}
export interface BossProgress {target:CharmPower;misses:number;rewarded:boolean}
export interface BossPlan extends BossProgress {version:1;boss:string}
export interface EquipmentRules {
  boss:{chance:number;pity:number;barrier:number;damage:number;
    // P11-05 (save v65) trio item powers: `at` is bulwark's least HP loss and reaper's barrier cap (unused by breaker).
    trio: Readonly<Record<TrioPower, { amount: number; at: number }>>};
  hunt:{weaponBiasPercent:number;pityDrops:number};
  bagCap: number;
  // Main stats per slot (a support class's weapon uses `supportWeapon`); affix values per stat; the affixes each
  // slot can roll (`supportWeapon` again for support classes); affix count per rarity (legendary also has a special).
  slotStats: Readonly<Record<GearSlot | 'supportWeapon' | 'magicWeapon', Partial<Record<GearStat, StatCurve>>>>;
  affixStats: Readonly<Record<GearStat, StatCurve>>;
  affixPools: Readonly<Record<GearSlot | 'supportWeapon' | 'magicWeapon', readonly GearStat[]>>;
  supportHeroes: readonly string[];
  magicWeaponHeroes: readonly string[];
  // Roll quality range (percent) and the map stats: regen heals every `regenSteps` steps, luck is capped.
  quality: readonly [min: number, max: number]; regenSteps: number; luckCap: number;
  affixCount: readonly number[];
  // Random victories drop an item at `dropPercent`, guaranteed after `pity` dry wins; the boss always drops
  // `bossDrops` items. A wiped team still brings home its `wipeKeep` best found items.
  dropPercent: number; pity: number;
  rarityWeights: readonly number[]; bossRarityWeights: readonly number[]; bossDrops: number; wipeKeep: number;
  // Hard mode (A9): random-battle rarity weights on a hard run (bosses use `bossRarityWeights`, never a teaching `bossDrop`).
  hardRarityWeights: readonly number[];
  // Explicit recycling returns ore and veil dust by rarity. Overflow is preserved.
  salvage: readonly { ore: number; dust: number }[];
  // A dropped item belongs to one of its zone's sets at `setPercent` (the boss: any set).
  setPercent: number; sets: Readonly<Record<SetId, SetDefinition>>;
  storage: {step:number;costs:readonly number[]};
  forge: ForgeRules;
}
// ---- Phase 3A: elites and map events (draft numbers) ----
// An elite stands on its tile like the boss: the only way past is to beat it (it uses its encounter's own level).
// `forced`: the elite stands on a one-tile gate with no way around (checked by tests); otherwise it can be bypassed.
// `mini` (3B): a mini-boss; it pays the `miniBoss` reward instead of the elite one.
// Quest objectives read the run's own state: a beaten elite, a finished event, or a number of opened chests.
// Map 4 (save v68): `chest` = that one chest opened; `lanterns` = that many moon lanterns lit.
export type QuestObjective = { id: string; kind: 'elite' | 'event' | 'chest'; target: string } | { id: string; kind: 'chests'; count: number } | { id: string; kind: 'lanterns'; count: number } | { id: string; kind: 'rescued'; count: number };
// Map 4 tide (save v68, docs/design/CHAPTER1_MAPS_TH.md §3): the water level turns every `period` steps of the run
// (low first), counted from the run's steps plus the waits taken at camps, so it never depends on a clock or a roll.
// Shallow tiles (`shallow` characters of `rows`) can be walked only at low tide; deep ones (`deep`) only by boat. A boat
// (the map's side story, once done) also crosses shallow water at high tide. A party without a boat still standing in
// shallow water when the tide comes in is swept back to the last dry tile it left.
export interface TideDefinition { period: number; shallow: string; deep: string }
// 3C puzzles. Runes: step on the stones in order to open `door`. Levers: pull every lever to open `door`.
// Boulder: push it (walk into it) along the floor into `pit`, which fills and becomes floor. Secrets: walls you can walk through.
export type RuneGlyph = 'star' | 'moon' | 'sun';
export interface PuzzleDefinitions {
  runes: readonly { id: string; stones: readonly (Point & { glyph: RuneGlyph })[]; door: Point }[];
  levers: readonly { id: string; levers: readonly Point[]; door: Point }[];
  boulders: readonly { id: string; at: Point; pit: Point }[];
  secrets: readonly (Point & { id: string })[];
}
// 3D side quests count what finished runs did. Rewards add to the bank and the home potion stock.
export type SideQuestKind = 'wins' | 'elites' | 'secrets' | 'puzzles' | 'rareChests' | 'herbs';
// `map` (map 4): only runs on that map count (missing = any map).
export interface SideQuestDefinition {
  id: string; npc: string; kind: SideQuestKind; target: number; map?: string;
  reward: { ore?: number; gold?: number; shard?: number; dust?: number; potions?: Partial<Record<PotionId, number>> };
}
// Guided tasks (master plan A4): one per camp NPC and lobby system, shown once the system opens. Done is read from the
// profile (`guideDone`); the small reward is claimed once, or the task is skipped.
// OD-54: `calm` is a one-time gift (a calming draught), given on the map the first time the team tires, else in camp.
export type GuideKind = 'wear' | 'enhance' | 'talent' | 'brew' | 'itemLevel' | 'hire' | 'reserve' | 'calm';
export interface GuideDefinition { id: string; npc: string; feature: LobbyFeature; kind: GuideKind; reward: SideQuestDefinition['reward'] }
// P05-02: an `optional` quest never seals the boss. Done in one run that comes home (complete or withdrawn, not wiped), it
// pays `reward` once per company (`Profile.storyQuests`); progress is the run's own, so nothing expires between runs.
export interface QuestDefinition { need: number; objectives: readonly QuestObjective[]; optional?: { reward: SideQuestDefinition['reward'] } }
// `level`: the fight level (4E tuning; missing = the encounter's own level).
// `percent` (A10): this elite's foes fight with that percent of their HP and move damage (missing = 100).
export interface EliteDefinition { id: string; x: number; y: number; encounterId: string; forced: boolean; mini?: boolean; level?: number; percent?: number }
// P05-02: `abandoned` — an abandoned camp (rest with pressure, search for dust with a fight risk, or walk past).
// Map 4 (save v68): `reflection` — the lake shows a memory: gaze (a journal page, every brought member +`reflection.fatigue`
// fatigue) or look away (nothing).
// Map 5 (save v70): `trapped` — a worker under fallen rock: dig them out (every brought member +`trapped.fatigue` fatigue, pays
// ore and shards) or pass; `cart` — an abandoned ore cart: rummage for one random potion (ore when the bag is full) or pass;
// `vein` — a fresh ore vein: mine it for ore while the zone's threat rises by `vein.pressure`, or pass; `ore-merchant` — an
// ore merchant: trades `oreTrade.ore` ore for `oreTrade.gold` gold up to `oreTrade.limit` times a run, and sells potions.
export type MapEventKind = 'bandits' | 'shrine' | 'merchant' | 'traveller' | 'rift' | 'abandoned' | 'reflection' | 'trapped' | 'cart' | 'vein' | 'ore-merchant';
export interface MapEventDefinition { id: string; x: number; y: number; kind: MapEventKind }
// P05-02: `guide` (traveller: point the way, no salve), `shelter`/`search`/`pass` (abandoned camp).
export type EventChoice = 'fight' | 'sneak' | 'pray' | 'offer' | 'buy-salve' | 'buy-tonic' | 'buy-repel' | 'help' | 'guide' | 'shelter' | 'search' | 'pass' | 'gaze' | 'away' | 'free' | 'rummage' | 'dig' | 'sell-ore';
export const EVENT_CHOICE_IDS: readonly EventChoice[] = ['fight', 'sneak', 'pray', 'offer', 'buy-salve', 'buy-tonic', 'buy-repel', 'help', 'guide', 'shelter', 'search', 'pass', 'gaze', 'away', 'free', 'rummage', 'dig', 'sell-ore'];
export interface EventRules {
  // Bandits: a battle from the zone pool one level above the tile; the win always drops an item. Sneaking fills pressure.
  banditLevelBonus: number;
  // Shrine: prayer heals standing members `prayHeal`% and wounds every brought member `prayWound`% max HP for the run.
  prayHeal: number; prayWound: number; maxWound: number; offerOre: number; offerShard: number;
  merchant: Readonly<Record<PotionId, number>>;
  traveller: { ore: number; shard: number };
  // P05-02 (draft): pointing the traveller the way pays `guideOre` and costs nothing.
  travellerGuide: { ore: number };
  // P05-02 (draft): abandoned camp. `shelter` heals standing members `healPercent`% and fills the zone pressure; `search`
  // finds `searchDust` veil dust, but at `searchFightPercent`% a zone battle comes first (no item; the dust after the win).
  abandoned: { healPercent: number; searchDust: number; searchFightPercent: number };
  // Map 4 (draft): gazing into a reflection tires every brought member by `fatigue` points.
  reflection: { fatigue: number };
  // Map 5 (drafts until the P04 economy pass): the trapped worker, the ore cart's fallback ore, the fresh vein and the ore merchant.
  trapped: { fatigue: number; ore: number; shard: number };
  cart: { ore: number };
  vein: { ore: number; pressure: number };
  oreTrade: { ore: number; gold: number; limit: number };
  // Rift: an energy battle at the tile's level; the win brings veil dust home.
  riftEncounterId: string; riftDust: number;
  // Elites: EXP multiplier and the drop's rarity weights.
  eliteExp: number; eliteRarityWeights: readonly number[];
  // An optional elite (not on a gate) pays more to make challenging it worth the risk: its own EXP multiplier and
  // rarity weights, plus bonus gold and seals added to the battle's loot.
  optionalElite: { exp: number; rarityWeights: readonly number[]; gold: number; shard: number };
  // A mini-boss (3B) replaces the zone loot with its own table and uses its own EXP multiplier and rarity weights.
  miniBoss: { exp: number; rarityWeights: readonly number[]; loot: LootTable };
}
// ---- Map potions (2D-5, draft numbers) ----
// salve heals one standing member, tonic every standing member (percent of max HP); repel stops random
// encounters for `repelSteps` steps. Potions are used on the map only, never in battle.
// P02 (OD-11): the calming draught takes `calmRecover` fatigue points from one member (save v45).
export type PotionId = 'salve' | 'tonic' | 'repel' | 'calm';
export const POTION_IDS: readonly PotionId[] = ['salve', 'tonic', 'repel', 'calm'];
export type Potions = Record<PotionId, number>;
export interface PotionRules {
  carry: number; salvePercent: number; tonicPercent: number; repelSteps: number; calmRecover: number;
  // Brewing cost in the lobby, per potion.
  brew: Readonly<Record<PotionId, { ore: number; dust: number }>>;
  // A chest adds one potion at `chance` percent (if the party can carry it), picked by weight.
  chest: Readonly<Record<ChestTier, { chance: number; weights: Readonly<Record<PotionId, number>> }>>;
}
// Forge (2D-4, draft numbers). Enhancing always succeeds: +1 costs `ore + orePerPlus × n` ore and ceil(n × dustPerPlus) dust
// for the n-th level, up to `plusCap[rarity]`; each level adds `plusPercent` to the slot's base stats (not affixes).
// Fusing three pieces of one slot and rarity raises the chosen main piece one rarity; rerolling one affix costs universal shards.
// Recycling returns base salvage plus paid enhancement and item-Lv investment.
export interface ForgeRules {
  transfer:{ore:number;dust:number;shard:number};
  craft: {ore:number;dust:number;orePerLevel:number;dustPerLevel:number};
  // Map 5 side story: once the company has finished `story` (Profile.storyQuests), the craft tab also makes a crystal weapon:
  // the same fixed weapon at `rarity` with `affix` added, for the plain cost plus `ore`/`dust` (draft numbers).
  crystal?: {story:string;rarity:number;affix:GearStat;ore:number;dust:number};
  itemLevel: {baseCap:number; orePerLevel:number; dustPerLevel:number; unlocks:readonly {elite:string;cap:number}[];
    // Completing a map (normal difficulty) raises the cap; other maps leave it alone (chapters, 2026-10-21).
    clears:readonly {map:string;cap:number}[]};
  plusCap: readonly number[]; plusPercent: number; ore: number; orePerPlus: number; dustPerPlus: number;
  // Smelting (owner-approved 2026-10-16): `smeltOre` ore per veil dust; no quota since 2026-12-04.
  smeltOre: number;
  fuseCount: number; rerollShards: number; salvageDustPerPlus: number;
}
export type Gear = Partial<Record<GearSlot, Item>>;
// ---- Talent tree (2D-1b, draft numbers) ----
// Same shape for every class: a root, then branches A and B (tier 1 → tier 2 → capstone).
// One point per level above 1, spent and reset only in the Lobby.
// Big skill trees (master plan A6) use their own node ids, so a node id is any string the class's tree defines.
export type TalentNode = string;
export const TALENT_NODES: readonly TalentNode[] = ['root', 'a1', 'a2', 'a3', 'b1', 'b2', 'b3'];
// Per rank: `stat` percent of max HP/Attack/skill power, flat `power` on one skill, a `rule` amount, or a capstone.
export type TalentEffect =
  | { stat: 'hp' | 'attack' | 'skill' | 'armour'; percent: number }
  // Big trees (A6): a node can unlock an active skill or switch on a passive.
  | { unlock: ActionId }
  | { passive: PassiveId }
  | { power: ActionId; amount: number }
  | { rule: TalentRule; amount: number }
  | { cap: TalentCap; amount?: number };
// Big-tree nodes (A6) carry a `branch` (a/b/c) and `tier` (1–4, opening at `progression.treeTiers`); a tier needs a rank in
// the branch's tier before it, `needs` names a node that must have a rank, and nodes sharing a `choice` exclude each other.
export interface TalentNodeDef { id: TalentNode; name: string; max: number; effect: TalentEffect; branch?: 'a' | 'b' | 'c' | 'p'; tier?: number; choice?: string; needs?: TalentNode;
  // Granted free (save v34 migration) to members that already had this many stars, when stars still unlocked it.
  legacyStars?: number }
export type TalentTree = readonly TalentNodeDef[];
export type Talents = Partial<Record<TalentNode, number>>;
// Levels and EXP (2D-1, draft numbers). Each level adds `levelStatPercent` to max HP, Attack and skill
// power; monsters gain `monsterLevelPercent` HP/damage per level. EXP per foe's worth of HP (`expFoeHp` at Lv1) = expBase + expPerLevel × L.
export interface ProgressionRules {
  // `levelCap` is the highest camp level; OD-60 (save v68): the level a run may reach is `capBase`, raised `capPerClear`
  // for each map first-cleared past the first `capFreeClears` (`capLevel` in world.ts).
  levelCap: number; capBase: number; capPerClear: number; capFreeClears: number; levelStatPercent: number; monsterLevelPercent: number;
  expBase: number; expPerLevel: number; expFoeHp: number; summonExpPercent: number; bossExpMultiplier: number;
  // EXP to go from level L to L+1 = nextBase + nextPerLevel × L.
  nextBase: number; nextPerLevel: number;
  // Hard mode (A9): every battle but the prologue fights `hardLevels` levels higher; the first hard clear of a map pays
  // `hardFirstClear` once.
  hardLevels: number; hardFirstClear: { gold: number; shard: number };
  // P04-02 (OD-17): universal shards for the first normal clear of each map (hard has its own above).
  firstClearShards: number;
  // Hard-mode foes (A9 part 2): trait numbers for the resolver and the boss's extra move (percent of its heaviest).
  hardTraits: { thornsPercent: number; veilguardPercent: number; enrageBelow: number; enragePercent: number; bossMovePercent: number;
    // A10: a hard-mode boss fights this many levels above the other hard battles.
    bossLevels: number };
  // Big skill trees (A6): the member level each tier opens at, and how many active skills go into battle.
  treeTiers: readonly number[]; loadoutSize: number;
  // P04-03: tree points = (camp level, at most `treePointLevel`) − 1 + `treePointsPerClear` per map first cleared on normal.
  treePointLevel: number; treePointsPerClear: number;
  // Skill levels with tomes (A6 part 2, docs/design/SKILL_TOMES_TH.md, draft numbers).
  skillLevels: SkillLevelRules;
}
// ---- Skill tomes (save v37) ----
// Three tome lines by class (bulwark = ปราการ, blade = ศัสตรา, accord = ประสาน), each in three sizes, plus rift cores.
export const TOME_LINES = ['bulwark', 'blade', 'accord'] as const;
export type TomeLine = typeof TOME_LINES[number];
export const TOME_SIZES = ['small', 'medium', 'large'] as const;
export type TomeSize = typeof TOME_SIZES[number];
export type TomeBag = Record<TomeLine, Record<TomeSize, number>>;
// `costs[i]` raises Lv(i+1) → Lv(i+2) (one tome size per step). Rewards: every `battleEvery` ordinary wins on a
// tome map pays one small tome (lines in turn); chests and elites pay small tomes; bosses pay per map (`MapDefinition.tomes`);
// hard mode multiplies a boss's tomes by `hardPercent` and adds `hardCore` rift cores. Dismissing refunds
// `refundPercent` of the tomes spent on the member. Trades: `tradeUp` of a size → one of the next size (same line);
// `swap` of a size → one of that size in another line.
export interface SkillLevelRules {
  max: number; costs: readonly { size: TomeSize; tomes: number; gold: number; core?: number }[];
  lines: Readonly<Record<string, TomeLine>>;
  battleEvery: number; chest: { common: number; rare: number }; elite: number; hardPercent: number; hardCore: number;
  refundPercent: number; tradeUp: number; swap: number;
}
// P05-05 sweep prototype (docs/design/WORLD_BOSS_SWEEP_TH.md §4, draft numbers). Supplies arrive `daily` per calendar day
// up to `cap`; one sweep costs `cost` supplies and each map takes `perMapDaily` sweeps a day, normal and hard together.
export interface SweepRules { daily: number; cap: number; cost: number; perMapDaily: number }
// What one sweep pays: existing resources only. `tomes` are small tomes in the deployed party's line.
// `shard` = universal star shards (P09 part 2, OD-17): only the weekly board tasks that need real play pay them.
// `tickets` (P10, save v66): free gacha tickets (only the quest board and the World Boss trio pay them; OD-58).
export interface SweepReward { ore: number; gold: number; dust?: number; tomes?: number; shard?: number; tickets?: number }
// The camp's sweep book (save v62). `day` is the calendar day (days since 1970-01-01) the book was last brought up to,
// `supply` the supplies held then, `used` the sweeps made on each map that day and `count` every sweep ever made (the
// next sweep's serial number, so a repeated request is refused instead of paid twice).
export interface SweepBook { day: number; supply: number; used: Record<string, number>; count: number }
// P05-06 quest board prototype (docs/design/CHAT_MARKET_QUEST_BOARD_TH.md §5, draft numbers). Daily and weekly
// objectives count what settled runs and sweeps did; `alt` is a second way to finish the same task. Rewards are existing
// resources (small tomes go to the deployed party's line). `keepDays` daily sets stay open (today and the catch-up days).
export type BoardKind = 'wins' | 'completes' | 'chests' | 'herbs' | 'elites' | 'events' | 'finds' | 'sweeps' | 'contracts';
export interface BoardObjective { id: string; kind: BoardKind; target: number; alt?: { kind: BoardKind; target: number }; reward: SweepReward }
// The six contracts (P05-01 inventory §2.3, OD-37: no fee, no penalty, paid only when done).
export type ContractKind = 'swift' | 'explorer' | 'bloodless' | 'small' | 'unharmed' | 'herbs';
export type BoardTab = 'daily' | 'weekly' | 'contract';
export interface BoardRules { keepDays: number; smallTeam: number; daily: readonly BoardObjective[]; weekly: readonly BoardObjective[]; contracts: readonly { id: string; kind: ContractKind }[] }
// A period's counts and the objectives already paid. Weeks also hold the contracts done (contract id → the map it was
// done on: every map it was done on this week; the claim pays the best of them).
export interface BoardSet { n: Partial<Record<BoardKind, number>>; claimed: string[] }
// The board book (save v63). `day` is the newest calendar day the book was brought up to; `days` the open daily sets
// (oldest first, the last is `day`); `weeks` this week and, while still claimable, the week before (oldest first).
// P11-04 World Boss (docs/design/WORLD_BOSS_P11_04_TH.md, draft numbers). One boss a week (weeks as `weekOf`), fought
// (`encounterId`, a catalog encounter) from the camp with the field team at full HP on the deterministic resolver; an attempt lasts at most `maxRounds`
// rounds and counts the boss's own HP lost. `attempts` free attempts a week (no daily obligation, OD-06); each finished
// attempt that hurt the boss pays `attemptReward`; `personal` milestones pay once a week at that many finished attempts;
// `shared` milestones pay once a week when the whole server has taken `percent` of the week's shared HP (online only).
// `hp`: the week's shared HP is fixed when the week opens from last week's participants (`perAccount` each), clamped.
export interface WorldBossRules {
  encounterId: string; attempts: number; maxRounds: number; attemptReward: SweepReward;
  personal: readonly { id: string; attempts: number; reward: SweepReward }[];
  shared: readonly { id: string; percent: number; reward: SweepReward }[];
  hp: { perAccount: number; min: number; max: number };
  // P11-05 (save v65): the trio that replaces the warden from week `trio.from` on.
  trio: WorldBossTrioRules;
}
// P11-05 World Boss trio (docs/design/WORLD_BOSS_TRIO_P11_05_TH.md §2–§4, draft numbers; OD-46–49, OD-51). From week
// `from` (missing = not scheduled: the warden stays) three bosses stand each week and the week's `attempts` (the warden's
// allowance) are shared among them. Every finished attempt pays `attemptReward` plus `attemptShards` of that boss's
// shards; `personal` milestones count the week's attempts on all three and pay `shards` of the boss fought in the attempt
// that reached them; `shared` milestones are per boss (`<boss>:<id>`), online only (OD-49), for those who fought that
// boss that week. `hp`: each boss's shared HP is `perAttempt` × its finished attempts last week, within [min, max].
// Boss shards (`Profile.bossShards`, at most `shardCap` each) only `craft` that boss's item (`items`).
export interface WorldBossTrioRules {
  from?: number;
  bosses: Readonly<Record<WbBossId, string>>;
  attemptReward: SweepReward; attemptShards: number;
  personal: readonly { id: string; attempts: number; reward: SweepReward; shards: number }[];
  shared: readonly { id: string; percent: number; reward: SweepReward; shards: number }[];
  hp: { perAttempt: number; min: number; max: number };
  shardCap: number;
  craft: { shards: number; ore: number; dust: number; level: number };
  items: Readonly<Record<WbBossId, { slot: GearSlot; power: TrioPower; first: GearStat }>>;
}
export type WbBossId = 'kragmor' | 'valdrakk' | 'morvane';
export const WB_BOSSES: readonly WbBossId[] = ['kragmor', 'valdrakk', 'morvane'];
// One boss's tally in a week: finished attempts, total and best damage.
export interface WorldBossTally { attempts: number; damage: number; best: number }
// One week of the book (v65): `attempts` the week's finished attempts (the sum of `bosses` and `legacy`), each trio
// boss's tally, `legacy` the warden's (weeks before the trio, and v64 weeks), milestones paid (`p-2`/`p-4`, trio shared
// ids `<boss>:s-50`, warden shared ids without a prefix).
export interface WorldBossWeek { week: number; attempts: number; bosses: Partial<Record<WbBossId, WorldBossTally>>; legacy?: WorldBossTally; claimed: string[] }
export interface WorldBossBook { weeks: WorldBossWeek[] }
export interface BoardBook { day: number; days: (BoardSet & { day: number })[]; weeks: (BoardSet & { week: number; jobs: Record<string, string[]> })[] }
// A map's boss tomes (maps 2–3): `boss` every win, `first` added the first time the map is cleared.
export interface MapTomes { boss: { medium: number; small: number }; first: { large: number; core: number } }
// Mercenary company rules (draft numbers). starCosts[i] upgrades ★(i+1) → ★(i+2).
// 4A camp market: each item has a gold price and a limit per return home. The gear box rolls a rare-or-better
// piece at the company's highest level; the contract adds one duplicate to a chosen member.
// ---- PET-1 pets (OD-63, docs/design/PET_SYSTEM_ANALYSIS_TH.md §5; ids from ART-PET-002; numbers are drafts) ----
// One pet per expedition, never in the SPD queue, no HP, not a target. Each has one map blessing (PET-2) and one
// deterministic end-of-round assist (PET-4); PET-1 only hatches and chooses them.
export const PET_IDS = ['meadow_fox', 'thicket_piglet', 'rift_crystal_moth', 'fort_gargoyle_pup', 'forest_lantern_owl', 'gate_starveil_slime'] as const;
export type PetKind = (typeof PET_IDS)[number];
export type PetBlessing = 'luck' | 'forage' | 'farsight' | 'ward' | 'lantern' | 'renewal';
export type { PetAssist };
// `assist.at1`/`at10`: the assist's value at Lv1 and Lv10 (§5.2b); `blessing.at1`/`at6`: the blessing's two steps.
export interface PetDefinition { id: PetKind; name: string; blessing: { kind: PetBlessing; at1: number; at6: number }; assist: { kind: PetAssist; at1: number; at10: number } }
// `firstClearEggs`: maps whose first normal clear pays one choice egg (in map order). `eggShards` egg shards hatch like
// one egg. `eggCap`/`shardCap` bound the stored counts.
// `blessingLevel`: the pet level whose map blessing uses `at6` (PET-2); `renewalSteps`: steps between renewal heals.
// `assistEvery` (PET-4): the pet assists as every such round ends (3 → rounds 3, 6, 9 …).
// PET-6: `foodGold` gold a bag of food; a pet's level is at most camp level / `campLevelsPerLevel` (rounded down, ≥ 1);
// each elite won on an `eliteShardMaps` map pays `eliteShards` egg shards at settling.
export interface PetRules { kinds: readonly PetDefinition[]; maxLevel: number; firstClearEggs: readonly string[]; eggShards: number; eggCap: number; shardCap: number; blessingLevel: number; renewalSteps: number; assistEvery: number;
  foodGold: number; campLevelsPerLevel: number; eliteShards: number; eliteShardMaps: readonly string[] }
// PET-6: what feeds the pet: bought food (gold) or spare egg shards (one bag each).
export type PetFood = 'gold' | 'shards';
// `exp`: food toward the next level (below `level`; 0 at the top level).
export interface PetProgress { kind: PetKind; level: number; exp: number }
// `owned` in hatch order (one of each kind); `chosen` goes on the next expedition; `from` the maps whose first clear has
// paid its egg (each once, the server's receipt `pet:egg:<map>`).
export interface PetBook { eggs: number; shards: number; owned: PetProgress[]; chosen?: PetKind; from: string[] }
export interface RunPet { kind: PetKind; level: number }
// PET-HOME H3 (OD-64: furniture is bought with gold and is cosmetic only). The walkable floor is a `cols` × `rows` grid;
// a piece covers `w` × `h` cells from its top-left cell. `walkable` pieces (rugs) lie flat: actors walk over them and they
// only must not overlap each other. `flip` mirrors the art (the room is drawn front-on, so this is its “rotate”).
export const FURNITURE_IDS = [
  'table_fruit', 'bench', 'rug_a', 'rug_b', // ART-PET-HOME-001
  'bookshelf_low', 'lamp_floor', 'plant_pot', 'tree_big', 'chest', 'toy_box', 'climbing_post', 'fireplace', 'rug_moon', 'cushion_round', // 003
] as const;
export type FurnitureId = typeof FURNITURE_IDS[number];
export interface FurnitureDefinition { id: FurnitureId; name: string; price: number; limit: number; w: number; h: number; walkable: boolean }
export interface HomeCell { col: number; row: number }
export interface HomePiece extends HomeCell { uid: number; id: FurnitureId; flip: boolean }
export interface HomeRules {
  cols: number; rows: number; furniture: readonly FurnitureDefinition[]; maxPlaced: number;
  // The nest (the pet den) stands fixed; the door cells stay free and every free cell stays reachable from them.
  nest: HomeCell & { w: number; h: number }; door: readonly HomeCell[];
  starter: readonly Omit<HomePiece, 'uid'>[];
  // v76: the room's backdrop (cosmetic, bought once with gold, then free to switch); the first one is the default and free. Each has its own painted plate (`HOME_BACKDROP_ART` in ui/pet-art.ts).
  backdrops: readonly { id: string; name: string; price: number }[];
}
// `owned` counts every piece the company has (placed or stored); `placed` is the layout; `next` the next piece uid and
// `bought` the purchases made (each purchase's ledger receipt). `hero` the hero walking in the home (OD-64) and
// `recalled` the hatched pets resting in the nest (missing: the starter room, Aegis or the first member, all pets out).
export interface HomeState { owned: Partial<Record<FurnitureId, number>>; placed: HomePiece[]; next: number; bought: number; hero?: string; recalled?: PetKind[]; backdrop?: string; backdrops?: string[] }
export const SHOP_ITEMS = ['shard', 'contract', 'gearbox', 'repel'] as const;
export type ShopItemId = typeof SHOP_ITEMS[number];
export interface ShopRules {
  items: Record<ShopItemId, { price: number; limit: number }>;
  gearboxWeights: readonly number[];
  // The hiring board can be redrawn at these prices, in order.
  refreshCosts: readonly number[];
}
export interface CompanyRules {
  // Optional extra recruitment slot; keeps the original offer stream/duplicate odds stable.
  featured?: readonly string[];
  // Parked characters (owner OD-14, 2026-10-30): kept by companies that already own them, but no board, story or
  // featured offer brings them in anew.
  parked?: readonly string[];
  hireCost: number; dailyHireCost: number; dismissRefund: number; offers: number; maxStars: number; starStatPercent: number;
  // P04-02 (OD-15/16/23): each star costs character shards (a duplicate = `shardsPerDuplicate`) and ore; universal
  // shards may pay any part of the shards.
  starCosts: readonly { shards: number; ore: number }[];
  shardsPerDuplicate: number;
  // P02 (OD-11): reserve slots by chapters cleared (index = maps cleared, the last entry from then on).
  reserveSlots: readonly number[];
}
// Levels belong to the whole camp (P01, save v44: `Profile.campXp`/`ExpeditionState.campXp`); members carry none.
// `talents` (2D-1b): ranks spent per node; missing means none. `gear` (2D-2): equipped items by slot.
// `wound` (3A, run only): percent of max HP lost to a shrine prayer until the expedition ends.
// `grants` (A6, save v34): big-tree nodes given free at full rank (skills a company had from stars before the tree).
// `loadout` (A6): the active skills taken into battle (at most `progression.loadoutSize`; missing = the first unlocked).
// `skillLevels` (save v37): active skills raised above Lv1 with tomes (missing = Lv1).
export interface MemberProgress { stars: number; shards: number; talents?: Talents; gear?: Gear; wound?: number; grants?: TalentNode[]; loadout?: ActionId[];
  skillLevels?: Partial<Record<ActionId, number>> }
// The team brought into one expedition and their star progress (fixed during the run).
// `potions`: what the expedition packs (2D-5; missing = none).
// `campXp`: the camp's EXP the expedition sets out with (P01; missing = 0).
// `reserveSlots`: the reserve the camp has unlocked (P02; missing = the legacy four).
export interface Company { roster: Roster; members: Record<string, MemberProgress>; potions?: Potions; campXp?: number; reserveSlots?: number; clears?: number }

// ---- Lobby profile (persistent between expeditions) ----
export type RunOutcome = 'complete' | 'withdrawn' | 'wiped';
// `dust` (veil dust, 2D-2) comes from salvage and pays for the forge (2D-4).
// `gold` pays for hiring only.
export interface Bank { ore: number; gold: number; shard: number; dust: number }
// The player's commander (non-combat leader of the company), created once (L2).
// `camp`: the name of the player's ค่ายทหารรับจ้าง (owner 2026-10-21), shown in the lobby, summary and arena.
export interface Commander { name: string; crest: string; color: string; camp: string }
export interface Profile {
  // Legacy hiring pool frozen until the next hiring board rotation (save v43).
  boardPool?: string[];
  // The featured-slot lineup of the open board (save v47); refreshed with the board. Missing = the map's lineup.
  boardFeatured?: string[];
  // The first daily cycle preserves the legacy lineup until the next day starts.
  hireBoardCycle?: { day: number; legacyReturns?: number };
  bossLoot?:Record<string,BossProgress>;
  hunt?:{target?:string;pity:Record<string,number>};
  seed: number; returns: number; tutorialDone: boolean;
  commander: Commander | null;
  // A company saved before lobby systems opened by chapter (save v31) keeps every system open.
  veteran?: true;
  // Maps completed on hard mode (save v33; missing = none).
  clearedHard?: string[];
  // Every owned mercenary in display order, with stars and stored duplicates. P01: any unique catalog ID, no cap.
  company: string[]; members: Record<string, MemberProgress>;
  // The camp's total EXP (P01, save v44): one level for every owned member, derived by `campLevel`. While a run is
  // active its own `campXp` is the camp's EXP; settling hands it back (never adds to it).
  campXp: number;
  // Bench members put away in the camp archive (P01): hidden from the team list only, everything they own is kept.
  archived?: string[];
  // The 4 + 4 chosen for the next expedition (subset of `company`).
  party: Roster;
  bank: Bank;
  // Skill tomes and rift cores (save v37; missing = none).
  tomes?: TomeBag; riftCore?: number;
  // Unequipped items (≤ upgraded storage capacity), persistent pending rewards and the next uid.
  overflow?:Item[]; storageTier?:number;
  // Team presets (owner 2026-11-06, save v56): up to PRESET_SLOTS saved line-ups, `null` an empty slot; missing = none.
  presets?: (TeamPreset | null)[];
  items: Item[]; nextItem: number;
  // Forge rolls used so far (fuse and reroll draw from (seed, forge)).
  forge: number;
  // Brewed potions waiting at home (2D-5); a departure packs up to `carry` of each.
  potions: Potions;
  // 3D side quests: progress gathered from finished runs and whether the reward was claimed (one-time each).
  quests: Record<string, { progress: number; claimed: boolean }>;
  // Guided tasks claimed or skipped (save v32; missing = none).
  guides?: Record<string, 'claimed' | 'skipped'>;
  // Market purchases reset on return. Paid hiring refreshes reset when the board rotates to a new day.
  shop: Partial<Record<ShopItemId, number>>; refreshes: number;
  // Veil dust smelted from ore since the last return (reset on return).
  smelted: number;
  // Taken indexes for the current hiring board.
  taken: number[];
  forgeLevel?: number;
  expeditions: number; completes: number;
  // Chapters (2026-10-17): ids of the maps this company has completed at least once (each opens the next map).
  cleared: string[];
  // P04-03 (OD-19): members whose tree was reset free when tree points left stars (save v60); an id leaves the list
  // when that member next learns a node. Missing = none.
  treeReset?: string[];
  // P05-02 (save v61): the latest choice made at each map event across runs (story flags for camp lines; missing = none)
  // and the maps whose optional quest has paid its reward (missing = none).
  choices?: Record<string, EventChoice>; storyQuests?: string[];
  // Map 4 (save v68): the camp journal's lost notes and memories, in the order found (missing = none).
  notes?: string[];
  // P05-05 (save v62): supplies, the day's sweeps and the sweep serial (missing = never swept).
  sweep?: SweepBook;
  // P05-06 (save v63): the quest board's open periods (missing = nothing counted yet).
  board?: BoardBook;
  // P11-04 (save v64): the World Boss weeks (this week and, while its shared rewards are claimable, the one before).
  worldBoss?: WorldBossBook;
  // P11-05 (save v65): World Boss trio shards, each 1..`trio.shardCap` (missing or absent id = none).
  bossShards?: Partial<Record<WbBossId, number>>;
  // P10 (save v66): the free-ticket gacha wallet, counters and recent history (missing = never earned a ticket).
  gacha?: GachaBook;
  // PET-1 (OD-63, save v71): eggs, egg shards, hatched pets and the one chosen for the next expedition (missing = none).
  pets?: PetBook;
  // PET-HOME H3 (save v75): the pet home's furniture, layout, hero and resting pets (missing = the starter room).
  home?: HomeState;
  // TOWER-1 (OD-65, save v77): the Tower of Fate's progress (missing = never entered).
  tower?: TowerBook;
  // P04-02 (OD-22): story recruits already compensated (or met through the story), each at most once. Missing = none.
  storyShards?: string[];
  // `items` kept in the bag and `salvaged` because the bag was full (2D-2).
  // `tomes` (save v37): skill tomes brought home by that run (missing = none).
  // P05-02 (save v61): `events` the map events this run chose at (for the camp lines) and `story` the map whose optional
  // quest paid on this return (missing = none).
  last: { outcome: RunOutcome; ore: number; gold: number; shard: number; steps: number; wins: number; items: number; salvaged: number; tomes?: number; events?: string[]; story?: string } | null;
}
// What the v43 → v44 boundary did when an old save loaded (P01, never saved): the camp level taken from the best owned
// member, and whether a battle in progress restarted from its entry HP.
export interface CampMigration { from: number; level: number; campXp: number; best?: string; battle?: boolean }
export type ProfileEvent =
  | {type:'bossTarget'}
  | {type:'huntTarget'}
  | {type:'storageCollected';count:number}
  | {type:'storageExpanded'}
  | { type: 'blocked'; reason: string }
  | { type: 'party'; heroId?: string; lane?: Lane; preset?: number; presetAction?: 'apply' | 'save' | 'rename' | 'clear'; left?: string[]; auto?: true; changed?: boolean }
  | { type: 'archived'; heroId: string; archived: boolean }
  | { type: 'commander' }
  | { type: 'guide'; id: string; skipped: boolean }
  | { type: 'hired'; heroId: string; duplicate: boolean }
  | { type: 'upgraded'; heroId: string; stars: number }
  | { type: 'dismissed'; heroId: string }
  | { type: 'talent'; heroId: string }
  | { type: 'skillLevel'; heroId: string; action: ActionId; level: number }
  | { type: 'tomeTrade'; line: TomeLine; size: TomeSize }
  | { type: 'equipped'; heroId: string }
  | { type: 'salvaged'; count: number; ore: number; dust: number }
  | { type: 'forged'; uid: number; action: 'enhance' | 'fuse' | 'reroll' | 'level' | 'craft' | 'transfer' }
  | { type: 'equipmentLocked'; uid: number; locked: boolean }
  | { type: 'smelted'; dust: number }
  | { type: 'brewed'; potion: PotionId }
  | { type: 'claimed'; questId: string }
  | { type: 'swept'; mapId: string; hard: boolean; reward: SweepReward; supply: number; left: number }
  | { type: 'boardClaimed'; tab: BoardTab; id: string; period: number; reward: SweepReward }
  // P11-04: one finished World Boss attempt (`damage` to the boss, `reward` the attempt's own and `milestones` the
  // personal milestones it reached) and a shared milestone claimed.
  // `boss`/`shards` (P11-05): the trio boss fought and the boss shards each part paid (missing = the warden).
  | { type: 'wbAttempt'; week: number; attempt: number; damage: number; rounds: number; outcome: Outcome; reward: SweepReward; milestones: { id: string; reward: SweepReward; shards?: number }[]; boss?: WbBossId; shards?: number }
  | { type: 'gacha'; entry: GachaEntry }
  // PET-1: a pet hatched from a choice egg (`shards`: paid with egg shards instead of a whole egg), the pet chosen for
  // the next expedition (missing = none) and a choice egg paid by a map's first clear (only from settling a run).
  | { type: 'hatched'; kind: PetKind; shards?: true }
  | { type: 'petChosen'; kind?: PetKind }
  | { type: 'petEgg'; mapId: string }
  // PET-6: `bags` of food fed to `kind` (paid `gold` or `shards`), now at `level` with `exp`; `fed` is the kind's total
  // bags eaten so far (the server's receipt `pet:feed:<kind>:<fed>`). `petShards`: egg shards elites paid at settling
  // (`serial` the company's expedition count after it, receipt `pet:shards:<serial>`).
  | { type: 'petFed'; kind: PetKind; bags: number; gold: number; shards: number; level: number; exp: number; fed: number }
  | { type: 'furnitureBought'; item: FurnitureId; gold: number; serial: number }
  | { type: 'backdropBought'; id: string; gold: number; serial: number }
  | { type: 'homeChanged'; change: 'place' | 'move' | 'store' | 'hero' | 'pet' | 'backdrop' }
  | { type: 'petShards'; shards: number; serial: number }
  | { type: 'wbClaimed'; week: number; id: string; reward: SweepReward; boss?: WbBossId; shards?: number }
  | { type: 'bossCrafted'; uid: number; boss: WbBossId }
  // TOWER-1 (OD-65): a floor's battle began; a floor was won (`first`: its first clear, paying `reward`, receipt
  // `tower:main:<floor>`; `rest`: the segment ended, HP is full again); a floor was lost or given up (`forfeit`) and the
  // climb went back to `back`, the segment's first floor; the climb went back to the segment's first floor by choice.
  | { type: 'towerStarted'; floor: number }
  | { type: 'towerCleared'; floor: number; first: boolean; reward?: SweepReward; rest: boolean; rounds: number }
  | { type: 'towerLost'; floor: number; back: number; forfeit?: true }
  | { type: 'towerRestarted'; floor: number }
  | { type: 'bought'; item: ShopItemId; heroId?: string; uid?: number }
  | { type: 'refreshed' };
export interface ProfileResult { profile: Profile; event: ProfileEvent }

// ---- P10 free-ticket gacha (docs/design/GACHA_P10_SPEC_TH.md, owner OD-58; numbers are drafts) ----
// `version` is the cabinet's config version: a pull or exchange names the version the player saw and is refused when it
// differs ('config'). `pool`: the characters a pull can give, each equally likely; `fullBp` the chance in basis points
// (of 10000) that a pull gives a full copy, otherwise `shardWeights` picks how many of that character's shards.
// `exchangePoints`: points (one per committed pull, never expiring) that exchange for a full copy of a chosen character.
// `unlockShards`: character shards that bring an unowned character into the company at ★1.
export interface GachaRules {
  version: number; pool: readonly string[]; fullBp: number; shardWeights: readonly { qty: number; weight: number }[];
  counts: readonly number[]; ticketCost: number; exchangePoints: number; unlockShards: number; historyKeep: number;
  ticketCap: number; pointCap: number;
}
// What one result granted: `joined` (a full copy of an unowned character: ★1), `duplicate` (a full copy of an owned one:
// `shardsPerDuplicate` character shards), `universal` (a full copy at full stars: universal shards, OD-04), `shards`
// (character shards to an owned member, kept even at full stars), `stored` (shards of an unowned character, kept in
// `pending`) and `unlocked` (stored shards reached `unlockShards`: the character joins at ★1 with the rest).
export type GachaGrant = 'joined' | 'duplicate' | 'universal' | 'shards' | 'stored' | 'unlocked';
export interface GachaResult { heroId: string; full: boolean; qty: number; grant: GachaGrant }
// One committed pull (1 or 10) or exchange. `serial` numbers them for the account (the server receipt `gacha:<serial>`);
// `tickets` spent, `points` gained (a pull) or spent (an exchange).
export interface GachaEntry { serial: number; kind: 'pull' | 'exchange'; config: number; tickets: number; points: number; results: GachaResult[] }
export interface GachaBook { tickets: number; points: number; serial: number; pending?: Record<string, number>; history: GachaEntry[] }
// P02 (OD-05/OD-11): up to 5 deployed (slot order = enemy target slots) and a reserve unlocked by chapter (3 → 4 → 5,
// `company.reserveSlots`), at most 10 carried. RESERVE_SLOTS is the largest reserve; LEGACY_RESERVE what a run started
// before v45 keeps.
export const PARTY_SLOTS = 5;
export const RESERVE_SLOTS = 5;
export const LEGACY_RESERVE = 4;
// Formation (save v36, owner 2026-10-22): `lanes` holds the column a member was set to stand in; a member without
// one stands in its class's recommended lane. Each column takes at most LANE_SLOTS deployed members.
export type Lane = 'front' | 'back';
export const LANE_SLOTS = 3;
export interface Roster { deployed: string[]; reserve: string[]; lanes?: Record<string, Lane> }
// Team presets (owner 2026-11-06, draft numbers): a named line-up — field order, reserve and the column each deployed
// member stands in. Applying one only rearranges the team outside battle (formation and fatigue rules stay as they are).
export const PRESET_SLOTS = 4;
export const PRESET_NAME_MAX = 12;
export interface TeamPreset { name: string; deployed: string[]; reserve: string[]; lanes: Record<string, Lane> }

// `elite` and `event` (3A) name the elite or event in `ActiveBattle.source`.
export type BattleKind = 'tutorial' | 'random' | 'boss' | 'elite' | 'event';
// `level`: the monster level fixed when the battle started (missing in older saves = the encounter's own level).
// `lanes`: the formation fixed when the battle started (save v36; missing = every hero in its class lane).
// `percent` (A10): the map strength stored at the start (foe HP and move damage; missing = 100).
export interface ActiveBattle { kind: BattleKind; encounterId: string; entry: Record<string, number>; commands: Command[]; level?: number; percent?: number; source?: string; lanes?: Record<string, Lane> }
export type RecruitPoint = 'prologue' | 'camp' | 'boss' | 'first-objective';
export type LobbyFeature = 'tree' | 'forge' | 'brew' | 'gear' | 'level' | 'quests' | 'hire' | 'team' | 'market' | 'fuse' | 'craft' | 'hunt' | 'transfer' | 'bossCharm' | 'hard' | 'tomes' | 'gacha' | 'auto' | 'worldBoss' | 'pets' | 'tower';
export interface ExpeditionState {
  // Skill tomes (save v37, maps with `MapDefinition.tomes`): `tomes`/`riftCore` are this
  // run's finds (added to the profile when it settles) and `tomeWins` counts its ordinary wins toward the next tome.
  tomes?: TomeBag; riftCore?: number; tomeWins?: number;
  // Story recruits (save v30): guests travel with the run but are not company members yet; `recruited` joined
  // during this run and are added to the company when it settles (whatever the outcome). Missing = none.
  guests?: string[]; recruited?: string[];
  // Story recruits on their way (save v38, owner 2026-10-23): heroes who join when their camp is reached or the
  // boss fight starts (guests who parted after the prologue, or recruits of a company past the prologue), at the camp
  // level like everyone else (P01, save v44: a list). Missing = none.
  arrivals?: string[];
  // Starter recruitment in progress (save v38, `MapDefinition.draft`): picks left and the current offers (always
  // `draftOffers` of this state). The party cannot move on until every pick is made.
  // `legacy` (OD-59): a run saved before v67 keeps the three-offer choice until its starter picks are done.
  draft?: { left: number; offers: string[]; legacy?: true };
  // The camp's EXP during this run (P01, save v44): set from the profile on departure, raised once per victory and
  // handed back to the profile when the run settles. Every roster member fights at its level.
  campXp: number;
  // P02 (save v45): the reserve slots this run may fill (fixed at departure; missing = LEGACY_RESERVE) and each brought
  // member's fatigue points (OD-11; missing or absent = 0). Fatigue belongs to the run and ends with it.
  reserveSlots?: number; fatigue?: Record<string, number>;
  // P04-03: maps the camp had first-cleared when this run set out (tree points; missing = none).
  clears?: number;
  // P05-02 (save v61): contract counters. `choices` logs the choice made at each event this run (a later choice at the
  // same event replaces it); `downed` counts every time a brought member fell (missing = none).
  choices?: Record<string, EventChoice>; downed?: number;
  // Map 4 (save v68, tide maps only): `tideWait` = steps the camps' waits added to the tide count; `shore` = the dry tile
  // the party left when it stepped into shallow water (while it stands there); `boat` = the side story's boat, fixed at
  // departure. `lanterns` lit and `notes` (lost notes and gazed memories) picked up this run. Missing = none.
  mine?: MineProgress;
  // Map 5 (save v70): ore sold to the ore merchant this run (missing = none).
  sold?: number;
  // PET-1 (save v71): the pet brought along, fixed at departure for the whole expedition (missing = none).
  pet?: RunPet;
  tideWait?: number; shore?: Point; boat?: true; lanterns?: string[]; notes?: string[];
  // P05-06 (save v63): the device's calendar day the run set out on; its board progress counts there (missing = none).
  day?: number;
  // Hard mode (A9, save v33): set on departure, never changed during the run.
  hard?: true;
  bossLoot?:BossPlan;
  // Missing plan preserves legacy RNG and drop behavior until this expedition ends.
  hunt?:HuntPlan;
  mapId: string; mapVersion: number; seed: number; rolls: number;
  position: Point; steps: number; pressure: number;
  // `hp` covers every roster member; the battle entry covers the deployed ones.
  revealed: string; roster: Roster; members: Record<string, MemberProgress>;
  hp: Record<string, number>; camp: Point | null;
  // `restReady` is the campfire: one rest, then it relights after `camp.relightWins` won battles (P02, owner 2026-10-31:
  // 3, so potions matter between rests). `restWins` counts the wins since the last rest (missing = 0).
  resources: Resources; openedChests: string[]; restReady: boolean; restWins?: number;
  tutorialDone: boolean; bossDefeated: boolean; completed: boolean;
  wins: number; defeats: number; battle: ActiveBattle | null;
  // Items found on this expedition (kept on complete/withdraw; a wipe keeps only the best `wipeKeep`) and dry random wins for the pity.
  found: Item[]; dry: number;
  // Potions carried (≤ carry each) and steps of repel left (2D-5).
  potions: Potions; repel: number;
  // 3A: elites beaten and events finished this run, and veil dust found (settles into the bank like ore).
  elitesDefeated: string[]; eventsDone: string[]; dust: number;
  // 3C puzzles and secrets for this run: rune progress per puzzle, solved puzzle ids, pulled levers ('<puzzle>:<i>'),
  // moved boulders' positions and found secret walls. Everything resets with a new run.
  runes: Record<string, number>; solved: string[]; levers: string[]; boulders: Record<string, Point>; secrets: string[];
  // 3D: glowing herbs picked up this run (they count for the herbalist's quest when the run settles, not on a wipe).
  herbs: string[];
  // 4B: camps reached this run ("x,y"), the destinations of free camp travel. 4C: how often each optional elite
  // has come back after a rest (each return fights one level higher and pays no gold/shard bonus).
  visited: string[]; respawns: Record<string, number>;
  // Map bag (2026-10-17): the company's own items (uid > 0) taken off on the map. They always come home, even
  // after a wipe. Found items taken off go back to `found`.
  spare: Item[];
}
export type WorldEvent =
  | { type: 'talent'; heroId: string }
  | { type: 'moved'; chance: number }
  | { type: 'blocked'; reason: 'wall' | 'edge' | 'busy' | 'party' | 'sealed' | 'stone' | 'pit' | 'tide' | 'deep' }
  | { type: 'washed'; to: Point }
  | { type: 'waited'; low: boolean }
  | { type: 'mine'; action: MineAction }
  | { type: 'lantern'; lanternId: string; lit: number }
  | { type: 'note'; noteId: string }
  | { type: 'roster'; heroId?: string; lane?: Lane; preset?: number; absent?: string[] }
  | { type: 'equipped'; heroId: string }
  | { type: 'encounter'; kind: BattleKind; encounterId: string; chance: number }
  | { type: 'goal' }
  | { type: 'rested'; respawned?: string[] }
  | { type: 'revived'; heroId: string }
  // PET-2: `lucky` = the luck blessing opened a common chest as rare; `forage` = the ore the forage blessing added to `loot`.
  | { type: 'chest'; chestId: string; loot: Resources; potion?: PotionId; tomes?: TomeBag; lucky?: true; forage?: number }
  | { type: 'potion'; potion: PotionId; heal?: Record<string, number> }
  | { type: 'event'; eventId: string }
  | { type: 'eventDone'; eventId: string; choice: EventChoice; heal?: Record<string, number>; potion?: PotionId }
  | { type: 'rune'; puzzleId: string; step: number; solved: boolean; reset: boolean }
  | { type: 'lever'; puzzleId: string; pulled: number; solved: boolean }
  | { type: 'pushed'; puzzleId: string; filled: boolean }
  | { type: 'secret'; secretId: string }
  | { type: 'herb'; herbId: string }
  | { type: 'travelled'; to: Point }
  | { type: 'drafted'; heroId: string }
  | { type: 'victory'; kind: BattleKind; encounterId: string; loot: Resources; exp?: ExpGain; item?: Item; items?: Item[]; dust?: number; tomes?: TomeBag; riftCore?: number }
  | { type: 'defeat'; kind: BattleKind; encounterId: string; wiped?: boolean };
// The camp's EXP from one victory (P01: once per victory, never per member): `percent` is the level-gap multiplier.
export interface ExpGain { gained: number; percent: number; level: number; levelsUp: number }
export interface WorldResult { state: ExpeditionState; event: WorldEvent }

// ---- TOWER-1 Tower of Fate (OD-65, docs/design/TOWER_PLAN_TH.md; numbers are drafts) ----
// One fixed battle per floor (`encounterId` at `level`, `percent` of its HP and damage, extra `traits` on named foes);
// `kind` 'elite' on floors ending in 5, 'boss' on 10/20/30 (keeps its boss mechanics). `reward` is paid on the first
// clear only. `segment` floors share carried HP (rest after the last); `gates` open floors up to `floors` once the map of
// `chapter` is cleared. `version` is the floors' content version: a battle saved under another version restarts.
export type TowerFloorKind = 'battle' | 'elite' | 'boss';
export interface TowerFloor { encounterId: string; kind: TowerFloorKind; level: number; percent?: number; traits?: Partial<Record<EnemySlot, readonly EnemyTrait[]>>; reward: SweepReward }
export interface TowerRules { version: number; segment: number; gates: readonly { floors: number; chapter: number }[]; floors: readonly TowerFloor[] }
// The floor's battle in progress: the content `version` it began under and every committed turn (replayed, never trusted).
export interface TowerBattle { version: number; commands: Command[] }
// `best`: the highest floor ever cleared (each first clear paid once). `floor`: the next floor to fight (the segment's
// first floor after a loss). `hp`: carried HP of heroes who fought in this segment (missing = full). `battle`: the floor's
// battle in progress (the camp is locked until it ends).
export interface TowerBook { best: number; floor: number; hp?: Record<string, number>; battle?: TowerBattle }
