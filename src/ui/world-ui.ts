import { traceMineBeam } from '../core/world/mine-puzzles';
import { mineActionAt, type MineAction } from '../core/world/mine';
import { mineCrystalStepsLeft } from '../core/world/mine-light';
import { mineActionText } from './th';
import { savePlace } from './save-place';
import { replayClass, setHtml } from './dom-cheap';
import {bossGuide} from './boss-equipment';
import {lootGuide} from './loot-guide';
import { infoTabs } from './info-tabs';
import type { CharacterTab } from './character-view';
import { CharacterPanel, type CharacterModel } from './character-panel';
import { applyRunEquipment, runEquipment, type AutoEquipmentPlan } from '../core/world/auto-equipment';
import { newGearFilters, changeGearFilter, filteredEquipment, gearEmpty, gearFilters as gearFilterControls } from './gear-inventory';
import { talentPoints, talentsSpent, treeClears } from '../core/world/talents';
import { PRESET_SLOTS } from '../core/world/types';
import type { TalentNode } from '../core/world/types';
import { shortcutBlocked } from '../platform/keyboard';
import type { ActionId, EncounterDefinition, HeroDefinition } from '../core/battle/types';

import type { Direction, EventChoice, ExpeditionState, GearSlot, MapDefinition, Point, PotionId, Profile } from '../core/world/types';
import { matchesPreset, runPresetPlan } from '../core/world/presets';
import { lowTide, stepsToTurn, waterAt } from '../core/world/tide';
import { canWaitTide, trappedByTide, objectiveDone, canManage, fatigueCut, fatigueOf, reserveCap, wear, type BagList, travelTargets, atCamp, atMuster, canOpenChest, canRest, canRevive, chestAt, eliteBlocks, bossSealed, questDone, encounterChance, eventChoiceReason, isRevealed, levelOf, monsterLevelAt, pendingEvent, rosterIds, starred, tileAt, visibleMineCells, wounded, zoneOf } from '../core/world/world';
import { PARTY_SLOTS, POTION_IDS, type Lane, type TeamPreset } from '../core/world/types';
import { formation } from '../core/world/formation';
import { formationGrid, formationTap, laneName } from './formation-grid';
import { heroArt, portrait, starRow } from './portraits';
import { fateRevealMs, fateWeave, infoButton } from './gacha-panel';
import { unitsUrl } from '../game/visuals/assets';
import { petBlessing, petSightings } from '../core/world/pet-blessings';
import { blessingIcon, petFollowerSprite } from './pet-art';
import { petBlessingText } from './pet-panel';
import { SOURCE_TILE, openingFrame, chestFrame, decorAt, itemFrame, floorFrame, fogLayers, landmarkAt, tileSizeFor, tileFrame, lakeHighFrame, mapArt, mineDecor, mineRails, railAt, worldArtUrl, type Landmark } from '../game/visuals/world-art';
import { questLine, rewardText, storyQuestText, mapQuestText, sideQuestText, choiceText, eventChoices, eventReasonText, eventText, heroText, itemLines, itemName, itemOwner, potionText, resourceOrder, resourceText, tomeThai } from './th';
import { tomeCount } from '../core/world/tomes';
import { icon, lineIcon } from './icons';
import { gearArt, potionArt } from './equip-art';
import { fatigueDot } from './fatigue';
import { boulderPosition, doorOpen, openPit, secretAt } from '../core/world/puzzles';

export interface WorldHost { travel(to: Point): void; move(dir: Direction): void; rest(): void; waitTide(): void; mine(action: MineAction): void; revive(heroId: string): void; swap(a: string, b: string): void; moveMember(id: string): void; preset(slot: number): void; lane(id: string, lane: Lane, other?: string): void; withdraw(): void; openChest(): void;
  talent(heroId: string, node: TalentNode): void; loadout(heroId: string, actions: ActionId[]): void; autoEquip(plan: AutoEquipmentPlan): void;
  usePotion(potion: PotionId, heroId?: string): void; chooseEvent(choice: EventChoice): void; draft(index: number): void;
  wear(heroId: string, from: BagList, index: number): void; takeOff(heroId: string, slot: GearSlot): void }
export interface WorldBanner { kind: 'encounter' | 'boss' | 'elite' | 'tutorial' | 'complete'; eyebrow: string; title: string; detail: string }
export interface WorldView { storyDone?: boolean; presets?: (TeamPreset | null)[]; questBoard?: { definitions: MapDefinition['sideQuests']; progress: Profile['quests']; unlocked: boolean }; state: ExpeditionState; message: string; locked: boolean; saved: boolean; banner?: WorldBanner; effect?: 'rest' | 'loot' }

const keyDirections: Record<string, Direction> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right' };
const dirLabel: Record<Direction, string> = { up: 'เดินขึ้น', down: 'เดินลง', left: 'เดินซ้าย', right: 'เดินขวา' };
const offsets: Record<Direction, Point> = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
const shards: readonly [string, string, string, string, string][] = [
  ['8%', '14%', '-60px', '-35px', '-18deg'], ['30%', '10%', '-25px', '-55px', '24deg'], ['55%', '12%', '25px', '-55px', '-22deg'], ['78%', '18%', '60px', '-30px', '30deg'],
  ['10%', '66%', '-60px', '40px', '22deg'], ['32%', '70%', '-25px', '55px', '-26deg'], ['58%', '68%', '25px', '55px', '18deg'], ['80%', '60%', '60px', '40px', '-28deg'],
];

// Painted item frame (ART-WORLD-LOOT-001) for the pack and camp sheets.
// The universal shard (P04-02) keeps the contract-seal painting until it has its own art.
export function itemArt(id: 'ore' | 'ember' | 'shard'): string {
  const f = itemFrame(id === 'shard' ? 'seal' : id);
  return `<span class="item-art" data-item="${id}" style="--fx:${f.x / f.w}" aria-hidden="true"></span>`;
}
export { portrait, starRow } from './portraits';
// The rift seal (3B) sits between the camp and the boss: any `need` of its objectives break it.
const goals = (s: ExpeditionState, map: MapDefinition) => {
  const seal = questDone(s, map).length; const need = map.quest.optional ? 0 : map.quest.need;
  return [
    { done: s.tutorialDone, label: 'ขับไล่กองหน้าของวาร์กอธ' }, { done: !!s.camp, label: 'ไปถึงแคมป์' },
    ...(need ? [{ done: seal >= need || s.bossDefeated, label: `${map.tide ? "ทำลายผนึกศาลาจันทร์" : "ทำลายผนึกรอยแยก"} ${Math.min(seal, need)}/${need}` }] : []),
    { done: s.bossDefeated, label: `ชนะ${map.bossName}` }, { done: s.completed, label: `ไปถึง${map.goalName}` },
  ];
};

// Full-screen DOM renderer for the pure expedition state (Luminous Veil R2).
// It owns no rules: every input is forwarded to the host, which commits and
// saves before the view updates. Animations only decorate committed state.
// Rescued workers wait beside the yard camp (offsets from the rescue camp); the beam crystals face by state.
/** How many steps away a pending event in a dark mine zone shows its glowing "!" through the dark. */
const BEACON_RANGE = 3;
const RESCUED_SLOTS: readonly Point[] = [{ x: -1, y: 1 }, { x: 1, y: 1 }, { x: -2, y: 1 }];
const BEAM_FRAME: Record<string, string> = { up: 'beam_n', down: 'beam_s', right: 'beam_e', left: 'beam_w' };

