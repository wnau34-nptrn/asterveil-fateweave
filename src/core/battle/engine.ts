import type { BattlePet, PetAssist, SongId, BossPhase, IntentDefinition, EnemyTrait, HeroGear, TrioPower, ActionId, BattleEntry, GearSpecial, HeroDefinition, PassiveId, TalentCap, TalentRule, HeroState, EnemyState, BattleEvent, BattleState, Command, EncounterDefinition, Intent, Resolution, TargetOption, TurnSlot, TurnStage } from './types';
import { SUPPORT_ROLES } from './types';
import { foeLine, foeLineRows } from './foe-lines';

const living = (state: BattleState, id: string) => [...state.heroes, ...state.enemies].some(a => a.id === id && a.hp > 0);
const definitions = (data: EncounterDefinition) => [...data.heroes, ...data.enemies];
// A hero revived this round stands but acts only from the next round.
const acts = (state: BattleState, id: string) => living(state, id) && state.heroes.find(h => h.id === id)?.revivedRound !== state.round
  && state.enemies.find(e => e.id === id)?.summonedRound !== state.round;
export function roundOrder(state: BattleState, data: EncounterDefinition, round = state.round): string[] {
  // Explicit original index breaks SPD ties, including ties across the two sides.
  // Enemies delayed for this round (archer's hindering shot) act after everyone else.
  // Heroes hasted for this round (alchemist's tonic) act before everyone else.
  const tier = (id: string) => state.enemies.some(e => e.id === id && (e.delayedRound === round || e.delayedAlso === round)) ? 1 : state.heroes.some(h => h.id === id && h.hastedRound === round) ? -1 : 0;
  return definitions(data).map((actor, index) => ({ actor, index })).filter(({ actor }) => living(state, actor.id))
    .sort((a, b) => tier(a.actor.id) - tier(b.actor.id) || b.actor.speed - a.actor.speed || a.index - b.index).map(({ actor }) => actor.id);
}
export function currentActorId(state: BattleState): string | undefined { return state.outcome === 'active' ? state.order[state.turnIndex] : undefined; }
export function currentHeroId(state: BattleState, data: EncounterDefinition): string | undefined {
  const id = currentActorId(state); return data.heroes.some(h => h.id === id) ? id : undefined;
}
// Forecast order assumes today's survivors remain alive. Current-round order is frozen.
// Every hero hit on a corroded enemy gains the flat corrode bonus.
export function corrodeBonus(state: BattleState, data: EncounterDefinition, enemyId: string): number {
  const e = state.enemies.find(foe => foe.id === enemyId);
  return (e?.corrodedUntil ?? 0) > state.round ? e!.corrodeBonus ?? data.rules.corrodeBonus : 0;
}
// ---- Talents (2D-1b): read from the deployed hero definition (world `starred`), like ★5 passives. ----
const talentsOf = (data: EncounterDefinition, heroId: string | undefined) => heroId ? data.heroes.find(h => h.id === heroId)?.talents : undefined;
export const talentRule = (data: EncounterDefinition, heroId: string | undefined, rule: TalentRule): number => talentsOf(data, heroId)?.rules?.[rule] ?? 0;
export const hasCap = (data: EncounterDefinition, heroId: string | undefined, cap: TalentCap): boolean => talentsOf(data, heroId)?.caps?.[cap] !== undefined;
export const capAmount = (data: EncounterDefinition, heroId: string | undefined, cap: TalentCap): number => talentsOf(data, heroId)?.caps?.[cap] ?? 0;
const fraction = (n: number) => Math.round(n * 100) / 100;
// Rule values as this hero has them (talents add to the shared rule).
export const guardReductionOf = (data: EncounterDefinition, heroId: string | undefined): number => fraction(data.rules.guardReduction + talentRule(data, heroId, 'guardReduction') - capAmount(data, heroId, 'twoguard') / 100 + levelPoints(data, heroId, 'guard') / 100);
export const rallyReductionOf = (data: EncounterDefinition, heroId: string | undefined): number => fraction(data.rules.rallyReduction + levelPoints(data, heroId, 'rally') / 100);
// ---- Skill levels (tomes, save v37, docs/design/SKILL_TOMES_TH.md) ----
// A skill with power grows by a percent per level; a percent skill by points; a skill without numbers shields its user.
export type SkillLevelKind = 'power' | 'percent' | 'utility';
const PERCENT_LEVELS: readonly ActionId[] = ['guard', 'rally', 'bulwark', 'halo', 'smoke', 'fury', 'stonearmor', 'guardstone', 'dread', 'duet', 'deepbeat'];
// Revive (owner 2026-11-04, logic audit 5): its levels raise the HP it restores (`revivePoints` per level), not a barrier.
export const skillLevelKind = (data: EncounterDefinition, action: ActionId): SkillLevelKind =>
  PERCENT_LEVELS.includes(action) || action === 'revive' ? 'percent' : data.skills[action].power <= 0 ? 'utility' : 'power';
export const skillLevel = (data: EncounterDefinition, heroId: string | undefined, action: ActionId): number =>
  Math.min(5, Math.max(1, (heroId ? data.heroes.find(h => h.id === heroId)?.skillLevels?.[action] : undefined) ?? 1));
// Steps above Lv1; a mastered (Lv5) skill with a cooldown of 3 or more spends its last step on one round less instead.
export function skillLevelSteps(data: EncounterDefinition, heroId: string | undefined, action: ActionId): { steps: number; cooldown: number } {
  // Revive is once per battle, so a shorter cooldown would be worthless: every level, Lv5 included, adds HP.
  const level = skillLevel(data, heroId, action); const master = level >= 5 && data.skills[action].cooldown >= 3 && action !== 'revive';
  return { steps: master ? 3 : level - 1, cooldown: master ? 1 : 0 };
}
export function skillCooldown(data: EncounterDefinition, heroId: string | undefined, action: ActionId): number {
  let cooldown = data.skills[action].cooldown - skillLevelSteps(data, heroId, action).cooldown;
  if (action === 'cadence') cooldown -= capAmount(data, heroId, 'dancerCadenceQuick');
  if (action === 'duet') cooldown -= capAmount(data, heroId, 'dancerDuetQuick');
  if (action === 'deepbeat' && hasCap(data, heroId, 'dancerDeep')) cooldown++;
  if (action === 'lastlight' && hasCap(data, heroId, 'lastlightTwo')) cooldown++;
  if (action === 'perfectfist' && hasCap(data, heroId, 'martialPerfectHeavy')) cooldown++;
  if (action === 'longthread') cooldown -= capAmount(data, heroId, 'wynne2');
  if (action === 'deflectfate') cooldown -= capAmount(data, heroId, 'seerDeflectQuick');
  if (action === 'turncycle') cooldown -= capAmount(data, heroId, 'seerTurnQuick');
  return Math.max(0, cooldown);
}
function levelPoints(data: EncounterDefinition, heroId: string | undefined, action: ActionId): number {
  return skillLevelKind(data, action) === 'percent' ? skillLevelSteps(data, heroId, action).steps * (action === 'revive' ? data.rules.skillLevel.revivePoints : data.rules.skillLevel.percentPoints) : 0;
}
export const levelBarrier = (data: EncounterDefinition, heroId: string | undefined, action: ActionId): number =>
  skillLevelKind(data, action) === 'utility' ? skillLevelSteps(data, heroId, action).steps * data.rules.skillLevel.barrier : 0;
// Knight endless counter (A6 capstone): every guarded hit is answered with the cap plus a share of his Attack.
export const GUARD_COUNTER_ATTACK = 0.2;
export const guardCounterPower = (data: EncounterDefinition, heroId: string): number =>
  capAmount(data, heroId, 'guardcounter') + Math.round((data.heroes.find(h => h.id === heroId)?.attack ?? 0) * GUARD_COUNTER_ATTACK);
export const tauntReductionOf = (data: EncounterDefinition, heroId: string | undefined): number =>
  fraction((hasPassive(data, heroId, 'stoneskin') ? data.rules.stoneskinReduction : data.rules.tauntReduction) + talentRule(data, heroId, 'tauntReduction'));
// Corrode grows with the alchemist's Support (docs/STATS_DESIGN.md: Acid Flask "Attack / Support"); talents add flat.
export const corrodeBonusOf = (data: EncounterDefinition, heroId: string | undefined): number =>
  Math.round(data.rules.corrodeBonus * (100 + (data.heroes.find(h => h.id === heroId)?.skillBonus ?? 0)) / 100) + talentRule(data, heroId, 'corrodeBonus') + capAmount(data, heroId, 'toma1');
export const ambushBonusOf = (data: EncounterDefinition, heroId: string | undefined): number => data.rules.ambushBonus + talentRule(data, heroId, 'ambushBonus');
// Every hero hit adds the target's corrosion and the bard's song of valor while it plays.
// A foe exposed by the moth takes its extra damage while the exposure lasts.
export const hitBonus = (state: BattleState, data: EncounterDefinition, enemyId: string): number =>
  corrodeBonus(state, data, enemyId) + (state.song?.action === 'valor' ? songPower(data, state.song.heroId, 'valor') + valorHeld(state, data) : 0) + exposedBonus(state, enemyId);
// Lio's p2 (OD-29): a song of valor that has played two rounds or more adds a little more.
const valorHeld = (state: BattleState, data: EncounterDefinition): number =>
  state.song && state.round - (state.song.since ?? state.round) >= 2 ? capAmount(data, state.song.heroId, 'lio2') : 0;
const exposedBonus = (state: BattleState, enemyId: string): number => {
  const x = state.enemies.find(e => e.id === enemyId)?.exposed; return x && x.until > state.round ? x.amount : 0;
};
// ★5 passives are read from the deployed hero definition (world `starred`).
export const hasPassive = (data: EncounterDefinition, heroId: string | undefined, passive: PassiveId): boolean =>
  !!heroId && data.heroes.find(h => h.id === heroId)?.passive === passive;
// A bard's song (resound ★5 makes it stronger). The song of dread is a percent cut to every enemy move.
export function songPower(data: EncounterDefinition, heroId: string, action: SongId): number {
  const power = skillPower(data, heroId, action);
  return hasPassive(data, heroId, 'resound') ? Math.round(power * (1 + data.rules.resound)) : power;
}
// Who acts on which target: the UI and the resolver share these groups.
export type TargetKind = 'self' | 'ally' | 'party' | 'enemies' | 'enemy';
export function targetKind(action: ActionId): TargetKind {
  if (action === 'prayer' || action === 'aegis' || action === 'rounddance' || action === 'deepbeat') return 'party';
  if (['volley', 'bomb', 'sweep', 'storm', 'pin', 'knives', 'tremor', 'quake', 'saintarc', 'circlefist', 'wovenhex', 'tollring', 'closingstep'].includes(action)) return 'enemies';
  if (['taunt', 'valor', 'mend', 'rally', 'spearwall', 'finale', 'bulwark', 'parry', 'halo', 'dread', 'stonearmor', 'rouse'].includes(action)) return 'self';
  if (['guard', 'ward', 'heal', 'haste', 'sanctuary', 'bless', 'revive', 'fury', 'decoy', 'guardstone', 'solo', 'cadence', 'duet', 'communion', 'sharewound'].includes(action)) return 'ally';
  return 'enemy';
}
// Front-row foes screen the back row (owner 2026-10-22): while a front foe stands, a front-lane hero's single-target
// move reaches only the front row unless it is a reach skill; back-lane heroes reach every foe and area moves hit all.
// A mage's piercing bolt (tree modifier) also reaches, and an archer's pinning volley stops the screen for a while.
export const REACH_SKILLS: readonly ActionId[] = ['pierce', 'mark', 'backstab', 'challenge', 'lunge', 'warcry', 'brace', 'dispel'];
// P02: `f3`/`b3` are appended; the first four keep their order. A side fields at most MAX_SIDE actors at once and
// at most ROW_SLOTS foes stand in a row (reserves count only once summoned).
export const ENEMY_SLOTS = ['f1', 'f2', 'b1', 'b2', 'f3', 'b3'] as const;
export const MAX_SIDE = 5; export const ROW_SLOTS = 3;
// Fatigue (P02, OD-11): a tired hero's hits and direct heals are cut by its percent.
export const tired = (data: EncounterDefinition, heroId: string | undefined, amount: number): number => {
  const cut = heroId ? data.heroes.find(h => h.id === heroId)?.fatigue ?? 0 : 0;
  return cut ? Math.max(amount > 0 ? 1 : 0, Math.round(amount * (100 - cut) / 100)) : amount;
};
// Afterglow (★5) / the mender set: overflow healing becomes a barrier up to the larger cap. A full-HP ally may be healed
// only when that barrier would grow (owner 2026-11-04, logic audit 4).
export const overflowCap = (data: EncounterDefinition, heroId: string): number =>
  Math.max(hasPassive(data, heroId, 'afterglow') ? data.rules.afterglowCap : 0, data.heroes.find(h => h.id === heroId)?.gear?.overflowCap ?? 0);
export const overflowBarrier = (data: EncounterDefinition, heroId: string, target: { barrier: number }): number => {
  const cap = overflowCap(data, heroId); return cap ? Math.min(cap, tired(data, heroId, skillPower(data, heroId, 'heal'))) - target.barrier : 0;
};
// The row a foe stands in now: its slot's row, swapped while a spear's shove (save v50) holds it or its column partner.
export function foeRow(state: BattleState, data: EncounterDefinition, enemyId: string): 'front' | 'back' | undefined {
  const foe = state.enemies.find(e => e.id === enemyId);
  if (foe?.shoved) return 'back';
  if (state.enemies.some(e => e.hp > 0 && e.shoved?.partnerId === enemyId)) return 'front';
  return data.enemies.find(e => e.id === enemyId)?.row;
}
export function screened(state: BattleState, data: EncounterDefinition, heroId: string, action: ActionId, enemyId: string): boolean {
  const hero = data.heroes.find(h => h.id === heroId);
  if (!hero || hero.lane === 'back' || REACH_SKILLS.includes(action) || foeRow(state, data, enemyId) !== 'back') return false;
  if ((action === 'bolt' && hasCap(data, heroId, 'piercebolt')) || (state.pinned ?? 0) >= state.round) return false;
  return state.enemies.some(e => e.hp > 0 && foeRow(state, data, e.id) === 'front');
}
// Content check: foes in distinct slots, 1–5 on the field at the start and at most three per row, each row matching its
// slot, every foe with a move.
export function encounterProblems(data: EncounterDefinition): string[] {
  const problems: string[] = []; const ids = data.enemies.map(e => e.id);
  const fielded = data.enemies.filter(e => !e.reserve);
  if (!ids.length || fielded.length > MAX_SIDE) problems.push(`${data.id}: ${fielded.length} foes`);
  if (new Set(ids).size !== ids.length) problems.push(`${data.id}: repeated slot`);
  for (const e of data.enemies) {
    if (!ENEMY_SLOTS.includes(e.id) || e.row !== (e.id.startsWith('f') ? 'front' : 'back')) problems.push(`${data.id}: ${e.id} row ${e.row}`);
    if (!data.intents.some(i => i.sourceId === e.id)) problems.push(`${data.id}: ${e.id} has no move`);
  }
  for (const i of data.intents) if (!ids.includes(i.sourceId as never)) problems.push(`${data.id}: move from missing ${i.sourceId}`);
  // Phases belong to a boss; they summon only reserves, and reserves come only from a phase.
  for (const p of data.phases ?? []) {
    if (!data.enemies.find(e => e.id === p.sourceId)?.boss) problems.push(`${data.id}: phase on a non-boss ${p.sourceId}`);
    for (const slot of [...p.summon ?? [], ...p.hardSummon ?? []]) if (!data.enemies.find(e => e.id === slot)?.reserve) problems.push(`${data.id}: summons non-reserve ${slot}`);
  }
  // P11-05: a summon move brings back other foes of the encounter; a court counts other foes of the encounter.
  for (const i of data.intents) for (const slot of i.summon ?? []) if (slot === i.sourceId || !ids.includes(slot)) problems.push(`${data.id}: ${i.sourceId} summons ${slot}`);
  for (const e of data.enemies) for (const slot of e.court?.by ?? []) if (slot === e.id || !ids.includes(slot)) problems.push(`${data.id}: ${e.id} court ${slot}`);
  const summoned = (id: string) => (data.phases ?? []).some(p => [...p.summon ?? [], ...p.hardSummon ?? []].includes(id as never)) || data.intents.some(i => i.summon?.includes(id as never));
  for (const e of data.enemies.filter(x => x.reserve)) if (!summoned(e.id)) problems.push(`${data.id}: reserve ${e.id} is never summoned`);
  if (!data.enemies.some(e => !e.reserve)) problems.push(`${data.id}: no foe on the field`);
  // Owner 2026-11-20: a boss stands in the centre of its side with at most four escorts (reserves included) and no foe
  // behind it in its line, so the escorts take the four corners and spear lines stay straight.
  const boss = data.enemies.find(e => e.boss);
  if (boss) {
    if (data.enemies.length > MAX_SIDE) problems.push(`${data.id}: ${data.enemies.length - 1} escorts`);
    if (boss.row !== 'front' || data.enemies.some(e => e !== boss && foeLine(e.id) === foeLine(boss.id))) problems.push(`${data.id}: a foe in the boss's line`);
  }
  return problems;
}
// Bosses resist control (owner 2026-10-22): a boss (`boss`) whose turn was cancelled is steadfast for its next two rounds,
// and an `unstoppable` signature move can never be cancelled. Bash and Sigil still deal their damage.
export function interruptBlock(state: BattleState, data: EncounterDefinition, enemyId: string, intent: Intent | null | undefined): '' | 'steadfast' | 'unstoppable' {
  if (!intent) return '';
  if (intent.unstoppable) return 'unstoppable';
  return data.enemies.find(e => e.id === enemyId)?.boss && intent.round <= (state.enemies.find(e => e.id === enemyId)?.steadyRound ?? 0) ? 'steadfast' : '';
}
export const STEADFAST_ROUNDS = 2;
const resistEvent = (heroId: string, enemyId: string, why: 'steadfast' | 'unstoppable'): BattleEvent =>
  ({ type: 'resist', sourceId: heroId, targetId: enemyId, text: why === 'unstoppable' ? 'Unstoppable move.' : 'Steadfast boss.' });
// A scout's ambush strikes harder at an enemy that still has its turn ahead in the current round.
export const ambushBonus = (state: BattleState, data: EncounterDefinition, enemyId: string, heroId?: string): number =>
  state.order.indexOf(enemyId) > state.turnIndex ? ambushBonusOf(data, heroId) : 0;
// Magical damage and support use Magic Power (legacy field `skillBonus`); physical damage uses
// Attack (`damageBonus`). Flat talent bonuses and skill levels keep their existing order.
export const SUPPORT_SKILLS: readonly ActionId[] = ['ward', 'heal', 'prayer', 'valor', 'mend', 'bless', 'aegis', 'cadence'];
export const MAGIC_DAMAGE_SKILLS: readonly ActionId[] = ['bolt', 'sigil', 'storm', 'dispel', 'acid', 'bomb', 'catalyst', 'finale', 'note', 'threadhex', 'lifetoll', 'tollring', 'starneedle', 'crossing', 'readorbit', 'turncycle'];
export const usesMagicPower = (action: ActionId): boolean => SUPPORT_SKILLS.includes(action) || MAGIC_DAMAGE_SKILLS.includes(action);
// Percent skills (bulwark, halo, blessing, war cry, revive): their power is a percent that only talents raise.
export const PERCENT_SKILLS: readonly ActionId[] = ['bulwark', 'halo', 'revive', 'smoke', 'fury', 'stonearmor', 'guardstone', 'dread', 'duet', 'deepbeat'];
export function skillPower(data: EncounterDefinition, heroId: string, action: ActionId): number {
  const hero = data.heroes.find(h => h.id === heroId);
  // Skill levels: a percent skill gains points, a skill with power a percent on top of its Attack/Support bonus.
  if (PERCENT_SKILLS.includes(action)) return data.skills[action].power + (hero?.talents?.power?.[action] ?? 0) + levelPoints(data, heroId, action);
  const bonus = (usesMagicPower(action) ? hero?.skillBonus : hero?.damageBonus) ?? 0;
  const level = skillLevelKind(data, action) === 'power' ? skillLevelSteps(data, heroId, action).steps * data.rules.skillLevel.powerPercent : 0;
  return Math.max(0, Math.round(data.skills[action].power * (100 + bonus + level) / 100) + (hero?.talents?.power?.[action] ?? 0));
}
// Spear brace (save v50): the strike at once scales like the brace's own power (Attack bonus and skill level), without
// the counter-only node.
export function braceStrikePower(data: EncounterDefinition, heroId: string): number {
  const hero = data.heroes.find(h => h.id === heroId);
  const level = skillLevelKind(data, 'brace') === 'power' ? skillLevelSteps(data, heroId, 'brace').steps * data.rules.skillLevel.powerPercent : 0;
  return Math.round(BRACE_STRIKE * (100 + (hero?.damageBonus ?? 0) + level) / 100);
}
export const finaleHealPower = (data: EncounterDefinition, heroId: string): number =>
  Math.round(data.rules.finaleHeal * (100 + (data.heroes.find(h => h.id === heroId)?.skillBonus ?? 0) + skillLevelSteps(data, heroId, 'finale').steps * data.rules.skillLevel.powerPercent) / 100);
// Extra damage a hero's own hits gain from its capstones (duelist deep mark, archer hunter) and mark-hunter gear.
export function talentHitBonus(state: BattleState, data: EncounterDefinition, heroId: string, enemy: EnemyState): number {
  const marked = enemy.markedUntil > state.round;
  const fresh = state.order.indexOf(enemy.id) > state.turnIndex ? data.heroes.find(h => h.id === heroId)?.gear?.freshHit ?? 0 : 0;
  return (marked ? capAmount(data, heroId, 'deepmark') + (hasGear(data, heroId, 'markhunter') ? GEAR_MARK_HUNTER : 0) : 0)
    + (isDelayed(enemy, state.round) ? capAmount(data, heroId, 'hunter') : 0) + fresh + (marked ? sharedMark(state, data, heroId) : 0)
    // Scout opportunist (capstone): her hits on a foe still to act this round.
    + (state.order.indexOf(enemy.id) > state.turnIndex ? capAmount(data, heroId, 'opportunist') : 0);
}
// ---- Recruit big trees (owner 2026-10-23, docs/design/SKILL_TREES_ALL_TH.md, draft numbers) ----
// Catalyst (save v52): a corroded target's acid works once at once (CATALYST_PER_ROUND) without being spent, and
// CATALYST_SPLASH% of the hit lands on its neighbours; haste passes the baton (HASTE_BATON% on the ally's next action);
// smoke on a corroded target spreads half its cut to the neighbours. Disarm: a physical next move is cut; tremor: every front foe (or the back row when
// the front is empty) takes its power and its next move is drawn onto the warden (`drawnBy`), not cut;
// guardian stone heals the warden when it holds; a finale of dread shields allies; solo triples the song.
export const CATALYST_PER_ROUND = 8; export const CATALYST_SPLASH = 50; export const HASTE_BATON = 50; export const DISARM_MULTIPLIER = 1.6;
export const NOTE_PER_ROUND = 3; export const NOTE_MAX_ROUNDS = 3;
// Knight small fixes (save v53): a challenge also hits and its foe's damage on the knight until his next turn adds to his next hit (at most CHALLENGE_GRUDGE_MAX);
// a rouse cover takes ROUSE_CUT% less.
export const CHALLENGE_GRUDGE_MAX = 15; export const ROUSE_CUT = 20;
// Priest small fixes (save v53): a sanctuary stays on its ally for the battle; the first hit that would down it leaves it
// at 1 HP and heals SANCTUARY_HEAL at once. A blessing heals its power now and again as the next round begins.
export const SANCTUARY_HEAL = 10;
export const isDelayed = (enemy: EnemyState, round: number): boolean => Math.max(enemy.delayedRound ?? 0, enemy.delayedAlso ?? 0) >= round;
// Save v54: a solo doubles the song (was ×3) and Lio plays a SOLO_NOTE-power sharp note at the lowest-HP foe he can reach;
// a finale is FINALE_PER_ROUND% stronger per round its song has played (as the sharp note counts them, at most NOTE_MAX_ROUNDS).
// Mage small fixes (save v55): a crystal aegis shard strikes back AEGIS_SHARD at the foe that breaks it; each bolt that
// lands gives Eira an arcane charge (at most ARCANE_MAX) and the arcane release spends them all, DISPEL_PER_CHARGE each.
// Warden (save v55): a rune slam adds SLAM_GRUDGE% of the damage Brann took since his last command (at most SLAM_GRUDGE_MAX).
// Scout assassin rework (save v56; the shadow step is kept, owner 2026-11-06): the blade storm is BLADE_HITS separate hits; the poison coat makes her next COAT_HITS hits
// each add a poison stack (at most VENOM_MAX a foe, VENOM_TICK a stack as each round ends, for VENOM_ROUNDS rounds); the
// venom burst pops every stack for VENOM_BURST each and splashes half onto the foe's row neighbours.
export const BLADE_HITS = 4; export const COAT_HITS = 3;
export const VENOM_MAX = 3; export const VENOM_TICK = 3; export const VENOM_ROUNDS = 2; export const VENOM_BURST = 6;
export const SLAM_GRUDGE = 30; export const SLAM_GRUDGE_MAX = 15;
export const slamGrudge = (taken: number): number => Math.min(SLAM_GRUDGE_MAX, Math.floor(taken * SLAM_GRUDGE / 100));
export const AEGIS_SHARD = 4; export const ARCANE_MAX = 3; export const DISPEL_PER_CHARGE = 8;
// Eira's p4 (OD-29): each charge of a capped arcane release deals this much less.
export const EIRA_STEADY_CUT = 2;
export const SOLO_NOTE = 6; export const FINALE_PER_ROUND = 20;
export const GUARD_STONE_HEAL = 6; export const DREAD_FINALE = 10; export const SOLO_TIMES = 2; export const FURY_EXPOSED = 10;
// Alchemist chain reaction (capstone): a corroded foe that falls passes its corrosion to another standing foe of its row
// (else any other standing foe).
function chainReaction(state: BattleState, data: EncounterDefinition, foe: EnemyState, events: BattleEvent[]): void {
  if (foe.hp > 0 || (foe.corrodedUntil ?? 0) <= state.round) return;
  const alchemist = data.heroes.find(h => hasCap(data, h.id, 'chainreaction') && living(state, h.id)); if (!alchemist) return;
  const others = state.enemies.filter(e => e.hp > 0 && e.id !== foe.id); const row = (id: string) => foeRow(state, data, id);
  const next = others.find(e => row(e.id) === row(foe.id)) ?? others[0]; if (!next) return;
  next.corrodedUntil = Math.max(next.corrodedUntil ?? 0, foe.corrodedUntil!); next.corrodeBonus = Math.max(next.corrodeBonus ?? 0, foe.corrodeBonus ?? data.rules.corrodeBonus);
  delete foe.corrodedUntil; delete foe.corrodeBonus;
  events.push({ type: 'corrode', sourceId: alchemist.id, targetId: next.id, amount: next.corrodeBonus, text: 'Chain reaction.' });
}
// A foe's neighbours (save v52): the nearest standing foe on each side of it in its current row, empty cells skipped. Owner
// 2026-11-20: "each side" follows the field rows its lines stand in (`foeLineRows`), so the neighbours are the foes drawn
// next to it (before: slot numbers, which put f1 and f2 together around a middle f3).
export function foeNeighbours(state: BattleState, data: EncounterDefinition, enemyId: string): EnemyState[] {
  const row = foeRow(state, data, enemyId); const rows = foeLineRows(data.enemies); const at = rows.get(foeLine(enemyId));
  if (at === undefined) return [];
  const mates = state.enemies.filter(e => e.hp > 0 && e.id !== enemyId && foeRow(state, data, e.id) === row && rows.has(foeLine(e.id)));
  const place = (e: EnemyState) => rows.get(foeLine(e.id))!;
  const above = mates.filter(e => place(e) < at).sort((a, b) => place(b) - place(a))[0];
  const below = mates.filter(e => place(e) > at).sort((a, b) => place(a) - place(b))[0];
  return [above, below].filter((e): e is EnemyState => !!e);
}
// Duelist shared mark (tree modifier): allies' hits on a marked foe gain her bonus.
const sharedMark = (state: BattleState, data: EncounterDefinition, heroId: string): number =>
  data.heroes.filter(h => h.id !== heroId && living(state, h.id)).reduce((n, h) => Math.max(n, capAmount(data, h.id, 'sharedmark')), 0);
