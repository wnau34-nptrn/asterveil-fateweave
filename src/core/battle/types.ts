export type ActionId = 'attack' | 'guard' | 'bash' | 'mark' | 'execute' | 'bolt' | 'ward' | 'heal' | 'prayer' | 'brace' | 'pierce' | 'hinder' | 'volley' | 'acid' | 'haste' | 'ambush' | 'evade' | 'taunt' | 'slam' | 'valor' | 'mend'
  // ★3 skills (one per class, unlocked at three stars).
  | 'rally' | 'finisher' | 'sigil' | 'sanctuary' | 'spearwall' | 'weakshot' | 'bomb' | 'backstab' | 'quake' | 'finale'
  // Big skill tree skills (master plan A6): the Knight's challenge, bulwark and rouse.
  | 'challenge' | 'bulwark' | 'rouse'
  // Release A big trees (docs/design/SKILL_TREES_ALL_TH.md): duelist parry/lunge/sweep, mage storm/aegis/dispel,
  // priest revive/halo/bless, spear hold/halt/warcry, archer disengage/pin/track.
  | 'parry' | 'lunge' | 'sweep' | 'storm' | 'aegis' | 'dispel' | 'revive' | 'halo' | 'bless' | 'hold' | 'halt' | 'warcry' | 'disengage' | 'pin' | 'track'
  // Recruit big trees (owner 2026-10-23, moved up from release B): alchemist smoke/fury/catalyst, scout knives/decoy/disarm,
  // warden stonearmor/guardstone/tremor, bard dread/note/solo.
  | 'smoke' | 'fury' | 'catalyst' | 'knives' | 'decoy' | 'disarm' | 'stonearmor' | 'guardstone' | 'tremor' | 'dread' | 'note' | 'solo'
  | 'saintstrike' | 'communion' | 'saintarc' | 'vowstrike' | 'sharewound' | 'lastlight'
  | 'cadence' | 'duet' | 'rounddance' | 'deepbeat' | 'echofoot' | 'closingstep'
  // P03 Martial (Kael): gather chi, then spend it to finish.
  | 'gatherfist' | 'releasefist' | 'flowfist' | 'circlefist' | 'storedfist' | 'perfectfist'
  // P03 Hexer (Wynne): lasting curse stacks, pulled to tick at once.
  | 'threadhex' | 'lifetoll' | 'wovenhex' | 'longthread' | 'tollring' | 'knothex'
  // P03 Seer (Astrid): bend a foe's announced move onto another foe, or turn its move cycle.
  | 'deflectfate' | 'turncycle' | 'starneedle' | 'crossing' | 'readorbit' | 'doubledial';