export class WorldUI {
  private view: WorldView | undefined;
  private previous: { position: Point; chance: number; revealed: string; boss: boolean; done: boolean } | undefined;
  private lastKey = 0;
  private campTab: 'care' | 'team' | 'travel' = 'care';
  // Map bag owns items and gear. Team management has its own HUD entry and dialog.
  private bagTab: 'items' | 'gear' = 'items';
  private inventoryPick: string | undefined;
  private inventorySource: ExpeditionState | undefined;
  private readonly inventoryFilters = newGearFilters();
  private readonly characters: CharacterPanel | undefined;
  private picked: string | undefined;
  private lanePick: string | undefined;
  private confirmWithdraw = false;
  private tile = 48;
  private width: number;
  private readonly reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  // `eliteArt` maps each elite id to the actor art of its leading foe (the token drawn on its gate).
  constructor(private readonly root: HTMLElement, private map: MapDefinition, private readonly heroes: readonly HeroDefinition[], private readonly host: WorldHost,
    private eliteArt: Readonly<Record<string, string>> = {}, skillData?: EncounterDefinition) {
    this.width = map.rows[0]!.length;
    root.innerHTML = `
      <section class="map-view" id="map-viewport" aria-label="แผนที่ ใช้ปุ่มลูกศรหรือแตะช่องที่ไฮไลต์เพื่อเดินทีละช่อง">
        <div class="map-grid" id="map-grid" data-art="${mapArt(map)}" aria-hidden="true" style="--cols:${this.width};--rows:${map.rows.length}">
          <div class="floor-layer">${this.floorCells()}</div>
          <div class="sprite-layer" id="sprite-layer">${this.staticSprites()}<div class="party-token" id="party-token"><span class="token-portrait">${portrait('guardian')}</span></div><div class="pet-follower hidden" id="pet-follower" aria-hidden="true"></div></div>
          <div class="fog-layer" id="fog-layer"></div>
          <div class="beacon-layer" id="beacon-layer" aria-hidden="true"></div>
          <div class="beacon-layer" id="sighting-layer" aria-hidden="true"></div>
          <div class="hint-layer" id="hint-layer"></div>
          <div id="mine-beam-layer" aria-hidden="true"></div>
        </div>
        <div class="map-vignette"></div>
        <div class="world-motes" aria-hidden="true">${Array.from({ length: 6 }, (_, i) => `<i style="left:${12 + i * 15}%;top:${22 + (i * 37) % 60}%;animation-delay:${i * -700}ms"></i>`).join('')}</div>
        <div class="world-fx" id="world-fx" aria-hidden="true"></div>
      </section>
      <div class="world-hud">
        <div class="hud-summary">
        <div class="hud-heading"><div class="hud-location glass-capsule"><span class="location-mark">${icon('map')}</span><div><p class="eyebrow" id="map-name">${map.name}</p><h1 id="zone-name"></h1></div></div>
        <div class="hud-top-right">
          <div id="pet-chip" class="hud-pet glass-capsule" role="status" hidden></div>
          <div id="danger-chip" class="hud-danger glass-capsule" role="status" aria-live="polite"></div>
          <button id="world-info-button" data-world="info" class="hud-info round-glass" aria-haspopup="dialog" aria-controls="world-info" aria-label="ข้อมูลการเดินทางและวิธีเล่น">${icon('info')}</button>
        </div>
        </div>
        <div id="tide-chip" class="hud-tide glass-capsule" role="status" hidden></div>
        <div class="hud-party" id="world-party" aria-label="เลือดและความล้าของทีม"></div>
        <div class="hud-tools">
        <button id="objective-button" data-world="goals" class="hud-objective glass-capsule" aria-haspopup="dialog" aria-controls="world-goals"></button>
        <button id="world-team" data-world="team" class="hud-team glass-capsule" aria-haspopup="dialog" aria-controls="team-dialog">ทีม</button>
        <button id="world-pack" data-world="pack" class="hud-pack glass-capsule" aria-haspopup="dialog" aria-controls="pack-dialog"></button>
        </div>
        </div>
        <p id="world-message" class="hud-event glass-capsule" role="status" aria-live="polite"></p>
        <div class="hud-movement">
          <div class="ghost-dpad" role="group" aria-label="เดินทีละช่อง">
            ${(['up', 'left', 'right', 'down'] as Direction[]).map(d => `<button id="move-${d}" data-world="move" data-dir="${d}" class="dpad-${d}" aria-label="${dirLabel[d]}">${icon(d)}</button>`).join('')}
            <span class="dpad-centre" aria-hidden="true">${icon('footprints')}</span>
          </div>
          <span class="movement-caption">เดินทีละ 1 ช่อง</span>
        </div>
        <div class="hud-action">
          <button id="rest" data-world="interact" class="interact-button"></button>
          <span id="action-caption" class="context-caption"></span>
        </div>
      </div>
      <div id="world-banner" class="world-banner" role="status" hidden></div>
      <dialog id="world-goals" class="world-dialog" aria-labelledby="world-goals-title"><div class="info-header"><h2 id="world-goals-title">เป้าหมายและเควสต์</h2><button data-world="goals-close" class="quiet" aria-label="ปิดเป้าหมาย">${icon('close')}</button></div><div class="info-tabs" role="tablist" aria-label="เป้าหมายและเควสต์"><button id="goals-tab-travel" type="button" role="tab" aria-controls="goals-panel-travel" aria-selected="true" tabindex="0">เป้าหมาย</button><button id="goals-tab-quests" type="button" role="tab" aria-controls="goals-panel-quests" aria-selected="false" tabindex="-1">เควสต์</button></div><div class="info-content"><section id="goals-panel-travel" role="tabpanel" aria-labelledby="goals-tab-travel" tabindex="0"><div id="world-goals-content"></div></section><section id="goals-panel-quests" role="tabpanel" aria-labelledby="goals-tab-quests" tabindex="0" hidden><div id="world-quests-content"></div></section></div></dialog>
      <dialog id="camp-dialog" class="world-dialog" aria-labelledby="camp-title"><div class="info-header"><h2 id="camp-title">${icon('camp')} แคมป์พักแรม</h2><button data-world="camp-close" class="quiet" aria-label="ปิดแคมป์">${icon('close')}</button></div><div class="info-content" id="camp-content"></div></dialog>
      <dialog id="team-dialog" class="world-dialog" aria-labelledby="map-team-title"><div class="info-header"><h2 id="map-team-title">${icon('flag')} ทีม</h2><button data-world="team-close" class="quiet" aria-label="ปิดทีม">${icon('close')}</button></div><div class="info-content" id="map-team-content"></div></dialog>
      <dialog id="pack-dialog" class="world-dialog" aria-labelledby="pack-title"><div class="info-header"><h2 id="pack-title">${icon('pack')} กระเป๋า</h2><button data-world="pack-close" class="quiet" aria-label="ปิดกระเป๋า">${icon('close')}</button></div><div class="info-content" id="pack-content"></div></dialog>
      <dialog id="draft-dialog" class="world-dialog draft-dialog" aria-labelledby="draft-title"><div class="info-header"><h2 id="draft-title">${icon('gold')} รับสมัครทหารรับจ้าง</h2></div><div class="info-content" id="draft-content"></div></dialog>
      <dialog id="event-dialog" class="world-dialog" aria-labelledby="event-title"><div class="info-header"><h2 id="event-title"></h2><button data-world="event-close" class="quiet" aria-label="ปิดและเดินต่อ">${icon('close')}</button></div><div class="info-content" id="event-content"></div></dialog>
      <dialog id="world-info" class="world-dialog" aria-labelledby="world-info-title"><div class="info-header"><h2 id="world-info-title">ข้อมูลการเดินทาง</h2><button data-world="info-close" class="quiet" aria-label="ปิดข้อมูล">${icon('close')}</button></div>${infoTabs('world',false,false,true)}<div class="info-content"><section id="world-panel-settings" role="tabpanel" aria-labelledby="world-tab-settings" hidden><section class="battle-sound"><h3>เพลงและเสียงเอฟเฟกต์</h3><div id="world-sfx-controls"></div></section></section><section id="world-panel-loot" role="tabpanel" aria-labelledby="world-tab-loot" hidden><div id="world-loot-content"></div></section><section id="world-panel-guide" role="tabpanel" aria-labelledby="world-tab-guide"><div id="world-info-content"></div></section></div></dialog>`;
    if(skillData) this.characters = new CharacterPanel(root,map,heroes,skillData,{
      model:()=>this.characterModel(),
      preview:(id,key)=>{const s=this.view?.state,match=/^(found|spare):(\d+)$/.exec(key);if(!s||!match)return;const out=wear(s,map,()=>({...skillData,heroes}),id,match[1] as BagList,Number(match[2]));return out.event.type==='equipped'?this.characterModel(out.state):undefined;},
      previewPlan:plan=>{if(!this.view)return;const out=applyRunEquipment(this.view.state,map,()=>({...skillData,heroes}),plan);return out.event.type==='equipped'?this.characterModel(out.state):undefined;},
      wear:(id,key)=>{const match=/^(found|spare):(\d+)$/.exec(key);if(match)this.host.wear(id,match[1] as BagList,Number(match[2]));},
      takeOff:(id,slot)=>this.host.takeOff(id,slot),talent:(id,node)=>this.host.talent(id,node),loadout:(id,a)=>this.host.loadout(id,a),applyPlan:plan=>this.host.autoEquip(plan),
      restore:id=>{if(id==='pack-dialog')this.renderPack();else if(id==='camp-dialog')this.renderCamp();else if(id==='team-dialog')this.renderTeam();},
    },'',this.inventoryFilters);
    root.addEventListener('change',event=>{const control=event.target as HTMLInputElement|HTMLSelectElement;if(control.closest('.character-dialog')||!control.dataset.gearFilter||root.hidden||root.closest('[inert]')||Array.from(root.querySelectorAll('dialog[open]')).some(d=>!d.contains(control)))return;changeGearFilter(this.inventoryFilters,control);this.renderPack();root.querySelector<HTMLElement>('#'+control.id)?.focus();});
    // The recruitment must be finished: Escape does not close it.
    root.querySelector('#draft-dialog')!.addEventListener('cancel', e => e.preventDefault());
    for (const [id, trigger] of [['world-info', 'world-info-button'], ['world-goals', 'objective-button'], ['pack-dialog', 'world-pack'], ['team-dialog', 'world-team'], ['camp-dialog', 'rest'], ['event-dialog', 'rest']]) {
      root.querySelector(`#${id}`)!.addEventListener('close', () => {
        if (root.querySelector('dialog[open]')) return;
        if (!root.hidden && !root.closest('[inert]')) root.querySelector<HTMLElement>(`#${trigger}`)?.focus({ preventScroll: true });
      });
    }
    root.addEventListener('click', e => {
      if (root.hidden || root.closest('[inert]')) return;
      const el = e.target as HTMLElement;
      const activeDialog=root.querySelector('dialog[open]');if(activeDialog&&!activeDialog.contains(el))return;
      if(el.closest('[data-gear-reset]')){Object.assign(this.inventoryFilters,newGearFilters());this.renderPack();this.root.querySelector<HTMLElement>('#pack-gear-filter-set')?.focus();return;}
      const button = el.closest<HTMLButtonElement>('button[data-world]');
      if (button && !button.disabled) {
        const modal = root.querySelector('dialog[open]');
        if (modal && !modal.contains(button)) return;
        const dialog = (id: string) => root.querySelector<HTMLDialogElement>(id)!;
        switch (button.dataset.world) {
          case 'character-open': this.openCharacter(button.dataset.hero!, (button.dataset.tab as CharacterTab) ?? 'overview', button); break;
          case 'move': this.input(button.dataset.dir as Direction); break;
          case 'interact': this.interact(); break;
          case 'camp-rest': if (!this.view?.locked) this.host.rest(); break;
          case 'camp-revive': if (!this.view?.locked && button.dataset.hero) this.host.revive(button.dataset.hero); break;
          case 'camp-close': dialog('#camp-dialog').close(); break;
          case 'travel': this.host.travel({ x: Number(button.dataset.x), y: Number(button.dataset.y) }); break;
          case 'camp-tab': this.campTab = button.dataset.tab as WorldUI['campTab']; this.picked = undefined; this.lanePick = undefined; this.confirmWithdraw = false; this.renderCamp(); this.root.querySelector<HTMLElement>(`#camp-tab-${this.campTab}`)?.focus(); break;
          case 'preset': if (!this.view?.locked) { const slot = Number(button.dataset.slot); this.picked = undefined; this.lanePick = undefined; this.host.preset(slot); this.root.querySelector<HTMLElement>(`#${this.teamPrefix()}-preset-${slot}`)?.focus(); } break;
          case 'team-pick': this.pickMember(button.dataset.hero, button.dataset.side as 'deployed' | 'reserve'); break;
          case 'lane-pick': case 'lane-cell': this.pickLane(button.dataset.hero, button.dataset.lane as Lane); break;
          case 'wait-tide': if (!this.view?.locked) this.host.waitTide(); break;
          case 'withdraw': if (this.view?.locked) break;
            if (!this.confirmWithdraw) { this.confirmWithdraw = true; this.renderCamp(); this.root.querySelector<HTMLElement>('#withdraw')?.focus(); break; }
            this.confirmWithdraw = false; dialog('#camp-dialog').close(); this.host.withdraw(); break;
          case 'team': this.picked = undefined; this.lanePick = undefined; this.renderTeam(); dialog('#team-dialog').showModal(); break;
          case 'team-close': dialog('#team-dialog').close(); break;
          case 'pack': this.bagTab = 'items'; this.picked = undefined; this.lanePick = undefined; this.potionPick = undefined; this.renderPack(); dialog('#pack-dialog').showModal(); break;
          case 'bag-tab': this.bagTab = button.dataset.tab as WorldUI['bagTab']; this.picked = undefined; this.lanePick = undefined; this.potionPick = undefined; this.renderPack(); this.root.querySelector<HTMLElement>(`#bag-tab-${this.bagTab}`)?.focus(); break;
          case 'inventory-pick': this.inventoryPick=button.dataset.key;this.renderPack();this.root.querySelector<HTMLElement>('#inventory-hero-'+rosterIds(this.view!.state).find(id=>{const i=runEquipment(this.view!.state).find(e=>e.key===this.inventoryPick)?.item;return i&&(i.slot!=='weapon'||i.hero===id);}))?.focus();break;
          case 'inventory-character': this.openCharacter(button.dataset.hero!,'gear',button,button.dataset.key);break;
          case 'bag-member': this.openCharacter(button.dataset.hero!, 'gear', button); break;
          case 'bag-gear-of': this.openCharacter(button.dataset.hero!, 'gear', button); break;
          case 'pack-close': case 'pack-explore': dialog('#pack-dialog').close(); break;
          case 'potion': if (!this.view?.locked) {
            const potion = button.dataset.potion as PotionId;
            // A salve first asks who drinks it.
            if ((potion === 'salve' || potion === 'calm') && !button.dataset.hero) { this.potionPick = this.potionPick === potion ? undefined : potion; this.renderPack(); this.root.querySelector<HTMLElement>(`#potion-${potion}`)?.focus(); break; }
            this.potionPick = undefined; this.host.usePotion(potion, button.dataset.hero); this.renderPack(); this.root.querySelector<HTMLElement>(`#potion-${potion}`)?.focus();
          } break;
          case 'event-close': dialog('#event-dialog').close(); break;
          case 'draft-pick': if (!this.view?.locked) this.host.draft(Number(button.dataset.index)); break;
          case 'fate-pull': this.fatePulled = button.dataset.key; this.openDraft(); break;
          case 'event-choice': if (!this.view?.locked) { const choice = button.dataset.choice as EventChoice; this.host.chooseEvent(choice); this.root.querySelector<HTMLElement>(`#event-${choice}`)?.focus(); } break;
          case 'info': this.renderInfo(); dialog('#world-info').showModal(); break;
          case 'info-close': dialog('#world-info').close(); break;
          case 'goals': this.renderGoals(); dialog('#world-goals').showModal(); break;
          case 'goals-close': dialog('#world-goals').close(); break;
        }
        return;
      }
      const hint = el.closest<HTMLElement>('.step-hint');
      if (hint?.dataset.dir) this.input(hint.dataset.dir as Direction);
    });
    document.addEventListener('keydown', e => {
      const codeDirections: Record<string, Direction> = { KeyW: 'up', KeyA: 'left', KeyS: 'down', KeyD: 'right' };
      const dir = codeDirections[e.code] ?? keyDirections[e.key];
      if (!dir || shortcutBlocked(e, true) || root.hidden || document.querySelector('dialog[open], .story-view:not([hidden]), .summary-view:not([hidden])')) return;
      e.preventDefault();
      const now = performance.now(); if (now - this.lastKey < 120) return; this.lastKey = now;
      this.input(dir);
    });
    new ResizeObserver(() => this.layout()).observe(root.querySelector('#map-viewport')!);
  }