// Duelist parry: the first physical hit taken until her next turn is cut by this share and answered with its power.
export const PARRY_REDUCTION = 0.5;
// A cooldown counted down by one round (spear fury, endless dance).
function shorten(hero: HeroState | undefined, action: ActionId, round: number): void {
  const at = hero?.cooldowns[action]; if (at === undefined) return;
  if (at - 1 <= round) delete hero!.cooldowns[action]; else hero!.cooldowns[action] = at - 1;
}
// C12: cooldowns are absolute rounds. Only equipped, still-cooling non-dance skills qualify.
export const DANCE_SKILLS: readonly ActionId[] = ['cadence', 'duet', 'rounddance', 'deepbeat', 'echofoot', 'closingstep'];
// Dancer rework (owner 2026-11-05, docs/validation/skill-rework-2026-11-05): only cadence still recovers a cooldown, under the
// quicken cap below. Duet binds an ally for an echo (`HeroState.echo`); every other ally's skill gives each standing dancer one
// beat (`HeroState.beats`, cap BEAT_MAX) that round dance, deep beat and echo foot also add to and closing step spends.
export const BEAT_MAX = 3;
// Spear rework (save v50, draft numbers): brace strikes its target BRACE_STRIKE at once, then stands braced; each landed spear-wall counter cuts later front-lane hits SPEARWALL_STEP% (up to
// SPEARWALL_MAX counters); the pinning spear (`hold`) cuts its target's next move PIN_PERCENT% (the back-to-the-wall node adds
// its amount); the charge (`warcry`) leaves him taking CHARGE_EXPOSED% more until his next turn; a shove (`halt`) cannot
// move the same foe again for SHOVE_LOCK rounds; a pierce carries PIERCE_BEHIND% on to the foe behind its target.
export const BRACE_STRIKE = 8, SPEARWALL_STEP = 5, SPEARWALL_MAX = 3, PIN_PERCENT = 30, CHARGE_EXPOSED = 20, SHOVE_LOCK = 2, PIERCE_BEHIND = 50;
export const DEEP_BEAT_LOW = 10;
export const ROUND_PAIR_BONUS = 4;
// Quicken cap: a skill is quickened at most once per use, never to before the round after its use; revive and skills
// with a base cooldown of 4 or more at most once per battle.
export function quickenable(data: EncounterDefinition, target: HeroState, action: ActionId): boolean {
  const once = action === 'revive' || data.skills[action].cooldown >= 4;
  return !(once ? target.quickenedBattle : target.quickened)?.includes(action);
}
export function cooldownTargets(state: BattleState, data: EncounterDefinition, heroId: string): ActionId[] {
  const actor = state.heroes.find(h => h.id === heroId); const def = data.heroes.find(h => h.id === heroId);
  if (!actor || actor.hp <= 0 || !def) return [];
  return def.actions.filter(a => a !== 'attack' && !DANCE_SKILLS.includes(a) && (actor.cooldowns[a] ?? 0) > state.round && quickenable(data, actor, a)
    && skillCooldown(data, heroId, a) >= 2)
    .sort((a, b) => actor.cooldowns[b]! - actor.cooldowns[a]! || def.actions.indexOf(a) - def.actions.indexOf(b));
}
// Saint rework (OD-66, save v78). Communion names an ally: Corin strikes the first foe in the announced plan that aims at
// that ally (a whole-party move does not count), if she can reach it; otherwise the first foe she can reach.
export function communionFoe(state: BattleState, data: EncounterDefinition, heroId: string, allyId: string): string | undefined {
  const reach = (id: string) => !!state.enemies.find(e => e.id === id && e.hp > 0) && !screened(state, data, heroId, 'communion', id);
  const living = state.enemies.filter(e => e.hp > 0).length;
  const aimed = plannedIntents(state, data, Math.max(1, living)).find(i => !i.all && !i.special && i.targetId === allyId && reach(i.sourceId));
  return aimed?.sourceId ?? data.enemies.find(e => reach(e.id))?.id;
}
// Shared wound: no hit. Corin pays a share of her max HP (at least 1) and the ally gains `gift` (1.5×, 2× with c2y),
// never more than the ally is missing. Corin's p3 pays only what the gift needs.
export const SHARE_COST = 15, SHARE_COST_LIGHT = 10, SHARE_COST_DEEP = 20;
export function shareWound(state: BattleState, data: EncounterDefinition, heroId: string, allyId: string): { cost: number; gift: number } {
  const me = data.heroes.find(h => h.id === heroId)!; const def = data.heroes.find(h => h.id === allyId);
  const ally = state.heroes.find(h => h.id === allyId);
  const deep = hasCap(data, heroId, 'shareDeep');
  const percent = deep ? SHARE_COST_DEEP : hasCap(data, heroId, 'shareLight') ? SHARE_COST_LIGHT : SHARE_COST;
  const full = Math.max(1, Math.floor(me.maxHp * percent / 100)); const times = deep ? 2 : 1.5;
  const gift = !def || !ally || ally.hp <= 0 ? 0 : Math.min(tired(data, heroId, Math.floor(full * times)), def.maxHp - ally.hp);
  const cost = hasCap(data, heroId, 'metta3') ? Math.max(1, Math.min(full, Math.ceil(gift / times))) : full;
  return { cost, gift };
}
// Vow strike (OD-66): with an ally under the threshold, 45% goes to them and what overflows becomes a barrier up to this
// share of their max HP. Last light: Corin's p4 leaves the saved ally at this share of max HP.
export const VOW_SHIELD = 20, VOW_PERCENT = 45, LAST_LIGHT_P4 = 15;
export const vowThresholdOf = (data: EncounterDefinition, heroId: string): number => capAmount(data, heroId, 'vowThreshold') || 40;
// A last light lapses when its saint acts again (cleared then) or once the round after its cast has passed.
export function lastLightOf(state: BattleState, h: HeroState): HeroState['lastlight'] {
  return h.lastlight && h.lastlight.round + 1 >= state.round ? h.lastlight : undefined;
}
// Explicit spell overrides do not gain the base-only conversion cap a second time.
export function saintRatioOf(data: EncounterDefinition, heroId: string, action: ActionId = 'attack'): number {
  if (action === 'communion') return 50 + capAmount(data, heroId, 'communionRatio') + capAmount(data, heroId, 'metta1');
  return 30 + capAmount(data, heroId, 'saintRatio');
}
// ---- P03 Martial (docs/design/ROSTER_30_TH.md §3, draft numbers) ----
// Chi 0–3 starts every battle at 0. A command that removes HP from at least one foe adds 1 once afterwards (however many
// hits); finishing skills spend chi and build none back. Chi never touches SPD or turns.
export const CHI_MAX = 3;
export const RELEASE_PER_CHI = 8;
export const chiOf = (state: BattleState, heroId: string): number => state.heroes.find(h => h.id === heroId)?.chi ?? 0;
// What a skill spends: `all` = every point (at least one), otherwise a fixed amount.
// Save v54: the circle fist costs 1 chi, or CIRCLE_HP_PERCENT of Kael's max HP when he has none (never below 1 HP).
export const CIRCLE_HP_PERCENT = 10;
export const chiCost = (action: ActionId): number | 'all' => action === 'releasefist' ? 'all' : action === 'circlefist' ? 1 : action === 'perfectfist' ? 3 : 0;
export const circleHpCost = (data: EncounterDefinition, heroId: string): number => Math.ceil(data.heroes.find(h => h.id === heroId)!.maxHp * CIRCLE_HP_PERCENT / 100);
export const CHI_SPENDERS: readonly ActionId[] = ['releasefist', 'circlefist', 'perfectfist'];
// Power of a release paying `paid` chi: base plus the per-point power, both grown by Attack and the skill level.
export function releasePower(data: EncounterDefinition, heroId: string, paid: number): number {
  const hero = data.heroes.find(h => h.id === heroId);
  const percent = 100 + (hero?.damageBonus ?? 0) + skillLevelSteps(data, heroId, 'releasefist').steps * data.rules.skillLevel.powerPercent;
  const raw = data.skills.releasefist.power + paid * RELEASE_PER_CHI;
  return Math.round(raw * percent / 100) + (hero?.talents?.power?.releasefist ?? 0) + paid * capAmount(data, heroId, 'martialReleasePer')
    + (paid === CHI_MAX ? capAmount(data, heroId, 'kael3') : 0);
}
// ---- P03 Hexer (docs/design/ROSTER_30_TH.md §3, draft numbers) ----
// Each hexer keeps its own stack (1–3) on a foe. A curse laid in round r ticks as rounds r and r+1 end (`until` = r+1);
// laying it again refreshes (never shortens) its life. Ticks are energy damage through Magic Power, veilguard and
// fatigue, never a hit bonus, mark or corrosion; they need the hexer standing. Skill rework step 2 (owner 2026-11-06): Pull
// Thread (`lifetoll`) and the Pulling Ring (`tollring`) make a curse tick once at once with the same round-end power.
export const HEX_MAX = 3; export const HEX_LIFE_CAP = 3;
export const hexesOn = (enemy: EnemyState | undefined): number => enemy?.hexes?.reduce((n, h) => n + h.stacks, 0) ?? 0;
export function hexTickPower(data: EncounterDefinition, heroId: string, stacks: number): number {
  const per = skillPower(data, heroId, 'threadhex') + capAmount(data, heroId, 'hexThreadPer') + (stacks >= HEX_MAX ? capAmount(data, heroId, 'wynne3') : 0);
  return stacks * per;
}
// Scout poison (save v56): each stack bites VENOM_TICK as the round ends, until its last round.
function venomTicks(state: BattleState, data: EncounterDefinition, events: BattleEvent[]): void {
  for (const def of data.enemies) {
    const foe = state.enemies.find(e => e.id === def.id)!; const v = foe.venom; if (!v) continue;
    if (foe.hp > 0 && v.until >= state.round && living(state, v.heroId)) {
      const dealt = Math.min(foe.hp, tired(data, v.heroId, veiled(state, data, foe, v.stacks * VENOM_TICK)));
      foe.hp -= dealt; events.push({ type: 'damage', sourceId: v.heroId, targetId: foe.id, amount: dealt, text: 'Poison.' });
      if (!foe.hp) { events.push({ type: 'down', targetId: foe.id, text: 'Enemy falls.' }); chainReaction(state, data, foe, events); }
    }
    if (v.until <= state.round || foe.hp <= 0 || !living(state, v.heroId)) delete foe.venom;
  }
}
function hexTicks(state: BattleState, data: EncounterDefinition, events: BattleEvent[]): void {
  for (const def of data.enemies) {
    const foe = state.enemies.find(e => e.id === def.id)!;
    for (const h of foe.hexes ?? []) {
      if (foe.hp <= 0 || h.until < state.round || !living(state, h.heroId)) continue;
      const dealt = Math.min(foe.hp, tired(data, h.heroId, veiled(state, data, foe, hexTickPower(data, h.heroId, h.stacks))));
      foe.hp -= dealt; events.push({ type: 'damage', sourceId: h.heroId, targetId: foe.id, amount: dealt, text: 'Curse.' });
      if (!foe.hp) { events.push({ type: 'down', targetId: foe.id, text: 'Enemy falls.' }); chainReaction(state, data, foe, events); }
    }
    if (foe.hexes) { foe.hexes = foe.hexes.filter(h => h.until > state.round && foe.hp > 0); if (!foe.hexes.length) delete foe.hexes; }
    if (foe.deflect && (foe.deflect.until <= state.round || foe.hp <= 0)) delete foe.deflect;
  }
}
// ---- P03 Seer (docs/design/ROSTER_30_TH.md §3, draft numbers) ----
// Only an announced normal single-target move may be bent: whole-party moves, charges, phase turns and unstoppable
// signature moves are locked. A bent move keeps its power, kind and attacker and lands on another foe; it never reaches an
// ally, never chains and never cancels the move. SPD and the queue never change.
export const lockedMove = (intent: Intent | IntentDefinition | null | undefined): boolean => !intent || !!intent.special || !!intent.all || !!intent.charge || !!intent.unstoppable || !!intent.summon || !!intent.mend || !!intent.raiseCrystalArmor;
// Seer rework (owner 2026-11-06 "เห็นด้วย", save v51): a foe's "big move" is a move marked charge, all or unstoppable, or the
// top damage of its current cycle when that cycle has at least two different damages. A phase turn is never one.
export function bigMove(state: BattleState, data: EncounterDefinition, enemyId: string, intent: Intent | IntentDefinition | null | undefined): boolean {
  if (!intent || intent.special) return false;
  if (intent.charge || intent.all || intent.unstoppable) return true;
  const damages = phaseMoves(state, data, enemyId).map(m => m.damage);
  return new Set(damages).size >= 2 && intent.damage === Math.max(...damages);
}
// Turn Cycle delays a big move one round: that round the foe uses the next move of its cycle (after a charge, the move after
// the charge and its strike), and the big move (with the strike) follows. The foe still takes its turn. Once per move: it
// cannot be delayed again before it has come out, and a move already interrupted or bent that round cannot be delayed.
// The same rule serves either side (a rival Seer in offline PvP). Empty when it can be delayed.
export function postponeReason(state: BattleState, data: EncounterDefinition, enemyId: string): string {
  const foe = state.enemies.find(e => e.id === enemyId); const next = nextIntentOf(state, data, enemyId);
  if (!foe || foe.hp <= 0 || !next) return 'This enemy is down.';
  if (!bigMove(state, data, enemyId, next)) return 'Not a big move.';
  if (foe.postpone && next.round <= foe.postpone.until) return 'This move was already delayed.';
  if (foe.interruptedRound === next.round) return 'This move is already interrupted.';
  if (foe.deflect && foe.deflect.until >= next.round && !lockedMove(next)) return 'This move is already bent.';
  if (phaseMoves(state, data, enemyId).length <= (next.charge ? 2 : 1)) return 'Too few moves in its cycle.';
  return '';
}
function postponeMove(state: BattleState, data: EncounterDefinition, foe: EnemyState, heroId: string): void {
  const next = nextIntentOf(state, data, foe.id)!; const block = next.charge ? 2 : 1;
  foe.cycleLag = (foe.cycleLag ?? 0) + 1; delete foe.staggerRound;
  foe.postpone = { heroId, round: next.round, skip: block + 1, until: next.round + block };
}
// Why this foe's next move cannot be bent onto `recipientId` (empty when it can); `until` = the last round it may happen.
export function deflectReason(state: BattleState, data: EncounterDefinition, heroId: string, enemyId: string, recipientId?: string): string {
  const next = nextIntentOf(state, data, enemyId);
  if (!next) return 'This enemy is down.';
  if (lockedMove(next)) return 'This move cannot be bent.';
  if (next.round > state.round + (hasCap(data, heroId, 'seerDeflectHold') ? 1 : 0)) return 'This enemy has already acted this round.';
  const others = state.enemies.filter(e => e.hp > 0 && e.id !== enemyId);
  if (!others.length) return 'No other enemy to bend it onto.';
  return recipientId !== undefined && !others.some(e => e.id === recipientId) ? 'Choose another standing enemy.' : '';
}
// A pull: this hexer's curse on the foe ticks once now (round-end power + `bonusPer` a stack, through veilguard and fatigue);
// `loosen` then lowers it one stack (a curse at one stack is removed) and keeps the rest to the next round-end. Returns the damage dealt.
function pullHex(state: BattleState, data: EncounterDefinition, heroId: string, foe: EnemyState, bonusPer: number, loosen: boolean, events: BattleEvent[]): number {
  const h = foe.hexes?.find(x => x.heroId === heroId); if (!h || foe.hp <= 0) return 0;
  const dealt = Math.min(foe.hp, tired(data, heroId, veiled(state, data, foe, hexTickPower(data, heroId, h.stacks) + bonusPer * h.stacks)));
  foe.hp -= dealt; events.push({ type: 'damage', sourceId: heroId, targetId: foe.id, amount: dealt, text: 'Thread pulled.' });
  // Pull Thread keeps the thread taut: what it leaves lives at least to the next round-end, like a fresh thread.
  if (loosen && foe.hp > 0) {
    h.until = Math.max(h.until, state.round + 1); h.stacks -= 1; events.push({ type: 'hex', sourceId: heroId, targetId: foe.id, amount: h.stacks, text: 'Curse loosened.' });
    if (!h.stacks) { foe.hexes = foe.hexes!.filter(x => x !== h); if (!foe.hexes.length) delete foe.hexes; }
  }
  if (!foe.hp) { delete foe.hexes; events.push({ type: 'down', targetId: foe.id, text: 'Enemy falls.' }); chainReaction(state, data, foe, events); }
  return dealt;
}

// ---- Equipment (2D-2) ----
export const GEAR_MARK_HUNTER = 8; export const GEAR_RENEWAL = 4;
export const hasGear = (data: EncounterDefinition, heroId: string | undefined, special: GearSpecial): boolean =>
  !!heroId && !!data.heroes.find(h => h.id === heroId)?.gear?.specials?.includes(special);

