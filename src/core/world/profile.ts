import {startBossPlan} from './boss-equipment';
import {startHunt} from './targeted-loot';
import {storageCap,departureBlocked} from './storage';
import { memberTalentReason, talentPoints, talentsSpent, treeClears } from './talents';
import { runPet, settlePetEgg, settlePetShards } from './pets';
import type { Lane, GuideDefinition, GuideKind, LobbyFeature, Commander, ShopItemId, SideQuestKind, ExpeditionState, Gear, GearSlot, Item, MapDefinition, PotionId, Potions, Profile, ProfileResult, RunOutcome, TalentNode } from './types';
import { rollItem, salvageValue } from './equipment';
import { addTomes, dismissTomes, emptyTomes, firstClearTomes, tomeCount } from './tomes';
import { GEAR_SLOTS, PARTY_SLOTS, POTION_IDS, SET_IDS } from './types';
import { draftPick, heroCatalog, levelOf, loadoutReason, memberDef, newExpedition, questComplete, reveal, storyDone, recommendedLane, rollPercent, reserveCap, rosterIds, type EncounterLookup } from './world';
import { laneReason, withLane } from './formation';
import { dropFromPresets } from './presets';
import { MAX_BOARD_DAY, settleBoard } from './board';
import { bankFits, clampBank, clampPotions, clampTomes, potionsFit, RIFT_CORE_CAP, TOME_CAP } from './caps';
import type { ActionId } from '../battle/types';

// Pure lobby rules: the persistent mercenary company, the bank, the hiring board, the
// team chosen for the next expedition, and settling a finished expedition back home.
// `first`: the founding members. The shell starts a brand-new game with `map.firstCompany` (the Knight alone); the
// default, the four teaching heroes, is the company of older saves and of most tests.
export function newProfile(map: MapDefinition, seed: number, first: readonly string[] = map.startingRoster): Profile {
  return {
    bossLoot:{}, hunt:{pity:{}}, seed: seed >>> 0, returns: 0, tutorialDone: false, commander: null,
    company: [...first], members: Object.fromEntries(first.map(id => [id, { stars: 1, shards: 0 }])), campXp: 0,
    party: { deployed: [...first], reserve: [] }, boardFeatured: featuredLineup(map),
    forgeLevel: map.equipment.forge.itemLevel.baseCap, bank: { ore: 0, gold: 0, shard: 0, dust: 0 }, items: [], overflow:[],storageTier:0, nextItem: 1, forge: 0, potions: { salve: 0, tonic: 0, repel: 0, calm: 0 }, quests: {}, shop: {}, refreshes: 0, smelted: 0, taken: [], expeditions: 0, completes: 0, cleared: [], last: null,
  };
}
// Store the featured slot with the board so a content update cannot move it before the next rotation.
export const featuredLineup = (map: MapDefinition): string[] => [...map.company.featured ?? []];
const blocked = (profile: Profile, reason: string): ProfileResult => ({ profile, event: { type: 'blocked', reason } });

// Commander: a name (1–20 code points after trimming, Thai marks included, no control characters) plus one crest
// and one banner colour from fixed lists. The commander leads the company but never fights.
export const COMMANDER_CRESTS = ['star', 'guard', 'flag', 'bolt', 'heal', 'mark', 'moon', 'sun', 'mountain', 'diamond'] as const;
export const COMMANDER_COLORS = ['gold', 'cyan', 'violet', 'coral', 'mint', 'rose'] as const;
export const NAME_MAX = 20;
export const normalizeName = (name: string): string => name.normalize('NFC').replace(/\s+/g, ' ').trim();
const badName = (raw: string): boolean => {
  const name = normalizeName(raw);
  return !name || [...name].length > NAME_MAX || /[<>]/.test(name) || [...name].some(ch => ch.charCodeAt(0) < 32 || ch.charCodeAt(0) === 127);
};
// A company saved before camp names gets "ค่าย" + the commander's name, cut to the name limit.
export const defaultCamp = (commander: string): string => [...normalizeName(`ค่าย${normalizeName(commander)}`)].slice(0, NAME_MAX).join('').trim();
export function commanderReason(c: Commander): string {
  if (badName(c.name)) return 'name';
  if (badName(c.camp)) return 'camp';
  if (!(COMMANDER_CRESTS as readonly string[]).includes(c.crest)) return 'crest';
  return (COMMANDER_COLORS as readonly string[]).includes(c.color) ? '' : 'color';
}
export function createCommander(initial: Profile, c: Commander): ProfileResult {
  const reason = commanderReason(c); if (reason) return blocked(initial, reason);
  return { profile: { ...structuredClone(initial), commander: { name: normalizeName(c.name), crest: c.crest, color: c.color, camp: normalizeName(c.camp) } }, event: { type: 'commander' } };
}
// The camp can be renamed in the lobby at any time; the name follows the commander rules.
export function renameCamp(initial: Profile, camp: string): ProfileResult {
  if (!initial.commander) return blocked(initial, 'commander');
  if (badName(camp)) return blocked(initial, 'camp');
  if (normalizeName(camp) === initial.commander.camp) return blocked(initial, 'unchanged');
  const profile = structuredClone(initial); profile.commander!.camp = normalizeName(camp);
  return { profile, event: { type: 'commander' } };
}

