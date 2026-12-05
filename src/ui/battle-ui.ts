import { savePlace } from './save-place';
import { setHtml } from './dom-cheap';
import { communionFoe, BEAT_MAX, PET_SOURCE, nextPetRound, deflectReason, chiOf, releasePower, skillCooldown, actionReason, beginBattle, createBattle, currentHeroId, enemyIntent, plannedIntents, replay, resolveCommand, targetOptions, targetKind, upcomingTurns, skillPower, guardReductionOf } from '../core/battle/engine';
import type { ActionId, BattleEntry, BattleState, Command, EncounterDefinition, Outcome, Resolution, TargetOption, TurnStage } from '../core/battle/types';
import { gameBounds, shortcutBlocked } from '../platform/keyboard';
import { sfx } from '../platform/sfx';
import { BattlePlayback, stageTiming, hitStopMs } from './battle-playback';
import { combatPrefsKey, readCombatPrefs, contactSounds, effectFamily, prepareSound } from '../game/visuals/combat-effects';
import type { BattleKind } from '../core/world/types';
import { browserStorage } from '../platform/browser-storage';
import type { BattleScene } from '../game/scenes/BattleScene';
import { fatigueDot, fatigueSection } from './fatigue';
import { actorName, eventThai, heroText, intentDelayThai, intentName, intentRuleThai, intentTargetThai, petForecastThai, reasonThai, skillDescription } from './th';
import { portrait } from './portraits';
import { petSprite } from './pet-art';
import type { PetKind } from '../core/world/types';
import { artOf } from '../game/visuals/assets';
import { riftBackdropFrame } from '../game/visuals/rift-backdrop';
import { icon, lineIcon } from './icons';
import { damageKindOf, kindGlyph, kindPill } from './damage-kind';
import { infoTabs, selectInfoTab } from './info-tabs';
import { foeProfile, unitStatuses } from './battle-status';
import { wbDamage } from '../core/world/world-boss';
import { battleLesson } from './tutorial';
import { AUTO_LAPSE, AUTO_LAPSE_WORLD_BOSS, AUTO_STOP_CHOICES, autoCommand, autoSettingsKey, autoStopReason, autoWatch, readAutoSettings, type AutoWatch } from '../core/battle/auto';
import { morvaneAdvice, morvaneLesson } from './world-boss-advice';
import { bossCrown, fieldHealthPath, healthColors, healthRatio, healthTone } from './battle-health';
import { heroVoice } from './story-ui';
import { trackLqip } from './lqip';
import { battleBackdropUrl, type BattleBackdrop } from './screen-images';

const tutorialKey = 'asterveil.fateweave.tutorial.v1';
const morvaneHintsKey = 'asterveil.fateweave.morvane-hints.v1';

// The expedition owns persistence: every commit is handed to the session before playback.
export interface BattleSession {
  // `auto`: the AUTO button is unlocked for this company (owner 2026-11-28: opens with map 2); still only random battles and the World Boss.
  auto?: boolean;
  kind: BattleKind | 'worldBoss' | 'tower'; roundLimit?: number; scene?: BattleBackdrop; data: EncounterDefinition; entry: BattleEntry; commands: readonly Command[];
  commit(state: BattleState): boolean;
  leaveLabel(outcome: Outcome): string;
  leave(): void;
  // TOWER-2: a battle that may be given up (counts as a loss); the shell applies it and leaves.
  giveUp?(): void;
}
const kindLabel: Record<BattleKind | 'worldBoss' | 'tower', string> = { tutorial: 'ศึกแรก', random: 'พบศัตรู', boss: 'บอส', elite: 'อีลิท', event: 'เหตุการณ์', worldBoss: 'บอสโลก', tower: 'หอคอยแห่งชะตา' };