// ★5 passives (one per class, always on at five stars).
export type PassiveId = 'stand' | 'keeneye' | 'echo' | 'afterglow' | 'heavycounter' | 'tailwind' | 'potent' | 'shadowcounter' | 'stoneskin' | 'resound';
// Talent-tree capstones (2D-1b): one small rule change per branch, read by the resolver from `HeroDefinition.talents`.
export type TalentCap = 'retribution' | 'guardcounter' | 'deepmark' | 'relentless' | 'splitbolt' | 'wardreflect' | 'twinheal' | 'solace'
  | 'pierceline' | 'frontwall' | 'hunter' | 'volleyhinder' | 'acidspread' | 'quickbrew' | 'shadowlayer' | 'doubleshadow'
  | 'hammercounter' | 'stoneregen' | 'chorus' | 'overture'
  // Knight big tree modifiers (A6): two guards, energy bash, banners at rally and at the battle start.
  | 'twoguard' | 'reflectbash' | 'brightbanner' | 'rallybanner' | 'fatebanner'
  // Release A big trees: duelist, mage, priest, spear and archer modifiers and capstones.
  | 'sharedmark' | 'parrymark' | 'parryall' | 'deadline' | 'endlessdance'
  | 'piercebolt' | 'twinward' | 'sigilreflect' | 'sigilward' | 'arcanecharge' | 'fateseal'
  | 'sanctuaryward' | 'longprayer' | 'quickprayer' | 'lastprayer' | 'dawn'
  | 'deeppierce' | 'spearfury' | 'holdfirm' | 'holdcounter' | 'unyielding'
  | 'heavyhinder' | 'chase' | 'quickstep' | 'covershot' | 'stalker'
  // Recruit big trees: alchemist, scout, warden and bard modifiers and capstones.
  | 'smokepoison' | 'smokewide' | 'mobilelab' | 'chainreaction'
  | 'twinknives' | 'quickknives' | 'silentend' | 'opportunist'
  | 'runequake' | 'twinstone' | 'thickstone' | 'skyhammer'
  | 'songnote' | 'twinnote' | 'encore' | 'liferhythm'
  | 'communionRatio' | 'saintRatio' | 'vowThreshold' | 'saintFinish' | 'shareLight' | 'shareDeep' | 'lastlightTwo'
  | 'dancerCadenceQuick' | 'dancerCadenceShort' | 'dancerRoundPair' | 'dancerDuetFocus' | 'dancerDuetQuick' | 'dancerDeep' | 'dancerEchoChoose' | 'dancerClosingQuick'
  | 'metta1' | 'metta2' | 'metta3' | 'metta4' | 'thiran2' | 'thiran3' | 'thiran4'
  | 'lalin1' | 'lalin2' | 'lalin3' | 'lalin4' | 'wila1' | 'wila3' | 'wila4'
  // P03 Martial tree and Kael's personal branch.
  | 'martialGatherChi' | 'martialFlowZero' | 'martialReleasePer' | 'martialReleaseQuick' | 'martialCircleCrowd'
  | 'martialStoredFull' | 'martialStoredBuild' | 'martialPerfectHeavy' | 'kael1' | 'kael2' | 'kael3' | 'kael4'
  // P03 Hexer tree and Wynne's personal branch.
  | 'hexThreadPer' | 'hexThreadFresh' | 'hexWovenQuick' | 'hexPullHeavy' | 'hexPullKeep' | 'hexRingFull' | 'hexLongLife' | 'hexLongDouble' | 'hexKnotLife'
  | 'wynne1' | 'wynne2' | 'wynne3' | 'wynne4'
  // P03 Seer tree and Astrid's personal branch.
  | 'seerDeflectQuick' | 'seerDeflectHold' | 'seerCrossingHit' | 'seerTurnQuick' | 'seerTurnRefund' | 'seerMeteorBig'
  | 'seerNeedleLone' | 'seerNeedleBlocked' | 'seerOrbitLocked' | 'astrid1' | 'astrid3' | 'astrid4'
  // OD-29 personal branches for the ten original characters (docs/design/PERSONAL_BRANCHES_TH.md, draft numbers).
  | 'aegis1' | 'aegis2' | 'aegis3' | 'aegis4' | 'lyra1' | 'lyra2' | 'lyra3' | 'lyra4' | 'eira1' | 'eira2' | 'eira3' | 'eira4'
  | 'seren1' | 'seren2' | 'seren3' | 'seren4' | 'garran1' | 'garran2' | 'garran3' | 'garran4' | 'mira1' | 'mira2' | 'mira3' | 'mira4'
  | 'toma1' | 'toma2' | 'toma3' | 'toma4' | 'sefa1' | 'sefa2' | 'sefa3' | 'sefa4' | 'brann1' | 'brann2' | 'brann3' | 'brann4'
  | 'lio1' | 'lio2' | 'lio3' | 'lio4';
