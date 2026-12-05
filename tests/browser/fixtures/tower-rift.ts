// Tower floor 10 fixture (owner 2026-12-05 battle art direction): real UI/scene/resolver, never imported by the shipped game.
// The rift warden on the crown backdrop (`tower_top`), its cycle cut to Rift Gathering → Rift Cataclysm → Rift Wave so the
// charge, its release and the team-wide move arrive within a few turns. `?scene=tower` = the hall (no rift stage).
import Phaser from 'phaser';
import { riftWarden } from '../../../src/content/encounters/catalog';
import { BattleScene } from '../../../src/game/scenes/BattleScene';
import { BattleUI } from '../../../src/ui/battle-ui';
import { fitViewport } from '../../../src/platform/viewport';
import type { BattleBackdrop } from '../../../src/ui/screen-images';
import type { EncounterDefinition } from '../../../src/core/battle/types';
import '../../../src/ui/styles.css';
import '../../../src/ui/tokens.css';
import '../../../src/ui/effects.css';
import '../../../src/ui/world.css';
import '../../../src/ui/battle-skin.css';
import '../../../src/ui/game-feel.css';
import '../../../src/ui/portrait.css';
import '../../../src/ui/components.css';

const params = new URLSearchParams(location.search), scene = (params.get('scene') ?? 'tower_top') as BattleBackdrop;
const warden = riftWarden.enemies.find(e => e.id === 'f1')!;
const moves = riftWarden.intents.filter(i => i.sourceId === 'f1' && ['Rift Gathering', 'Rift Cataclysm', 'Rift Wave'].includes(i.name))
  .map(i => ({ ...i, phase: undefined, damage: Math.min(i.damage, 12) }));
const data: EncounterDefinition = { ...structuredClone(riftWarden), id: 'tower-rift-qa', phases: [],
  heroes: riftWarden.heroes.map((h, i) => ({ ...h, maxHp: 200, speed: 200 - i * 10 })),
  enemies: [{ ...warden, maxHp: 5000, speed: 50 }], intents: moves };
localStorage.setItem('asterveil.fateweave.tutorial.v1', 'off');
fitViewport();
const ui = new BattleUI(document.querySelector('#battle-view')!, data);
const battle = new BattleScene(data, id => ui.choose(id, 'canvas'), () => ui.sceneReady(), () => ui.fieldLayoutChanged());
ui.attach(battle);
battle.setBattleVisible(true);
new Phaser.Game({ type: Phaser.AUTO, parent: 'game', transparent: true, scale: { mode: Phaser.Scale.NONE, width: 320, height: 240 }, scene: [battle], audio: { noAudio: true } });
ui.open({ kind: 'tower', scene, data, entry: { hp: Object.fromEntries(data.heroes.map(h => [h.id, 200])) }, commands: [], commit: () => true, leaveLabel: () => '', leave: () => {} });
new ResizeObserver(() => battle.refreshLayout()).observe(document.querySelector('#game')!);
void document.fonts.ready.then(() => battle.refreshLayout());
const qa = { rift: () => battle.riftProbe(), cataclysms: () => [...battle.cataclysms], intent: () => ui.state.intent?.name ?? null, round: () => ui.state.round };
declare global { interface Window { towerRiftQA: typeof qa } }
window.towerRiftQA = qa;
