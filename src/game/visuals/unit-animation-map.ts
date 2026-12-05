import { PET_SOURCE } from '../../core/battle/engine';
import type { ActionId, EncounterDefinition, TurnStage } from '../../core/battle/types';
import { artOf } from './assets';
import { unitDefinition } from './unit-frames';

export type UnitPose = 'slash' | 'thrust' | 'smash' | 'shoot' | 'throw' | 'cast' | 'guard' | 'song' | 'dance' | 'punch' | 'charge' | 'pounce';
// Actor gestures are independent of damage type and of the painted VFX family.
export const actionPoses = {
  attack: 'slash', guard: 'guard', bash: 'smash', mark: 'cast', execute: 'thrust', bolt: 'cast', ward: 'cast', heal: 'cast', prayer: 'cast',
  brace: 'guard', pierce: 'thrust', hinder: 'shoot', volley: 'shoot', acid: 'throw', haste: 'cast', ambush: 'slash', evade: 'guard', taunt: 'guard', slam: 'smash', valor: 'song', mend: 'song',
  rally: 'guard', finisher: 'thrust', sigil: 'cast', sanctuary: 'cast', spearwall: 'guard', weakshot: 'shoot', bomb: 'throw', backstab: 'thrust', quake: 'smash', finale: 'song',
  challenge: 'guard', bulwark: 'guard', rouse: 'guard', parry: 'guard', lunge: 'thrust', sweep: 'slash', storm: 'cast', aegis: 'cast', dispel: 'cast', revive: 'cast', halo: 'cast', bless: 'cast',
  hold: 'thrust', halt: 'thrust', warcry: 'thrust', disengage: 'shoot', pin: 'shoot', track: 'shoot', smoke: 'throw', fury: 'cast', catalyst: 'throw', knives: 'throw', decoy: 'guard', disarm: 'slash',
  stonearmor: 'guard', guardstone: 'guard', tremor: 'smash', dread: 'song', note: 'song', solo: 'song',
  saintstrike: 'punch', communion: 'cast', saintarc: 'punch', vowstrike: 'punch', sharewound: 'cast', lastlight: 'cast',
  cadence: 'dance', duet: 'dance', rounddance: 'dance', deepbeat: 'dance', echofoot: 'dance', closingstep: 'dance',
  gatherfist: 'punch', releasefist: 'punch', flowfist: 'punch', circlefist: 'punch', storedfist: 'punch', perfectfist: 'punch',
  threadhex: 'cast', lifetoll: 'cast', wovenhex: 'cast', longthread: 'cast', tollring: 'cast', knothex: 'cast',
  deflectfate: 'cast', turncycle: 'cast', starneedle: 'cast', crossing: 'cast', readorbit: 'cast', doubledial: 'cast',
} as const satisfies Record<ActionId, UnitPose>;

const basicPoses: Readonly<Record<string, UnitPose>> = {
  Knight: 'slash', Duelist: 'thrust', Mage: 'cast', Priest: 'cast', Spear: 'thrust', Archer: 'shoot', Alchemist: 'throw', Scout: 'slash', Warden: 'smash', Bard: 'song', Saint: 'punch', Dancer: 'dance', Martial: 'punch', Hexer: 'cast', Seer: 'cast',
};
const enemyPoses: Readonly<Record<string, UnitPose>> = {
  raider: 'slash', brute: 'smash', foe_tusker: 'charge', foe_sprite: 'cast', foe_stalker: 'pounce', foe_mycon: 'cast', foe_golem: 'smash', foe_riftweaver: 'cast',
  foe_matriarch: 'slash', foe_juggernaut: 'charge', foe_sentinel: 'smash', foe_kragmor: 'smash', foe_valdrakk: 'slash', foe_morvane: 'slash', foe_hunter: 'slash', foe_captain: 'smash', foe_dew_slime: 'pounce', foe_ember_slime: 'cast', foe_ruin_bat: 'pounce',
  foe_vargoth_guard: 'smash', foe_thorn_beetle: 'pounce', foe_spore_puff: 'cast', foe_rift_channeler: 'cast', foe_rift_wisp: 'cast', foe_shard_crawler: 'thrust', foe_crystal_bat: 'pounce', foe_ore_golem: 'smash', foe_possessed_worker: 'smash', foe_mine_overseer: 'smash', foe_crystal_eater: 'charge', foe_tide_slime: 'cast', foe_mist_wisp: 'cast', foe_stone_crab: 'thrust', foe_mirror_shade: 'slash',
  foe_water_spirit: 'smash', foe_shadow_serpent: 'charge', foe_weeping_siren: 'cast', foe_crystal_giant: 'smash', foe_crystal_fragment: 'thrust',
};
export function unitPose(turn: TurnStage, data: EncounterDefinition): UnitPose | undefined {
  if (turn.events.some(e => e.type === 'cancel')) return;
  if (turn.side === 'hero') return turn.action === 'attack'
    ? basicPoses[data.heroes.find(h => h.id === turn.actorId)?.role ?? ''] ?? 'slash'
    : turn.action ? actionPoses[turn.action] : 'cast';
  if (turn.intent?.charge || turn.intent?.special === 'phase') return 'cast';
  if (turn.intent?.name === 'Shadow Knife') return 'throw';
  if (turn.intent?.kind === 'energy') return 'cast';
  // Ground waves do not rush the target, even though they deal physical damage.
  if (turn.intent?.all || /Quake|Cataclysm|Stampede/.test(turn.intent?.name ?? '')) return 'smash';
  return enemyPoses[artOf(data, turn.actorId)] ?? 'smash';
}