// Rounds a hero's skill still cools (0 = ready).
const cooling = (s: BattleState, heroId: string, action: ActionId): number => Math.max(0, (s.heroes.find(h => h.id === heroId)?.cooldowns[action] ?? 0) - s.round);
function bannerCopy(turn: TurnStage, d: EncounterDefinition): string {
  const phase = turn.events.find(e => e.type === 'phase'), summons = turn.events.filter(e => e.type === 'summon').length;
  if (phase) return `${d.enemies.find(e => e.id === phase.sourceId)?.displayName ?? actorName(phase.sourceId, d)} เปลี่ยนช่วง${summons ? ` · เรียกลูกน้อง ${summons} ตัว` : ''}`;
  if (turn.events.some(e => e.type === 'charge')) return `${d.enemies.find(e => e.id === turn.actorId)?.displayName ?? actorName(turn.actorId, d)} รวบรวมพลัง · ท่าถัดไปขัดไม่ได้`;
  if (turn.side === 'enemy' && turn.intent?.all) return `${intentName(turn.intent)} · โจมตีทั้งทีม`;
  return '';
}
// The “เป้าถัดไป” tag's crosshair (owner 2026-12-05).
const CROSSHAIR = '<svg viewBox="0 0 24 24" width="7" height="7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></svg>';
const escapeHtml = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export class BattleUI {
  state: BattleState;
  private heroId = 'guardian';
  private action: ActionId = 'attack';
  private pendingCooldown: { beat: number; heroId: string; action: ActionId; targetId: string } | undefined;
  private targeting = true;
  private inspectedActorId = '';
  private fieldInspectedActorId = '';
  private started: boolean;
  private busy = false;
  private canvasInputAfterInfo = 0;
  private presentation: { phase: 'hero' | 'enemy'; index: number; resolution: Resolution; frame: BattleState; logEnds: number[]; revealed: boolean; logStart: number } | undefined;
  private playback = new BattlePlayback();
  private storage = browserStorage();
  private tutorialHintsEnabled = true;
  private morvaneHintsEnabled = true;
  private saved = true;
  private combatPrefs = readCombatPrefs(null);
  private messages: string[];
  private scene: BattleScene | undefined;
  private session: BattleSession | undefined;
  private data: EncounterDefinition;
  private turnTitle = '';
  // Auto battle (owner 2026-11-26): random battles only. Settings live on the device; `autoHeld` = stopped for this battle.
  private auto = readAutoSettings(null);
  private autoTimer: ReturnType<typeof setTimeout> | undefined;
  private autoWatch: AutoWatch | undefined;
  private autoHeld = false;
  private autoNote = '';

  constructor(private readonly root: HTMLElement, data: EncounterDefinition) {
    this.data = data;
    try { this.combatPrefs = readCombatPrefs(this.storage?.getItem(combatPrefsKey) ?? null); } catch { /* Defaults work without storage. */ }
    try { this.auto = readAutoSettings(this.storage?.getItem(autoSettingsKey) ?? null); } catch { /* Auto battle starts off without storage. */ }
    try {
      this.tutorialHintsEnabled = this.storage?.getItem(tutorialKey) !== 'off';
      this.morvaneHintsEnabled = this.storage?.getItem(morvaneHintsKey) !== 'off';
    } catch { /* Advice still works without storage. */ }
    this.state = createBattle(data);
    this.started = false;
    this.messages = [];
    root.innerHTML = `
      <header class="masthead">
        <div class="encounter-heading"><p class="eyebrow" id="encounter-kind">การต่อสู้</p><h1 id="encounter-title"></h1></div>
        <div id="beat-status"></div><button id="battle-giveup" data-ui="give-up" class="quiet" hidden>ยอมแพ้</button><button id="battle-auto" data-ui="auto-toggle" class="quiet auto-toggle" aria-pressed="false" hidden>AUTO</button><button id="battle-info" aria-haspopup="dialog" aria-controls="game-info" data-ui="info" class="quiet" aria-label="สถานะยูนิต ข้อมูลการต่อสู้และตั้งค่าเสียง">ⓘ</button>
      </header>
      <main>
        <section id="turn-phase" class="turn-phase" role="status" aria-live="polite" aria-label="เทิร์นการต่อสู้"></section>
        <button id="unit-inspector" data-ui="inspect-details" class="unit-inspector" aria-label="รายละเอียดสถานะยูนิตที่กำลังดู" aria-haspopup="dialog" aria-controls="game-info"></button>
        <aside id="battle-coach" class="battle-coach" aria-label="คำแนะนำจากทีม" hidden><span id="coach-face" class="coach-face" aria-hidden="true"></span><div class="coach-content"><strong id="coach-title"></strong><p id="coach-copy" aria-live="polite"></p></div><button id="coach-dismiss" data-ui="coach-dismiss" class="quiet" aria-label="ปิดคำแนะนำการต่อสู้">×</button></aside>
        <div class="battle-layout">
          <section class="battle-board" aria-label="สถานการณ์การต่อสู้">
            <section class="arena" aria-label="สนามต่อสู้ แตะเป้าหมายเพื่อใช้สกิล">
              <div id="game"></div><div id="battle-pet" class="battle-pet" aria-hidden="true" hidden></div><div id="field-statuses" aria-label="บัฟและดีบัฟในสนาม"></div><div id="field-targets" aria-label="แตะตัวละครในสนามเพื่อใช้สกิล"></div><div id="field-banner" role="status" aria-live="polite" hidden></div><p id="auto-status" class="auto-status" role="status" aria-live="polite" hidden></p>
              <div class="formation-labels" aria-hidden="true"><span class="back-label">แนวหลัง</span><span class="front-label">แนวหน้า</span></div>
              <div id="start-screen"></div>
            </section>
            <div id="enemy-roster" aria-label="เลือดและสถานะศัตรู"></div>
            <section id="intent" aria-label="ศัตรูกำลังจะทำอะไร"></section>
          </section>
          <section class="decision-panel" aria-label="สกิลเจ้าของเทิร์นและเป้าหมาย">
            <div class="team-section"><div class="team-heading"><h2 class="step-heading">ทีมของคุณ</h2><small>สั่งได้เฉพาะเจ้าของเทิร์น</small></div><div id="party" class="party" aria-label="ทีมและเจ้าของเทิร์น"></div></div>
            <div class="command-dock"><div id="selected-hero" aria-live="polite"></div><div id="commands" class="step-section"></div></div>
          </section>
        </div>
        <div id="help-home"><details class="help-panel"><summary>วิธีเล่น · แผนศัตรู · บันทึกการต่อสู้</summary><div class="battle-notes">
          <div id="formation-info" class="formation-info"></div>

          <details id="forecast-details" class="forecast-panel"><summary>ดูการโจมตีของศัตรู 2 เทิร์นถัดไป</summary><div id="forecast" class="forecast"></div></details>
          <details class="field-notes"><summary>อาชีพ · สกิลและแนวหน้า/หลัง</summary><div id="rules"></div></details>

        </div></details></div>
        <footer><span>เจ้าของเทิร์น → เลือกสกิล → แตะเป้าหมายในสนาม</span><span id="save-status"></span></footer>
      </main><dialog id="game-info" aria-labelledby="info-title"><div class="info-header"><h2 id="info-title">ข้อมูลการต่อสู้</h2><button data-ui="info-close" class="quiet" aria-label="ปิดข้อมูล">✕</button></div>${infoTabs('battle', true, true)}<div class="info-content"><section id="battle-panel-status" role="tabpanel" aria-labelledby="battle-tab-status"><p class="status-help">เลือกยูนิตเพื่อดูบัฟและดีบัฟ · ตรวจดูได้โดยไม่ใช้เทิร์น</p><p id="status-frame" class="status-frame"></p><div id="status-units" class="status-units" role="group" aria-label="เลือกยูนิตที่ต้องการตรวจสถานะ"></div><section id="status-details" aria-live="polite" aria-atomic="true"></section></section><section id="battle-panel-settings" role="tabpanel" aria-labelledby="battle-tab-settings" hidden><section class="battle-sound" aria-labelledby="battle-sound-title"><h3 id="battle-sound-title">เพลงและเสียงเอฟเฟกต์</h3><div id="battle-sfx-controls"></div></section><section id="auto-settings" class="tutorial-settings auto-settings" aria-label="ตั้งค่าต่อสู้อัตโนมัติ"></section><section id="combat-settings" class="tutorial-settings" aria-label="ตั้งค่าภาพการต่อสู้"></section><section id="tutorial-settings" class="tutorial-settings" aria-label="ตั้งค่าคำใบ้สอนเล่น"></section></section><section id="battle-panel-guide" role="tabpanel" aria-labelledby="battle-tab-guide" hidden><section id="info-skill"></section><div id="info-host"></div></section><section id="battle-panel-history" role="tabpanel" aria-labelledby="battle-tab-history" hidden><h3>บันทึกการต่อสู้</h3><ol id="event-log" role="log" aria-live="polite"></ol></section></div></dialog>

      <section id="skill-popover" popover="manual" role="dialog" aria-modal="false" aria-labelledby="skill-title" aria-describedby="skill-copy skill-availability" tabindex="-1"><div class="skill-popover-heading"><h2 id="skill-title"></h2><button data-ui="skill-close" class="quiet" aria-label="ปิดคำอธิบายสกิล">✕</button></div><p id="skill-copy"></p><p id="skill-availability"></p><small>อ่านแล้วแตะเป้าหมายในสนามเพื่อใช้สกิล</small></section>
      <dialog id="cooldown-choice" aria-labelledby="cooldown-choice-title"><h2 id="cooldown-choice-title"></h2><p id="cooldown-choice-copy"></p><div id="cooldown-choice-options" class="cooldown-choices"></div><button data-ui="cooldown-cancel" class="quiet">ยกเลิก · ยังไม่ใช้เทิร์น</button></dialog>`;
    root.addEventListener('click', e => {
      const button = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-ui]');
      const popup = root.querySelector<HTMLElement>('#skill-popover')!;
      if (!popup.contains(e.target as Node) && button?.dataset.ui !== 'action') this.closeSkill();
      if (!button || button.disabled || root.closest('[inert]') || document.documentElement.dataset.orientationBlocked === 'true') return;
      const modal = root.querySelector('dialog[open]');
      if (modal && !modal.contains(button)) return;
      const value = button.dataset.value;
      switch (button.dataset.ui) {
        case 'info': {
          this.inspectedActorId = this.fieldInspectedActorId; this.renderStatuses();
          const tab = this.root.querySelector<HTMLButtonElement>('#battle-tab-status')!; selectInfoTab(tab);
          this.root.querySelector<HTMLDialogElement>('#game-info')!.showModal(); tab.focus({ preventScroll: true }); break;
        }
        case 'inspect-details': {
          this.inspectedActorId = this.fieldInspectedActorId; this.renderStatuses(); selectInfoTab(this.root.querySelector<HTMLButtonElement>('#battle-tab-status')!);
          this.root.querySelector<HTMLDialogElement>('#game-info')!.showModal(); break;
        }
        case 'status-unit': if (value) { this.inspectedActorId = value; this.fieldInspectedActorId = value; this.renderStatuses(); this.root.querySelector<HTMLElement>(`#status-unit-${value}`)?.focus({ preventScroll: true }); } break;
        case 'info-close': this.root.querySelector<HTMLDialogElement>('#game-info')!.close(); break;
        case 'start': if (this.session && !this.started && this.scene?.fieldReady) { this.started = true; this.present(beginBattle(this.data, this.session.entry, true)); } break;
        case 'hero': if (value) this.selectHero(value); break;
        case 'action': if (value && !this.busy && this.started && this.live() && this.data.heroes.find(h => h.id === currentHeroId(this.state, this.data))?.actions.includes(value as ActionId)) { this.closeSkill(); this.action = value as ActionId; this.targeting = true; this.render(); } break;
        case 'skill-info': this.showSkill(); break;
        case 'cancel-action': this.cancelAction(); break;
        case 'turn-info': this.showTurnInfo(button); break;
        case 'skill-close': this.closeSkill(true); break;
        case 'cooldown-cancel': this.root.querySelector<HTMLDialogElement>('#cooldown-choice')!.close(); break;
        case 'cooldown-action': if (value) this.finishCooldownChoice({ cooldownAction: value as ActionId }); break;
        case 'cooldown-ally': if (value) this.finishCooldownChoice({ cooldownTargetId: value }); break;
        case 'deflect-recipient': if (value) this.finishCooldownChoice({ recipientId: value }); break;
        case 'target': if (value) this.choose(value); break;
        case 'skip-turn': this.finishPresentation(); break;
        case 'leave': if (!this.busy && !this.live()) this.session?.leave(); break;
        case 'coach-dismiss': this.setHints(false); break;
        case 'combat-speed': case 'combat-intensity': {
          if (button.dataset.ui === 'combat-speed') this.combatPrefs.speed = this.combatPrefs.speed === 'normal' ? 'fast' : 'normal';
          else this.combatPrefs.intensity = this.combatPrefs.intensity === 'standard' ? 'reduced' : 'standard';
          try { this.storage?.setItem(combatPrefsKey, JSON.stringify(this.combatPrefs)); } catch { /* Session preference still applies. */ }
          this.renderCombatSettings(); this.root.querySelector<HTMLElement>(`#${button.id}`)?.focus({ preventScroll: true }); break;
        }
        case 'coach-toggle': this.setHints(!this.hintsEnabled); break;
        case 'auto-toggle': this.toggleAuto(); break;
        case 'give-up': this.giveUp(); break;
        case 'auto-stop': if (value !== undefined) { this.auto.stopHp = Number(value); this.autoWatch = undefined; this.saveAuto(); this.root.querySelector<HTMLElement>(`#auto-stop-${value}`)?.focus({ preventScroll: true }); } break;
        case 'auto-skill': if (value) { const off = this.auto.off.includes(value as ActionId); this.auto.off = off ? this.auto.off.filter(a => a !== value) : [...this.auto.off, value as ActionId]; this.saveAuto(); this.root.querySelector<HTMLElement>(`#auto-skill-${value}`)?.focus({ preventScroll: true }); } break;
      }
    });
    const choiceDialog = root.querySelector<HTMLDialogElement>('#cooldown-choice')!;
    choiceDialog.addEventListener('close', () => { if (!choiceDialog.open) this.pendingCooldown = undefined; this.canvasInputAfterInfo = performance.now() + 250; if (this.started && !this.busy) this.root.querySelector<HTMLElement>(`#action-${this.action}`)?.focus({ preventScroll: true }); });
    const infoDialog = root.querySelector<HTMLDialogElement>('#game-info')!;
    // Phaser can process the closing touch on its next input frame.
    const blockClosingTouch = () => { this.canvasInputAfterInfo = performance.now() + 250; };
    infoDialog.addEventListener('close', () => {
      blockClosingTouch();
      if (!root.closest('[inert]') && !root.classList.contains('view-off')) root.querySelector<HTMLElement>('#battle-info')!.focus({ preventScroll: true });
    });
    infoDialog.addEventListener('cancel', event => {
      event.preventDefault(); blockClosingTouch(); infoDialog.close();
      // Native Escape can leave the settings range as the key target until the
      // queued close event. Restore the visible trigger before the next key.
      root.querySelector<HTMLElement>('#battle-info')!.focus({ preventScroll: true });
    });
    root.querySelector('[data-ui=info-close]')!.addEventListener('pointerdown', blockClosingTouch);
    root.querySelector('#skill-popover')!.addEventListener('pointerdown', blockClosingTouch);
    document.addEventListener('keydown', e => {
      if (shortcutBlocked(e) || root.classList.contains('view-off') || root.closest('[inert]') || document.querySelector('.story-view:not([hidden]), .summary-view:not([hidden])') || document.querySelector('dialog[open]')) return;
      if (e.key === 'Escape') {
        if (root.querySelector('#skill-popover:popover-open')) { e.preventDefault(); this.closeSkill(true); }
        else if (root.querySelector('#turn-detail:popover-open')) { e.preventDefault(); root.querySelector<HTMLElement>('#turn-detail')!.hidePopover(); }
        else if (this.started && !this.busy && this.live()) { e.preventDefault(); this.cancelAction(); }
        return;
      }
      const match = /^(?:Digit|Numpad)([1-4])$/.exec(e.code);
      const slot = match ? Number(match[1]) : /^[1-4]$/.test(e.key) ? Number(e.key) : 0;
      if (!slot || !this.started || this.busy || !this.live()) return;
      const action = this.data.heroes.find(h => h.id === currentHeroId(this.state, this.data))?.actions[slot - 1];
      if (!action) return;
      e.preventDefault(); this.closeSkill(); this.root.querySelector<HTMLButtonElement>(`#action-${action}`)?.click();
    });
    new ResizeObserver(() => { this.positionSkill(); this.placeBackdrop(); }).observe(root);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.busy) this.finishPresentation(false);
      if (!document.hidden) this.queueAuto();
    });
    window.addEventListener('resize', () => { if (this.busy) this.finishPresentation(false); });
    window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', event => {
      this.scene?.configureEffects(this.combatPrefs, event.matches);
      if (this.busy) this.finishPresentation(false); else this.render();
    });
    this.render();
  }

  attach(scene: BattleScene): void { this.scene = scene; scene.setRiftStage(this.root.dataset.scene === 'tower_top'); this.render(); }
  /** Map prefetch of battle artwork (lazy scene); false until the scene is up, so the caller tries again later. */
  prefetch(actions: readonly string[], art: readonly string[]): boolean { if (!this.scene?.isReady) return false; this.scene.prefetch(actions, art); return true; }
  // Starts or resumes a battle from the expedition's recorded entry and commands.
  open(session: BattleSession): void {
    this.playback.cancel(); this.scene?.stopEffects(); this.presentation = undefined; this.busy = false;
    // Looping idles (the A4 bat hover) follow the saved effect level and OS preference from the first frame, not only once a turn plays.
    this.scene?.configureEffects(this.combatPrefs, window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    this.closeSkill(); this.session = session; this.root.dataset.scene = session.scene ?? 'ruins'; this.scene?.setRiftStage(this.root.dataset.scene === 'tower_top'); trackLqip(this.root, battleBackdropUrl(session.scene ?? 'ruins')); this.action = 'attack'; this.targeting = true;
    this.canvasInputAfterInfo = performance.now() + 250;
    if (this.data !== session.data) { this.scene?.setEncounter(session.data); this.data = session.data; }
    this.state = replay(session.data, session.commands, session.entry);
    this.started = session.commands.length > 0;
    this.heroId = currentHeroId(this.state, this.data) ?? this.state.heroes.find(h => h.hp > 0)?.id ?? this.data.heroes[0]!.id;
    this.inspectedActorId = this.heroId; this.fieldInspectedActorId = this.heroId;
    this.messages = [this.started ? 'กลับมาต่อสู้จากจังหวะที่บันทึกไว้' : `${kindLabel[session.kind]} · ${session.data.name}`];
    this.saved = true;
    this.autoHeld = false; this.autoWatch = undefined; this.autoNote = '';
    this.render(); this.scene?.refreshLayout(); this.queueAuto();
  }
  private get coachingMorvane(): boolean { return this.session?.kind === 'worldBoss' && this.data.id === 'wb-morvane'; }
  private get canCoach(): boolean { return this.session?.kind === 'tutorial' || this.coachingMorvane; }
  private get hintsEnabled(): boolean { return this.coachingMorvane ? this.morvaneHintsEnabled : this.tutorialHintsEnabled; }
  get encounter(): EncounterDefinition { return this.data; }
  // P11-04: a World Boss attempt also ends when round `roundLimit + 1` begins (the same rule as `wbPlay`).
  private live(s: BattleState = this.state): boolean { const limit = this.session?.roundLimit; return s.outcome === 'active' && !(limit && s.round > limit); }
  private get timeUp(): boolean { return this.state.outcome === 'active' && !this.live(); }
  sceneReady(): void { this.render(); }
  fieldLayoutChanged(): void { this.syncPet(); this.renderFieldTargets(); this.renderFieldStatuses(); this.renderTutorial(); this.placeBackdrop(); }
  // The battle painting lies behind the whole view, framed to the arena so fighters stand on its floor.
  // Perf R6: measured once per frame after the DOM settles (it was read right after every render's writes, forcing layout).
  private backdropQueued = false;
  private placeBackdrop(): void {
    if (this.backdropQueued) return;
    this.backdropQueued = true;
    requestAnimationFrame(() => { this.backdropQueued = false; this.placeBackdropNow(); });
  }
  private placeBackdropNow(): void {
    const arena = this.root.querySelector<HTMLElement>('.arena'); if (!arena) return;
    const v = this.root.getBoundingClientRect(), a = arena.getBoundingClientRect(); if (!a.width || !a.height) return;
    const f = riftBackdropFrame({ w: v.width, h: v.height }, { x: a.left - v.left, y: a.top - v.top, w: a.width, h: a.height });
    const style = this.root.style;
    style.setProperty('--bd-x', `${f.x.toFixed(1)}px`); style.setProperty('--bd-y', `${f.y.toFixed(1)}px`);
    style.setProperty('--bd-w', `${f.w.toFixed(1)}px`); style.setProperty('--bd-h', `${f.h.toFixed(1)}px`);
  }
  private get displayState(): BattleState { return this.presentation?.frame ?? (!this.started ? beginBattle(this.data, this.session?.entry).initial : this.state); }
  private get stage(): TurnStage | undefined { return this.presentation?.resolution.turns[this.presentation.index]; }
  private get actingActor(): string | undefined { return this.stage?.events.some(e => e.type === 'cancel') ? undefined : this.stage?.actorId; }
  private get actingTarget(): string | undefined { return this.stage?.targetId; }

  choose(id: string, source: 'target' | 'canvas' = 'target'): void {
    if (!this.targeting || this.root.closest('[inert]') || this.root.querySelector('dialog[open]') || source === 'canvas' && performance.now() < this.canvasInputAfterInfo) return;
    if (!this.scene?.fieldReady || !this.started || this.busy || !this.live()) return;
    const actualTarget = targetKind(this.action) === 'party' && this.state.heroes.some(h => h.id === id && h.hp > 0) ? 'party'
      : targetKind(this.action) === 'enemies' && this.state.enemies.some(e => e.id === id && e.hp > 0) ? 'enemies' : id;
    const target = targetOptions(this.state, this.data, this.heroId, this.action).find(t => t.id === actualTarget);
    if (target?.valid) {
      // Retain the concrete unit tapped even when the command targets all enemies.
      if (this.data.enemies.some(e => e.id === id)) { this.fieldInspectedActorId = id; this.renderInspector(); }
      if (!this.openCooldownChoice(actualTarget)) this.execute(actualTarget);
    } else if (targetKind(this.action) === 'enemy' && this.data.heroes.some(h => h.id === id)) this.selectHero(id);
  }

  private selectHero(id: string): void {
    if (this.busy || id !== currentHeroId(this.state, this.data)) return;
    this.heroId = id; this.action = 'attack'; this.targeting = true; this.render();
  }

  private setHints(enabled: boolean): void {
    const morvane = this.coachingMorvane;
    if (morvane) this.morvaneHintsEnabled = enabled;
    else this.tutorialHintsEnabled = enabled;
    // Removing the strip moves the field under its closing touch.
    this.canvasInputAfterInfo = performance.now() + 250;
    try { this.storage?.setItem(morvane ? morvaneHintsKey : tutorialKey, enabled ? 'on' : 'off'); } catch { /* Preference is optional. */ }
    this.render();
    const focus = this.root.querySelector<HTMLDialogElement>('#game-info')!.open ? '#coach-toggle' :
      enabled && this.started && this.live() ? '#coach-dismiss' : '#battle-info';
    this.root.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true });
  }

  private renderTutorial(): void {
    const coach = this.root.querySelector<HTMLElement>('#battle-coach')!;
    const morvane = this.coachingMorvane;
    const hintState = this.presentation?.resolution.initial ?? this.state;
    const lesson = this.started && this.canCoach && this.hintsEnabled && (!morvane || this.live(hintState))
      ? (morvane ? morvaneLesson : battleLesson)(hintState, this.data) : undefined;
    const resized = coach.hidden !== !lesson;
    coach.hidden = !lesson;
    // Owner 2026-11-20: the coach takes the inspector's place instead of a strip of the field, so the first battle's
    // figures are as large as in any other battle (the inspector returns when the hints end or are dismissed).
    this.root.querySelector<HTMLElement>('#unit-inspector')!.hidden = !!lesson;
    this.root.querySelectorAll('.coach-focus').forEach(el => el.classList.remove('coach-focus'));
    if (!lesson) { delete coach.dataset.lesson; if (resized) this.scene?.refreshLayout(); return; }
    coach.dataset.lesson = String(lesson.step);
    const p = this.presentation;
    let title = `${heroText[lesson.heroId]?.name ?? ''} · ${lesson.title}`; let copy = `“${heroVoice(lesson.heroId, lesson.action)}” ${lesson.copy}`;
    if (morvane) {
      title = 'คำแนะนำ Morvane';
      const target = lesson.targetId === 'enemies' ? 'กลุ่มศัตรู' : actorName(lesson.targetId, this.data);
      copy = p ? morvaneAdvice : `${this.data.skills[lesson.action].name} → ${target}`;
    }
    const speaker = p ? undefined : lesson.heroId; const face = this.root.querySelector<HTMLElement>('#coach-face')!;
    if (face.dataset.hero !== (speaker ?? '')) { face.dataset.hero = speaker ?? ''; face.innerHTML = speaker ? portrait(speaker) : ''; }
    if (!morvane && p?.revealed) {
      lesson.step = p.resolution.initial.commands.length + 1;
      const event = this.stage!.events.find(e => e.type !== 'outcome');
      title = p.phase === 'hero' ? 'เทิร์นฮีโร่ตามความเร็ว' : 'ถึงเทิร์นศัตรู';
      copy = event ? eventThai(event, this.displayState, this.data) : 'การตอบโต้จังหวะนี้ถูกยกเลิก';
      if (p.phase === 'hero' && this.stage?.action === 'mark') copy = `${actorName(this.stage!.targetId, this.data)} ติดตราแล้ว · ไลราตีเป้านี้ครั้งถัดไป +${this.data.rules.markedBonus}`;
    } else if (!morvane && p) {
      title = 'กำลังเตรียมท่า'; copy = 'ติดตามผู้ลงมือและเป้าหมาย · ผลจะแสดงเมื่อท่าถึงเป้า';
    } else if (!p) {
      const next = this.heroId !== lesson.heroId ? `#hero-${lesson.heroId}` : this.action !== lesson.action ? `#action-${lesson.action}` : `#target-${lesson.targetId}`;
      this.root.querySelector(next)?.classList.add('coach-focus');
      if (!morvane && lesson.step === 1) this.root.querySelector('#intent')?.classList.add('coach-focus');
    }
    const heading = morvane ? title : `ศึกแรก ${lesson.step} · ${title}`;
    const titleNode = this.root.querySelector('#coach-title')!; const copyNode = this.root.querySelector('#coach-copy')!;
    // Layout-only updates retain settings focus and avoid repeating live copy.
    if (titleNode.textContent !== heading) titleNode.textContent = heading;
    if (copyNode.textContent !== copy) copyNode.textContent = copy;
    if (resized) this.scene?.refreshLayout();
  }

  private showSkill(): void {
    if (!this.started || this.busy || !this.live()) return;
    const skill = this.data.skills[this.action];
    this.root.querySelector('#skill-title')!.textContent = `${skill.name} · ${actorName(this.heroId, this.data)}`;
    this.root.querySelector('#skill-copy')!.textContent = skillDescription(this.action, this.heroId, this.data);
    const options = targetOptions(this.state, this.data, this.heroId, this.action);
    this.root.querySelector('#skill-availability')!.textContent = options.some(t => t.valid) ? 'พร้อมใช้ · แตะเป้าหมายที่มีเครื่องหมาย' : reasonThai(options.find(t => t.reason)?.reason ?? '');
    const popup = this.root.querySelector<HTMLElement>('#skill-popover')!;
    if (!popup.matches(':popover-open')) popup.showPopover();
    this.root.querySelector('#skill-details')?.setAttribute('aria-expanded', 'true');
    popup.focus({ preventScroll: true });
    this.positionSkill();
  }

  private positionSkill(): void {
    const popup = this.root.querySelector<HTMLElement>('#skill-popover:popover-open'); if (!popup) return;
    const bounds = gameBounds();
    const dock = this.root.querySelector('.command-dock')!.getBoundingClientRect();
    popup.style.left = `${Math.max(bounds.left + 8, Math.min(bounds.right - popup.offsetWidth - 8, dock.left))}px`;
    const preferredTop = this.root.querySelector('.masthead')!.getBoundingClientRect().bottom + 6;
    popup.style.top = `${Math.max(bounds.top + 8, Math.min(bounds.bottom - popup.offsetHeight - 8, preferredTop))}px`;
  }

  private cancelAction(): void {
    this.closeSkill(); this.targeting = false; this.canvasInputAfterInfo = performance.now() + 250; this.render();
    this.root.querySelector<HTMLElement>(`#action-${this.action}`)?.focus({ preventScroll: true });
  }

  private showTurnInfo(button: HTMLButtonElement): void {
    const id = button.dataset.value!; const d = this.data;
    const def = d.heroes.find(h => h.id === id) ?? d.enemies.find(e => e.id === id);
    const actor = this.displayState.heroes.find(h => h.id === id) ?? this.displayState.enemies.find(e => e.id === id);
    if (!def || !actor) return;
    this.inspectedActorId = id; this.fieldInspectedActorId = id;
    this.renderStatuses(); this.renderInspector();
    // Queue inspection never changes the selected skill, turn owner, or command log.
  }

  private closeSkill(returnFocus = false): void {
    const popup = this.root.querySelector<HTMLElement>('#skill-popover:popover-open'); if (!popup) return;
    popup.hidePopover();
    this.root.querySelector('#skill-details')?.setAttribute('aria-expanded', 'false');
    if (returnFocus) {
      this.canvasInputAfterInfo = performance.now() + 250;
      this.root.querySelector<HTMLElement>(`#action-${this.action}`)?.focus({ preventScroll: true });
    }
  }

  private openCooldownChoice(targetId: string): boolean {
    // P03 Seer: a deflection needs its recipient, chosen here before the single commit (closing the dialog changes nothing).
    if (this.action === 'deflectfate') {
      const recipients = this.state.enemies.filter(e => e.hp > 0 && e.id !== targetId && !deflectReason(this.state, this.data, this.heroId, targetId, e.id));
      if (!recipients.length) return false;
      this.pendingCooldown = { beat: this.state.beat, heroId: this.heroId, action: this.action, targetId };
      this.root.querySelector('#cooldown-choice-title')!.textContent = 'เลือกศัตรูที่จะรับท่า';
      this.root.querySelector('#cooldown-choice-copy')!.textContent = `${this.data.skills[this.action].name} → ${actorName(targetId, this.data)} · เลือกเพื่อยืนยันหนึ่งคำสั่ง`;
      this.root.querySelector('#cooldown-choice-options')!.innerHTML = recipients.map(e => `<button data-ui="deflect-recipient" data-value="${e.id}"><span><b>${actorName(e.id, this.data)}</b><small>เลือด ${e.hp}</small></span></button>`).join('');
      this.closeSkill();
      this.root.querySelector<HTMLDialogElement>('#cooldown-choice')!.showModal();
      this.root.querySelector<HTMLButtonElement>('#cooldown-choice-options button')?.focus({ preventScroll: true });
      return true;
    }
    // Dancer rework (save v48): no dance asks for a cooling skill or a cooldown recipient any more.
    return false;
  }

  private finishCooldownChoice(extra: Pick<Command, 'cooldownAction' | 'cooldownTargetId' | 'recipientId'>): void {
    const pending = this.pendingCooldown;
    this.pendingCooldown = undefined;
    this.root.querySelector<HTMLDialogElement>('#cooldown-choice')!.close();
    if (!pending || pending.beat !== this.state.beat || pending.heroId !== this.heroId || pending.action !== this.action) return;
    this.execute(pending.targetId, extra);
  }

  private execute(targetId: string, extra: Pick<Command, 'cooldownAction' | 'cooldownTargetId' | 'recipientId'> = {}): void {
    if (!this.scene?.fieldReady || !this.started || this.busy || !this.live()) return;
    const command: Command = { beat: this.state.beat, heroId: this.heroId, action: this.action, targetId, ...extra };
    this.present(resolveCommand(this.state, this.data, command, true));
  }

  private present(result: Resolution): void {
    this.closeSkill();
    // Commit every actual actor turn before presentation. Reload never repeats damage.
    this.state = result.state;
    this.saved = this.session?.commit(this.state) ?? false;
    const logStart = this.messages.length;
    const logEnds = result.turns.map(turn => {
      this.messages.push(`รอบ ${turn.round} · เทิร์น${turn.side === 'hero' ? 'ฮีโร่' : 'ศัตรู'} · ${actorName(turn.actorId, this.data)}${turn.action ? ` ${this.data.skills[turn.action].name}` : ''}`,
        ...turn.events.map(event => eventThai(event, turn.after!, this.data)));
      return this.messages.length;
    });
    if (!result.turns.length) { this.busy = false; this.heroId = currentHeroId(this.state, this.data) ?? this.heroId; this.fieldInspectedActorId = this.heroId; this.render(); this.queueAuto(); return; }
    this.busy = true;
    const first = result.turns[0]!;
    this.presentation = { phase: first.side, index: 0, resolution: result, frame: first.before!, logEnds, revealed: false, logStart };
    this.showStage();
    this.root.querySelector<HTMLElement>('#skip-turn')?.focus({ preventScroll: true });
  }

  private showStage(): void {
    const playback = this.presentation; if (!playback) return;
    const turn = playback.resolution.turns[playback.index]!;
    playback.phase = turn.side; playback.frame = turn.before!; playback.revealed = false;
    if (turn.side === 'hero') this.heroId = turn.actorId;
    // Reset the field inspector only at a turn boundary, never on contact/resize.
    // A hero's enemy action shows that target through its displayed HP change;
    // other stages default to their owner. Manual inspection lasts until the next stage.
    const enemyTarget = this.data.enemies.find(e => e.id === (turn.targetId === 'enemies' ? this.fieldInspectedActorId : turn.targetId));
    this.fieldInspectedActorId = turn.side === 'hero' && enemyTarget ? enemyTarget.id : turn.actorId;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timing = stageTiming(turn, reduced, this.combatPrefs.speed === 'fast', this.session?.kind === 'boss');
    const stop = hitStopMs(turn, reduced, this.combatPrefs.intensity === 'reduced');
    const lead = prepareSound(turn, this.data, timing.contact);
    this.scene?.configureEffects(this.combatPrefs, reduced);
    this.render();
    let stopPrepare = () => {};
    this.playback.start([
      { at: lead?.at ?? 0, run: () => {
        if (lead) {
          stopPrepare = sfx.play(lead.name); this.playback.own(stopPrepare);
        }
      } },
      { at: timing.contact, run: () => {
        if (this.presentation !== playback) return;
        if (!lead?.ring) stopPrepare();
        playback.frame = turn.after!; playback.revealed = true;
        this.petAct = turn.events.some(e => e.sourceId === PET_SOURCE);
        this.render(false); this.scene?.play(turn, timing.end - timing.contact, stop); this.stageSound(turn);
      } },
      { at: stop + Math.min(timing.end - 40, timing.contact + (this.combatPrefs.speed === 'fast' ? 140 : 220)), run: () => {
        if (turn.events.some(e => e.type === 'down')) this.playback.own(sfx.play('down'));
      } },
      { at: timing.end + stop, run: () => {
        if (this.presentation !== playback) return;
        this.scene?.stopEffects(); this.petAct = false;
        if (++playback.index < playback.resolution.turns.length) this.showStage();
        else this.finishPresentation();
      } },
    ]);
    this.playback.own(() => this.scene?.stopEffects());
    this.scene?.prepare(turn, timing.contact);
  }

  // Placeholder synth sounds for one actor turn (platform/sfx.ts), from its events.
  private stageSound(turn: TurnStage): void {
    for (const name of contactSounds(turn, this.data)) this.playback.own(sfx.play(name));
  }
  private renderCombatSettings(): void {
    this.set('combat-settings', `<h3>ภาพการต่อสู้</h3><p>ค่าที่เปลี่ยนใช้ตั้งแต่เทิร์นถัดไป · ไม่เปลี่ยนผลต่อสู้</p><button data-ui="combat-speed" id="combat-speed" class="quiet" aria-pressed="${this.combatPrefs.speed === 'fast'}">ความเร็ว: ${this.combatPrefs.speed === 'fast' ? 'เร็ว' : 'ปกติ'}</button><button data-ui="combat-intensity" id="combat-intensity" class="quiet" aria-pressed="${this.combatPrefs.intensity === 'reduced'}">เอฟเฟกต์: ${this.combatPrefs.intensity === 'reduced' ? 'ลด' : 'มาตรฐาน'}</button><p>เมื่ออุปกรณ์ตั้งค่าลดการเคลื่อนไหว จะแสดงผลทันทีโดยไม่เคลื่อนภาพ</p>`);
  }

  private finishPresentation(audible = true): void {
    if (!this.presentation) return;
    this.playback.cancel(); this.scene?.stopEffects();
    if (audible && !document.hidden && !this.live()) this.playback.own(sfx.play(this.state.outcome === 'victory' ? 'victory' : this.timeUp ? 'claim' : 'defeat'));
    this.presentation = undefined; this.busy = false; this.petAct = false;
    const nextHero = currentHeroId(this.state, this.data);
    this.heroId = nextHero ?? this.heroId;
    this.fieldInspectedActorId = nextHero ?? this.fieldInspectedActorId;
    this.action = 'attack'; this.targeting = true; this.render();
    // Item 6: the cheer or collapse plays once, from the real outcome, after the last turn's playback.
    if (this.state.outcome === 'victory' || this.state.outcome === 'defeat') this.scene?.finish(this.state.outcome);
    if (this.live() && !document.hidden && !this.root.closest('[inert]') && !this.root.querySelector('dialog[open]')) this.root.querySelector<HTMLElement>('#action-attack')?.focus({ preventScroll: true });
    this.queueAuto();
  }

  // Random battles and World Boss attempts (owner 2026-11-26 “ให้บอสโลก มี Auto ด้วย”).
  private get autoAllowed(): boolean { return !!this.session?.auto && (this.session.kind === 'random' || this.session.kind === 'worldBoss'); }
  private get autoRunning(): boolean { return this.autoAllowed && this.auto.on && !this.autoHeld; }
  private saveAuto(): void {
    try { this.storage?.setItem(autoSettingsKey, JSON.stringify(this.auto)); } catch { /* The choice still applies to this session. */ }
    this.renderAuto();
  }
  private toggleAuto(): void {
    if (!this.autoAllowed) return;
    if (this.autoRunning) { this.auto.on = false; this.autoNote = ''; }
    // Turning it on (or back on after a stop) watches the party from now: heroes already under the line stop it only by falling.
    else { this.auto.on = true; this.autoHeld = false; this.autoNote = ''; this.autoWatch = autoWatch(this.state, this.data, this.auto.stopHp); }
    this.saveAuto(); this.queueAuto();
    this.root.querySelector<HTMLElement>('#battle-auto')?.focus({ preventScroll: true });
  }
  // One auto command after a short look at the turn owner. It waits while anything covers the battle (a dialog, another
  // view, a hidden tab, rotation guidance) and never runs during presentation; the command goes through the same commit.
  private queueAuto(): void {
    if (this.autoTimer !== undefined) { clearTimeout(this.autoTimer); this.autoTimer = undefined; }
    if (!this.autoRunning || !this.session || !this.live()) return;
    this.autoTimer = setTimeout(() => { this.autoTimer = undefined; this.autoStep(); }, this.combatPrefs.speed === 'fast' ? 250 : 500);
  }
  private autoStep(): void {
    if (!this.autoRunning || !this.session || !this.live()) return;
    const covered = !this.started || this.busy || !this.scene?.fieldReady || document.hidden || this.root.classList.contains('view-off') || !!this.root.closest('[inert]')
      || !!this.root.querySelector('dialog[open]') || document.documentElement.dataset.orientationBlocked === 'true';
    if (covered) { this.queueAuto(); return; }
    this.autoWatch ??= autoWatch(this.state, this.data, this.auto.stopHp);
    const stop = autoStopReason(this.state, this.data, this.auto.stopHp, this.autoWatch);
    const command = stop ? undefined : autoCommand(this.state, this.data, this.auto.off, this.session.kind === 'worldBoss' ? AUTO_LAPSE_WORLD_BOSS : AUTO_LAPSE);
    if (!command) {
      this.autoHeld = true;
      this.autoNote = stop ? `ออโต้หยุด · ${actorName(stop.heroId, this.data)} ${stop.reason === 'down' ? 'ล้ม' : `เลือดต่ำกว่า ${this.auto.stopHp}%`} · สั่งเองต่อ หรือแตะ AUTO` : 'ออโต้หยุด · ไม่มีคำสั่งที่ใช้ได้ · สั่งเองต่อ';
      this.messages.push(this.autoNote); this.render(); return;
    }
    this.heroId = command.heroId; this.action = command.action; this.targeting = true;
    this.present(resolveCommand(this.state, this.data, command, true));
  }
  // TOWER-2: the give-up button asks twice (a second tap within a few seconds confirms); only on a live, idle battle.
  private giveUpArmed = false;
  private giveUp(): void {
    if (!this.session?.giveUp || !this.live() || this.busy) return;
    if (!this.giveUpArmed) { this.giveUpArmed = true; this.renderGiveUp(); setTimeout(() => { this.giveUpArmed = false; this.renderGiveUp(); }, 4000); return; }
    this.giveUpArmed = false; this.session.giveUp();
  }
  private renderGiveUp(): void {
    const button = this.root.querySelector<HTMLButtonElement>('#battle-giveup'); if (!button) return;
    button.hidden = !(this.session?.giveUp && this.started && this.live());
    button.textContent = this.giveUpArmed ? 'แตะอีกครั้งเพื่อยืนยัน' : 'ยอมแพ้';
    button.dataset.armed = String(this.giveUpArmed);
    button.setAttribute('aria-label', this.giveUpArmed ? 'ยืนยันยอมแพ้ · นับเป็นแพ้ กลับต้นช่วงเลือดเต็ม' : 'ยอมแพ้ · นับเป็นแพ้');
  }
  private renderAuto(): void {
    const button = this.root.querySelector<HTMLButtonElement>('#battle-auto')!;
    button.hidden = !this.autoAllowed;
    button.setAttribute('aria-pressed', String(this.autoRunning));
    button.setAttribute('aria-label', this.autoRunning ? 'ต่อสู้อัตโนมัติอยู่ · แตะเพื่อหยุด' : 'เริ่มต่อสู้อัตโนมัติ');
    const status = this.root.querySelector<HTMLElement>('#auto-status')!;
    const note = this.autoAllowed && this.autoHeld && this.live() ? this.autoNote : '';
    status.hidden = !note; if (status.textContent !== note) status.textContent = note;
    const skills = [...new Set(this.data.heroes.flatMap(h => h.actions))].filter(a => a !== 'attack');
    const users = (a: ActionId) => this.data.heroes.filter(h => h.actions.includes(a)).map(h => actorName(h.id, this.data)).join(', ');
    this.set('auto-settings', `<strong>ต่อสู้อัตโนมัติ (AUTO)</strong><p>ใช้ได้ในการต่อสู้สุ่มและบอสโลก · เลือกสกิลจากผลของเทิร์นนี้ ไม่อ่านท่าที่ศัตรูประกาศ ไม่ตั้งรับหรือขัดจังหวะให้ และบางเทิร์นแค่โจมตีพื้นฐาน · หยุดเองเมื่อฮีโร่ล้ม</p>`
      + `<p>หยุดเมื่อเลือดฮีโร่ต่ำกว่า</p><div class="auto-choices" role="group" aria-label="หยุดออโต้เมื่อเลือดต่ำกว่า">${AUTO_STOP_CHOICES.map(v => `<button id="auto-stop-${v}" data-ui="auto-stop" data-value="${v}" class="quiet" aria-pressed="${this.auto.stopHp === v}">${v ? `${v}%` : 'ไม่หยุด'}</button>`).join('')}</div>`
      + (skills.length ? `<p>สกิลที่ออโต้ใช้ได้ (โจมตีพื้นฐานใช้ได้เสมอ)</p><div class="auto-choices" role="group" aria-label="สกิลที่ออโต้ใช้ได้">${skills.map(a => { const on = !this.auto.off.includes(a); return `<button id="auto-skill-${a}" data-ui="auto-skill" data-value="${a}" class="quiet" aria-pressed="${on}" aria-label="${escapeHtml(`${this.data.skills[a].name} · ${users(a)} · ${on ? 'ออโต้ใช้ได้' : 'ออโต้ไม่ใช้'}`)}">${escapeHtml(this.data.skills[a].name)}<small>${on ? 'ใช้' : 'ไม่ใช้'}</small></button>`; }).join('')}</div>` : ''));
  }

  // Perf R6: rewrite a HUD part only when its markup changed (most renders change one or two of ~25 parts).
  private set(id: string, content: string): void { setHtml(this.root.querySelector(`#${id}`)!, content); }

  // Enemy ids are field positions; their portrait follows the encounter's art.
  private portrait(id: string): string { return portrait(artOf(this.data, id)); }

  private renderPhase(): void {
    const turn = this.stage; const d = this.data; const s = this.displayState;
    const canceled = turn?.events.some(e => e.type === 'cancel');
    const mode = turn?.side ?? (!this.live(s) ? 'finished' : 'choice');
    const actor = turn?.actorId ?? this.heroId;
    const title = !this.started ? 'เรียงเทิร์นตามความเร็ว' : turn ? canceled ? `${actorName(actor, d)} · ถูกขัดจังหวะ` : `เทิร์น${turn.side === 'hero' ? 'ฮีโร่' : 'ศัตรู'} · ${actorName(actor, d)}` : !this.live(s) ? `จบการต่อสู้ · ${s.outcome === 'victory' ? 'ชนะแล้ว' : s.outcome === 'active' ? 'ครบรอบ' : 'แพ้แล้ว'}` : `เทิร์นของคุณ · ${actorName(actor, d)}`;
    const detail = turn ? canceled ? 'ศัตรูเสียเทิร์นนี้' : `${turn.action ? d.skills[turn.action].name : turn.intent ? intentName(turn.intent) : 'ลงมือ'} → ${actorName(turn.targetId, d)}` : !this.live(s) ? 'กดปุ่มด้านล่างเพื่อไปต่อ' : 'SPD มากเริ่มก่อน · คนละ 1 ครั้งต่อรอบ';
    this.turnTitle = title;
    const phaseRoot = this.root.querySelector<HTMLElement>('#turn-phase')!;
    phaseRoot.dataset.phase = mode; phaseRoot.dataset.actor = actor; phaseRoot.dataset.canceled = String(!!canceled);
    phaseRoot.dataset.effect = turn ? effectFamily(turn) : 'idle';
    phaseRoot.dataset.speed = this.combatPrefs.speed;
    phaseRoot.dataset.intensity = this.combatPrefs.intensity;
    phaseRoot.dataset.cue = this.presentation ? this.presentation.revealed ? 'impact' : 'prepare' : 'idle';
    this.set('turn-phase', `<div class="phase-head"><div class="phase-portrait">${this.portrait(actor)}</div><div class="phase-copy"><h2>${escapeHtml(title)}</h2><p>${escapeHtml(detail)}</p></div>${turn ? '<button id="skip-turn" data-ui="skip-turn" class="quiet">ดูผลทันที</button>' : ''}</div><div id="turn-order" aria-label="ลำดับเทิร์นตามความเร็ว"></div>`);
  }

  private renderSelectedHero(): void {
    const def = this.data.heroes.find(h => h.id === this.heroId)!;
    const hero = this.displayState.heroes.find(h => h.id === this.heroId)!;
    const text = heroText[this.heroId]!;
    this.set('selected-hero', `<div class="selected-info"><h2>${text.name}<span>${text.role} · ${def.lane === 'front' ? 'แนวหน้า' : 'แนวหลัง'}</span></h2><p class="selected-resource">เลือด ${hero.hp}/${def.maxHp}${hero.barrier ? ` · โล่ ${hero.barrier}` : ''} · พลังโจมตี ${def.attack} · SPD ${def.speed}</p></div><span class="selection-state">${hero.hp <= 0 ? 'ล้มแล้ว' : this.presentation?.phase === 'hero' ? 'กำลังลงมือ' : this.presentation ? 'รอศัตรู' : 'ถึงเทิร์น'}</span>`);
  }

  private renderTimeline(): void {
    const s = this.presentation?.revealed ? this.stage!.state : this.displayState;
    const count = Math.max(8, s.heroes.filter(h => h.hp > 0).length + s.enemies.filter(e => !e.absent && e.hp > 0).length);
    const slots = upcomingTurns(s, this.data, count); const next = this.nextTargetIds();
    this.root.querySelector('.phase-copy')!.insertAdjacentHTML('afterend', slots.length ? `<small class="queue-hint">คิว ${slots.length} · เลื่อนดู →</small>` : '');
    this.set('turn-order', slots.length ? `<ol tabindex="0" aria-label="คิว ${slots.length} เทิร์น เลื่อนซ้ายขวาหรือใช้ปุ่มลูกศรเพื่อดูทั้งหมด">${slots.map((slot, index) => {
      const blocked = slot.side === 'enemy' && (s.enemies.find(e => e.id === slot.actorId)?.interruptedRound === slot.round ||
        index === 0 && this.stage?.events.some(e => e.type === 'cancel'));
      const slotKind = slot.side === 'enemy' && !blocked ? damageKindOf(enemyIntent(s, this.data, slot.actorId, slot.round)) : undefined;
      const label = blocked ? 'หยุด' : index === 0 ? 'ตอนนี้' : slot.round > s.round ? `รอบ ${slot.round}` : index === 1 ? 'ถัดไป' : 'รอ';
      const attacker = next && slot.side === 'enemy' && slot.actorId === next.sourceId && slot.round === next.round;
      return `<li class="turn-slot ${slot.side} ${blocked ? 'blocked-turn' : ''} ${attacker ? 'next-attacker' : ''} ${index === 0 ? 'current-turn' : ''} ${slot.round > s.round ? 'later-round' : ''}" data-actor="${slot.actorId}" data-round="${slot.round}" ${index === 0 ? 'aria-current="step"' : ''} aria-label="${index === 0 ? 'ตอนนี้' : `ลำดับ ${index + 1}`} ${actorName(slot.actorId, this.data)} ความเร็ว ${slot.speed} รอบ ${slot.round}${blocked ? ' ถูกขัดจังหวะ' : ''}"><button data-ui="turn-info" data-value="${slot.actorId}" class="turn-icon" aria-pressed="${slot.actorId === this.fieldInspectedActorId}" title="${escapeHtml(actorName(slot.actorId, this.data))} · SPD ${slot.speed}" aria-label="${escapeHtml(actorName(slot.actorId, this.data))} · SPD ${slot.speed}${blocked ? ' · ถูกขัดจังหวะ' : ''}${slotKind ? ` · โจมตี${slotKind === 'energy' ? 'เวท' : 'กายภาพ'}` : ''}">${this.portrait(slot.actorId)}${slotKind ? kindGlyph(slotKind) : ''}</button><b class="turn-speed" aria-hidden="true">${slot.speed}</b><span class="sr-only"><b>${actorName(slot.actorId, this.data)}</b><small>${label} · ${slot.speed}</small></span></li>`;
    }).join('')}</ol>` : '<p>จบการต่อสู้แล้ว</p>');
  }

  private renderSituation(): void {
    const s = this.displayState; const d = this.data; const intent = this.stage?.side === 'enemy' ? this.stage.intent : s.intent;
    this.renderTimeline();
    // Reserves not yet summoned are not on the field.
    this.set('enemy-roster', d.enemies.filter(e => !s.enemies.find(v => v.id === e.id)?.absent).map(e => {
      const enemy = s.enemies.find(v => v.id === e.id)!;
      return `<div class="enemy-card ${enemy.hp <= 0 ? 'fallen' : ''} ${this.actingActor === e.id ? 'active-actor' : ''}" data-enemy="${e.id}">${this.portrait(e.id)}<div><strong>${actorName(e.id, d)}</strong><span class="enemy-hp">HP <b>${enemy.hp} / ${e.maxHp}</b>${enemy.markedUntil > s.round ? ' · ติดตรา' : enemy.hp <= 0 ? ' · กำจัดแล้ว' : ''}</span><span class="hp-track"><span style="width:${enemy.hp / e.maxHp * 100}%"></span></span></div></div>`;
    }).join(''));
    const living = s.heroes.filter(h => h.hp > 0);
    this.set('beat-status', `<span class="beat-chip">${this.busy ? 'กำลังแสดงผล…' : this.live(s) ? `รอบ ${s.round}${this.session?.roundLimit ? `/${this.session.roundLimit}` : ''}` : s.outcome === 'victory' ? 'ชนะแล้ว' : s.outcome === 'active' ? 'ครบรอบ' : 'แพ้แล้ว'}</span>${this.petChip(s)}<span class="turn-title" aria-hidden="true">${escapeHtml(this.turnTitle)}</span><span class="formation-chip">หน้า ${living.filter(h => d.heroes.find(v => v.id === h.id)!.lane === 'front').length} · หลัง ${living.filter(h => d.heroes.find(v => v.id === h.id)!.lane === 'back').length}</span>`);
    if (intent && (this.live(s) || this.presentation)) {
      const response = this.presentation?.phase === 'enemy';
      const hit = response ? this.stage?.events.find(e => e.type === 'damage') : undefined;
      const canceled = response ? this.stage?.events.some(e => e.type === 'cancel') : s.enemies.find(e => e.id === intent.sourceId)?.interruptedRound === intent.round;
      const dodge = response ? this.stage?.events.find(e => e.type === 'dodge') : undefined;
      const recipient = hit?.targetId ?? dodge?.targetId ?? intent.targetId;
      const target = s.heroes.find(h => h.id === recipient)!;
      const lethal = !this.presentation && !canceled && !target.evading && intent.damage >= target.hp + target.barrier;
      const heading = canceled ? 'การโจมตีนี้ถูกขัดจังหวะ' : dodge ? 'การโจมตีนี้พลาด' : response ? 'ศัตรูกำลังลงมือ' : `การโจมตีศัตรูถัดไป · รอบ ${intent.round}`;
      this.set('intent', `<div class="intent-icon" data-kind="${intent.kind}">${lineIcon(intent.kind === 'energy' ? 'bolt' : 'attack')}</div><div class="intent-copy"><p class="eyebrow">${heading}</p><h2>${actorName(intent.sourceId, d)} <span>→</span> ${intentTargetThai(intent, d, recipient)}</h2><p>${intentName(intent)}${damageKindOf(intent) ? ` ${kindPill(intent.kind)}` : ''}${intentDelayThai(intent) ? ` <b class="intent-delay">${escapeHtml(intentDelayThai(intent))}</b>` : ''} <span class="intent-rule">${intentRuleThai(intent)}</span></p>${lethal ? `<p class="lethal-warning">⚠ ${actorName(intent.targetId, d)} จะล้มหากรับการโจมตีนี้โดยไม่มีการป้องกัน</p>` : ''}</div><div class="intent-damage"><strong>${canceled || (!hit && !dodge && (intent.special === 'phase' || intent.special === 'stagger' || intent.summon || intent.charge)) ? '—' : dodge ? 0 : hit ? hit.amount : intent.damage}</strong><small>${dodge ? 'หลบได้' : hit ? 'เสียเลือด' : intent.special === 'phase' || intent.special === 'stagger' || intent.summon ? 'ไม่โจมตี' : intent.charge ? 'สะสมพลัง' : 'พลังโจมตี'}</small></div>`);
      this.root.querySelector('#intent')?.setAttribute('data-kind', damageKindOf(intent) ?? 'none');
    } else this.set('intent', `<div class="intent-icon">✧</div><div class="intent-copy"><p class="eyebrow">การต่อสู้จบแล้ว</p><h2>${s.outcome === 'victory' ? 'ศัตรูถูกกำจัดแล้ว' : s.outcome === 'active' ? 'ครบจำนวนรอบ' : 'ทีมของคุณล้มทั้งหมด'}</h2><p>${this.session?.kind === 'worldBoss' ? 'ผลศึกนับดาเมจที่ลงกับบอส · ทีมไม่เสียเลือดหรืออะไรในค่าย' : this.session?.kind === 'tower' ? (s.outcome === 'victory' ? 'เลือดที่เหลือติดตัวไปชั้นถัดไปจนถึงจุดพัก' : 'กลับไปต้นช่วงด้วยเลือดเต็ม · ไม่เสียของหรือเงิน') : s.outcome === 'victory' ? 'เลือดที่เหลือติดตัวไปศึกถัดไป' : 'ทีมจะถอยกลับไปฟื้นตัว'}</p></div>`);
    this.root.querySelector<HTMLElement>('#forecast-details')!.hidden = !this.live(s);
    this.set('forecast', plannedIntents(s, d).map(next => `<div><b>รอบ ${next.round} · ${actorName(next.sourceId, d)} · ${intentName(next)}</b><small>${intentTargetThai(next, d)}${next.special || next.charge || next.summon ? '' : ` · พลังโจมตี ${next.damage} · ${next.kind === 'energy' ? 'เวท' : 'กายภาพ'}`}${next.special || next.charge || next.summon || next.court || next.aim || next.all || next.unstoppable || intentDelayThai(next) ? ` · ${intentRuleThai(next)}` : ''}</small></div>`).join('') + (petForecastThai(s, d) ? `<div class="pet-forecast"><b>${escapeHtml(petForecastThai(s, d))}</b></div>` : '') + (this.live(s) ? '<p>แผนนี้สมมติว่าตัวละครยังอยู่ เปลี่ยนได้เมื่อมีใครล้ม เป้าหมายจะถูกกำหนดจริงเมื่อถึงเทิร์นศัตรู</p>' : ''));
    this.set('formation-info', '<div><strong>แนวหน้า 2 · แนวหลัง 2</strong><p>กายภาพโจมตีแนวหน้าก่อน · พลังงานถึงแนวหลังได้ · สกิลเฉพาะมีคูลดาวน์</p></div><div><strong>ศัตรูแถวหน้าบังแถวหลัง</strong><p>ฮีโร่แนวหน้าตีแถวหลังได้เมื่อแถวหน้าล้ม หรือใช้สกิลตีทะลุ (แทงทะลวง ติดตรา แทงข้างหลัง ท้าดวล) · ฮีโร่แนวหลังตีได้ทุกช่อง</p></div>');
    const k = this.session?.kind ?? 'random'; const fallen = s.heroes.filter(h => h.hp <= 0).length;
    this.set('start-screen', !this.started ? `<div class="start-card"><p class="eyebrow">${kindLabel[k]}</p><h2>${escapeHtml(d.name)}</h2><p>${k === 'tutorial' ? 'ศึกแรกของการเดินทาง · คำแนะนำจะพาใช้สกิลของทุกอาชีพ' : k === 'tower' ? 'ชั้นเดียว ศัตรูตายตัว · เลือดที่เหลือติดตัวไปชั้นถัดไปจนถึงจุดพัก · ไม่มียา ไม่มีออโต้ · แพ้หรือยอมแพ้กลับต้นช่วง เลือดเต็ม' : k === 'worldBoss' ? `ทีมเลือดเต็ม · สูงสุด ${this.session?.roundLimit} รอบ · นับเฉพาะเลือดที่บอสเสียจริง` : k === 'boss' ? 'บอสสลับโจมตีกายภาพและพลังงาน · อ่านแผนแล้วป้องกันให้ทัน' : 'ศัตรูขวางทาง · เลือดที่เหลือติดตัวเข้าศึกนี้'}${fallen ? `<br>${fallen} คนล้มอยู่และไม่ได้ลงมือในศึกนี้` : ''}</p><button data-ui="start" id="start" class="primary" ${!this.scene?.fieldReady ? 'disabled' : ''}>${this.scene?.fieldReady ? 'เริ่มต่อสู้ →' : 'กำลังเตรียมสนาม…'}</button></div>` : !this.presentation && !this.live(s) ? `<div class="result-card" role="status"><p class="eyebrow">${k === 'worldBoss' ? 'บอสโลก' : k === 'tower' ? 'หอคอยแห่งชะตา' : s.outcome === 'victory' ? 'ชนะศึก' : k === 'tutorial' ? 'ลองอีกครั้งได้' : 'ถอยกลับไปตั้งหลัก'}</p><h2>${s.outcome === 'victory' ? 'ชนะแล้ว' : s.outcome === 'active' ? `ครบ ${this.session?.roundLimit} รอบ` : 'แพ้แล้ว'}</h2>${k === 'worldBoss' ? `<p class="wb-damage">ดาเมจที่ลงกับบอส <b>${wbDamage(s, d)}</b></p>` : ''}<p>ยืนอยู่ ${s.heroes.filter(h => h.hp > 0).length} / ${s.heroes.length} คน · เลือดทีม ${s.heroes.reduce((hp, h) => hp + h.hp, 0)}<br>ใช้ ${s.commands.length} คำสั่ง</p>${s.outcome === 'victory' ? `<strong class="party-result">${s.heroes.every(h => h.hp > 0) ? 'รักษาทีมครบทุกคน' : 'ชนะ แต่สมาชิกที่ล้มต้องรอพักที่แคมป์'}</strong>` : ''}<button data-ui="leave" id="leave-battle" class="primary">${escapeHtml(this.session?.leaveLabel(s.outcome) ?? 'ไปต่อ')}</button></div>` : '');
  }

  // OD-66: communion names an ally but strikes the foe aiming at them; say which one.
  private saintNote(id: string, valid: boolean): string {
    if (this.action !== 'communion' || !valid || !this.heroId) return '';
    const foe = communionFoe(this.displayState, this.data, this.heroId, id);
    return foe ? ` · ตี${actorName(foe, this.data)}` : '';
  }
  private renderParty(disabled: boolean): void {
    const s = this.displayState; const d = this.data;
    // Owner 2026-10-31: a move for our side (an ally, oneself or the whole team) can also be cast by tapping the hero's
    // card in the HUD; it commits exactly like tapping that hero on the field.
    const allySide = this.targeting && !disabled && this.started && !this.busy && this.live(s) && ['ally', 'self', 'party'].includes(targetKind(this.action));
    const hudTargets = new Map(allySide ? this.currentTargets().map(t => [t.id, t] as const) : []);
    this.set('party', this.data.heroes.map((h, i) => {
      const hero = s.heroes[i]!; const text = heroText[h.id]!; const selected = h.id === this.heroId; const waiting = this.live(s) && !selected;
      // As a target the card keeps its content; only its role (and the disabled rule) changes.
      const hud = hudTargets.get(h.id);
      const hudLabel = hud ? ` aria-label="${escapeHtml(`ใช้${d.skills[this.action].name}กับ${targetKind(this.action) === 'party' ? 'ทั้งทีม โดยแตะ' : ''}${text.name} · เลือด ${hero.hp}/${h.maxHp}${this.saintNote(h.id, hud.valid)}${!hud.valid ? ` · ${reasonThai(hud.reason)}` : ''}`)}"` : '';
      const skills = h.actions.filter(a => a !== 'attack');
      return `<button id="hero-${h.id}" data-ui="${hud ? 'target' : 'hero'}" data-value="${h.id}" data-lane="${h.lane}" class="hero-card ${h.id} ${hud ? `hud-target${hud.valid ? ' valid-target' : ''}` : ''} ${hero.hp <= 0 ? 'fallen' : ''} ${selected ? 'selected' : 'waiting-turn'} ${this.actingActor === h.id ? 'active-actor' : ''}" aria-pressed="${selected}"${hudLabel} ${hud ? (hud.valid ? '' : 'disabled') : disabled || hero.hp <= 0 || waiting ? 'disabled' : ''}><span class="hero-emblem">${this.portrait(h.id)}</span><span class="hero-copy"><span class="hero-class"><b>${h.lane === 'front' ? 'FRONT' : 'BACK'}</b> ${text.role}</span><strong>${text.name}</strong>${hud?.valid ? '<span class="hud-cast-cue" aria-hidden="true">ร่าย</span>' : ''}<span class="hero-hp"><span class="hp-amount"><span class="hp-label">HP</span> ${hero.hp} / ${h.maxHp}</span>${hero.barrier ? `<small class="barrier-info">โล่ ${hero.barrier}</small>` : ''}${hero.evading ? '<small class="barrier-info">ก้าวเงา</small>' : ''}${s.taunt?.heroId === h.id ? '<small class="barrier-info">ยั่วยุ</small>' : ''}${s.song?.heroId === h.id ? `<small class="barrier-info">${d.skills[s.song.action].name}</small>` : ''}${s.rally?.ids.includes(h.id) ? '<small class="barrier-info">ตั้งรับหมู่</small>' : ''}${s.sanctuary?.targetId === h.id ? '<small class="barrier-info">คุ้มภัย</small>' : ''}${s.counter?.heroId === h.id && s.counter.wall ? '<small class="barrier-info">กำแพงทวน</small>' : ''}${fatigueDot(h.fatigue)}${hero.hp <= 0 ? ' · ล้มแล้ว' : ''}</span><span class="hp-track"><span style="width:${healthRatio(hero.hp, h.maxHp) * 100}%;background:${healthColors[healthTone(hero.hp, h.maxHp)]}"></span></span></span><span class="hero-skills">${skills.map(action => {
        const remaining = Math.max(0, (hero.cooldowns[action] ?? 0) - s.round);
        const available = targetOptions(s, d, h.id, action).some(t => t.valid);
        const status = hero.hp <= 0 ? 'ล้มแล้ว' : !this.live(s) ? 'จบแล้ว' : waiting ? 'รอเทิร์น' : remaining ? `รอ ${remaining} รอบ` : available ? 'พร้อมใช้' : action === 'heal' || action === 'prayer' ? 'เลือดเต็ม' : action === 'ward' ? 'โล่เต็ม' : action === 'finale' ? 'ยังไม่มีเพลง' : 'ยังใช้ไม่ได้';
        return `<span class="skill-status ${available ? 'ready' : 'cooling'}" data-skill="${action}">${icon(action)}<span>${d.skills[action].name}<small>${status}</small></span></span>`;
      }).join('')}</span>${selected ? `<span class="selected-tag">${this.presentation?.phase === 'hero' ? 'ลงมือ' : this.presentation ? 'รอ' : 'ถึงเทิร์น'}</span>` : ''}</button>`;
    }).join(''));
  }

  private renderCommands(disabled: boolean): void {
    const s = this.displayState; const d = this.data;
    const hero = d.heroes.find(h => h.id === this.heroId)!;
    const options = targetOptions(s,d,this.heroId,this.action);
    const noTarget = !disabled && !options.some(t=>t.valid) ? reasonThai(options.find(t=>t.reason)?.reason ?? '') : '';

    this.root.querySelector<HTMLElement>('.command-dock')!.dataset.ready = String(!disabled);
    this.set('commands', `<h2 class="step-heading"><span>2</span>${heroText[this.heroId]!.role} · เลือกคำสั่ง</h2><div class="actions">${hero.actions.map((action, index) => {
      const text = { ...d.skills[action], cooldown: skillCooldown(d, this.heroId, action) }; const reason = actionReason(s, d, this.heroId, action);
      const info = this.targeting && action === this.action ? `<button id="skill-details" data-ui="skill-info" class="skill-info" aria-label="ดูคำอธิบายสกิล${text.name}" aria-haspopup="dialog" aria-controls="skill-popover"${!this.started || this.busy || !this.live(s) || disabled ? ' disabled' : ''}>ⓘ</button>` : '';
      return `<div class="action-option">${info}<button id="action-${action}" data-ui="action" data-value="${action}" aria-keyshortcuts="${index + 1}" class="action ${action} ${this.targeting && this.action === action ? 'selected' : ''}" aria-pressed="${this.targeting && this.action === action}" aria-describedby="reason-${action}" ${disabled ? 'disabled' : ''} data-unavailable="${!!reason}"><kbd class="key-hint">${index + 1}</kbd>${icon(action)}<strong>${text.name}</strong><small>${text.english}</small><span class="skill-value">${action === 'cadence' ? `โล่ ${skillPower(d, this.heroId, action)}` : action === 'duet' ? `ตามซ้ำ ${skillPower(d, this.heroId, action)}%` : action === 'rounddance' ? `โล่ ${skillPower(d, this.heroId, action)} ทุกคน` : action === 'deepbeat' ? `ลด ${skillPower(d, this.heroId, action)}%` : action === 'closingstep' ? `จังหวะ ${s.heroes.find(h => h.id === this.heroId)?.beats ?? 0}/${BEAT_MAX}` : action === 'releasefist' ? `พลัง ${releasePower(d, this.heroId, Math.max(1, chiOf(s, this.heroId)))} · ปราณ ${chiOf(s, this.heroId)}` : action === 'attack' ? `พลัง ${hero.attack}` : action === 'mark' ? `โบนัส +${d.rules.markedBonus}` : action === 'guard' ? `ลด ${Math.round(guardReductionOf(d, this.heroId) * 100)}%` : action === 'rally' ? `ลด ${d.rules.rallyReduction * 100}%` : action === 'sanctuary' ? 'กันล้ม' : `พลัง ${skillPower(d, this.heroId, action)}`}</span></button>${cooling(s, this.heroId, action) ? `<span class="cd-badge" aria-hidden="true">รอ ${cooling(s, this.heroId, action)}</span>` : ''}<p id="reason-${action}" class="${reason ? 'unavailable-reason' : ''}">${escapeHtml(reason ? reasonThai(reason) : text.cooldown ? `คูลดาวน์ ${text.cooldown} รอบ` : 'ใช้ได้ทุกเทิร์น')}</p></div>`;
    }).join('')}</div><details class="action-help"><summary>วิธีใช้${d.skills[this.action].name}</summary><p class="action-description">${skillDescription(this.action, this.heroId, d)}</p></details><p class="target-hint">${!disabled && this.targeting && ['ally', 'self', 'party'].includes(targetKind(this.action)) && !noTarget ? 'แตะการ์ดขอบทองหรือเพื่อนในสนามเพื่อร่าย' : !this.targeting ? 'เลือกสกิลเพื่อเล็งเป้าหมาย' : noTarget || `${d.skills[this.action].name} — ` + (targetKind(this.action) === 'party' ? 'แตะเพื่อนในสนามเพื่อใช้สกิลกับทั้งทีม' : targetKind(this.action) === 'enemies' ? 'แตะศัตรูตัวใดก็ได้เพื่อโจมตีทุกตัว' : this.action === 'evade' ? 'แตะตัวเองในสนามเพื่อก้าวเงา' : this.action === 'taunt' ? 'แตะตัวเองในสนามเพื่อยั่วยุ' : this.action === 'valor' || this.action === 'mend' ? 'แตะตัวเองในสนามเพื่อบรรเลงเพลง' : targetKind(this.action) === 'self' ? `แตะตัวเองในสนามเพื่อใช้${d.skills[this.action].name}` : targetKind(this.action) === 'ally' ? 'แตะเพื่อนในสนามที่มีเครื่องหมาย' : 'แตะศัตรูในสนามที่มีเครื่องหมาย')}</p>`);
  }

  // The targets of the selected action as the field shows them (a party/area move lists everyone it covers).
  private currentTargets(): TargetOption[] {
    const s = this.displayState; const d = this.data;
    const options = targetOptions(s, d, this.heroId, this.action);
    return targetKind(this.action) === 'party' ? d.heroes.map(h => ({ ...options[0]!, id:h.id, valid:options[0]!.valid && s.heroes.some(v => v.id===h.id && v.hp>0) }))
      : targetKind(this.action) === 'enemies' ? d.enemies.map(e => ({ ...options[0]!, id:e.id, valid:options[0]!.valid && s.enemies.some(v => v.id===e.id && v.hp>0) })) : options;
  }
  private renderFieldTargets(): void {
    if (!this.scene) return;
    const s = this.displayState; const d = this.data;
    const disabled = !this.targeting || !this.scene.fieldReady || !this.started || this.busy || !this.live(s);
    const targets = this.currentTargets();
    this.set('field-targets', targets.map(t => {
      const position = this.scene!.actorTargets.get(t.id); if (!position) return '';
      const hero = s.heroes.find(h => h.id===t.id); const enemy = s.enemies.find(e => e.id===t.id);
      const maxHp = d.heroes.find(h => h.id===t.id)?.maxHp ?? d.enemies.find(e => e.id===t.id)?.maxHp;
      const label = `ใช้${d.skills[this.action].name}กับ${targetKind(this.action)==='party' ? 'ทั้งทีม โดยแตะ' : targetKind(this.action)==='enemies' ? 'ศัตรูทุกตัว โดยแตะ' : ''}${actorName(t.id,d)} · เลือด ${hero?.hp ?? enemy?.hp}/${maxHp}${this.saintNote(t.id, t.valid)}${!t.valid ? ` · ${reasonThai(t.reason)}` : ''}`;
      const buttonId = targetKind(this.action)==='party' ? t.id===this.heroId ? 'party' : `party-${t.id}` : targetKind(this.action)==='enemies' ? `enemies-${t.id}` : t.id;
      return `<button id="target-${buttonId}" data-ui="target" data-value="${t.id}" data-actor="${t.id}" class="field-target ${disabled || !t.valid ? '' : 'valid-target'}" style="left:${position.x}px;top:${position.y}px;width:${position.width}px;height:${position.height}px" aria-label="${escapeHtml(label)}" ${disabled || !t.valid ? 'disabled' : ''}></button>`;
    }).join(''));
  }

  // Boss phase, summon, charge and all-party moves get a field banner while their turn is shown.
  private renderFieldBanner(): void {
    const banner = this.root.querySelector<HTMLElement>('#field-banner')!;
    const turn = this.presentation?.revealed ? this.stage : undefined;
    const copy = turn ? bannerCopy(turn, this.data) : '';
    banner.hidden = !copy; banner.dataset.kind = turn?.events.find(e => e.type === 'phase' || e.type === 'summon' || e.type === 'charge')?.type ?? (turn?.intent?.all ? 'all' : '');
    if (banner.textContent !== copy) banner.textContent = copy;
  }

  private renderInspector(): void {
    const s = this.displayState, d = this.data;
    const id = this.fieldInspectedActorId;
    const def = d.heroes.find(h => h.id === id) ?? d.enemies.find(e => e.id === id);
    const actor = [...s.heroes, ...s.enemies].find(a => a.id === id);
    if (!def || !actor) return;
    const enemy = d.enemies.some(e => e.id === id), boss = 'boss' in def && def.boss;
    const level = enemy ? d.level : undefined;
    const name = enemy && 'displayName' in def ? def.displayName ?? def.name : enemy ? def.name : actorName(id, d);
    const statuses = unitStatuses(s, d, id), buff = statuses.find(r => r.kind === 'buff'), debuff = statuses.find(r => r.kind === 'debuff');
    // Show both categories when present; overflow remains available in the status dialog.
    const shown = buff && debuff ? [buff, debuff] : statuses.slice(0, 2);
    const statusLabel = statuses.map(r => `${r.kind === 'buff' ? 'บัฟ' : 'ดีบัฟ'} ${r.name}: ${r.duration}`).join(' · ');
    const badges = statuses.length ? `<span class="inspector-statuses" role="img" aria-label="${escapeHtml(statusLabel)}">${shown.map(r => `<span class="inspector-status ${r.kind}" data-inspector-status="${r.id}" title="${escapeHtml(`${r.name} · ${r.duration}`)}" aria-hidden="true">${icon(r.icon)}</span>`).join('')}${statuses.length > shown.length ? `<span class="inspector-status more" aria-hidden="true">+${statuses.length - shown.length}</span>` : ''}</span>` : '';
    const node = this.root.querySelector<HTMLElement>('#unit-inspector')!;
    node.dataset.actor = id; node.dataset.side = enemy ? 'enemy' : 'ally';
    node.dataset.hpTone = healthTone(actor.hp, def.maxHp);
    node.setAttribute('aria-label', `${actorName(id, d)} HP ${actor.hp}/${def.maxHp}${statusLabel ? ` · ${statusLabel}` : ''} · เปิดรายละเอียดสถานะ`);
    for (const button of this.root.querySelectorAll<HTMLButtonElement>('#turn-order .turn-icon')) button.setAttribute('aria-pressed', String(button.dataset.value === id));
    this.set('unit-inspector', `${this.portrait(id)}<span class="inspector-copy"><small>กำลังดู · ${enemy ? 'ศัตรู' : 'ฝ่ายเรา'}${typeof level === 'number' ? ` · Lv${level}` : ''}</small><strong>${boss ? bossCrown : ''}<span class="inspector-name">${escapeHtml(name)}</span>${badges}</strong></span><span class="inspector-hp"><b>${actor.hp} / ${def.maxHp}</b><small>HP${actor.hp <= 0 ? ' · ล้มแล้ว' : ''}</small></span><span aria-hidden="true">ⓘ</span>`);
  }

  private renderFieldStatuses(): void {
    const s = this.displayState, d = this.data;
    this.set('field-statuses', !this.started || !this.scene ? '' : [...d.heroes, ...d.enemies].map(a => {
      const slot = this.scene!.actorPanels.get(a.id), rows = unitStatuses(s, d, a.id);
      if (!slot) return '';
      const position = slot.panel, actor = [...s.heroes, ...s.enemies].find(h => h.id === a.id)!;
      const enemy = d.enemies.some(e => e.id === a.id), boss = 'boss' in a && a.boss;
      const label = `${actorName(a.id, d)} · ${rows.map(r => `${r.kind === 'buff' ? 'บัฟ' : 'ดีบัฟ'} ${r.name}: ${r.duration}`).join(' · ')} · รายละเอียดที่ปุ่มข้อมูล แท็บสถานะ`;
      const tone = healthTone(actor.hp, a.maxHp), ratio = healthRatio(actor.hp, a.maxHp), hpText = `${actor.hp}/${a.maxHp}`;
      // The crown's bottom sits on the rendered figure's top (BattleScene.crownSpot); the layout box is the fallback.
      const crownAt = boss ? this.scene!.crownSpot(a.id) : undefined;
      const crown = boss ? `<span class="field-boss-crown" data-boss-crown="${a.id}" style="left:${(crownAt?.x ?? slot.x) - 10}px;top:${(crownAt?.y ?? slot.body.y) - 12}px">${bossCrown}</span>` : '';
      return `${crown}${this.nextTargetMark(a.id, slot)}<div class="field-unit-info ${rows.length ? 'has-status' : ''} ${slot.statusBand ? 'status-below' : ''} ${enemy ? 'enemy' : 'ally'}" data-field-unit="${a.id}" data-hp-tone="${tone}" style="left:${position.x}px;top:${position.y}px;width:${position.width}px;height:${position.height + slot.statusBand}px;--field-icon:${slot.iconSize}px;opacity:${actor.hp > 0 ? 1 : .4}"><span class="field-health" role="img" aria-label="${escapeHtml(actorName(a.id, d))} HP ${actor.hp}/${a.maxHp}"><span class="field-hp-value" style="font-size:${hpText.length > 9 ? 6 : hpText.length > 7 ? 6.5 : 7.5}px">${hpText}</span><svg class="field-hp-bar" viewBox="0 0 72 14" preserveAspectRatio="none" aria-hidden="true"><path class="hp-bar-track" d="${fieldHealthPath}"/><path class="hp-bar-fill" d="${fieldHealthPath}" pathLength="100" stroke-dasharray="${ratio * 100} 100" style="stroke:${healthColors[tone]};opacity:${ratio > 0 ? 1 : 0}"/></svg></span>${rows.length ? `<span class="field-statuses" data-status-actor="${a.id}" role="img" aria-label="${escapeHtml(label)}">${rows.slice(0, slot.maxIcons).map(r => `<span class="field-status ${r.kind}" data-status="${r.id}" aria-hidden="true">${icon(r.icon)}</span>`).join('')}${rows.length > slot.maxIcons ? `<span class="field-status-more" aria-hidden="true">+${rows.length - slot.maxIcons}</span>` : ''}</span>` : ''}</div>`;
    }).join(''));
  }

  // Owner 2026-12-05 (“เห็นด้วย ทำตามที่แนะนำเลย”, docs/validation/battle-art-direction): while the player chooses, the hero
  // the next enemy move is aimed at wears a small “เป้าถัดไป” tag (owner: “เป็นคำว่าเป้าถัดไปแหละ แต่ขอเล็กๆเลย”; a team-wide move tags every standing hero “ทั้งทีม”). It reads the same
  // announced intent as the #intent panel (`state.intent`), so the two never disagree, and it is gone during presentation.
  private nextTargetIds(): { ids: string[]; all: boolean; sourceId: string; round: number } | undefined {
    const s = this.displayState, i = s.intent;
    if (!this.started || this.busy || this.presentation || !this.live(s) || !i) return undefined;
    if (i.charge || i.special === 'phase' || i.raiseCrystalArmor) return undefined;
    if (s.enemies.find(e => e.id === i.sourceId)?.interruptedRound === i.round) return undefined;
    const ids = i.all ? s.heroes.filter(h => h.hp > 0).map(h => h.id) : s.heroes.some(h => h.id === i.targetId && h.hp > 0) ? [i.targetId] : [];
    return ids.length ? { ids, all: !!i.all, sourceId: i.sourceId, round: i.round } : undefined;
  }
  private nextTargetMark(id: string, slot: { x: number; body: { y: number } }): string {
    const next = this.nextTargetIds(); if (!next?.ids.includes(id)) return '';
    return `<span class="next-target-mark${next.all ? ' all' : ''}" data-next-target="${id}" aria-hidden="true" style="left:${slot.x}px;top:${slot.body.y}px" >${CROSSHAIR}<b>${next.all ? 'ทั้งทีม' : 'เป้าถัดไป'}</b></span>`;
  }
  private renderStatuses(): void {
    const s = this.displayState, d = this.data;
    const actors = [...d.heroes, ...d.enemies.filter(e => !s.enemies.find(v => v.id === e.id)?.absent)];
    if (!actors.some(a => a.id === this.inspectedActorId)) this.inspectedActorId = this.heroId;
    const states = [...s.heroes, ...s.enemies];
    this.set('status-frame', this.presentation ? `รอบ ${s.round} · สถานะตามจังหวะที่กำลังแสดง` : `รอบ ${s.round} · ${this.live(s) ? 'สถานะปัจจุบัน' : 'จบการต่อสู้แล้ว'}`);
    this.set('status-units', actors.map(a => {
      const actor = states.find(v => v.id === a.id)!;
      const rows = unitStatuses(s, d, a.id), ally = d.heroes.some(h => h.id === a.id);
      return `<button id="status-unit-${a.id}" data-ui="status-unit" data-value="${a.id}" class="status-unit ${ally ? 'ally' : 'enemy'}" aria-pressed="${a.id === this.inspectedActorId}">${this.portrait(a.id)}<span><strong>${escapeHtml(actorName(a.id, d))}${ally ? fatigueDot((a as { fatigue?: number }).fatigue) : ''}</strong><small>${ally ? 'ฝ่ายเรา' : 'ศัตรู'} · ${actor.hp <= 0 ? 'ล้มแล้ว' : 'HP ' + actor.hp + '/' + a.maxHp}</small><span class="status-mini" role="img" aria-label="${rows.length ? escapeHtml(rows.map(r => (r.kind === 'buff' ? 'บัฟ ' : 'ดีบัฟ ') + r.name).join(' · ')) : 'ไม่มีสถานะชั่วคราว'}">${rows.slice(0, 3).map(r => `<span class="${r.kind}" aria-hidden="true">${icon(r.icon)}</span>`).join('')}${rows.length > 3 ? '<small>+' + (rows.length - 3) + '</small>' : ''}</span></span></button>`;
    }).join(''));
    const id = this.inspectedActorId, def = actors.find(a => a.id === id)!, actor = states.find(a => a.id === id)!;
    this.renderInspector();
    const rows = unitStatuses(s, d, id);
    this.set('status-details', `<div class="status-selected">${this.portrait(id)}<div><h3>${escapeHtml(actorName(id, d))}</h3><p>HP ${actor.hp} / ${def.maxHp}${actor.hp <= 0 ? ' · ล้มแล้ว' : ''}</p></div></div>${this.foeSheet(id)}${def && 'role' in def ? fatigueSection((def as { fatigue?: number }).fatigue) : ''}${rows.length ? (['buff', 'debuff'] as const).map(kind => {
      const group = rows.filter(r => r.kind === kind);
      return group.length ? `<section class="status-group ${kind}"><h4>${kind === 'buff' ? 'บัฟ · ผลเสริม' : 'ดีบัฟ · ผลลดทอน'}</h4><ul>${group.map(r => `<li data-status="${r.id}"><div class="status-name">${icon(r.icon)}<strong>${escapeHtml(r.name)}</strong></div><p>${escapeHtml(r.detail)}</p><p class="status-duration">${escapeHtml(r.duration)}</p></li>`).join('')}</ul></section>` : '';
    }).join('') : `<p class="status-empty">${actor.hp <= 0 ? 'ยูนิตล้มแล้ว ไม่มีสถานะชั่วคราวที่มีผล' : !this.live(s) ? 'การต่อสู้จบแล้ว ไม่มีสถานะชั่วคราวที่มีผล' : 'ไม่มีบัฟหรือดีบัฟชั่วคราว'}</p>` }`);
  }

  // Enemy stats and move cycle in the status panel (presentation only).
  private foeSheet(id: string): string {
    const p = foeProfile(this.displayState, this.data, id); if (!p) return '';
    return `<section class="foe-sheet" aria-label="ข้อมูลศัตรู"><dl class="foe-stats">${p.stats.map(r => `<div><dt>${r.label}</dt><dd>${escapeHtml(r.value)}</dd></div>`).join('')}</dl>`
      + `<p class="foe-position">${escapeHtml(p.position)}</p><h4>ท่าโจมตี · วนตามลำดับทีละรอบ</h4><ol class="foe-moves">${p.moves.map(m => `<li class="${m.next ? 'next' : ''}" data-kind="${m.kind}">`
      + `<div class="status-name">${icon(m.kind === 'energy' ? 'bolt' : 'attack')}<strong>${escapeHtml(m.name)}</strong>${m.unstoppable ? '<span class="foe-ult">ท่าไม้ตาย · ขัดไม่ได้</span>' : ''}${m.big && !m.unstoppable ? '<span class="foe-ult">ท่าใหญ่</span>' : ''}${m.next ? '<span class="foe-next">ถัดไป</span>' : ''}</div>`
      + `<p>${m.kind === 'energy' ? 'พลังงาน' : 'กายภาพ'} · พลัง ${m.damage} · เล็ง ${escapeHtml(m.target)}</p></li>`).join('')}</ol></section>`;
  }

  // PET-5: the run's pet stands in an empty allied cell (idle, or its assist pose while an assist plays) and a round chip counts
  // down to its next assist, read from `nextPetRound` (the assist comes as every `every`-th round ends).
  private petAct = false;
  private petChip(s: BattleState): string {
    const pet = this.data.pet, next = pet && this.live(s) ? nextPetRound(s, this.data) : undefined;
    return pet && next !== undefined ? `<span class="beat-chip pet-chip" data-ui="pet-chip">สัตว์ ${pet.every - (next - s.round)}/${pet.every}</span>` : '';
  }
  private syncPet(): void {
    const el = this.root.querySelector<HTMLElement>('#battle-pet'), pet = this.data.pet; if (!el) return;
    const spot = this.scene?.petPosition;
    el.hidden = !pet || !spot;
    if (!pet) delete el.dataset.pet;
    if (!pet || !spot) return;
    el.style.left = `${spot.x}px`;
    el.style.top = `${spot.y}px`;
    el.style.setProperty('--pet-battle-size', `${Math.min(56, spot.size)}px`);
    const pose = this.petAct ? 'assist' : 'idle', key = `${pet.kind}:${pose}`;
    if (el.dataset.pet !== key) { el.dataset.pet = key; el.innerHTML = petSprite(pet.kind as PetKind, pose); }
  }
  private render(repaint = true): void {
    const focus = document.activeElement instanceof HTMLElement ? document.activeElement.id : '';
    const s = this.state; const d = this.data; const disabled = !this.scene?.fieldReady || !this.started || this.busy || !this.live(s);
    this.syncPet();
    this.set('encounter-title', escapeHtml(d.name));
    this.set('encounter-kind', kindLabel[this.session?.kind ?? 'random']);
    this.root.classList.add('mobile-layout');
    this.root.dataset.targeting = String(this.targeting);
    const dialog = this.root.querySelector<HTMLDialogElement>('#game-info')!;
    const help = this.root.querySelector<HTMLDetailsElement>('.help-panel')!;
    const host = this.root.querySelector('#info-host')!;
    if (help.parentElement !== host) { if (dialog.open) dialog.close(); host.append(help); help.open = true; }
    this.set('info-skill', `<h3>${d.skills[this.action].name} · ${heroText[this.heroId]!.name}</h3><p>${skillDescription(this.action, this.heroId, d)}</p>`);
    this.root.querySelector<HTMLElement>('#tutorial-settings')!.hidden = !this.canCoach;
    this.set('tutorial-settings', `<strong>${this.coachingMorvane ? 'คำแนะนำ Morvane' : 'คำแนะนำศึกแรก'}</strong><p>${this.coachingMorvane ? morvaneAdvice : 'อ่านแผนศัตรู · ตั้งรับ · ติดตราแล้วตีเป้าเดิม · ขัดจังหวะ · รักษา'}</p><button id="coach-toggle" data-ui="coach-toggle" class="quiet" aria-pressed="${this.hintsEnabled}">${this.hintsEnabled ? 'ปิดคำแนะนำ' : 'เปิดคำแนะนำ'}</button>`);
    this.renderCombatSettings(); this.renderAuto(); this.renderGiveUp(); this.renderStatuses();
    this.renderPhase(); this.renderSituation(); this.renderSelectedHero(); this.renderParty(disabled); this.renderCommands(disabled);
    this.set('rules', `<h3>ลงสนาม ${d.heroes.length} คน · ศัตรูเล็งตามหมายเลขช่อง</h3><p>รวมฮีโร่และศัตรูเรียง SPD มากไปน้อยเมื่อเริ่มรอบ คนละ 1 ครั้งต่อรอบ ข้ามตัวที่ล้ม SPD เท่ากันใช้ลำดับรายชื่อฮีโร่ก่อน ตามด้วยศัตรู</p><p>แนวหน้าที่ยังยืนอยู่รับการโจมตีกายภาพก่อน พลังงานโจมตีแนวหลังได้ เมื่อแนวหน้าล้มหมด กายภาพจะถึงแนวหลัง ท่าของศัตรูเล็งหมายเลขช่องในทีม ใครยืนช่องนั้นคือเป้า แผนโจมตีเป็นการคาดการณ์ตามคนที่ยังยืนอยู่ เมื่อถึงเทิร์นศัตรูจึงกำหนดเป้าหมายจริง</p>${d.heroes.map(hero => `<h3>${heroText[hero.id]!.name} · ${heroText[hero.id]!.role} · SPD ${hero.speed} · ${hero.lane === 'front' ? 'แนวหน้า' : 'แนวหลัง'}</h3><dl>${hero.actions.map(action => `<dt>${d.skills[action].name} (${d.skills[action].english})</dt><dd>${skillDescription(action, hero.id, d)}</dd>`).join('')}</dl>`).join('')}<p>แต่ละตัวลงมือ 1 ครั้งต่อรอบ สกิลคูลดาวน์ 2 รอบที่ใช้ในรอบ 1 จะพร้อมในรอบ 3 พรฟื้นฟูคูลดาวน์ 3 รอบ ${d.enemies.map(e => `${actorName(e.id, d)} SPD ${e.speed}`).join(' · ')} การรักษาไม่ชุบชีวิต โล่เวทไม่ซ้อนกัน เป้าหมายเสริมคือชนะโดยรักษาทีมครบ ${d.heroes.length} คน</p>`);
    const p = this.presentation;
    const shownMessages = p ? this.messages.slice(0, p.revealed ? p.logEnds[p.index] : p.index ? p.logEnds[p.index - 1] : p.logStart) : this.messages;
    this.set('event-log', shownMessages.slice(-30).map(message => `<li>${escapeHtml(message)}</li>`).join(''));
    this.set('save-status', savePlace() === 'server' ? 'บันทึกบนเซิร์ฟเวอร์ทุกเทิร์น' : this.saved && this.storage ? 'บันทึกบนเครื่องนี้อัตโนมัติ' : 'เล่นได้ แต่บันทึกบนเครื่องนี้ไม่ได้');
    // Hero life: a light at the turn owner's feet while the player (or AUTO) chooses.
    const readyId = !this.presentation && !this.busy && this.started && this.live(s) ? currentHeroId(s, d) : undefined;
    this.scene?.sync({ state: this.displayState, heroId: this.heroId, targetId: null, phase: this.presentation?.phase, activeActorId: this.actingActor, activeTargetId: this.actingTarget, readyId }, repaint);
    this.renderFieldTargets();
    this.renderFieldStatuses();
    this.renderFieldBanner();
    this.renderTutorial();
    // Restore focus only when the focused control was replaced (focus() forces a synchronous style/layout pass).
    if (focus && (document.activeElement as HTMLElement | null)?.id !== focus) this.root.querySelector<HTMLElement>(`#${focus}`)?.focus({ preventScroll: true });
    this.placeBackdrop();
  }
}