export function bossPowerReady(state:BattleState,data:EncounterDefinition,heroId:string,power:NonNullable<HeroGear['boss']>['power']):number {
  const gear=data.heroes.find(h=>h.id===heroId)?.gear,actor=state.heroes.find(h=>h.id===heroId);
  if(!actor||actor.hp<=0||actor.bossUsedRound===state.round)return 0;
  return gear?.boss?.power===power?gear.boss.amount:gear?.trio?.find(t=>t.power===power)?.amount??0;
}
// P11-05: the `at` number of a worn trio power (bulwark's least HP loss, reaper's barrier cap).
const trioAt=(data:EncounterDefinition,heroId:string,power:TrioPower):number=>data.heroes.find(h=>h.id===heroId)?.gear?.trio?.find(t=>t.power===power)?.at??0;
const BOSS_BARRIER_TEXT={aegis:'ตราพิทักษ์ผู้คุมมอบโล่หลังรับการโจมตี',lantern:'ประทีปผนึกมอบโล่หลังรักษาเพื่อน',bulwark:'เกราะศิลาไททันมอบโล่หลังรับการโจมตีหนัก'} as const;
function bossBarrier(state:BattleState,data:EncounterDefinition,ownerId:string,targetId:string,power:'aegis'|'lantern'|'bulwark',events:BattleEvent[]):void {
  const amount=bossPowerReady(state,data,ownerId,power),target=state.heroes.find(h=>h.id===targetId);
  if(!amount||!target||target.hp<=0)return;
  state.heroes.find(h=>h.id===ownerId)!.bossUsedRound=state.round;
  const added=Math.max(target.barrier,amount)-target.barrier;target.barrier+=added;
  if(added)events.push({type:'barrier',sourceId:ownerId,targetId,amount:added,text:BOSS_BARRIER_TEXT[power]});
}
// P11-05 reaper: the wearer's hit downed a foe that is not a boss: heal, and healing past max HP becomes a capped barrier.
function reap(state:BattleState,data:EncounterDefinition,heroId:string,foe:EnemyState,events:BattleEvent[]):void {
  const amount=bossPowerReady(state,data,heroId,'reaper');
  if(!amount||data.enemies.find(e=>e.id===foe.id)?.boss)return;
  const actor=state.heroes.find(h=>h.id===heroId)!,max=data.heroes.find(h=>h.id===heroId)!.maxHp;actor.bossUsedRound=state.round;
  const healed=Math.min(amount,max-actor.hp),extra=Math.min(amount-healed,trioAt(data,heroId,'reaper'));
  if(healed){actor.hp+=healed;events.push({type:'heal',sourceId:heroId,targetId:heroId,amount:healed,text:'มงกุฎด้ายขาดฟื้นพลังเมื่อกำจัดลูกน้อง'});}
  if(extra){actor.barrier+=extra;events.push({type:'barrier',sourceId:heroId,targetId:heroId,amount:extra,text:'มงกุฎด้ายขาดเปลี่ยนส่วนที่เกินเป็นโล่'});}
}
// Healing cast by this hero, raised by its equipment's heal bonus.
// Deploys a party (in slot order) into an encounter; enemy slots then resolve to these heroes.
export function withParty(data: EncounterDefinition, party: readonly HeroDefinition[]): EncounterDefinition {
  // The world keeps each column to LANE_SLOTS (formation); battles saved before formation (v35) fight in class lanes.
  if (!party.length || party.length > MAX_SIDE || new Set(party.map(h => h.id)).size !== party.length) throw new Error('Invalid party.');
  return { ...data, heroes: party };
}
// Monster level (2D-1): enemy max HP and move damage change by `percent` per level away from the
// encounter's reference level (`data.level`). SPD never changes, so turn order is unaffected.
export function withLevel(data: EncounterDefinition, level: number, percent = 7): EncounterDefinition {
  const ref = data.level ?? level; const factor = 1 + (level - ref) * percent / 100;
  if (level === ref) return { ...data, level };
  const scale = (n: number) => Math.max(1, Math.round(n * factor));
  return { ...data, level, enemies: data.enemies.map(e => ({ ...e, maxHp: scale(e.maxHp) })), intents: data.intents.map(i => ({ ...i, damage: scale(i.damage) })) };
}
// A10 map tuning: a copy whose foes have `percent` of their HP and move damage (the encounter content stays the base).
export function withStrength(data: EncounterDefinition, percent: number): EncounterDefinition {
  if (percent === 100) return data;
  const scale = (n: number) => n && Math.max(1, Math.round(n * percent / 100));
  return { ...data, enemies: data.enemies.map(e => ({ ...e, maxHp: scale(e.maxHp) })), intents: data.intents.map(i => ({ ...i, damage: scale(i.damage) })) };
}
export function upcomingTurns(state: BattleState, data: EncounterDefinition, count = 6): TurnSlot[] {
  if (state.outcome !== 'active') return [];
  const slots: TurnSlot[] = [];
  for (let round = state.round; slots.length < count; round++) {
    const order = round === state.round ? state.order.slice(state.turnIndex) : roundOrder(state, data, round);
    if (!order.length) break;
    for (const id of order) {
      if (round === state.round ? !acts(state, id) : !living(state, id)) continue;
      const def = definitions(data).find(a => a.id === id)!;
      slots.push({ actorId: id, side: data.heroes.some(h => h.id === id) ? 'hero' : 'enemy', round, speed: def.speed });
      if (slots.length === count) break;
    }
  }
  return slots;
}
// A warden's taunt covers enemy turns from the cast until the warden's own next turn, so forecasts
// for later turns already show the original targets again.
function taunted(state: BattleState, data: EncounterDefinition, enemyId: string, round: number, t: { heroId: string; round: number } | null | undefined = state.taunt): string | undefined {
  if (!t || !living(state, t.heroId)) return undefined;
  if (round === t.round) return t.heroId;
  if (round !== t.round + 1) return undefined;
  const order = round === state.round ? state.order : roundOrder(state, data, round);
  return order.indexOf(enemyId) < order.indexOf(t.heroId) ? t.heroId : undefined;
}
// Boss phases (owner 2026-10-22): the next phase whose HP threshold the boss has reached, still to begin.
export function pendingPhase(state: BattleState, data: EncounterDefinition, id: string): BossPhase | undefined {
  const foe = state.enemies.find(e => e.id === id); const def = data.enemies.find(e => e.id === id);
  const next = data.phases?.filter(p => p.sourceId === id)[foe?.phase ?? 0];
  if (!foe || !def || !next || foe.hp <= 0) return;
  const threshold = def.maxHp * next.below;
  if (next.immediate ? foe.hp * 100 < threshold : foe.hp * 100 <= threshold) return next;
}
// The move cycle a foe uses now: its current phase's moves (a phase without moves of its own keeps the latest earlier
// cycle). The cycle counts from the round after the phase began.
export function phaseMoves(state: BattleState, data: EncounterDefinition, id: string): IntentDefinition[] {
  let p = state.enemies.find(e => e.id === id)?.phase ?? 0;
  while (p > 0 && !data.intents.some(i => i.sourceId === id && (i.phase ?? 0) === p)) p--;
  return data.intents.filter(i => i.sourceId === id && (i.phase ?? 0) === p);
}
// Where in its current cycle a foe's move for `round` comes from: each phase's moves cycle from the round after the phase
// began, late by `cycleLag`; in a Seer's delay round the foe uses the move `skip` places on.
export function cycleIndex(state: BattleState, data: EncounterDefinition, id: string, round: number): number {
  const foe = state.enemies.find(e => e.id === id); const n = phaseMoves(state, data, id).length;
  if (!foe || !n) return -1;
  const at = round - (foe.phaseRound ?? 0) - 1 - (foe.cycleLag ?? 0) + (foe.postpone?.round === round ? foe.postpone.skip : 0);
  return (at % n + n) % n;
}
export function enemyIntent(state: BattleState, data: EncounterDefinition, id: string, round: number, follower = false): Intent | null {
  const foe = state.enemies.find(e => e.id === id);
  if (!foe || !living(state, id)) return null;
  const alive = state.heroes.filter(h => h.hp > 0);
  // A reached phase takes the boss's next turn: it summons and changes its moves instead of attacking. It cannot be
  // cancelled; it names no real target (the first standing hero only keeps the intent shape).
  const phase = pendingPhase(state, data, id);
  if (phase && !phase.immediate) return alive[0] ? { sourceId: id, targetSlot: 0, name: phase.name, damage: 0, kind: 'energy', unstoppable: true, special: 'phase', targetId: alive[0].id, beat: state.beat, round } : null;
  // Each phase's moves cycle from the round after the phase began (the opening cycle from round 1).
  const moves = phaseMoves(state, data, id);
  const armor = round === 1 ? data.enemies.find(e => e.id === id)?.crystalArmor : undefined;
  const base: IntentDefinition | undefined = armor
    ? { sourceId: id, targetSlot: 0, name: armor.name, damage: 0, kind: 'energy', unstoppable: true, raiseCrystalArmor: true }
    : moves.some(move => move.crystalCollapse)
      ? round % 3 === 0 ? moves.find(move => move.crystalCollapse)
        : moves.filter(move => !move.crystalCollapse)[(round - 1 - Math.floor((round - 1) / 3)) % (moves.length - 1)]
      : moves[cycleIndex(state, data, id, round)];
  if (!base) return null;
  // P11-05 R1: after its breakable charge was cancelled, the move that would follow is staggered (no damage, no target).
  if (foe.staggerRound === round) return alive[0] ? { sourceId: id, targetSlot: 0, name: 'Staggered', damage: 0, kind: base.kind, special: 'stagger', staggeredMove: base.name, targetId: alive[0].id, beat: state.beat, round } : null;
  // P11-05 R2: each standing court foe raises the move by its percent.
  const court = courtPercent(state, data, id);
  const template = court && base.damage ? { ...base, damage: Math.ceil(base.damage * (100 + court) / 100), court } : base;
  const delay = foe.postpone && round >= foe.postpone.round && round <= foe.postpone.until ? foe.postpone : undefined;
  const marks = delay ? delay.round === round ? { delayedMove: moves[cycleIndex(state, data, id, round + 1)]!.name } : { delayedOnce: true } : {};
  const front = alive.filter(h => data.heroes.find(d => d.id === h.id)!.lane === 'front');
  const allowed = template.kind === 'physical' && front.length ? front : alive;
  const slotHero = allowed.find(h => h.id === data.heroes[template.targetSlot]?.id) ?? allowed[0];
  const target = slotHero && template.aim && !template.all && !template.charge ? aimed(state, data, id, round, template.aim, allowed, slotHero, follower) : slotHero;
  const warden = taunted(state, data, id, round);
  const c = state.challenge; const duel = c && c.enemyId === id && c.round === round && living(state, c.heroId) ? c.heroId : undefined;
  if (!target) return null;
  const drawn = !warden && !duel ? taunted(state, data, id, round, foe.drawnBy) : undefined;
  const stoned = !warden && !duel && !drawn && !template.all && !template.charge && state.stone?.ids.includes(target.id)
    ? taunted(state, data, id, round, state.stone) : undefined;
  return { ...template, targetId: warden ?? duel ?? drawn ?? stoned ?? target.id, beat: state.beat, round, ...(stoned ? { stoned: true, stoneTargetId: target.id } : {}), ...marks };
}
// The proposal's aim rules (IntentDefinition.aim): pure reads of the state, ties keep the slot hero.
function aimed<H extends BattleState['heroes'][number]>(state: BattleState, data: EncounterDefinition, id: string, round: number, aim: NonNullable<IntentDefinition['aim']>,
  allowed: readonly H[], slotHero: H, follower: boolean): H {
  const def = (h: H) => data.heroes.find(d => d.id === h.id)!;
  if (aim === 'weakest') {
    const ratio = (h: H) => h.hp / def(h).maxHp; const low = Math.min(...allowed.map(ratio));
    return ratio(slotHero) === low ? slotHero : allowed.find(h => ratio(h) === low)!;
  }
  if (aim === 'support') return SUPPORT_ROLES.includes(def(slotHero).role) ? slotHero : allowed.find(h => SUPPORT_ROLES.includes(def(h).role)) ?? slotHero;
  if (follower) return slotHero;
  const leader = data.enemies.find(e => e.id !== id && living(state, e.id));
  const led = leader && enemyIntent(state, data, leader.id, round, true);
  return (led && !led.all && allowed.find(h => h.id === led.targetId)) || slotHero;
}
// P11-05 R2: the court bonus (percent) a foe's moves have now, from its listed court foes that stand.
export function courtPercent(state: BattleState, data: EncounterDefinition, id: string): number {
  const court = data.enemies.find(e => e.id === id)?.court; if (!court) return 0;
  return court.percent * court.by.filter(slot => state.enemies.some(e => e.id === slot && e.hp > 0)).length;
}
export function plannedIntents(state: BattleState, data: EncounterDefinition, count = 2): Intent[] {
  return upcomingTurns(state, data, (data.heroes.length + data.enemies.length) * (count + 1))
    .filter(t => t.side === 'enemy').slice(0, count).flatMap(t => {
      const intent = enemyIntent(state, data, t.actorId, t.round); return intent ? [intent] : [];
    });
}
// The next move this enemy announces (its next queue slot), used by bash, sigil bind, backstab and earthshaker.
export function nextIntentOf(state: BattleState, data: EncounterDefinition, enemyId: string): Intent | null {
  const slot = upcomingTurns(state, data, (state.order.length || 1) * 2 + data.enemies.length).find(t => t.actorId === enemyId);
  return slot ? enemyIntent(state, data, enemyId, slot.round) : null;
}
function refreshIntent(state: BattleState, data: EncounterDefinition): void { state.intent = plannedIntents(state, data, 1)[0] ?? null; }
// The battle is won when every foe is down, or, in a boss fight with phases, the moment every boss falls: its minions
// flee (owner 2026-10-22). Mini-bosses and elites (no phases) are won only by downing every foe.
function settled(state: BattleState, data: EncounterDefinition, events: BattleEvent[]): boolean {
  const bosses = data.phases?.length ? data.enemies.filter(e => e.boss) : [];
  if (state.enemies.every(e => e.hp <= 0) || (bosses.length && bosses.every(b => state.enemies.find(e => e.id === b.id)!.hp <= 0))) state.outcome = 'victory';
  else if (state.heroes.every(h => h.hp <= 0)) state.outcome = 'defeat';
  if (state.outcome === 'active') {
    if (data.enemies.some(e => e.surrenderOre)) {
      const survivors = state.enemies.filter(e => e.hp > 0);
      if (survivors.length && survivors.every(e => data.enemies.find(def => def.id === e.id)?.surrenderOre)) {
        for (const enemy of survivors) {
          enemy.surrendered = true;
          events.push({ type: 'buff', sourceId: enemy.id, targetId: enemy.id, text: 'The worker surrenders.' });
        }
        state.outcome = 'victory';
      }
    }
    if (state.outcome === 'active') {
      beginImmediatePhases(state, data, events);
      return false;
    }
  }
  state.intent = null; state.guard = null; state.counter = null; state.taunt = null; state.song = null; state.rally = null; state.sanctuary = null; state.solace = null;
  if (state.challenge) state.challenge = null; if (state.bulwark) state.bulwark = null; if (state.charge) state.charge = null;
  if (state.parry) state.parry = null; if (state.halo) state.halo = null; if (state.prayerEcho) state.prayerEcho = null; if (state.tracking) delete state.tracking;
  if (state.meteors) delete state.meteors;
  if (state.stone) state.stone = null;
  events.push({ type: 'outcome', text: state.outcome }); return true;
}
// Archer tracking shots fire again as their round ends, on a target still standing.
function trackingShots(state: BattleState, data: EncounterDefinition, events: BattleEvent[]): void {
  const due = state.tracking?.filter(t => t.round === state.round) ?? []; if (!state.tracking) return;
  state.tracking = state.tracking.filter(t => t.round > state.round); if (!state.tracking.length) delete state.tracking;
  // Save v55: the repeat shot bounces to the standing foe with the least HP (not the first target, which often fell).
  for (const t of due) {
    // Mira's p3 (OD-29): a hindered foe first.
    const live = state.enemies.filter(e => e.hp > 0); const slow = t.slowFirst ? live.filter(e => isDelayed(e, state.round)) : [];
    const foe = (slow.length ? slow : live).sort((a, b) => a.hp - b.hp || a.id.localeCompare(b.id))[0];
    if (foe && living(state, t.heroId)) strikeBack(state, data, t.heroId, foe, t.power, events, 'Tracking shot.');
  }
}
// Seer falling stars land as their round ends on every standing foe, through Magic Power, veilguard and fatigue (a
// chart-the-big-move node adds to a foe whose next move is big). A Seer downed since (revived or not) loses hers.
function fallingStars(state: BattleState, data: EncounterDefinition, events: BattleEvent[]): void {
  const due = state.meteors?.filter(t => t.round === state.round) ?? []; if (!state.meteors) return;
  state.meteors = state.meteors.filter(t => t.round > state.round); if (!state.meteors.length) delete state.meteors;
  for (const t of due) {
    const seer = state.heroes.find(h => h.id === t.heroId);
    if (!seer || seer.hp <= 0 || seer.revivedRound === state.round) continue;
    events.push({ type: 'meteor', sourceId: t.heroId, text: 'The star falls.' });
    for (const foe of state.enemies.filter(e => e.hp > 0)) {
      const extra = bigMove(state, data, foe.id, enemyIntent(state, data, foe.id, state.round + 1)) ? capAmount(data, t.heroId, 'seerMeteorBig') : 0;
      strikeBack(state, data, t.heroId, foe, t.power + extra, events, 'Falling star.');
    }
  }
}
// ---- Pet assist (OD-63, docs/design/PET_SYSTEM_ANALYSIS_TH.md §5.1/§5.2b/§5.4; numbers are drafts) ----
// The pet is not an actor: events carry `sourceId` PET_SOURCE, it never enters `order`, has no HP and is never a target.
// Its value is a fixed number from content and the pet's level (`withPet`): no Attack, fatigue, crit or randomness.
// It acts after venom, as every `every`-th round ends, so a heal or shield is there for the next round. Targets are
// deterministic: heroes by HP% (ties: lane/party order), foes by HP (ties: slot order).
export const PET_SOURCE = 'pet';
export function withPet(data: EncounterDefinition, pet: BattlePet | undefined): EncounterDefinition {
  if (!pet) return data;
  if (!Number.isInteger(pet.power) || pet.power < 0 || !Number.isInteger(pet.every) || pet.every < 1) throw new Error('Invalid pet.');
  return { ...data, version: data.version + 1, pet };
}
// The round whose end brings the next assist (this round's end if it is one); undefined without a pet or once settled.
export function nextPetRound(state: BattleState, data: EncounterDefinition): number | undefined {
  return data.pet && state.outcome === 'active' ? Math.ceil(state.round / data.pet.every) * data.pet.every : undefined;
}
// The forecast and resolver share the same targets and amounts. Auxiliary values align by target index.
export interface PetPlan {
  assist: PetAssist; round: number; targets: string[]; amounts: number[];
  actions: (ActionId | undefined)[]; barriers: number[]; duration?: number;
}
const slotIndex = (id: string): number => (ENEMY_SLOTS as readonly string[]).indexOf(id);
const belowPetThreshold = (hp: number, maxHp: number): boolean => hp * 10 < maxHp * 3;
export function petPlan(state: BattleState, data: EncounterDefinition, round = nextPetRound(state, data)): PetPlan | undefined {
  const pet = data.pet; if (!pet || round === undefined) return undefined;
  const lv5 = (pet.level ?? 1) >= 5, lv10 = (pet.level ?? 1) >= 10;
  const plan: PetPlan = { assist: pet.assist, round, targets: [], amounts: [], actions: [], barriers: [] };
  const maxOf = (id: string) => data.heroes.find(d => d.id === id)!.maxHp;
  const heroes = state.heroes.filter(h => h.hp > 0).map((h, i) => ({ h, i }))
    .sort((a, b) => a.h.hp * maxOf(b.h.id) - b.h.hp * maxOf(a.h.id) || a.i - b.i).map(x => x.h);
  const foes = state.enemies.filter(e => e.hp > 0 && !e.absent);
  const add = (id: string, amount: number, barrier = 0, action?: ActionId) => {
    if (amount <= 0 && barrier <= 0) return;
    plan.targets.push(id); plan.amounts.push(amount); plan.barriers.push(barrier); plan.actions.push(action);
  };
  switch (pet.assist) {
    case 'strike': {
      const [first, next] = foes.sort((a, b) => a.hp - b.hp || slotIndex(a.id) - slotIndex(b.id));
      if (!first) break;
      const maxHp = data.enemies.find(e => e.id === first.id)!.maxHp;
      const extra = lv5 && first.hp * 10 <= maxHp * 3 ? 2 : 0;
      const damage = (foe: EnemyState, power: number) => Math.min(foe.hp, veiled({ ...state, round }, data, foe, power));
      const amount = damage(first, pet.power + extra);
      add(first.id, amount);
      if (lv10 && next && amount === first.hp) add(next.id, damage(next, Math.floor(pet.power / 2)));
      break;
    }
    case 'expose':
      plan.duration = lv5 ? 2 : 1;
      for (const foe of foes.sort((a, b) => b.hp - a.hp || slotIndex(a.id) - slotIndex(b.id)).slice(0, lv10 ? 2 : 1)) add(foe.id, pet.power);
      break;
    case 'heal': {
      const h = heroes[0]; if (!h) break;
      const maxHp = maxOf(h.id);
      const power = lv5 && belowPetThreshold(h.hp, maxHp) ? Math.floor(pet.power * 1.5) : pet.power;
      const amount = Math.min(power, maxHp - h.hp);
      add(h.id, amount, lv10 ? Math.min(5, power - amount) : 0);
      break;
    }
    case 'groupHeal':
      for (const h of state.heroes) {
        if (h.hp <= 0) continue;
        const maxHp = maxOf(h.id);
        const power = lv5 && belowPetThreshold(h.hp, maxHp) ? pet.power * 2 : pet.power;
        add(h.id, Math.min(power, maxHp - h.hp));
      }
      break;
    case 'shield': {
      plan.duration = lv10 ? 2 : 1;
      const [first, second] = heroes;
      if (first) add(first.id, pet.power);
      if (lv5 && second) add(second.id, Math.floor(pet.power / 2));
      break;
    }
    case 'hasten': {
      const waits = data.heroes.flatMap(d => {
        const h = state.heroes.find(x => x.id === d.id)!;
        if (h.hp <= 0) return [];
        const cooling = d.actions.filter(a => a !== 'attack' && a !== 'revive' && (h.cooldowns[a] ?? 0) > round + 1);
        if (!cooling.length) return [];
        const wait = (a: ActionId) => h.cooldowns[a]! - round - 1;
        const longest = cooling.reduce((best, a) => wait(a) > wait(best) ? a : best);
        const action = lv5 ? longest : cooling[0]!;
        return [{ id: h.id, action, wait: wait(longest), amount: Math.min(pet.power, wait(action)) }];
      });
      for (const pick of waits.sort((a, b) => b.wait - a.wait).slice(0, lv10 ? 2 : 1)) add(pick.id, pick.amount, 0, pick.action);
      break;
    }
  }
  return plan;
}
function petHeal(hero: HeroState, amount: number, events: BattleEvent[]): void {
  if (amount <= 0) return;
  hero.hp += amount;
  events.push({ type: 'heal', sourceId: PET_SOURCE, targetId: hero.id, amount, text: 'Pet heal.' });
}
function petShield(hero: HeroState, amount: number, events: BattleEvent[]): void {
  if (amount <= 0) return;
  hero.barrier += amount;
  events.push({ type: 'barrier', sourceId: PET_SOURCE, targetId: hero.id, amount, text: 'Pet shield.' });
}
function petAssist(state: BattleState, data: EncounterDefinition, events: BattleEvent[]): void {
  const pet = data.pet; if (!pet || state.round % pet.every) return;
  const plan = petPlan(state, data, state.round)!;
  plan.targets.forEach((id, i) => {
    const amount = plan.amounts[i]!;
    switch (plan.assist) {
      case 'strike': {
        const foe = state.enemies.find(e => e.id === id)!; foe.hp -= amount; foe.petDealt = (foe.petDealt ?? 0) + amount;
        events.push({ type: 'counter', sourceId: PET_SOURCE, targetId: id, amount, text: 'Pet strike.' });
        if (!foe.hp) { events.push({ type: 'down', targetId: id, text: 'Enemy falls.' }); chainReaction(state, data, foe, events); }
        break;
      }
      case 'expose':
        state.enemies.find(e => e.id === id)!.exposed = { amount, until: state.round + 1 + plan.duration! };
        events.push({ type: 'weaken', sourceId: PET_SOURCE, targetId: id, amount, duration: plan.duration, text: 'Pet expose.' });
        break;
      case 'heal': case 'groupHeal': {
        const h = state.heroes.find(h => h.id === id)!;
        petHeal(h, amount, events);
        petShield(h, plan.barriers[i]!, events);
        break;
      }
      case 'shield': {
        const h = state.heroes.find(h => h.id === id)!;
        petShield(h, amount, events);
        // Only the secondary shield has a time limit; the original barrier remains persistent.
        if (i === 1) h.petBarrier = { amount: amount + (h.petBarrier?.amount ?? 0), through: state.round + plan.duration! };
        break;
      }
      case 'hasten': {
        const h = state.heroes.find(h => h.id === id)!;
        const action = plan.actions[i]!;
        for (let n = 0; n < amount; n++) shorten(h, action, state.round + 1);
        events.push({ type: 'cooldown', sourceId: PET_SOURCE, targetId: id, action, amount, text: 'Pet hasten.' });
        break;
      }
    }
  });
}
function expirePetBarriers(state: BattleState): void {
  for (const h of state.heroes) {
    if (!h.petBarrier || h.petBarrier.through > state.round) continue;
    h.barrier -= h.petBarrier.amount;
    delete h.petBarrier;
    if (!h.barrier) { delete h.reflect; delete h.shard; }
  }
}
function useBarrier(hero: HeroState, incoming: number): number {
  const absorbed = Math.min(hero.barrier, incoming);
  hero.barrier -= absorbed;
  if (hero.petBarrier) {
    hero.petBarrier.amount = Math.max(0, hero.petBarrier.amount - absorbed);
    if (!hero.petBarrier.amount) delete hero.petBarrier;
  }
  return absorbed;
}
function petHealEcho(state: BattleState, data: EncounterDefinition, events: BattleEvent[]): void {
  const pet = data.pet;
  if (!pet || pet.assist !== 'groupHeal' || (pet.level ?? 1) < 10 || (state.round - 1) % pet.every) return;
  const power = Math.floor(pet.power / 2);
  for (const h of state.heroes) {
    if (h.hp <= 0) continue;
    const maxHp = data.heroes.find(d => d.id === h.id)!.maxHp;
    petHeal(h, Math.min(power, maxHp - h.hp), events);
  }
}
function finishOrAdvance(state: BattleState, data: EncounterDefinition, events: BattleEvent[]): void {
  if (settled(state, data, events)) return;
  state.beat++;
  do {
    state.turnIndex++;
    if (state.turnIndex >= state.order.length) {
      trackingShots(state, data, events); if (settled(state, data, events)) return;
      fallingStars(state, data, events); if (settled(state, data, events)) return;
      hexTicks(state, data, events); if (settled(state, data, events)) return;
      venomTicks(state, data, events); if (settled(state, data, events)) return;
      expirePetBarriers(state);
      petAssist(state, data, events); if (settled(state, data, events)) return;
      state.round++; state.order = roundOrder(state, data); state.turnIndex = 0;
      petHealEcho(state, data, events);
      // A priest's long prayer (or dawn) heals every standing ally again as its round begins.
      const echo = state.prayerEcho;
      if (echo && echo.round === state.round) {
        state.prayerEcho = null;
        if (living(state, echo.heroId)) for (const h of state.heroes) {
          const amount = h.hp > 0 ? Math.min(echo.amount, data.heroes.find(d => d.id === h.id)!.maxHp - h.hp) : 0;
          if (amount) { h.hp += amount; events.push({ type: 'heal', sourceId: echo.heroId, targetId: h.id, amount, text: 'The prayer lingers.' }); }
        }
      }
      for (const h of state.heroes) if (h.renew) {
        const renew = h.renew;
        if (h.hp > 0 && renew.until >= state.round && living(state, renew.heroId)) {
          const amount = Math.min(renew.amount, data.heroes.find(d => d.id === h.id)!.maxHp - h.hp);
          if (amount) { h.hp += amount; events.push({ type: 'heal', sourceId: renew.heroId, targetId: h.id, amount, text: 'Renew.' }); }
        }
        if (renew.until <= state.round || h.hp <= 0 || !living(state, renew.heroId)) delete h.renew;
      }
      for (const e of state.enemies) { if (e.markedUntil <= state.round) e.markedUntil = 0; if (e.exposed && e.exposed.until <= state.round) delete e.exposed; }
      // A song of mending heals every standing ally as each new round begins.
      if (state.song?.action === 'mend' && living(state, state.song.heroId)) {
        const power = songPower(data, state.song.heroId, 'mend');
        for (const h of state.heroes) {
          // A bard's solo gives that ally the song three times over.
          const times = (h.solo?.round ?? 0) >= state.round ? SOLO_TIMES : 1;
          // Lio's p3 (OD-29): a shared solo gives each ally half the extra.
          const sung = power + (times > 1 && h.solo?.half ? Math.floor(power * (times - 1) / 2) : power * (times - 1));
          const amount = h.hp > 0 ? Math.min(sung, data.heroes.find(d => d.id === h.id)!.maxHp - h.hp) : 0;
          if (amount) { h.hp += amount; events.push({ type: 'heal', sourceId: state.song.heroId, targetId: h.id, amount, text: 'The song mends the party.' }); }
        }
      }
    }
  } while (!acts(state, state.order[state.turnIndex]!));
  if (state.guard && (!living(state, state.guard.heroId) || (!state.guard.all && !living(state, state.guard.sourceId)) || currentActorId(state) === state.guard.heroId)) state.guard = null;
  if (state.counter && (!living(state, state.counter.heroId) || currentActorId(state) === state.counter.heroId)) state.counter = null;
  if (state.taunt && (!living(state, state.taunt.heroId) || currentActorId(state) === state.taunt.heroId)) state.taunt = null;
  if (state.song && !living(state, state.song.heroId)) state.song = null;
  if (state.rally && (!living(state, state.rally.heroId) || currentActorId(state) === state.rally.heroId)) state.rally = null;
  if (state.sanctuary && (!living(state, state.sanctuary.heroId) || currentActorId(state) === state.sanctuary.heroId)) state.sanctuary = null;
  if (state.solace && (!living(state, state.solace.heroId) || currentActorId(state) === state.solace.heroId)) state.solace = null;
  if (state.parry && (!living(state, state.parry.heroId) || currentActorId(state) === state.parry.heroId)) state.parry = null;
  if (state.halo && (!living(state, state.halo.heroId) || currentActorId(state) === state.halo.heroId)) state.halo = null;
  for (const e of state.enemies) if (e.shoved && e.hp <= 0) delete e.shoved;
  if (state.bulwark && (!living(state, state.bulwark.heroId) || currentActorId(state) === state.bulwark.heroId)) state.bulwark = null;
  if (state.charge && (!living(state, state.charge.heroId) || currentActorId(state) === state.charge.heroId)) state.charge = null;
  if (state.stone && (!living(state, state.stone.heroId) || currentActorId(state) === state.stone.heroId)) state.stone = null;
  if (state.challenge && (!living(state, state.challenge.heroId) || !living(state, state.challenge.enemyId) || state.round > state.challenge.round)) state.challenge = null;
  for (const h of state.heroes) if (h.evading && (h.hp <= 0 || currentActorId(state) === (h.evadeBy ?? h.id) || !!h.evadeBy && !living(state, h.evadeBy))) { delete h.evading; delete h.evadeBy; delete h.evadeExtra; delete h.evadePhysical; }
  // Warden stone regen (talent): below half HP, he recovers at the start of his turn.
  const turnHero = state.heroes.find(h => h.id === currentActorId(state));
  const regen = turnHero ? capAmount(data, turnHero.id, 'stoneregen') : 0;
  if (turnHero && regen) {
    const max = data.heroes.find(d => d.id === turnHero.id)!.maxHp; const amount = turnHero.hp * 2 < max ? Math.min(regen, max - turnHero.hp) : 0;
    if (amount) { turnHero.hp += amount; events.push({ type: 'heal', sourceId: turnHero.id, targetId: turnHero.id, amount, text: 'Stone regen.' }); }
  }
  // Renewal gear: a small heal at the start of the wearer's turn.
  if (turnHero && hasGear(data, turnHero.id, 'renewal')) {
    const amount = Math.min(GEAR_RENEWAL, data.heroes.find(d => d.id === turnHero.id)!.maxHp - turnHero.hp);
    if (amount > 0) { turnHero.hp += amount; events.push({ type: 'heal', sourceId: turnHero.id, targetId: turnHero.id, amount, text: 'Renewal.' }); }
  }
  refreshIntent(state, data);
}
// Stats step 2: Armour (physical) and Resistance (energy) cut a hit taken by a percent, capped by the rules.
export const defenseOf = (data: EncounterDefinition, heroId: string, kind: Intent['kind']): number =>
  Math.min(data.rules.defenseCap, (kind === 'physical' ? data.heroes.find(h => h.id === heroId)?.armour : data.heroes.find(h => h.id === heroId)?.resist) ?? 0);