export type Reaction = 'hit' | 'dodge' | 'block' | 'down' | 'counter';
// Counters each identity's riposte frames depict (resolver texts). Gear reflections (thorns, ward) keep the hurt pose.
const riposteTexts: Readonly<Record<string, readonly string[]>> = {
  guardian: ['The knight counters.'],
  garran: ['Braced spear counters.', 'Spear wall counters.', 'Held spear counters.', 'War cry counter.'],
  tracer: ['The duelist ripostes.', 'War cry counter.'],
};
const ripostes = (art: string, text: string | undefined): boolean =>
  !!text && !!riposteTexts[art]?.includes(text) && !!unitDefinition(art)?.reactions?.counter;
export function unitReactions(turn: TurnStage, data?: EncounterDefinition): Map<string, { pose: Reaction; sourceId?: string }> {
  const result = new Map<string, { pose: Reaction; sourceId?: string }>();
  const rank: Record<Reaction, number> = { counter: 0, block: 1, dodge: 2, hit: 3, down: 4 };
  const add = (id: string | undefined, pose: Reaction, sourceId?: string) => {
    if (id && (!result.has(id) || rank[pose] > rank[result.get(id)!.pose])) result.set(id, { pose, sourceId });
  };
  for (const e of turn.events) {
    // A cost the acting hero pays from her own HP (OD-66 shared wound, Kael's blood circle) is not a hit: her cast plays.
    if (e.type === 'damage' && e.sourceId === turn.actorId && e.targetId === turn.actorId && (e.amount ?? 0) > 0 && turn.after?.heroes?.find(h => h.id === e.targetId)?.hp !== 0) continue;
    if (e.type === 'damage' || e.type === 'counter') {
      add(e.targetId, (e.amount ?? 0) > 0 ? 'hit' : 'block', e.sourceId);
      if (e.type === 'counter' && e.sourceId !== turn.actorId && e.sourceId !== PET_SOURCE) add(e.sourceId, 'counter', e.targetId);
    } else if (e.type === 'dodge') add(e.targetId, 'dodge', e.sourceId);
    else if (e.type === 'down') add(e.targetId, 'down', e.sourceId);
  }
  // A counter with painted riposte frames (Aegis's Guard counter; AV02: Garran's braced/held spear, Lyra's parry riposte)
  // reads in the SAME reaction window as the incoming hit/block it answers; otherwise the hurt pose hides the riposte.
  // Down and dodge keep priority; identities without counter frames keep the shipped policy.
  for (const e of turn.events) if (e.type === 'counter' && e.sourceId && e.sourceId !== turn.actorId && ripostes(data ? artOf(data, e.sourceId) : e.sourceId, e.text)) {
    const incoming = result.get(e.sourceId);
    if (incoming?.pose === 'hit' || incoming?.pose === 'block') result.set(e.sourceId, { pose: 'counter', sourceId: e.targetId });
  }
  // Respect the final authoritative frame if a later effect revived a downed actor.
  for (const [id, reaction] of result) if (reaction.pose === 'down') {
    const after = [...(turn.after?.heroes ?? []), ...(turn.after?.enemies ?? [])].find(a => a.id === id);
    if (after && after.hp > 0) result.delete(id);
  }
  return result;
}