// Daily boards use the player seed and game day. Legacy boards use the return and paid refresh counters so
// the initial rotation can keep the exact existing offers and already hired slots through the first day.
// Every character a company can still take on anew: the catalog without the parked ones (OD-14).
export const hireable = (map: MapDefinition, lookup: EncounterLookup): string[] => heroCatalog(lookup, map).map(h => h.id).filter(id => !map.company.parked?.includes(id));
export function boardOfferCount(map: MapDefinition, lookup: EncounterLookup, frozen = false, featured?: readonly string[]): number {
  return map.company.offers + (!frozen && (featured ?? map.company.featured)?.some(id => hireable(map, lookup).includes(id)) ? 1 : 0);
}
export function boardOffers(profile: Profile, map: MapDefinition, lookup: EncounterLookup): string[] {
  const catalog = hireable(map, lookup);
  const featured = profile.boardPool ? [] : (profile.boardFeatured ?? map.company.featured ?? []).filter(id => catalog.includes(id));
  const pool = profile.boardPool ?? catalog.filter(id => !featured.includes(id)); const offers: string[] = [];
  const cycle = profile.hireBoardCycle;
  const rotation = cycle?.legacyReturns ?? cycle?.day ?? profile.returns;
  const salt = (Math.imul(rotation + 1, 0x2c1b3c6d) ^ Math.imul(profile.refreshes, 0x165667b1)) >>> 0;
  for (let i = 0; offers.length < Math.min(map.company.offers, pool.length); i++) {
    const left = pool.filter(id => !offers.includes(id));
    offers.push(left[(rollPercent(profile.seed ^ salt, i) * 7919 + i) % left.length]!);
  }
  // A separate optional audition never displaces one of the original offers. No extra price or currency.
  if (featured.length) offers.push(featured[(rollPercent(profile.seed ^ salt ^ 0x4f1bbcdc, 0) * 7919) % featured.length]!);
  return offers;
}
export function advanceHireBoard(profile: Profile, map: MapDefinition, day: number): Profile {
  if (!Number.isInteger(day) || day < 0 || day > MAX_BOARD_DAY) return profile;
  const cycle = profile.hireBoardCycle;
  if (!cycle) return { ...profile, hireBoardCycle: { day, legacyReturns: profile.returns } };
  if (day <= cycle.day) return profile;
  const next = { ...profile, hireBoardCycle: { day }, boardFeatured: featuredLineup(map), taken: [], refreshes: 0 };
  delete next.boardPool;
  return next;
}
export function hireReason(profile: Profile, map: MapDefinition, lookup: EncounterLookup, index: number): string {
  const id = boardOffers(profile, map, lookup)[index];
  if (!id || profile.taken.includes(index)) return 'taken';
  if (profile.bank.gold < map.company.hireCost) return 'gold';
  return profile.members[id] && profile.members[id]!.stars >= map.company.maxStars ? 'maxed' : '';
}
// P02 (OD-11): the reserve unlocked by chapter: one entry of `company.reserveSlots` per map cleared (the last from then
// on). A company that predates the chapter unlocks (`veteran`) has the largest reserve.
export function reserveSlots(profile: Pick<Profile, 'cleared' | 'veteran'>, map: Pick<MapDefinition, 'company'>): number {
  const slots = map.company.reserveSlots;
  return profile.veteran ? slots[slots.length - 1]! : slots[Math.min(profile.cleared.length, slots.length - 1)]!;
}
// P01: the company holds every unique catalog ID (no cap, no paid slot) and every member fights at the camp level.
// Hiring someone already in the company stores a duplicate for star upgrades instead (never a second ID): P04-02
// (OD-15) `shardsPerDuplicate` character shards, or as many universal shards once the member is at full stars (OD-04).
// A new mercenary joins the company and, if there is room, the reserve for the next trip.
export function hire(initial: Profile, map: MapDefinition, lookup: EncounterLookup, index: number): ProfileResult {
  const reason = hireReason(initial, map, lookup, index); if (reason) return blocked(initial, reason);
  const profile = structuredClone(initial); const id = boardOffers(profile, map, lookup)[index]!;
  const duplicate = !!profile.members[id];
  profile.bank.gold -= map.company.hireCost; profile.taken.push(index);
  if (duplicate) addDuplicate(profile, map, id);
  else {
    profile.members[id] = { stars: 1, shards: takePending(profile, id) }; profile.company.push(id);
    if (profile.party.reserve.length < reserveSlots(profile, map)) profile.party.reserve.push(id);
  }
  return { profile, event: { type: 'hired', heroId: id, duplicate } };
}
// P10: character shards a gacha kept for `id` before it joined (removed from the wallet; 0 when none).
function takePending(profile: Profile, id: string): number {
  const pending = profile.gacha?.pending; const n = pending?.[id] ?? 0;
  if (pending && id in pending) { delete pending[id]; if (!Object.keys(pending).length) delete profile.gacha!.pending; }
  return n;
}
// A new member joins the company at ★1 (story recruit, starter pick, gacha): the field if there is room, else the
// reserve if there is room, else the bench. Shards the gacha kept for them come along (P10).
export function joinCompany(profile: Profile, map: MapDefinition, id: string): void {
  profile.members[id] = { stars: 1, shards: takePending(profile, id) }; profile.company.push(id);
  const group = profile.party.deployed.length < PARTY_SLOTS ? 'deployed' : profile.party.reserve.length < reserveSlots(profile, map) ? 'reserve' : undefined;
  if (group) profile.party[group].push(id);
}
// A duplicate of `id` (hire, contract, story recruit already owned — OD-22): character shards, or universal shards when
// the member is already at full stars (OD-04).
export function addDuplicate(profile: Profile, map: MapDefinition, id: string): void {
  const m = profile.members[id]; const n = map.company.shardsPerDuplicate;
  if (!m) return;
  if (m.stars >= map.company.maxStars) profile.bank.shard += n; else m.shards += n;
}
// Cost of the next star (P04-02, OD-15/16): the member's own shards first; universal shards pay any of the rest.
export function upgradeCost(profile: Profile, map: MapDefinition, id: string): { shards: number; universal: number; ore: number } | undefined {
  const m = profile.members[id]; const cost = m && map.company.starCosts[m.stars - 1];
  if (!m || !cost || m.stars >= map.company.maxStars) return undefined;
  const shards = Math.min(m.shards, cost.shards);
  return { shards, universal: cost.shards - shards, ore: cost.ore };
}
export function upgradeReason(profile: Profile, map: MapDefinition, id: string): string {
  const cost = upgradeCost(profile, map, id);
  if (!cost) return 'maxed';
  if (cost.universal > profile.bank.shard) return 'shards';
  return profile.bank.ore < cost.ore ? 'ore' : '';
}
export function upgrade(initial: Profile, map: MapDefinition, id: string): ProfileResult {
  const reason = upgradeReason(initial, map, id); if (reason) return blocked(initial, reason);
  const profile = structuredClone(initial); const cost = upgradeCost(profile, map, id)!; const m = profile.members[id]!;
  m.shards -= cost.shards; m.stars++; profile.bank.shard -= cost.universal; profile.bank.ore -= cost.ore;
  return { profile, event: { type: 'upgraded', heroId: id, stars: m.stars } };
}
// Dismissing loses the member's stars and duplicates; half the hire cost comes back.
export function dismissReason(profile: Profile, id: string): string {
  if (!profile.company.includes(id)) return 'unknown';
  return profile.party.deployed.length === 1 && profile.party.deployed[0] === id ? 'last' : '';
}
export function dismiss(initial: Profile, map: MapDefinition, id: string): ProfileResult {
  const reason = dismissReason(initial, id); if (reason) return blocked(initial, reason);

  const profile = structuredClone(initial);
  // Their equipment is preserved in the bag or the pending tray.
  for (const item of Object.values(profile.members[id]?.gear ?? {}).sort((a,b)=>Number(!!b?.locked)-Number(!!a?.locked))) if (item) stash(profile, map, item);
  if(profile.hunt?.target===id)delete profile.hunt.target;
  profile.company = profile.company.filter(m => m !== id); delete profile.members[id]; unarchive(profile, id);
  if (profile.treeReset) { profile.treeReset = profile.treeReset.filter(m => m !== id); if (!profile.treeReset.length) delete profile.treeReset; }
  profile.party.deployed = profile.party.deployed.filter(m => m !== id); profile.party.reserve = profile.party.reserve.filter(m => m !== id); if (profile.party.lanes) delete profile.party.lanes[id];
  dropFromPresets(profile, id);
  profile.bank.gold += map.company.dismissRefund;
  // Half the tomes spent on their skill levels come back (docs/design/SKILL_TOMES_TH.md).
  const refund = dismissTomes(map, id, initial.members[id]); if (tomeCount(refund)) { addTomes(profile.tomes ??= emptyTomes(), refund); clampTomes(profile.tomes); }
  clampBank(profile.bank);
  return { profile, event: { type: 'dismissed', heroId: id } };
}