// Leech: a standing hero heals by a share of the damage its own hit dealt (rounded down, never above max HP).
function leech(state: BattleState, data: EncounterDefinition, heroId: string, dealt: number, events: BattleEvent[]): void {
  const def = data.heroes.find(h => h.id === heroId); const hero = state.heroes.find(h => h.id === heroId);
  const amount = def && hero && hero.hp > 0 ? Math.min(Math.floor(dealt * Math.min(data.rules.leechCap, def.leech ?? 0) / 100), def.maxHp - hero.hp) : 0;
  if (amount > 0) { hero!.hp += amount; events.push({ type: 'heal', sourceId: heroId, targetId: heroId, amount, text: 'Leech.' }); }
}
// Hard-mode traits (A9). A veilguarded foe takes less unless it is marked or corroded.
const hasTrait = (data: EncounterDefinition, enemyId: string, trait: EnemyTrait): boolean => !!data.enemies.find(e => e.id === enemyId)?.traits?.includes(trait);
function veiled(state: BattleState, data: EncounterDefinition, enemy: EnemyState, raw: number): number {
  const t = data.rules.traits; if (!t || !hasTrait(data, enemy.id, 'veilguard') || (enemy.dispelledUntil ?? 0) > state.round) return raw;
  return enemy.markedUntil > state.round || (enemy.corrodedUntil ?? 0) > state.round ? raw : Math.ceil(raw * (1 - t.veilguardPercent / 100));
}
// A thorned foe answers each hero hit that damaged it; thorns never take the hero below 1 HP.
function thorned(state: BattleState, data: EncounterDefinition, enemy: EnemyState, heroId: string, dealt: number, events: BattleEvent[]): void {
  const t = data.rules.traits; const hero = state.heroes.find(h => h.id === heroId);
  if (!t || !dealt || !hero || hero.hp <= 1 || !hasTrait(data, enemy.id, 'thorns')) return;
  const back = Math.min(hero.hp - 1, Math.max(1, Math.floor(dealt * t.thornsPercent / 100))); hero.hp -= back;
  events.push({ type: 'damage', sourceId: enemy.id, targetId: heroId, amount: back, absorbed: 0, text: 'Thorns.' });
}
// An enraged foe below its HP share hits harder.
export function enraged(state: BattleState, data: EncounterDefinition, enemyId: string): boolean {
  const t = data.rules.traits; const e = state.enemies.find(x => x.id === enemyId); const def = data.enemies.find(x => x.id === enemyId);
  return !!t && !!e && !!def && hasTrait(data, enemyId, 'enrage') && e.hp > 0 && e.hp * 100 <= def.maxHp * t.enrageBelow;
}
function strikeBack(state: BattleState, data: EncounterDefinition, heroId: string, enemy: EnemyState, power: number, events: BattleEvent[], text: string): void {
  const dealt = Math.min(enemy.hp, tired(data, heroId, veiled(state, data, enemy, power + hitBonus(state, data, enemy.id)))); enemy.hp -= dealt;
  events.push({ type: 'counter', sourceId: heroId, targetId: enemy.id, amount: dealt, text });
  if (!enemy.hp) { events.push({ type: 'down', targetId: enemy.id, text: 'Enemy falls.' }); chainReaction(state, data, enemy, events); }
  leech(state, data, heroId, dealt, events);
}
// `protector`: the knight whose Guard or Rally reduced this hit (his ★5 stand may keep the recipient up once).
function hit(state: BattleState, data: EncounterDefinition, enemy: EnemyState, intent: Intent, recipient: HeroState, incoming: number, events: BattleEvent[], protector?: string): void {
  const actorId = enemy.id;
  const absorbed = useBarrier(recipient, incoming);
  let saved: string | undefined;
  // A mage's reflecting ward (talent) strikes back once when it absorbs a hit.
  const reflect = absorbed ? recipient.reflect : undefined; if (absorbed || !recipient.barrier) delete recipient.reflect;
  // A crystal aegis shard (save v55) strikes back at the foe whose hit breaks the barrier.
  const shard = absorbed && !recipient.barrier ? recipient.shard : undefined; if (!recipient.barrier) delete recipient.shard;
  let amount = Math.min(recipient.hp, incoming - absorbed);
  let light: string | undefined;
  if (amount && amount >= recipient.hp) {
    const sanctum = recipient.sanctum; const ward = lastLightOf(state, recipient);
    if (ward) {
      // A saint's last light is spent first (it is short); a sanctuary stays for later.
      amount = recipient.hp - 1; light = ward.heroId; delete recipient.lastlight;
      events.push({ type: 'stand', sourceId: ward.heroId, targetId: recipient.id, text: 'Last light keeps the ally standing.' });
    } else if (sanctum) {
      amount = recipient.hp - 1; saved = sanctum.heroId; delete recipient.sanctum; events.push({ type: 'sanctuary', sourceId: sanctum.heroId, targetId: recipient.id, text: 'Sanctuary keeps the ally standing.' });
    } else if (protector && !state.standUsed && hasPassive(data, protector, 'stand') && living(state, protector)) {
      amount = recipient.hp - 1; state.standUsed = true; events.push({ type: 'stand', sourceId: protector, targetId: recipient.id, text: 'The knight’s stand keeps the ally at 1 HP.' });
    } else if (state.charge?.heroId === recipient.id && hasCap(data, recipient.id, 'unyielding') && !state.unyielding) {
      // Spear unyielding (capstone): the first downing hit during his charge leaves him at 1 HP.
      amount = recipient.hp - 1; state.unyielding = true; events.push({ type: 'stand', sourceId: recipient.id, targetId: recipient.id, text: 'Unyielding.' });
    } else if (hasGear(data, recipient.id, 'laststand') && !state.lastStand?.includes(recipient.id)) {
      amount = recipient.hp - 1; state.lastStand = [...state.lastStand ?? [], recipient.id];
      events.push({ type: 'stand', sourceId: recipient.id, targetId: recipient.id, text: 'Last stand keeps the hero at 1 HP.' });
    }
  }
  recipient.hp -= amount;
  // A warden carrying the rune slam (save v55) remembers every hit he took since his last command.
  if (data.heroes.find(h => h.id === recipient.id)?.actions.includes('slam')) recipient.bruise = (recipient.bruise ?? 0) + amount + absorbed;
  // A knight's challenge (save v53) remembers what its foe dealt him.
  if (recipient.grudge?.enemyId === actorId) recipient.grudge.amount += amount + absorbed;
  events.push({ type: 'damage', sourceId: actorId, targetId: recipient.id, amount, absorbed, text: 'Enemy attacks on its own turn.' });
  // Corin's p4: a spent last light lifts the ally to a share of max HP.
  if (light && hasCap(data, light, 'metta4')) {
    const max = data.heroes.find(h => h.id === recipient.id)!.maxHp; const lift = Math.max(0, Math.floor(max * LAST_LIGHT_P4 / 100) - recipient.hp);
    if (lift) { recipient.hp += lift; events.push({ type: 'heal', sourceId: light, targetId: recipient.id, amount: lift, text: 'Last light.' }); }
  }
  // A spent sanctuary heals at once (save v53).
  if (saved) { const mend = Math.min(SANCTUARY_HEAL, data.heroes.find(h => h.id === recipient.id)!.maxHp - recipient.hp); recipient.hp += mend; events.push({ type: 'heal', sourceId: saved, targetId: recipient.id, amount: mend, text: 'Sanctuary.' }); }
  if (!recipient.hp) {
    recipient.fell = true; events.push({ type: 'down', targetId: recipient.id, text: 'Hero falls.' });
    // Priest last prayer (capstone): the first ally to fall in a battle heals every other standing ally.
    const priest = state.lastPrayer ? undefined : data.heroes.find(h => hasCap(data, h.id, 'lastprayer') && living(state, h.id));
    if (priest) {
      state.lastPrayer = true;
      for (const h of state.heroes.filter(x => x.hp > 0)) {
        const amount = Math.min(capAmount(data, priest.id, 'lastprayer'), data.heroes.find(d => d.id === h.id)!.maxHp - h.hp);
        if (amount) { h.hp += amount; events.push({ type: 'heal', sourceId: priest.id, targetId: h.id, amount, text: 'Last prayer.' }); }
      }
    }
  }
  // P11-05 bulwark (a heavy hit) comes before the charm's aegis: one boss power per wearer per round.
  if(recipient.hp>0&&amount>0&&amount>=trioAt(data,recipient.id,'bulwark')&&bossPowerReady(state,data,recipient.id,'bulwark'))bossBarrier(state,data,recipient.id,recipient.id,'bulwark',events);
  if(amount>0&&recipient.hp>0)bossBarrier(state,data,recipient.id,recipient.id,'aegis',events);
  if (reflect && living(state, reflect.heroId) && enemy.hp > 0) strikeBack(state, data, reflect.heroId, enemy, reflect.amount, events, 'The ward reflects the hit.');
  if (shard && living(state, shard.heroId) && enemy.hp > 0) strikeBack(state, data, shard.heroId, enemy, shard.amount, events, 'The crystal shard strikes back.');
  // Thorn set (4 pieces): a physical hit taken is answered.
  const thorns = data.heroes.find(h => h.id === recipient.id)!.gear?.thorns;
  if (thorns && intent.kind === 'physical' && enemy.hp > 0 && recipient.hp > 0) strikeBack(state, data, recipient.id, enemy, thorns, events, 'Thorns strike back.');
  // A guarding knight's counter and a taunting warden's hammer counter (talents).
  if (enemy.hp > 0 && protector === recipient.id && state.guard?.heroId === recipient.id && hasCap(data, recipient.id, 'guardcounter') && recipient.hp > 0)
    strikeBack(state, data, recipient.id, enemy, guardCounterPower(data, recipient.id), events, 'The knight counters.');
  if (enemy.hp > 0 && state.taunt?.heroId === recipient.id && hasCap(data, recipient.id, 'hammercounter') && recipient.hp > 0)
    strikeBack(state, data, recipient.id, enemy, capAmount(data, recipient.id, 'hammercounter'), events, 'The warden hammers back.');
  // A braced spear answers the first physical hit on any front-lane ally while it stands; a spear wall answers every one,
  // each answer cutting the later ones (up to SPEARWALL_MAX).
  const brace = state.counter;
  if (brace && enemy.hp > 0 && intent.kind === 'physical' && living(state, brace.heroId) && data.heroes.find(h => h.id === recipient.id)!.lane === 'front') {
    strikeBack(state, data, brace.heroId, enemy, brace.wall ? skillPower(data, brace.heroId, 'spearwall') : bracePower(data, brace.heroId), events, brace.wall ? 'Spear wall counters.' : 'Braced spear counters.');
    spearFury(state, data, brace.heroId);
    // Garran's p2 (OD-29): a braced counter readies the next brace sooner.
    if (!brace.wall && hasCap(data, brace.heroId, 'garran2')) shorten(state.heroes.find(h => h.id === brace.heroId), 'brace', state.round);
    if (brace.wall) brace.stacks = Math.min(SPEARWALL_MAX, (brace.stacks ?? 0) + 1); else state.counter = null;
  }
}
// Spear shove (save v50): why this foe stays put. Bosses and large foes are never moved; only a front-row foe is, and not
// again for SHOVE_LOCK rounds.
export function shoveReason(state: BattleState, data: EncounterDefinition, enemyId: string): string {
  const def = data.enemies.find(e => e.id === enemyId); const foe = state.enemies.find(e => e.id === enemyId);
  if (!def || !foe) return 'No such enemy.';
  if (def.boss || def.large) return 'Too large to shove.';
  if (foeRow(state, data, enemyId) !== 'front') return 'Not in the front row.';
  if ((foe.shoveLock ?? 0) > state.round) return 'Shoved recently.';
  return '';
}
// Spear brace counter power, raised by the heavy-counter passive.
export const bracePower = (data: EncounterDefinition, heroId: string): number =>
  Math.round(skillPower(data, heroId, 'brace') * (hasPassive(data, heroId, 'heavycounter') ? 1 + data.rules.heavyCounter : 1)) + capAmount(data, heroId, 'garran1');
