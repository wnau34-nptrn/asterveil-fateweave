import { PET_SOURCE } from '../../core/battle/engine';
import type { BattleEvent, TurnStage } from '../../core/battle/types';
import type { FxContext } from './bolt-fx';

// PET-5 (OD-63, ART-PET-004): the pet's assist effect, three painted beats per pet (prepare, peak, fade; `peak` alone for
// reduced motion). Presentation only: every cue is an event the resolver really emitted with `sourceId` PET_SOURCE, drawn on
// that event's real recipient (counter = strike, weaken = expose, heal, barrier, cooldown = hasten). Nothing is inferred.
export const PET_FX_ATLAS = 'pet-assist-fx';
export const petFxAtlasUrls = (): [string, string] => [`${import.meta.env.BASE_URL}assets/fx/pet_assist_fx.webp?v=422da1d2`, `${import.meta.env.BASE_URL}assets/fx/pet_assist_fx.json?v=422da1d2`];
const PHASES = ['prepare', 'peak', 'fade'] as const;
// Where each pet's effect sits (ART-PET-004 NOTES): the fox and moth mark a foe, the others a hero.
const ABOVE_HEAD: string = 'rift_crystal_moth';
export interface PetCue { kind: 'strike' | 'expose' | 'heal' | 'shield' | 'hasten'; targetId: string; event: BattleEvent }
const KINDS: Partial<Record<BattleEvent['type'], PetCue['kind']>> = { counter: 'strike', weaken: 'expose', heal: 'heal', barrier: 'shield', cooldown: 'hasten' };
export function petCues(turn: TurnStage): PetCue[] {
  const cues: PetCue[] = [];
  for (const event of turn.events) {
    const kind = KINDS[event.type];
    if (event.sourceId === PET_SOURCE && kind && event.targetId && (event.amount ?? 0) > 0) cues.push({ kind, targetId: event.targetId, event });
  }
  return cues;
}
/** Draws one cue at `at` (the recipient's body centre) for `life` ms; `size` is the recipient's slot size in CSS px. */
export function petAssistPlay(ctx: FxContext, pet: string, at: { x: number; y: number }, size: number, life: number): void {
  const { scene, reduced, quiet } = ctx, s = Math.round(128 * Math.min(1.25, Math.max(.7, size / 109)));
  const y = pet === ABOVE_HEAD ? at.y - size * .3 : at.y;
  const img = scene.add.image(at.x, y, PET_FX_ATLAS, `${pet}_${reduced || quiet ? 'peak' : 'prepare'}`).setDisplaySize(s, s);
  ctx.add(img);
  if (reduced) return; // a still peak image until the effect layer is cleared
  if (quiet) { scene.tweens.add({ targets: img, alpha: 0, delay: life * .5, duration: Math.max(1, life * .5), onComplete: () => img.destroy() }); return; }
  const beat = (i: number, at: number) => scene.time.delayedCall(life * at, () => { if (img.active) img.setFrame(`${pet}_${PHASES[i]}`); });
  beat(1, .25); beat(2, .6);
  scene.tweens.add({ targets: img, alpha: 0, delay: life * .8, duration: Math.max(1, life * .2), onComplete: () => img.destroy() });
}
