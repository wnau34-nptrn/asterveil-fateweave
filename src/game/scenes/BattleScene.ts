import Phaser from 'phaser';
import { REWORK_ATLAS, reworkCues, reworkMarks, reworkContact } from '../visuals/rework-fx';
import { unitDownFrame, unitSoleOrigin, unitKey, unitDisplayRatio, unitAtlasUrls, victoryAtlasUrls, victoryKey, victorySheets, idleAtlasUrls, idleKey, idleSheets, unitClip, unitDefinition, unitRelease, CORPSE_ALPHA, type Release, type UnitClip, type UnitSheet } from '../visuals/unit-frames';
import { SHAKE, addTrauma, shakeMs, shakeOffset } from '../visuals/impact-shake';
import { basicCues, basicPrepare, basicContact, type BasicCue } from '../visuals/basic-attack-fx';
import { artPalette, auraPalette, bossPalette, paintBossAura, type BossAura } from '../visuals/boss-aura';
import { BOSS_ATLAS, LAKE_BOSS_ATLAS, bossAtlasFor, bossAtlasUrls, lakeBossAtlasUrls, bossCues, bossPrepare, bossContact, chargeHolds, greatWaveScales, holdPlacement, isLakeBossMove, sealedWaterVeil, usesBossSignature, usesLakeBossSignature, type BossPoint, type ChargeHold } from '../visuals/boss-signature-fx';
import { OptionalUnitAssets } from '../visuals/optional-unit-assets';
import { MINE_BOSS_ATLAS, armorFrame, mineBossAtlasUrls, mineContact, mineCues, minePrepare, usesMineBossFx, ARMOR_RISE, ARMOR_WIDTH, type MineLookup } from '../visuals/mine-boss-fx';
import { ALL_SHEETS, allBattleAtlases, atlasesForActions, encounterAtlases, encounterSheets, sheetKey, sheetsForArt, type AtlasRequest } from '../visuals/battle-assets';
import { unitFrameView } from '../visuals/unit-frame-view';
import { UnitAnimation } from '../visuals/unit-animation';
import { HeroLife, LOW_HP } from '../visuals/hero-life';
import { unitPose, unitReactions } from '../visuals/unit-animation-map';
import type { BattleEvent, BattleState, EncounterDefinition, TurnStage } from '../../core/battle/types';
import { effectFamily, effectCaption, hitLift, type CombatPrefs } from '../visuals/combat-effects';
import { thaiFont } from '../../ui/th';
import { palette } from '../visuals/palette';
import { boltCast, boltImpact, type FxContext } from '../visuals/bolt-fx';
import { PET_FX_ATLAS, petAssistPlay, petCues, petFxAtlasUrls } from '../visuals/pet-assist-fx';
import { executeCast, executeImpact, wardCast, wardSettle } from '../visuals/exec-ward-fx';
import { bladeCast, bladeImpact, bladeStance, bladeCues, bladePalettes, isBladeSkill } from '../visuals/blade-fx';
import { DEFENSE_ATLAS, defenseCast, defenseContact, defenseCues, isDefenseSkill } from '../visuals/defense-fx';
import { HEALING_ATLAS, healingPrepare, healingContact, healingCues, isHealingSkill, type HealingContext } from '../visuals/healing-fx';
import { PROJECTILE_ATLAS, projectileCues, projectilePrepare, projectileContact, isProjectileSkill } from '../visuals/projectile-fx';
import { SEAL_ATLAS, sealCues, sealEvents, sealPrepare, sealContact, isSealFx, type SealSpot } from '../visuals/arcane-seal-fx';
import { SONG_ATLAS, isSongSkill, songPlan, songPrepare, songContact, type SongSpot } from '../visuals/song-fx';
import { FOE_SIGNATURE_ATLAS, foeSignatureAtlasUrls, foeSignatureCues, foeSignaturePrepare, foeSignatureContact, isFoeSignatureMove, type FoeSpot } from '../visuals/foe-signature-fx';
import { SAINT_DANCE_ATLAS, saintDanceAtlasUrls, isSdFx, sdPlan, sdPrepare, sdContact } from '../visuals/saint-dance-fx';
import { COMMAND_ATLAS, commandCues, commandPrepare, commandContact, isCommandSkill, type CommandSpot } from '../visuals/command-fx';
import { ALCHEMY_ATLAS, alchemyCues, alchemyEvents, alchemyPrepare, alchemyContact, alchemyHealingCues, isAlchemySkill, type AlchemySkill } from '../visuals/alchemy-fx';
import { EARTH_ATLAS, earthCues, earthPrepare, earthContact, earthHealingCues, earthHealingEvents, isEarthSkill, type EarthSkill } from '../visuals/earth-fx';
import { FOE_SLOT_INDEX, fieldSlots, slotPlan, standSlotId, type FieldSlot } from '../visuals/field-layout';
import { actorArt, actorFootOrigins, artCellSize, staticActorGeometry, staticDisplayRatio, artOf, artUrl, fieldFigureRise, figureRise, lakeBossStillBounds, lakeFoeRightReach, mirroredArt, unitsUrl } from '../visuals/assets';

// The unit's own sprite in its body container. Song/shadow floor layers and boss holds also live in the body (some
// inserted before the sprite), so never take simply the first image.
const bodySprite = (body: Phaser.GameObjects.Container | undefined): Phaser.GameObjects.Image | undefined =>
  body?.list.find((c): c is Phaser.GameObjects.Image => c instanceof Phaser.GameObjects.Image && /^(unit-pilot-|unit-victory-|unit-idle-|battle-)/.test(c.texture.key));
// Device pixels per CSS pixel for the canvas buffer (capped: 3x covers current phones).
export const pixelRatio = (): number => Math.min(3, Math.max(1, window.devicePixelRatio || 1));
// A held charge sits this share of the figure width forward (toward the other side) of the body centre: on the body.
export const HOLD_FORWARD = .12;
const CROWN_HEIGHT = 12;
// Turn ring (owner 2026-12-05 battle art direction): mint, separate from the orange “เป้าถัดไป” tag and the cyan barrier glow.
const TURN_RING = 0x5fe8c0, TURN_RING_EDGE = 0xa8ffe4;