// Talent gates are shared with exploration spending; only the lobby can reset points.
export { talentPoints, talentsSpent, talentOpen, talentsValid, treeClears } from './talents';
export function talentReason(profile: Profile, map: MapDefinition, id: string, node: TalentNode): string {
  return memberTalentReason(map, id, profile.members[id], node, levelOf(map, profile), treeClears(profile));
}
export function learnTalent(initial: Profile, map: MapDefinition, id: string, node: TalentNode): ProfileResult {
  const reason = talentReason(initial, map, id, node); if (reason) return blocked(initial, reason);
  const profile = structuredClone(initial); const m = profile.members[id]!;
  m.talents = { ...m.talents, [node]: (m.talents?.[node] ?? 0) + 1 };
  // The free-reset notice (save v60) has done its job once the member spends a point again.
  if (profile.treeReset) { profile.treeReset = profile.treeReset.filter(x => x !== id); if (!profile.treeReset.length) delete profile.treeReset; }
  return { profile, event: { type: 'talent', heroId: id } };
}
// Resetting is free and returns every point.
export function resetTalents(initial: Profile, id: string): ProfileResult {
  if (!talentsSpent(initial.members[id]?.talents)) return blocked(initial, 'empty');
  // Unlocked skills may go with the points, so the loadout returns to the default.
  const profile = structuredClone(initial); delete profile.members[id]!.talents; delete profile.members[id]!.loadout;
  return { profile, event: { type: 'talent', heroId: id } };
}
// Choosing the battle skills (A6) is free, in the lobby or (`chooseRunLoadout`) on the map outside battle.
export function chooseLoadout(initial: Profile, map: MapDefinition, lookup: EncounterLookup, id: string, loadout: readonly ActionId[]): ProfileResult {
  const reason = loadoutReason(lookup, map, id, initial.members[id], loadout); if (reason) return blocked(initial, reason);
  const profile = structuredClone(initial); profile.members[id]!.loadout = [...loadout];
  return { profile, event: { type: 'talent', heroId: id } };
}

// ---- Equipment (2D-2): equip, unequip and salvage happen only in the lobby. ----
// Preserve excess rewards and returned owned equipment in a persistent pending tray.
function stash(profile: Profile, map: MapDefinition, item: Item): boolean {
  if (profile.items.length < storageCap(profile,map)) { profile.items.push(item); return true; }
  (profile.overflow??=[]).push(item);return true;
}
export function equipReason(profile: Profile, heroId: string, uid: number): string {
  const item = profile.items.find(i => i.uid === uid);
  if (!item || !profile.members[heroId]) return 'unknown';
  return item.slot === 'weapon' && item.hero !== heroId ? 'class' : '';
}
// Equipping swaps: the slot's previous item returns to the bag in the new item's place.
export function equip(initial: Profile, heroId: string, uid: number): ProfileResult {
  const reason = equipReason(initial, heroId, uid); if (reason) return blocked(initial, reason);
  const profile = structuredClone(initial); const m = profile.members[heroId]!;
  const index = profile.items.findIndex(i => i.uid === uid); const item = profile.items[index]!; const old = m.gear?.[item.slot];
  if (old) profile.items[index] = old; else profile.items.splice(index, 1);
  m.gear = { ...m.gear, [item.slot]: item };
  return { profile, event: { type: 'equipped', heroId } };
}
export function unequip(initial: Profile, map: MapDefinition, heroId: string, slot: GearSlot): ProfileResult {
  const item = initial.members[heroId]?.gear?.[slot];
  if (!item) return blocked(initial, 'unknown');
  if (initial.items.length >= storageCap(initial,map)) return blocked(initial, 'full');
  const profile = structuredClone(initial); const m = profile.members[heroId]!;
  profile.items.push(item); delete m.gear![slot]; if (!Object.keys(m.gear!).length) delete m.gear;
  return { profile, event: { type: 'equipped', heroId } };
}
// Salvages bag items (never equipped ones) into ore and veil dust.
export function salvageReason(initial:Profile,map:MapDefinition,uids:readonly number[]):string {
  const picked=initial.items.filter(i=>uids.includes(i.uid));
  if(!picked.length||picked.length!==uids.length||new Set(uids).size!==uids.length)return 'unknown';
  if(picked.some(i=>i.locked))return 'locked';
  if(uids.length>1&&picked.some(i=>i.boss))return 'protected';
  const total=picked.reduce((v,item)=>{const n=salvageValue(map,item);return {ore:v.ore+n.ore,dust:v.dust+n.dust};},{ore:0,dust:0});
  return bankFits(initial.bank,total)?'':'full';
}
export function salvage(initial: Profile, map: MapDefinition, uids: readonly number[]): ProfileResult {
  const reason=salvageReason(initial,map,uids);if(reason)return blocked(initial,reason);
  const profile=structuredClone(initial);let ore=0,dust=0;
  for(const item of profile.items.filter(i=>uids.includes(i.uid))){const v=salvageValue(map,item);ore+=v.ore;dust+=v.dust;}
  profile.items=profile.items.filter(i=>!uids.includes(i.uid));profile.bank.ore+=ore;profile.bank.dust+=dust;
  return {profile,event:{type:'salvaged',count:uids.length,ore,dust}};
}

