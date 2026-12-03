// Hero life fixture (owner 2026-11-27 items 1–3, 6): real UI/scene/resolver, never imported by the shipped game.
// Five classes (Knight, Mage at 25% HP, Dancer with a starting barrier, Archer, Bard); `?end=victory` = a 1 HP foe,
// `?end=defeat` = a lone 1 HP Knight against a faster foe.
import Phaser from 'phaser';
import { veilSiege } from '../../../src/content/encounters/veil-siege';
import { heroes } from '../../../src/content/heroes/team';
import { mercenaries } from '../../../src/content/heroes/mercenaries';
import { rosterBatch1, rosterBatch1Skills } from '../../../src/content/heroes/roster-batch1';
import { rosterP03, rosterP03Skills } from '../../../src/content/heroes/roster-p03';
import { BattleScene } from '../../../src/game/scenes/BattleScene';
import { BattleUI } from '../../../src/ui/battle-ui';
import { fitViewport } from '../../../src/platform/viewport';
import type { EncounterDefinition, HeroDefinition } from '../../../src/core/battle/types';
import '../../../src/ui/styles.css';
import '../../../src/ui/tokens.css';
import '../../../src/ui/effects.css';
import '../../../src/ui/world.css';
import '../../../src/ui/battle-skin.css';
import '../../../src/ui/game-feel.css';
import '../../../src/ui/portrait.css';
import '../../../src/ui/components.css';

const end = new URLSearchParams(location.search).get('end');
const pool: HeroDefinition[] = [...heroes, ...mercenaries, ...rosterBatch1, ...rosterP03];
const pick = (id: string) => pool.find(h => h.id === id)!;
// `?cast=cheer`: four heroes with drawn victory cheers (Aegis, Eira, Seren, Lyra) plus one without.
const requestedCast = new URLSearchParams(location.search).get('cast');
const clipCasts: Record<string, string[]> = {
  cheer: ['guardian', 'weaver', 'healer', 'tracer', 'lalin'],
  lio: ['guardian', 'lio', 'mira', 'lalin'],
  trial: ['guardian', 'kael', 'wynne', 'astrid'],
  kael: ['guardian', 'kael'],
  wynne: ['guardian', 'wynne'],
  astrid: ['guardian', 'astrid'],
  // LIFE-002 R7: the last seven, one clip each.
  mira: ['guardian', 'mira'],
  garran: ['guardian', 'garran'],
  brann: ['guardian', 'brann'],
  sefa: ['guardian', 'sefa'],
  toma: ['guardian', 'toma'],
  metta: ['guardian', 'metta'],
  lalin: ['guardian', 'lalin'],
  // LIFE-001 W1c: the three warped standing loops in their optional `<sheet>_idle` atlases (Aegis W1b beside them).
  idle: ['guardian', 'tracer', 'weaver', 'healer'],
  // W1d: Lio, Kael, Wynne and Astrid.
  idle2: ['guardian', 'lio', 'kael', 'wynne', 'astrid'],
  // W1e: the last seven, in two casts (a side holds five).
  idle3: ['guardian', 'mira', 'garran', 'brann', 'sefa'],
  idle4: ['guardian', 'toma', 'metta', 'lalin'],
};
const cast = end === 'defeat' ? ['guardian'] :
  clipCasts[requestedCast ?? ''] ?? ['guardian', 'weaver', 'lalin', 'mira', 'lio'];
const data: EncounterDefinition = { ...structuredClone(veilSiege), id: 'hero-life-qa', level: 4,
  heroes: cast.map((id, i) => ({ ...pick(id), maxHp: 100, speed: 200 - i * 10, ...(id === 'lalin' ? { gear: { barrier: 20 } } : {}) })),
  enemies: [{ id: 'f1', row: 'front', name: 'ด้วงหนาม', art: 'foe_thorn_beetle', maxHp: end === 'victory' ? 1 : 500, speed: end === 'defeat' ? 250 : 50, color: 0x77ff77 }],
  phases: [], skills: { ...veilSiege.skills, ...rosterBatch1Skills, ...rosterP03Skills },
  intents: [{ sourceId: 'f1', targetSlot: 0, name: 'Raking Slash', damage: end === 'defeat' ? 50 : 2, kind: 'physical' as const }],
};
localStorage.setItem('asterveil.fateweave.tutorial.v1', 'off');
fitViewport();
const ui = new BattleUI(document.querySelector('#battle-view')!, data);
const scene = new BattleScene(data, id => ui.choose(id, 'canvas'), () => ui.sceneReady(), () => ui.fieldLayoutChanged());
ui.attach(scene);
// The real game marks the battle visible, which fetches the framed unit atlases (and the optional cheer atlases).
scene.setBattleVisible(true);
new Phaser.Game({ type: Phaser.AUTO, parent: 'game', transparent: true, scale: { mode: Phaser.Scale.NONE, width: 320, height: 240 }, scene: [scene], audio: { noAudio: true } });
const entry = { hp: Object.fromEntries(data.heroes.map(h => [h.id, end === 'defeat' ? 1 : h.id === 'weaver' ? 25 : 100])) };
ui.open({ kind: 'random', data, entry, commands: [], commit: () => true, leaveLabel: () => '', leave: () => {} });
new ResizeObserver(() => scene.refreshLayout()).observe(document.querySelector('#game')!);
void document.fonts.ready.then(() => scene.refreshLayout());
const qa = { life: () => scene.lifeProbe() };
declare global { interface Window { heroLifeQA: typeof qa } }
window.heroLifeQA = qa;