// Talent numbers that add to a rule for this hero only (summed over ranks).
export type TalentRule = 'guardReduction' | 'tauntReduction' | 'corrodeBonus' | 'ambushBonus' | 'executeHeal' | 'healBarrier' | 'hasteHeal' | 'dodgeHeal';
// What a member's spent talent points do in battle (world `starred` builds it; stat nodes are already in maxHp/attack/skillBonus).
// `power` adds flat skill power, `rules` adds to the named rule, `caps` maps a capstone to its amount (0 when it has none).
export interface HeroTalents { power?: Partial<Record<ActionId, number>>; rules?: Partial<Record<TalentRule, number>>; caps?: Partial<Record<TalentCap, number>> }
// Legendary equipment specials (2D-2): last stand (once per battle a downing hit leaves 1 HP),
// mark hunter (hits on a marked enemy +amount), renewal (heal at the start of each own turn).
export type GearSpecial = 'laststand' | 'markhunter' | 'renewal';
export type CharmPower = 'aegis' | 'focus' | 'lantern';
export type BossPower = CharmPower | TrioPower;
// P11-05 World Boss trio items (save v65): `bulwark` (body), `breaker` (gloves), `reaper` (head); see `HeroGear.trio`.
export type TrioPower = 'bulwark' | 'breaker' | 'reaper';
// What a member's equipment adds beyond max HP/Attack/SPD/skill power (world `starred` builds it).
// Set 4-piece bonuses (2D-3): `firstStrike` acts first in round 1, `freshHit` adds to hits on an enemy that has not
// acted yet this round, `thorns` answers physical hits taken, `freeCast` spares the battle's first skill its cooldown,
// `overflowCap` turns overhealing into a barrier up to that cap. A 4-piece starting barrier adds to `barrier`.
export interface HeroGear { barrier?: number; specials?: GearSpecial[];
  boss?:{power:BossPower;amount:number};
  // P11-05 trio items worn on body/gloves/head (each at most once). They share `bossUsedRound` with the charm's power: one
  // boss power per wearer per round. `bulwark`: a single enemy hit that took at least `at` HP and left the wearer standing
  // gives a barrier of at least `amount`. `breaker`: the wearer's hit on its action's chosen foe gains `amount` when that
  // foe was interrupted this round or announces a charge next. `reaper`: a wearer's hit that downs a foe that is not a
  // boss heals `amount`; healing past max HP becomes a barrier of at most `at`.
  trio?: { power: TrioPower; amount: number; at: number }[];
  firstStrike?: boolean; freshHit?: number; thorns?: number; freeCast?: boolean; overflowCap?: number }
export type Outcome = 'active' | 'victory' | 'defeat';
export interface SkillDefinition { name: string; english: string; icon: string; power: number; cooldown: number }
export interface HeroDefinition {
  id: string; name: string; role: string; lane: 'front' | 'back'; maxHp: number; attack: number; speed: number;
  actions: readonly ActionId[]; color: number; empoweredByStatuses?: boolean;
  // Magic Power: percent added to magical damage, healing, shields and songs. Legacy field name retained.
  skillBonus?: number;
  // Percent added to physical damaging skills: the hero's Attack growth over its class base (stars, levels, talents, gear),
  // so a skill hits as hard at ★1 Lv1 as its listed power and grows with Attack.
  damageBonus?: number;
  // Defence and sustain from gear (stats step 2, percents): Armour cuts physical hits taken, Resistance energy hits,
  // Leech heals the hero by a share of the damage its own hits deal. Capped by `rules.defenseCap`/`rules.leechCap`.
  armour?: number; resist?: number; leech?: number;
  // Class unlocks: the ★3 skill joins `actions` and the ★5 passive becomes `passive` (world `starred`).
  unlocks?: { skill: ActionId; passive: PassiveId };
  passive?: PassiveId;
  talents?: HeroTalents;
  gear?: HeroGear;
  // Skill levels from tomes (save v37): Lv2–5 per active skill (missing = Lv1). See `skillLevelBonus` in the engine.
  skillLevels?: Partial<Record<ActionId, number>>;
  // Fatigue (P02, OD-11): percent cut to this hero's hits and direct healing, fixed when the battle starts (world
  // `fatigueCut`). Never touches SPD, turns, barriers or songs. Missing = 0.
  fatigue?: number;
}
// Four foe slots (A7 step 2, owner 2026-10-22): `id` is the field position `f1`/`f2` (front row) or `b1`/`b2` (back row),
// 1–4 foes per encounter and at most two per row. `row` must match the id; front-row foes screen the back row.
// `large` draws the foe ~1.5x (presentation only); `boss` marks the foe that hard mode empowers.
// `art` names the illustrated frame (presentation only).
// Hard-mode traits (master plan A9): thorns answers a hero's hit, veilguard blunts hits on a foe that is neither marked
// nor corroded, enrage strengthens its moves below a share of its HP. Numbers come from `rules.traits`.
export type EnemyTrait = 'thorns' | 'veilguard' | 'enrage';
// P02 (OD-05): two more slots appended (`f3` front, `b3` back) so a side can stand 3/2 or 2/3; at most five foes stand
// at once and at most three per row. The first four ids keep their order (SPD tie-breaks follow the encounter list).
export type EnemySlot = 'f1' | 'f2' | 'b1' | 'b2' | 'f3' | 'b3';
// `reserve`: a minion that waits off the field until a boss phase summons it (owner 2026-10-22).
// `court` (P11-05 R2, World Boss Morvane): each standing foe in `by` raises this foe's moves by `percent` (applied to the move
// before enrage/weaken; the intent carries the total as `court`).
// `leader` (owner 2026-11-20): a boss fought without boss mechanics (a boss encounter reused as an elite gate) still stands
// where a boss stands (`foeLineRows`).
export interface CrystalArmor { reflect: number; cap: number; hits: number; turns: number; name: string }
export interface EnemyDefinition { id: EnemySlot; row: 'front' | 'back'; large?: boolean; boss?: boolean; leader?: boolean; reserve?: boolean; name: string; displayName?: string; maxHp: number; speed: number; color: number; art?: string; traits?: readonly EnemyTrait[];
  court?: { percent: number; by: readonly EnemySlot[] }; crystalArmor?: CrystalArmor; surrenderOre?: number }