// Team selection: every company member is in one group. Swap two members of different
// groups, or move one into a free slot of another group. One member always stays deployed.
export type Group = 'deployed' | 'reserve' | 'bench';
export function groupOf(profile: Profile, id: string): Group | undefined {
  if (profile.party.deployed.includes(id)) return 'deployed';
  if (profile.party.reserve.includes(id)) return 'reserve';
  return profile.company.includes(id) ? 'bench' : undefined;
}
export function placeMember(initial: Profile, map: Pick<MapDefinition, 'company'>, id: string, target: Group, other?: string): ProfileResult {
  const from = groupOf(initial, id);
  if (!from || from === target || (other && groupOf(initial, other) !== target)) return blocked(initial, 'busy');
  const profile = structuredClone(initial); const { party } = profile;
  const list = (g: Group) => g === 'deployed' ? party.deployed : g === 'reserve' ? party.reserve : undefined;
  const src = list(from); const dst = list(target);
  if (other) {
    if (src) src[src.indexOf(id)] = other;
    if (dst) dst[dst.indexOf(other)] = id;
  } else {
    if (dst && dst.length >= (target === 'deployed' ? PARTY_SLOTS : reserveSlots(initial, map))) return blocked(initial, 'full');
    if (src) src.splice(src.indexOf(id), 1);
    dst?.push(id);
  }
  if (!party.deployed.length) return blocked(initial, 'last');
  // Bringing someone back into the team takes them out of the archive.
  for (const m of [...party.deployed, ...party.reserve]) unarchive(profile, m);
  return { profile, event: { type: 'party' } };
}
// The camp archive (P01): a bench member can be put away so the team list stays short, and taken back at any time. It is
// a visibility filter only: stars, duplicates, gear, talents, skill levels and rights stay as they are.
function unarchive(profile: Profile, id: string): void {
  if (!profile.archived?.includes(id)) return;
  profile.archived = profile.archived.filter(x => x !== id); if (!profile.archived.length) delete profile.archived;
}
export function archiveReason(profile: Profile, id: string, archived: boolean): string {
  if (!profile.company.includes(id)) return 'unknown';
  if (archived === !!profile.archived?.includes(id)) return 'unchanged';
  return archived && groupOf(profile, id) !== 'bench' ? 'busy' : '';
}
export function setArchived(initial: Profile, id: string, archived: boolean): ProfileResult {
  const reason = archiveReason(initial, id, archived); if (reason) return blocked(initial, reason);
  const profile = structuredClone(initial);
  if (archived) (profile.archived ??= []).push(id); else unarchive(profile, id);
  return { profile, event: { type: 'archived', heroId: id, archived } };
}

// Formation at the camp team page (owner 2026-10-22): a deployed member moves to the other column, or trades columns
// with `other`. The plan travels with the party and is used in every battle.
export function setPartyLane(initial: Profile, map: MapDefinition, lookup: EncounterLookup, id: string, lane: Lane, other?: string): ProfileResult {
  const reason = laneReason(initial.party, recommendedLane(lookup, map), id, lane, other); if (reason) return blocked(initial, reason);
  const profile = structuredClone(initial); profile.party = withLane(profile.party, recommendedLane(lookup, map), id, lane, other);
  return { profile, event: { type: 'party', heroId: id, lane } };
}

