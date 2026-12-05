import Phaser from 'phaser';
import type { BattleEvent, TurnStage } from '../../core/battle/types';
import type { FxContext } from './bolt-fx';

// Shield break at the point of impact (owner 2026-12-05 “เห็นด้วย ทำตามที่แนะนำเลย”, docs/validation/battle-art-direction):
// glass shards burst where an enemy hit meets a hero's shield, only when the turn's events prove the shield took real
// damage — a barrier absorbed part of the hit (`absorbed` > 0; `broken` when that emptied it), or a guard/guard stone
// intercepted it (the hit lands on the guardian instead of the announced target). Never from skill names.
export type ShieldBreakCue = { kind: 'barrier' | 'guard'; broken: boolean; sourceId: string; targetId: string; event: BattleEvent };
export interface ShieldPoint { x: number; y: number }

export function shieldBreakCues(turn: TurnStage): ShieldBreakCue[] {
  if (turn.side !== 'enemy') return [];
  const before = turn.before, after = turn.after ?? turn.state, cues: ShieldBreakCue[] = [];
  const hero = (id: string) => before?.heroes.some(h => h.id === id && h.hp > 0);
  for (const event of turn.events) {
    const { sourceId, targetId } = event;
    if (event.type !== 'damage' || !sourceId || !targetId || !hero(targetId)) continue;
    if ((event.absorbed ?? 0) > 0) {
      const left = after.heroes.find(h => h.id === targetId)?.barrier ?? 0;
      cues.push({ kind: 'barrier', broken: left <= 0, sourceId, targetId, event });
      continue;
    }
    // A guard takes a hit aimed at someone else; a guard stone draws the announced attack onto its holder.
    const guard = before?.guard?.heroId === targetId && !before.guard.all && before.guard.sourceId === sourceId && turn.intent?.targetId !== targetId;
    const stone = !!turn.intent?.stoned && before?.stone?.heroId === targetId;
    if (guard || stone) cues.push({ kind: 'guard', broken: false, sourceId, targetId, event });
  }
  return cues;
}

const SHARD = 0xd8f8ff, CRACK = 0xffffff;
// Contact: a short crack flash on the side facing the attacker and a few shards thrown away from it (~0.35 s).
// A barrier that empties throws more shards. Reduced motion: nothing moves — the existing absorb/guard caption stays.
export function shieldBreakContact(ctx: FxContext, cue: ShieldBreakCue, at: ShieldPoint | undefined, from: ShieldPoint | undefined, life: number): void {
  if (ctx.reduced || !at) return;
  const s = ctx.scale, angle = from ? Math.atan2(at.y - from.y, at.x - from.x) : Math.PI;
  const hit = { x: at.x - Math.cos(angle) * 18 * s, y: at.y - Math.sin(angle) * 18 * s };
  const duration = Math.max(120, Math.min(life, 360));
  const crack = ctx.scene.add.graphics().setBlendMode(Phaser.BlendModes.ADD).setPosition(hit.x, hit.y).setRotation(angle);
  crack.fillStyle(CRACK, .55).fillCircle(0, 0, 5 * s);
  crack.lineStyle(2, CRACK, 1);
  for (const t of [-.9, -.35, .3, .85]) crack.lineBetween(0, 0, -Math.cos(t) * 13 * s, Math.sin(t) * 15 * s);
  crack.strokeCircle(0, 0, 4 * s);
  ctx.add(crack);
  ctx.scene.tweens.add({ targets: crack, alpha: 0, scale: 1.25, duration: duration * .8, ease: 'Sine.Out', onComplete: () => crack.destroy() });
  const count = (cue.broken ? 7 : 4) - (ctx.quiet ? 2 : 0);
  for (let i = 0; i < count; i++) {
    const spread = (i / Math.max(1, count - 1) - .5) * (cue.broken ? 2.2 : 1.5), dir = angle + Math.PI + spread;
    const len = (5 + (i * 7) % 4) * s, shard = ctx.scene.add.graphics().setBlendMode(Phaser.BlendModes.ADD).setPosition(hit.x, hit.y).setRotation(dir * 1.7 + i);
    shard.lineStyle(1, 0x7fdcff, .9).fillStyle(SHARD, 1).fillTriangle(-len * .4, -len * .5, len * .6, -len * .15, -len * .2, len * .6).strokeTriangle(-len * .4, -len * .5, len * .6, -len * .15, -len * .2, len * .6);
    ctx.add(shard);
    const reach = (cue.broken ? 28 : 18) * s * (.75 + (i % 3) * .15);
    ctx.scene.tweens.add({ targets: shard, x: hit.x + Math.cos(dir) * reach, y: hit.y + Math.sin(dir) * reach + 4 * s, angle: shard.angle + (i % 2 ? 140 : -140),
      alpha: 0, duration, ease: 'Cubic.Out', onComplete: () => shard.destroy() });
  }
}