// Enemy moves aim at a party slot (0-4 in deployment order), not a named hero, so any
// mercenary in that slot is the target. The resolved hero id is stored on Intent.
// `unstoppable` (boss signature moves, owner 2026-10-22): Bash and Sigil cannot cancel it; Guard, Ward and taunts still answer it.
// Boss phases (owner 2026-10-22): `phase` puts the move in that phase's cycle (missing = the opening cycle); `all` hits
// every standing hero (Guard and taunts cannot redirect it); `charge` gathers power and deals no damage.
// `special` is set only on generated turns: a phase change, or a stagger (below).
// P11-05 R1 `breakable` (on a charge): when Bash/Sigil cancels the charge, the foe's next move (its next turn) is
// "Staggered": no damage, the same in preview. P11-05 R2 `summon`: a no-damage move that brings back the listed foes that
// are down or not yet on the field, at full HP with no statuses, while the field and their row have room (P02 limits);
// they act from the next round.
// `aim` (proposal, docs/design/ENEMY_AIM_PROPOSAL_TH.md; no content uses it yet): how the target is chosen among the heroes
// the move may reach. Missing = the `targetSlot` hero (today's rule). 'weakest': lowest HP percent; 'support': the first
// support-role hero (else the slot); 'pack': the target of the first other standing foe (else the slot). The pick is
// made when the intent is announced and frozen at the foe's turn like every intent; ties keep the slot hero.
export type IntentAim = 'weakest' | 'support' | 'pack';
export const SUPPORT_ROLES: readonly string[] = ['Priest', 'Saint', 'Bard', 'Dancer', 'Alchemist', 'Seer'];
export interface IntentDefinition { sourceId: string; targetSlot: number; name: string; damage: number; kind: 'physical' | 'energy'; unstoppable?: boolean;
  aim?: IntentAim; phase?: number; all?: boolean; charge?: boolean; special?: 'phase' | 'stagger'; breakable?: boolean; summon?: readonly EnemySlot[];
  // Map 4 (Water Veil): a no-damage move that restores this percent of the foe's own max HP, less each time one lands
  // (`EnemyState.mended`), so a fight always ends; Bash/Sigil (by its kind) cancel it.
  mend?: number; raiseCrystalArmor?: true; crystalCollapse?: true }
