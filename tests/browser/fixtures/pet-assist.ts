// Isolated rendering fixture (PET-5): real UI/scene/resolver with a pet; never imported by the shipped game.
// ?pet=<kind>&assist=<strike|expose|heal|groupHeal|shield|hasten>&every=3 — foes are tanky and weak so the battle runs past the assist.
import Phaser from 'phaser';
import { veilSiege } from '../../../src/content/encounters/veil-siege';
import { heroes } from '../../../src/content/heroes/team';
import { mercenaries } from '../../../src/content/heroes/mercenaries';
import { BattleScene } from '../../../src/game/scenes/BattleScene';
import { BattleUI } from '../../../src/ui/battle-ui';
import { beginBattle, currentHeroId, resolveCommand, withPet } from '../../../src/core/battle/engine';
import { fitViewport } from '../../../src/platform/viewport';
import type { EncounterDefinition, PetAssist } from '../../../src/core/battle/types';
import '../../../src/ui/styles.css';
import '../../../src/ui/tokens.css';
import '../../../src/ui/effects.css';
import '../../../src/ui/world.css';
import '../../../src/ui/battle-skin.css';
import '../../../src/ui/game-feel.css';
import '../../../src/ui/portrait.css';
import '../../../src/ui/components.css';
import '../../../src/ui/pets.css';

const params = new URLSearchParams(location.search);
const lineup = params.get('lineup');
const party = lineup ? [...heroes, mercenaries.find(hero => hero.id === 'garran')!].slice(0, lineup.length) : heroes.slice(0, 4);
const base: EncounterDefinition = { ...structuredClone(veilSiege), id: 'pet-qa',
  heroes: party.map((h, i) => ({ ...h, lane: lineup ? lineup[i] === 'b' ? 'back' : 'front' : h.lane, maxHp: 100, speed: 110 - i })),
  enemies: veilSiege.enemies.map(e => ({ ...e, maxHp: 3000 })),
  intents: veilSiege.enemies.map(e => ({ sourceId: e.id, targetSlot: 0, name: 'Raking Slash', damage: 2, kind: 'physical' as const })),
};
const data = withPet(base, { kind: params.get('pet') ?? 'meadow_fox', assist: (params.get('assist') ?? 'strike') as PetAssist, power: 9, every: Number(params.get('every') ?? 3) });
localStorage.setItem('asterveil.fateweave.presentation.v1', JSON.stringify({ speed: 'normal', intensity: params.get('intensity') ?? 'standard' }));
localStorage.setItem('asterveil.fateweave.tutorial.v1', 'off');
fitViewport();
const ui = new BattleUI(document.querySelector('#battle-view')!, data);
const scene = new BattleScene(data, id => ui.choose(id, 'canvas'), () => ui.sceneReady(), () => ui.fieldLayoutChanged());
ui.attach(scene);
new Phaser.Game({ type: Phaser.AUTO, parent: 'game', transparent: true, scale: { mode: Phaser.Scale.NONE, width: 320, height: 240 }, scene: [scene], fps: { target: 60 }, audio: { noAudio: true } });
const entry = { hp: Object.fromEntries(data.heroes.map((h, i) => [h.id, h.id === params.get('down') ? 0 : [100, 55, 30, 70, 80][i]!])) };
// `warm=1` (hasten): the first hero already used its third skill on f1 this round, so a cooldown is running for the pet to shorten.
const initial = beginBattle(data, entry).state, hero = currentHeroId(initial, data)!;
const commands = params.has('warm') ? resolveCommand(initial, data, { beat: initial.beat, heroId: hero, action: data.heroes.find(h => h.id === hero)!.actions.find(a => a !== 'attack' && a !== 'guard')!, targetId: 'f1' }).state.commands : [];
ui.open({ kind: 'random', data, entry, commands, commit: () => true, leaveLabel: () => '', leave: () => {} });
new ResizeObserver(() => scene.refreshLayout()).observe(document.querySelector('#game')!);
void document.fonts.ready.then(() => scene.refreshLayout());
const painted = () => { const out: string[] = []; const visit = (list: Phaser.GameObjects.GameObject[]) => { for (const item of list) { if (item instanceof Phaser.GameObjects.Container) visit(item.list); if (item instanceof Phaser.GameObjects.Image && item.texture.key === 'pet-assist-fx') out.push(item.frame.name); } }; visit(scene.children.getChildren()); return out; };
const heroFeet = () => data.heroes.map(h => { const { x, y } = scene.actorPanels.get(h.id)!; return { x, y }; });
declare global { interface Window { petQA: { painted: typeof painted; heroFeet: typeof heroFeet } } }
window.petQA = { painted, heroFeet };