  // The lower-right action is contextual: a camp or the entrance opens the muster sheet,
  // an unopened chest opens.
  private interact(): void {
    const s = this.view?.state; if (!s || this.view!.locked) return;
    if (atMuster(s, this.map)) {
      // Open on the team tab when the deployed party cannot walk on (and always at the entrance).
      this.campTab = atCamp(s, this.map) && s.roster.deployed.some(id => s.hp[id]! > 0) ? 'care' : 'team'; this.picked = undefined; this.lanePick = undefined; this.confirmWithdraw = false;
      this.renderCamp(); this.root.querySelector<HTMLDialogElement>('#camp-dialog')!.showModal();
    }
    else if (canOpenChest(s, this.map)) this.host.openChest();
    else if (pendingEvent(s, this.map)) this.openEvent();
    else if (trappedByTide(s, this.map)) this.host.waitTide();
    else { const action = mineActionAt(s, this.map); if (action) this.host.mine(action); }
  }
  // Starter recruitment (owner 2026-10-23): a modal choice that cannot be dismissed; each pick joins the party at once.
  // The first fate weave this dialog has revealed (`<pick>:<hero>`), so a redraw keeps the card shown.
  private fatePulled: string | undefined;
  openDraft(): void {
    const dialog = this.root.querySelector<HTMLDialogElement>('#draft-dialog')!; const s = this.view?.state; if (!s?.draft) return;
    const n = this.map.draft!.picks - s.draft.left + 1;
    // OD-59 (owner 2026-11-22): the first fate weave replaces the choice — one guaranteed support, then one attacker.
    if (this.map.draft!.fate && !s.draft.legacy && s.draft.offers.length === 1) {
      const id = s.draft.offers[0]!, t = heroText[id]!, support = this.map.draft!.support.includes(id), role = support ? 'สายสนับสนุน' : 'สายโจมตี';
      this.root.querySelector('#draft-title')!.innerHTML = `${icon('reroll')} ทอชะตาครั้งแรก ${n}/${this.map.draft!.picks}`;
      // Owner 2026-11-22: the player presses to weave (the offer is already fixed; the press only plays the reveal).
      const key = `${n}:${id}`, pulled = this.fatePulled === key;
      // Owner 2026-11-22: one short line; the details behind the ! button.
      const info = infoButton('fate-info', 'เกี่ยวกับทอชะตาครั้งแรก', `<p>ทอชะตาครั้งแรก 2 ครั้ง: ครั้งแรกได้<b>สายสนับสนุน</b> ครั้งที่สองได้<b>สายโจมตี</b> แน่นอน</p><p>ฟรี ไม่ใช้ตั๋ว ไม่ให้แต้ม ไม่นับในอัตราของตู้</p><p>จบแผนที่นี้แล้วแท่นทอชะตาที่ค่ายจะเปิด พร้อมตั๋ว 10 ใบ</p>`);
      const line = (body: string) => `<div class="fate-line"><p class="event-scene">${body}</p>${info}</div>`;
      const after = pulled ? `<div class="fate-after" style="--t0:${fateRevealMs(this.map)}ms">${line(`<b>${t.name}</b> · ${t.role} · ${role}`)}
        <button id="draft-0" data-world="draft-pick" data-index="0" class="primary" aria-label="รับ${t.name}เข้าทีม">รับ${t.name}เข้าทีม</button></div>`
        : `${line(`ครั้งนี้ได้<b>${role}</b>แน่นอน · ฟรี`)}<button id="draft-pull" data-world="fate-pull" data-key="${key}" class="primary">${icon('reroll')} ทอชะตา</button>`;
      // The art fills the dialog (it was drawn for the whole 390×844 screen); the text and buttons sit on its floor.
      this.root.querySelector('#draft-content')!.innerHTML = fateWeave(id, this.map, role, pulled, after);
      if (!dialog.open) dialog.showModal();
      this.root.querySelector<HTMLElement>(pulled ? '#draft-0' : '#draft-pull')?.focus();
      return;
    }
    this.root.querySelector('#draft-title')!.innerHTML = `${icon('gold')} รับสมัครทหารรับจ้าง`;
    const cards = s.draft.offers.map((id, i) => { const h = this.heroes.find(x => x.id === id)!; const t = heroText[id]!;
      return `<li><div class="hire-open">${heroArt(id)}<span>${starRow(1, this.map.company.maxStars)}<b>${t.name}</b><small>${t.role} · ${h.lane === 'front' ? 'แนวหน้า' : 'แนวหลัง'} · ${t.help}</small><small class="hire-status">HP ${h.maxHp} · SPD ${h.speed}</small></span></div>
        <button id="draft-${i}" data-world="draft-pick" data-index="${i}" class="secondary" aria-label="รับ${t.name}เข้าทีม">รับเข้าทีม</button></li>`; }).join('');
    this.root.querySelector('#draft-content')!.innerHTML = `<p class="event-scene">ทหารรับจ้างที่หนีภัยจากป้อมอื่นมาขอเข้าร่วมค่าย · เลือกคนที่ ${n} จาก ${this.map.draft!.picks}</p><ul class="hire-list hire-board draft-board">${cards}</ul>`;
    if (!dialog.open) dialog.showModal();
    this.root.querySelector<HTMLElement>('#draft-0')?.focus();
  }
  closeDraft(): void { const d = this.root.querySelector<HTMLDialogElement>('#draft-dialog')!; if (d.open) d.close(); }
  // Map events (3A): the dialog opens when the team steps onto one and from the action button while standing on it.
  openEvent(): void {
    const dialog = this.root.querySelector<HTMLDialogElement>('#event-dialog')!;
    if (!this.view || !pendingEvent(this.view.state, this.map)) return;
    this.renderEvent(); if (!dialog.open) dialog.showModal();
  }
  private renderEvent(): void {
    const s = this.view!.state; const ev = pendingEvent(s, this.map)!; const text = eventText[ev.kind]; const r = this.map.eventRules;
    this.root.querySelector('#event-title')!.innerHTML = `${icon(text.icon)} ${text.name}`;
    const rows = eventChoices[ev.kind].map(choice => {
      const reason = this.view!.locked ? 'busy' : eventChoiceReason(s, this.map, choice); const t = choiceText(choice, r);
      const help = choice === 'fight' ? (ev.kind === 'bandits' ? `สู้กับโจรที่แข็งกว่าโซนนี้ ${r.banditLevelBonus} เลเวล · ชนะแล้วได้อุปกรณ์แน่นอน` : `ชนะแล้วได้ฝุ่นดาว ${r.riftDust}`) : t.help;
      return `<li><div><b>${t.label}</b>${help ? `<small>${help}</small>` : ''}</div><button id="event-${choice}" data-world="event-choice" data-choice="${choice}" class="${choice === 'fight' ? 'primary' : 'secondary'}"${reason ? ' disabled' : ''}>${reason ? eventReasonText[reason] ?? '' : t.label}</button></li>`;
    }).join('');
    this.root.querySelector('#event-content')!.innerHTML = `<p class="event-scene">${text.scene}</p><ul class="event-choices">${rows}</ul>
      <p class="world-stats">${ev.kind === 'ore-merchant' ? `มีแร่ดาว ${s.resources.ore} · ทอง ${s.resources.gold} · ขายแล้ว ${s.sold ?? 0}/${r.oreTrade.limit} · พ่อค้ารอตรงนี้ตลอดรอบ` : ev.kind === 'merchant' ? `มีแร่ดาว ${s.resources.ore} · พ่อค้ารอตรงนี้ตลอดรอบ` : 'ปิดหน้าต่างเพื่อเดินต่อ กลับมาตัดสินใจทีหลังได้'}</p>`;
  }
  // Tap a member, then a member or an empty slot on the other side to swap or move.
  private pickMember(id: string | undefined, side: 'deployed' | 'reserve'): void {
    const s = this.view?.state; if (!s || this.view!.locked) return;
    const pickedSide = this.picked && (s.roster.deployed.includes(this.picked) ? 'deployed' : 'reserve');
    if (!this.picked || pickedSide === side) { this.picked = id && id !== this.picked ? id : undefined; this.renderTeamSurface(); this.focusTeam(this.picked ?? id); return; }
    const from = this.picked; this.picked = undefined;
    if (id) this.host.swap(from, id); else this.host.moveMember(from);
    this.focusTeam(from);
  }
  // Formation grid: tap a member, then an empty cell or a member of the other column.
  private pickLane(id: string | undefined, lane: Lane): void {
    const s = this.view?.state; if (!s || this.view!.locked || !canManage(s)) return;
    // A reserve member picked on the team row goes straight into the grid: onto a member (swap places) or an empty
    // cell (deploy into that column, if the party has room).
    if (this.picked && s.roster.reserve.includes(this.picked)) {
      const from = this.picked; this.picked = undefined; this.lanePick = undefined;
      if (id) this.host.swap(from, id); else { this.host.moveMember(from); if (this.view?.state.roster.deployed.includes(from)) this.host.lane(from, lane); }
      this.focusTeam(from); return;
    }
    const tap = formationTap(this.lanePick, this.lanes(s), id, lane); this.lanePick = tap.picked;
    if (tap.move) this.host.lane(tap.move.id, tap.move.lane, tap.move.other); else this.renderTeamSurface();
    const focus = tap.move?.id ?? tap.picked ?? id;
    if (focus) this.root.querySelector<HTMLElement>(`#${this.teamPrefix()}-lane-${focus}`)?.focus();
  }
  private recommended = (id: string): Lane => this.heroes.find(h => h.id === id)?.lane ?? 'front';
  private lanes(s: ExpeditionState): Record<string, Lane> { return formation(s.roster, this.recommended); }
  private focusTeam(id: string | undefined): void { if (id) this.root.querySelector<HTMLElement>(`#${this.teamPrefix()}-${id}`)?.focus(); }
  private teamPrefix(): string { return this.root.querySelector<HTMLDialogElement>('#team-dialog')!.open ? 'map-team' : 'team'; }
  private renderTeamSurface(): void { if (this.teamPrefix() === 'map-team') this.renderTeam(); else this.renderCamp(); }
  private renderTeam(): void { const s = this.view?.state; if (s) this.root.querySelector('#map-team-content')!.innerHTML = this.campTeam(s, 'map-team'); }
  private bagOpen(): boolean { return this.root.querySelector<HTMLDialogElement>('#pack-dialog')!.open; }
  private openCharacter(id: string, tab: CharacterTab, trigger: HTMLButtonElement, key?: string): void { this.characters?.openFor(id,tab,trigger,key); }
  private characterModel(state = this.view?.state): CharacterModel | undefined {
    return state ? { state, source:state, ids:rosterIds(state), entries:runEquipment(state), available:!this.view?.locked&&canManage(state), camp:false } : undefined;
  }
  private input(dir: Direction): void { if (this.view && !this.view.locked && !this.view.state.completed && !this.root.hidden && !this.root.querySelector('dialog[open]')) this.host.move(dir); }

  // Chapters: the shell shows the run's map. A new board redraws the floor, props and gates; fog and hints follow on render.
  setMap(map: MapDefinition, eliteArt: Readonly<Record<string, string>> = {}): void {
    if (map.id === this.map.id) return;
    this.map = map; this.eliteArt = eliteArt; this.width = map.rows[0]!.length; this.previous = undefined;
    const grid = this.root.querySelector<HTMLElement>('#map-grid')!;
    grid.style.setProperty('--cols', String(this.width)); grid.dataset.art = mapArt(map); grid.style.setProperty('--rows', String(map.rows.length));
    grid.querySelector('.floor-layer')!.innerHTML = this.floorCells();
    const token = this.root.querySelector('#party-token')!;
    const sprites = this.root.querySelector('#sprite-layer')!; const pet = this.root.querySelector('#pet-follower')!; sprites.innerHTML = this.staticSprites(); sprites.append(token, pet); this.petTile = undefined;
    this.root.querySelector('#fog-layer')!.innerHTML = ''; this.fogCells = []; setHtml(this.root.querySelector('#hint-layer')!, '');
    setHtml(this.root.querySelector('#beacon-layer')!, '');
    setHtml(this.root.querySelector('#mine-beam-layer')!, '');
    this.root.querySelector('#map-name')!.textContent = map.name;
  }
  // Lake water tiles carry their high-tide and causeway frames; the CSS swaps by `data-tide` and `.causeway` (the base frame is low tide).
  private waterVars(x: number, y: number): string {
    const h = tileFrame(this.map, lakeHighFrame(this.map, { x, y })); const c = tileFrame(this.map, 'causeway');
    return `;--hx:${h.x / SOURCE_TILE};--hy:${h.y / SOURCE_TILE};--cx:${c.x / SOURCE_TILE};--cy:${c.y / SOURCE_TILE}`;
  }
  private floorCells(): string {
    let html = '';
    for (let y = 0; y < this.map.rows.length; y++) for (let x = 0; x < this.width; x++) {
      const frame = tileFrame(this.map, floorFrame(this.map, { x, y }));
      const water = waterAt(this.map, { x, y });
      html += `<div class="tile t-${tileAt(this.map, { x, y })!.kind}${water ? ` water ${water}` : ''}"${water ? ` data-cell="${x},${y}"` : ''} style="--x:${x};--y:${y};--fx:${frame.x / SOURCE_TILE};--fy:${frame.y / SOURCE_TILE}${water ? this.waterVars(x, y) : ''}"></div>`;
      const rail = railAt(this.map, { x, y });
      if (rail) { const r = mineRails[rail]!; html += `<div class="rail" style="--x:${x};--y:${y};--rx:${r.x / SOURCE_TILE};--ry:${r.y / SOURCE_TILE}"></div>`; }
    }
    return html;
  }
  // Decor and landmarks are built once; visibility follows fog and variants follow flags.
  private staticSprites(): string {
    let html = '';
    for (let y = 0; y < this.map.rows.length; y++) for (let x = 0; x < this.width; x++) {
      const prop = decorAt(this.map, { x, y });
      if (prop) html += `<span class="decor sprite" data-cell="${x},${y}" style="--x:${x};--y:${y};--fx:${prop.x / SOURCE_TILE};--fy:${prop.y / SOURCE_TILE};z-index:${y * 3 + 1}"></span>`;
      const chest = chestAt(this.map, { x, y });
      if (chest) html += `<span class="chest sprite" data-cell="${x},${y}" data-chest="${chest.id}" data-tier="${chest.tier}" style="--x:${x};--y:${y};z-index:${y * 3 + 1}"></span>`;
      const kind = tileAt(this.map, { x, y })!.kind;
      const elite = this.map.elites.find(e => e.x === x && e.y === y);
      if (elite) html += `<span class="elite-unit sprite" data-cell="${x},${y}" data-elite="${elite.id}" data-forced="${elite.forced}"${elite.mini ? ' data-mini="true"' : ''} style="--x:${x};--y:${y};z-index:${y * 3 + 1}">${this.eliteArt[elite.id] ? portrait(this.eliteArt[elite.id]!) : ''}${elite.forced ? '' : `<em class="elite-reward">${icon(elite.mini ? 'boss' : 'chest')}</em>`}</span>`;
      const event = this.map.events.find(e => e.x === x && e.y === y);
      if (event) html += `<span class="event-mark sprite" data-cell="${x},${y}" data-event="${event.id}" data-kind="${event.kind}" style="--x:${x};--y:${y};z-index:${y * 3 + 1}"><b class="map-prop"></b><i>!</i></span>`;
      html += this.puzzleSprites(x, y);
      // Map 5 interactions (ART-WORLD-MINE-PROPS-001): one painted prop per site; renderPuzzles() picks its frame from state.
      const mine = this.map.mine;
      if (mine) {
        const at = (p: Point) => p.x === x && p.y === y;
        const prop = (kind: string, index = 0) => { html += `<span class="sprite mine-prop" data-cell="${x},${y}" data-mine="${kind}" data-index="${index}" aria-hidden="true" style="--x:${x};--y:${y};z-index:${y * 3 + 1}"></span>`; };
        mine.workers.forEach((w, i) => { if (at(w)) prop('worker', i); });
        RESCUED_SLOTS.forEach((d, i) => { if (i < mine.workers.length && at({ x: mine.rescueCamp.x + d.x, y: mine.rescueCamp.y + d.y })) prop('rescued', i); });
        if (mine.crystals.some(at)) prop('crystal');
        mine.cart.switches.forEach((sw, i) => { if (at(sw.lever)) prop('lever', i); });
        if (at(mine.cart.start)) prop('cart');
        mine.beam.crystals.forEach((c, i) => { if (at(c)) prop('beam', i); });
      }
      if (['camp', 'start', 'goal', 'boss'].includes(kind)) {
        const boss = kind === 'boss' ? `<span class="boss-unit" style="background-image:url('${unitsUrl('units')}')"></span>` : '';
        html += `<span class="landmark sprite" data-cell="${x},${y}" data-kind="${kind}" style="--x:${x};--y:${y};z-index:${y * 3 + 1}">${boss}</span>`;
      }
    }
    return html;
  }