// Starts an expedition with the chosen 4 + 4 at full HP and their current stars.
export function departure(profile: Profile, map: MapDefinition, lookup: EncounterLookup, seed: number): ExpeditionState {
  return depart(profile, map, lookup, seed).run;
}
// Departing also packs up to `carry` of each brewed potion, taken out of the home stock (2D-5).
// Hard mode (A9): open once the system is unlocked (chapter 3) and this map has been cleared on normal.
export function hardReason(profile: Profile, maps: readonly MapDefinition[], mapId: string): string {
  if (!featureOpen(profile, maps, 'hard')) return 'locked';
  return profile.cleared.includes(mapId) ? '' : 'normal';
}
// `day` (P05-06): the device's calendar day, stamped on the run so its quest-board progress counts there.
export function depart(initial: Profile, map: MapDefinition, lookup: EncounterLookup, seed: number, hard?: { maps: readonly MapDefinition[] }, day?: number): { profile: Profile; run: ExpeditionState } {
  if (hard && hardReason(initial, hard.maps, map.id)) throw new Error('Hard mode is not open for this map');
  if(departureBlocked(initial))throw new Error('Resolve overflow before departing');
  const profile = structuredClone(initial); const ids = [...profile.party.deployed, ...profile.party.reserve];
  const potions = Object.fromEntries(POTION_IDS.map(id => [id, Math.min(map.potions.carry, profile.potions[id])])) as Potions;
  for (const id of POTION_IDS) profile.potions[id] -= potions[id];
  const run = newExpedition(map, lookup, seed, { roster: structuredClone(profile.party), members: Object.fromEntries(ids.map(id => [id, { ...profile.members[id]! }])), potions, campXp: profile.campXp, ...(profile.cleared.length ? { clears: profile.cleared.length } : {}), reserveSlots: reserveSlots(profile, map) }, profile.tutorialDone);
  run.hunt=startHunt(profile);if(map.bossCharm)run.bossLoot=startBossPlan(profile,map);
  if (hard) run.hard = true;
  if (day !== undefined) run.day = day;
  // PET-1: the chosen pet comes along at its current level and stays for the whole expedition.
  // PET-2: its farsight opens the starting fog too.
  const pet = runPet(profile); if (pet) { run.pet = pet; reveal(run, map); }
  // Map 4: the ferryman's boat, once his story has paid, sails on every later run of that map.
  if (map.story?.boat && profile.storyQuests?.includes(map.id)) run.boat = true;
  // Story recruits not yet in the company (owner 2026-10-23). Before the prologue they come along as guests in free
  // party slots and fight it with the team, with any prologue-only guests (world.ts `recruit` parts them after the win).
  // Past the prologue each waits for its own point (`arrivals`), a roster slot kept for it; the prologue's own recruit
  // joins at once. Everyone joins at the camp level (P01).
  const carry = PARTY_SLOTS + reserveCap(run); let free = carry - rosterIds(run).length;
  const temporary = run.tutorialDone ? [] : (map.prologueGuests ?? []);
  for (const { hero: id, at } of [...map.recruits ?? [], ...temporary.map(hero => ({ hero, at: 'prologue' as const }))]) {
    if (profile.company.includes(id) || rosterIds(run).includes(id)) continue;
    if (temporary.includes(id) ? rosterIds(run).length >= carry : free <= 0) continue;
    if (!temporary.includes(id)) free--;
    if (run.tutorialDone && at !== 'prologue') { (run.arrivals ??= []).push(id); continue; }
    const group = run.roster.deployed.length < PARTY_SLOTS ? 'deployed' : 'reserve';
    run.roster[group].push(id); run.members[id] = { stars: 1, shards: 0 };
    run.hp[id] = memberDef(lookup, map, run, id)!.maxHp;
    if (run.tutorialDone) (run.recruited ??= []).push(id); else (run.guests ??= []).push(id);
  }
  return { profile, run };
}
// ---- Potions (2D-5): brewed in the lobby for ore and veil dust; stock at home has no cap. ----
export function brewReason(profile: Profile, map: MapDefinition, potion: PotionId): string {
  const cost = map.potions.brew[potion]; if (!cost) return 'unknown';
  return profile.bank.ore < cost.ore ? 'ore' : profile.bank.dust < cost.dust ? 'dust' : potionsFit(profile.potions, { [potion]: 1 }) ? '' : 'full';
}
export function brew(initial: Profile, map: MapDefinition, potion: PotionId): ProfileResult {
  const reason = brewReason(initial, map, potion); if (reason) return blocked(initial, reason);
  const profile = structuredClone(initial); const cost = map.potions.brew[potion];
  profile.bank.ore -= cost.ore; profile.bank.dust -= cost.dust; profile.potions[potion]++;
  return { profile, event: { type: 'brewed', potion } };
}
// Share of carried ore/seals kept when the expedition ends this way (embers never leave the map).
export const keptPercent: Record<RunOutcome, number> = { complete: 100, withdrawn: 100, wiped: 50 };
export function settle(initial: Profile, settled: ExpeditionState, outcome: RunOutcome, map: MapDefinition): Profile {
  const profile = structuredClone(initial); const pct = keptPercent[outcome]; let run = structuredClone(settled);
  // A starter pick left open (withdrawn before choosing) takes the first offer, so the company is never short of it.
  while (run.draft) run = draftPick(run, map, 0).state;
  // Story recruits join for good (whatever the outcome); guests who never joined leave, and what they wore goes to the
  // bag (finds) or back to the company's spare items (own items).
  // P04-02 (OD-22): a story recruit the company already had (hired or picked before its story point) pays one duplicate
  // instead, once per character (`storyShards`), when the map is completed.
  if (map.mine) {
    for (const { hero: id } of map.recruits ?? []) {
      if (!run.mine?.stories.includes(id) || profile.storyShards?.includes(id)) continue;
      if (!profile.members[id]) joinCompany(profile, map, id);
      else if (!run.recruited?.includes(id)) addDuplicate(profile, map, id);
      (profile.storyShards ??= []).push(id);
    }
  } else if (outcome === 'complete') for (const { hero: id } of map.recruits ?? []) {
    if (run.recruited?.includes(id) || profile.storyShards?.includes(id)) { if (run.recruited?.includes(id)) (profile.storyShards ??= []).push(id); continue; }
    if (profile.members[id]) { addDuplicate(profile, map, id); (profile.storyShards ??= []).push(id); }
  }
  for (const id of run.recruited ?? []) if (!profile.members[id]) joinCompany(profile, map, id);
  for (const id of run.guests ?? []) {
    for (const item of Object.values(run.members[id]?.gear ?? {}) as Item[]) (item.uid ? run.spare : run.found).push(item);
    delete run.members[id];
  }
  if(run.hunt?.target){profile.hunt??={pity:{}};profile.hunt.pity[run.hunt.target]=run.hunt.misses;}
  if(run.bossLoot){const {target,misses,rewarded}=run.bossLoot;profile.bossLoot??={};profile.bossLoot[map.bossEncounterId]={target,misses,rewarded};}
  const ore = Math.floor(run.resources.ore * pct / 100); const shard = Math.floor(run.resources.shard * pct / 100);
  const dust = Math.floor(run.dust * pct / 100); const gold = Math.floor(run.resources.gold * pct / 100);
  profile.bank.ore += ore; profile.bank.gold += gold; profile.bank.shard += shard; profile.bank.dust += dust;
  // Found equipment comes home, in the bag, pending tray or worn; a wiped team keeps only its `wipeKeep` best finds (rarity,
  // then level, then the earliest found). A full bag preserves the rest for an explicit camp choice. Map bag (2026-10-17): members keep
  // what they wear; a lost find leaves its slot to the item the member left the lobby with, when that is spare.
  const kept = new Set(homeItems(run, outcome, map)); let items = 0, salvaged = 0;
  const spare = [...run.spare];
  for (const id of Object.keys(run.members)) {
    const home = profile.members[id]; if (!home) continue;
    const before = home.gear ?? {}; const gear: Gear = {};
    for (const [slot, item] of Object.entries(run.members[id]!.gear ?? {}) as [GearSlot, Item][]) {
      if (item.uid) gear[slot] = item;
      else if (kept.has(item)) { gear[slot] = { ...item, uid: profile.nextItem++, ...(item.boss?{locked:true as const}:{}) }; items++; }
    }
    for (const slot of GEAR_SLOTS) {
      const own = before[slot]; const at = own && !gear[slot] ? spare.findIndex(i => i.uid === own.uid) : -1;
      if (at >= 0) gear[slot] = spare.splice(at, 1)[0]!;
    }
    if (Object.keys(gear).length) home.gear = gear; else delete home.gear;
  }
  // The company's own items taken off on the map always come home, even past the bag limit.
  for(const item of spare)stash(profile,map,item);
  for (const found of run.found) if (kept.has(found)) { if (stash(profile, map, { ...found, uid: profile.nextItem++, ...(found.boss?{locked:true as const}:{}) })) items++; else salvaged++; }
  // Unused potions come home too, unless the team was wiped.
  if (outcome !== 'wiped') for (const id of POTION_IDS) profile.potions[id] += run.potions[id];
  // The camp's EXP is kept whatever the outcome (2D-1, OD-10). It was added once per victory on the run; settling hands
  // the run's value back and never adds to it (P01). Talents learnt on the map come home with their members.
  profile.campXp = Math.max(profile.campXp, run.campXp);
  for (const [id, m] of Object.entries(run.members)) if (profile.members[id] && m.talents) profile.members[id] = { ...profile.members[id]!, talents: structuredClone(m.talents) };
  // A loadout chosen on the map comes home with the member.
  for (const [id, m] of Object.entries(run.members)) if (profile.members[id] && m.loadout) profile.members[id]!.loadout = [...m.loadout];
  // P04-03: a run that set out before tree points left stars may bring home more than the allowance; that tree is reset free.
  for (const id of Object.keys(run.members)) {
    const m = profile.members[id]; if (!m || talentsSpent(m.talents) <= talentPoints(map, levelOf(map, profile), profile.cleared.length)) continue;
    delete m.talents; delete m.loadout; if (!profile.treeReset?.includes(id)) (profile.treeReset ??= []).push(id);
  }
  // 3D: side quests count what this run did (herbs are lost on a wipe), capped at each target.
  for (const q of map.sideQuests) {
    const now = profile.quests[q.id] ?? { progress: 0, claimed: false }; if (now.claimed || (q.map && q.map !== run.mapId)) continue;
    const add = sideQuestGain(q.kind, run, outcome, map);
    if (add) profile.quests[q.id] = { ...now, progress: Math.min(q.target, now.progress + add) };
  }
  // P05-06: the quest board counts the run on the day it set out (contracts only on a completed run, OD-37).
  settleBoard(profile, run, outcome, map);
  const levels=map.equipment.forge.itemLevel;
  profile.forgeLevel=Math.max(profile.forgeLevel??levels.baseCap,...levels.unlocks.filter(u=>run.elitesDefeated.includes(u.elite)||(run.respawns[u.elite]??0)>0).map(u=>u.cap),...levels.clears.filter(c=>outcome==='complete'&&c.map===run.mapId).map(c=>c.cap));
  profile.tutorialDone ||= run.tutorialDone; profile.expeditions++; if (outcome === 'complete') profile.completes++;
  // Skill tomes found on the map come home like ore (a wipe keeps its share); a tome map's first clear adds its own.
  const tomes = emptyTomes(); addTomes(tomes, run.tomes, pct); let core = Math.floor((run.riftCore ?? 0) * pct / 100);
  if (outcome === 'complete' && !profile.cleared.includes(run.mapId)) { const first = firstClearTomes(map, run.roster.deployed); if (first) { addTomes(tomes, first.tomes); core += first.core; } }
  if (tomeCount(tomes) || core) { addTomes(profile.tomes ??= emptyTomes(), tomes); clampTomes(profile.tomes); if (core) profile.riftCore = Math.min(RIFT_CORE_CAP, (profile.riftCore ?? 0) + core); }
  // P04-02 (OD-17): universal shards for each map's first normal clear (hard pays its own below).
  if (outcome === 'complete' && !run.hard && !profile.cleared.includes(run.mapId)) profile.bank.shard += map.progression.firstClearShards;
  // OD-59: map 1's first clear pays one 10-pull of free tickets (settling cannot be refused: filled to the ceiling).
  if (outcome === 'complete' && !run.hard && !profile.cleared.includes(run.mapId) && map.firstClearTickets) {
    const g = (profile.gacha ??= { tickets: 0, points: 0, serial: 0, history: [] }); g.tickets = Math.min(map.gacha.ticketCap, g.tickets + map.firstClearTickets);
  }
  // PET-1 (OD-63): an egg map's first normal clear pays one choice egg.
  settlePetEgg(profile, run, outcome, map);
  // PET-6: elites beaten on an elite-shard map pay egg shards.
  settlePetShards(profile, run, map);
  if (outcome === 'complete' && !profile.cleared.includes(run.mapId)) profile.cleared.push(run.mapId);
  if (outcome === 'complete' && run.hard && !profile.clearedHard?.includes(run.mapId)) {
    (profile.clearedHard ??= []).push(run.mapId); const r = map.progression.hardFirstClear; profile.bank.gold += r.gold; profile.bank.shard += r.shard;
  }
  // P05-02: the choices made at map events are remembered across runs (the latest wins), whatever the outcome.
  const events = Object.keys(run.choices ?? {});
  if (events.length) profile.choices = { ...profile.choices, ...run.choices };
  // P05-02: an optional quest done on a run that came home pays once per company.
  const story = outcome !== 'wiped' && !profile.storyQuests?.includes(map.id) && (map.quest.optional ? questComplete(run, map) : storyDone(run, map)) ? map.id : undefined;
  // Map 4: lost notes and gazed memories join the camp journal whatever the outcome (story pages, nothing to farm).
  for (const id of run.notes ?? []) if (!profile.notes?.includes(id)) (profile.notes ??= []).push(id);
  if (story) {
    const r = (map.quest.optional ?? map.story)!.reward; (profile.storyQuests ??= []).push(story);
    profile.bank.ore += r.ore ?? 0; profile.bank.gold += r.gold ?? 0; profile.bank.shard += r.shard ?? 0; profile.bank.dust += r.dust ?? 0;
    for (const id of POTION_IDS) profile.potions[id] += r.potions?.[id] ?? 0;
  }
  // A return home cannot be refused: what passes a storage ceiling is lost (caps.ts), so the profile always saves.
  clampBank(profile.bank); clampPotions(profile.potions);
  profile.returns++; profile.shop = {}; profile.smelted = 0;
  if (!profile.hireBoardCycle) {
    delete profile.boardPool; profile.boardFeatured = featuredLineup(map); profile.taken = []; profile.refreshes = 0;
  }
  profile.last = { outcome, ore, gold, shard, steps: run.steps, wins: run.wins, items, salvaged, ...(tomeCount(tomes) ? { tomes: Math.min(TOME_CAP, tomeCount(tomes)) } : {}),
    ...(events.length ? { events } : {}), ...(story ? { story } : {}) };
  return profile;
}
// Every item found this run, in the bag or worn on the map (uid 0), in that order.
export function runFinds(run: ExpeditionState): Item[] {
  return [...run.found, ...Object.values(run.members).flatMap(m => Object.values(m.gear ?? {}) as Item[]).filter(i => !i.uid)];
}
// The finds that come home: all of them, or after a wipe only the `wipeKeep` best.
export function homeItems(run: ExpeditionState, outcome: RunOutcome, map: MapDefinition): Item[] {
  const finds = runFinds(run); if (outcome !== 'wiped') return finds;
  return finds.map((item, i) => ({ item, i })).sort((a, b) => b.item.rarity - a.item.rarity || b.item.level - a.item.level || a.i - b.i)
    .slice(0, map.equipment.wipeKeep).sort((a, b) => a.i - b.i).map(x => x.item);
}
// Lobby systems by chapter (A3): the map that opens a feature is the built map of the latest chapter at or before the
// one listed; a company that predates the unlocks (`veteran`) has everything open.
export function featureMap(maps: readonly MapDefinition[], feature: LobbyFeature): MapDefinition | undefined {
  const need = maps[0]?.unlocks[feature] ?? 0;
  return [...maps].filter(m => m.chapter <= need).sort((a, b) => b.chapter - a.chapter)[0];
}
export function featureOpen(profile: Profile, maps: readonly MapDefinition[], feature: LobbyFeature): boolean {
  const m = featureMap(maps, feature);
  return !!profile.veteran || !m || profile.cleared.includes(m.id);
}
// Chapters (2026-10-17): the first map is always open; each later map opens once the one before it is cleared.
export function mapUnlocked(profile: Profile, maps: readonly MapDefinition[], id: string): boolean {
  const i = maps.findIndex(m => m.id === id);
  return i === 0 || (i > 0 && profile.cleared.includes(maps[i - 1]!.id));
}
// Withdrawal is allowed at a camp or the map entrance, outside battle.
export { atMuster as canWithdraw } from './world';