// Spear fury (capstone): each counter readies his piercing thrust one round sooner.
function spearFury(state: BattleState, data: EncounterDefinition, heroId: string): void {
  if (hasCap(data, heroId, 'spearfury')) shorten(state.heroes.find(h => h.id === heroId), 'pierce', state.round);
}
// A boss phase begins on the boss's own turn: it summons its waiting reserves into their slots (they join the queue
// next round) and its moves switch to the new phase's cycle.
function beginPhase(state: BattleState, data: EncounterDefinition, enemy: EnemyState, events: BattleEvent[]): void {
  const phase = pendingPhase(state, data, enemy.id); if (!phase) return;
  enemy.phase = (enemy.phase ?? 0) + 1;
  if (!phase.immediate) {
    enemy.phaseRound = state.round; delete enemy.cycleLag; delete enemy.postpone; delete enemy.deflect; delete enemy.staggerRound;
  }
  events.push({ type: 'phase', sourceId: enemy.id, targetId: enemy.id, text: phase.name });
  for (const slot of phase.summon ?? []) {
    const minion = state.enemies.find(e => e.id === slot); const def = data.enemies.find(e => e.id === slot);
    if (!roomFor(state, data, def)) continue;
    if (minion?.absent && def) { delete minion.absent; minion.hp = def.maxHp; if (phase.immediate) minion.summonedRound = state.round; events.push({ type: 'summon', sourceId: enemy.id, targetId: slot, text: 'Reinforcements.' }); }
  }
}
function beginImmediatePhases(state: BattleState, data: EncounterDefinition, events: BattleEvent[]): void {
  if (!data.phases?.some(p => p.immediate) || state.heroes.every(h => h.hp <= 0)) return;
  for (const enemy of state.enemies) if (pendingPhase(state, data, enemy.id)?.immediate) beginPhase(state, data, enemy, events);
}
// P02: a full field (five standing, or three in that row) leaves a summoned foe waiting; it never replaces anyone.
function roomFor(state: BattleState, data: EncounterDefinition, def: EncounterDefinition['enemies'][number] | undefined): boolean {
  const standing = state.enemies.filter(e => e.hp > 0);
  return !!def && standing.length < MAX_SIDE && standing.filter(e => data.enemies.find(d => d.id === e.id)?.row === def.row).length < ROW_SLOTS;
}
// P11-05 R2 summon move: each listed foe that is down or not yet on the field comes back at full HP with no statuses (a
// fresh state, so no Mark, acid, venom, curse or shove carries over) while there is room; it acts from the next round.
function summonMove(state: BattleState, data: EncounterDefinition, enemy: EnemyState, slots: readonly string[], events: BattleEvent[]): void {
  for (const slot of slots) {
    const index = state.enemies.findIndex(e => e.id === slot); const def = data.enemies.find(e => e.id === slot);
    if (index < 0 || !def || state.enemies[index]!.hp > 0 || !roomFor(state, data, def)) continue;
    state.enemies[index] = { id: def.id, hp: def.maxHp, markedUntil: 0, summonedRound: state.round };
    events.push({ type: 'summon', sourceId: enemy.id, targetId: slot, text: 'The court returns.' });
  }
}
// A duelist's parry: the parried attacker is countered (marked with parry mark) and the parry is spent; endless dance
// readies her precision strike one round sooner.
function parried(state: BattleState, data: EncounterDefinition, enemy: EnemyState, duelist: HeroState, events: BattleEvent[]): void {
  state.parry = null; if (duelist.hp <= 0) return;
  events.push({ type: 'parry', sourceId: duelist.id, targetId: enemy.id, text: 'Parry.' });
  if (enemy.hp > 0) strikeBack(state, data, duelist.id, enemy, skillPower(data, duelist.id, 'parry'), events, 'The duelist ripostes.');
  if (enemy.hp > 0 && hasCap(data, duelist.id, 'parrymark')) { enemy.markedUntil = Math.max(enemy.markedUntil, state.round + data.rules.markDuration); events.push({ type: 'mark', sourceId: duelist.id, targetId: enemy.id, text: 'Enemy marked.' }); }
  if (hasCap(data, duelist.id, 'endlessdance')) shorten(duelist, 'execute', state.round);
}
function automaticTurns(state: BattleState, data: EncounterDefinition, turns: TurnStage[], presentation = false): void {
  while (state.outcome === 'active' && !currentHeroId(state, data)) {
    const actorId = currentActorId(state)!;
    const intent = enemyIntent(state, data, actorId, state.round);
    state.intent = intent;
    const before = presentation ? structuredClone(state) : undefined;
    const events: BattleEvent[] = [];
    const enemy = state.enemies.find(e => e.id === actorId)!;
    if (intent) {
      const g = state.guard; const guard = g && (g.sourceId === actorId || g.uses || g.all) && (g.targetId === intent.targetId || g.alsoId === intent.targetId) && living(state, g.heroId) ? g : null;
      // One enemy hit on one hero: a shadow step dodges it, otherwise reductions apply and it lands.
      const strike = (recipient: HeroState, guard: BattleState['guard']) => {
        // An archer's disengage dodges physical hits only.
        if (recipient.evading && !(recipient.evadePhysical && intent.kind !== 'physical')) {
          // A scout's shadow step: the whole hit misses, so nothing is absorbed and no counter triggers.
          if (recipient.evadeExtra) recipient.evadeExtra--; else { delete recipient.evading; delete recipient.evadeBy; delete recipient.evadePhysical; }
          events.push({ type: 'dodge', sourceId: actorId, targetId: recipient.id, amount: 0, text: 'The attack misses the evading scout.' });
          const mend = Math.min(talentRule(data, recipient.id, 'dodgeHeal'), data.heroes.find(h => h.id === recipient.id)!.maxHp - recipient.hp);
          if (mend > 0) { recipient.hp += mend; events.push({ type: 'heal', sourceId: recipient.id, targetId: recipient.id, amount: mend, text: 'The scout recovers after dodging.' }); }
          if (hasPassive(data, recipient.id, 'shadowcounter')) strikeBack(state, data, recipient.id, enemy, data.rules.shadowCounter, events, 'The scout strikes back from the shadows.');
          // Sefa's p4 (OD-29): a dodge readies her blade storm sooner.
          if (hasCap(data, recipient.id, 'sefa4')) shorten(recipient, 'backstab', state.round);
        } else {
          // Reductions apply in order: Guard, a taunting warden (stoneskin ★5 is stronger), then a knight's rally.
          const strong = enraged(state, data, enemy.id) ? Math.ceil(intent.damage * (1 + data.rules.traits!.enragePercent / 100)) : intent.damage;
          // The alchemist's smoke weakens the foe's next move.
          const softened = enemy.weaken ? Math.ceil(strong * (1 - enemy.weaken / 100)) : strong;
          // A martial clash (save v54) takes the stored fist's damage off the move aimed at Kael.
          const weakened = enemy.clash?.heroId === recipient.id ? Math.max(0, softened - enemy.clash.amount) : softened;
          // Recruit trees: a song of dread cuts every move; a fury tonic leaves its drinker exposed.
          const dread = state.song?.action === 'dread' && living(state, state.song.heroId) ? songPower(data, state.song.heroId, 'dread') : 0;
          const quiet = dread ? Math.ceil(weakened * (1 - dread / 100)) : weakened;
          const tonic = (recipient.exposed?.round ?? 0) >= state.round ? Math.ceil(quiet * (1 + recipient.exposed!.percent / 100)) : quiet;
          // A charging spear (save v50) is open to every hit until his next turn.
          const raw = state.charge?.heroId === recipient.id ? Math.ceil(tonic * (1 + CHARGE_EXPOSED / 100)) : tonic;
          // Aegis's p1 (OD-29): covering an ally below half HP cuts more.
          const covered = guard && state.heroes.find(h => h.id === (guard.alsoId === intent.targetId ? guard.alsoId : guard.targetId));
          const promise = covered && covered.id !== guard!.heroId && covered.hp * 2 < data.heroes.find(h => h.id === covered.id)!.maxHp ? capAmount(data, guard!.heroId, 'aegis1') / 100 : 0;
          let incoming = guard ? Math.ceil(raw * (1 - Math.min(0.9, guardReductionOf(data, guard.heroId) + promise))) : raw;
          // A knight standing beside an ally (rouse, save v53) takes the covered hit lighter still (less when Aegis's p4
          // spreads it over two allies).
          if (guard?.rouse) incoming = Math.ceil(incoming * (1 - (ROUSE_CUT - capAmount(data, guard.heroId, 'aegis4')) / 100));
          let protector = guard?.heroId;
          // Brann's p2 (OD-29): a taunt below half HP cuts more.
          const foreman = recipient.hp * 2 < data.heroes.find(h => h.id === recipient.id)!.maxHp ? capAmount(data, recipient.id, 'brann2') / 100 : 0;
          if (state.taunt?.heroId === recipient.id) incoming = Math.ceil(incoming * (1 - Math.min(0.9, tauntReductionOf(data, recipient.id) + foreman)));
          const rally = state.rally;
          if (rally && rally.ids.includes(recipient.id) && living(state, rally.heroId)) {
            const low = rally.low === recipient.id ? capAmount(data, rally.heroId, 'aegis3') / 100 : 0;
            incoming = Math.ceil(incoming * (1 - Math.min(0.9, rallyReductionOf(data, rally.heroId) + low))); rally.ids.splice(rally.ids.indexOf(recipient.id), 1); protector ??= rally.heroId;
          }
          if (state.bulwark && living(state, state.bulwark.heroId) && data.heroes.find(h => h.id === recipient.id)!.lane === 'front') incoming = Math.ceil(incoming * (1 - skillPower(data, state.bulwark.heroId, 'bulwark') / 100));
          // Talents: a braced spear's front wall; a spear wall's landed counters cut later front-lane hits (save v50); then a
          // priest's solace.
          const brace = state.counter;
          if (brace && intent.kind === 'physical' && living(state, brace.heroId) && data.heroes.find(h => h.id === recipient.id)!.lane === 'front') {
            if (hasCap(data, brace.heroId, 'frontwall')) incoming = Math.ceil(incoming * (1 - capAmount(data, brace.heroId, 'frontwall') / 100));
            if (brace.wall && brace.stacks) incoming = Math.ceil(incoming * (1 - brace.stacks * SPEARWALL_STEP / 100));
            // Garran's p3 (OD-29): the most hurt front-lane ally behind the wall takes less still.
            if (brace.wall && hasCap(data, brace.heroId, 'garran3')) {
              const ratio = (h: HeroState) => h.hp / data.heroes.find(d => d.id === h.id)!.maxHp;
              const low = state.heroes.filter(h => h.hp > 0 && data.heroes.find(d => d.id === h.id)!.lane === 'front').reduce<HeroState | undefined>((a, h) => !a || ratio(h) < ratio(a) ? h : a, undefined);
              if (low?.id === recipient.id) incoming = Math.ceil(incoming * (1 - capAmount(data, brace.heroId, 'garran3') / 100));
            }
          }
          if (state.solace?.targetId === recipient.id && living(state, state.solace.heroId)) incoming = Math.ceil(incoming * (1 - capAmount(data, state.solace.heroId, 'solace') / 100));
          // A dancer's deep beat steadies this ally against the next hit it takes; the cut comes back at the attacker.
          let counterStep: { heroId: string; amount: number } | undefined;
          const steady = state.steady;
          if (steady && (steady.until < state.round || !living(state, steady.heroId))) delete state.steady;
          else if (steady && incoming > 0) {
            const low = recipient.hp * 2 < data.heroes.find(h => h.id === recipient.id)!.maxHp ? steady.low : 0;
            const cut = Math.ceil(incoming * (1 - Math.min(90, steady.percent + low) / 100)); counterStep = { heroId: steady.heroId, amount: incoming - cut }; incoming = cut;
          }
          // Release A trees: a priest's halo (energy), then a duelist's parry.
          if (state.halo && intent.kind === 'energy' && living(state, state.halo.heroId)) incoming = Math.ceil(incoming * (1 - skillPower(data, state.halo.heroId, 'halo') / 100));
          const parry = state.parry?.heroId === recipient.id && (state.parry.all || intent.kind === 'physical') ? state.parry : null;
          if (parry) incoming = Math.ceil(incoming * (1 - (parry.all ? capAmount(data, recipient.id, 'parryall') / 100 : PARRY_REDUCTION)));
          // A warden's guardian stone takes the edge off this ally's first hit, and he recovers.
          const stone = state.stone;
          if (intent.stoned && stone && recipient.id === stone.heroId && living(state, stone.heroId)) {
            incoming = Math.ceil(incoming * (1 - stone.percent / 100));
            const warden = state.heroes.find(h => h.id === stone.heroId)!; const mend = Math.min(GUARD_STONE_HEAL, data.heroes.find(d => d.id === warden.id)!.maxHp - warden.hp);
            if (mend > 0) { warden.hp += mend; events.push({ type: 'heal', sourceId: warden.id, targetId: warden.id, amount: mend, text: 'Guardian stone.' }); }
          }
          // The recipient's own Armour or Resistance (gear), by the move's kind.
          const defense = defenseOf(data, recipient.id, intent.kind); if (defense) incoming = Math.ceil(incoming * (1 - defense / 100));
          if (state.song?.action === 'valor' && living(state, state.song.heroId) && hasCap(data, state.song.heroId, 'chorus')) incoming = Math.max(0, incoming - capAmount(data, state.song.heroId, 'chorus'));
          hit(state, data, enemy, intent, recipient, incoming, events, protector);
          // Aegis's p2 (OD-29): each covered hit mends him a little.
          if (guard && guard.heroId === recipient.id && recipient.hp > 0 && hasCap(data, recipient.id, 'aegis2')) {
            const mend = Math.min(capAmount(data, recipient.id, 'aegis2'), data.heroes.find(h => h.id === recipient.id)!.maxHp - recipient.hp);
            if (mend > 0) { recipient.hp += mend; events.push({ type: 'heal', sourceId: recipient.id, targetId: recipient.id, amount: mend, text: 'The knight keeps his promise.' }); }
          }
          if (parry && !parry.all) parried(state, data, enemy, recipient, events);
          if (counterStep && counterStep.amount > 0 && enemy.hp > 0 && living(state, counterStep.heroId)) {
            const back = Math.min(enemy.hp, tired(data, counterStep.heroId, veiled(state, data, enemy, counterStep.amount))); enemy.hp -= back;
            events.push({ type: 'damage', sourceId: counterStep.heroId, targetId: enemy.id, amount: back, text: 'Counter step.' });
            if (!enemy.hp) { events.push({ type: 'down', targetId: enemy.id, text: 'Enemy falls.' }); chainReaction(state, data, enemy, events); }
          }
        }
      };
      if (intent.special === 'phase') beginPhase(state, data, enemy, events);
      else if (intent.special === 'stagger') events.push({ type: 'stagger', sourceId: actorId, targetId: actorId, text: 'Staggered.' });
      else if (enemy.interruptedRound === state.round) {
        events.push({ type: 'cancel', sourceId: actorId, cause: intent.kind === 'energy' ? 'sealed' : 'interrupted', text: intent.kind === 'energy' ? 'Energy move sealed.' : 'Physical attack interrupted.' });
        if (data.enemies.find(e => e.id === actorId)?.boss) enemy.steadyRound = state.round + STEADFAST_ROUNDS;
        // P11-05 R1: a cancelled breakable charge staggers the foe's next move (each foe acts once a round).
        if (intent.charge && intent.breakable) enemy.staggerRound = state.round + 1;
        // Mage sigil reflect (tree modifier): a sealed move strikes its own caster for a share of its damage.
        const by = enemy.interruptedBy;
        if (by && intent.kind === 'energy' && hasCap(data, by, 'sigilreflect') && living(state, by)) strikeBack(state, data, by, enemy, Math.floor(intent.damage * capAmount(data, by, 'sigilreflect') / 100), events, 'The seal reflects the move.');
      } else if (intent.charge) events.push({ type: 'charge', sourceId: actorId, targetId: intent.targetId, text: 'Gathering power.' });
      else if (intent.raiseCrystalArmor) {
        const armor = data.enemies.find(e => e.id === actorId)!.crystalArmor!;
        enemy.crystalArmor = { until: state.round + armor.turns, hits: armor.hits };
        events.push({ type: 'buff', sourceId: actorId, targetId: actorId, text: 'Crystal armor rises.' });
      }
      else if (intent.summon) summonMove(state, data, enemy, intent.summon, events);
      else if (intent.mend) {
        // Map 4: the foe mends itself (no target, never above its max HP).
        const max = data.enemies.find(e => e.id === enemy.id)!.maxHp; const amount = Math.min(max - enemy.hp, Math.ceil(max * intent.mend / 100 / (1 + (enemy.mended ?? 0))));
        if (amount > 0) { enemy.hp += amount; enemy.mended = (enemy.mended ?? 0) + 1; events.push({ type: 'heal', sourceId: actorId, targetId: actorId, amount, text: 'The water mends.' }); }
      }
      // A whole-party move strikes every standing hero; Guard cannot cover it.
      else if (intent.all) {
        for (const h of state.heroes.filter(x => x.hp > 0)) {
          if (h.hp > 0) strike(h, intent.crystalCollapse && g?.sourceId === actorId && g.targetId === h.id && living(state, g.heroId) ? g : null);
        }
      }
      else if (enemy.deflect && enemy.deflect.until >= state.round && !lockedMove(intent) && state.enemies.some(e => e.id === enemy.deflect!.recipientId && e.hp > 0)) {
        // A Seer's deflection: the same move (its enrage/weaken included) lands on the chosen foe, never on a hero.
        const bent = enemy.deflect; const recipient = state.enemies.find(e => e.id === bent.recipientId)!; delete enemy.deflect;
        const strong = enraged(state, data, enemy.id) ? Math.ceil(intent.damage * (1 + data.rules.traits!.enragePercent / 100)) : intent.damage;
        const amount = Math.min(recipient.hp, enemy.weaken ? Math.ceil(strong * (1 - enemy.weaken / 100)) : strong); recipient.hp -= amount;
        events.push({ type: 'deflect', sourceId: bent.heroId, targetId: actorId, text: 'Fate bends the move.' });
        events.push({ type: 'damage', sourceId: actorId, targetId: recipient.id, amount, absorbed: 0, text: 'Deflected.' });
        if (!recipient.hp) { events.push({ type: 'down', targetId: recipient.id, text: 'Enemy falls.' }); chainReaction(state, data, recipient, events); }
      }
      else strike(state.heroes.find(h => h.id === (guard?.heroId ?? intent.targetId))!, guard);
      // A two-guard knight covers a set number of hits; a plain guard ends when its announced attacker acts.
      if (guard?.uses && events.some(e => e.type === 'damage' && e.sourceId === actorId)) { guard.uses--; if (!guard.uses) state.guard = null; }
      else if (state.guard?.sourceId === actorId && !state.guard.uses && !state.guard.all) state.guard = null;
      if (state.challenge?.enemyId === actorId) state.challenge = null;
      if (enemy.deflect && !lockedMove(intent)) delete enemy.deflect;
      if (intent.stoned && state.stone) {
        state.stone.ids = state.stone.ids.filter(id => id !== intent.stoneTargetId);
      }
      delete enemy.drawnBy;
    }
    if (enemy.crystalArmor && state.round >= enemy.crystalArmor.until) {
      delete enemy.crystalArmor;
      events.push({ type: 'dispel', sourceId: enemy.id, targetId: enemy.id, text: 'Crystal armor expires.' });
    }
    delete enemy.interruptedRound; delete enemy.interruptedBy; delete enemy.weaken; delete enemy.clash;
    if (enemy.staggerRound !== undefined && enemy.staggerRound <= state.round) delete enemy.staggerRound;
    // A shoved foe (and its partner) return to their rows once its own next turn ends.
    if (enemy.shoved) { const partner = enemy.shoved.partnerId; delete enemy.shoved; events.push({ type: 'shove', targetId: enemy.id, text: 'Back in its row.' }); if (partner) events.push({ type: 'shove', targetId: partner, text: 'Back in its row.' }); }
    beginImmediatePhases(state, data, events);
    const frame = structuredClone(state); const beat = state.beat; const round = state.round;
    finishOrAdvance(state, data, events);
    if (state.outcome !== 'active') { frame.outcome = state.outcome; frame.intent = null; }
    turns.push({ actorId, side: 'enemy', beat, round, intent, targetId: events.find(e => (e.type === 'damage' || e.type === 'dodge') && e.sourceId === actorId)?.targetId ?? intent?.targetId, state: frame, events, ...(presentation ? {before, after: structuredClone(state)} : {}) });
  }
}
export function entryReason(data: EncounterDefinition, entry?: BattleEntry): string {
  if (!entry) return '';
  if (!entry.hp || typeof entry.hp !== 'object') return 'Invalid party entry.';
  for (const [id, hp] of Object.entries(entry.hp)) {
    const hero = data.heroes.find(h => h.id === id);
    if (!hero || !Number.isInteger(hp) || hp < 0 || hp > hero.maxHp) return 'Invalid party entry.';
  }
  return data.heroes.some(h => (entry.hp[h.id] ?? h.maxHp) > 0) ? '' : 'The whole party is down.';
}
// Heroes entering at 0 HP start down: they never join the queue or receive targets.
// Opt-in boundaries avoid extra snapshot work in previews, replay and simulation.
export function beginBattle(data: EncounterDefinition, entry?: BattleEntry, presentation = false): Resolution {
  const invalid = entryReason(data, entry); if (invalid) throw new Error(invalid);
  const state: BattleState = {
    encounterId: data.id, beat: 1, round: 1, turnIndex: 0, order: [], outcome: 'active', guard: null, counter: null, taunt: null, song: null,
    // Equipment can start a standing hero with a barrier.
    heroes: data.heroes.map(h => { const hp = entry?.hp[h.id] ?? h.maxHp; return { id: h.id, hp, barrier: hp > 0 ? h.gear?.barrier ?? 0 : 0, cooldowns: {} }; }),
    // Reserves wait off the field at 0 HP until a boss phase summons them.
    enemies: data.enemies.map(e => e.reserve ? { id: e.id, hp: 0, markedUntil: 0, absent: true } : { id: e.id, hp: e.maxHp, markedUntil: 0 }), intent: null, commands: [],
  };
  // Wind set (4 pieces): the wearer acts before everyone in round 1.
  for (const h of state.heroes) if (h.hp > 0 && data.heroes.find(d => d.id === h.id)!.gear?.firstStrike) h.hastedRound = 1;
  // Bard overture (talent): the battle opens with the song of mending already playing.
  const bard = data.heroes.find(h => hasCap(data, h.id, 'overture') && state.heroes.find(s => s.id === h.id)!.hp > 0);
  if (bard) state.song = { heroId: bard.id, action: 'mend', since: 1 };
  // Knight banner of fate (A6 capstone): every standing hero starts with a barrier of a share of his max HP.
  for (const k of data.heroes.filter(h => hasCap(data, h.id, 'fatebanner') && state.heroes.find(s => s.id === h.id)!.hp > 0)) {
    const amount = Math.round(k.maxHp * capAmount(data, k.id, 'fatebanner') / 100);
    for (const h of state.heroes) if (h.hp > 0) h.barrier = Math.max(h.barrier, amount);
  }
  // Priest dawn (capstone): a prayer already lingers, healing the party as round 2 begins.
  const dawn = data.heroes.find(h => hasCap(data, h.id, 'dawn') && state.heroes.find(s => s.id === h.id)!.hp > 0);
  if (dawn) state.prayerEcho = { heroId: dawn.id, round: 2, amount: skillPower(data, dawn.id, 'prayer') };
  // Archer silent hunter (capstone): the fastest foe on the field acts last in round 1.
  if (data.heroes.some(h => hasCap(data, h.id, 'stalker') && state.heroes.find(s => s.id === h.id)!.hp > 0)) {
    const fastest = data.enemies.filter(e => state.enemies.find(s => s.id === e.id)!.hp > 0).reduce<typeof data.enemies[number] | undefined>((best, e) => !best || e.speed > best.speed ? e : best, undefined);
    if (fastest) state.enemies.find(e => e.id === fastest.id)!.delayedRound = 1;
  }
  // Alchemist mobile lab (capstone): the slowest standing ally starts hasted (acts first in round 1).
  if (data.heroes.some(h => hasCap(data, h.id, 'mobilelab') && state.heroes.find(s => s.id === h.id)!.hp > 0)) {
    const slowest = data.heroes.filter(h => state.heroes.find(s => s.id === h.id)!.hp > 0).reduce<HeroDefinition | undefined>((low, h) => !low || h.speed < low.speed ? h : low, undefined);
    if (slowest) state.heroes.find(h => h.id === slowest.id)!.hastedRound = 1;
  }
  state.order = roundOrder(state, data); refreshIntent(state, data);
  const initial = structuredClone(state); const turns: TurnStage[] = [];
  automaticTurns(state, data, turns, presentation);
  return { initial, state, turns, events: turns.flatMap(t => t.events) };
}
export const createBattle = (data: EncounterDefinition, entry?: BattleEntry): BattleState => beginBattle(data, entry).state;
export function actionReason(state: BattleState, data: EncounterDefinition, heroId: string, action: ActionId): string {
  if (state.outcome !== 'active') return 'The encounter has ended.';
  const actor = state.heroes.find(h => h.id === heroId);
  if (!actor || actor.hp <= 0) return 'This hero is down.';
  if (!data.heroes.find(h => h.id === heroId)?.actions.includes(action)) return 'This hero does not have this action.';
  if (currentHeroId(state, data) !== heroId) return 'It is not this hero’s turn.';
  const remaining = (actor.cooldowns[action] ?? 0) - state.round;
  if (remaining > 0) return `Cooldown: ${remaining}`;
  const cost = chiCost(action);
  if (action === 'circlefist' && !actor.chi) return actor.hp > circleHpCost(data, heroId) ? '' : 'Not enough HP to pay for it.';
  return cost && (actor.chi ?? 0) < (cost === 'all' ? 1 : cost) ? 'Not enough chi.' : '';
}
export function targetOptions(state: BattleState, data: EncounterDefinition, heroId: string, action: ActionId): TargetOption[] {
  const unavailable = actionReason(state, data, heroId, action);
  // Dancer rework (owner 2026-11-05): each ally dance reaches another standing ally whether or not anything is cooling.
  if (['cadence', 'duet'].includes(action)) return data.heroes.map(h => {
    const actor = state.heroes.find(a => a.id === h.id);
    const reason = unavailable || (!actor || actor.hp <= 0 ? 'This hero is down.' : h.id === heroId ? 'Choose another ally.' : '');
    return { id: h.id, name: h.name, valid: !reason, reason };
  });
  if (action === 'communion' || action === 'sharewound') return data.heroes.map(h => {
    const ally = state.heroes.find(a => a.id === h.id); const me = state.heroes.find(a => a.id === heroId);
    const reason = unavailable || (!ally || ally.hp <= 0 ? 'This hero is down.' : h.id === heroId ? 'Choose another ally.' :
      action === 'communion' ? (communionFoe(state, data, heroId, h.id) ? '' : 'This enemy is down.') :
      ally.hp >= h.maxHp ? 'This ally is at full health.' : (me?.hp ?? 0) <= shareWound(state, data, heroId, h.id).cost ? 'Not enough HP to pay for it.' : '');
    return { id: h.id, name: h.name, valid: !reason, reason };
  });
  if (action === 'deepbeat') {
    const reason = unavailable || (state.steady?.heroId === heroId && state.steady.until >= state.round ? 'Already steadying the party.' : '');
    return [{ id: 'party', name: 'Party', valid: !reason, reason }];
  }
  if (action === 'rounddance') {
    const reason = unavailable || (!state.heroes.some(h => h.id !== heroId && h.hp > 0) ? 'Choose another ally.' : '');
    return [{ id: 'party', name: 'Party', valid: !reason, reason }];
  }
  if (action === 'aegis') {
    const adds = state.heroes.some(h => h.hp > 0 && h.barrier < skillPower(data, heroId, 'aegis'));
    const user = state.heroes.find(h => h.id === heroId);
    const secondary = !!user && user.barrier < levelBarrier(data, heroId, action);
    const reason = unavailable || (!adds && !secondary ? 'The party already has this barrier.' : '');
    return [{ id: 'party', name: 'Party', valid: !reason, reason }];
  }
  if (action === 'prayer') {
    const injured = state.heroes.some(h => h.hp > 0 && h.hp < data.heroes.find(d => d.id === h.id)!.maxHp);
    const reason = unavailable || (!injured ? 'The living party is at full health.' : '');
    return [{ id: 'party', name: 'Party', valid: !reason, reason }];
  }
  if (targetKind(action) === 'enemies') {
    const reason = unavailable || (!state.enemies.some(e => e.hp > 0) ? 'This enemy is down.' : '');
    return [{ id: 'enemies', name: 'Enemies', valid: !reason, reason }];
  }
  if (targetKind(action) === 'self') {
    // Self-only stances. Shadow step, challenge and rally lapse at the actor's own turn, so they cannot stack either.
    const reason = unavailable || ((action === 'brace' || action === 'spearwall') && state.counter?.heroId === heroId ? 'Already braced.' :
      (action === 'valor' || action === 'mend' || action === 'dread') && state.song?.heroId === heroId && state.song.action === action ? 'Already playing this song.' :
      action === 'finale' && state.song?.heroId !== heroId ? 'No song is playing.' : action === 'rouse' && !state.heroes.some(h => h.hp > 0 && h.id !== heroId) ? 'Choose another ally.' : '');
    return [{ id: heroId, name: data.heroes.find(h => h.id === heroId)?.name ?? heroId, valid: !reason, reason }];
  }
  if (action === 'haste') return data.heroes.map(h => {
    const ally = state.heroes.find(s => s.id === h.id)!;
    const reason = unavailable || (ally.hp <= 0 ? 'This hero is down.' : ally.hastedRound === state.round + 1 || ally.baton ? 'Already hasted.' : '');
    return { id: h.id, name: h.name, valid: !reason, reason };
  });
  // A priest's revive raises an ally who fell in this battle, once per battle; a blessing goes to another standing ally.
  if (action === 'revive') return data.heroes.map(h => {
    const ally = state.heroes.find(s => s.id === h.id)!;
    const reason = unavailable || ((state.revived ?? []).filter(id => id === heroId).length >= (hasCap(data, heroId, 'seren4') ? 2 : 1) ? 'Revive is used once per battle.' : ally.hp > 0 ? 'This ally is standing.' : !ally.fell ? 'Only an ally who fell in this battle.' : '');
    return { id: h.id, name: h.name, valid: !reason, reason };
  });
  // Recruit trees: fury goes to any standing ally; decoy, guardian stone and solo to another one (solo needs a song
  // that changes hits or healing).
  if (['fury', 'decoy', 'guardstone', 'solo'].includes(action)) return data.heroes.map(h => {
    const ally = state.heroes.find(s => s.id === h.id)!;
    const reason = unavailable || (ally.hp <= 0 ? 'This hero is down.' : action !== 'fury' && h.id === heroId ? 'Choose another ally.' :
      action === 'decoy' && ally.evading ? 'Already evading.' : action === 'solo' && (state.song?.heroId !== heroId || state.song.action === 'dread') ? 'No song of valor or mending is playing.' : '');
    return { id: h.id, name: h.name, valid: !reason, reason };
  });
  if (action === 'bless') return data.heroes.map(h => {
    const ally = state.heroes.find(s => s.id === h.id)!;
    const reason = unavailable || (ally.hp <= 0 ? 'This hero is down.' : '');
    return { id: h.id, name: h.name, valid: !reason, reason };
  });
  if (['guard', 'ward', 'heal', 'sanctuary'].includes(action)) return data.heroes.map(h => {
    const actor = state.heroes.find(s => s.id === h.id)!;
    const reason = unavailable || (actor.hp <= 0 ? 'This hero is down.' : action === 'sanctuary' && actor.sanctum ? 'This ally already has a sanctuary.' :
      action === 'guard' && !state.intent?.crystalCollapse && state.intent?.targetId !== h.id ? 'Guard must protect the announced target.' :
      action === 'heal' && actor.hp >= h.maxHp && overflowBarrier(data, heroId, actor) <= 0 ? 'This ally is at full health.' :
      action === 'ward' && actor.barrier >= skillPower(data, heroId, 'ward') ? 'This ally already has this barrier.' : '');
    return { id: h.id, name: h.name, valid: !reason, reason };
  });
  return data.enemies.map(e => {
    const actor = state.enemies.find(s => s.id === e.id);
    const reason = unavailable || (!actor || actor.hp <= 0 ? 'This enemy is down.' :
      screened(state, data, heroId, action, e.id) ? 'A front-row enemy shields this target.' : action === 'lifetoll' && !actor.hexes?.some(h => h.heroId === heroId) ? 'No curse on this enemy.' : action === 'disarm' && actor.venom?.heroId !== heroId ? 'No poison on this enemy.' : action === 'deflectfate' ? deflectReason(state, data, heroId, e.id)
      : '');
    return { id: e.id, name: e.name, valid: !reason, reason };
  });
}
export function validateCommand(state: BattleState, data: EncounterDefinition, command: Command): string {
  if (state.encounterId !== data.id) return 'Encounter mismatch.';
  if (command.beat !== state.beat) return 'The preview is stale. Select an action again.';
  const reason = actionReason(state, data, command.heroId, command.action);
  if (reason) return reason;
  // Dancer rework (save v48): no dance picks a cooling skill or a cooldown recipient any more.
  if (command.cooldownAction !== undefined) return 'This action does not select a cooling skill.';
  if (command.cooldownTargetId !== undefined) return 'Invalid cooldown recipient.';
  if (command.action === 'deflectfate') { const why = command.recipientId === undefined ? 'Choose the enemy to bend it onto.' : deflectReason(state, data, command.heroId, command.targetId, command.recipientId); if (why) return why; }
  else if (command.recipientId !== undefined) return 'This action does not bend a move.';
  const target = targetOptions(state, data, command.heroId, command.action).find(t => t.id === command.targetId);
  return target?.valid ? '' : target?.reason || 'Invalid target.';
}
const crystalMagic: ReadonlySet<ActionId> = new Set(['bolt', 'storm', 'dispel', 'sigil', 'starneedle', 'crossing', 'readorbit', 'note', 'saintarc', 'saintstrike', 'communion', 'vowstrike', 'lastlight', 'finale']);
const crystalBreakers: ReadonlySet<ActionId> = new Set(['bash', 'slam', 'quake', 'tremor', 'releasefist', 'perfectfist']);