  // 3C puzzle pieces, built once; renderPuzzles() updates them from the committed state.
  private puzzleSprites(x: number, y: number): string {
    const P = this.map.puzzles; const at = (q: Point) => q.x === x && q.y === y; const pos = `style="--x:${x};--y:${y};z-index:${y * 3 + 1}"`;
    const opening = () => { const f = tileFrame(this.map, openingFrame(this.map, { x, y })); return `--fx:${f.x / SOURCE_TILE};--fy:${f.y / SOURCE_TILE}`; };
    let html = '';
    for (const r of P.runes) {
      const i = r.stones.findIndex(at);
      if (i >= 0) html += `<span class="rune-stone sprite" data-cell="${x},${y}" data-rune="${r.id}" data-index="${i}" data-glyph="${r.stones[i]!.glyph}" aria-hidden="true" ${pos}></span>`;
      if (at(r.door)) html += `<span class="puzzle-door sprite" data-cell="${x},${y}" data-door="${r.id}" data-kind="runes" style="--x:${x};--y:${y};z-index:${y * 3 + 1};${opening()}">${(this.map.tide ? [...r.stones].reverse() : r.stones).map((s, n) => `<i class="door-glyph${this.map.tide ? ' mirrored' : ''}" data-glyph="${s.glyph}" style="--n:${n}"></i>`).join('')}</span>`;
    }
    for (const l of P.levers) {
      const i = l.levers.findIndex(at);
      if (i >= 0) html += `<span class="lever sprite" data-cell="${x},${y}" data-lever="${l.id}:${i}" ${pos}><i></i></span>`;
      if (at(l.door)) html += `<span class="puzzle-door sprite" data-cell="${x},${y}" data-door="${l.id}" data-kind="levers" style="--x:${x};--y:${y};z-index:${y * 3 + 1};${opening()}"></span>`;
    }
    for (const b of P.boulders) {
      if (at(b.pit)) html += `<span class="pit sprite" data-cell="${x},${y}" data-pit="${b.id}" ${pos}></span>`;
      if (at(b.at)) html += `<span class="boulder sprite" data-cell="${x},${y}" data-boulder="${b.id}" ${pos}></span>`;
    }
    const mine = this.map.mine;
    const mineDoor = mine && (at(mine.cart.wall) ? mine.cart.id : at(mine.beam.door) ? mine.beam.id : undefined);
    if (mineDoor) html += `<span class="puzzle-door sprite" data-cell="${x},${y}" data-door="${mineDoor}" data-kind="levers" style="--x:${x};--y:${y};z-index:${y * 3 + 1};${opening()}"></span>`;
    const sec = P.secrets.find(at);
    if (sec) html += `<span class="secret-wall sprite" data-cell="${x},${y}" data-secret="${sec.id}" style="--x:${x};--y:${y};z-index:${y * 3 + 1};${opening()}"></span>`;
    // 3D: a glowing herb for the herbalist's side quest (picked once per run).
    // Map 4: moon lanterns (lit once per run) and lost notes (picked up once per run).
    const lantern = this.map.lanterns?.find(at);
    if (lantern) html += `<span class="lantern sprite" data-cell="${x},${y}" data-lantern="${lantern.id}" ${pos}><i></i></span>`;
    const note = this.map.notes?.find(at);
    if (note) html += `<span class="lost-note sprite" data-cell="${x},${y}" data-note="${note.id}" ${pos}><i></i></span>`;
    const herb = this.map.herbs.find(at);
    if (herb) html += `<span class="herb sprite" data-cell="${x},${y}" data-herb="${herb.id}" ${pos}><i class="map-prop herb-glow"></i><b class="map-prop"></b></span>`;
    return html;
  }
  private renderPuzzles(s: ExpeditionState): void {
    this.root.querySelectorAll<HTMLElement>('.rune-stone').forEach(el => {
      const id = el.dataset.rune!; el.classList.toggle('lit', s.solved.includes(id) || Number(el.dataset.index) < (s.runes[id] ?? 0));
    });
    this.root.querySelectorAll<HTMLElement>('.puzzle-door').forEach(el => el.classList.toggle('open', s.solved.includes(el.dataset.door!)));
    this.root.querySelectorAll<HTMLElement>('.lever').forEach(el => el.classList.toggle('pulled', s.levers.includes(el.dataset.lever!) || s.solved.includes(el.dataset.lever!.split(':')[0]!)));
    this.root.querySelectorAll<HTMLElement>('.pit').forEach(el => { el.classList.toggle('filled', s.solved.includes(el.dataset.pit!)); });
    this.root.querySelectorAll<HTMLElement>('.boulder').forEach(el => {
      const at = boulderPosition(s, this.map, el.dataset.boulder!); el.classList.toggle('gone', !at); if (!at) return;
      el.style.setProperty('--x', String(at.x)); el.style.setProperty('--y', String(at.y)); el.style.zIndex = String(at.y * 3 + 1); el.dataset.cell = `${at.x},${at.y}`;
      el.hidden = !isRevealed(s, this.map, at);
    });
    this.root.querySelectorAll<HTMLElement>('.secret-wall').forEach(el => el.classList.toggle('found', s.secrets.includes(el.dataset.secret!)));
    this.root.querySelectorAll<HTMLElement>('.herb').forEach(el => el.classList.toggle('picked', s.herbs.includes(el.dataset.herb!)));
    this.root.querySelectorAll<HTMLElement>('.lantern').forEach(el => el.classList.toggle('lit', !!s.lanterns?.includes(el.dataset.lantern!)));
    this.root.querySelectorAll<HTMLElement>('.lost-note').forEach(el => el.classList.toggle('picked', !!s.notes?.includes(el.dataset.note!)));
    const mine = this.map.mine;
    if (mine) this.root.querySelectorAll<HTMLElement>('.mine-prop').forEach(el => {
      const i = Number(el.dataset.index); const worker = mine.workers[i]?.id ?? ''; const rescue = s.mine?.rescue;
      const frame = { worker: rescue?.following.includes(worker) || rescue?.rescued.includes(worker) ? '' : 'worker_wait',
        rescued: rescue?.rescued.includes(worker) ? 'worker_follow' : '', crystal: 'glow_crystal',
        lever: (s.mine?.cart[i] ?? 'siding') === 'main' || s.solved.includes(mine.cart.id) ? 'lever_main' : 'lever_siding',
        cart: s.solved.includes(mine.cart.id) ? '' : 'ore_cart', beam: BEAM_FRAME[s.mine?.beam[i] ?? 'up'] }[el.dataset.mine!] ?? '';
      el.classList.toggle('gone', !frame); if (!frame) return;
      const f = mineDecor[frame]!; el.style.setProperty('--mx', String(f.x / SOURCE_TILE)); el.style.setProperty('--my', String(f.y / SOURCE_TILE));
    });
    // A sunk boulder's channel tile is a dry causeway: no water drawn over it.
    this.root.querySelectorAll<HTMLElement>('.tile.water').forEach(el => { const [x, y] = el.dataset.cell!.split(',').map(Number); el.classList.toggle('causeway', !waterAt(this.map, { x: x!, y: y! }, s.solved)); });
  }

  render(view: WorldView): void {
    const s = view.state; const prev = this.previous;
    this.view = view;
    const tile = tileAt(this.map, s.position)!; const zone = zoneOf(this.map, tile.zoneId);
    // Monster level here (2D-1): shown with the zone, red when the deployed team is 2+ levels below it.
    const base = tile.kind === 'camp' ? undefined : monsterLevelAt(this.map, s.position);
    // Hard mode (A9): monsters fight `hardLevels` higher; the map name carries the mode.
    const level = base === undefined ? undefined : base + (s.hard ? this.map.progression.hardLevels : 0);
    this.root.querySelector('#map-name')!.textContent = `${this.map.name}${s.hard ? ' · ยาก' : ''}`;
    const team = levelOf(this.map, s);
    const danger = level !== undefined && team <= level - 2;
    setHtml(this.root.querySelector('#zone-name')!, `<span class="zone-title">${tile.kind === 'camp' ? 'แคมป์พักแรม' : zone?.name ?? ''}</span>${level !== undefined ? ` <span class="zone-level${danger ? ' danger' : ''}">Lv${level}${danger ? ' · อันตราย' : ''}</span>` : ''}`);
    this.root.querySelector<HTMLElement>('#zone-name')!.title = this.root.querySelector('#zone-name')!.textContent ?? '';
    const zoneKey = tile.kind === 'camp' ? 'camp' : tile.zoneId; if (this.root.dataset.zone !== zoneKey) this.root.dataset.zone = zoneKey;
    this.renderTide(s);
    this.renderMineBeam(s);
    this.renderDanger(encounterChance(s, this.map), prev?.chance);
    this.renderParty(s);
    const all = goals(s, this.map); const done = all.filter(g => g.done).length; const next = all.find(g => !g.done);
    setHtml(this.root.querySelector('#objective-button')!, `<span class="objective-symbol">${icon('goal')}</span><span class="objective-text">${next ? next.label : 'สำเร็จการเดินทาง'}</span><span class="objective-count">${done}/${all.length}</span>${icon('right')}`);
    this.root.querySelector('#objective-button')!.setAttribute('aria-label', `เป้าหมาย ${done} จาก ${all.length} · ${next ? `ถัดไป ${next.label}` : 'สำเร็จแล้ว'} · เปิดเป้าหมายและเควสต์`);
    if (this.root.querySelector<HTMLDialogElement>('#world-goals')!.open) this.renderGoals();
    const message = this.root.querySelector<HTMLElement>('#world-message')!;
    // A new notice pops in as a toast and fades by itself; the text stays for assistive tech.
    if (message.textContent !== view.message) { message.textContent = view.message; replayClass(message, 'toast-live', true); }
    message.hidden = !view.message;
    message.classList.toggle('rest-feedback', view.effect === 'rest');
    message.classList.toggle('loot-feedback', view.effect === 'loot');
    for (const d of ['up', 'down', 'left', 'right'] as Direction[]) this.root.querySelector<HTMLButtonElement>(`#move-${d}`)!.disabled = view.locked || s.completed;
    this.renderAction(s, view.locked);
    this.renderPackButton(s, view.effect === 'loot');
    const eventDialog = this.root.querySelector<HTMLDialogElement>('#event-dialog')!;
    if (eventDialog.open) { if (pendingEvent(s, this.map) && !view.locked) this.renderEvent(); else eventDialog.close(); }
    if (this.bagOpen()) this.renderPack();
    if (this.root.querySelector<HTMLDialogElement>('#team-dialog')!.open) this.renderTeam();
    this.characters?.refresh();
    if (this.root.querySelector<HTMLDialogElement>('#camp-dialog')!.open) { if (atMuster(s, this.map) && !view.locked) this.renderCamp(); else this.root.querySelector<HTMLDialogElement>('#camp-dialog')!.close(); }
    if (this.map.mine || !prev || prev.revealed !== s.revealed) this.renderFog(s);
    this.renderSprites(s, prev);
    this.renderPet(s, prev);
    this.renderPuzzles(s);
    this.renderHints(s, view.locked);
    this.renderBanner(view);
    if (view.effect === 'rest' && !this.reduced.matches) this.sparkle();
    this.previous = { position: { ...s.position }, chance: encounterChance(s, this.map), revealed: s.revealed, boss: s.bossDefeated, done: s.completed };
    this.layout();
  }

  private renderAction(s: ExpeditionState, locked: boolean): void {
    const camp = atCamp(s, this.map); const entrance = !camp && atMuster(s, this.map); const chest = !camp && !entrance && canOpenChest(s, this.map);
    const ev = !camp && !entrance && !chest ? pendingEvent(s, this.map) : undefined;
    const tide = !camp && !entrance && !chest && !ev && trappedByTide(s, this.map);
    const mineAction = !camp && !entrance && !chest && !ev ? mineActionAt(s, this.map) : undefined;
    const available = !locked && (camp || entrance || chest || !!ev || tide || !!mineAction);
    const fallen = rosterIds(s).filter(id => s.hp[id] === 0).length;
    const action = this.root.querySelector<HTMLButtonElement>('#rest')!;
    action.disabled = !available; action.classList.toggle('available', available);
    action.dataset.context = camp ? 'camp' : entrance ? 'entrance' : chest ? 'chest' : ev ? 'event' : tide ? 'tide' : mineAction ? 'mine' : 'none';
    const label = camp ? 'พัก' : entrance ? 'ทางออก' : chest ? 'เปิด' : ev ? 'ดู' : tide ? 'รอน้ำลง' : mineAction ? mineActionText[mineAction].label : 'โต้ตอบ';
    setHtml(action, `${icon(camp || tide ? 'rest' : entrance ? 'flag' : chest ? 'chest' : 'talk')}<span>${label}</span>${available ? '<i class="context-dot"></i>' : ''}`);
    const caption = camp ? (canRest(s, this.map) ? 'พักฟื้นหรือชุบคนที่ล้ม' : fallen ? 'ชุบคนที่ล้มด้วยถ่าน' : `ไฟแคมป์ติดอีก ${this.map.camp.relightWins - (s.restWins ?? 0)} ศึก`) : entrance ? 'จัดทีมหรือถอนตัวกลับค่าย' : chest ? 'เปิดกล่องสมบัติ' : ev ? eventText[ev.kind].name : tide ? 'น้ำขึ้นปิดทางเดิน · รอให้น้ำลง' : mineAction ? mineActionText[mineAction].help : 'ยืนบนแคมป์หรือกล่องสมบัติ';
    action.setAttribute('aria-label', camp ? `แคมป์ · เปิดหน้าต่างพักและชุบ · ${caption}` : entrance ? `ทางเข้าด่าน · ${caption}` : chest ? 'เปิดกล่องสมบัติ' : ev ? `${eventText[ev.kind].name} · เปิดหน้าต่างตัวเลือก` : tide || mineAction ? caption : 'โต้ตอบ · ยังไม่มีจุดให้โต้ตอบ ยืนบนแคมป์หรือกล่องสมบัติ');
    this.root.querySelector('#action-caption')!.textContent = caption;
  }

  private renderPackButton(s: ExpeditionState, gained: boolean): void {
    const pack = this.root.querySelector<HTMLElement>('#world-pack')!;
    setHtml(pack, `<span class="pack-bag">${icon('pack')}</span><span>กระเป๋า</span>`);
    pack.setAttribute('aria-label', `กระเป๋า · ${resourceOrder.map(id => `${resourceText[id].name} ${s.resources[id]}`).join(' · ')} · เปิดดูของและอุปกรณ์`);
    if (gained && !this.reduced.matches) replayClass(pack, 'gain');
  }

