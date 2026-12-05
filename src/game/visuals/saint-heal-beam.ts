import Phaser from 'phaser';
import type { BattleEvent, EncounterDefinition, TurnStage } from '../../core/battle/types';
import type { FxContext } from './bolt-fx';

// Saint heal light (owner 2026-12-05 “เห็นด้วย ทำตามที่แนะนำเลย”, docs/validation/battle-art-direction): a warm gold light
// travels from the foe the Saint really struck to each ally who really gained HP. Keyed on resolver `heal` events whose
// source is a Saint-class hero — never on a skill name or event text — so it follows Corin's rework (OD-66) unchanged.
// No struck foe on that turn: the light leaves the Saint. No heal event (or 0 HP gained): nothing is drawn.
export interface SaintBeamCue { fromId: string; targetId: string; event: BattleEvent }
export interface BeamPoint { x: number; y: number }

export function saintBeamCues(turn: TurnStage, data: EncounterDefinition): SaintBeamCue[] {
  if (turn.side !== 'hero' || turn.events.some(e => e.type === 'cancel')) return [];
  const saints = new Set(data.heroes.filter(h => h.role === 'Saint').map(h => h.id));
  const foes = new Set<string>(data.enemies.map(e => e.id)), cues: SaintBeamCue[] = [];
  for (const event of turn.events) {
    if (event.type !== 'heal' || !event.sourceId || !event.targetId || !saints.has(event.sourceId) || (event.amount ?? 0) <= 0) continue;
    const struck = turn.events.find(e => e.type === 'damage' && e.sourceId === event.sourceId && !!e.targetId && foes.has(e.targetId));
    cues.push({ fromId: struck?.targetId ?? event.sourceId, targetId: event.targetId, event });
  }
  return cues;
}

const GOLD = 0xffd98a, CORE = 0xfff4d6;
// Contact: two or three motes follow a low arc to the ally (~0.45 s), then a small warm bloom where they land.
// Quiet effects send fewer motes; reduced motion draws nothing (the heal number and still link layer stay).
export function saintBeamContact(ctx: FxContext, from: BeamPoint | undefined, to: BeamPoint | undefined, life: number): void {
  if (ctx.reduced || !from || !to) return;
  const s = ctx.scale, travel = Math.max(160, Math.min(life * .75, 460));
  const lift = Math.min(60, Math.hypot(to.x - from.x, to.y - from.y) * .22) * s;
  const mid = { x: (from.x + to.x) / 2, y: Math.min(from.y, to.y) - lift };
  const at = (t: number) => ({ x: (1 - t) ** 2 * from.x + 2 * (1 - t) * t * mid.x + t * t * to.x, y: (1 - t) ** 2 * from.y + 2 * (1 - t) * t * mid.y + t * t * to.y });
  const motes = ctx.quiet ? 2 : 3;
  for (let i = 0; i < motes; i++) {
    const mote = ctx.scene.add.graphics().setBlendMode(Phaser.BlendModes.ADD).setPosition(from.x, from.y).setAlpha(0);
    const r = (i === 0 ? 3.2 : 2.2) * s;
    mote.fillStyle(GOLD, .45).fillCircle(0, 0, r * 2).fillStyle(CORE, 1).fillCircle(0, 0, r);
    ctx.add(mote);
    ctx.scene.tweens.addCounter({ from: 0, to: 1, delay: i * 70, duration: travel, ease: 'Sine.InOut',
      onUpdate: tween => { if (!mote.active) return; const t = tween.getValue()!, p = at(t); mote.setPosition(p.x, p.y).setAlpha(Math.min(1, t * 6) * (1 - Math.max(0, t - .9) * 10 * .5)); },
      onComplete: () => mote.destroy() });
  }
  const bloom = ctx.scene.add.graphics().setBlendMode(Phaser.BlendModes.ADD).setPosition(to.x, to.y).setAlpha(0).setScale(.4);
  bloom.fillStyle(GOLD, .28).fillCircle(0, 0, 13 * s).lineStyle(1.5, CORE, .9).strokeCircle(0, 0, 11 * s);
  ctx.add(bloom);
  ctx.scene.tweens.add({ targets: bloom, delay: travel * .85, alpha: { from: .9, to: 0 }, scale: 1.1, duration: 300, ease: 'Sine.Out', onComplete: () => bloom.destroy() });
}