export interface ActorTarget { x: number; y: number; width: number; height: number }
// readyId: the hero whose command the player (or AUTO) is choosing, no playback running: a still mint ring at its feet (sparkle on entry).
export interface SceneView { state: BattleState; heroId: string; targetId: string | null; phase?: 'hero' | 'enemy'; activeActorId?: string; activeTargetId?: string; readyId?: string }
export type Finale = 'victory' | 'defeat';
export class BattleScene extends Phaser.Scene {
  private view: SceneView | undefined;
  private layer: Phaser.GameObjects.Container | undefined;
  private positions = new Map<string, { x: number; y: number }>();
  readonly actorTargets = new Map<string, ActorTarget>();
  readonly actorPanels = new Map<string, FieldSlot>();
  petPosition: Pick<FieldSlot, 'x' | 'y' | 'size'> | undefined;
  private bodies = new Map<string, Phaser.GameObjects.Container>();
  private effects: Phaser.GameObjects.Container | undefined;
  private healingLayer: Phaser.GameObjects.Container | undefined;
  // Actors downed on the current stage: dimmed to the corpse alpha after their down motion, or at the latest by cleanup.
  private falling = new Set<string>();
  private ready = false;
  private quiet = false;
  private reducedMotion = false;
  // Logical (CSS pixel) field size. The canvas itself renders at devicePixelRatio and the
  // camera zooms by the same ratio, so layout, targets and input stay in CSS pixels.
  private viewW = 0;
  private viewH = 0;
  private dpr = 1;
  private fitting = false;
  private shaking: Phaser.Tweens.Tween | undefined; private trauma = 0; private hitStopToken = 0;
  private effectTimers = new Set<Phaser.Time.TimerEvent>();
  private root: Phaser.GameObjects.Container | undefined;
  private nextSizeCheck = 0;
  // Idle life (breathing, auras, motes) is rebuilt with each paint and never touches state.
  private idle: Phaser.Tweens.Tween[] = [];
  private readonly unitAnimation = new UnitAnimation();
  // Hero life (items 1–3): per-class standing rhythm, low-HP slump, barrier glow and the turn owner's posture.
  private readonly heroLife = new HeroLife();
  private barrierGlow = new Map<string, Phaser.GameObjects.Graphics>();
  private readyRing = new Map<string, Phaser.GameObjects.Graphics>();
  private lifeClock = 0;
  // Item 6: the battle-end cheer or collapse, played once from the real outcome. A defeat slump survives repaints.
  private finale: Finale | undefined;
  private finaleLayer: Phaser.GameObjects.Container | undefined;
  private readonly optionalUnits = new OptionalUnitAssets();
  private optionalDirty = false;
  private stageActive = false;
  private battleVisible = false;
  private optionalRequest = true;
  // `lazyAssets` (the game page, perf audit R1): startup loads no VFX atlas or unit sheet; each encounter fetches what it
  // uses and the field waits for it (`fieldReady`). QA fixtures keep the eager startup preload of everything.
  constructor(private encounter: EncounterDefinition, private readonly choose: (id: string) => void, private readonly onReady: () => void, private readonly onLayout: () => void, private readonly lazyAssets = false) { super('battle'); this.optionalUnits.setEncounter(encounter); }
  get isReady(): boolean { return this.ready; }
  /** The scene is up and the encounter's VFX atlases and unit sheets are loaded (or failed: play never waits on a broken file). */
  get fieldReady(): boolean { return this.ready && this.missingAssets().length === 0; }
  private failedAssets = new Set<string>();
  private assetsSettled = false;
  private requiredAssets(): AtlasRequest[] {
    if (!this.lazyAssets) return [];
    return [...encounterAtlases(this.encounter), ...encounterSheets(this.encounter).map(sheet => ({ key: sheetKey(sheet), urls: [unitsUrl(sheet), ''] as [string, string] }))];
  }
  private missingAssets(): AtlasRequest[] { return this.requiredAssets().filter(r => !this.textures.exists(r.key) && !this.failedAssets.has(r.key)); }
  // Queue atlases/sheets that are neither loaded nor already queued; returns whether anything was added.
  private queueAssets(list: AtlasRequest[]): boolean {
    let added = false;
    for (const r of list) {
      if (this.textures.exists(r.key) || this.failedAssets.has(r.key) || this.queuedAssets.has(r.key)) continue;
      const sheet = ALL_SHEETS.find(s => sheetKey(s) === r.key);
      if (sheet) this.load.spritesheet(r.key, r.urls[0], { frameWidth: artCellSize(sheet), frameHeight: artCellSize(sheet) });
      else this.load.atlas(r.key, ...r.urls);
      this.queuedAssets.add(r.key); added = true;
    }
    return added;
  }
  private queuedAssets = new Set<string>();
  // Lazy mode: the field became ready; redraw with the real art and let the UI enable Start.
  private checkField(): void {
    if (this.lazyAssets && !this.assetsSettled && this.fieldReady) { this.assetsSettled = true; this.optionalDirty = true; this.onReady(); }
  }
  /** Map prefetch (lazy mode): fetch the team's VFX atlases and the map's unit sheets before a fight starts. */
  prefetch(actions: readonly string[], art: readonly string[]): void {
    if (!this.lazyAssets || !this.ready) return;
    if (this.queueAssets([...atlasesForActions(actions), ...sheetsForArt(art).map(sheet => ({ key: sheetKey(sheet), urls: [unitsUrl(sheet), ''] as [string, string] }))]) && !this.load.isLoading()) this.load.start();
  }
  setBattleVisible(visible: boolean): void { this.battleVisible = visible; if (visible) this.optionalRequest = true; }
  setEncounter(data: EncounterDefinition): void {
    this.stopEffects(); this.encounter = data; this.view = undefined;
    this.actorTargets.clear(); this.actorPanels.clear();
    this.petPosition = undefined;
    this.optionalUnits.setEncounter(data);
    this.optionalRequest = true; this.assetsSettled = false;
    if (!this.lazyAssets && this.ready && data.pet && this.queueAssets([{ key: PET_FX_ATLAS, urls: petFxAtlasUrls() }]) && !this.load.isLoading()) this.load.start();
    // Lazy mode: start the encounter's own artwork at once, even while the battle view is still hidden.
    if (this.ready && this.queueAssets(this.missingAssets()) && !this.load.isLoading()) this.load.start();
  }
  refreshLayout(): void {
    // DOM teaching strips change the field without a window resize. Refresh
    // immediately so sprites and targets cannot remain clipped in the old size.
    if (this.ready) this.fit();
  }
  // Size the canvas to its parent at the screen's pixel density (sharp art on 2x/3x phones).
  // clientWidth/Height ignore CSS transforms, so view transitions never resize the buffer.
  private fit(force = false): void {
    const parent = this.game.canvas.parentElement; if (!parent || this.fitting) return;
    // The canvas is absolutely positioned (CSS), so its buffer can never grow the arena;
    // the clamp is a second guard against a resize feedback loop on any engine.
    const w = Math.min(parent.clientWidth, window.innerWidth), h = Math.min(parent.clientHeight, window.innerHeight);
    if (!w || !h) return;
    const dpr = pixelRatio();
    if (!force && w === this.viewW && h === this.viewH && dpr === this.dpr) return;
    this.fitting = true;
    try {
      this.viewW = w; this.viewH = h; this.dpr = dpr;
      this.scale.zoom = 1 / dpr; // Phaser styles the canvas at buffer × zoom = CSS size
      this.scale.resize(Math.round(w * dpr), Math.round(h * dpr)); // emits 'resize' → paint
      Object.assign(this.game.canvas.style, { width: `${w}px`, height: `${h}px` });
      this.scale.updateBounds();
    } finally { this.fitting = false; }
  }
  private text(x: number, y: number, value: string, style: Phaser.Types.GameObjects.Text.TextStyle): Phaser.GameObjects.Text {
    return this.add.text(x, y, value, { ...style, resolution: this.dpr });
  }
  preload(): void {
    this.load.image('rift-ruins', artUrl('ruins'));
    this.load.on('loaderror', (file: Phaser.Loader.File) => { if (this.queuedAssets.has(file.key)) { this.failedAssets.add(file.key); this.checkField(); } });
    // Each needed texture as it arrives (never the whole queue: slow optional unit animations must not hold Start).
    this.textures.on('addtexture', () => this.checkField());
    if (this.lazyAssets) return;
    for (const r of allBattleAtlases()) this.load.atlas(r.key, ...r.urls);
    if (this.encounter.pet) this.load.atlas(PET_FX_ATLAS, ...petFxAtlasUrls());
    for (const sheet of ALL_SHEETS) this.load.spritesheet(sheetKey(sheet), unitsUrl(sheet), { frameWidth: artCellSize(sheet), frameHeight: artCellSize(sheet) });
  }
  create(): void {
    this.ready = true;
    // Turn banners and scrolling move the canvas without resizing its texture.
    const updateInputBounds = () => this.scale.updateBounds();
    this.game.canvas.addEventListener('pointerdown', updateInputBounds, { capture: true, passive: true });
    this.game.canvas.addEventListener('touchstart', updateInputBounds, { capture: true, passive: true });
    this.scale.on('resize', this.paint, this);
    this.load.on('complete', this.optionalUnitsLoaded, this);
    this.fit(true);
    this.events.once('shutdown', () => {
      this.stopEffects(); this.unitAnimation.clear();
      for (const tween of this.idle) tween.remove(); this.idle = [];
      this.game.canvas.removeEventListener('pointerdown', updateInputBounds, true);
      this.game.canvas.removeEventListener('touchstart', updateInputBounds, true);
      this.scale.off('resize', this.paint, this);
      this.load.off('complete', this.optionalUnitsLoaded, this);
      this.optionalUnits.reset(); this.optionalDirty = false;
      this.ready = false;
    });
    this.paint();
    this.onReady();
    this.optionalRequest = true;
  }
  private hasOptionalUnit = (name: UnitSheet): boolean => this.textures.exists(`unit-pilot-${name}`);
  private framedClip(art: string, action?: string, intent?: string): UnitClip | undefined {
    return unitClip(art, action, intent);
  }
  private requestOptionalUnits(): void {
    const names = this.optionalUnits.request(this.hasOptionalUnit);
    for (const name of names) this.load.atlas(`unit-pilot-${name}`, ...unitAtlasUrls(name));
    // Drawn victory cheers: optional, fetched alongside, never part of the field-ready gate.
    let cheers = false;
    for (const sheet of this.victoryNeeded()) {
      const urls = victoryAtlasUrls(sheet), key = victoryKey(sheet);
      if (urls && !this.textures.exists(key) && !this.queuedAssets.has(key)) { this.load.atlas(key, ...urls); this.queuedAssets.add(key); cheers = true; }
    }
    // Warped standing loops (W1c) the same way: until one lands its hero keeps the code breath.
    for (const sheet of this.idleNeeded()) {
      const urls = idleAtlasUrls(sheet), key = idleKey(sheet);
      if (urls && !this.textures.exists(key) && !this.queuedAssets.has(key)) { this.load.atlas(key, ...urls); this.queuedAssets.add(key); cheers = true; }
    }
    // AV07: the boss-signature atlas is only fetched for encounters that use those moves; until then the code-drawn
    // telegraph and the older generic cues stand in.
    // Foe-signature and Saint/Dance layers are fetched the same way: only for encounters whose foes or heroes use them,
    // which also keeps the startup preload under the loader's parallel-download limit.
    let fetching = false;
    for (const [key, urls, used] of this.encounterFx()) if (used && !this.textures.exists(key)) { this.load.atlas(key, ...urls); fetching = true; }
    if (this.queueAssets(this.missingAssets())) fetching = true;
    if ((names.length || fetching || cheers) && !this.load.isLoading()) this.load.start();
  }
  private drawnIdle(art: string, main: string | undefined) {
    const sheet = unitDefinition(art)?.drawnIdle && unitDefinition(art)?.sheet as UnitSheet | undefined;
    if (!sheet || !main) return undefined;
    const key = idleKey(sheet);
    return { main, key, ready: () => this.textures.exists(key) };
  }
  private idleNeeded(): UnitSheet[] { return this.optionalSheets(idleSheets()); }
  private victoryNeeded(): UnitSheet[] { return this.optionalSheets(victorySheets()); }
  private optionalSheets(sheets: UnitSheet[]): UnitSheet[] {
    const have = new Set(sheets);
    return [...new Set(this.encounter.heroes.map(h => unitDefinition(artOf(this.encounter, h.id))?.sheet as UnitSheet | undefined))].filter((s): s is UnitSheet => !!s && have.has(s));
  }
  // Encounter-only VFX atlases and whether the current encounter uses them (W8: released like unit sheets when unused).
  private encounterFx(): [string, [string, string], boolean][] {
    const data = this.encounter;
    return [
      [BOSS_ATLAS, bossAtlasUrls(), usesBossSignature(data)],
      [LAKE_BOSS_ATLAS, lakeBossAtlasUrls(), usesLakeBossSignature(data)],
      [MINE_BOSS_ATLAS, mineBossAtlasUrls(), usesMineBossFx(data)],
      [FOE_SIGNATURE_ATLAS, foeSignatureAtlasUrls(), data.intents.some(i => isFoeSignatureMove(i.name))],
      [SAINT_DANCE_ATLAS, saintDanceAtlasUrls(), data.heroes.some(h => h.actions.some(a => isSdFx(a)))],
    ];
  }
  private optionalUnitsLoaded(): void {
    if (!this.bossArt && this.textures.exists(BOSS_ATLAS)) { this.bossArt = true; this.optionalDirty = true; }
    if (!this.load.isLoading() && this.optionalUnits.complete(this.hasOptionalUnit)) this.optionalDirty = true;
    if (!this.load.isLoading()) {
      for (const key of this.queuedAssets) { if (!this.textures.exists(key)) this.failedAssets.add(key); }
      this.queuedAssets.clear();
    }
    this.checkField();
  }
  private bossArt = false;
  private corpseAlpha(id: string): number {
    const art = artOf(this.encounter, id), key = unitKey(art);
    return key && this.textures.exists(key) ? unitDefinition(art)?.corpseAlpha ?? CORPSE_ALPHA : CORPSE_ALPHA;
  }
  // The actor whose shown stage has passed contact (its `after` state is on screen).
  private resolvedActor: string | undefined;
  // AV07: persistent charge telegraphs, one per boss holding a charged release. Derived from the state shown, so a
  // repaint, reload or resize restores it; release, interruption, down, phase replacement or leaving the field clear it.
  private holds = new Map<string, Phaser.GameObjects.GameObject>();
  // The aura painted with each hold (ground sigil, body glow, motes); disposed with its hold.
  private auras = new Map<string, BossAura>();
  private dropAura(id: string): void { this.auras.get(id)?.dispose(); this.auras.delete(id); }
  // Light aura on every standing boss; the full aura while it holds a charge (owner 2026-11-25). Repainted only when the
  // level or charge changes, so the loops keep running between stages.
  private paintAuras(state: BattleState, wanted: ReadonlyMap<string, ChargeHold>): void {
    const live = new Set<string>();
    for (const foe of this.encounter.enemies) {
      const now = state.enemies.find(e => e.id === foe.id);
      if (!foe.boss || !now || now.absent || now.hp <= 0) continue;
      const body = this.bodies.get(foe.id), box = this.figureBox(foe.id), hold = wanted.get(foe.id), emblem = this.holds.get(foe.id);
      if (!body || !box) continue;
      live.add(foe.id);
      const key = hold && emblem ? `charge:${hold.frame}:${hold.kind}` : 'ambient';
      const current = this.auras.get(foe.id);
      if (current && current.objects.every(o => o.active) && this.auraKeys.get(foe.id) === key) continue;
      this.dropAura(foe.id);
      const sprites = body.list.filter((c): c is Phaser.GameObjects.Image => c instanceof Phaser.GameObjects.Image && /^(unit-pilot-|unit-idle-|battle-)/.test(c.texture.key));
      const moves = [...this.encounter.intents.filter(i => i.sourceId === foe.id).map(i => i.name), ...(this.encounter.phases ?? []).filter(p => p.sourceId === foe.id).map(p => p.name)];
      this.auras.set(foe.id, paintBossAura(this, body, sprites, {
        level: hold && emblem ? 'charge' : 'ambient', palette: artPalette(foe.art) ?? (hold ? auraPalette(hold.frame) : bossPalette(moves)), kind: hold?.kind ?? 'normal',
        left: box.left - body.x, right: box.right - body.x, top: box.top - body.y, feet: box.bottom - body.y,
        emblem: emblem as Phaser.GameObjects.Image | undefined, calm: this.quiet || this.reducedMotion }));
      this.auraKeys.set(foe.id, key);
    }
    for (const id of [...this.auras.keys()]) if (!live.has(id)) { this.dropAura(id); this.auraKeys.delete(id); }
  }
  private auraKeys = new Map<string, string>();
  // Map 5: the Crystal Giant's armour, shown from state while the foe really has `crystalArmor` (crack level = counted hits).
  // It rides in the body container over the figure; the rise, cracks, break and expiry are one-shot cues at contact.
  private armors = new Map<string, Phaser.GameObjects.Image>();
  private paintArmors(state: BattleState): void {
    const ready = this.textures.exists(MINE_BOSS_ATLAS);
    for (const foe of this.encounter.enemies) {
      const frame = ready ? armorFrame(state, this.encounter, foe.id) : undefined, item = this.armors.get(foe.id), body = this.bodies.get(foe.id), slot = this.actorPanels.get(foe.id);
      if (item && (!item.active || item.getData('mineFrame') !== frame || item.parentContainer !== body)) { item.destroy(); this.armors.delete(foe.id); }
      if (!frame || !body || !slot || this.armors.has(foe.id)) continue;
      const drawn = slot.size * unitDisplayRatio(artOf(this.encounter, foe.id));
      const image = this.add.image(0, -drawn * ARMOR_RISE, MINE_BOSS_ATLAS, frame).setScale(drawn * ARMOR_WIDTH / 256).setAlpha(.9);
      image.setData('mineFrame', frame); body.add(image); this.armors.set(foe.id, image);
    }
  }
  private mineLookup: MineLookup = {
    body: id => { const p = this.positions.get(id), slot = this.actorPanels.get(id); return p && slot ? { x: p.x, feetY: p.y, drawn: slot.size * unitDisplayRatio(artOf(this.encounter, id)) } : undefined; },
    point: id => { const a = this.anchor(id), p = this.positions.get(id); return a && p ? { x: a.x, y: a.y, feetY: p.y } : undefined; },
  };
  private paintHolds(): void {
    const view = this.view; if (!view) return;
    this.paintReworkMarks(view.state);
    this.paintArmors(view.state);
    const wanted = new Map(chargeHolds(view.state, this.encounter, this.resolvedActor).map(h => [h.enemyId, h]));
    for (const [id, item] of this.holds) if (wanted.get(id)?.frame !== item.getData('holdFrame') || !item.active) { this.tweens.killTweensOf(item); item.destroy(); this.holds.delete(id); }
    for (const [id, hold] of wanted) {
      if (this.holds.has(id)) continue;
      const body = this.bodies.get(id), box = this.figureBox(id), slot = this.actorPanels.get(id);
      if (!body || !box || !slot) continue;
      // On the rendered lower chest, a little toward the heroes, never over the face or the name/HP labels. It stays inside
      // the figure's box (the old forward-edge spot left most of it beside the Briar Lord/Shadow Serpent, off the body).
      // The World Boss trio's holds use their layer anchor instead (Mountain Fall: forward chest; Wing Gathering: shoulder core).
      const scale = Phaser.Math.Clamp(slot.size / 96, .7, 1.25), at = this.bossAnchor(id), placed = at && holdPlacement(at, hold, scale);
      const facing = this.encounter.heroes.some(h => h.id === id) ? 1 : -1;
      const x = placed ? placed.x - body.x : (box.left + box.right) / 2 - body.x + facing * (box.right - box.left) * HOLD_FORWARD;
      const y = placed ? placed.y - body.y : box.top - body.y + (box.bottom - box.top) * .55;
      const width = placed?.width ?? 90 * scale / (111 / 96);
      let item: Phaser.GameObjects.Image | Phaser.GameObjects.Graphics;
      if (this.textures.exists(BOSS_ATLAS)) item = this.add.image(x, y, BOSS_ATLAS, hold.frame).setScale(width / 256);
      else {
        // Fallback keys by shape, not colour: rigid interlocked teeth for an unstoppable release, a cracked ring with a
        // jagged gap for a breakable charge, open curves otherwise.
        const g = this.add.graphics().setPosition(x, y), r = width * .32;
        g.lineStyle(3, hold.kind === 'unstoppable' ? 0xf4e3ff : 0xd8c4ff, .95);
        if (hold.kind === 'breakable') {
          g.beginPath(); g.arc(0, 0, r, .5, 5.4); g.strokePath();
          g.strokePoints([new Phaser.Math.Vector2(r * .9, -r * .4), new Phaser.Math.Vector2(r * .45, -r * .1), new Phaser.Math.Vector2(r * .75, r * .1), new Phaser.Math.Vector2(r * .35, r * .45)], false);
        } else if (hold.kind === 'unstoppable') for (const d of [-1, 1]) {
          g.strokePoints([new Phaser.Math.Vector2(d * r * .35, -r), new Phaser.Math.Vector2(d * r, -r), new Phaser.Math.Vector2(d * r * .7, -r * .5), new Phaser.Math.Vector2(d * r, 0),
            new Phaser.Math.Vector2(d * r * .7, r * .5), new Phaser.Math.Vector2(d * r, r), new Phaser.Math.Vector2(d * r * .35, r)], false);
        } else for (const a of [0, 2.1, 4.2]) { g.beginPath(); g.arc(0, 0, r, a, a + 1.4); g.strokePath(); }
        item = g;
      }
      item.setData('holdFrame', hold.frame).setData('holdKind', hold.kind);
      body.add(item); this.holds.set(id, item);
      // Normal and breakable holds breathe gently; unstoppable brackets stay rigid. Reduced motion and quiet keep all still.
      if (hold.kind !== 'unstoppable' && !this.quiet && !this.reducedMotion) this.idle.push(this.tweens.add({ targets: item, alpha: { from: 1, to: .85 }, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' }));
    }
    this.paintAuras(view.state, wanted);
  }
  private reworkEmblems = new Set<Phaser.GameObjects.Image>();
  private paintReworkMarks(state: BattleState): void {
    for (const image of this.reworkEmblems) image.destroy();
    this.reworkEmblems.clear();
    if (!this.textures.exists(REWORK_ATLAS)) return;
    for (const mark of reworkMarks(state)) {
      const body = this.bodies.get(mark.id), at = this.songAnchor(mark.id, mark.spot), slot = this.actorPanels.get(mark.id);
      if (!body || !at || !slot) continue;
      const size = 28;
      for (let i = 0; i < mark.count; i++) {
        const image = this.add.image(at.x - body.x + (i - (mark.count - 1) / 2) * (size + 2), at.y - body.y + slot.size * .15, REWORK_ATLAS, mark.frame).setDisplaySize(size,size);
        image.setData('reworkEmblem', mark.frame); body.add(image); this.reworkEmblems.add(image);
      }
    }
  }
  // Rendered landmarks for the boss-signature family: chest, feet and the facing side.
  private summonSlots = new Map<string, FieldSlot>();
  bossAnchor(id: string): BossPoint | undefined {
    const box = this.figureBox(id), slot = this.actorPanels.get(id); if (!box || !slot) return;
    return { x: (box.left + box.right) / 2, y: box.top + (box.bottom - box.top) * .5, feetY: box.bottom, size: slot.size, side: this.encounter.heroes.some(h => h.id === id) ? 1 : -1 };
  }
  private lakeBossAnchor = (id: string): BossPoint | undefined => {
    const slot = this.summonSlots.get(id);
    return this.bossAnchor(id) ?? (slot && { x: slot.x, y: slot.y - slot.size / 2, feetY: slot.y, size: slot.size, side: -1 });
  };
  // A missed resize notification would leave the canvas stretched against the DOM targets;
  // re-measure the arena twice a second while the battle renders.
  update(time: number, delta: number): void {
    if (this.battleVisible && this.optionalRequest) { this.optionalRequest = false; this.requestOptionalUnits(); }
    this.unitAnimation.update(delta);
    this.heroLife.update(delta);
    if (this.barrierGlow.size) {
      this.lifeClock += delta;
      const pulse = .55 + .25 * Math.sin(this.lifeClock / 1400 * Math.PI * 2);
      for (const glow of this.barrierGlow.values()) if (glow.visible) glow.setAlpha(pulse);
    }
    for (const image of this.songFloor) (image.getData('songFollow') as (() => void) | undefined)?.();
    for (const image of [...(this.healingLayer?.list ?? []), ...(this.effects?.list ?? []), ]) {
      const follow = image.getData('healingFollow') as (() => void) | undefined;
      follow?.();
      (image.getData('projectileFollow') as (() => void) | undefined)?.();
      (image.getData('earthFollow') as (() => void) | undefined)?.();
      (image.getData('alchemyFollow') as (() => void) | undefined)?.();
      (image.getData('sealFollow') as (() => void) | undefined)?.();
      (image.getData('commandFollow') as (() => void) | undefined)?.();
      (image.getData('basicFollow') as (() => void) | undefined)?.();
      (image.getData('foeSigFollow') as (() => void) | undefined)?.();
      (image.getData('songFollow') as (() => void) | undefined)?.();
    }
    // Adopt newly decoded art only at a safe boundary, never repaint an actor mid-attack.
    if (this.optionalDirty && !this.stageActive && this.view) this.paint();
    if (time < this.nextSizeCheck) return;
    this.nextSizeCheck = time + 500;
    this.fit();
  }
  sync(view: SceneView, repaint = true): void {
    const previous = this.view?.state;
    this.view = view;
    if (!this.ready) return;
    const summoned = view.state.enemies.filter(e => !e.absent && !this.bodies.has(e.id));
    // A shove or its end moves two foes between rows.
    const swaps = (s?: BattleState) => s?.enemies.map(e => e.shoved ? `${e.id}>${e.shoved.partnerId ?? ''}` : '').join(',');
    // Perf R6: choosing a hero, skill or target no longer rebuilds an identical quiet field.
    const same = repaint && this.fieldIdle() && this.paintKey(view) === this.paintedKey;
    if ((repaint && !same) || summoned.some(e => !this.summonSlots.has(e.id)) || swaps(previous) !== swaps(view.state)) {
      this.paint();
      this.applyLife();
      return;
    }
    this.applyLife();
    // Fill an already reserved cell at contact while the caster's animation and VFX are active.
    for (const foe of summoned) {
      const slot = this.summonSlots.get(foe.id)!;
      this.summonSlots.delete(foe.id);
      this.actorPanels.set(foe.id, slot);
      this.actor(foe.id, slot, foe.hp, true);
    }
    this.syncBodies(previous, view);
    if (summoned.length) { this.layer?.sort('depth'); this.onLayout(); }
  }
  private paintedKey = '';
  private paintKey(view: SceneView): string {
    const s = view.state;
    return [this.viewW, this.viewH, this.dpr, view.activeActorId ?? '', view.activeTargetId ?? '',
      ...s.heroes.map(h => `${h.id}:${h.hp > 0 ? 1 : 0}`), ...s.enemies.map(e => `${e.id}:${e.absent ? 'a' : e.hp > 0 ? 1 : 0}:${e.shoved?.partnerId ?? ''}`)].join('|');
  }
  // Nothing is playing: no stage, timer, shake, fall, placed cue or effect layer that a paint would have to stop.
  private fieldIdle(): boolean {
    return !this.stageActive && !this.effectTimers.size && !this.shaking && !this.falling.size && !this.placed.length
      && this.resolvedActor === undefined && this.unitAnimation.still && !this.effects && !this.healingLayer && !this.songFloor.size && !this.optionalDirty;
  }
  private syncBodies(previous: BattleState | undefined, view: SceneView): void {
    this.paintHolds();
    for (const [id, body] of this.bodies) {
      const hp = [...view.state.heroes, ...view.state.enemies].find(a => a.id === id)?.hp ?? 0;
      const oldHp = [...(previous?.heroes ?? []), ...(previous?.enemies ?? [])].find(a => a.id === id)?.hp;
      if (oldHp !== undefined && (oldHp > 0) !== (hp > 0)) this.unitAnimation.reset(id);
      const involved = !view.activeActorId || id === view.activeActorId || id === view.activeTargetId;
      // AV08: an actor that falls on this frame keeps its full body through the down motion; play() dims it afterwards.
      if (oldHp !== undefined && oldHp > 0 && hp <= 0 && !this.reducedMotion) { this.falling.add(id); body.setAlpha(involved ? 1 : .55); continue; }
      if (hp > 0) this.falling.delete(id);
      if (!this.falling.has(id)) body.setAlpha(hp <= 0 ? this.corpseAlpha(id) : involved ? 1 : .55);
    }
  }
  private paint(): void {
    if (!this.view) return;
    this.optionalDirty = false; this.paintedKey = this.paintKey(this.view);
    this.stopEffects(); this.unitAnimation.clear(); this.heroLife.clear(); this.bodies.clear();
    for (const child of this.finaleLayer?.list ?? []) this.tweens.killTweensOf(child);
    this.dropFlashes(); this.barrierGlow.clear(); this.readyRing.clear(); this.finaleLayer = undefined;
    if (this.view.state.outcome === 'active') { this.finale = undefined; this.unitAnimation.setLoops(!(this.reducedMotion || this.quiet)); }
    for (const t of this.idle) t.remove(); this.idle = [];
    // The camera only carries the pixel-ratio zoom; clear any effect so art and DOM targets share one origin.
    // The camera stays at its defaults; the root container alone carries the pixel-ratio scale,
    // so art, input zones and the DOM targets (CSS pixels) share one origin.
    this.cameras.main.resetFX().setZoom(1).setScroll(0, 0);
    this.root ??= this.add.container(0, 0);
    this.root.setPosition(0, 0).setScale(this.dpr);
    this.layer?.destroy();
    // Old bodies are gone; release only optional textures absent from the new encounter.
    for (const name of this.optionalUnits.unused(this.hasOptionalUnit)) this.textures.remove(`unit-pilot-${name}`);
    const cheers = new Set(this.victoryNeeded());
    for (const sheet of victorySheets()) if (!cheers.has(sheet) && this.textures.exists(victoryKey(sheet))) { this.textures.remove(victoryKey(sheet)); this.queuedAssets.delete(victoryKey(sheet)); }
    const loops = new Set(this.idleNeeded());
    for (const sheet of idleSheets()) if (!loops.has(sheet) && this.textures.exists(idleKey(sheet))) { this.textures.remove(idleKey(sheet)); this.queuedAssets.delete(idleKey(sheet)); }
    // W8 (A11): the same for encounter-only VFX atlases, so a run of different encounters never accumulates them.
    // Holds live inside the destroyed bodies; effects were stopped by setEncounter.
    if (!this.load.isLoading()) for (const [key, , used] of this.encounterFx()) if (!used && this.textures.exists(key)) {
      this.textures.remove(key); if (key === BOSS_ATLAS) this.bossArt = false;
    }
    this.layer = this.add.container(0, 0); this.root.addAt(this.layer, 0);
    this.positions.clear(); this.actorTargets.clear(); this.actorPanels.clear();
    const w = this.viewW, h = this.viewH;
    const bg = this.add.graphics(); this.layer.add(bg);
    // A spear's shove (save v50) swaps a foe with its column partner until the shoved foe's turn ends: draw both where
    // the rules say they stand.
    const at = (id: string) => standSlotId(this.view!.state, id);
    const plan = slotPlan(this.encounter.heroes, this.encounter.enemies.map(e => ({ ...e, id: at(e.id) })), new Set(this.encounter.phases?.flatMap(p => p.summon ?? []).map(at)));
    // Fit painted figures and their front HP bands using per-illustration headroom.
    const rise = new Map([...plan.heroSlots].map(([id, slot]) => [slot, figureRise(artOf(this.encounter, id))] as const)
      .concat(this.encounter.enemies.map(e => [FOE_SLOT_INDEX[at(e.id)]!, fieldFigureRise(artOf(this.encounter, e.id))] as const)));
    const rightReach = new Map<number, number>();
    for (const e of this.encounter.enemies) {
      const reach = lakeFoeRightReach.get(e.art ?? e.id);
      if (reach !== undefined) rightReach.set(FOE_SLOT_INDEX[at(e.id)]!, reach);
    }
    const slots = fieldSlots(w, h, { ...plan, rise, rightReach }), heroSlots = plan.heroSlots;
    this.petPosition = this.encounter.pet && plan.petSlot !== undefined ? slots[plan.petSlot] : undefined;
    for (const [i, hero] of this.encounter.heroes.entries()) {
      const slot = slots[heroSlots.get(hero.id)!]!;
      this.actorPanels.set(hero.id, slot);
      this.actor(hero.id, slot, this.view.state.heroes[i]!.hp, false);
    }
    this.summonSlots.clear();
    for (const [i, enemy] of this.encounter.enemies.entries()) {
      const index = FOE_SLOT_INDEX[at(enemy.id)]!;
      const slot = slots[index]!;
      if (this.view.state.enemies[i]!.absent) {
        if (plan.used.includes(index)) this.summonSlots.set(enemy.id, slot);
        continue;
      }
      this.actorPanels.set(enemy.id, slot);
      this.actor(enemy.id, slot, this.view.state.enemies[i]!.hp, true);
    }
    this.holds.clear(); this.armors.clear(); for (const id of [...this.auras.keys()]) this.dropAura(id); this.paintHolds();
    this.measureCrowns();
    if (this.finale === 'defeat') this.slump(false);
    // Every repaint (including the background one when optional art arrives) re-applies the shown state to hero life.
    this.applyLife();
    this.layer.sort('depth'); this.onLayout();
  }
  // Boss crown spots (CSS px, canvas space): centred over the rendered figure, just above its top. Measured on the resting
  // pose when the field is laid out (the art's own height varies a lot: Valdrakk's wings and Morvane's crest rise far
  // above the layout box the crown used before, which left it inside the body).
  private crowns = new Map<string, { x: number; y: number }>();
  private measureCrowns(): void {
    this.crowns.clear();
    for (const foe of this.encounter.enemies) {
      if (!foe.boss) continue;
      const box = this.figureBox(foe.id); if (!box) continue;
      this.crowns.set(foe.id, { x: (box.left + box.right) / 2, y: Math.max(CROWN_HEIGHT, box.top - 2) });
    }
  }
  crownSpot(id: string): { x: number; y: number } | undefined { return this.crowns.get(id); }
  private actor(id: string, slot: FieldSlot, hp: number, enemy: boolean): void {
    const { x, y, size } = slot;
    this.positions.set(id, { x, y });
    // Sort bodies by their feet rather than roster insertion order.
    const body = this.add.container(x, y).setDepth(y); this.layer!.add(body);
    this.bodies.set(id, body);
    const info = this.add.container(x, y).setDepth(this.viewH + 1); this.layer!.add(info);
    const involved = !this.view!.activeActorId || id === this.view!.activeActorId || id === this.view!.activeTargetId;
    body.setAlpha(hp <= 0 ? this.corpseAlpha(id) : involved ? 1 : 0.55);
    info.setAlpha(hp <= 0 ? 0.4 : involved ? 1 : 0.75);
    const g = this.add.graphics(); body.add(g);
    // A neutral contact shadow is separate from the DOM front-only HP arc.
    g.fillStyle(0x07131f, .5); g.fillEllipse(0, 0, size * .6, size * .1);
    const key = artOf(this.encounter, id); const art = actorArt[key]!;
    const ratio = unitDisplayRatio(key);
    // Packed animation atlases already face their side (A9 Matriarch, A10 Raider); only the static seed cell is mirrored.
    const pilot = unitKey(key), framed = !!pilot && this.textures.exists(pilot);
    // Lazy mode: a still sheet that has not arrived yet draws Phaser's blank texture (never a missing-frame lookup);
    // the field repaints when it lands, before Start is enabled.
    const still = `battle-${art.sheet}`, waiting = !framed && !this.textures.exists(still);
    const sprite = this.add.image(0, 0, framed ? pilot : waiting ? '__DEFAULT' : still, framed ? hp <= 0 ? unitDownFrame(key) : 0 : waiting ? undefined : art.frame)
      .setOrigin(.5, framed ? unitSoleOrigin(key) : actorFootOrigins[key] ?? 1).setDisplaySize(size * (framed ? ratio : staticDisplayRatio(key)), size * (framed ? ratio : staticDisplayRatio(key))).setFlipX(!framed && mirroredArt.has(key));
    if (waiting) sprite.setVisible(false);
    body.add(sprite);
    const nextFrame = framed ? this.add.image(0, 0, pilot, 0)
      .setOrigin(sprite.originX, sprite.originY).setDisplaySize(size * ratio, size * ratio).setFlipX(sprite.flipX).setVisible(false) : undefined;
    if (nextFrame) body.add(nextFrame);
    const alive = () => [...(this.view?.state.heroes ?? []), ...(this.view?.state.enemies ?? [])].some(a => a.id === id && a.hp > 0);
    const idleStart = this.idle.length;
    if (hp > 0) this.liven(id, body, sprite, size, enemy, id === this.view!.activeActorId);
    const idleTweens = this.idle.slice(idleStart);
    const hero = enemy ? undefined : this.encounter.heroes.find(h => h.id === id);
    if (hero && hp > 0) {
      // Barrier glow sits behind the sprite, above the contact shadow; shown only while the shown state has a barrier.
      const glow = this.add.graphics().setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
      glow.fillStyle(0x8fe3ff, .10).fillEllipse(0, -size * .44, size * .62, size * .92);
      glow.lineStyle(1.5, 0xa8ecff, .55).strokeEllipse(0, -size * .44, size * .62, size * .92);
      glow.lineStyle(2, 0xa8ecff, .45).strokeEllipse(0, 0, size * .66, size * .14);
      body.addAt(glow, 1); this.barrierGlow.set(id, glow);
      // The turn owner's light (owner 2026-12-05, docs/validation/battle-art-direction): a small still mint ring at the feet
      // while the player chooses; a short sparkle when the turn starts (turnFlash). No body motion.
      const ring = this.add.graphics().setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
      ring.fillStyle(TURN_RING, .12).fillEllipse(0, 0, size * .62, size * .14);
      ring.lineStyle(1.5, TURN_RING_EDGE, .8).strokeEllipse(0, 0, size * .62, size * .14);
      ring.setData('ringSize', size);
      body.addAt(ring, 1); this.readyRing.set(id, ring);
      const definition = unitDefinition(key), loopKey = definition?.drawnIdle && idleKey(definition.sheet as UnitSheet);
      this.heroLife.bind(id, sprite, definition?.idleLoop ? false : loopKey ? () => !this.textures.exists(loopKey) : true);
    }
    this.unitAnimation.bind(id, body, size, paused => {
      this.heroLife.pause(id, paused || !alive());
      for (const tween of idleTweens) { if (paused || !alive()) tween.pause(); else tween.resume(); }
    }, nextFrame ? unitFrameView(key, sprite, nextFrame, alive, () => {
      nextFrame.setPosition(sprite.x, sprite.y).setScale(sprite.scaleX, sprite.scaleY).setRotation(sprite.rotation).setFlipX(sprite.flipX);
      nextFrame.setTint(sprite.tintTopLeft).setTintMode(sprite.tintMode);
    }, this.drawnIdle(key, pilot)) : undefined);
    const hitWidth = Math.max(44, Math.min(72, size * .7));
    const hitHeight = Math.max(44, size * .9);
    this.actorTargets.set(id, { x: x - hitWidth / 2, y: y + sprite.y - hitHeight, width: hitWidth, height: hitHeight });
    const hit = this.add.zone(0, sprite.y, Math.max(64, size * 0.7), size).setOrigin(0.5, 1).setInteractive({ useHandCursor: true });
    // Input stays at the slot origin while the disposable body lunges/recoils.
    hit.on('pointerdown', () => this.choose(id)); info.add(hit);
  }
  // Idle life: gentle breathing and rift motes; no rear ring behind the front-only HP arc.
  private liven(id: string, body: Phaser.GameObjects.Container, sprite: Phaser.GameObjects.Image, size: number, enemy: boolean, active: boolean): void {
    if (this.quiet || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const phase = [...id].reduce((a, c) => a + c.charCodeAt(0), 0) % 1000;
    const sx = sprite.scaleX, sy = sprite.scaleY;
    // Heroes breathe through HeroLife (per class, per frame); foes keep the shared breath.
    if (enemy) this.idle.push(this.tweens.add({ targets: sprite, scaleY: sy * 1.022, scaleX: sx * .992, duration: 1500 + phase % 600, delay: phase, yoyo: true, repeat: -1, ease: 'Sine.InOut' }));
    // Rift motes: a few sparks drifting up through each foe.
    const motes = enemy ? 4 : active ? 3 : 0;
    for (let i = 0; i < motes; i++) {
      const dot = this.add.circle(0, 0, enemy ? 2.2 : 1.8, enemy ? 0xd9b8ff : 0xfff1c4, .9).setBlendMode(Phaser.BlendModes.ADD); body.add(dot);
      const x0 = (((phase * (i + 3)) % 100) / 100 - .5) * size * .6; const y0 = -size * (.1 + ((phase + i * 37) % 30) / 100);
      dot.setPosition(x0, y0).setAlpha(0);
      this.idle.push(this.tweens.add({ targets: dot, y: y0 - size * .45, x: x0 + (i % 2 ? 8 : -8), alpha: { from: 0, to: .9, yoyo: true }, duration: 2200 + i * 350, delay: i * 520 + phase % 400, repeat: -1, ease: 'Sine.Out' }));
    }
  }
  // Impact shake moves the field layer, never the camera: the camera carries the
  // devicePixelRatio zoom, and a camera shake left the art offset from the DOM targets.
  // P2-2: trauma-based (impact-shake.ts) — a new hit adds to what is left instead of restarting the shake.
  private shake(amount: number): void {
    const layer = this.layer; if (!layer) return;
    const trauma = addTrauma(this.shaking ? this.trauma : 0, amount);
    if (this.shaking) this.shaking.stop();
    layer.setPosition(0, 0); this.trauma = trauma;
    this.shaking = this.tweens.addCounter({
      from: trauma, to: 0, duration: shakeMs(trauma),
      onUpdate: tween => { this.trauma = tween.getValue()!; if (layer.active) { const o = shakeOffset(this.trauma, this.time.now / 1000); layer.setPosition(o.x, o.y); } },
      onComplete: () => { this.trauma = 0; if (layer.active) layer.setPosition(0, 0); },
      onStop: () => { if (layer.active) layer.setPosition(0, 0); },
    });
  }
  // P2-2 part 2: hold the contact frame. The pause waits for one update so every new tween and pose has painted its
  // first frame; tweens, timers and unit motion then resume where they were (the paused span is not counted).
  private hitStop(ms: number): void {
    const token = ++this.hitStopToken; if (ms <= 0) return;
    this.events.once('postupdate', () => {
      if (token !== this.hitStopToken || !this.stageActive || this.scene.isPaused()) return;
      // The pause applies on the next scene-manager step; the hold is timed from when it actually starts.
      this.events.once('pause', () => setTimeout(() => { if (token === this.hitStopToken && this.scene.isPaused()) this.scene.resume(); }, ms));
      this.scene.pause();
    });
  }
  stopEffects(): void {
    this.stageActive = false;
    this.hitStopToken++; if (this.scene?.isPaused()) this.scene.resume();
    this.unitAnimation.settle();
    for (const timer of this.effectTimers) timer.remove(false);
    this.effectTimers.clear();
    if (this.shaking) { this.shaking.stop(); this.shaking = undefined; } this.trauma = 0;
    for (const id of this.falling) this.bodies.get(id)?.setAlpha(this.corpseAlpha(id));
    this.falling.clear(); this.placed = []; this.resolvedActor = undefined;
    for (const [id, body] of this.bodies) {
      this.tweens.killTweensOf(body);
      const origin = this.positions.get(id); if (origin) body.setPosition(origin.x, origin.y);
      for (const child of body.list) if (child instanceof Phaser.GameObjects.Image) child.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
    }
    for (const layer of [this.effects, this.healingLayer]) {
      if (!layer) continue;
      for (const child of layer.list) this.tweens.killTweensOf(child);
      layer.destroy();
    }
    this.effects = undefined; this.healingLayer = undefined;
    // Song/shadow floor layers live inside their unit's body (above its contact shadow, behind the sprite), so remove them explicitly.
    for (const image of [...this.songFloor]) { this.tweens.killTweensOf(image); image.destroy(); }
  }
  private later(ms: number, run: () => void): void {
    const timer = this.time.delayedCall(ms, () => { this.effectTimers.delete(timer); run(); });
    this.effectTimers.add(timer);
  }
  configureEffects(prefs: CombatPrefs, reducedMotion: boolean): void {
    if (reducedMotion || prefs.intensity === 'reduced') this.unitAnimation.settle();
    this.unitAnimation.setLoops(!(reducedMotion || prefs.intensity === 'reduced'));
    this.quiet = prefs.intensity === 'reduced'; this.reducedMotion = reducedMotion;
    this.applyLife();
  }
  private get lifeOn(): boolean { return !this.quiet && !this.reducedMotion && !window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
  // Project the shown state into hero life: alive, low HP, barrier and turn owner. Never reads ahead of playback.
  private applyLife(): void {
    const view = this.view; if (!view) return;
    const on = this.lifeOn; this.heroLife.setEnabled(on);
    const s = view.state;
    for (const [i, def] of this.encounter.heroes.entries()) {
      const hero = s.heroes[i]; if (!hero) continue;
      const alive = hero.hp > 0;
      this.heroLife.set(def.id, { alive, low: alive && hero.hp < def.maxHp * LOW_HP });
      this.barrierGlow.get(def.id)?.setVisible(on && alive && hero.barrier > 0);
      // The ring is a still shape, so reduced motion and low intensity keep it; only the entry sparkle needs motion.
      this.readyRing.get(def.id)?.setVisible(alive && def.id === view.readyId);
    }
    const ready = view.readyId;
    if (ready !== this.lastReady) {
      this.lastReady = ready;
      if (ready && on && s.heroes.some(h => h.id === ready && h.hp > 0)) this.turnFlash(ready);
    }
  }
  private lastReady: string | undefined;
  private flashes = new Set<Phaser.GameObjects.GameObject>();
  private readonly flashLog: string[] = [];
  private dropFlashes(): void { for (const item of this.flashes) { this.tweens.killTweensOf(item); item.destroy(); } this.flashes.clear(); }
  // Turn entry: the ring swells once from the feet and three small sparks rise and fade (~0.4 s), then only the still ring stays.
  private turnFlash(id: string): void {
    const ring = this.readyRing.get(id), body = this.bodies.get(id); if (!ring || !body) return;
    const size = ring.getData('ringSize') as number;
    this.dropFlashes(); this.flashLog.push(id);
    const wave = this.add.graphics().setBlendMode(Phaser.BlendModes.ADD);
    wave.lineStyle(2, TURN_RING_EDGE, .9).strokeEllipse(0, 0, size * .62, size * .14);
    wave.setScale(.55); body.addAt(wave, body.getIndex(ring) + 1); this.flashes.add(wave);
    this.tweens.add({ targets: wave, scale: 1.18, alpha: 0, duration: 380, ease: 'Cubic.Out', onComplete: () => { this.flashes.delete(wave); wave.destroy(); } });
    for (const [i, dx] of [-.24, .05, .27].entries()) {
      const spark = this.add.star(size * dx, -size * (.02 + i * .03), 4, 1.2, 3.6, TURN_RING_EDGE, 1).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0);
      body.add(spark); this.flashes.add(spark);
      this.tweens.add({ targets: spark, y: spark.y - size * .14, alpha: { from: 1, to: 0 }, angle: 45, delay: 40 + i * 50, duration: 360, ease: 'Sine.Out',
        onComplete: () => { this.flashes.delete(spark); spark.destroy(); } });
    }
  }
  /** QA: hero life as the scene applies it (enabled, weights, glow, ready ring, sprite transform, finale sparkles). */
  lifeProbe(): { enabled: boolean; finale?: Finale; turnFlashes: string[]; cheers: string[]; sparkles: { alpha: number; x: number; y: number; visible: boolean }[]; heroes: Record<string, { low: number; on: number; glow: boolean; ring: boolean; flash: boolean; rotation: number; x: number; y: number; sx: number; sy: number; bodyY: number; texture: string; frame: string }> } {
    const heroes: ReturnType<BattleScene['lifeProbe']>['heroes'] = {};
    for (const def of this.encounter.heroes) {
      const w = this.heroLife.weights(def.id), body = this.bodies.get(def.id), sprite = bodySprite(body); if (!w || !sprite || !body) continue;
      heroes[def.id] = { ...w, glow: !!this.barrierGlow.get(def.id)?.visible, ring: !!this.readyRing.get(def.id)?.visible, flash: [...this.flashes].some(f => f.parentContainer === body),
        rotation: sprite.rotation, x: sprite.x, y: sprite.y, sx: sprite.scaleX, sy: sprite.scaleY, bodyY: body.y - (this.positions.get(def.id)?.y ?? body.y),
        texture: sprite.texture.key, frame: String(sprite.frame.name) };
    }
    const sparkles = (this.finaleLayer?.list ?? []).map(g => { const o = g as Phaser.GameObjects.Star; return { alpha: o.alpha, x: o.x, y: o.y, visible: o.visible }; });
    return { enabled: this.heroLife.active && this.lifeOn, finale: this.finale, turnFlashes: [...this.flashLog], cheers: victorySheets().filter(v => this.textures.exists(victoryKey(v))), sparkles, heroes };
  }
  /** Item 6: the end-of-battle cheer (code-drawn sparkles over each standing hero, one by one; no hop, owner 2026-11-27) or
   *  collapse (heroes sink). Drawn `victory` frames, when a unit has them, play as its cheer. */
  finish(outcome: Finale): void {
    this.finale = outcome;
    if (!this.ready || !this.lifeOn) return;
    if (outcome === 'defeat') { this.slump(true); return; }
    // Drawn idle loops stop (back on the idle frame) before any cheer takes over its sprite; the next battle restores them.
    this.unitAnimation.setLoops(false);
    this.finaleLayer?.destroy();
    this.finaleLayer = this.add.container(0, 0).setDepth(this.viewH + 2); this.layer?.add(this.finaleLayer);
    const standing = this.encounter.heroes.filter((_, i) => (this.view?.state.heroes[i]?.hp ?? 0) > 0)
      .sort((a, b) => (this.positions.get(a.id)?.x ?? 0) - (this.positions.get(b.id)?.x ?? 0));
    for (const [n, hero] of standing.entries()) {
      const body = this.bodies.get(hero.id), at = this.positions.get(hero.id), slot = this.actorPanels.get(hero.id);
      if (!body || !at || !slot) continue;
      const delay = 120 + n * 170;
      const definition = unitDefinition(artOf(this.encounter, hero.id)), cheer = definition?.victory, sprite = bodySprite(body);
      const key = definition && victoryKey(definition.sheet as UnitSheet);
      if (cheer && key && sprite && /^unit-(pilot|idle)-/.test(sprite.texture.key) && this.textures.exists(key)) {
        // Drawn cheer: played once from the idle, then held on its last frame until the field is repainted. The cheer cells
        // share the idle's 512 source size, so the sprite keeps its display size and sole origin.
        this.tweens.addCounter({ from: 0, to: cheer.frames.length - .001, delay, duration: cheer.frames.length * cheer.frameMs,
          onUpdate: t => { if (sprite.active) sprite.setTexture(key, String(cheer.frames[Math.floor(t.getValue()!)])); } });
      }
      this.sparkle(at.x, at.y - slot.size * .9, slot.size, delay);
    }
  }
  private sparkle(x: number, y: number, size: number, delay: number): void {
    const layer = this.finaleLayer; if (!layer) return;
    const colors = [0xfff1c4, 0xffd36b, 0xbfefff];
    for (let i = 0; i < 8; i++) {
      const r = 4 + (i % 3) * 1.5, g = this.add.star(0, 0, 4, r * .45, r * 2, colors[i % 3]!).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0);
      const a = -Math.PI / 2 + (i - 3.5) * .4, d = size * (.32 + (i % 2) * .16);
      g.setPosition(x, y); layer.add(g);
      this.tweens.add({ targets: g, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, angle: 90, alpha: { from: 1, to: 0 }, delay: delay + i * 30, duration: 720, ease: 'Quad.Out', onComplete: () => g.destroy() });
    }
  }
  // Defeat: every hero sinks a little lower and slumps. `animate` false re-applies the end pose after a repaint.
  private slump(animate: boolean): void {
    if (!this.lifeOn) return;
    for (const [n, hero] of this.encounter.heroes.entries()) {
      const body = this.bodies.get(hero.id), at = this.positions.get(hero.id), slot = this.actorPanels.get(hero.id);
      if (!body || !at || !slot) continue;
      const end = { y: at.y + 4 * Math.min(1.25, Math.max(.7, slot.size / 96)), scaleY: .95, alpha: body.alpha * .85 };
      if (animate) this.tweens.add({ targets: body, ...end, delay: 80 + n * 110, duration: 650, ease: 'Sine.Out' });
      else body.setPosition(at.x, end.y).setScale(1, end.scaleY).setAlpha(end.alpha);
    }
  }
  private anchor(id: string | undefined): { x: number; y: number } | undefined {
    const slot = this.actorPanels.get(id ?? '');
    return slot ? { x: slot.x, y: slot.y - slot.size * .48 } : undefined;
  }
  // Layered skill effects (A8, Bolt first) draw into the same effect layer, sized from the actor's slot.
  private defensePoint = (id:string) => {
    const body=this.anchor(id),slot=this.actorPanels.get(id);
    return body&&slot?{...body,footY:slot.y}:undefined;
  };
  // Unit-local sole position, including cast/reaction/idle offsets and field shake.
  // Input/HP stay at the stationary slot; healing paint follows the rendered unit instead.
  healingAnchor(id: string) {
    const body = this.bodies.get(id), slot = this.actorPanels.get(id);
    if (!body || !slot) return;
    const sprite = bodySprite(body) as Phaser.GameObjects.Image | undefined;
    const foot = body.getLocalTransformMatrix().transformPoint(sprite?.x ?? 0, sprite?.y ?? 0);
    return { x: foot.x + (this.layer?.x ?? 0), footY: foot.y + (this.layer?.y ?? 0), y: foot.y - slot.size * .48 };
  }
  // Landmarks are transformed with the actual sprite, including pose scale/rotation and root DPR.
  // AV04: a framed body with a release clip lets go at the arrowhead/open hand measured on its release frame; the static
  // seed (atlas missing or held) keeps the older generic landmark.
  projectileAnchor(id: string, from?: Release) {
    const body=this.bodies.get(id),slot=this.actorPanels.get(id);
    const sprite=bodySprite(body) as Phaser.GameObjects.Image|undefined;
    if(!sprite||!slot)return;
    const knife=this.encounter.heroes.find(h=>h.id===id)?.role==='Scout';
    const matrix=sprite.getWorldTransformMatrix(),framed=/^unit-(pilot|idle)-/.test(sprite.texture.key);
    const ratio=framed?unitDisplayRatio(artOf(this.encounter,id)):staticDisplayRatio(artOf(this.encounter,id));
    const point=(x:number,y:number)=>{const p=matrix.transformPoint(x*sprite.width/ratio,y*sprite.height/ratio);return {x:p.x/this.dpr,y:p.y/this.dpr};};
    const at=framed&&from?from.point:[knife?-.4:.36,-(knife?.58:.86)] as const;
    const bodyAt=point(0,-.48),release=point(at[0],at[1]);
    return {...bodyAt,releaseX:release.x,releaseY:release.y,size:slot.size};
  }
  earthAnchor(id:string,skill:EarthSkill,prepare=false){
    const body=this.bodies.get(id),slot=this.actorPanels.get(id);
    const sprite=bodySprite(body) as Phaser.GameObjects.Image|undefined;
    if(!sprite||!slot)return;
    const ratio=/^unit-(pilot|idle)-/.test(sprite.texture.key)?unitDisplayRatio(artOf(this.encounter,id)):staticDisplayRatio(artOf(this.encounter,id));
    const x=prepare?.10:skill==='bash'?-.31:skill==='slam'?-.30:0;
    const y=prepare?-.98:skill==='bash'?-.80:skill==='slam'?-.62:.04;
    const p=sprite.getWorldTransformMatrix().transformPoint(x*sprite.width/ratio,y*sprite.height/ratio);
    return {x:p.x/this.dpr,y:p.y/this.dpr,size:slot.size};
  }
  alchemyAnchor(id:string,skill:AlchemySkill,prepare=false){
    const body=this.bodies.get(id),slot=this.actorPanels.get(id);
    const sprite=bodySprite(body) as Phaser.GameObjects.Image|undefined;
    if(!sprite||!slot)return;
    const ratio=/^unit-(pilot|idle)-/.test(sprite.texture.key)?unitDisplayRatio(artOf(this.encounter,id)):staticDisplayRatio(artOf(this.encounter,id)),matrix=sprite.getWorldTransformMatrix();
    const sole=matrix.transformPoint(0,0),support=skill==='haste'||skill==='fury';
    const rightEdge=sole.x/this.dpr>this.viewW*.76;
    const x=prepare?.10:support?.40:rightEdge?.33:-.46,y=prepare?-.98:support?-.35:-.64;
    const p=matrix.transformPoint(x*sprite.width/ratio,y*sprite.height/ratio);
    return {x:p.x/this.dpr,y:p.y/this.dpr,size:slot.size};
  }
  // Arcane Seal landmarks follow the rendered unit: caster hand, lower torso (waist) or sole contact.
  sealAnchor(id:string,spot:SealSpot){
    const body=this.bodies.get(id),slot=this.actorPanels.get(id);
    const sprite=bodySprite(body) as Phaser.GameObjects.Image|undefined;
    if(!sprite||!slot)return;
    const ratio=/^unit-(pilot|idle)-/.test(sprite.texture.key)?unitDisplayRatio(artOf(this.encounter,id)):staticDisplayRatio(artOf(this.encounter,id)),matrix=sprite.getWorldTransformMatrix();
    const x=spot==='hand'?.36:0,y=spot==='hand'?-.86:spot==='centre'?-.40:.04;
    const p=matrix.transformPoint(x*sprite.width/ratio,y*sprite.height/ratio),sole=matrix.transformPoint(0,0);
    return {x:p.x/this.dpr,y:p.y/this.dpr,size:slot.size,side:(sole.x/this.dpr>this.viewW*.76?-1:1) as 1|-1};
  }
  // Command landmarks (C5.9): upper body, shield front/rim and the resolved foe body; never the floor.
  commandAnchor(id:string,spot:CommandSpot){
    const body=this.bodies.get(id),slot=this.actorPanels.get(id);
    const sprite=bodySprite(body) as Phaser.GameObjects.Image|undefined;
    if(!sprite||!slot)return;
    const ratio=/^unit-(pilot|idle)-/.test(sprite.texture.key)?unitDisplayRatio(artOf(this.encounter,id)):staticDisplayRatio(artOf(this.encounter,id)),matrix=sprite.getWorldTransformMatrix();
    const at={chest:[.08,-.58],forward:[.24,-.60],shield:[.30,-.50],crown:[.28,-.68],foe:[0,-.55]}[spot];
    const p=matrix.transformPoint(at[0]!*sprite.width/ratio,at[1]!*sprite.height/ratio),sole=matrix.transformPoint(0,0);
    return {x:p.x/this.dpr,y:p.y/this.dpr,size:slot.size,side:(sole.x/this.dpr>this.viewW*.76?-1:1) as 1|-1};
  }
  // Foe signature landmarks (AV06) follow the rendered unit: a hero's chest, a foe's forward hand (foes face left) or the sole.
  foeAnchor(id:string,spot:FoeSpot){
    const body=this.bodies.get(id),slot=this.actorPanels.get(id);
    const sprite=bodySprite(body) as Phaser.GameObjects.Image|undefined;
    if(!sprite||!slot)return;
    const ratio=/^unit-(pilot|idle)-/.test(sprite.texture.key)?unitDisplayRatio(artOf(this.encounter,id)):staticDisplayRatio(artOf(this.encounter,id));
    const at={chest:[0,-.50],hand:[-.34,-.62],feet:[0,.04]}[spot];
    const p=sprite.getWorldTransformMatrix().transformPoint(at[0]!*sprite.width/ratio,at[1]!*sprite.height/ratio);
    return {x:p.x/this.dpr,y:p.y/this.dpr,size:slot.size};
  }
  // Song/shadow landmarks (C5.8/C5.9) follow the rendered unit: caster hand, lower torso (waist) or sole contact.
  songAnchor(id:string,spot:SongSpot){
    const body=this.bodies.get(id),slot=this.actorPanels.get(id);
    // Floor layers live inside the body (flagged `songLocal`); the unit's own sprite is the first image that is not one of them.
    const sprite=bodySprite(body) as Phaser.GameObjects.Image|undefined;
    if(!sprite||!slot)return;
    const ratio=/^unit-(pilot|idle)-/.test(sprite.texture.key)?unitDisplayRatio(artOf(this.encounter,id)):staticDisplayRatio(artOf(this.encounter,id)),matrix=sprite.getWorldTransformMatrix();
    const x=spot==='hand'?.36:0,y=spot==='hand'?-.86:spot==='waist'?-.40:.04;
    const p=matrix.transformPoint(x*sprite.width/ratio,y*sprite.height/ratio),sole=matrix.transformPoint(0,0);
    return {x:p.x/this.dpr,y:p.y/this.dpr,size:slot.size,side:(sole.x/this.dpr>this.viewW*.76?-1:1) as 1|-1};
  }
  // Floor layers (rings, pools, wisps) sit in the actor layer just behind the unit they stand under; the shared effect layers
  // are painted behind the whole field and would be hidden by it.
  private songFloor = new Set<Phaser.GameObjects.Image>();
  private songFx(id:string){
    const front=this.fx(id);
    return {front,back:{...front,add:(item:Phaser.GameObjects.Image)=>{
      // The unit whose feet the layer stands under; the layer's follow() sets world coordinates, so offset by the body's origin.
      let owner:Phaser.GameObjects.Container|undefined,best=Infinity;
      for(const body of this.bodies.values()){const d=Math.hypot(body.x-item.x,body.y-item.y);if(d<best){best=d;owner=body;}}
      const sprite=bodySprite(owner);
      if(!owner||!sprite){this.layer?.add(item);return;}
      owner.addAt(item,owner.list.indexOf(sprite));
      const body=owner,follow=item.getData('songFollow') as (()=>void)|undefined;
      item.setData('songLocal',()=>({x:body.x,y:body.y}));
      if(follow)follow();else item.setPosition(item.x-body.x,item.y-body.y);
      this.songFloor.add(item);item.once('destroy',()=>this.songFloor.delete(item));
    }}};
  }
  private sealFx(id:string){return {front:this.fx(id),back:this.projectileFx(id)};}
  private projectileFx(id:string):FxContext {
    return {...this.fx(id),add:item=>{
      if(!this.healingLayer){this.healingLayer=this.add.container(0,0);this.root?.addAt(this.healingLayer,0);}
      this.healingLayer.add(item);
    }};
  }
  private healingFx(id: string): HealingContext {
    return { ...this.fx(id), addRim: item => this.fx(id).add(item), add: item => {
      if (!this.healingLayer) { this.healingLayer = this.add.container(0, 0); this.root?.addAt(this.healingLayer, 0); }
      this.healingLayer.add(item);
    } };
  }
  private fx(id: string | undefined): FxContext {
    const size = this.actorPanels.get(id ?? '')?.size ?? 96;
    return { scene: this, quiet: this.quiet, reduced: this.reducedMotion, scale: Phaser.Math.Clamp(size / 96, .7, 1.25),
      add: (item, life) => { if (life !== undefined) { this.fade(item, life); return; } if (!this.effects) { this.effects = this.add.container(0, 0); this.root?.add(this.effects); } this.effects.add(item); } };
  }
  private fade(item: Phaser.GameObjects.Shape | Phaser.GameObjects.Graphics | Phaser.GameObjects.Text | Phaser.GameObjects.Image, life: number): void {
    if (!this.effects) { this.effects = this.add.container(0, 0); this.root?.add(this.effects); }
    this.effects.add(item);
    if (!this.reducedMotion) this.tweens.add({ targets: item, alpha: 0, duration: life });
  }
  // The painted figure's rendered box (CSS px): a packed frame's trimmed pixels, or the static cell's measured top, after the
  // current pose's scale/rotation, the lunge offset and field shake.
  figureBox(id: string): { left: number; top: number; right: number; bottom: number } | undefined {
    const body = this.bodies.get(id), slot = this.actorPanels.get(id);
    const sprite = bodySprite(body) as Phaser.GameObjects.Image | undefined;
    if (!sprite || !slot) return;
    const frame = sprite.frame, w = frame.realWidth, h = frame.realHeight;
    const art = artOf(this.encounter, id);
    const still = sprite.texture.key === 'battle-worldboss' ? staticActorGeometry(art)?.bounds
      : sprite.texture.key === 'battle-foes3' ? lakeBossStillBounds(art) : undefined;
    const trim = frame.trimmed ? (frame as unknown as { data: { spriteSourceSize: { x: number; y: number; w: number; h: number } } }).data.spriteSourceSize : still;
    const top = trim ? trim.y : (1 - figureRise(art) - (1 - (actorFootOrigins[art] ?? 1))) * h;
    const box = trim ? [trim.x, trim.y, trim.x + trim.w, trim.y + trim.h] : [w * .22, top, w * .78, h * sprite.originY];
    const m = sprite.getWorldTransformMatrix(), xs: number[] = [], ys: number[] = [];
    for (const [u, v] of [[box[0]!, box[1]!], [box[2]!, box[1]!], [box[0]!, box[3]!], [box[2]!, box[3]!]] as const) {
      const p = m.transformPoint((sprite.flipX ? w - u : u) - sprite.originX * w, v - sprite.originY * h);
      xs.push(p.x / this.dpr); ys.push(p.y / this.dpr);
    }
    return { left: Math.min(...xs), top: Math.min(...ys), right: Math.max(...xs), bottom: Math.max(...ys) };
  }
  // AV08: captions stand clear of the speaker's face and weapon, every HP/status panel and foe name, other figures and the
  // captions already shown this stage. Candidates are tried in order and the least-covering one wins.
  private placed: { x: number; y: number; width: number; height: number }[] = [];
  private captionSpot(id: string, width: number, height: number): { x: number; y: number } | undefined {
    const fig = this.figureBox(id), slot = this.actorPanels.get(id);
    if (!fig || !slot) return;
    type Box = { x: number; y: number; width: number; height: number };
    const figH = fig.bottom - fig.top, cx = (fig.left + fig.right) / 2;
    const obstacles: [Box, number][] = [[{ x: fig.left, y: fig.top, width: fig.right - fig.left, height: figH * .42 }, 3]];
    for (const [other, panel] of this.actorPanels) {
      const bar = Math.min(panel.panel.width, 72);
      obstacles.push([{ x: panel.panel.x + (panel.panel.width - bar) / 2, y: panel.panel.y, width: bar, height: panel.panel.height + panel.statusBand }, 3]); // + the status icon band under the track
      if (panel.label) obstacles.push([panel.label, 2]);
      const box = other === id ? undefined : this.figureBox(other);
      if (box) obstacles.push([{ x: box.left, y: box.top, width: box.right - box.left, height: box.bottom - box.top }, 1]);
    }
    for (const box of this.placed) obstacles.push([box, 4]);
    const gap = 4, outward = this.encounter.heroes.some(h => h.id === id) ? -1 : 1;
    const candidates = [
      { x: cx, y: fig.top - gap - height / 2 },
      { x: cx + outward * (width / 2 + (fig.right - fig.left) * .2), y: fig.top - gap - height / 2 },
      { x: cx - outward * (width / 2 + (fig.right - fig.left) * .2), y: fig.top - gap - height / 2 },
      { x: outward < 0 ? fig.left - gap - width / 2 : fig.right + gap + width / 2, y: fig.top + figH * .3 },
      { x: outward < 0 ? fig.right + gap + width / 2 : fig.left - gap - width / 2, y: fig.top + figH * .3 },
      { x: cx, y: fig.top + figH * .62 },
    ];
    let best: { x: number; y: number } | undefined, score = Infinity;
    for (const c of candidates) {
      const x = Phaser.Math.Clamp(c.x, width / 2 + 4, this.viewW - width / 2 - 4), y = Phaser.Math.Clamp(c.y, height / 2 + 2, this.viewH - height / 2 - 2);
      const r = { x: x - width / 2, y: y - height / 2, width, height };
      let cost = Math.abs(x - c.x) + Math.abs(y - c.y);
      for (const [o, weight] of obstacles) {
        const ox = Math.max(0, Math.min(r.x + r.width, o.x + o.width) - Math.max(r.x, o.x)), oy = Math.max(0, Math.min(r.y + r.height, o.y + o.height) - Math.max(r.y, o.y));
        cost += ox * oy * weight;
      }
      if (cost < score - .5) { score = cost; best = { x, y }; }
    }
    return best;
  }
  private caption(id: string, copy: string, color: string, row: number, life: number): void {
    const p = this.anchor(id); if (!p || !copy) return;
    const label = this.text(p.x, Math.max(18, p.y - 22 - row * 23), copy, {
      fontFamily: thaiFont, fontSize: row ? '16px' : '20px', fontStyle: 'bold', color, stroke: '#101c36', strokeThickness: 4,
    }).setOrigin(.5);
    label.setScale(Math.min(1, (this.viewW - 16) / Math.max(1, label.width)));
    const spot = this.captionSpot(id, label.displayWidth, label.displayHeight);
    if (spot) label.setPosition(spot.x, spot.y);
    label.x = Phaser.Math.Clamp(label.x, label.displayWidth / 2 + 4, this.viewW - label.displayWidth / 2 - 4);
    this.placed.push({ x: label.x - label.displayWidth / 2, y: label.y - label.displayHeight / 2 - 8, width: label.displayWidth, height: label.displayHeight + 8 });
    this.fade(label, life);
    // A short rise only: a long float would carry the text back over the face or the panel above.
    if (!this.quiet && !this.reducedMotion) this.tweens.add({ targets: label, y: label.y - 8, duration: life });
  }
  prepare(turn: TurnStage, contactMs: number): void {
    this.stageActive = true; this.resolvedActor = undefined;
    if (!this.ready || !contactMs || this.reducedMotion) return;
    const hitEvent = turn.events.find(e => (e.type === 'damage' || e.type === 'dodge') && e.sourceId === turn.actorId);
    const pose = unitPose(turn, this.encounter);
    if (!this.quiet && pose) {
      const from = this.anchor(turn.actorId), to = this.anchor(hitEvent?.targetId ?? turn.targetId);
      const direction = from && to ? Math.sign(to.x - from.x) : turn.side === 'hero' ? 1 : -1;
      this.unitAnimation.begin(turn.actorId, pose, direction || (turn.side === 'hero' ? 1 : -1), contactMs, this.framedClip(artOf(this.encounter, turn.actorId), turn.action, turn.intent?.name));
    }
    // AV04: the actor's own release frame times and places its projectile; follow-ups by others keep their old lead.
    const release=unitRelease(artOf(this.encounter,turn.actorId),unitClip(artOf(this.encounter,turn.actorId),turn.action,turn.intent?.name));
    const launch=(id:string)=>this.projectileAnchor(id,id===turn.actorId?release:undefined);
    if(this.textures.exists(PROJECTILE_ATLAS)){
      const seen=new Set<string>();
      for(const cue of projectileCues(turn)){const key=cue.sourceId+cue.skill,own=cue.kind==='cast'&&cue.sourceId===turn.actorId&&release;projectilePrepare(this.projectileFx(cue.sourceId),cue,launch,contactMs,!seen.has(key),own?release.at:undefined);seen.add(key);}
      if(turn.side==='hero'&&isProjectileSkill(turn.action))return;
    }
    // Basic attacks with a weapon-specific cue replace the shared sword cut.
    const basics=basicCues(turn,this.encounter);
    if(basics.length){for(const cue of basics)basicPrepare(this.fx(turn.actorId),cue,launch,contactMs,release?.at??.55);return;}
    // Foe signature moves (AV06): painted gather + travel to the real recipient; a cancelled turn paints nothing.
    if(turn.side==='enemy'&&isFoeSignatureMove(turn.intent?.name)&&this.textures.exists(FOE_SIGNATURE_ATLAS)){
      foeSignaturePrepare(this.fx(turn.actorId),foeSignatureCues(turn),(id,spot)=>this.foeAnchor(id,spot),contactMs);return;
    }
    if(turn.side==='hero'&&isCommandSkill(turn.action)&&this.textures.exists(COMMAND_ATLAS)){
      commandPrepare({front:this.fx(turn.actorId)},turn,(id,spot)=>this.commandAnchor(id,spot),contactMs);return;
    }
    if(turn.side==='hero'&&isSongSkill(turn.action)&&this.textures.exists(SONG_ATLAS)&&songPrepare(this.songFx(turn.actorId),turn,(id,spot)=>this.songAnchor(id,spot),contactMs))return;
    if(turn.side==='hero'&&isSdFx(turn.action)&&this.textures.exists(SAINT_DANCE_ATLAS)&&sdPrepare(this.songFx(turn.actorId),turn,(id,spot)=>this.songAnchor(id,spot),contactMs))return;
    if(turn.side==='hero'&&isSealFx(turn.action)&&this.textures.exists(SEAL_ATLAS)){
      sealPrepare(this.sealFx(turn.actorId),turn,(id,spot)=>this.sealAnchor(id,spot),contactMs);return;
    }
    if(turn.side==='hero'&&isAlchemySkill(turn.action)&&this.textures.exists(ALCHEMY_ATLAS)){
      alchemyPrepare(this.projectileFx(turn.actorId),turn,(id,skill,pre)=>this.alchemyAnchor(id,skill,pre),contactMs);return;
    }
    if(turn.side==='hero'&&isEarthSkill(turn.action)&&this.textures.exists(EARTH_ATLAS)){
      earthPrepare(this.projectileFx(turn.actorId),earthCues(turn),(id,skill,pre)=>this.earthAnchor(id,skill,pre),contactMs);return;
    }
    if (turn.side === 'hero' && isHealingSkill(turn.action) && this.textures.exists(HEALING_ATLAS)) {
      healingPrepare(this.healingFx(turn.actorId), healingCues(turn), id => this.healingAnchor(id), contactMs);
      return;
    }
    if (turn.side==='hero' && isDefenseSkill(turn.action) && this.textures.exists(DEFENSE_ATLAS)) {
      for (const cue of defenseCues(turn,this.encounter)) defenseCast(this.fx(cue.targetId),cue,this.defensePoint,contactMs);
      return;
    }
    if (this.textures.exists(MINE_BOSS_ATLAS) && minePrepare(id => this.fx(id), turn, this.encounter, this.mineLookup, contactMs)) return;
    if (turn.side === 'enemy' && this.textures.exists(bossAtlasFor(turn.intent?.name))) {
      const lake = isLakeBossMove(turn.intent?.name);
      const ctx = lake ? this.projectileFx(turn.actorId) : this.fx(turn.actorId);
      if (bossPrepare(ctx, turn, lake ? this.lakeBossAnchor : id => this.bossAnchor(id), contactMs)) return;
    }
    if (turn.side === 'hero' && turn.action === 'backstab' && this.textures.exists(REWORK_ATLAS) && reworkCues(turn).some(c => c.kind === 'blade_storm')) return;
    if ((turn.side === 'hero' && isBladeSkill(turn.action)) || (turn.side === 'enemy' && turn.intent?.kind === 'physical')) {
      const start = this.anchor(turn.actorId);
      // No anticipation of a hit for a cancelled action or Parry's stance.
      for (const cue of bladeCues(turn).filter(c => !c.parried).slice(0, 1)) {
        const end = this.anchor(cue.event.targetId);
        if (start && end) bladeCast(this.fx(turn.actorId), start, end, contactMs, bladePalettes[this.encounter.heroes.find(h => h.id === turn.actorId)?.role ?? ''] ?? palette.gold, cue.skill);
      }
      return;
    }
    const family = effectFamily(turn), start = this.anchor(turn.actorId);
    // Ward (A8): the thread and veil gather on each real barrier recipient (self-cast included).
    if (turn.action === 'ward' && turn.side === 'hero') {
      for (const e of turn.events) { const at = e.type === 'barrier' ? this.anchor(e.targetId) : undefined; if (at) wardCast(this.fx(e.targetId), at, contactMs); }
      return;
    }
    const end = this.anchor(hitEvent?.targetId ?? turn.targetId);
    if (!start || !end) return;
    // Execute (A8): blade glint, then one rose-gold cut that ends exactly at contact.
    if (turn.action === 'execute' && turn.side === 'hero') { executeCast(this.fx(turn.actorId), start, end, contactMs, hitEvent?.type === 'dodge' ? 'dodged' : hitEvent && !hitEvent.amount ? 'blocked' : 'hit'); return; }
    // Bolt (A8 vertical slice): the Astral Thread cast replaces the generic charge ring and trail.
    if (turn.action === 'bolt' && turn.side === 'hero') { boltCast(this.fx(turn.actorId), start, end, contactMs); return; }
    const color = family === 'arcane' ? 0xc5a4ff : family === 'restore' ? 0x85e5be : family === 'mark' ? 0xffa9d4 : family === 'shield' ? palette.cyan : palette.gold;
    const charge = this.add.circle(start.x, start.y, family === 'steel' ? 9 : 18).setStrokeStyle(2, color, .9);
    this.fade(charge, contactMs);
    if (!this.quiet) this.tweens.add({ targets: charge, scale: 1.6, duration: contactMs });
    if (family === 'arcane' || family === 'mark') {
      const trail = this.add.graphics().lineStyle(this.quiet ? 1 : 3, color, .5).lineBetween(start.x, start.y, end.x, end.y);
      this.fade(trail, contactMs);
      // Keep the traveling core bright until contact; fading during flight made
      // the projectile disappear against the illustrated field before arrival.
      const bolt = this.add.graphics().fillStyle(color).fillEllipse(0,0,this.quiet?12:26,7).fillStyle(0xffffff).fillCircle(4,0,2);
      bolt.setPosition(start.x,start.y).setRotation(Math.atan2(end.y-start.y,end.x-start.x));
      this.effects!.add(bolt);
      this.tweens.add({ targets: bolt, x: end.x, y: end.y, duration: contactMs, ease: 'Quad.In', onComplete: () => bolt.destroy() });
    }
  }
  play(turn: TurnStage, remainingMs = 650, hitStopMs = 0): void {
    this.stageActive = true;
    if (!this.ready) return;
    this.hitStop(hitStopMs);
    this.resolvedActor = turn.actorId; this.paintHolds();
    this.paintReworkMarks(turn.after ?? turn.state);
    const events = turn.events, life = Math.max(100, remainingMs - 20), family = effectFamily(turn);
    // PET-5: the pet's assist, drawn on each real recipient of an event it emitted (sourceId PET_SOURCE).
    const pet = this.encounter.pet;
    if (pet && this.textures.exists(PET_FX_ATLAS)) for (const cue of petCues(turn)) { const at = this.anchor(cue.targetId), slot = this.actorPanels.get(cue.targetId); if (at && slot) petAssistPlay(this.fx(cue.targetId), pet.kind, at, slot.size, life); }
    // Sanctuary at 1 HP can prevent HP loss without absorbing a barrier point.
    const savedWithoutDamage = (event:BattleEvent) => event.type==='damage'&&!event.amount&&!event.absorbed&&events.some(e=>e.type==='sanctuary'&&e.targetId===event.targetId);
    const paintedBasic:BasicCue[] = basicCues(turn,this.encounter), basicEvents = new Set(paintedBasic.map(c=>c.event));
    const paintedBoss = this.textures.exists(bossAtlasFor(turn.intent?.name)) ? bossCues(turn) : [], bossEvents = new Set(paintedBoss.flatMap(c=>c.event?[c.event]:[]));
    // Veil Quake is physical but painted by the foe-signature layers, never by the generic blade slash.
    const foeReady=this.textures.exists(FOE_SIGNATURE_ATLAS)&&turn.side==='enemy'&&isFoeSignatureMove(turn.intent?.name);
    const paintedFoe=foeReady?foeSignatureCues(turn):[];
    const foeEventSet=new Set(paintedFoe.map(c=>c.event));
    const paintedRework = this.textures.exists(REWORK_ATLAS) ? reworkCues(turn) : [];
    const reworkEvents = new Set(paintedRework.map(c=>c.event));
    const paintedBlades = bladeCues(turn).filter(c=>!reworkEvents.has(c.event)&&!savedWithoutDamage(c.event)&&!basicEvents.has(c.event)&&!bossEvents.has(c.event)&&!(foeReady&&!c.parried));
    const paintedDefense = this.textures.exists(DEFENSE_ATLAS)?defenseCues(turn,this.encounter).filter(c=>c.kind!=='absorb'||!(paintedBlades.some(b=>b.event===c.event)||foeEventSet.has(c.event))):[];
    const earthHeals=this.textures.exists(HEALING_ATLAS)?earthHealingEvents(turn):[];
    const paintedHealing = this.textures.exists(HEALING_ATLAS) ? [...healingCues(turn),...earthHealingCues(turn),...alchemyHealingCues(turn)] : [];
    const paintedAlchemy=this.textures.exists(ALCHEMY_ATLAS)?alchemyCues(turn):[];
    const alchemyEventSet=new Set(this.textures.exists(ALCHEMY_ATLAS)?alchemyEvents(turn):[]);
    const paintedSeal=this.textures.exists(SEAL_ATLAS)?sealCues(turn):[];
    const sealEventSet=new Set(this.textures.exists(SEAL_ATLAS)?sealEvents(turn):[]);
    const songReady=this.textures.exists(SONG_ATLAS),paintedSong=songReady?songPlan(turn):undefined;
    const songEventSet=new Set(paintedSong?.events??[]);
    const paintedSd=this.textures.exists(SAINT_DANCE_ATLAS)?sdPlan(turn):undefined;
    const sdEventSet=new Set(paintedSd?.events??[]);
    const commandReady=this.textures.exists(COMMAND_ATLAS);
    const paintedCommand=commandReady?commandCues(turn).filter(c=>!paintedDefense.some(d=>d.event===c.event)):[];
    const commandEventSet=new Set(commandReady?paintedCommand.map(c=>c.event):[]);
    const paintedEarth=this.textures.exists(EARTH_ATLAS)?earthCues(turn):[];
    const earthEvents=new Set(paintedEarth.map(c=>c.event));
    const paintedProjectiles=this.textures.exists(PROJECTILE_ATLAS)?projectileCues(turn):[];
    const projectileEvents=new Set(paintedProjectiles.map(c=>c.event));
    const healingEvents = new Set([...paintedHealing.map(c => c.event),...earthHeals]);
    const defenseEvents = new Set(paintedDefense.map(c=>c.event));
    for(const event of events)if(savedWithoutDamage(event))defenseEvents.add(event);
    const hold = this.quiet || this.reducedMotion ? 0 : 45;
    this.unitAnimation.contact(turn.actorId, remainingMs);
    if (!this.quiet && !this.reducedMotion) {
      for (const [id, reaction] of unitReactions(turn, this.encounter)) {
        const at = this.anchor(id), from = this.anchor(reaction.sourceId);
        const direction = at && from ? Math.sign(from.x - at.x) : this.encounter.heroes.some(h => h.id === id) ? 1 : -1;
        this.unitAnimation.react(id, reaction.pose, direction, remainingMs);
      }
    }
    // AV08: the down reaction reads first (320ms, or a short beat in quiet), then the body dims within the same stage.
    for (const id of this.falling) {
      const body = this.bodies.get(id); if (!body) continue;
      const hold = Math.min(this.quiet ? 160 : 320, Math.max(0, remainingMs - 160)), fade = Math.max(1, Math.min(160, remainingMs - hold - 20));
      this.later(hold, () => { if (body.active) this.tweens.add({ targets: body, alpha: this.corpseAlpha(id), duration: fade }); });
    }
    const rows = new Map<string, number>();
    const say = (id: string, copy: string, color = '#edf4ff') => {
      const row = rows.get(id) ?? 0; rows.set(id, row+1); this.caption(id, copy, color, row, life);
    };
    const landed = events.some(e => (e.type === 'damage' || e.type === 'counter') && (e.amount ?? 0) > 0);
    if (landed && hold) {
      this.shake(events.some(e => e.type === 'down') ? SHAKE.heavy : SHAKE.light);
    }
    for(const image of [...(this.healingLayer?.list??[])])if(projectileEvents.has(image.getData('projectileEvent') as BattleEvent)){this.tweens.killTweensOf(image);image.destroy();}
    for(const image of [...(this.healingLayer?.list??[])])if(image.getData('earthPrepare')){this.tweens.killTweensOf(image);image.destroy();}
    for(const image of [...(this.healingLayer?.list??[])])if(image.getData('alchemyPrepare')){this.tweens.killTweensOf(image);image.destroy();}
    for(const layer of [this.healingLayer,this.effects])for(const image of [...(layer?.list??[])])if(image.getData('sealPrepare')){this.tweens.killTweensOf(image);image.destroy();}
    for(const image of [...(this.healingLayer?.list??[]),...(this.effects?.list??[])])if(image.getData('commandTag')==='prepare'){this.tweens.killTweensOf(image);image.destroy();}
    for(const image of [...(this.healingLayer?.list??[]),...(this.effects?.list??[])])if(image.getData('foeSigTag')==='prepare'){this.tweens.killTweensOf(image);image.destroy();}
    for(const image of [...(this.healingLayer?.list??[]),...(this.effects?.list??[]),...this.songFloor])if(image.getData('songPrepare')){this.tweens.killTweensOf(image);image.destroy();}
    for (const cue of paintedRework) {
      const at = cue.spot === 'centre' ? this.anchor(cue.id) : this.songAnchor(cue.id, cue.spot);
      if (at) reworkContact(cue.kind === 'shadow_afterimage' ? this.songFx(cue.id).back : this.fx(cue.id), cue, at, life, this.songAnchor(cue.id, 'feet'), this.anchor(cue.event.sourceId));
    }
    if(paintedSd)sdContact(this.songFx(paintedSd.casterId),paintedSd,(id,spot)=>this.songAnchor(id,spot),life);
    if(paintedSong)songContact(this.songFx(paintedSong.casterId),paintedSong,(id,spot)=>this.songAnchor(id,spot),life);
    for(const cue of paintedFoe)foeSignatureContact(this.fx(cue.targetId),cue,(id,spot)=>this.foeAnchor(id,spot),life);
    for(const cue of paintedCommand)commandContact({front:this.fx(cue.kind==='cast'?cue.sourceId:cue.targetId)},cue,(id,spot)=>this.commandAnchor(id,spot),life);
    for(const cue of paintedSeal)sealContact(this.sealFx(cue.targetId),cue,(id,spot)=>this.sealAnchor(id,spot),life);
    for(const cue of paintedAlchemy)alchemyContact(this.projectileFx(cue.targetId),cue,(id,skill,pre)=>this.alchemyAnchor(id,skill,pre),life);
    for(const cue of paintedEarth)earthContact(this.projectileFx(cue.targetId),cue,(id,skill,pre)=>this.earthAnchor(id,skill,pre),life);
    for(const cue of paintedProjectiles)projectileContact(this.projectileFx(cue.targetId),cue,id=>this.projectileAnchor(id),life);
    for(const image of [...(this.effects?.list??[])])if(image.getData('basicPrepare')){this.tweens.killTweensOf(image);image.destroy();}
    for(const cue of paintedBasic)basicContact(this.fx(cue.targetId),cue,id=>this.projectileAnchor(id),life);
    for (const layer of [this.healingLayer, this.effects]) for (const image of [...(layer?.list ?? [])]) {
      if (image.getData('bossPrepare')) { this.tweens.killTweensOf(image); image.destroy(); }
    }
    if (turn.intent?.name === 'Water Veil' && this.textures.exists(LAKE_BOSS_ATLAS)) {
      sealedWaterVeil(this.projectileFx(turn.actorId), turn, this.lakeBossAnchor, life);
    }
    const waveScales = greatWaveScales(paintedBoss, this.lakeBossAnchor);
    for (const cue of paintedBoss) {
      if (isLakeBossMove(cue.move)) bossContact(this.projectileFx(cue.id), cue, this.lakeBossAnchor, life, waveScales.get(cue.id));
      else bossContact(this.fx(cue.id), cue, id => this.bossAnchor(id), life);
    }
    if (this.textures.exists(MINE_BOSS_ATLAS)) {
      const cues = mineCues(turn, this.encounter);
      mineContact(id => this.fx(id), cues, this.mineLookup, life);
      // Crystal Split is an immediate phase on the turn that drops the giant below half (usually a hero's): after its hit
      // reaction the giant plays its own split gesture, timed inside this stage.
      if (!this.quiet && !this.reducedMotion) for (const cue of cues) if (cue.kind === 'split' && cue.id !== turn.actorId && remainingMs > 520) {
        this.later(200, () => { this.unitAnimation.begin(cue.id, 'cast', -1, 160, 'move5'); this.later(160, () => this.unitAnimation.contact(cue.id, remainingMs - 380)); });
      }
    }
    for (const cue of paintedHealing) healingContact(this.healingFx(cue.targetId), cue, id => this.healingAnchor(id), life);
    for (const cue of paintedDefense) defenseContact(this.fx(cue.targetId),cue,this.defensePoint,life);
    for (const event of events) {
      // A charge names a nominal hero but happens on the boss: caption and cue stay on the gathering foe.
      const id = event.type === 'charge' ? event.sourceId : event.targetId ?? event.sourceId, p = this.anchor(id);
      if (!id || !p || event.type === 'outcome') continue;
      const damage = event.type === 'damage' || event.type === 'counter';
      const intercepted = event.type === 'damage' && turn.side === 'enemy' && turn.before?.guard?.heroId === id && turn.intent?.targetId !== id;
      const shield = ['barrier','guard','brace','sanctuary'].includes(event.type) || !!event.absorbed || intercepted;
      const color = shield ? 0x8addf5 : event.type === 'heal' ? 0x85e5be : event.type === 'mark' ? 0xffa9d4 : family === 'arcane' ? 0xc5a4ff : palette.gold;
      say(id, effectCaption(event), '#' + color.toString(16).padStart(6,'0'));
      const bolt = turn.action === 'bolt' && turn.side === 'hero' && event.sourceId === turn.actorId && (event.type === 'damage' || event.type === 'dodge');
      const execute = turn.action === 'execute' && turn.side === 'hero' && event.sourceId === turn.actorId && (event.type === 'damage' || event.type === 'dodge');
      const ward = turn.action === 'ward' && turn.side === 'hero' && event.type === 'barrier';
      const blade = paintedBlades.find(cue => cue.event === event);
      const parry = event.type === 'parry';
      const bossPainted=paintedBoss.length>0&&(event.type==='charge'||event.type==='phase'||event.type==='summon');
      const projectile=projectileEvents.has(event)||basicEvents.has(event)||bossEvents.has(event)||bossPainted,earth=earthEvents.has(event),alchemy=alchemyEventSet.has(event)||sealEventSet.has(event)||commandEventSet.has(event)||songEventSet.has(event)||foeEventSet.has(event)||sdEventSet.has(event);
      const defense = defenseEvents.has(event) || healingEvents.has(event) || reworkEvents.has(event);
      if (parry && event.sourceId === event.targetId) bladeStance(this.fx(id), p, life, bladePalettes.Duelist!);
      if (blade) bladeImpact(this.fx(id), blade, p, this.anchor(event.sourceId), life,
        bladePalettes[this.encounter.heroes.find(h => h.id === event.sourceId)?.role ?? ''] ?? palette.gold);
      if (execute) {
        const enemy = turn.before?.enemies.find(e => e.id === id);
        executeImpact(this.fx(id), p, life, event.type === 'dodge' ? 'dodged' : event.amount ? 'hit' : 'blocked', !!enemy && enemy.markedUntil >= turn.round);
      }
      if (ward) wardSettle(this.fx(id), p, life);
      if (bolt) boltImpact(this.fx(id), p, this.anchor(event.sourceId), life, event.type === 'dodge' ? 'dodged' : event.amount ? 'hit' : 'blocked');
      if (damage) {
        const from = this.anchor(event.sourceId);
        if (from && !bolt && !execute && !blade && !defense && !projectile && !earth && !alchemy) {
          const slash = this.add.graphics().lineStyle(this.quiet ? 2 : 5, color, .9);
          if (family === 'steel' || event.type === 'counter') slash.lineBetween(from.x,from.y,p.x,p.y);
          if (!event.absorbed || event.amount) {
            slash.lineBetween(p.x-17,p.y+19,p.x+17,p.y-19);
            if (!this.quiet) slash.lineStyle(2,0xffffff).lineBetween(p.x-12,p.y+20,p.x+22,p.y-18);
          }
          this.fade(slash,Math.min(life,260));
        }
        const body = this.bodies.get(id), sprite = bodySprite(body) as Phaser.GameObjects.Image | undefined;
        if (event.amount && sprite && !this.reducedMotion) {
          // Painted routes tint by multiply. The generic route used a white FILL that erased face and costume (AV05); it now
          // lifts the body additively (warm for physical, violet for energy) so every detail stays readable, softer in quiet.
          if (bolt || execute || blade || defense || projectile || earth || alchemy) sprite.setTint(bolt ? 0xcdb8ff : blade ? 0xffe4c4 : defense ? 0xc6e8e2 : 0xffd3dc).setTintMode(Phaser.TintModes.MULTIPLY);
          else sprite.setTint(hitLift(family === 'arcane', this.quiet)).setTintMode(Phaser.TintModes.ADD);
          this.later(90, () => { if (sprite.active) sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY); });
        }
        const before = turn.before?.heroes.find(h => h.id === id), after = turn.after?.heroes.find(h => h.id === id);
        if (event.absorbed && before?.barrier && !after?.barrier) say(id,'โล่หมด','#8addf5');
        if (intercepted) {
          say(id,'รับแทน','#8addf5');
          const protectedAlly = this.anchor(turn.intent?.targetId);
          if (protectedAlly && !defense) this.fade(this.add.graphics().lineStyle(3,0x8addf5,.8).lineBetween(protectedAlly.x,protectedAlly.y,p.x,p.y),life);
        }
        const enemy = turn.before?.enemies.find(e => e.id === id);
        if (turn.action === 'execute' && enemy && enemy.markedUntil >= turn.round) say(id,'โจมตีเป้าติดตรา','#ffa9d4');
      }
      const projectileStatus=paintedProjectiles.length>0&&turn.side==='hero'&&event.sourceId===turn.actorId&&(event.type==='delay'||event.type==='pin');
      const earthStatus=paintedEarth.length>0&&event.sourceId===turn.actorId&&['interrupt','sigil','resist'].includes(event.type);
      const sealStatus=paintedSeal.length>0&&event.sourceId===turn.actorId&&['sigil','dispel'].includes(event.type);
      if (execute || ward || blade || parry || defense || projectile || projectileStatus || earth || earthStatus || alchemy || sealStatus) { /* painted layers above are the whole contact cue */ } else if (shield) {
        const g = this.add.graphics().lineStyle(3,color,.95).fillStyle(color,.12);
        const points = [{x:p.x-22,y:p.y-24},{x:p.x+22,y:p.y-24},{x:p.x+19,y:p.y+8},{x:p.x,y:p.y+26},{x:p.x-19,y:p.y+8}];
        const polygon = points.map(point => new Phaser.Math.Vector2(point.x, point.y));
        g.fillPoints(polygon,true).strokePoints(polygon,true); this.fade(g,life);
      } else if (event.type === 'heal') {
        this.fade(this.add.graphics().lineStyle(4,color).lineBetween(p.x-13,p.y,p.x+13,p.y).lineBetween(p.x,p.y-13,p.x,p.y+13),life);
      } else if (event.type === 'mark') {
        this.fade(this.add.graphics().lineStyle(2,color).strokeCircle(p.x,p.y,23).lineBetween(p.x-30,p.y,p.x-16,p.y).lineBetween(p.x+16,p.y,p.x+30,p.y).lineBetween(p.x,p.y-30,p.x,p.y-16).lineBetween(p.x,p.y+16,p.x,p.y+30),life);
      } else if (!bolt && !execute) {
        const ring = this.add.circle(p.x,p.y,damage?19:25).setStrokeStyle(2,color,.9); this.fade(ring,life);
        if (!this.quiet && !this.reducedMotion) this.tweens.add({targets:ring,scale:damage?2:1.4,duration:Math.min(350,life)});
      }
    }
    // A full-HP Heal emits no heal event. Never invent an amount.
    if (turn.action === 'heal' || turn.action === 'prayer') {
      for (const target of turn.after?.heroes ?? []) {
        if (turn.action === 'heal' && target.id !== turn.targetId) continue;
        const def = this.encounter.heroes.find(h => h.id === target.id);
        if (def && target.hp === def.maxHp && !events.some(e => e.type === 'heal' && e.targetId === target.id)) say(target.id,'HP เต็ม','#85e5be');
      }
    }
    // The denser blade art must not cover the authoritative damage/outcome captions.
    if (paintedBlades.length || paintedDefense.length || paintedHealing.length || paintedProjectiles.length || paintedBasic.length || paintedBoss.length || paintedEarth.length || paintedAlchemy.length || paintedSeal.length || paintedCommand.length || paintedFoe.length || !!paintedSong || !!paintedSd || turn.action === 'parry' || turn.action === 'execute') {
      for (const child of [...(this.effects?.list ?? [])]) {
        if (child instanceof Phaser.GameObjects.Text) this.effects?.bringToTop(child);
      }
    }
  }
}