export function resolveCommand(initial: BattleState, data: EncounterDefinition, command: Command, presentation = false): Resolution {
  const invalid = validateCommand(initial, data, command); if (invalid) throw new Error(invalid);
  const state = structuredClone(initial); const events: BattleEvent[] = []; const turns: TurnStage[] = [];
  const hero = data.heroes.find(h => h.id === command.heroId)!; const actor = state.heroes.find(h => h.id === hero.id)!;
  for (const h of state.heroes) if (h.lastlight && (h.lastlight.heroId === hero.id || !lastLightOf(state, h))) delete h.lastlight;
  const base = data.skills[command.action];
  const enemy = state.enemies.find(e => e.id === (command.action === 'communion' ? communionFoe(state, data, command.heroId, command.targetId) : command.targetId));
  const skill = { ...base, power: skillPower(data, hero.id, command.action), cooldown: skillCooldown(data, hero.id, command.action) };
  const crystalHits = new Map<EnemyState, number>();
  let directDamage = 0;
  let cooldownAdjustment = 0;
  const chiBefore = actor.chi ?? 0;
  // Haste's baton (save v52) raises this one action, then it is spent.
  const baton = actor.baton ?? 0; delete actor.baton;
  const passed = (n: number) => baton ? Math.round(n * (100 + baton) / 100) : n;
  // A challenge's grudge (save v53) adds to this action's first hit, then it is spent.
  let grudge = Math.min(CHALLENGE_GRUDGE_MAX, actor.grudge?.amount ?? 0); delete actor.grudge;
  // What Brann took since his last command (save v55) feeds a rune slam now, then starts again.
  const bruise = actor.bruise ?? 0; delete actor.bruise;
  // Every hero hit adds corrosion, valor and its own capstone bonuses.
  const strike = (foe: EnemyState, power: number, text: string) => {
    const chosen=foe===enemy&&targetKind(command.action)==='enemy'&&power>0;
    let boss=chosen&&foe.markedUntil>state.round?bossPowerReady(state,data,hero.id,'focus'):0;
    // P11-05 breaker: the chosen foe was interrupted this round or announces a charge next.
    if(!boss&&chosen&&bossPowerReady(state,data,hero.id,'breaker')&&(foe.interruptedRound===state.round||!!nextIntentOf(state,data,foe.id)?.charge))boss=bossPowerReady(state,data,hero.id,'breaker');
    if(boss)actor.bossUsedRound=state.round;
    const banner = (actor.empowered?.round ?? 0) >= state.round ? actor.empowered!.percent : 0;
    const raised = banner || baton ? Math.round(power * (100 + banner + baton) / 100) : power;
    // A bard's solo gives this hero the song of valor twice more.
    const extra = (actor.solo?.round ?? 0) >= state.round && state.song?.action === 'valor' && living(state, state.song.heroId) ? songPower(data, state.song.heroId, 'valor') * (SOLO_TIMES - 1) : 0;
    const solo = actor.solo?.half ? Math.floor(extra / 2) : extra;
    const spite = power > 0 ? grudge : 0; if (spite) grudge = 0;
    const amount = Math.min(foe.hp, tired(data, hero.id, veiled(state, data, foe, raised + boss + solo + spite + hitBonus(state, data, foe.id) + talentHitBonus(state, data, hero.id, foe)))); foe.hp -= amount; directDamage += amount;
    if (amount > 0 && foe.crystalArmor) crystalHits.set(foe, (crystalHits.get(foe) ?? 0) + amount);
    events.push({ type: 'damage', sourceId: hero.id, targetId: foe.id, amount, text });
    if (!foe.hp) { events.push({ type: 'down', targetId: foe.id, text: 'Enemy falls.' }); chainReaction(state, data, foe, events); reap(state, data, hero.id, foe, events); }
    // A coated blade (save v56) poisons each foe it lands on, one stack a hit.
    if (actor.coated && amount > 0 && foe.hp > 0) {
      actor.coated--; if (!actor.coated) delete actor.coated;
      const stacks = Math.min(VENOM_MAX, (foe.venom?.heroId === hero.id ? foe.venom.stacks : 0) + 1); foe.venom = { heroId: hero.id, stacks, until: state.round + VENOM_ROUNDS - 1 };
      events.push({ type: 'venom', sourceId: hero.id, targetId: foe.id, amount: stacks, text: 'Poisoned.' });
    }
    leech(state, data, hero.id, amount, events);
    thorned(state, data, foe, hero.id, amount, events);
  };
  const damage = (power: number) => strike(enemy!, power, 'Hero attacks.');
  // Split bolt (talent): the other living enemies take half the skill power; piercing line only the one in the same column.
  const splash = (power: number, column = false) => { for (const foe of state.enemies.filter(e => e.hp > 0 && e.id !== enemy!.id && (!column || e.id[1] === enemy!.id[1]))) strike(foe, Math.floor(power / 2), 'The hit carries on.'); };
  const row = (id: string) => foeRow(state, data, id);
  const barrier = (h: HeroState, full: number) => {
    const amount = passed(full); const added = h.hp > 0 ? Math.max(h.barrier, amount) - h.barrier : 0;
    if (added) { h.barrier += added; events.push({ type: 'barrier', sourceId: hero.id, targetId: h.id, amount: added, text: 'Added barrier.' }); }
  };
  const livingBefore = state.enemies.filter(e => e.hp > 0).map(e => e.id);
  const heal = (id: string, full: number) => {
    const target = state.heroes.find(h => h.id === id)!; if (!target.hp) return;
    const power = passed(tired(data, hero.id, full));
    const amount = Math.min(power, data.heroes.find(h => h.id === id)!.maxHp - target.hp);
    if (amount) { target.hp += amount; events.push({ type: 'heal', sourceId: hero.id, targetId: id, amount, text: 'Restored HP.' }); }
    // Afterglow (★5): healing beyond full HP becomes a barrier (capped, not stacking).
    // The mender set (4 pieces) does the same with its own cap; the larger cap applies.
    const cap = overflowCap(data, hero.id);
    const glow = cap ? Math.min(cap, power - amount) - target.barrier : 0;
    if (glow > 0) { target.barrier += glow; events.push({ type: 'barrier', sourceId: hero.id, targetId: id, amount: glow, text: 'Overflowing light becomes a barrier.' }); }
  };
  const nextIntent = () => nextIntentOf(state, data, command.targetId);
  // A foe's next move is cut by a percent (the larger cut stands); an alchemist's corrosion.
  const weaken = (foe: EnemyState, percent: number) => {
    foe.weaken = Math.max(foe.weaken ?? 0, percent); events.push({ type: 'weaken', sourceId: hero.id, targetId: foe.id, amount: foe.weaken, text: 'Next move weakened.' });
  };
  const corrode = (foe: EnemyState, half = false) => {
    if (foe.hp <= 0) return;
    foe.corrodedUntil = state.round + data.rules.corrodeDuration + (hasPassive(data, hero.id, 'potent') ? 1 : 0); foe.corrodeBonus = half ? Math.floor(corrodeBonusOf(data, hero.id) / 2) : corrodeBonusOf(data, hero.id);
    events.push({ type: 'corrode', sourceId: hero.id, targetId: foe.id, amount: foe.corrodeBonus, text: 'Enemy corroded.' });
  };
  // Hexer: lay `add` stacks (cap 3) living `life` more round-ends after this one's; a full stack refreshed by Wynne's
  // p4 keeps at least two more.
  const hex = (foe: EnemyState, add: number, life: number) => {
    if (foe.hp <= 0) return undefined;
    const list = foe.hexes ??= []; let h = list.find(x => x.heroId === hero.id);
    if (!h) { h = { heroId: hero.id, stacks: 0, until: 0 }; list.push(h); }
    const full = h.stacks >= HEX_MAX; h.stacks = Math.min(HEX_MAX, h.stacks + add);
    h.until = Math.max(h.until, state.round + life + (full && hasCap(data, hero.id, 'wynne4') ? 1 : 0));
    events.push({ type: 'hex', sourceId: hero.id, targetId: foe.id, amount: h.stacks, text: 'Curse.' });
    return h;
  };
  switch (command.action) {
    case 'sharewound': {
      const ally = state.heroes.find(h => h.id === command.targetId)!; const { cost, gift } = shareWound(state, data, hero.id, ally.id);
      actor.hp -= cost; events.push({ type: 'damage', sourceId: hero.id, targetId: hero.id, amount: cost, text: 'The saint shares the wound.' });
      if (gift > 0) { ally.hp += gift; events.push({ type: 'heal', sourceId: hero.id, targetId: ally.id, amount: gift, text: 'The wound is shared.' }); }
      break;
    }
    case 'saintstrike': case 'communion': case 'vowstrike': case 'lastlight': {
      let power = skill.power;
      const hurt = (h: HeroState, percent: number) => h.id !== hero.id && h.hp > 0 && h.hp * 100 < data.heroes.find(d => d.id === h.id)!.maxHp * percent;
      if (command.action === 'saintstrike' && state.heroes.some(h => hurt(h, 50))) power += capAmount(data, hero.id, 'metta2');
      if (command.action === 'vowstrike' && state.heroes.filter(h => h.hp > 0 && h.hp < data.heroes.find(d => d.id === h.id)!.maxHp && data.heroes.find(d => d.id === h.id)!.lane === 'front').length >= 2) power += capAmount(data, hero.id, 'thiran3');
      damage(power); break;
    }
    case 'saintarc': {
      const foes = state.enemies.filter(e => e.hp > 0); const front = foes.filter(e => row(e.id) === 'front');
      for (const foe of front.length ? front : foes) strike(foe, skill.power, 'Saint arc.');
      break;
    }
    case 'cadence': case 'duet': case 'rounddance': case 'deepbeat': case 'echofoot': case 'closingstep': {
      const chosen = state.heroes.find(h => h.id === command.targetId);
      const others = state.heroes.filter(h => h.id !== hero.id && h.hp > 0);
      const ratio = (h: HeroState) => h.hp / data.heroes.find(d => d.id === h.id)!.maxHp;
      const beat = (n: number) => {
        const before = actor.beats ?? 0; const after = Math.min(BEAT_MAX, before + n);
        if (after !== before) { actor.beats = after; events.push({ type: 'beat', sourceId: hero.id, targetId: hero.id, amount: after - before, text: 'Beat.' }); }
      };
      switch (command.action) {
        case 'cadence': {
          barrier(chosen!, skill.power);
          // The only dance that still quickens: one skill, once per use, never to before the round after its use.
          const action = (hasCap(data, hero.id, 'dancerCadenceShort') ? [...cooldownTargets(state, data, chosen!.id)].sort((a, b) => chosen!.cooldowns[a]! - chosen!.cooldowns[b]!) : cooldownTargets(state, data, chosen!.id))[0];
          if (action) {
            const before = chosen!.cooldowns[action]!; const floor = before - skillCooldown(data, chosen!.id, action) + 1;
            const after = Math.max(state.round, floor, before - 1);
            if (after <= state.round) delete chosen!.cooldowns[action]; else chosen!.cooldowns[action] = after;
            const once = action === 'revive' || data.skills[action].cooldown >= 4;
            if (once) chosen!.quickenedBattle = [...chosen!.quickenedBattle ?? [], action]; else chosen!.quickened = [...chosen!.quickened ?? [], action];
            if (before > after) events.push({ type: 'cooldown', sourceId: hero.id, targetId: chosen!.id, action, amount: before - after, text: 'Cooldown recovered.' });
          }
          if (hasCap(data, hero.id, 'lalin1') && !state.commands.some(c => c.heroId === hero.id && c.action === 'cadence')) cooldownAdjustment--;
          break;
        }
        case 'duet': {
          // The bound ally's next skill before the end of next round is echoed by this dancer (once).
          const percent = skill.power + (hasCap(data, hero.id, 'dancerDuetFocus') ? 15 : 0);
          const bound = [chosen!, ...hasCap(data, hero.id, 'wila4') ? others.filter(h => h.id !== chosen!.id).sort((a, b) => ratio(a) - ratio(b)).slice(0, 1) : []];
          for (const ally of bound) {
            ally.echo = [...(ally.echo ?? []).filter(e => e.heroId !== hero.id), { heroId: hero.id, percent, until: state.round + 1 }];
            events.push({ type: 'buff', sourceId: hero.id, targetId: ally.id, amount: percent, text: 'Duet.' });
          }
          break;
        }
        case 'rounddance': {
          // Every other standing ally gains a barrier (the two lowest a larger one with the pair node) and the dancer one
          // beat per ally in the round (up to BEAT_MAX), so a round dance can ready a closing step at once.
          const pair = hasCap(data, hero.id, 'dancerRoundPair');
          const list = pair ? [...others].sort((a, b) => ratio(a) - ratio(b)).slice(0, 2) : others;
          for (const ally of list) barrier(ally, skill.power + (pair ? ROUND_PAIR_BONUS : 0));
          beat(list.length);
          if (hasCap(data, hero.id, 'wila1') && !state.commands.some(c => c.heroId === hero.id && c.action === 'rounddance')) cooldownAdjustment--;
          if (hasCap(data, hero.id, 'wila3') && list.length >= 3) cooldownAdjustment--;
          break;
        }
        case 'deepbeat': {
          // Every enemy hit on the party until the end of this round is cut by the power in percent (more on a hero below
          // half HP with Cerise p3) and the attacker takes the cut back (the counter step); one beat.
          const percent = Math.min(90, skill.power + (hasCap(data, hero.id, 'dancerDeep') ? 10 : 0));
          state.steady = { heroId: hero.id, percent, low: capAmount(data, hero.id, 'lalin3') * DEEP_BEAT_LOW, until: state.round };
          events.push({ type: 'buff', sourceId: hero.id, targetId: hero.id, amount: percent, text: 'Steady.' });
          beat(1);
          break;
        }
        case 'echofoot':
          damage(skill.power); beat(hasCap(data, hero.id, 'dancerEchoChoose') ? 2 : 1); break;
        case 'closingstep': {
          // Spends every beat: each standing foe takes the power plus the power again per beat.
          const spent = actor.beats ?? 0; delete actor.beats;
          if (spent) events.push({ type: 'beat', sourceId: hero.id, targetId: hero.id, amount: -spent, text: 'Beats spent.' });
          for (const foe of state.enemies.filter(e => e.hp > 0)) strike(foe, skill.power * (1 + spent), 'Closing step.');
          if (spent >= BEAT_MAX) cooldownAdjustment -= capAmount(data, hero.id, 'dancerClosingQuick');
          cooldownAdjustment -= capAmount(data, hero.id, 'lalin4'); break;
        }
      }
      break;
    }
    case 'deflectfate': {
      // Seer rework (save v51): the bend is set first, then a small hit lands on the bent foe.
      const until = nextIntentOf(state, data, enemy!.id)!.round;
      enemy!.deflect = { heroId: hero.id, recipientId: command.recipientId!, until };
      events.push({ type: 'deflect', sourceId: hero.id, targetId: enemy!.id, text: 'Fate is bent.' });
      if (skill.power > 0) damage(skill.power);
      if (hasCap(data, hero.id, 'astrid1') && !state.commands.some(c => c.heroId === hero.id && c.action === 'deflectfate')) cooldownAdjustment--;
      if (hasCap(data, hero.id, 'astrid4') && row(command.recipientId!) !== row(enemy!.id)) cooldownAdjustment--;
      break;
    }
    case 'turncycle': {
      // Seer rework (save v51): an energy hit; a big move next for the target is delayed one round first (any move
      // otherwise: the hit alone). Turn back (`seerTurnRefund`) shortens the cooldown when a move was really delayed.
      const delays = !postponeReason(state, data, enemy!.id);
      if (delays) {
        postponeMove(state, data, enemy!, hero.id);
        events.push({ type: 'dial', sourceId: hero.id, targetId: enemy!.id, amount: 1, text: 'The big move is delayed.' });
        cooldownAdjustment -= capAmount(data, hero.id, 'seerTurnRefund');
      }
      if (skill.power > 0) damage(skill.power);
      break;
    }
    case 'doubledial': {
      // Falling star (save v51): set now, it strikes every standing foe as this round ends, unless Astrid falls first.
      state.meteors = [...state.meteors ?? [], { heroId: hero.id, round: state.round, power: skill.power }];
      events.push({ type: 'meteor', sourceId: hero.id, targetId: hero.id, text: 'A star begins to fall.' });
      break;
    }
    case 'starneedle': {
      const lone = state.enemies.filter(e => e.hp > 0).length === 1;
      damage(skill.power + (lone ? capAmount(data, hero.id, 'seerNeedleLone') : 0) + (deflectReason(state, data, hero.id, enemy!.id) ? capAmount(data, hero.id, 'seerNeedleBlocked') : 0));
      break;
    }
    case 'readorbit': {
      const next = nextIntentOf(state, data, enemy!.id);
      damage(skill.power + (lockedMove(next) ? capAmount(data, hero.id, 'seerOrbitLocked') : 0) + (next?.all ? capAmount(data, hero.id, 'astrid3') : 0));
      break;
    }
    case 'crossing': {
      // The highest-HP other standing foe receives the target's next normal move (ties by encounter order).
      const pick = () => state.enemies.filter(e => e.hp > 0 && e.id !== enemy!.id).sort((a, b) => b.hp - a.hp || data.enemies.findIndex(d => d.id === a.id) - data.enemies.findIndex(d => d.id === b.id))[0];
      const bends = !lockedMove(nextIntentOf(state, data, enemy!.id)) && !!pick();
      damage(skill.power + (bends ? capAmount(data, hero.id, 'seerCrossingHit') : 0));
      const to = pick(); const next = nextIntentOf(state, data, enemy!.id);
      if (bends && enemy!.hp > 0 && to && next && !lockedMove(next)) {
        enemy!.deflect = { heroId: hero.id, recipientId: to.id, until: next.round };
        events.push({ type: 'deflect', sourceId: hero.id, targetId: enemy!.id, text: 'Fate is bent.' });
      }
      break;
    }
    case 'threadhex': {
      const fresh = !enemy!.hexes?.some(h => h.heroId === hero.id); const first = hasCap(data, hero.id, 'wynne1') && !enemy!.threaded?.includes(hero.id);
      hex(enemy!, fresh && hasCap(data, hero.id, 'hexThreadFresh') ? 2 : 1, first ? 2 : 1);
      if (first) enemy!.threaded = [...enemy!.threaded ?? [], hero.id];
      break;
    }
    case 'wovenhex': {
      const foes = state.enemies.filter(e => e.hp > 0); const front = foes.filter(e => row(e.id) === 'front');
      if (front.length >= 2) cooldownAdjustment -= capAmount(data, hero.id, 'hexWovenQuick');
      for (const foe of front.length ? front : foes) hex(foe, 1, 1);
      break;
    }
    case 'longthread': {
      const double = hasCap(data, hero.id, 'hexLongDouble');
      hex(enemy!, double ? 2 : 1, double ? 1 : 2 + capAmount(data, hero.id, 'hexLongLife')); break;
    }
    case 'knothex': {
      const had = !!enemy!.hexes?.some(h => h.heroId === hero.id);
      const h = hex(enemy!, 2, 1);
      // c4: tightening an existing curse also lengthens it one round-end (at most three ahead).
      if (h && had && hasCap(data, hero.id, 'hexKnotLife')) h.until = Math.max(h.until, Math.min(state.round + HEX_LIFE_CAP, h.until + 1));
      break;
    }
    // Pull Thread: the target's curse ticks once now, then loosens a stack (b2y keeps a full curse at three).
    case 'lifetoll': {
      const h = enemy!.hexes?.find(x => x.heroId === hero.id);
      pullHex(state, data, hero.id, enemy!, capAmount(data, hero.id, 'hexPullHeavy'), !(h && h.stacks >= HEX_MAX && hasCap(data, hero.id, 'hexPullKeep')), events);
      break;
    }
    // Pulling Ring: every standing foe; a cursed one ticks once now (no stack lost), an uncursed one takes a first stack.
    case 'tollring':
      for (const foe of state.enemies.filter(e => e.hp > 0)) {
        const h = foe.hexes?.find(x => x.heroId === hero.id);
        if (h) pullHex(state, data, hero.id, foe, h.stacks >= HEX_MAX ? capAmount(data, hero.id, 'hexRingFull') : 0, false, events);
        else hex(foe, 1, 1);
      }
      break;
    case 'gatherfist': damage(skill.power + (chiBefore === 0 ? capAmount(data, hero.id, 'kael1') : 0)); break;
    case 'flowfist': damage(skill.power + (chiBefore === 0 ? capAmount(data, hero.id, 'martialFlowZero') : 0)); break;
    case 'storedfist': {
      // Save v54 clash: when the target's next move aims at Kael, the fist's real damage comes off that move.
      const next = nextIntent(); const before = directDamage;
      damage(skill.power + (chiBefore === CHI_MAX ? capAmount(data, hero.id, 'martialStoredFull') : 0) - capAmount(data, hero.id, 'martialStoredBuild'));
      const dealt = directDamage - before;
      if (enemy!.hp > 0 && dealt > 0 && next && !next.all && next.targetId === hero.id) {
        enemy!.clash = { heroId: hero.id, amount: dealt };
        events.push({ type: 'clash', sourceId: hero.id, targetId: enemy!.id, amount: Math.min(dealt, next.damage), text: 'The fist meets the move.' });
      }
      break;
    }
    case 'releasefist': damage(releasePower(data, hero.id, chiBefore)); break;
    case 'perfectfist': damage(skill.power + capAmount(data, hero.id, 'martialPerfectHeavy') + capAmount(data, hero.id, 'kael4')); break;
    case 'circlefist': {
      // Save v54: with no chi, Kael pays in HP instead.
      if (!chiBefore) { const cost = circleHpCost(data, hero.id); actor.hp -= cost; events.push({ type: 'damage', sourceId: hero.id, targetId: hero.id, amount: cost, text: 'Kael pays in blood.' }); }
      const foes = state.enemies.filter(e => e.hp > 0); const front = foes.filter(e => row(e.id) === 'front');
      const power = skill.power + (front.length >= 2 ? capAmount(data, hero.id, 'martialCircleCrowd') : 0);
      for (const foe of front.length ? front : foes) strike(foe, power, 'Circle fist.');
      break;
    }
    case 'attack': case 'execute': case 'lunge': {
      const bonus = hero.empoweredByStatuses && enemy!.markedUntil > state.round ? data.rules.markedBonus : 0;
      // Lyra's p1 (OD-29): a precision strike on a foe about to hit someone else; p2: a lunge on a marked foe.
      const next = command.action === 'execute' ? nextIntent() : null;
      const turned = next && !next.all && next.targetId !== hero.id && state.heroes.some(h => h.id === next.targetId) ? capAmount(data, hero.id, 'lyra1') : 0;
      const reach = command.action === 'lunge' && enemy!.markedUntil > state.round ? capAmount(data, hero.id, 'lyra2') : 0;
      damage((command.action === 'attack' ? hero.attack : skill.power) + bonus + turned + reach); if (bonus) enemy!.markedUntil = 0;
      // Duelist talent: a precision strike on a marked enemy restores her HP.
      if (bonus && command.action === 'execute') heal(hero.id, talentRule(data, hero.id, 'executeHeal'));
      break;
    }
    case 'bash': {
      const slot = upcomingTurns(state, data, state.order.length * 2).find(t => t.actorId === command.targetId);
      const intent = slot && enemyIntent(state, data, command.targetId, slot.round);
      // Knight retribution (talent): a bash that stops a move hits harder. Reflect bash (A6) also stops energy moves
      // but hits for less.
      const reflect = hasCap(data, hero.id, 'reflectbash'); const blocked = interruptBlock(state, data, command.targetId, intent);
      const stops = !blocked && (intent?.kind === 'physical' || (reflect && intent?.kind === 'energy'));
      const power = reflect ? Math.round(skill.power * (100 - capAmount(data, hero.id, 'reflectbash')) / 100) : skill.power;
      damage(power + (stops ? capAmount(data, hero.id, 'retribution') : 0));
      if (enemy!.hp > 0 && stops) {
        enemy!.interruptedRound = intent!.round;
        events.push(intent!.kind === 'physical' ? { type: 'interrupt', sourceId: hero.id, targetId: enemy!.id, text: 'Next physical attack interrupted.' } : { type: 'sigil', sourceId: hero.id, targetId: enemy!.id, text: 'Next energy move sealed.' });
      } else if (enemy!.hp > 0 && blocked) events.push(resistEvent(hero.id, enemy!.id, blocked));
      break;
    }
    case 'bolt': {
      // Eira's p1 (OD-29): a bolt at a foe whose next move is energy; p3: a bolt on a sealed foe charges more.
      const power = skill.power + capAmount(data, hero.id, 'piercebolt'); const landed = directDamage; const sealed = enemy!.interruptedBy !== undefined;
      damage(power + (nextIntent()?.kind === 'energy' ? capAmount(data, hero.id, 'eira1') : 0)); if (hasCap(data, hero.id, 'splitbolt')) splash(power);
      // Save v55: a bolt that lands charges Eira's arcane release (only a mage who carries it).
      if (directDamage > landed && hero.actions.includes('dispel') && (actor.arcane ?? 0) < ARCANE_MAX) {
        const gain = Math.min(ARCANE_MAX - (actor.arcane ?? 0), 1 + (sealed ? capAmount(data, hero.id, 'eira3') : 0));
        actor.arcane = (actor.arcane ?? 0) + gain; events.push({ type: 'arcane', sourceId: hero.id, targetId: hero.id, amount: gain, text: 'Arcane charge.' });
      }
      // Arcane charge (capstone): each bolt readies the storm one round sooner.
      if (hasCap(data, hero.id, 'arcanecharge')) shorten(actor, 'storm', state.round);
      break;
    }
    case 'pierce': {
      // Deep pierce (tree modifier) hits the back row harder.
      const power = row(enemy!.id) === 'back' && hasCap(data, hero.id, 'deeppierce') ? Math.round(skill.power * (100 + capAmount(data, hero.id, 'deeppierce')) / 100) : skill.power;
      // A pierce runs on to the foe behind a front-row target in its column (save v50): PIERCE_BEHIND%, all of it with the line node.
      damage(power);
      const behind = row(enemy!.id) === 'front' ? state.enemies.find(e => e.hp > 0 && e.id !== enemy!.id && e.id[1] === enemy!.id[1] && row(e.id) === 'back') : undefined;
      if (behind) strike(behind, Math.floor(skill.power * (hasCap(data, hero.id, 'pierceline') ? 100 : PIERCE_BEHIND) / 100), 'The pierce runs through.');
      break;
    }
    case 'parry':
      state.parry = { heroId: hero.id, ...(hasCap(data, hero.id, 'parryall') ? { all: true } : {}) };
      events.push({ type: 'parry', sourceId: hero.id, targetId: hero.id, text: 'Parry stance.' }); break;
    case 'sweep': {
      // The front row; with the front row down, the back row.
      const live = state.enemies.filter(e => e.hp > 0); const front = live.filter(e => row(e.id) === 'front');
      const hit = front.length ? front : live;
      for (const foe of hit) strike(foe, skill.power, 'The sweep cuts the row.');
      // Lyra's p3 (OD-29): the two lowest are marked.
      const lows = hit.filter(e => e.hp > 0).sort((a, b) => a.hp - b.hp || hit.indexOf(a) - hit.indexOf(b)).slice(0, hasCap(data, hero.id, 'lyra3') ? 2 : 1);
      for (const low of lows) { low.markedUntil = Math.max(low.markedUntil, state.round + data.rules.markDuration + (hasPassive(data, hero.id, 'keeneye') ? 1 : 0)); events.push({ type: 'mark', sourceId: hero.id, targetId: low.id, text: 'Enemy marked.' }); }
      break;
    }
    case 'storm': for (const foe of state.enemies.filter(e => e.hp > 0)) strike(foe, skill.power, 'The storm strikes every enemy.'); break;
    case 'aegis': for (const h of state.heroes) { barrier(h, skill.power); if (h.hp > 0 && h.barrier > 0) h.shard = { heroId: hero.id, amount: AEGIS_SHARD }; } break;
    // Save v55 arcane release: spends every arcane charge (an energy hit that reaches the back row past the front).
    case 'dispel': {
      // Eira's p4 (OD-29): spends at most its cap, keeps the rest, readies sooner and deals less a charge.
      const steady = hasCap(data, hero.id, 'eira4'); const held = actor.arcane ?? 0; const charges = steady ? Math.min(held, capAmount(data, hero.id, 'eira4')) : held;
      if (held - charges > 0) actor.arcane = held - charges; else delete actor.arcane;
      if (steady) cooldownAdjustment--;
      damage(skill.power + charges * (DISPEL_PER_CHARGE - (steady ? EIRA_STEADY_CUT : 0)));
      if (charges) events.push({ type: 'arcane', sourceId: hero.id, targetId: hero.id, amount: -charges, text: 'Arcane charges released.' });
      break;
    }
    case 'revive': {
      const ally = state.heroes.find(h => h.id === command.targetId)!; const def = data.heroes.find(h => h.id === ally.id)!;
      // Seren's p4 (OD-29): a second revive brings half as much, and every revive cools longer.
      const again = !!state.revived?.includes(hero.id); if (hasCap(data, hero.id, 'seren4')) cooldownAdjustment += capAmount(data, hero.id, 'seren4');
      ally.hp = Math.max(1, Math.round(def.maxHp * skill.power / 100 / (again ? 2 : 1))); ally.revivedRound = state.round; delete ally.fell;
      state.revived = [...state.revived ?? [], hero.id];
      events.push({ type: 'revive', sourceId: hero.id, targetId: ally.id, amount: ally.hp, text: 'Revived.' }); break;
    }
    case 'halo': state.halo = { heroId: hero.id }; events.push({ type: 'buff', sourceId: hero.id, targetId: hero.id, amount: skill.power, text: 'Halo.' }); break;
    case 'bless': {
      const ally = state.heroes.find(h => h.id === command.targetId)!;
      // Save v53: heals now and once more as the next round begins.
      ally.renew = { heroId: hero.id, amount: skill.power, until: state.round + 1 };
      events.push({ type: 'buff', sourceId: hero.id, targetId: ally.id, amount: skill.power, text: 'Renew.' });
      heal(ally.id, skill.power); break;
    }
    // Spear rework (save v50): the pinning spear hits and cuts the target's next move; the shove hits and, when the foe
    // can be moved, swaps it with the back-row foe of its column until its own next turn ends; the charge reaches the back
    // row and leaves him open until his next turn.
    case 'hold': damage(skill.power + capAmount(data, hero.id, 'holdcounter')); if (enemy!.hp > 0) weaken(enemy!, PIN_PERCENT + capAmount(data, hero.id, 'holdfirm')); break;
    case 'halt': {
      damage(skill.power); const foe = enemy!;
      if (foe.hp > 0 && !shoveReason(state, data, foe.id)) {
        const partner = state.enemies.find(e => e.hp > 0 && e.id !== foe.id && e.id[1] === foe.id[1] && foeRow(state, data, e.id) === 'back');
        foe.shoved = { heroId: hero.id, ...(partner ? { partnerId: partner.id } : {}) }; foe.shoveLock = state.round + SHOVE_LOCK;
        events.push({ type: 'shove', sourceId: hero.id, targetId: foe.id, text: 'Shoved to the back row.' });
        if (partner) events.push({ type: 'shove', sourceId: hero.id, targetId: partner.id, text: 'Pulled to the front row.' });
      }
      break;
    }
    case 'warcry':
      // Garran's p4 (OD-29): charging out of his own brace or wall spends it and leaves him covered.
      if (state.counter?.heroId === hero.id && hasCap(data, hero.id, 'garran4')) {
        state.counter = null; damage(skill.power); events.push({ type: 'buff', sourceId: hero.id, targetId: hero.id, amount: 0, text: 'Charging from the brace.' }); break;
      }
      damage(skill.power); state.charge = { heroId: hero.id };
      events.push({ type: 'buff', sourceId: hero.id, targetId: hero.id, amount: CHARGE_EXPOSED, text: 'Charging and open.' }); break;
    case 'disengage': {
      const next = nextIntent(); damage(skill.power + (next && next.targetId !== hero.id && hasCap(data, hero.id, 'covershot') ? capAmount(data, hero.id, 'covershot') : 0));
      // Save v55 (shoot and fall back): no queue change; Mira dodges the first physical hit on her until her next turn.
      actor.evading = true; actor.evadePhysical = true; delete actor.evadeBy; delete actor.evadeExtra;
      events.push({ type: 'evade', sourceId: hero.id, targetId: hero.id, text: 'The archer falls back from the next physical hit.' });
      if (enemy!.hp > 0 && hasCap(data, hero.id, 'quickstep')) { enemy!.delayedRound = state.round + 1; events.push({ type: 'delay', sourceId: hero.id, targetId: enemy!.id, text: 'Enemy acts last next round.' }); }
      break;
    }
    case 'pin':
      for (const foe of state.enemies.filter(e => e.hp > 0 && row(e.id) === 'front')) strike(foe, skill.power, 'The volley pins the front row.');
      state.pinned = state.round + 1; events.push({ type: 'pin', sourceId: hero.id, targetId: hero.id, text: 'The front row stops screening.' }); break;
    case 'track':
      // Mira's p2 (OD-29): harder on a hindered foe; p3: the repeat looks for a hindered foe first.
      damage(skill.power + (isDelayed(enemy!, state.round) ? capAmount(data, hero.id, 'mira2') : 0));
      if (isDelayed(enemy!, state.round)) state.tracking = [...state.tracking ?? [], { heroId: hero.id, enemyId: enemy!.id, round: state.round, power: skill.power, ...(hasCap(data, hero.id, 'mira3') ? { slowFirst: true } : {}) }];
      break;
    // Blade storm (save v56): BLADE_HITS separate hits on one foe, each with every per-hit bonus.
    case 'backstab': {
      // Sefa's p2 (OD-29): every cut on a foe still to act this round.
      const early = state.order.indexOf(enemy!.id) > state.turnIndex ? capAmount(data, hero.id, 'sefa2') : 0;
      for (let i = 0; i < BLADE_HITS && enemy!.hp > 0; i++) strike(enemy!, skill.power + early, 'Blade storm.');
      break;
    }
    // ---- Recruit big trees ----
    case 'smoke': {
      // Smoke: the target's next move is cut whatever its kind (a wide smoke cuts the target's whole row by less; a
      // poison smoke corrodes the target too). Nothing is cancelled, so a boss's signature move is only cut.
      // Save v52: smoke on a target already corroded spreads half its cut (20%) to the target's neighbours.
      const wide = hasCap(data, hero.id, 'smokewide'); const soaked = (enemy!.corrodedUntil ?? 0) > state.round;
      // Toma's p2 (OD-29): smoke on a corroded target cuts it more.
      const acrid = soaked ? capAmount(data, hero.id, 'toma2') : 0;
      for (const foe of state.enemies.filter(e => e.hp > 0 && (e.id === enemy!.id || (wide && row(e.id) === row(enemy!.id))))) weaken(foe, (wide ? capAmount(data, hero.id, 'smokewide') : skill.power) + (foe.id === enemy!.id ? acrid : 0));
      if (soaked) for (const foe of foeNeighbours(state, data, enemy!.id)) weaken(foe, Math.round(skill.power / 2));
      if (hasCap(data, hero.id, 'smokepoison')) corrode(enemy!);
      break;
    }
    case 'fury': {
      const ally = state.heroes.find(h => h.id === command.targetId)!;
      ally.empowered = { percent: Math.max(skill.power, (ally.empowered?.round ?? 0) >= state.round ? ally.empowered!.percent : 0), round: state.round + 1 };
      ally.exposed = { percent: FURY_EXPOSED, round: state.round + 1 };
      events.push({ type: 'buff', sourceId: hero.id, targetId: ally.id, amount: skill.power, text: 'Fury tonic.' }); break;
    }
    case 'catalyst': {
      // Save v52: a corroded target's acid works once at once (the corrosion stays) and half the hit splashes on its neighbours.
      // Toma's p3 (OD-29): the splash reaches every other corroded foe instead of the neighbours.
      const soaked = (enemy!.corrodedUntil ?? 0) > state.round;
      const beside = !soaked ? [] : hasCap(data, hero.id, 'toma3') ? state.enemies.filter(e => e.hp > 0 && e.id !== enemy!.id && (e.corrodedUntil ?? 0) > state.round) : foeNeighbours(state, data, enemy!.id);
      const burst = skill.power + (soaked ? CATALYST_PER_ROUND : 0);
      damage(burst);
      for (const foe of beside) strike(foe, Math.floor(burst * CATALYST_SPLASH / 100), 'The catalyst splashes.');
      break;
    }
    case 'knives': {
      // The back row whatever screens it (the front row when the back row is empty); twin knives also cut the front row by half.
      const live = state.enemies.filter(e => e.hp > 0); const back = live.filter(e => row(e.id) === 'back'); const front = live.filter(e => row(e.id) === 'front');
      for (const foe of back.length ? back : front) strike(foe, skill.power, 'Throwing knives.');
      if (back.length && hasCap(data, hero.id, 'twinknives')) for (const foe of front.filter(e => e.hp > 0)) strike(foe, Math.floor(skill.power / 2), 'Throwing knives.');
      // Poison coat (save v56): her next COAT_HITS hits each poison their foe.
      actor.coated = COAT_HITS; events.push({ type: 'venom', sourceId: hero.id, targetId: hero.id, amount: COAT_HITS, text: 'Blades coated.' });
      break;
    }
    case 'decoy': {
      const ally = state.heroes.find(h => h.id === command.targetId)!; ally.evading = true; ally.evadeBy = hero.id; delete ally.evadePhysical;
      events.push({ type: 'evade', sourceId: hero.id, targetId: ally.id, text: 'Shadow cover.' }); break;
    }
    // Venom burst (save v56): a poisoned foe takes the hit, then every stack pops at once; half splashes onto its row neighbours.
    case 'disarm': {
      const stacks = enemy!.venom?.heroId === hero.id ? enemy!.venom.stacks : 0; delete enemy!.venom;
      damage(skill.power);
      if (stacks && enemy!.hp > 0) strike(enemy!, stacks * VENOM_BURST, 'The venom bursts.');
      if (stacks) for (const foe of foeNeighbours(state, data, enemy!.id)) {
        strike(foe, Math.floor(stacks * VENOM_BURST / 2), 'The venom splashes.');
        // Sefa's p3 (OD-29): the splash poisons the neighbour too.
        if (foe.hp > 0 && hasCap(data, hero.id, 'sefa3')) {
          const added = Math.min(VENOM_MAX, (foe.venom?.heroId === hero.id ? foe.venom.stacks : 0) + capAmount(data, hero.id, 'sefa3'));
          foe.venom = { heroId: hero.id, stacks: added, until: state.round + VENOM_ROUNDS - 1 };
          events.push({ type: 'venom', sourceId: hero.id, targetId: foe.id, amount: added, text: 'Poisoned.' });
        }
      }
      break;
    }
    case 'stonearmor': barrier(actor, Math.round(hero.maxHp * skill.power / 100)); break;
    case 'guardstone': {
      // A twin stone covers the most hurt other standing ally too, each by less; a thick stone cuts more.
      const ratio = (h: HeroState) => h.hp / data.heroes.find(d => d.id === h.id)!.maxHp;
      const twin = hasCap(data, hero.id, 'twinstone') ? state.heroes.filter(h => h.hp > 0 && h.id !== command.targetId && h.id !== hero.id).reduce<HeroState | undefined>((low, h) => !low || ratio(h) < ratio(low) ? h : low, undefined) : undefined;
      const percent = hasCap(data, hero.id, 'twinstone') ? capAmount(data, hero.id, 'twinstone') : hasCap(data, hero.id, 'thickstone') ? capAmount(data, hero.id, 'thickstone') : skill.power;
      state.stone = { heroId: hero.id, ids: [command.targetId, ...twin ? [twin.id] : []], percent, round: state.round };
      for (const id of state.stone.ids) events.push({ type: 'buff', sourceId: hero.id, targetId: id, amount: percent, text: 'Guardian stone.' });
      break;
    }
    case 'tremor': {
      const live = state.enemies.filter(e => e.hp > 0); const front = live.filter(e => row(e.id) === 'front');
      // Brann's p4 (OD-29): the back row's next moves are drawn instead of the foes hit.
      const hit = front.length ? front : live; for (const foe of hit) strike(foe, skill.power, 'The ground shakes.');
      const back = state.enemies.filter(e => e.hp > 0 && row(e.id) === 'back');
      for (const foe of hasCap(data, hero.id, 'brann4') && back.length ? back : hit.filter(e => e.hp > 0)) foe.drawnBy = { heroId: hero.id, round: nextIntentOf(state, data, foe.id)?.round ?? state.round };
      break;
    }
    case 'note': {
      const rounds = state.song?.heroId === hero.id ? Math.min(NOTE_MAX_ROUNDS, state.round - (state.song.since ?? state.round)) : 0;
      const power = skill.power + rounds * NOTE_PER_ROUND;
      damage(Math.round(power * (state.song?.heroId === hero.id ? 1 + capAmount(data, hero.id, 'songnote') / 100 : 1)));
      // Twin note: another standing foe of the target's row takes a share.
      const other = hasCap(data, hero.id, 'twinnote') ? state.enemies.find(e => e.hp > 0 && e.id !== enemy!.id && row(e.id) === row(enemy!.id)) : undefined;
      if (other) strike(other, Math.floor(power * capAmount(data, hero.id, 'twinnote') / 100), 'The note carries on.');
      break;
    }
    case 'solo': {
      // Lio's p3 (OD-29): the hardest-hitting other ally shares the solo, each with half the extra.
      const shared = hasCap(data, hero.id, 'lio3');
      const ally = state.heroes.find(h => h.id === command.targetId)!; ally.solo = { heroId: hero.id, round: state.round + 1, ...(shared ? { half: true } : {}) };
      events.push({ type: 'buff', sourceId: hero.id, targetId: ally.id, amount: SOLO_TIMES, text: 'Solo.' });
      const second = shared ? data.heroes.filter(h => h.id !== ally.id && h.id !== hero.id && living(state, h.id)).reduce<HeroDefinition | undefined>((a, h) => !a || h.attack > a.attack ? h : a, undefined) : undefined;
      if (second) { state.heroes.find(h => h.id === second.id)!.solo = { heroId: hero.id, round: state.round + 1, half: true }; events.push({ type: 'buff', sourceId: hero.id, targetId: second.id, amount: SOLO_TIMES, text: 'Solo.' }); }
      const foe = targetOptions(state, data, hero.id, 'attack').filter(t => t.valid).map(t => state.enemies.find(e => e.id === t.id)!).sort((a, b) => a.hp - b.hp || a.id.localeCompare(b.id))[0];
      if (foe) strike(foe, SOLO_NOTE, 'The solo carries a sharp note.');
      break;
    }
    case 'finisher': {
      const maxHp = data.enemies.find(e => e.id === enemy!.id)!.maxHp;
      // Deadline (capstone) raises the threshold.
      const threshold = hasCap(data, hero.id, 'deadline') ? capAmount(data, hero.id, 'deadline') / 100 : data.rules.finisherThreshold;
      // Lyra's p4 (OD-29): a marked target's mark is spent to raise the threshold, and the finisher cools a round longer.
      const sealed = hasCap(data, hero.id, 'lyra4') && enemy!.markedUntil > state.round;
      damage(enemy!.hp < maxHp * (threshold + (sealed ? capAmount(data, hero.id, 'lyra4') / 100 : 0)) ? skill.power * 2 : skill.power);
      if (sealed) { enemy!.markedUntil = 0; cooldownAdjustment++; }
      break;
    }
    case 'weakshot': damage(skill.power + (isDelayed(enemy!, state.round) ? data.rules.weakshotBonus : 0)); break;
    case 'quake': {
      const live = state.enemies.filter(e => e.hp > 0); const front = live.filter(e => row(e.id) === 'front');
      for (const foe of front.length ? front : live) {
        // Brann's p3 (OD-29): each foe about to strike him mends him a little.
        const pressed = nextIntentOf(state, data, foe.id)?.targetId === hero.id;
        strike(foe, skill.power, 'Earthshaker.'); if (hasCap(data, hero.id, 'skyhammer')) heal(hero.id, capAmount(data, hero.id, 'skyhammer'));
        if (pressed && hasCap(data, hero.id, 'brann3')) heal(hero.id, capAmount(data, hero.id, 'brann3'));
      }
      break;
    }
    case 'sigil': {
      // Sigil bind is the mage's answer to energy moves (shield bash only stops physical ones).
      const intent = nextIntent(); damage(skill.power); const blocked = interruptBlock(state, data, enemy!.id, intent);
      if (enemy!.hp > 0 && intent?.kind === 'energy' && !blocked) {
        enemy!.interruptedRound = intent.round; enemy!.interruptedBy = hero.id;
        events.push({ type: 'sigil', sourceId: hero.id, targetId: enemy!.id, text: 'Next energy move sealed.' });
        if (intent && hasCap(data, hero.id, 'sigilward')) barrier(state.heroes.find(h => h.id === intent.targetId)!, capAmount(data, hero.id, 'sigilward'));
        // Fate seal (capstone): a seal that lands shields the mage.
        if (hasCap(data, hero.id, 'fateseal')) barrier(actor, capAmount(data, hero.id, 'fateseal'));
        // Eira's p2 (OD-29): a landed seal charges her arcane release.
        if (hasCap(data, hero.id, 'eira2') && hero.actions.includes('dispel') && (actor.arcane ?? 0) < ARCANE_MAX) {
          const gain = Math.min(ARCANE_MAX - (actor.arcane ?? 0), capAmount(data, hero.id, 'eira2')); actor.arcane = (actor.arcane ?? 0) + gain;
          events.push({ type: 'arcane', sourceId: hero.id, targetId: hero.id, amount: gain, text: 'Arcane charge.' });
        }
      } else if (enemy!.hp > 0 && intent?.kind === 'energy' && blocked) events.push(resistEvent(hero.id, enemy!.id, blocked));
      break;
    }
    case 'rally':
      state.rally = { heroId: hero.id, ids: state.heroes.filter(h => h.hp > 0).flatMap(h => hasCap(data, hero.id, 'rallybanner') ? [h.id, h.id] : [h.id]) };
      // Aegis's p3 (OD-29): the most hurt ally (by HP share) when he rallies is covered more.
      if (hasCap(data, hero.id, 'aegis3')) {
        const ratio = (h: HeroState) => h.hp / data.heroes.find(d => d.id === h.id)!.maxHp;
        const low = state.heroes.filter(h => h.hp > 0).reduce<HeroState | undefined>((a, h) => !a || ratio(h) < ratio(a) ? h : a, undefined);
        if (low) state.rally.low = low.id;
      }
      events.push({ type: 'rally', sourceId: hero.id, targetId: hero.id, text: 'Every ally’s first hit is reduced until the knight’s next turn.' });
      // Rally modifiers (A6): a bright banner shields every standing ally; a valor banner raises hero hits this round.
      if (hasCap(data, hero.id, 'brightbanner')) for (const h of state.heroes.filter(a => a.hp > 0)) {
        const amount = Math.max(h.barrier, capAmount(data, hero.id, 'brightbanner')) - h.barrier;
        if (amount) { h.barrier += amount; events.push({ type: 'barrier', sourceId: hero.id, targetId: h.id, amount, text: 'Added barrier.' }); }
      }
      break;
    case 'challenge': {
      const slot = upcomingTurns(state, data, state.order.length * 2 + data.enemies.length).find(t => t.actorId === command.targetId);
      if (slot) state.challenge = { heroId: hero.id, enemyId: command.targetId, round: slot.round };
      events.push({ type: 'taunt', sourceId: hero.id, targetId: command.targetId, text: 'Challenge.' });
      // Save v53: the challenge hits too, and the foe's damage on the knight until his next turn feeds his next hit.
      damage(skill.power); if (enemy!.hp > 0) actor.grudge = { enemyId: enemy!.id, amount: 0 };
      break;
    }
    case 'bulwark':
      state.bulwark = { heroId: hero.id };
      events.push({ type: 'buff', sourceId: hero.id, targetId: hero.id, amount: skill.power, text: 'Bulwark.' }); break;
    case 'rouse': {
      const allies = state.heroes.filter(h => h.hp > 0 && h.id !== hero.id);
      const ratio = (h: HeroState) => h.hp / data.heroes.find(d => d.id === h.id)!.maxHp;
      const low = allies.reduce((a, h) => ratio(h) < ratio(a) ? h : a);
      // Aegis's p4 (OD-29): the next most hurt ally is covered too.
      const also = hasCap(data, hero.id, 'aegis4') ? allies.filter(h => h.id !== low.id).reduce<HeroState | undefined>((a, h) => !a || ratio(h) < ratio(a) ? h : a, undefined) : undefined;
      state.guard = { heroId: hero.id, targetId: low.id, sourceId: state.intent!.sourceId, all: true, rouse: true, ...(also ? { alsoId: also.id } : {}) };
      events.push({ type: 'guard', sourceId: hero.id, targetId: low.id, text: 'Stand beside.' });
      if (also) events.push({ type: 'guard', sourceId: hero.id, targetId: also.id, text: 'Stand beside.' });
      break;
    }
    case 'sanctuary':
      // Save v53: a lasting sanctuary, spent by the first hit that would down the ally.
      state.heroes.find(h => h.id === command.targetId)!.sanctum = { heroId: hero.id };
      events.push({ type: 'sanctuary', sourceId: hero.id, targetId: command.targetId, text: 'The ally will not fall to the next downing hit this battle.' });
      // Priest tree modifiers: solace cuts the damage the ally takes, a double sanctuary adds a barrier.
      if (hasCap(data, hero.id, 'solace')) state.solace = { heroId: hero.id, targetId: command.targetId };
      if (hasCap(data, hero.id, 'sanctuaryward')) barrier(state.heroes.find(h => h.id === command.targetId)!, capAmount(data, hero.id, 'sanctuaryward'));
      break;
    case 'spearwall': state.counter = { heroId: hero.id, wall: true }; events.push({ type: 'brace', sourceId: hero.id, targetId: hero.id, amount: skill.power, text: 'Spear wall until its next turn.' }); break;
    case 'finale': {
      // The song ends and is released at once: valor strikes every enemy, mending heals every ally, dread cuts every
      // enemy's next move. An encore (capstone) plays the same song again at once, once per battle.
      // Save v54: the longer the song has played, the stronger its finale.
      // Lio's p4 (OD-29): the finale is weaker, and the song plays on from a fresh count.
      const echo = hasCap(data, hero.id, 'lio4') ? capAmount(data, hero.id, 'lio4') : 0;
      const rounds = Math.min(NOTE_MAX_ROUNDS, state.round - (state.song!.since ?? state.round)); const grown = (n: number) => Math.round(n * (100 + rounds * FINALE_PER_ROUND) / 100 * (100 - echo) / 100);
      const song = state.song!.action; state.song = null;
      events.push({ type: 'finale', sourceId: hero.id, targetId: hero.id, text: song === 'valor' ? 'Finale of valor.' : song === 'mend' ? 'Finale of mending.' : 'Finale of dread.' });
      if (song === 'valor') for (const foe of state.enemies.filter(e => e.hp > 0)) strike(foe, grown(skill.power), 'The finale strikes every enemy.');
      else if (song === 'dread') for (const ally of state.heroes) barrier(ally, grown(DREAD_FINALE));
      else {
        const power = grown(finaleHealPower(data, hero.id));
        for (const h of state.heroes) heal(h.id, power);
      }
      if (hasCap(data, hero.id, 'lio4')) {
        state.song = { heroId: hero.id, action: song, since: state.round };
        events.push({ type: 'song', sourceId: hero.id, targetId: hero.id, amount: songPower(data, hero.id, song), text: 'The song plays on.' });
      } else if (hasCap(data, hero.id, 'encore') && !state.encored?.includes(hero.id)) {
        state.encored = [...state.encored ?? [], hero.id]; state.song = { heroId: hero.id, action: song, since: state.round };
        events.push({ type: 'song', sourceId: hero.id, targetId: hero.id, amount: songPower(data, hero.id, song), text: 'Encore.' });
      }
      break;
    }
    case 'ambush':
      {
        // Sefa's p1 (OD-29): a foe about to strike the back lane.
        const n = nextIntent(); const rear = n && !n.all && data.heroes.find(h => h.id === n.targetId)?.lane === 'back' ? capAmount(data, hero.id, 'sefa1') : 0;
        damage(skill.power + ambushBonus(state, data, enemy!.id, hero.id) + rear);
      }
      // Scout shadow layer (talent): an ambush leaves her in shadow step.
      if (hasCap(data, hero.id, 'shadowlayer') && !actor.evading) { actor.evading = true; events.push({ type: 'evade', sourceId: hero.id, targetId: hero.id, text: 'Scout evades the next hit until its next turn.' }); }
      break;
    // Brann's p1 (OD-29): a slam on a foe about to make a big move.
    case 'slam': damage(skill.power + (nextIntent()?.targetId === hero.id ? data.rules.quakeBonus : 0) + slamGrudge(bruise) + (bigMove(state, data, enemy!.id, nextIntent()) ? capAmount(data, hero.id, 'brann1') : 0)); if (hasCap(data, hero.id, 'runequake')) splash(skill.power, true); break;
    case 'valor': case 'mend': case 'dread':
      // Lio's p1 (OD-29): a song that follows one of his own counts as already played one round.
      state.song = { heroId: hero.id, action: command.action, since: state.round - (state.song?.heroId === hero.id && hasCap(data, hero.id, 'lio1') ? 1 : 0) };
      events.push({ type: 'song', sourceId: hero.id, targetId: hero.id, amount: songPower(data, hero.id, command.action), text: command.action === 'valor' ? 'Song of valor: every hero hit is stronger.' : command.action === 'mend' ? 'Song of mending: the party heals each round.' : 'Song of dread: every enemy move is weaker.' });
      // Bard life rhythm (capstone): each new song shields every standing ally.
      if (hasCap(data, hero.id, 'liferhythm')) for (const h of state.heroes) barrier(h, capAmount(data, hero.id, 'liferhythm'));
      break;
    case 'taunt':
      state.taunt = { heroId: hero.id, round: state.round };
      events.push({ type: 'taunt', sourceId: hero.id, targetId: hero.id, text: 'Every enemy attack aims at the warden until his next turn.' }); break;
    // Shadow step (save v57, owner 2026-11-06): a hit first, then the dodge as before.
    case 'evade': damage(skill.power); actor.evading = true; delete actor.evadeBy; delete actor.evadePhysical; if (hasCap(data, hero.id, 'doubleshadow')) actor.evadeExtra = 1; events.push({ type: 'evade', sourceId: hero.id, targetId: hero.id, text: 'Scout evades the next hit until its next turn.' }); break;
    case 'hinder': {
      // Mira's p1 (OD-29): the first shot on a foe not yet hindered; p4: a wounded foe is hunted instead of slowed.
      const fresh = !isDelayed(enemy!, state.round) ? capAmount(data, hero.id, 'mira1') : 0;
      if (hasCap(data, hero.id, 'mira4') && enemy!.hp * 2 < data.enemies.find(e => e.id === enemy!.id)!.maxHp) { damage((skill.power + fresh) * 2); break; }
      damage(skill.power + fresh);
      if (enemy!.hp > 0) { enemy!.delayedRound = state.round + 1; events.push({ type: 'delay', sourceId: hero.id, targetId: enemy!.id, text: 'Enemy acts last next round.' }); }
      if (enemy!.hp > 0 && hasCap(data, hero.id, 'heavyhinder')) enemy!.delayedAlso = state.round + 2;
      break;
    }
    case 'acid':
      // The flask's own hit lands before the corrosion takes hold.
      // Toma's p4 (OD-29): the flask splashes the target's whole row, at half the corrosion.
      {
        const line = hasCap(data, hero.id, 'toma4'); const splashRow = row(enemy!.id);
        const flasked = line ? state.enemies.filter(e => e.hp > 0 && row(e.id) === splashRow) : [enemy!];
        for (const foe of flasked) strike(foe, skill.power, 'Hero attacks.');
        // Acid spread (talent): every other living enemy is corroded too, without damage.
        for (const foe of state.enemies.filter(e => e.hp > 0 && (flasked.includes(e) || hasCap(data, hero.id, 'acidspread')))) corrode(foe, line);
      }
      break;
    case 'haste': {
      // Haste (owner 2026-10-23): an ally still to act this round acts right after the alchemist; one who has acted
      // (or the alchemist herself) acts before everyone next round. Order only: nobody gains a turn.
      // Save v52 (baton pass): that next action is HASTE_BATON% stronger.
      const ally = state.heroes.find(h => h.id === command.targetId)!; const at = state.order.indexOf(ally.id);
      ally.baton = HASTE_BATON;
      if (at > state.turnIndex + 1) {
        state.order.splice(at, 1); state.order.splice(state.turnIndex + 1, 0, ally.id);
        events.push({ type: 'haste', sourceId: hero.id, targetId: ally.id, text: 'Ally acts next.' });
      } else if (at === state.turnIndex + 1) events.push({ type: 'haste', sourceId: hero.id, targetId: ally.id, text: 'Ally acts next.' });
      else { ally.hastedRound = state.round + 1; events.push({ type: 'haste', sourceId: hero.id, targetId: ally.id, text: 'Ally acts first next round.' }); }
      heal(ally.id, talentRule(data, hero.id, 'hasteHeal')); break;
    }
    case 'volley': case 'bomb': {
      for (const foe of state.enemies.filter(e => e.hp > 0)) strike(foe, skill.power, command.action === 'bomb' ? 'The flask bursts over every enemy.' : 'Volley hits every enemy.');
      // Archer volley hinder (talent): the fastest standing enemy acts last next round.
      const fastest = command.action === 'volley' && hasCap(data, hero.id, 'volleyhinder')
        ? data.enemies.filter(e => state.enemies.find(s => s.id === e.id)!.hp > 0).reduce<typeof data.enemies[number] | undefined>((best, e) => !best || e.speed > best.speed ? e : best, undefined) : undefined;
      if (fastest) { state.enemies.find(e => e.id === fastest.id)!.delayedRound = state.round + 1; events.push({ type: 'delay', sourceId: hero.id, targetId: fastest.id, text: 'Enemy acts last next round.' }); }
      break;
    }
    // Save v50: brace strikes its target at once (pierce's reach), then stands braced as before.
    case 'brace': damage(braceStrikePower(data, hero.id)); state.counter = { heroId: hero.id }; events.push({ type: 'brace', sourceId: hero.id, targetId: hero.id, amount: skill.power, text: 'Spear braced until its next turn.' }); break;
    case 'mark': enemy!.markedUntil = state.round + data.rules.markDuration + (hasPassive(data, hero.id, 'keeneye') ? 1 : 0); events.push({ type: 'mark', sourceId: hero.id, targetId: enemy!.id, text: 'Enemy marked.' }); break;
    case 'guard': state.guard = { heroId: hero.id, targetId: command.targetId, sourceId: state.intent!.sourceId, ...(hasCap(data, hero.id, 'twoguard') ? { uses: 2 } : {}) }; events.push({ type: 'guard', sourceId: hero.id, targetId: command.targetId, text: 'Guard until announced attacker acts or Knight returns.' }); break;
    case 'ward': {
      // Echo (★5): a ward on the hero the enemy has announced it will strike is stronger.
      const power = passed(hasPassive(data, hero.id, 'echo') && state.intent?.targetId === command.targetId ? Math.round(skill.power * (1 + data.rules.echoBonus)) : skill.power);
      const target = state.heroes.find(h => h.id === command.targetId)!; const amount = Math.max(target.barrier, power) - target.barrier;
      target.barrier += amount; events.push({ type: 'barrier', sourceId: hero.id, targetId: target.id, amount, text: 'Added barrier.' });
      if (hasCap(data, hero.id, 'wardreflect')) target.reflect = { heroId: hero.id, amount: capAmount(data, hero.id, 'wardreflect') };
      // Twin ward (tree modifier): the most hurt other standing ally gets half the ward.
      if (hasCap(data, hero.id, 'twinward')) {
        const ratio = (h: HeroState) => h.hp / data.heroes.find(d => d.id === h.id)!.maxHp;
        const other = state.heroes.filter(h => h.hp > 0 && h.id !== target.id).reduce<HeroState | undefined>((low, h) => !low || ratio(h) < ratio(low) ? h : low, undefined);
        if (other) barrier(other, Math.floor(power / 2));
      }
      break;
    }
    case 'heal': {
      const hpBefore=state.heroes.find(h=>h.id===command.targetId)!.hp;
      // Seren's p1 (OD-29): more for an ally below half HP.
      heal(command.targetId, skill.power + (hpBefore * 2 < data.heroes.find(h => h.id === command.targetId)!.maxHp ? capAmount(data, hero.id, 'seren1') : 0));
      // Priest talents: a small barrier, a half heal for the most hurt other ally, and solace on the target.
      const shield = talentRule(data, hero.id, 'healBarrier'); const target = state.heroes.find(h => h.id === command.targetId)!;
      if (shield > target.barrier) { events.push({ type: 'barrier', sourceId: hero.id, targetId: target.id, amount: shield - target.barrier, text: 'Added barrier.' }); target.barrier = shield; }
      if (hasCap(data, hero.id, 'twinheal')) {
        const ratio = (h: HeroState) => h.hp / data.heroes.find(d => d.id === h.id)!.maxHp;
        const other = state.heroes.filter(h => h.hp > 0 && h.id !== target.id && ratio(h) < 1).reduce<HeroState | undefined>((low, h) => !low || ratio(h) < ratio(low) ? h : low, undefined);
        if (other) heal(other.id, Math.floor(skill.power / 2));
      }
      if(target.id!==hero.id&&target.hp>hpBefore)bossBarrier(state,data,hero.id,target.id,'lantern',events);
      break;
    }
    case 'prayer': {
      // Seren's p2 (OD-29): more while an ally is down; p3: more for the most hurt.
      const ratio = (h: HeroState) => h.hp / data.heroes.find(d => d.id === h.id)!.maxHp;
      const fallen = state.heroes.some(h => h.hp <= 0) ? capAmount(data, hero.id, 'seren2') : 0;
      const low = state.heroes.filter(h => h.hp > 0).reduce<HeroState | undefined>((a, h) => !a || ratio(h) < ratio(a) ? h : a, undefined);
      for (const h of state.heroes) heal(h.id, skill.power + fallen + (h === low ? capAmount(data, hero.id, 'seren3') : 0));
      // Long prayer (tree modifier): half of it heals again as the next round begins.
      if (hasCap(data, hero.id, 'longprayer')) state.prayerEcho = { heroId: hero.id, round: state.round + 1, amount: Math.floor(skill.power / 2) };
      break;
    }
  }
  for (const [foe, amount] of crystalHits) {
    const armor = data.enemies.find(e => e.id === foe.id)?.crystalArmor;
    if (!armor || !foe.crystalArmor) continue;
    if (crystalMagic.has(command.action)) {
      const reflected = Math.min(Math.floor(amount * armor.reflect / 100), Math.floor(hero.maxHp * armor.cap / 100));
      if (reflected <= 0 || actor.hp <= 0) continue;
      const absorbed = useBarrier(actor, reflected);
      if (!actor.barrier) { delete actor.reflect; delete actor.shard; }
      const lost = Math.min(actor.hp, reflected - absorbed);
      actor.hp -= lost;
      events.push({ type: 'damage', sourceId: foe.id, targetId: actor.id, amount: lost, absorbed, text: 'Crystal armor reflects magic.' });
      if (!actor.hp) { actor.fell = true; events.push({ type: 'down', targetId: actor.id, text: 'Hero falls.' }); }
    } else if (foe.hp > 0 && (crystalBreakers.has(command.action) || --foe.crystalArmor.hits <= 0)) {
      delete foe.crystalArmor;
      events.push({ type: 'dispel', sourceId: hero.id, targetId: foe.id, text: 'Crystal armor breaks.' });
    }
  }
  // Saint converts only HP removed by its direct command, once, before outcome/turn advancement.
  // No conversion from equipment retaliation, leech, overkill or another actor's damage.
  if (hero.role === 'Saint' && directDamage > 0 && actor.hp > 0) {
    const ratio = (h: HeroState) => h.hp / data.heroes.find(d => d.id === h.id)!.maxHp;
    let injured = state.heroes.filter(h => h.id !== hero.id && h.hp > 0 && ratio(h) < 1).sort((a, b) => ratio(a) - ratio(b));
    if (hasCap(data, hero.id, 'thiran2')) injured = [...injured.filter(h => data.heroes.find(d => d.id === h.id)!.lane === 'front'), ...injured.filter(h => data.heroes.find(d => d.id === h.id)!.lane !== 'front')];
    let percent = saintRatioOf(data, hero.id, command.action);
    const vowing = command.action === 'vowstrike' ? injured.find(h => ratio(h) * 100 < vowThresholdOf(data, hero.id)) : undefined;
    if (vowing) { percent = VOW_PERCENT; injured = [vowing, ...injured.filter(h => h !== vowing)]; }
    if (command.action === 'saintstrike' && livingBefore.some(id => state.enemies.find(e => e.id === id)!.hp <= 0) && hasCap(data, hero.id, 'saintFinish')) percent = capAmount(data, hero.id, 'saintFinish');
    const total = Math.floor(directDamage * percent / 100);
    // Communion gives only to the chosen ally; Saint Arc spreads evenly over every injured ally (the odd points go to the
    // lowest first); the rest go to the lowest (two with Odran's p4).
    const chosen = state.heroes.find(h => h.id === command.targetId && h.id !== hero.id && h.hp > 0);
    const given = command.action === 'communion' ? (chosen ? [chosen] : []) : command.action === 'saintarc' ? injured : injured.slice(0, hasCap(data, hero.id, 'thiran4') ? 2 : 1);
    given.forEach((h, i) => {
      const part = Math.floor(total / given.length) + (i < total % given.length ? 1 : 0);
      // Conversion cannot become an overflow shield; only actual missing HP is restored.
      const max = data.heroes.find(d => d.id === h.id)!.maxHp; const amount = Math.min(part, max - h.hp);
      if (amount > 0) { h.hp += amount; events.push({ type: 'heal', sourceId: hero.id, targetId: h.id, amount, text: 'Damage becomes an ally’s life.' }); }
      // The one exception (OD-66): a vow strike's overflow on the ally under the threshold becomes a barrier (no stacking).
      const shield = h === vowing ? Math.min(part - amount, Math.floor(max * VOW_SHIELD / 100)) - h.barrier : 0;
      if (shield > 0) { h.barrier += shield; events.push({ type: 'barrier', sourceId: hero.id, targetId: h.id, amount: shield, text: 'The vow becomes a shield.' }); }
    });
  }
  // Last light (OD-66): after the strike and its healing, the lowest-ratio other ally (two with c4) is kept from falling
  // once until the saint's next turn.
  if (command.action === 'lastlight' && actor.hp > 0) {
    const ratio = (h: HeroState) => h.hp / data.heroes.find(d => d.id === h.id)!.maxHp;
    const lowest = state.heroes.filter(h => h.id !== hero.id && h.hp > 0).sort((a, b) => ratio(a) - ratio(b)).slice(0, hasCap(data, hero.id, 'lastlightTwo') ? 2 : 1);
    for (const h of lowest) { h.lastlight = { heroId: hero.id, round: state.round }; events.push({ type: 'buff', sourceId: hero.id, targetId: h.id, text: 'Last light.' }); }
  }
  // Martial chi: spenders pay first, then a command that removed HP builds chi (never a spender; a stored fist only with
  // its build node). Kael's perfect fist locks his next command's gain.
  if (hero.role === 'Martial') {
    const cost = chiCost(command.action); const paid = cost === 'all' ? chiBefore : cost;
    const locked = !!actor.chiLocked; delete actor.chiLocked;
    let chi = chiBefore - Math.min(chiBefore, paid);
    if (directDamage > 0 && !paid && !locked && (command.action !== 'storedfist' || hasCap(data, hero.id, 'martialStoredBuild'))) {
      chi += 1 + (command.action === 'flowfist' ? 1 : 0) + (command.action === 'gatherfist' && chiBefore === 0 && hasCap(data, hero.id, 'martialGatherChi') ? 1 : 0);
    }
    chi = Math.min(CHI_MAX, Math.max(0, chi));
    if (command.action === 'perfectfist' && hasCap(data, hero.id, 'kael4')) actor.chiLocked = true;
    if (command.action === 'releasefist' && paid === CHI_MAX) cooldownAdjustment -= capAmount(data, hero.id, 'martialReleaseQuick');
    if (command.action === 'flowfist' && chiBefore === 0) cooldownAdjustment -= capAmount(data, hero.id, 'kael2');
    if (chi) actor.chi = chi; else delete actor.chi;
    if (chi !== chiBefore) events.push({ type: 'chi', sourceId: hero.id, targetId: hero.id, action: command.action, amount: chi - chiBefore, text: chi > chiBefore ? 'Chi gathered.' : 'Chi released.' });
  }
  // Dancer rework: another hero's skill gives each standing dancer a beat, and a duet-bound ally's skill is echoed by its
  // dancer (40% of the damage it dealt onto its target, or the lowest-HP foe if that fell; 40% of the HP and barrier it
  // gave as healing to the lowest-ratio ally). Cerise's p2 also echoes a basic attack.
  if (command.action !== 'attack') for (const d of data.heroes.filter(h => h.role === 'Dancer' && h.id !== hero.id)) {
    const dancer = state.heroes.find(h => h.id === d.id)!; if (dancer.hp <= 0) continue;
    const before = dancer.beats ?? 0; const after = Math.min(BEAT_MAX, before + 1);
    if (after !== before) { dancer.beats = after; events.push({ type: 'beat', sourceId: d.id, targetId: d.id, amount: 1, text: 'Beat.' }); }
  }
  for (const echo of [...actor.echo ?? []]) {
    if (echo.until < state.round || (command.action === 'attack' && !hasCap(data, echo.heroId, 'lalin2'))) continue;
    actor.echo = actor.echo!.filter(e => e !== echo); if (!actor.echo.length) delete actor.echo;
    const dancer = state.heroes.find(h => h.id === echo.heroId); if (!dancer || dancer.hp <= 0) continue;
    const dealt = events.filter(e => e.type === 'damage' && e.sourceId === hero.id && state.enemies.some(x => x.id === e.targetId)).reduce((n, e) => n + (e.amount ?? 0), 0);
    const given = events.filter(e => (e.type === 'heal' || e.type === 'barrier') && e.sourceId === hero.id).reduce((n, e) => n + (e.amount ?? 0), 0);
    const hitPower = Math.floor(dealt * echo.percent / 100); const mendPower = Math.floor(given * echo.percent / 100);
    const foe = enemy && enemy.hp > 0 ? enemy : state.enemies.filter(e => e.hp > 0).sort((a, b) => a.hp - b.hp || data.enemies.findIndex(x => x.id === a.id) - data.enemies.findIndex(x => x.id === b.id))[0];
    if (hitPower > 0 && foe) {
      const amount = Math.min(foe.hp, tired(data, dancer.id, veiled(state, data, foe, hitPower))); foe.hp -= amount;
      events.push({ type: 'damage', sourceId: dancer.id, targetId: foe.id, amount, text: 'Echo.' });
      if (!foe.hp) { events.push({ type: 'down', targetId: foe.id, text: 'Enemy falls.' }); chainReaction(state, data, foe, events); }
    }
    const ally = state.heroes.filter(h => h.hp > 0).sort((a, b) => a.hp / data.heroes.find(d => d.id === a.id)!.maxHp - b.hp / data.heroes.find(d => d.id === b.id)!.maxHp)[0];
    if (mendPower > 0 && ally) {
      const amount = Math.min(tired(data, dancer.id, mendPower), data.heroes.find(d => d.id === ally.id)!.maxHp - ally.hp);
      if (amount > 0) { ally.hp += amount; events.push({ type: 'heal', sourceId: dancer.id, targetId: ally.id, amount, text: 'Echo.' }); }
    }
  }
  // A levelled skill without numbers shields its user (tomes).
  const shield = levelBarrier(data, hero.id, command.action); if (shield && actor.hp > 0) barrier(actor, shield);
  const cooldown = command.action === 'volley' && hasPassive(data, hero.id, 'tailwind') || command.action === 'haste' && hasCap(data, hero.id, 'quickbrew')
    || command.action === 'prayer' && hasCap(data, hero.id, 'quickprayer') || command.action === 'knives' && hasCap(data, hero.id, 'quickknives') ? skill.cooldown - 1 : skill.cooldown;
  // Star-veil set (4 pieces): the battle's first skill with a cooldown is ready again at once.
  const effectiveCooldown = Math.max(0, cooldown + cooldownAdjustment);
  const free = !!effectiveCooldown && !!hero.gear?.freeCast && !state.freeCast?.includes(hero.id);
  if (free) state.freeCast = [...state.freeCast ?? [], hero.id];
  else if (effectiveCooldown) actor.cooldowns[command.action] = state.round + effectiveCooldown;
  if (actor.quickened?.includes(command.action)) { actor.quickened = actor.quickened.filter(a => a !== command.action); if (!actor.quickened.length) delete actor.quickened; }
  // Duelist relentless (talent): downing an enemy readies her precision strike again.
  const downed = livingBefore.some(id => state.enemies.find(e => e.id === id)!.hp <= 0);
  if (hasCap(data, hero.id, 'relentless') && downed) delete actor.cooldowns.execute;
  // Archer chase (capstone): downing an enemy readies her hindering shot again.
  if (hasCap(data, hero.id, 'chase') && downed) delete actor.cooldowns.hinder;
  // Scout silent end (capstone): a backstab that downs a foe readies her ambush again.
  if (command.action === 'backstab' && hasCap(data, hero.id, 'silentend') && downed) delete actor.cooldowns.ambush;
  state.commands.push({ ...command });
  beginImmediatePhases(state, data, events);
  const frame = structuredClone(state); finishOrAdvance(state, data, events);
  if (state.outcome !== 'active') { frame.outcome = state.outcome; frame.intent = null; }
  turns.push({ actorId: hero.id, side: 'hero', beat: initial.beat, round: initial.round, action: command.action, targetId: command.targetId, intent: initial.intent, state: frame, events, ...(presentation ? {before: structuredClone(initial), after: structuredClone(state)} : {}) });
  automaticTurns(state, data, turns, presentation);
  return { initial, state, turns, events: turns.flatMap(t => t.events) };
}
export const previewCommand = resolveCommand;
export function replay(data: EncounterDefinition, commands: readonly Command[], entry?: BattleEntry): BattleState {
  return commands.reduce((state, command) => resolveCommand(state, data, command).state, createBattle(data, entry));
}
