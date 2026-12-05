import Phaser from 'phaser';
import type { BattleEvent, TurnStage } from '../../core/battle/types';
import type { ChargeHold } from './boss-signature-fx';
import type { FxContext } from './bolt-fx';

// Tower of Fate floor 10 (owner 2026-12-05 “เห็นด้วย ทำตามที่แนะนำเลย”, docs/validation/battle-art-direction): on the crown
// backdrop (`tower_top`) the hall dims and fate threads pull taut onto the warden while it holds Rift Gathering, then
// Rift Cataclysm lands on the hero it really hits as a thread snapping down. Both come from the existing boss mechanic:
// the shown state's charge hold (chargeHolds) and the release turn's real damage events. Rift Wave (team-wide) adds nothing,
// so a single-target release stays distinct from the all-party one.
export const GATHERING = 'Rift Gathering', CATACLYSM = 'Rift Cataclysm';
export const riftHold = (holds: Iterable<ChargeHold>): ChargeHold | undefined => [...holds].find(h => h.charge === GATHERING);

export interface CataclysmCue { sourceId: string; targetId: string; event: BattleEvent }
export function cataclysmCues(turn: TurnStage): CataclysmCue[] {
  if (turn.side !== 'enemy' || turn.intent?.name !== CATACLYSM || turn.events.some(e => e.type === 'cancel')) return [];
  const heroes = new Set(turn.before?.heroes.map(h => h.id) ?? []);
  return turn.events.flatMap(e => e.type === 'damage' && e.sourceId === turn.actorId && e.targetId && heroes.has(e.targetId) && ((e.amount ?? 0) > 0 || (e.absorbed ?? 0) > 0)
    ? [{ sourceId: e.sourceId, targetId: e.targetId, event: e }] : []);
}

const DIM = 0x0a0418, THREAD = 0xc9a8ff, CORE = 0xf4ecff;
// The held veil: a dim wash over the backdrop (the canvas sits over the DOM painting) and five threads from the top of the
// view to the warden. Motion: the wash fades in and the threads tremble slightly; reduced motion/quiet keep them still.
export function riftVeil(scene: Phaser.Scene, width: number, height: number, at: { x: number; y: number }, still: boolean): { veil: Phaser.GameObjects.Container; tweens: Phaser.Tweens.Tween[] } {
  const veil = scene.add.container(0, 0), tweens: Phaser.Tweens.Tween[] = [];
  const dim = scene.add.graphics().fillStyle(DIM, .36).fillRect(0, 0, width, height);
  const threads = scene.add.graphics().setBlendMode(Phaser.BlendModes.ADD);
  for (const f of [.1, .3, .5, .7, .9]) {
    threads.lineStyle(2, THREAD, .35).lineBetween(width * f, 0, at.x, at.y);
    threads.lineStyle(.8, CORE, .55).lineBetween(width * f, 0, at.x, at.y);
  }
  veil.add([dim, threads]);
  if (!still) {
    veil.setAlpha(0);
    tweens.push(scene.tweens.add({ targets: veil, alpha: 1, duration: 320, ease: 'Sine.Out' }));
    tweens.push(scene.tweens.add({ targets: threads, alpha: { from: 1, to: .7 }, y: .8, duration: 140, yoyo: true, repeat: -1, ease: 'Sine.InOut' }));
  }
  return { veil, tweens };
}
// Contact: a bright thread drops from the top of the view onto the struck hero and flares at its feet (~0.35 s).
export function cataclysmContact(ctx: FxContext, at: { x: number; y: number } | undefined, footY: number | undefined, life: number): void {
  if (ctx.reduced || !at || footY === undefined) return;
  const s = ctx.scale, duration = Math.max(140, Math.min(life, 380));
  const beam = ctx.scene.add.graphics().setBlendMode(Phaser.BlendModes.ADD);
  beam.lineStyle(7 * s, THREAD, .35).lineBetween(at.x, 0, at.x, footY);
  beam.lineStyle(2.4 * s, CORE, .95).lineBetween(at.x, 0, at.x, footY);
  ctx.add(beam);
  ctx.scene.tweens.add({ targets: beam, alpha: { from: 1, to: 0 }, duration, ease: 'Cubic.In', onComplete: () => beam.destroy() });
  const flare = ctx.scene.add.graphics().setBlendMode(Phaser.BlendModes.ADD).setPosition(at.x, footY).setScale(.4);
  flare.lineStyle(2, CORE, .9).strokeEllipse(0, 0, 70 * s, 16 * s).fillStyle(THREAD, .3).fillEllipse(0, 0, 70 * s, 16 * s);
  ctx.add(flare);
  ctx.scene.tweens.add({ targets: flare, scale: 1.1, alpha: 0, duration: duration * 1.1, ease: 'Sine.Out', onComplete: () => flare.destroy() });
}