// A boss phase: once the boss's HP falls to `below` percent, its next turn summons the `summon` reserves (if any) and
// switches its moves to that phase's cycle. `hardSummon` reserves join only in hard mode (world `hardEncounter`).
export interface BossPhase { sourceId: EnemySlot; below: number; summon?: readonly EnemySlot[]; hardSummon?: readonly EnemySlot[]; name: string; immediate?: true }
export interface EncounterDefinition {
  id: string; version: number; name: string;
  // Monster level (2D-1): the content numbers are this level's; `withLevel` rescales a copy.
  level?: number;
  heroes: readonly HeroDefinition[]; enemies: readonly EnemyDefinition[]; intents: readonly IntentDefinition[];
  // PET-4: the expedition's pet (`withPet`); missing = no pet, every round ends as before.
  pet?: BattlePet;
  phases?: readonly BossPhase[];
  skills: Record<ActionId, SkillDefinition>;
  // corrode*: alchemist acid adds a flat bonus to every hero hit on the target for corrodeDuration rounds.
  // ambushBonus: scout ambush adds this when the target has not acted yet this round.
  rules: { traits?: { thornsPercent: number; veilguardPercent: number; enrageBelow: number; enragePercent: number }; guardReduction: number; markDuration: number; markedBonus: number; corrodeDuration: number; corrodeBonus: number; ambushBonus: number; tauntReduction: number;
    // ★3/★5 numbers (drafts): see docs/EXPEDITION_DESIGN.md "Star unlocks".
    rallyReduction: number; finisherThreshold: number; echoBonus: number; afterglowCap: number; heavyCounter: number;
    weakshotBonus: number; quakeBonus: number; shadowCounter: number; stoneskinReduction: number; resound: number; finaleHeal: number;
    // Stats step 2 caps (percent).
    defenseCap: number; leechCap: number;
    // Skill levels (tomes, save v37): each level above 1 adds `powerPercent` to a skill's power, `percentPoints` to a
    // percent skill, or a `barrier` on use to a skill without numbers (docs/design/SKILL_TOMES_TH.md).
    skillLevel: { powerPercent: number; percentPoints: number; barrier: number; revivePoints: number } };
}
// Expiry/cooldown values are absolute round numbers, never animation time.
// `hastedRound`: an alchemist's haste makes this hero act before everyone in that round.
// `evading`: a scout's shadow step; the first enemy hit on this hero before its next turn misses.
// Talents: `evadeExtra` = further hits a doubled shadow step dodges; `reflect` = a ward that strikes back once when it absorbs a hit.
// `evadePhysical` is kept for serializable compatibility; `fell` = downed during this
// battle (only those can be revived); `revivedRound` = revived this round (acts from the next one);
// `empowered` = the alchemist fury tonic adds a percent to hits until the end of `round`;
// `baton` = the alchemist's haste (save v52): this hero's next action deals/heals/shields this percent more, then it is spent.
export interface HeroState { id: string; hp: number; barrier: number; cooldowns: Partial<Record<ActionId, number>>; bossUsedRound?:number; hastedRound?: number; evading?: boolean; evadeExtra?: number; evadePhysical?: boolean; reflect?: { heroId: string; amount: number };
  petBarrier?: { amount: number; through: number };
  fell?: boolean; revivedRound?: number; empowered?: { percent: number; round: number }; baton?: number;
  // Knight challenge (save v53): damage `enemyId` dealt this knight since; added to his next hit (capped), then spent.
  grudge?: { enemyId: string; amount: number };
  // Priest sanctuary (save v53): lasting for the battle; the first downing hit leaves 1 HP and heals, then it is spent.
  sanctum?: { heroId: string };
  // Saint last light (OD-66, save v79): the first downing hit before the saint's next turn leaves this ally at 1 HP (Corin's
  // p4: at 15% of max HP). `round`: the round it was cast; it lapses when the saint acts again or after the next round.
  lastlight?: { heroId: string; round: number };
  // Mage (save v55): `shard` = a crystal aegis barrier that strikes back `amount` at the foe that breaks it; `arcane` =
  // Eira's arcane charges (0–ARCANE_MAX) from bolts that landed, spent by the arcane release.
  shard?: { heroId: string; amount: number }; arcane?: number;
  // Warden (save v55): damage taken since his last command, for the rune slam.
  bruise?: number;
  // Scout (save v56): `coated` = hits left that poison.
  coated?: number;
  // Dancer rework (save v48): `beats` a dancer's beats (0–BEAT_MAX); `echo` the dancer bound to this ally by duet (her
  // echo follows its next skill up to `until`);
  // `quickened` skills a dance already quickened since their last use, `quickenedBattle` the once-per-battle ones.
  beats?: number; echo?: { heroId: string; percent: number; until: number }[];
  quickened?: ActionId[]; quickenedBattle?: ActionId[];
  // Recruit trees: `exposed` = hits taken are raised by a percent until the end of `round` (alchemist fury tonic);
  // `solo` = this hero gets the bard's playing song three times over until the end of `round`.
  exposed?: { percent: number; round: number }; solo?: { heroId: string; round: number; half?: boolean };
  // Skill audit (save v42): a priest's lasting blessing heals `amount` as each round up to `until` begins.
  evadeBy?: string;
  // P03 Martial chi (0–3, battle only): built by own hits that remove HP, spent by finishing skills. `chiLocked`
  // (Kael's perfect fist): his next command builds no chi.
  chi?: number; chiLocked?: boolean;
  renew?: { heroId: string; amount: number; until: number } }