// 3D side quests from the camp NPCs: progress is added when a run settles; the reward is claimed once, in the Lobby.
function sideQuestGain(kind: SideQuestKind, run: ExpeditionState, outcome: RunOutcome, map: MapDefinition): number {
  switch (kind) {
    case 'wins': return run.wins;
    case 'elites': return run.elitesDefeated.length + Object.values(run.respawns).reduce((a, b) => a + b, 0);
    case 'secrets': return run.secrets.length;
    case 'puzzles': return run.solved.length;
    case 'rareChests': return run.openedChests.filter(id => map.chests.find(c => c.id === id)?.tier === 'rare').length;
    case 'herbs': return outcome === 'wiped' ? 0 : run.herbs.length;
  }
}
export function claimReason(profile: Profile, map: MapDefinition, questId: string): string {
  const q = map.sideQuests.find(s => s.id === questId); if (!q) return 'quest';
  const now = profile.quests[q.id];
  if (now?.claimed) return 'claimed';
  if ((now?.progress ?? 0) < q.target) return 'progress';
  return bankFits(profile.bank, q.reward) && potionsFit(profile.potions, q.reward.potions) ? '' : 'full';
}
export function claimQuest(initial: Profile, map: MapDefinition, questId: string): ProfileResult {
  const reason = claimReason(initial, map, questId); if (reason) return blocked(initial, reason);
  const profile = structuredClone(initial); const q = map.sideQuests.find(s => s.id === questId)!; const r = q.reward;
  profile.bank.ore += r.ore ?? 0; profile.bank.gold += r.gold ?? 0; profile.bank.shard += r.shard ?? 0; profile.bank.dust += r.dust ?? 0;
  for (const id of POTION_IDS) profile.potions[id] += r.potions?.[id] ?? 0;
  profile.quests[q.id] = { progress: q.target, claimed: true };
  return { profile, event: { type: 'claimed', questId: q.id } };
}