  // A salve or calming draught first asks who drinks it (P02 adds the draught).
  private potionPick: 'salve' | 'calm' | undefined;
  // Map potions (2D-5): use buttons with live reasons; a salve lists who can drink it.
  private potionSection(s: ExpeditionState): string {
    const reasons: Record<string, string> = { none: 'ไม่มีแล้ว', full: 'เลือดเต็มทุกคน', active: 'ยังออกฤทธิ์อยู่', busy: 'ใช้ตอนนี้ไม่ได้' };
    const why = (potion: PotionId) => {
      if (s.battle || s.completed) return reasons.busy!;
      if (s.potions[potion] <= 0) return reasons.none!;
      const hurt = rosterIds(s).some(id => s.hp[id]! > 0 && s.hp[id]! < this.hero(id, s).maxHp);
      if (potion === 'calm') return rosterIds(s).some(id => fatigueOf(s, id) > 0) ? '' : 'ไม่มีใครเหนื่อย';
      if (potion !== 'repel' && !hurt) return reasons.full!;
      return potion === 'repel' && s.repel > 0 ? reasons.active! : '';
    };
    const rows = POTION_IDS.map(id => { const reason = why(id);
      return `<li data-potion="${id}">${potionArt(id)}<div><b>${potionText[id].name}</b><small>${potionText[id].help(this.map.potions)}</small></div><strong>${s.potions[id]}</strong>
        <button id="potion-${id}" data-world="potion" data-potion="${id}" class="secondary"${reason ? ' disabled' : ''} aria-expanded="${id === 'salve' || id === 'calm' ? this.potionPick === id : false}">${reason || (this.potionPick === id ? 'เลือกคน' : 'ใช้')}</button></li>`; }).join('');
    const pick = this.potionPick;
    const targets = pick === 'salve' ? rosterIds(s).filter(id => s.hp[id]! > 0 && s.hp[id]! < this.hero(id, s).maxHp)
      .map(id => `<button id="salve-${id}" data-world="potion" data-potion="salve" data-hero="${id}" class="secondary salve-target">${portrait(id)}<span>${heroText[id]!.name}<small>${s.hp[id]}/${this.hero(id, s).maxHp}</small></span></button>`).join('')
      : pick === 'calm' ? rosterIds(s).filter(id => fatigueOf(s, id) > 0)
      .map(id => `<button id="calm-${id}" data-world="potion" data-potion="calm" data-hero="${id}" class="secondary salve-target">${portrait(id)}<span>${heroText[id]!.name}<small>ล้า ${fatigueOf(s, id)}</small></span></button>`).join('') : '';
    return `<h3 class="pack-gear-title">${icon('potionSalve')} ยา <small>พกได้อย่างละ ${this.map.potions.carry} · ใช้บนแผนที่เท่านั้น</small></h3><ul class="pack-potions">${rows}</ul>
      ${targets ? `<div class="salve-targets" role="group" aria-label="เลือกคนดื่ม${pick ? potionText[pick].name : ''}">${targets}</div>` : ''}${s.repel > 0 ? `<p class="world-stats">ยาไล่อสูรเหลือ ${s.repel} ก้าว</p>` : ''}`;
  }
  // Map bag (2026-10-17): items (potions and resources), gear (wear finds and own items) and team (party and details).
  private renderPack(): void {
    const s = this.view?.state; if (!s) return;
    if(this.inventorySource&&this.inventorySource!==s)this.inventoryPick=undefined;this.inventorySource=s;
    const glyph = { items: 'tab-bag', gear: 'tab-gear' } as const;
    const tab = (id: WorldUI['bagTab'], label: string) => `<button id="bag-tab-${id}" data-world="bag-tab" data-tab="${id}" role="tab" aria-selected="${this.bagTab === id}" class="${this.bagTab === id ? 'active' : ''}">${icon(glyph[id])}${label}</button>`;
    const tabs = `<div class="camp-tabs two" role="tablist" aria-label="กระเป๋า">${tab('items', 'ของ')}${tab('gear', `อุปกรณ์${s.found.length ? ` <small>ใหม่ ${s.found.length}</small>` : ''}`)}</div>`;
    this.root.querySelector('#pack-content')!.innerHTML = tabs + (this.bagTab === 'gear' ? this.bagInventory(s) : this.bagItems(s));
  }
  private bagItems(s: ExpeditionState): string {
    const opened = s.openedChests.length;
    return `<div role="tabpanel">${this.potionSection(s)}<ul class="pack-list">${resourceOrder.map(id => `<li data-resource="${id}">${id === 'gold' ? potionArt('gold') : itemArt(id)}<div><b>${resourceText[id].name}</b><small>${resourceText[id].use}</small></div><strong>${s.resources[id]}</strong></li>`).join('')}${s.dust ? `<li data-resource="dust">${potionArt('dust')}<div><b>ฝุ่นดาว</b><small>วัตถุดิบตีอุปกรณ์ · นำกลับค่ายเมื่อจบการเดินทาง</small></div><strong>${s.dust}</strong></li>` : ''}${tomeCount(s.tomes) || s.riftCore ? `<li data-resource="tomes">${lineIcon('tab-skills')}<div><b>ตำราศึก</b><small>${tomeThai(s.tomes, s.riftCore)} · ใช้เพิ่มเลเวลสกิลที่ค่าย</small></div><strong>${tomeCount(s.tomes)}</strong></li>` : ''}</ul>
      ${s.found.length ? `<h3 class="pack-gear-title">${icon('gearBody')} อุปกรณ์ที่เจอ ${s.found.length} ชิ้น</h3><ul class="pack-gear">${s.found.map(i => `<li data-rarity="${i.rarity}">${gearArt(i)}<div><b>${itemName(i)} Lv${i.level}</b><small>${itemLines(this.map.equipment, i).join(' · ')}</small></div></li>`).join('')}</ul><p class="world-stats">เลือกผู้สวมใส่ได้ที่แท็บอุปกรณ์ · ถ้าทีมล้มหมดจะเก็บกลับได้แค่ชิ้นที่ดีที่สุด 1 ชิ้น</p>` : ''}
      <p class="world-stats">เปิดกล่องสมบัติแล้ว ${opened}/${this.map.chests.length} กล่อง · ของตกจากศึกที่ชนะและกล่องสมบัติ</p></div>`;
  }
  private bagInventory(s: ExpeditionState): string {
    const all=runEquipment(s),entries=filteredEquipment(all,this.inventoryFilters),pick=all.find(e=>e.key===this.inventoryPick);
    const picker=pick?'<section class="inventory-pick"><h3>เลือกผู้สวมใส่: '+itemName(pick.item)+'</h3><div class="tree-members">'+rosterIds(s).map(id=>'<button id="inventory-hero-'+id+'" data-world="inventory-character" data-hero="'+id+'" data-key="'+pick.key+'" class="tree-member"'+(pick.item.slot==='weapon'&&pick.item.hero!==id?' disabled':'')+'>'+portrait(id)+'<small>'+heroText[id]!.name+'</small></button>').join('')+'</div></section>':'';
    const rows=entries.map(e=>'<li data-rarity="'+e.item.rarity+'" data-item-key="'+e.key+'">'+gearArt(e.item)+'<div><b>'+itemName(e.item)+' Lv'+e.item.level+'</b><small>'+itemLines(this.map.equipment,e.item).join(' · ')+'</small><small>'+e.label+' · '+itemOwner(e.item)+'</small></div><button id="inventory-'+e.key.replace(':','-')+'" data-world="inventory-pick" data-key="'+e.key+'" class="secondary">ดู/เปรียบเทียบ</button></li>').join('');
    return '<div role="tabpanel"><h3>เปิดหน้าตัวละคร</h3><div class="tree-members">'+rosterIds(s).map(id=>'<button id="bag-member-'+id+'" data-world="character-open" data-hero="'+id+'" data-tab="gear" class="tree-member">'+portrait(id)+'<small>'+heroText[id]!.name+'</small></button>').join('')+'</div>'+picker+'<h3>อุปกรณ์ในกระเป๋า · '+entries.length+'/'+all.length+' ชิ้น</h3>'+gearFilterControls(this.inventoryFilters,'pack-')+(rows?'<ul class="pack-gear inventory-gear">'+rows+'</ul>':gearEmpty(all.length,this.inventoryFilters,'pack-',{action:'<button id="pack-empty-explore" type="button" data-world="pack-explore" class="secondary">'+icon('map')+'สำรวจต่อ</button>'}))+'<p class="camp-note">เลือกชิ้นแล้วเลือกตัวละคร เพื่อเปรียบเทียบในหน้าตัวละครเดียวกัน</p></div>';
  }
  private heroDetail(_s: ExpeditionState, id: string, prefix = 'bag'): string {
    return '<div class="bag-detail character-links"><h3>'+heroText[id]!.name+'</h3>'+Object.entries({overview:'ดูตัวละคร',gear:'อุปกรณ์',skills:'สกิล',talents:'ผังสกิล'}).map(([tab,label])=>'<button id="'+(tab==='gear'?prefix+'-gear-of':prefix+'-character-'+tab)+'" data-world="character-open" data-hero="'+id+'" data-tab="'+tab+'" class="secondary">'+label+'</button>').join('')+'</div>';
  }
  private stars(s: ExpeditionState, id: string): number { return s.members[id]?.stars ?? 1; }
  // Member stats as they fight: the catalog entry scaled by the member's stars.
  private hero(id: string, s = this.view?.state): HeroDefinition { const base = this.heroes.find(h => h.id === id)!; return s ? wounded(starred(base, this.stars(s, id), this.map, levelOf(this.map, s), s.members[id]?.talents, s.members[id]?.gear, s.members[id]), s.members[id]?.wound) : base; }
  private starRow(n: number): string { return starRow(n, this.map.company.maxStars); }
  // Map 4: the water level for the board (root `data-tide`, drives the water tiles) and the HUD chip with the steps left.
  private renderTide(s: ExpeditionState): void {
    const chip = this.root.querySelector<HTMLElement>('#tide-chip')!;
    if (!this.map.tide) {
      delete this.root.dataset.tide;
      if (!this.map.mine) { chip.hidden = true; return; }
      chip.hidden = false;
      const left = mineCrystalStepsLeft({ steps: s.steps, crystalExpiresAt: s.mine?.crystalExpiresAt });
      const following = s.mine?.rescue.following.length ?? 0;
      const text = left ? `แสงพกพา ${left} ก้าว` : `ตะเกียง ${s.lanterns?.length ?? 0}/${this.map.lanterns?.length ?? 0}`;
      const escort = following ? ` · คนงานตามมา ${following} คน` : '';
      setHtml(chip, `${icon('star')}<b>${text}</b><span>${escort}</span>`);
      chip.setAttribute('aria-label', text + escort);
      return;
    }
    const low = lowTide(s, this.map); const left = stepsToTurn(s, this.map); this.root.dataset.tide = low ? 'low' : 'high';
    chip.hidden = false; chip.dataset.tide = low ? 'low' : 'high';
    setHtml(chip, `${icon('rest')}<b>${low ? 'น้ำลง' : 'น้ำขึ้น'}</b><span>${low ? 'ขึ้น' : 'ลง'}ใน ${left} ก้าว${s.boat ? ' · มีเรือ' : ''}</span>`);
    chip.setAttribute('aria-label', `${low ? 'น้ำลง ช่องน้ำตื้นเดินได้' : 'น้ำขึ้น ช่องน้ำตื้นท่วม'} · อีก ${left} ก้าวน้ำจะ${low ? 'ขึ้น' : 'ลง'}${s.boat ? ' · มีเรือข้ามน้ำได้ทุกช่วง' : ''}`);
  }
  private renderMineBeam(s: ExpeditionState): void {
    const mine = this.map.mine;
    if (!mine) return;
    const layer = this.root.querySelector('#mine-beam-layer')!;
    const trace = traceMineBeam(mine.beam, this.map.rows, s.mine?.beam ?? ['up', 'up', 'up']);
    setHtml(layer, trace.tiles.filter(at => isRevealed(s, this.map, at)).map(({ x, y }) =>
      `<i class="mine-beam-cell" style="--x:${x};--y:${y}"></i>`).join(''));
  }
  private renderCamp(): void {
    const s = this.view?.state; if (!s) return;
    const tab = (id: WorldUI['campTab'], label: string) => `<button id="camp-tab-${id}" data-world="camp-tab" data-tab="${id}" role="tab" aria-selected="${this.campTab === id}" class="${this.campTab === id ? 'active' : ''}">${label}</button>`;
    const camp = atCamp(s, this.map); if (!camp) this.campTab = 'team';
    this.root.querySelector('#camp-title')!.innerHTML = `${icon(camp ? 'camp' : 'flag')} ${camp ? 'แคมป์พักแรม' : 'ทางเข้าด่าน'}`;
    const targets = travelTargets(s, this.map); if (!targets.length && this.campTab === 'travel') this.campTab = camp ? 'care' : 'team';
    const tabs = `<div class="camp-tabs ${camp && targets.length ? 'three' : 'two'}" role="tablist" aria-label="แคมป์">${camp ? tab('care', 'พัก/ชุบ') : ''}${tab('team', `ทีม <small>${s.roster.deployed.length}+${s.roster.reserve.length}</small>`)}${targets.length ? tab('travel', 'วาร์ป') : ''}</div>`;
    const leave = `<section class="camp-section withdraw-section"><button id="withdraw" data-world="withdraw" class="danger-button">${this.confirmWithdraw ? 'ยืนยันถอนตัว · กลับค่ายพร้อมของที่เก็บได้' : `${icon('flag')} ถอนตัวกลับค่าย`}</button><p class="camp-note">ของที่เก็บได้ (แร่ดาว ${s.resources.ore} ตรา ${s.resources.shard}) กลับค่ายครบ ถ่านคืนชีพใช้ได้เฉพาะในด่าน</p></section>`;
    const showTabs = camp || targets.length > 0;
    this.root.querySelector('#camp-content')!.innerHTML = (showTabs ? tabs : '') + (this.campTab === 'care' ? this.campCare(s) : this.campTab === 'travel' ? this.campTravel(targets) : this.campTeam(s)) + leave;
  }
  // 4B: free travel to camps reached this run and the entrance (no encounter on the way).
  private campTravel(targets: Point[]): string {
    const name = (p: Point) => tileAt(this.map, p)?.kind === 'start' ? 'ทางเข้าด่าน' : `แคมป์${zoneOf(this.map, tileAt(this.map, p)?.zoneId ?? '')?.name ?? ''}`;
    return `<section class="camp-section"><p class="camp-note">วาร์ปฟรีไปยังแคมป์ที่เคยไปถึงในรอบนี้ ไม่เจอศัตรูระหว่างทาง</p><ul class="travel-list">${targets.map(p => `<li><button id="travel-${p.x}-${p.y}" data-world="travel" data-x="${p.x}" data-y="${p.y}" class="secondary">${icon(tileAt(this.map, p)?.kind === 'start' ? 'flag' : 'camp')}<span>${name(p)}</span></button></li>`).join('')}</ul></section>`;
  }
  private campCare(s: ExpeditionState): string {
    const ready = canRest(s, this.map); const embers = s.resources.ember;
    const tide = this.map.tide && canWaitTide(s, this.map) ? `<section class="camp-section tide-section"><h3>${icon('rest')} รอน้ำ</h3><p>ตอนนี้${lowTide(s, this.map) ? 'น้ำลง' : 'น้ำขึ้น'} · รอที่แคมป์จนน้ำ${lowTide(s, this.map) ? 'ขึ้น' : 'ลง'} (อีก ${stepsToTurn(s, this.map)} ก้าว) โดยไม่ต้องเดิน ไม่เสียอะไร</p><button id="wait-tide" data-world="wait-tide" class="secondary">${icon('rest')} รอให้น้ำ${lowTide(s, this.map) ? 'ขึ้น' : 'ลง'}</button></section>` : '';
    const fallen = rosterIds(s).filter(id => s.hp[id] === 0).map(id => this.hero(id));
    const reviveHp = (max: number) => Math.max(1, Math.ceil(max * this.map.camp.reviveHpPercent / 100));
    return `
      <section class="camp-section" role="tabpanel"><h3>${icon('rest')} พักฟื้น</h3>
        <p>ทุกคนในทีมและตัวสำรองที่ยังยืนอยู่ฟื้นเลือด ${this.map.camp.restHealPercent}% ของเลือดสูงสุด และลดความเหนื่อย ${this.map.camp.fatigue.rest} แต้ม ไฟแคมป์ใช้ได้ 1 ครั้ง แล้วต้องชนะศึก ${this.map.camp.relightWins} ครั้งจึงจุดใหม่ได้ (ใช้ร่วมทุกแคมป์) · ระหว่างนั้นใช้ยาและสลับตัวสำรอง</p>
        <button id="camp-rest" data-world="camp-rest" class="primary"${ready ? '' : ' disabled'}>${ready ? `พักฟื้น +${this.map.camp.restHealPercent}%` : `ไฟแคมป์มอด · ชนะอีก ${this.map.camp.relightWins - (s.restWins ?? 0)} ศึก`}</button></section>
      <section class="camp-section"><h3>${icon('ember')} ชุบชีวิต <span class="camp-embers">ถ่านคืนชีพ ${embers}</span></h3>
        ${fallen.length ? `<ul class="revive-list">${fallen.map(h => { const ok = canRevive(s, this.map, h.id); return `<li>${portrait(h.id)}<span><b>${heroText[h.id]!.name}</b><small>ฟื้นด้วยเลือด ${reviveHp(h.maxHp)}/${h.maxHp}</small></span><button id="camp-revive-${h.id}" data-world="camp-revive" data-hero="${h.id}" class="secondary"${ok ? '' : ' disabled'} aria-label="ชุบ${heroText[h.id]!.name} ใช้ถ่านคืนชีพ 1">${ok ? 'ชุบ · ใช้ 1' : 'ไม่มีถ่าน'}</button></li>`; }).join('')}</ul>`
          : '<p>ไม่มีใครล้ม</p>'}
        <p class="camp-note">ชุบได้ครั้งละ 1 คน ต่อถ่านคืนชีพ 1 ก้อน หาได้จากศึกและกล่องสมบัติ</p></section>${tide}`;
  }
  // Team presets on the map (owner 2026-11-06): saved at the camp, applied here outside battle among the members brought.
  private presetRow(s: ExpeditionState, prefix: string): string {
    const presets = this.view?.presets ?? [];
    const busy = !!this.view?.locked || !canManage(s); const lanes = this.lanes(s); const carried = rosterIds(s);
    const buttons = Array.from({ length: PRESET_SLOTS }, (_, i) => {
      const preset = presets[i];
      if (!preset) return `<button id="${prefix}-preset-${i}" class="preset-slot" disabled aria-label="ชุดทีมช่อง ${i + 1} ยังไม่บันทึก · บันทึกได้ที่ค่าย"><b>ชุด ${i + 1}</b><small>บันทึกที่ค่าย</small></button>`;
      const plan = runPresetPlan(s, preset); const on = !!plan && matchesPreset(s.roster, { ...preset, ...plan.roster, lanes: plan.roster.lanes ?? {} }, lanes);
      const absent = plan?.absent ?? [...preset.deployed, ...preset.reserve].filter(id => !carried.includes(id));
      const down = plan ? plan.roster.deployed.filter(id => (s.hp[id] ?? 0) <= 0) : [];
      const tired = plan ? plan.roster.deployed.filter(id => fatigueCut(this.map, fatigueOf(s, id)) > 0) : [];
      const names = (ids: string[]) => ids.map(id => heroText[id]?.name ?? id).join(' ');
      const notes = [absent.length ? `ไม่ได้พามา ${names(absent)}` : '', down.length ? `ล้มอยู่ ${names(down)}` : '', tired.length ? `เหนื่อย ${names(tired)}` : ''].filter(Boolean);
      const label = preset.name.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
      return `<button id="${prefix}-preset-${i}" data-world="preset" data-slot="${i}" class="preset-slot${on ? ' current' : ''}" aria-pressed="${on}"${busy || !plan ? ' disabled' : ''} aria-label="ชุดทีม ${label}${on ? ' · ใช้อยู่' : ' · แตะเพื่อใช้'}${plan ? '' : ' · ไม่มีคนในชุดนี้ที่พามาลงสนาม'}${notes.length ? ` · ${notes.join(' · ')}` : ''}"><b>${label}</b><small>${on ? `${icon('act-confirm')}ใช้อยู่${absent.length ? ` · ขาด ${absent.length}` : ''}` : notes.length ? `! ${absent.length ? `ขาด ${absent.length}` : down.length ? `ล้ม ${down.length}` : `เหนื่อย ${tired.length}`}` : 'แตะเพื่อใช้'}</small></button>`;
    }).join('');
    const missing = presets.flatMap(p => p ? [{ name: p.name, ids: [...p.deployed, ...p.reserve].filter(id => !carried.includes(id)) }] : []).filter(p => p.ids.length);
    return `<h3>${icon('flag')} ชุดทีม <span class="camp-embers">สลับทั้งทีมนอกการต่อสู้ · ใช้เฉพาะคนที่พามา</span></h3><div class="preset-row" role="group" aria-label="ชุดทีม">${buttons}</div><p class="camp-note">บันทึกชุดทีมที่ค่าย · แตะชุดเพื่อสลับในครั้งเดียว ใช้เฉพาะสมาชิกที่พามา</p>${missing.map(p => `<p class="camp-note preset-missing">${p.name.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]!)} · ไม่ได้พามา: ${p.ids.map(id => heroText[id]?.name ?? id).join(' ')}</p>`).join('')}`;
  }
  private campTeam(s: ExpeditionState, prefix = 'team'): string {
    const busy = !!this.view?.locked || !canManage(s);
    const card = (id: string | undefined, side: 'deployed' | 'reserve', slot: number) => {
      if (!id) return `<button class="team-card empty${this.picked ? ' target' : ''}" data-world="team-pick" data-side="${side}" aria-label="${side === 'deployed' ? `ช่อง ${slot + 1} ว่าง` : 'ช่องสำรองว่าง'}"${this.picked && !busy ? '' : ' disabled'}><span>ว่าง</span></button>`;
      const h = this.hero(id); const hp = s.hp[id] ?? 0; const text = heroText[id]!;
      const lane = laneName(this.lanes(s)[id] ?? h.lane);
      // P02 (OD-11, owner 2026-10-31): a fatigue dot in the corner (green fresh, yellow −10%, red −20%).
      const tired = fatigueOf(s, id), cut = fatigueCut(this.map, tired);
      const fatigue = `<span class="team-fatigue" data-fatigue="${tired}">${fatigueDot(cut)}</span>`;
      return `<button id="${prefix}-${id}" class="team-card${hp <= 0 ? ' fallen' : ''}" data-world="team-pick"${busy ? ' disabled' : ''} data-hero="${id}" data-side="${side}" aria-pressed="${this.picked === id}" aria-label="${side === 'deployed' ? `ช่อง ${slot + 1} · ` : 'สำรอง · '}${text.name} ${this.stars(s, id)} ดาว ${text.role} ${lane} ${hp <= 0 ? 'ล้มแล้ว' : `เลือด ${hp} จาก ${h.maxHp}`}${tired ? ` ความเหนื่อย ${tired}${cut ? ` โจมตีและรักษาลด ${cut}%` : ''}` : ''}">${side === 'deployed' ? `<i class="slot-no">${slot + 1}</i>` : ''}${portrait(id)}<b>${text.name}</b>${this.starRow(this.stars(s, id))}<small>Lv${levelOf(this.map, s)} · ${hp <= 0 ? 'ล้มแล้ว' : `${hp}/${h.maxHp}`}</small><small class="lane">${text.role} · ${lane}</small>${fatigue}</button>`;
    };
    const row = (ids: string[], side: 'deployed' | 'reserve', size: number) => Array.from({ length: size }, (_, i) => card(ids[i], side, i)).join('');
    const deployedUp = s.roster.deployed.some(id => s.hp[id]! > 0);
    return `<section class="camp-section team-section" role="tabpanel">
        ${busy ? '<p class="camp-note" role="status">เปลี่ยนทีมและ Preset ไม่ได้ระหว่างการต่อสู้หรือเมื่อจบการเดินทาง</p>' : ''}
        ${this.presetRow(s, prefix)}
        <h3>${icon('flag')} ลงสนาม <span class="camp-embers">ศัตรูเล็งตามหมายเลขช่อง</span></h3>
        <div class="team-grid">${row(s.roster.deployed, 'deployed', PARTY_SLOTS)}</div>
        <h3>${icon('camp')} สำรอง <span class="camp-embers">${s.roster.reserve.length}/${reserveCap(s)} · ชนะแล้วฟื้นเลือด ${this.map.camp.reserveHealPercent}% · หายเหนื่อย 1</span></h3>
        <div class="team-grid">${row(s.roster.reserve, 'reserve', reserveCap(s))}</div>
        ${formationGrid({ prefix, attr: 'world', deployed: s.roster.deployed, lanes: this.lanes(s), recommended: this.recommended, picked: this.lanePick, disabled: !!this.view?.locked || !canManage(s), hp: id => s.hp[id] ?? 0 })}
        <p class="camp-note fatigue-legend">ความเหนื่อยล้า: ${fatigueDot(0)} ไม่ล้า · ${fatigueDot(10)} พลังโจมตี/รักษา −10% · ${fatigueDot(20)} −20% · ลงสนามศึกละ +1 สำรอง −1</p>
        <p class="camp-note" id="${prefix}-hint">${this.picked ? `เลือก${heroText[this.picked]!.name}แล้ว · แตะคนในทีมหรือในแผนการยืน หรือช่องว่างอีกฝั่งเพื่อสลับ แตะซ้ำเพื่อยกเลิก` : !deployedUp ? 'ทีมที่ลงสนามล้มหมด · สลับตัวสำรองที่ยังยืนอยู่หรือชุบก่อนออกเดินทาง' : s.roster.reserve.length ? 'แตะสมาชิก แล้วแตะคนหรือช่องว่างอีกฝั่งเพื่อสลับ' : 'ไม่ได้พาตัวสำรองมา · เลือกตัวสำรองได้ที่ค่ายก่อนออกเดินทาง'}</p>${this.picked&&rosterIds(s).includes(this.picked)?this.heroDetail(s,this.picked,prefix==='map-team'?'map-team':'camp'):''}</section>`;
  }

  private renderDanger(chance: number, before: number | undefined): void {
    const chip = this.root.querySelector<HTMLElement>('#danger-chip')!;
    const level = chance === 0 ? 'safe' : chance < 15 ? 'low' : chance < 30 ? 'mid' : 'high';
    chip.dataset.level = level;
    const fill = level === 'safe' ? 1 : Math.min(1, chance / 40);
    const repel = this.view?.state.repel ?? 0;
    setHtml(chip, `<span class="danger-label">${icon(level === 'safe' ? (repel ? 'potionRepel' : 'safe') : 'danger')}<span>${repel ? `ไล่อสูร ${repel} ก้าว` : level === 'safe' ? 'ปลอดภัย' : 'ก้าวถัดไป'}</span><strong>${chance}%</strong></span><span class="gauge"><span style="width:${fill * 100}%"></span></span>`);
    chip.setAttribute('aria-label', level === 'safe' ? 'พื้นที่ปลอดภัย โอกาสพบศัตรู 0 เปอร์เซ็นต์' : `โอกาสพบศัตรูในก้าวถัดไป ${chance} เปอร์เซ็นต์`);
    // A rise re-renders the gauge (the percentage changed), and a fresh gauge plays the rise on insertion: no reflow trick.
    chip.classList.toggle('rise', before !== undefined && chance > before && !this.reduced.matches);
  }

  private renderParty(s: ExpeditionState): void {
    setHtml(this.root.querySelector('#world-party')!, s.roster.deployed.map(id => this.hero(id, s)).map(h => {
      const hp = s.hp[h.id] ?? 0; const ratio = hp / h.maxHp; const text = heroText[h.id]!;
      const state = hp <= 0 ? 'fallen' : ratio < .25 ? 'critical' : ratio < .6 ? 'hurt' : 'healthy';
      const tired = fatigueOf(s, h.id), cut = fatigueCut(this.map, tired);
      return `<button data-world="character-open" data-hero="${h.id}" aria-haspopup="dialog" aria-controls="character-dialog" class="world-hero ${state}${s.guests?.includes(h.id) ? ' guest' : ''}" id="world-hero-${h.id}" aria-label="${text.name}${s.guests?.includes(h.id) ? ' ผู้ร่วมทางชั่วคราว' : ''} ${this.stars(s, h.id)} ดาว เลเวล ${levelOf(this.map, s)} ${hp <= 0 ? 'ล้มแล้ว' : `เลือด ${hp} จาก ${h.maxHp}`} ความล้า ${tired} แต้ม${cut ? ` โจมตีและรักษาลด ${cut}%` : ''}">${portrait(h.id)}<span class="hero-copy"><b>${text.name}${this.stars(s, h.id) > 1 ? `<i class="hero-stars">★${this.stars(s, h.id)}</i>` : ''}<i class="hero-level">Lv${levelOf(this.map, s)}</i></b><small>${hp <= 0 ? 'ล้มแล้ว' : `${hp}/${h.maxHp}`}</small><span class="hp"><span style="width:${ratio * 100}%"></span></span>${talentPoints(this.map, levelOf(this.map, s), treeClears(s)) - talentsSpent(s.members[h.id]?.talents) > 0 ? '<span class="world-talent-badge">+แต้ม</span>' : ''}</span><span class="world-fatigue" data-fatigue="${tired}">${fatigueDot(cut)}<span>ล้า ${tired}</span></span></button>`;
    }).join(''));
  }

  // Perf R4: one element per fogged cell, kept between steps; a step only touches the cells whose layers changed
  // (the layer used to be rebuilt from a full-map HTML string on every reveal).
  private fogCells: (HTMLElement | undefined)[] = [];
  private renderFog(s: ExpeditionState): void {
    const layer = this.root.querySelector('#fog-layer')!;
    const mine = this.map.mine;
    const local = visibleMineCells(s, this.map);
    for (let y = 0; y < this.map.rows.length; y++) for (let x = 0; x < this.width; x++) {
      const i = y * this.width + x, layers = fogLayers(this.map, s, { x, y });
      const dim = !!(mine && local && !local.has(i) && mine.darkZones.includes(tileAt(this.map, { x, y })!.zoneId) && !layers.length);
      const art = dim ? 'linear-gradient(#0d101cc9,#0d101cc9)' : layers.map(l => `url(${worldArtUrl(l)})`).join(',');
      let cell = this.fogCells[i];
      if (!layers.length && !dim) { if (cell) { cell.remove(); this.fogCells[i] = undefined; } continue; }
      if (cell && cell.dataset.art === art) continue;
      if (!cell) { cell = document.createElement('div'); cell.style.setProperty('--x', String(x)); cell.style.setProperty('--y', String(y)); this.fogCells[i] = cell; layer.append(cell); }
      cell.className = `fog-cell${layers[0]?.startsWith('fog_tile') ? ' opaque' : ''}`;
      cell.dataset.art = art; cell.style.backgroundImage = art;
    }
    this.root.querySelectorAll<HTMLElement>('.sprite[data-cell]').forEach(el => {
      const [x, y] = el.dataset.cell!.split(',').map(Number); const at = { x: x!, y: y! };
      const dark = mine?.darkZones.includes(tileAt(this.map, at)?.zoneId ?? '');
      el.classList.toggle('in-dark', !!dark);
      el.hidden = !isRevealed(s, this.map, at) || !!(dark && local && !local.has(at.y * this.width + at.x));
    });
    this.renderBeacons(s, local);
  }

  // Dark mine tunnels hide an event until the team is next to it and dim its own bubble, so a pending event within BEACON_RANGE
  // steps shows a glowing "!" above the dark (the worker knocks, the vein glows). Presentation only: it changes no rule and reveals no cell.
  private renderBeacons(s: ExpeditionState, local: ReadonlySet<number> | undefined): void {
    const mine = this.map.mine;
    const html = !mine || !local ? '' : this.map.events.filter(e => !s.eventsDone.includes(e.id)
      && mine.darkZones.includes(tileAt(this.map, e)?.zoneId ?? '')
      && (d => d >= 1 && d <= BEACON_RANGE)(Math.abs(e.x - s.position.x) + Math.abs(e.y - s.position.y)))
      .map(e => `<span class="event-beacon" data-kind="${e.kind}" style="--x:${e.x};--y:${e.y}"><i>!</i></span>`).join('');
    setHtml(this.root.querySelector('#beacon-layer')!, html);
  }

  private renderSprites(s: ExpeditionState, prev: WorldUI['previous']): void {
    this.root.querySelectorAll<HTMLElement>('.landmark').forEach(el => {
      const [x, y] = el.dataset.cell!.split(',').map(Number);
      const art = landmarkAt(this.map, s, { x: x!, y: y! }) as Landmark;
      if (el.dataset.art === art) return;
      const changed = !!el.dataset.art; el.dataset.art = art;
      el.style.backgroundImage = `url(${worldArtUrl(art)})`;
      el.classList.toggle('has-boss', art === 'boss_pedestal');
      if (changed && !this.reduced.matches) replayClass(el, 'lv-gate-open');
    });
    // Beaten elites leave their gate; finished events lose their marker (the merchant stays).
    this.root.querySelectorAll<HTMLElement>('.elite-unit').forEach(el => { el.classList.toggle('beaten', s.elitesDefeated.includes(el.dataset.elite!)); });
    this.root.querySelectorAll<HTMLElement>('.event-mark').forEach(el => { el.classList.toggle('done', s.eventsDone.includes(el.dataset.event!)); });
    this.root.querySelectorAll<HTMLElement>('.chest').forEach(el => {
      const open = s.openedChests.includes(el.dataset.chest!);
      if (el.dataset.open === String(open)) return;
      const changed = el.dataset.open !== undefined; el.dataset.open = String(open);
      const f = chestFrame(el.dataset.tier as 'common' | 'rare', open);
      el.style.setProperty('--fx', String(f.x / f.w)); el.innerHTML = '';
      if (changed && open && !this.reduced.matches) replayClass(el, 'lv-chest-open');
    });
    const token = this.root.querySelector<HTMLElement>('#party-token')!;
    token.style.setProperty('--x', String(s.position.x)); token.style.setProperty('--y', String(s.position.y));
    token.style.zIndex = String(s.position.y * 3 + 2);
    const moved = prev && (prev.position.x !== s.position.x || prev.position.y !== s.position.y);
    const hop = moved && Math.abs(prev!.position.x - s.position.x) + Math.abs(prev!.position.y - s.position.y) === 1;
    token.classList.toggle('instant', !!moved && !hop);
    if (hop && !this.reduced.matches) {
      replayClass(token, 'lv-hop');
      const dust = document.createElement('span');
      dust.className = 'step-dust sprite'; dust.style.setProperty('--x', String(prev!.position.x)); dust.style.setProperty('--y', String(prev!.position.y));
      dust.style.zIndex = String(prev!.position.y * 3 + 2);
      dust.addEventListener('animationend', () => dust.remove());
      this.root.querySelector('#sprite-layer')!.append(dust);
    }
  }

  // PET-3: the pet the run brought (fixed at departure) trails the leader by one tile (look only), the HUD chip names its
  // blessing, and the lantern's sightings (`petSightings`, a pure view) mark unopened chests / unfinished events in the fog.
  private petTile: Point | undefined;
  private petWalkTimer = 0;
  // The walk loop plays while the leader steps (a chain of hops keeps it going) and stops a moment after the last one.
  private petWalk(el: HTMLElement): void {
    el.classList.add('walking'); window.clearTimeout(this.petWalkTimer);
    const hop = parseFloat(getComputedStyle(this.root).getPropertyValue('--hop-ms')) || 180;
    this.petWalkTimer = window.setTimeout(() => el.classList.remove('walking'), hop + 220);
  }
  private renderPet(s: ExpeditionState, prev: typeof this.previous): void {
    const el = this.root.querySelector<HTMLElement>('#pet-follower')!; const chip = this.root.querySelector<HTMLElement>('#pet-chip')!;
    const layer = this.root.querySelector<HTMLElement>('#sighting-layer')!;
    const pet = s.pet; const def = pet ? this.map.pets.kinds.find(k => k.id === pet.kind) : undefined;
    if (!pet || !def) { el.classList.add('hidden'); chip.hidden = true; setHtml(layer, ''); this.petTile = undefined; return; }
    const moved = !!prev && (prev.position.x !== s.position.x || prev.position.y !== s.position.y);
    const hop = moved && Math.abs(prev!.position.x - s.position.x) + Math.abs(prev!.position.y - s.position.y) === 1;
    const tile = hop ? { ...prev!.position } : !this.petTile || moved ? { ...s.position } : this.petTile; this.petTile = tile;
    const stacked = tile.x === s.position.x && tile.y === s.position.y;
    el.classList.remove('hidden'); el.classList.toggle('instant', moved && !hop); el.classList.toggle('stacked', stacked);
    el.classList.toggle('face-left', s.position.x < tile.x || (stacked && el.classList.contains('face-left')));
    el.style.setProperty('--x', String(tile.x)); el.style.setProperty('--y', String(tile.y)); el.style.zIndex = String(tile.y * 3 + 1);
    if (hop && !this.reduced.matches) this.petWalk(el);
    if (el.dataset.pet !== pet.kind) { el.dataset.pet = pet.kind; el.innerHTML = petFollowerSprite(pet.kind); }
    const b = petBlessingText(def.blessing.kind, petBlessing(s, this.map, def.blessing.kind));
    chip.hidden = false; chip.setAttribute('aria-label', `สัตว์เลี้ยง ${def.name} เลเวล ${pet.level} · พา${b.name}: ${b.text}`);
    setHtml(chip, `${blessingIcon(def.blessing.kind)}<span>${b.name}</span>`);
    const seen = petSightings(s, this.map);
    const at = (id: string, kind: 'chest' | 'event') => { const p = kind === 'chest' ? this.map.chests.find(c => c.id === id) : this.map.events.find(e => e.id === id); return p ? `<span class="pet-sighting" data-kind="${kind}" style="--x:${p.x};--y:${p.y}"></span>` : ''; };
    setHtml(layer, seen.chests.map(id => at(id, 'chest')).join('') + seen.events.map(id => at(id, 'event')).join(''));
  }

  // Only legal neighbours get a hint; a boss tile is a legal step that starts its fight.
  private renderHints(s: ExpeditionState, locked: boolean): void {
    const layer = this.root.querySelector('#hint-layer')!;
    if (locked || s.completed) { setHtml(layer, ''); return; }
    setHtml(layer, (Object.entries(offsets) as [Direction, Point][]).map(([dir, o]) => {
      const p = { x: s.position.x + o.x, y: s.position.y + o.y }; const t = tileAt(this.map, p);
      // Opened doors and found secret passages get a hint; an open pit does not, and unfound secrets stay secret.
      if (!t || (t.kind === 'wall' && !doorOpen(s, this.map, p) && !(secretAt(this.map, p) && s.secrets.some(id => id === secretAt(this.map, p)!.id))) || openPit(s, this.map, p)) return '';
      const sealed = t.kind === 'boss' && bossSealed(s, this.map);
      const onEvent = this.map.events.some(e => e.x === p.x && e.y === p.y && !s.eventsDone.includes(e.id));
      return `<span class="step-hint${onEvent ? ' on-event' : ''}${sealed ? ' sealed' : (t.kind === 'boss' && !s.bossDefeated) || eliteBlocks(s, this.map, p) ? ' boss' : ''}" data-dir="${dir}" style="--x:${p.x};--y:${p.y}"><i>${icon(dir)}</i></span>`;
    }).join(''));
  }

  private renderBanner(view: WorldView): void {
    const banner = this.root.querySelector<HTMLElement>('#world-banner')!; const b = view.banner;
    banner.hidden = !b; banner.dataset.kind = b?.kind ?? '';
    if (!b) { banner.innerHTML = ''; return; }
    const key = `${b.kind}:${b.title}`;
    if (banner.dataset.key === key) return;
    banner.dataset.key = key;
    const transition = b.kind !== 'complete' && !this.reduced.matches;
    const headIcon = b.kind === 'boss' || b.kind === 'elite' ? 'boss' : b.kind === 'complete' ? 'star' : 'danger';
    banner.innerHTML = `${transition ? `<div class="lv-encounter-flash"></div><div class="lv-veil-shatter">${shards.map(([l, t, x, y, a]) => `<i style="--shard-left:${l};--shard-top:${t};--shard-x:${x};--shard-y:${y};--shard-angle:${a}"></i>`).join('')}</div>` : ''}<div class="banner-card ${b.kind === 'boss' || b.kind === 'elite' ? 'lv-boss-reveal' : 'lv-sheet'}"><p class="eyebrow">${icon(headIcon)}<span>${b.eyebrow}</span></p><h2>${b.title}</h2><p>${b.detail}</p></div>`;
  }

  private sparkle(): void {
    const fx = this.root.querySelector('#world-fx')!; const token = this.root.querySelector<HTMLElement>('#party-token')!.getBoundingClientRect();
    const host = this.root.querySelector<HTMLElement>('#map-viewport')!.getBoundingClientRect();
    [[20, 55], [35, 40], [50, 65], [65, 45], [80, 55], [50, 30]].forEach(([x, y], i) => {
      const s = document.createElement('span'); s.className = 'lv-heal-sparkle';
      s.style.left = `${token.left - host.left + token.width * x! / 100}px`; s.style.top = `${token.top - host.top + token.height * y! / 100}px`;
      s.style.animationDelay = `${i * 40}ms`; s.addEventListener('animationend', () => s.remove()); fx.append(s);
    });
  }

  // Camera: centre the party in the open area between the top HUD and the lower controls.
  private layout(): void {
    const viewport = this.root.querySelector<HTMLElement>('#map-viewport')!; const grid = this.root.querySelector<HTMLElement>('#map-grid')!;
    if (!this.view || !viewport.clientWidth) return;
    const w = viewport.clientWidth, h = viewport.clientHeight;
    this.tile = tileSizeFor(w, h); const t = this.tile;
    if (this.root.style.getPropertyValue('--t') !== `${t}px`) this.root.style.setProperty('--t', `${t}px`);
    const band = (r: DOMRect) => r.width > 0 && r.right > w / 2 - 1.5 * t && r.left < w / 2 + 1.5 * t;
    const bounds = viewport.getBoundingClientRect();
    const rect = (sel: string) => {
      const r = this.root.querySelector<HTMLElement>(sel)?.getBoundingClientRect();
      return r ? new DOMRect(r.x - bounds.x, r.y - bounds.y, r.width, r.height) : undefined;
    };
    let top = 0, bottom = h;
    for (const sel of ['.hud-location', '.hud-top-right', '.hud-party', '.hud-objective', '.hud-team', '.hud-pack']) { const r = rect(sel); if (r && band(r)) top = Math.max(top, r.bottom); }
    for (const sel of ['.hud-movement', '.hud-action', '#world-message']) { const r = rect(sel); if (r && band(r) && !(sel === '#world-message' && this.root.querySelector<HTMLElement>(sel)!.hidden)) bottom = Math.min(bottom, r.top); }
    const focusY = bottom - top >= 3 * t ? (top + bottom) / 2 : h / 2;
    const p = this.view.state.position;
    let ox = Math.round(w / 2 - (p.x + .5) * t), oy = Math.round(focusY - (p.y + .5) * t);
    // Near the board's edges the camera stops at the edge (within the open area) instead of showing empty void.
    const gw = this.map.rows[0]!.length * t, gh = this.map.rows.length * t;
    if (gw > w) ox = Math.min(0, Math.max(w - gw, ox));
    if (gh > bottom - top) oy = Math.min(top, Math.max(Math.round(bottom - gh), oy));
    grid.style.transform = `translate(${ox}px, ${oy}px)`;
    // Perf R3: the fog backdrop follows the camera through a plain (non-inherited) property; a custom property on the
    // viewport made every map element recompute its style on each step.
    const fogAt = `0 0, ${ox}px ${oy}px`; if (viewport.style.backgroundPosition !== fogAt) viewport.style.backgroundPosition = fogAt;
  }

  private renderGoals(): void {
    const s = this.view?.state; if (!s) return;
    const sealed = questDone(s, this.map);
    // P05-02: an optional story quest (maps 1–2) shows its objectives and reward but seals nothing.
    const story = this.map.quest.optional && storyQuestText[this.map.id] ? `<h3 class="seal-title story-title">${icon('star')} ${storyQuestText[this.map.id]!.name} · ไม่บังคับ</h3><p class="map-quest-note">${storyQuestText[this.map.id]!.ask} · รางวัลครั้งเดียว ${rewardText(this.map.quest.optional.reward)}${this.view?.storyDone ? ' (รับแล้ว)' : ''}</p><ul class="goal-list seal-list story-list">${this.map.quest.objectives.map(o => `<li id="quest-${o.id}" class="${sealed.includes(o.id) ? 'done' : ''}">${icon(sealed.includes(o.id) ? 'check' : 'circle')}<span>${questLine(o, s)}</span></li>`).join('')}</ul>` : '';
    // Map 4: a side story beside the seal (every objective in one run that comes home).
    const side = this.map.story && storyQuestText[this.map.id] ? `<h3 class="seal-title story-title">${icon('star')} ${storyQuestText[this.map.id]!.name} · ไม่บังคับ</h3><p class="map-quest-note">${storyQuestText[this.map.id]!.ask} · รางวัลครั้งเดียว ${rewardText(this.map.story.reward)}${this.view?.storyDone ? ' (รับแล้ว)' : ''}</p><ul class="goal-list seal-list story-list">${this.map.story.objectives.map(o => `<li id="story-${o.id}" class="${objectiveDone(s, o) ? 'done' : ''}">${icon(objectiveDone(s, o) ? 'check' : 'circle')}<span>${questLine(o, s)}</span></li>`).join('')}</ul>` : '';
    const seal = !this.map.quest.need || this.map.quest.optional ? story : `<h3 class="seal-title">${icon('boss')} ${this.map.mine ? 'ผนึกโพรงผลึก' : this.map.tide ? 'ผนึกศาลาจันทร์' : 'ผนึกรอยแยก'} · ทำให้ครบ ${this.map.quest.need} จาก ${this.map.quest.objectives.length} ก่อนท้า${this.map.tide || this.map.mine ? this.map.bossName : 'ผู้คุม'}</h3><ul class="goal-list seal-list">${this.map.quest.objectives.map(o => `<li id="quest-${o.id}" class="${sealed.includes(o.id) ? 'done' : ''}">${icon(sealed.includes(o.id) ? 'check' : 'circle')}<span>${questLine(o, s)}</span></li>`).join('')}</ul>`;
    this.root.querySelector('#world-goals-content')!.innerHTML = `<ul class="goal-list">${goals(s, this.map).map(g => `<li class="${g.done ? 'done' : ''}">${icon(g.done ? 'check' : 'circle')}<span>${g.label}</span></li>`).join('')}</ul>${seal}${side}<p class="world-stats">เดินแล้ว ${s.steps} ก้าว · ชนะ ${s.wins} ศึก · แพ้ ${s.defeats} ครั้ง</p>`;
    this.renderQuests();
  }

  private renderQuests(): void {
    const board = this.view?.questBoard;
    const content = this.root.querySelector('#world-quests-content')!;
    if (!board?.unlocked) {
      content.innerHTML = '<p class="map-quest-note">เควสต์จะปลดล็อกหลังผ่าน MAP1 · ดูเป้าหมายการเดินทางได้ที่แท็บเป้าหมาย</p>';
      return;
    }
    const rows = board.definitions.map(q => ({ q, st: board.progress[q.id] ?? { progress: 0, claimed: false } }));
    const order = ({ q, st }: typeof rows[number]) => st.claimed ? 2 : st.progress >= q.target ? 0 : 1;
    rows.sort((a, b) => order(a) - order(b));
    const card = ({ q, st }: typeof rows[number]) => {
      const text = mapQuestText[q.id] ?? sideQuestText[q.kind], progress = Math.min(st.progress, q.target);
      const status = st.claimed ? 'รับรางวัลแล้ว' : progress >= q.target ? 'ครบแล้ว · รับรางวัลที่ค่าย' : 'กำลังดำเนินการ';
      const task = { rareChests: `เปิดกล่องสมบัติหายาก ${q.target} กล่อง`, wins: `ชนะการต่อสู้ ${q.target} ครั้ง`, elites: `ปราบศัตรูหัวหน้า ${q.target} ตัว`, secrets: `ค้นหาทางลับ ${q.target} แห่ง`, herbs: `เก็บสมุนไพรเรืองแสง ${q.target} ต้น`, puzzles: `ไขกลไกโบราณ ${q.target} อย่าง` }[q.kind];
      return `<li class="map-quest" data-state="${st.claimed ? 'claimed' : progress >= q.target ? 'complete' : 'active'}"><div class="map-quest-heading"><h3>${text.name}</h3><span>${progress}/${q.target}</span></div><p>${task}</p><progress value="${progress}" max="${q.target}" aria-label="${text.name}">${progress}/${q.target}</progress><small>${status}</small></li>`;
    };
    content.innerHTML = `<p class="map-quest-note">ความคืบหน้าจากรอบเดินทางที่จบแล้ว</p><ul class="map-quest-list">${rows.map(card).join('')}</ul>${rows.length ? '' : '<p class="map-quest-note">ยังไม่มีเควสต์</p>'}<p class="map-quest-note">รับรางวัลที่กระดานเควสต์ในค่าย</p>`;
  }

  private renderInfo(): void {
    const s = this.view?.state;
    this.root.querySelector('#world-loot-content')!.innerHTML=lootGuide(this.map,s?.hunt,!s?.hunt)+(this.map.bossCharm?bossGuide(this.map,s?.bossLoot):'');
    this.root.querySelector('#world-info-content')!.innerHTML = `
      <section class="world-rules"><h3>เดินทีละช่อง</h3><p>แตะช่องที่ไฮไลต์ ใช้ปุ่มลูกศรมุมซ้ายล่าง หรือแป้น ←↑↓→ / WASD ทุกก้าวในพื้นที่อันตรายมีโอกาสพบศัตรู ตัวเลขมุมขวาบนคือโอกาสของก้าวถัดไป ยิ่งเดินโดยไม่เจอ โอกาสยิ่งเพิ่ม และกลับไปต่ำสุดเมื่อพบศัตรูหรือพักที่แคมป์</p>
      <h3>เลือดติดตัว</h3><p>จบศึกแล้วเลือดไม่ฟื้นเอง สมาชิกที่ล้มยังล้มอยู่จนกว่าจะชุบที่แคมป์ ศึกถัดไปเริ่มด้วยเลือดที่เหลือ</p>
      <h3>${icon('camp')} แคมป์</h3><p>ยืนบนแคมป์แล้วกด “พัก” มุมขวาล่าง พักฟื้นได้ ${this.map.camp.restHealPercent}% ครั้งเดียวจนกว่าจะชนะศึกถัดไป คนที่ล้มต้องใช้ถ่านคืนชีพชุบทีละคน แคมป์ล่าสุดที่ไปถึงคือจุดกลับเมื่อแพ้</p>
      <h3>${icon('chest')} ของตกและกล่องสมบัติ</h3><p>ชนะศึกได้แร่ดาวและบางครั้งได้ถ่านคืนชีพ ยืนบนกล่องแล้วกด “เปิด” กล่องหายากมีเศษกลาง ดูของที่มีได้จากช่องสัมภาระ</p>
      <h3>${icon('flag')} ทีมและตัวสำรอง</h3><p>ลงสนามได้สูงสุด 5 คน สำรองตามความคืบหน้าสูงสุด 5 คน · เปิด “ทีม” (T) เพื่อสลับสมาชิก ใช้ Preset และจัดแผนการยืน · เปิด “กระเป๋า” (B) เพื่อดูของและอุปกรณ์ ทุกอย่างเปลี่ยนได้เฉพาะนอกการต่อสู้ ศัตรูเล็งตามหมายเลขช่อง ใครยืนช่องนั้นคือเป้า (กายภาพยังโดนแนวหน้าก่อน)</p>
      <h3>เมื่อแพ้</h3><p>ทีมถอยกลับแคมป์ล่าสุดที่ไปถึง (หรือทางเข้า) คนที่ล้มยังล้มอยู่ ต้องชุบหรือสลับตัวสำรอง ถ้าทุกคนที่พามาล้มหมด การเดินทางล้มเหลว กลับค่ายพร้อมแร่ดาวและตราครึ่งเดียว</p>
      <h3>${icon('camp')} กลับค่าย</h3><p>ถอนตัวได้ที่แคมป์หรือทางเข้าด่าน ของที่เก็บได้กลับค่ายครบ ไปถึง${this.map.goalName}คือสำเร็จการเดินทาง</p>
      ${this.map.elites.length ? `<h3>${icon('boss')} อีลิท</h3><p>อีลิทขอบแดงเฝ้าด่านทางเดียว ต้องชนะถึงจะผ่าน · อีลิทขอบทองที่มีหีบเหนือหัวเดินอ้อมได้ แต่ถ้าท้าสู้แล้วชนะจะได้ EXP ×${this.map.eventRules.optionalElite.exp} อุปกรณ์ชั้นดีกว่า เหรียญทอง +${this.map.eventRules.optionalElite.gold} และเศษกลาง +${this.map.eventRules.optionalElite.shard}</p>` : ''}
      ${this.map.quest.need && !this.map.quest.optional ? `<h3>${icon('boss')} ผนึกรอยแยก</h3><p>ผู้คุมรอยแยกถูกผนึกไว้ ต้องทำเป้าหมายให้ครบ ${this.map.quest.need} จาก ${this.map.quest.objectives.length} ก่อนจึงท้าสู้ได้: ชนะมินิบอสยักษ์หินในรอยแผล, เปิดกล่องสมบัติ 6 กล่อง หรือชำระรอยแยกเล็ก ดูความคืบหน้าได้จากช่องเป้าหมายมุมซ้ายบน</p>` : ''}
      ${this.map.puzzles.runes.length + this.map.puzzles.secrets.length ? `<h3>${icon('star')} ปริศนาและทางลับ</h3><p>แต่ละโซนมีปริศนาเฝ้ากล่องหายาก: ทุ่งมีหินรูน 3 ก้อน เหยียบตามลำดับสัญลักษณ์บนประตูหิน · พงหนามมีก้อนหิน เดินชนเพื่อผลักลงหลุม · รอยแผลมีคันโยก 2 อันคนละฝั่ง ดึงให้ครบ · กำแพงที่มีรอยร้าวเรืองแสงจาง ๆ บางช่องเดินทะลุได้</p>` : ''}
      <h3>${icon('boss')} ${this.map.bossName}</h3><p>บอสเฝ้าทางเดียวไป${this.map.goalName} เดินชนบอสเพื่อเริ่มศึก ชนะแล้วเดินไปที่ประตูเพื่อจบการเดินทาง</p></section>
      ${s ? `<p class="world-stats">เดินแล้ว ${s.steps} ก้าว · ชนะ ${s.wins} ศึก · แพ้ ${s.defeats} ครั้ง</p>` : ''}
      <p id="world-save" class="world-save">${savePlace() === 'server' ? 'บันทึกบนเซิร์ฟเวอร์ทุกก้าว' : this.view?.saved ? 'บันทึกอัตโนมัติบนเครื่องนี้ทุกก้าว' : 'เล่นได้ แต่บันทึกบนเครื่องนี้ไม่ได้'}</p>`;
  }
}