// `delayedRound`: an archer's hindering shot sends this enemy to the end of that round's queue (`delayedAlso`: a heavy
// hinder's second round). `drawnBy`: a warden's tremor turns its move in `round` onto him.
// `corrodeBonus`: the bonus of the flask that corroded it (talents can raise it; missing = the rule's value).
// `steadyRound` (boss steadfast): the last round a boss whose turn was cancelled cannot be interrupted again.
// `absent`: a reserve not yet summoned (kept at 0 HP, so it is out of the queue and the target lists).
// `phase`/`phaseRound`: how many boss phases have begun, and the round the latest began (its cycle counts from there).
// `interruptedBy`: the hero whose Bash/Sigil cancelled that turn. `weaken`: its next move is cut by this percent
// (archer heavy hinder). `dispelledUntil`: a mage's dispel switches off its veilguard while the round is below this.
// `staggerRound` (P11-05 R1): its move in that round is staggered (a breakable charge was cancelled). `summonedRound`: a
// summon move brought it back that round, so it acts from the next.
// PET-4 (OD-63, docs/design/PET_SYSTEM_ANALYSIS_TH.md §5.1/§5.2b/§5.4): one pet per expedition assists as every
// `every`-th round ends (3, 6, 9 …) with a fixed `power` (content value at the pet's level, already resolved by the world).
// It is never in the SPD queue, has no HP, is never a target, and never takes fatigue, crits or randomness.
export type PetAssist = 'strike' | 'heal' | 'expose' | 'shield' | 'hasten' | 'groupHeal';
export interface BattlePet { kind: string; assist: PetAssist; power: number; every: number; level?: number }
// `exposed` (PET-4 moth): every hero hit on this foe adds `amount` while `until` > the round.
export interface EnemyState { id: string; hp: number; markedUntil: number; absent?: boolean; staggerRound?: number; summonedRound?: number; phase?: number; phaseRound?: number; interruptedRound?: number; interruptedBy?: string; steadyRound?: number; delayedRound?: number; corrodedUntil?: number; corrodeBonus?: number;
  // `clash`: a martial stored fist (save v54) takes `amount` off this foe's next hit on that hero.
  clash?: { heroId: string; amount: number };
  // Scout poison (save v56): `stacks` bite each round end up to round `until`.
  venom?: { heroId: string; stacks: number; until: number };
  weaken?: number; dispelledUntil?: number; delayedAlso?: number; drawnBy?: { heroId: string; round: number };
  // Map 4 Water Veil: how many of this foe's mends have landed (each heals less: `mend` / (1 + mended)); missing = none.
  mended?: number;
  crystalArmor?: { until: number; hits: number };
  surrendered?: true;
  exposed?: { amount: number; until: number };
  // PET-6: HP this foe lost to the pet's own strikes (missing = none), so a World Boss attempt can leave it uncounted.
  petDealt?: number;
  // P03 Hexer curses: stacks (1–3) per hexer, ticking as each round up to `until` ends (a pull ticks one at once). `threaded`: hexers whose first-thread
  // bonus (Wynne p1) this foe has already received.
  hexes?: { heroId: string; stacks: number; until: number }[]; threaded?: string[];
  // Seer rework (save v51): `cycleLag` = rounds its move cycle runs late (each Turn Cycle delay adds one); `postpone` = the
  // delay a Seer set: in `round` the foe uses the move `skip` places on in its cycle (the move after the delayed one, or
  // after a charge and its strike), and the delayed move(s) land in the rounds after, up to `until`, and cannot be delayed
  // again before then. `deflect`: its next normal single-target
  // move while the round is at most `until` lands on `recipientId` (another foe) instead of a hero.
  cycleLag?: number; postpone?: { heroId: string; round: number; skip: number; until: number }; deflect?: { heroId: string; recipientId: string; until: number };
  // Spear shove (`halt`, save v50): this front-row foe stands in the back row (and `partnerId`, the back-row foe of its
  // column, in the front row) until its own next turn ends; `shoveLock`: it cannot be shoved again before this round.
  shoved?: { heroId: string; partnerId?: string }; shoveLock?: number }