// ---- Guided tasks (A4) ----
const ownedItems = (p: Profile): Item[] => [...p.items, ...Object.values(p.members).flatMap(m => Object.values(m.gear ?? {}) as Item[])];
export function guideDone(p: Profile, kind: GuideKind): boolean {
  switch (kind) {
    case 'wear': return Object.values(p.members).some(m => Object.keys(m.gear ?? {}).length > 0);
    case 'calm': return true;
    case 'enhance': return ownedItems(p).some(i => (i.plus ?? 0) > 0);
    case 'talent': return Object.values(p.members).some(m => Object.values(m.talents ?? {}).some(r => (r ?? 0) > 0));
    case 'brew': return POTION_IDS.some(id => p.potions[id] > 0);
    case 'itemLevel': return ownedItems(p).some(i => !!i.levelInvestment);
    case 'hire': return p.company.length > 4;
    case 'reserve': return p.party.reserve.length > 0;
  }
}
// The guided tasks to show now: their system is open, they are not claimed or skipped, and the company is not a veteran.
export function activeGuides(p: Profile, maps: readonly MapDefinition[]): GuideDefinition[] {
  if (p.veteran) return [];
  return (maps[0]?.guides ?? []).filter(g => !p.guides?.[g.id] && featureOpen(p, maps, g.feature));
}
// OD-54: a gift guide (`calm`) claimed on the map goes into the run's carried potions, within the carry limit; the
// profile records it so it is given once per company. Outside battle only.
export function claimRunGuide(profile: Profile, run: ExpeditionState, maps: readonly MapDefinition[], map: MapDefinition, id: string):
  { profile: Profile; run: ExpeditionState } | { reason: string } {
  const g = activeGuides(profile, maps).find(x => x.id === id);
  if (!g || g.kind !== 'calm') return { reason: 'unknown' };
  if (run.battle || run.completed) return { reason: 'busy' };
  const gift = g.reward.potions ?? {};
  if (POTION_IDS.some(p => run.potions[p] + (gift[p] ?? 0) > map.potions.carry)) return { reason: 'carry' };
  const next = structuredClone(run); for (const p of POTION_IDS) next.potions[p] += gift[p] ?? 0;
  return { profile: { ...profile, guides: { ...profile.guides, [id]: 'claimed' } }, run: next };
}
export function claimGuide(initial: Profile, maps: readonly MapDefinition[], id: string, skip = false): ProfileResult {
  const g = activeGuides(initial, maps).find(x => x.id === id); if (!g) return blocked(initial, 'unknown');
  if (!skip && !guideDone(initial, g.kind)) return blocked(initial, 'notDone');
  if (!skip && (!bankFits(initial.bank, g.reward) || !potionsFit(initial.potions, g.reward.potions))) return blocked(initial, 'full');
  const profile = structuredClone(initial); (profile.guides ??= {})[id] = skip ? 'skipped' : 'claimed';
  if (!skip) { const r = g.reward; profile.bank.ore += r.ore ?? 0; profile.bank.gold += r.gold ?? 0; profile.bank.shard += r.shard ?? 0; profile.bank.dust += r.dust ?? 0;
    for (const p of POTION_IDS) profile.potions[p] += r.potions?.[p] ?? 0; }
  return { profile, event: { type: 'guide', id, skipped: skip } };
}