// `stoned`: a warden's guardian stone turned this move from the covered ally to him.
// `delayedMove` (Seer delay, save v51): this move stands in for the named big move, which comes next round;
// `delayedOnce`: this big move was delayed already and cannot be delayed again.
// `staggeredMove`: the move a stagger replaced. `court`: the court bonus percent already in `damage` (P11-05 R2).
export interface Intent extends IntentDefinition { targetId: string; beat: number; round: number; stoned?: boolean; stoneTargetId?: string; delayedMove?: string; delayedOnce?: boolean;
  staggeredMove?: string; court?: number }
// Party condition carried in from the expedition. Missing ids start at max HP.
export interface BattleEntry { hp: Readonly<Record<string, number>> }
// `recipientId` (Seer deflect): the foe the move is bent onto.
export interface Command { beat: number; heroId: string; action: ActionId; targetId: string; cooldownAction?: ActionId; cooldownTargetId?: string; recipientId?: string }
export interface BattleState {
  encounterId: string; beat: number; round: number; order: string[]; turnIndex: number; outcome: Outcome;
  heroes: HeroState[]; enemies: EnemyState[]; intent: Intent | null; commands: Command[];
  // `uses` (Knight twoguard): the guard covers this many hits on the target from any enemy until the knight returns.
  // `all` (Knight stand beside): every hit on the target until the knight's next turn.
  // `alsoId`: Aegis's p4 rouse covers a second ally too.
  guard: { heroId: string; targetId: string; sourceId: string; uses?: number; all?: boolean; rouse?: boolean; alsoId?: string } | null;
  // Spear brace (2C-2): the next physical enemy hit on a front-lane ally is countered.
  // Spear wall (★3): `wall` counters every physical hit on the front lane, not only the first; `stacks` counters landed so far
  // (each cuts later front-lane hits, save v50).
  counter: { heroId: string; wall?: boolean; stacks?: number } | null;
  // Hammer warden taunt (2C-2): from the cast until the warden's next turn, every enemy move aims at him.
  taunt: { heroId: string; round: number } | null;
  // Knight shield wall (skill audit): front-lane allies take less until his next turn; nothing is pulled.
  bulwark?: { heroId: string } | null;
  // Knight challenge (A6): that enemy's move in `round` aims at the knight.
  challenge?: { heroId: string; enemyId: string; round: number } | null;
  // Bard song (2C-2): persists until the bard switches songs, falls or the battle ends.
  // Recruit trees: the song of dread (`dread`) cuts every enemy move while it plays.
  // `since`: the round it began (a sharp note grows with it).
  song: { heroId: string; action: SongId; since?: number } | null;
  // Knight rally (★3): each listed ally's first enemy hit is reduced until the knight's next turn (listed twice: two hits).
  // `low`: Aegis's p3 cuts this ally's hit more.
  rally?: { heroId: string; ids: string[]; low?: string } | null;
  // Priest sanctuary (★3): the ally cannot drop below 1 HP until the priest's next turn.
  sanctuary?: { heroId: string; targetId: string } | null;
  // Knight stand (★5) is used once per battle.
  standUsed?: boolean;
  // Priest solace (talent): the healed ally takes less damage until the priest's next turn.
  solace?: { heroId: string; targetId: string } | null;
  // Dancer deep beat (save v48): the next enemy hit on any hero up to `until` is cut by `percent` (+`low` on a hero below half
  // HP) and the cut comes back at the attacker.
  steady?: { heroId: string; percent: number; low: number; until: number };
  // Heroes whose last-stand equipment has already saved them this battle.
  lastStand?: string[];
  // Heroes who have used their star-veil free cast this battle.
  freeCast?: string[];
  // ---- Release A big trees ----
  // Duelist parry: until her next turn her first physical hit taken is halved and countered (`all`: every hit cut, no counter).
  parry?: { heroId: string; all?: boolean } | null;
  // Priest halo: energy hits on heroes are reduced until her next turn.
  halo?: { heroId: string } | null;
  // Priest long prayer / dawn: as `round` begins, every standing ally heals `amount`.
  prayerEcho?: { heroId: string; round: number; amount: number } | null;
  // Priests who used their once-per-battle revive; `lastPrayer` = the last-prayer capstone has fired.
  revived?: string[]; lastPrayer?: boolean;
  // Spear charge (`warcry`, save v50): from the cast until his next turn he takes more from every hit; `unyielding` = the
  // capstone that keeps him at 1 HP once during a charge has fired.
  charge?: { heroId: string } | null; unyielding?: boolean;
  // Archer pinning volley: the front row screens nothing while the round is at most `round`.
  pinned?: number;
  // Archer tracking shots that fire again as `round` ends (if the target is still standing).
  // `slowFirst`: Mira's p3 aims the repeat at a hindered foe first.
  tracking?: { heroId: string; enemyId: string; round: number; power: number; slowFirst?: boolean }[];
  // Seer falling star (`doubledial`, save v51): strikes every standing foe for `power` as `round` ends, unless its caster
  // fell in the meantime.
  meteors?: { heroId: string; round: number; power: number }[];
  // ---- Recruit big trees (owner 2026-10-23) ----
  // Warden guardian stone: from the cast until his next turn, the first move aimed at each listed ally turns to him and
  // is cut by `percent` (he heals when it holds).
  stone?: { heroId: string; ids: string[]; percent: number; round: number } | null;
  // Bards whose encore (capstone) has already replayed a song this battle.
  encored?: string[];
}
export type SongId = 'valor' | 'mend' | 'dread';
export interface BattleEvent {
  type: 'damage' | 'guard' | 'mark' | 'barrier' | 'heal' | 'interrupt' | 'cancel' | 'down' | 'outcome' | 'brace' | 'counter' | 'delay' | 'corrode' | 'haste' | 'evade' | 'dodge' | 'taunt' | 'song' | 'rally' | 'sigil' | 'sanctuary' | 'stand' | 'finale' | 'resist' | 'phase' | 'summon' | 'charge'
    | 'parry' | 'revive' | 'buff' | 'shove' | 'pin' | 'dispel' | 'weaken' | 'cooldown' | 'chi' | 'hex' | 'deflect' | 'dial' | 'meteor' | 'beat' | 'clash' | 'arcane' | 'venom' | 'stagger';
  text: string; sourceId?: string; targetId?: string; action?: ActionId; amount?: number; absorbed?: number; duration?: number; cause?: 'defeated' | 'interrupted' | 'sealed';
}
// One frame per real actor turn. Only Resolution.state is committed/saved.
export interface TurnStage {
  actorId: string; side: 'hero' | 'enemy'; beat: number; round: number; action?: ActionId; targetId?: string;
  intent: Intent | null; state: BattleState; events: BattleEvent[];
  // Transient authoritative presentation boundaries; never part of BattleState or a save.
  // `after` includes round upkeep/cleanup emitted by advancing this turn.
  before?: BattleState; after?: BattleState;
}
export interface Resolution { initial: BattleState; state: BattleState; events: BattleEvent[]; turns: TurnStage[] }
export interface TurnSlot { actorId: string; side: 'hero' | 'enemy'; round: number; speed: number }
export interface TargetOption { id: string; name: string; valid: boolean; reason: string }