// Historical commands retain their original prices. Active daily boards charge the new prices.
export const hireRefreshCosts = (profile: Profile, map: MapDefinition): readonly number[] =>
  profile.hireBoardCycle ? map.shop.dailyRefreshCosts : map.shop.refreshCosts;
export function refreshReason(profile: Profile, map: MapDefinition): string {
  const cost = hireRefreshCosts(profile, map)[profile.refreshes];
  if (cost === undefined) return 'limit';
  return profile.bank.gold < cost ? 'gold' : '';
}
export function refreshBoard(initial: Profile, map: MapDefinition): ProfileResult {
  const reason = refreshReason(initial, map); if (reason) return blocked(initial, reason);
  const profile = structuredClone(initial);
  profile.bank.gold -= hireRefreshCosts(profile, map)[profile.refreshes]!; profile.refreshes++; delete profile.boardPool; profile.boardFeatured = featuredLineup(map); profile.taken = [];
  return { profile, event: { type: 'refreshed' } };
}
export const shopLeft = (profile: Profile, map: MapDefinition, item: ShopItemId): number => map.shop.items[item].limit - (profile.shop[item] ?? 0);
export function buyReason(profile: Profile, map: MapDefinition, item: ShopItemId, heroId?: string): string {
  const def = map.shop.items[item]; if (!def) return 'unknown';
  if (shopLeft(profile, map, item) <= 0) return 'limit';
  if (item === 'contract') {
    const m = heroId ? profile.members[heroId] : undefined;
    if (!m) return 'hero';
    if (m.stars >= map.company.maxStars) return 'maxed';
  }
  if (item === 'gearbox' && profile.items.length >= storageCap(profile,map)) return 'bag';
  if (profile.bank.gold < def.price) return 'gold';
  if (item === 'shard' && !bankFits(profile.bank, { gold: -def.price, shard: map.company.shardsPerDuplicate })) return 'full';
  return item === 'repel' && !potionsFit(profile.potions, { repel: 1 }) ? 'full' : '';
}
// The gear box rolls from the profile's lobby roll counter (shared with the forge), so a reload cannot re-roll it.
export function buy(initial: Profile, map: MapDefinition, item: ShopItemId, heroId?: string): ProfileResult {
  const reason = buyReason(initial, map, item, heroId); if (reason) return blocked(initial, reason);
  const profile = structuredClone(initial);
  profile.bank.gold -= map.shop.items[item].price; profile.shop[item] = (profile.shop[item] ?? 0) + 1;
  if (item === 'shard') profile.bank.shard += map.company.shardsPerDuplicate;
  if (item === 'repel') profile.potions.repel++;
  if (item === 'contract') { addDuplicate(profile, map, heroId!); return { profile, event: { type: 'bought', item, heroId: heroId! } }; }
  if (item === 'gearbox') {
    const level = levelOf(map, profile);
    const piece = rollItem(map.equipment, () => rollPercent(profile.seed ^ 0x4f1bbcdc, profile.forge++), level, map.shop.gearboxWeights, profile.company, SET_IDS);
    const uid = profile.nextItem++; profile.items.push({ ...piece, uid });
    return { profile, event: { type: 'bought', item, uid } };
  }
  return { profile, event: { type: 'bought', item } };
}
