import { blockedAt, cellAt, cellRect, clampWalk, homeBlocks, homeHero, HOME_SPAWN, MOOD_EMOJI, nextActivity, petsOut, seededRng, stepToward, wanderTarget, type HomeMood, type HomePoint, type HomeRect, type PetActivity, type Rng } from '../core/world/pet-home';
import { backdropOf, backdropOwned, buyBackdropReason, buyReason, furniture, homeHeroOf, homeOf, placeReason, storedCount } from '../core/world/home';
import type { CampCommand } from '../core/command/game-command';
import type { HomeVisitView } from '../core/world/home-visit';
import { GUESTBOOK } from '../core/world/home-visit';
import type { GuestbookView, ServerClient } from '../platform/server-client';
import type { FurnitureId, HomeCell, HomeState, MapDefinition, PetKind, Profile } from '../core/world/types';
import { icon } from './icons';
import { heroArt, portrait } from './portraits';
import { HOME_ART, HOME_BACKDROP_ART, HOME_FURNITURE_003, HOME_ICONS, petFollowerSprite } from './pet-art';
import { petHomePanel, type PetHomeView } from './pet-panel';
import { shortcutBlocked } from '../platform/keyboard';
import homeHeroes from './pet-home-heroes.json';
import { LIVE, PetRoute, type LivePerson, type LivePets, type LivePose, type ServerMessage } from '../core/world/home-live';
import { parseHomeVisit } from '../core/world/home-visit';
import { HomeLiveLink, type LiveStatus } from './home-live-link';

// H2: ART-PET-HOME-002 drawn walk/sit (owner 2026-12-03 “รับทั้ง 4 ตัว แล้วนำเข้าเกมเลย”) and the approved victory cheer,
// mapped onto the standing cell (scripts/pack-pet-home-heroes.py). Heroes without an entry keep the code bob/squash/hop.
interface CheerFrame { x: number; y: number; w: number; h: number; fx: number; fy: number; fw: number; fh: number }
interface DrawnHero { image: string; box: { x: number; y: number; w: number; h: number }; cheer?: { image: string; width: number; height: number; frameMs: number; frames: CheerFrame[] } }
const DRAWN = homeHeroes as Record<string, DrawnHero>;
const homeAsset = (name: string): string => `${import.meta.env.BASE_URL}assets/pets/home/${name}`;
const unitAsset = (name: string): string => `${import.meta.env.BASE_URL}assets/units/${name}`;
const pct = (v: number): string => `${(v / 512 * 100).toFixed(3)}%`;
function avatarHtml(id: string): string {
  const d = DRAWN[id];
  const drawn = d ? `<span class="home-drawn" style="left:${pct(d.box.x)};top:${pct(d.box.y)};width:${pct(d.box.w)};height:${pct(d.box.h)};--hsheet:url(${homeAsset(d.image)})"></span>` : '';
  const cheer = d?.cheer ? `<span class="home-cheer-art" hidden style="--csheet:url(${unitAsset(d.cheer.image)})"></span>` : '';
  return `<span class="home-flip"><span class="home-body">${heroArt(id)}</span>${drawn}${cheer}</span>`;
}

// PET-HOME-1 (owner 2026-12-03, docs/design/PET_HOME_PLAN_TH.md): the pet home, opened from the camp den. A portrait room
// drawn in DOM/CSS (like the map): tap the floor to walk, sit and cheer buttons, the hatched pets wander, run and rest
// with emoji mood bubbles, and a bottom HUD opens panels for hatching, feeding, the full status page, who plays in the
// room, and decorating. Hatching/feeding go through the lobby's `data-lobby` buttons; H3 furniture, the home hero and the
// resting pets go out as camp commands (`HomeCommand`, save v75). Walking positions are never saved.

// H1/H2 kept the hero and the resting pets on the device; H3 (save v75) saves them in `profile.home`. A company whose save
// has no home yet still sees its old device choice until it changes one (then the save wins).
const RECALL_KEY = 'asterveil.fateweave.petHome.recalled';
const readRecalled = (): string[] => { try { const v = JSON.parse(localStorage.getItem(RECALL_KEY) ?? '[]') as unknown; return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []; } catch { return []; } };
const HERO_KEY = 'asterveil.fateweave.petHome.hero';
const readHero = (): string | undefined => { try { return localStorage.getItem(HERO_KEY) ?? undefined; } catch { return undefined; } };
const recalledOf = (p: Profile): readonly string[] => p.home ? p.home.recalled ?? [] : readRecalled();
const heroOf = (p: Profile): string => (p.home?.hero ? homeHeroOf(p) : homeHero(p.company, readHero())) ?? 'guardian';

// H3: the commands the home sends (through the lobby host, so they run, save and reach the server like any camp command).
export type HomeCommand = Extract<CampCommand, { kind: 'buyFurniture' | 'placeFurniture' | 'moveFurniture' | 'storeFurniture' | 'homeHero' | 'homeBackdrop' | 'buyBackdrop' | 'homePet' }>;
// H4: a friend's home being visited (the device checked the view) and the guestbook calls (online only).
export interface HomeVisit { ref: string; handle: string; view: HomeVisitView }
export type GuestbookPort = Pick<ServerClient, 'guestbook' | 'guestbookWrite' | 'guestbookDelete' | 'openHomeRoom' | 'homeVisit'>;
// H5: what each live-room status says (a refusal keeps the home working as before, alone).
const LIVE_TEXT: Record<string, string> = {
  connecting: 'กำลังเข้าห้องสด…', reconnecting: 'กำลังต่อห้องสดใหม่…', room_full: `ห้องสดเต็ม · แขกได้พร้อมกัน ${LIVE.maxGuests} คน`, not_friends: 'ห้องสดเข้าได้เฉพาะเพื่อนที่ยอมรับกันสองฝ่าย',
  home_closed: 'เต็นท์นี้ยังไม่เปิด', network: 'ห้องสดหลุด · เดินเล่นคนเดียวไปก่อน', replaced: 'เปิดเต็นท์นี้จากอีกหน้าอยู่', rate_limited: 'ส่งเร็วเกินไป · ออกจากห้องสดแล้ว',
  unauthorized: 'บัญชีบนเครื่องนี้ใช้ไม่ได้แล้ว', closed: 'ห้องสดปิดแล้ว', bad_message: 'ห้องสดปิดแล้ว' };
const esc = (t: string): string => t.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const BOOK_ERROR: Record<string, string> = { home_closed: 'เพื่อนยังไม่ได้เปิดเต็นท์พัก', not_friends: 'ฝากข้อความได้เฉพาะเพื่อนที่ยอมรับกันทั้งสองฝ่าย', daily_limit: `ฝากข้อความเต็นท์นี้ได้วันละ ${GUESTBOOK.perHomePerDay} ครั้ง`,
  too_long: `ข้อความยาวเกิน ${GUESTBOOK.maxChars} ตัวอักษร`, link: 'ใส่ลิงก์ไม่ได้', email: 'ใส่อีเมลไม่ได้', number: 'ใส่ตัวเลขยาวไม่ได้', empty: 'พิมพ์ข้อความก่อน', repeat: 'ตัวอักษรซ้ำยาวเกินไป',
  friends_off: 'ระบบเพื่อนปิดอยู่ตอนนี้', network: 'เชื่อมต่อไม่ได้ · ลองอีกครั้ง', server: 'เซิร์ฟเวอร์ไม่ตอบ · ลองอีกครั้ง', unauthorized: 'บัญชีบนเครื่องนี้ใช้ไม่ได้แล้ว' };
const FURNITURE_ART: Record<FurnitureId, string> = { table_fruit: HOME_ART.table, bench: HOME_ART.bench, rug_a: HOME_ART.rugA, rug_b: HOME_ART.rugB, ...HOME_FURNITURE_003 };
const hudIcon = (url: string) => `<img class="home-icon" src="${url}" alt="" draggable="false">`;
const placeWhy: Record<string, string> = { bounds: 'ล้นพื้นห้อง', nest: 'ทับรังสัตว์', overlap: 'ทับของชิ้นอื่น', door: 'ขวางประตู', path: 'ปิดทางเดินบางช่อง', full: 'วางของครบจำนวนแล้ว', stored: 'ไม่มีชิ้นนี้ในคลัง', unknown: '', locked: 'ยังไม่เปิดระบบสัตว์เลี้ยง' };
const buyWhy: Record<string, string> = { gold: 'ทองไม่พอ', owned: 'มีแล้ว', limit: 'มีครบจำนวนแล้ว', locked: 'ยังไม่เปิดระบบสัตว์เลี้ยง', unknown: '' };

const WALK_SPEED = 26; // percent of the frame per second
const panelTitle: Record<PetHomeView, string> = { hatch: 'ฟักไข่', feed: 'ให้อาหาร', status: 'สถานะสัตว์เลี้ยง', release: 'ปล่อยเล่น', decor: 'แต่งห้อง', hero: 'เลือกฮีโร่ในเต็นท์', guestbook: 'สมุดเยี่ยม' };
const hudItems: readonly [PetHomeView, string, string][] = [
  ['hatch', 'ฟักไข่', hudIcon(HOME_ICONS.egg)],
  ['feed', 'ให้อาหาร', hudIcon(HOME_ICONS.bowl)],
  ['status', 'สถานะ', hudIcon(HOME_ICONS.status)],
  ['release', 'ปล่อยเล่น', hudIcon(HOME_ICONS.play)],
  ['decor', 'แต่งห้อง', hudIcon(HOME_ICONS.shop)],
];

interface Walker { el: HTMLElement; at: HomePoint; to?: HomePoint; speed: number; left: boolean }
interface PetActor extends Walker { kind: PetKind; act: PetActivity; rest: number; mood?: number; happy?: number }
// H5: someone else in the live room (their device sends where they are; this one glides there between updates).
interface Remote extends Walker { remote: true; person: LivePerson; cheer?: number }

export class PetHome {
  private el: HTMLElement | undefined;
  private view: PetHomeView | undefined;
  private profile: Profile | undefined;
  private hero = 'guardian';
  private me: (Walker & { pose: 'stand' | 'sit' | 'cheer'; cheer?: number }) | undefined;
  private pets = new Map<PetKind, PetActor>();
  private rng: Rng = seededRng(1);
  private frame = 0; private last = 0;
  private blocks: readonly HomeRect[] = [];
  // H3 arranging: the piece being placed (from storage) or moved (`uid`), and why the last tap could not place it.
  private placing: { item: FurnitureId; uid?: number; flip: boolean } | undefined;
  private decorNote = '';
  // H4: visiting a friend's home (read-only: their layout and pets, my hero walks), and the guestbook state.
  private visiting: HomeVisit | undefined;
  private guestbookPort: GuestbookPort | undefined;
  private book: GuestbookView | 'loading' | undefined; private bookNote = ''; private bookBusy = false;
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)');
  // H5 live room (online only): the link, my id, the others, and the pets' shared route (room seed and clock offset).
  private live: HomeLiveLink | undefined; private liveId: string | undefined; private liveStatus: LiveStatus | undefined;
  private remotes = new Map<string, Remote>();
  private petClock: { routes: Map<PetKind, PetRoute>; t0: number; offset: number; kinds: PetKind[] } | undefined;
  private lastSent = 0; private sentAt: HomePoint | undefined; private refreshTimer = 0;

  constructor(private readonly root: HTMLElement, private readonly map: MapDefinition, private readonly maps: readonly MapDefinition[], private readonly closed: () => void,
    private readonly send: (cmd: HomeCommand) => void, private readonly heroName: (id: string) => string = id => id, private readonly heroIds: () => readonly string[] = () => []) {
    root.ownerDocument.addEventListener('keydown', e => this.key(e));
  }
  get open(): boolean { return !!this.el; }

  setGuestbook(port: GuestbookPort): void { this.guestbookPort = port; }
  // A friend's home: whatever is open closes first (my own home or another visit).
  visit(p: Profile, v: HomeVisit): void { if (this.el) this.hide(true); this.visiting = v; this.show(p); }
  show(p: Profile): void {
    if (this.el) { this.update(p); return; }
    this.profile = p; this.view = undefined; this.book = undefined; this.bookNote = ''; this.rng = seededRng(Math.floor(performance.now()) ^ 0x5eed);
    this.hero = heroOf(p); this.placing = undefined; this.decorNote = '';
    const shell = this.root.querySelector('.lobby-shell') ?? this.root;
    const el = document.createElement('section'); this.el = el;
    el.id = 'pet-home'; el.className = this.visiting ? 'pet-home visiting' : 'pet-home'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'pet-home-title');
    el.innerHTML = `<div class="home-room" id="pet-home-room">
        <div class="home-backdrop" aria-hidden="true"></div>
        <span class="home-prop home-nest" data-prop="nest" aria-hidden="true"><img data-egg="false" src="${HOME_ART.nestEmpty}" alt="" draggable="false"><img data-egg="true" src="${HOME_ART.nestEgg}" alt="" draggable="false"></span>
        <div class="home-furniture" id="pet-home-furniture" aria-hidden="true"></div>
        <div class="home-grid" aria-hidden="true" style="--cols:${this.map.home.cols};--rows:${this.map.home.rows}"></div>
        <span class="home-marker" hidden aria-hidden="true"></span>
        <div class="home-actors" id="pet-home-actors"></div>
      </div>
      <header class="home-top"><button id="pet-home-back" data-home="back" class="round-glass" aria-label="กลับค่าย">${icon('left')}</button><h2 id="pet-home-title" tabindex="-1">เต็นท์พัก</h2><button id="pet-home-hero" data-home="panel" data-view="hero" class="round-glass home-hero-pick" aria-expanded="false" aria-controls="pet-home-panel"></button><button id="pet-home-book" data-home="panel" data-view="guestbook" class="round-glass home-book" aria-expanded="false" aria-controls="pet-home-panel" aria-label="สมุดเยี่ยม">📖</button><span class="glass-capsule home-count" id="pet-home-count"></span></header>
      <p class="home-live glass-capsule" id="pet-home-live" role="status" hidden></p>
      <p class="home-hint" id="pet-home-hint">แตะพื้นเพื่อเดิน · แตะสัตว์เพื่อเล่นด้วย</p>
      <div class="home-poses"><button id="home-sit" data-home="sit" class="home-pose" aria-pressed="false">${hudIcon(HOME_ICONS.chair)}<span>นั่ง</span></button><button id="home-cheer" data-home="cheer" class="home-pose"><span class="home-glyph">😊</span><span>ดีใจ</span></button></div>
      <nav class="home-hud" aria-label="เต็นท์พัก">${hudItems.map(([v, label, glyph]) => `<button id="home-${v}" data-home="panel" data-view="${v}" class="home-hud-button" aria-expanded="false" aria-controls="pet-home-panel">${glyph}<span>${label}</span><small class="home-badge" hidden></small></button>`).join('')}</nav>
      <section id="pet-home-panel" class="home-panel" role="region" aria-labelledby="pet-home-panel-title" hidden></section>`;
    shell.append(el);
    this.root.querySelector<HTMLElement>('.lobby-pan')?.setAttribute('inert', '');
    this.root.classList.add('pet-home-open');
    el.addEventListener('click', e => this.click(e));
    el.addEventListener('submit', e => { e.preventDefault(); if ((e.target as HTMLElement).id === 'home-book-form') void this.writeBook(); });
    const actors = el.querySelector('#pet-home-actors')!;
    const me = document.createElement('div'); me.className = 'home-avatar'; me.id = 'home-avatar'; me.setAttribute('aria-hidden', 'true');
    me.innerHTML = `<span class="home-shadow"></span>${avatarHtml(this.hero)}<span class="home-sparkle"></span>`; me.classList.toggle('drawn', !!DRAWN[this.hero]);
    actors.append(me); this.me = { el: me, at: { ...HOME_SPAWN }, speed: WALK_SPEED, left: false, pose: 'stand' };
    this.update(p);
    this.place(this.me);
    this.last = performance.now(); this.frame = requestAnimationFrame(t => this.tick(t));
    el.querySelector<HTMLElement>('#pet-home-back')!.focus({ preventScroll: true });
    this.startLive();
  }

  hide(quiet = false): void {
    if (!this.el) return; this.stopLive(); this.visiting = undefined;
    cancelAnimationFrame(this.frame); window.clearTimeout(this.cheerTimer); this.el.remove(); this.el = undefined; this.me = undefined; this.pets.clear(); this.view = undefined;
    this.root.querySelector<HTMLElement>('.lobby-pan')?.removeAttribute('inert'); this.root.classList.remove('pet-home-open');
    if (!quiet) this.closed();
  }

  // After every committed command (hatch, feed, choose) the lobby passes the new profile: the panel redraws from it,
  // new pets arrive with a 🎉 bubble and a fed pet says 😋.
  update(p: Profile): void {
    const before = this.profile; this.profile = p; const el = this.el; if (!el) return;
    if (!el.isConnected) (this.root.querySelector('.lobby-shell') ?? this.root).append(el);
    // H3: the saved layout (or the starter room) draws the furniture and decides where people and pets can stand.
    const v = this.visiting?.view;
    const home = v ? { ...homeOf({}, this.map.home), placed: v.placed } : homeOf(p, this.map.home); this.blocks = homeBlocks(home, this.map.home); this.drawFurniture(home);
    // v76: the room's backdrop plate (a visited room shows the default: its owner's backdrop is not shared).
    const bd = el.querySelector<HTMLElement>('.home-backdrop')!; const room = (HOME_BACKDROP_ART[v ? this.map.home.backdrops[0]!.id : backdropOf(p, this.map.home)] ?? HOME_BACKDROP_ART.warm!).room;
    if (bd.dataset.room !== room) { bd.dataset.room = room; bd.style.backgroundImage = `url(${room})`; }
    for (const a of [this.me, ...this.pets.values()]) if (a && blockedAt(a.at, this.blocks)) { a.at = clampWalk(a.at, this.blocks); a.to = undefined; this.place(a); }
    const hero = heroOf(p);
    if (hero !== this.hero && this.me) { this.hero = hero; this.me.el.querySelector('.home-flip')!.outerHTML = avatarHtml(hero); this.me.el.classList.toggle('drawn', !!DRAWN[hero]); this.endCheer(); this.place(this.me); }
    const out = this.petClock ? this.petClock.kinds : v ? v.pets.map(x => x.kind) : petsOut(p.pets, recalledOf(p));
    for (const [kind, a] of this.pets) if (!out.includes(kind)) { a.el.remove(); this.pets.delete(kind); }
    for (const kind of out) if (!this.pets.has(kind)) {
      const isNew = !v && !!before && !before.pets?.owned.some(o => o.kind === kind);
      this.addPet(kind, isNew); if (isNew) { this.mood(kind, 'new', 2200); this.live?.send({ t: 'petMood', pet: kind, mood: 'new' }); }
    }
    if (!v) for (const o of p.pets?.owned ?? []) { const was = before?.pets?.owned.find(b => b.kind === o.kind); if (was && (was.level !== o.level || was.exp !== o.exp)) { this.mood(o.kind, 'yum', 1800, true); this.live?.send({ t: 'petMood', pet: o.kind, mood: 'yum' }); } }
    // H5: the owner rearranged the room or changed who plays in it: the room reads the home again for everyone.
    if (!v && before && this.live && (JSON.stringify(homeOf(before, this.map.home).placed) !== JSON.stringify(home.placed) || petsOut(before.pets, recalledOf(before)).join() !== petsOut(p.pets, recalledOf(p)).join())) {
      window.clearTimeout(this.refreshTimer); this.refreshTimer = window.setTimeout(() => this.live?.send({ t: 'refresh' }), 400);
    }
    const owned = v ? v.pets.length : p.pets?.owned.length ?? 0;
    el.querySelector('#pet-home-title')!.textContent = this.visiting ? `เต็นท์ของ ${this.visiting.handle}` : 'เต็นท์พัก';
    const pick = el.querySelector<HTMLElement>('#pet-home-hero')!; pick.innerHTML = portrait(this.hero); pick.setAttribute('aria-label', `เลือกฮีโร่ในเต็นท์ · ตอนนี้ ${this.heroName(this.hero)}`);
    el.querySelector('#pet-home-count')!.textContent = v ? `🐾 ${out.length} ตัว` : `🐾 ${out.length}/${owned} ตัว`;
    el.querySelector('#pet-home-count')!.setAttribute('aria-label', v ? `สัตว์ในห้อง ${out.length} ตัว` : `สัตว์ในห้อง ${out.length} จาก ${owned} ตัว`);
    const eggs = v ? Number(v.egg) : p.pets?.eggs ?? 0; const badge = el.querySelector<HTMLElement>('#home-hatch .home-badge')!; badge.hidden = !eggs; badge.textContent = String(eggs);
    el.querySelector<HTMLElement>('.home-nest')!.dataset.egg = String(eggs > 0);
    el.querySelector<HTMLElement>('#pet-home-hint')!.textContent = v ? 'มาเยี่ยมเต็นท์เพื่อน · แตะพื้นเพื่อเดิน · 📖 ฝากข้อความ' : owned ? 'แตะพื้นเพื่อเดิน · แตะสัตว์เพื่อเล่นด้วย' : 'ห้องยังว่าง · กด “ฟักไข่” เมื่อมีไข่';
    this.drawPanel();
  }

  private drawPanel(): void {
    const el = this.el!; const panel = el.querySelector<HTMLElement>('#pet-home-panel')!; const v = this.view;
    if (v !== 'decor' && this.placing) { this.placing = undefined; this.decorNote = ''; el.classList.remove('placing'); }
    for (const b of el.querySelectorAll<HTMLElement>('[data-home="panel"]')) { const on = b.dataset.view === v; b.setAttribute('aria-expanded', String(on)); b.classList.toggle('active', on); }
    el.classList.toggle('panel-open', !!v);
    if (!v || !this.profile) { panel.hidden = true; panel.innerHTML = ''; return; }
    const scroll = panel.querySelector('.home-panel-body')?.scrollTop;
    panel.hidden = false;
    panel.innerHTML = `<div class="home-panel-head"><h3 id="pet-home-panel-title" tabindex="-1">${panelTitle[v]}</h3><button data-home="panel-close" class="round-glass" aria-label="ปิดแผง">${icon('close')}</button></div>
      <div class="home-panel-body">${v === 'guestbook' ? this.bookPanel() : v === 'hero' ? this.heroPanel(this.profile) : v === 'decor' ? this.decorPanel(this.profile) : petHomePanel(this.profile, this.maps, this.map, v, petsOut(this.profile.pets, recalledOf(this.profile)))}</div>`;
    if (scroll) panel.querySelector('.home-panel-body')!.scrollTop = scroll;
  }

  // ---- H4 guestbook: a visitor reads and writes (the server filters, caps and checks the friendship); the owner reads
  // and deletes. Online only. Text is escaped (the server's text is never trusted as HTML).
  private bookPanel(): string {
    if (!this.guestbookPort) return '<p class="camp-note" id="home-book-offline">สมุดเยี่ยมใช้ได้เมื่อเล่นออนไลน์</p>';
    if (this.book === undefined) { void this.loadBook(); return '<p class="camp-note" id="home-book-loading">กำลังโหลดสมุดเยี่ยม…</p>'; }
    if (this.book === 'loading') return `<p class="camp-note" id="home-book-loading">กำลังโหลดสมุดเยี่ยม…</p>${this.bookNote ? `<p class="pet-why" id="home-book-why" role="status">${esc(this.bookNote)}</p>` : ''}`;
    const b = this.book; const when = (ms: number) => new Date(ms).toLocaleDateString('th-TH', { day: 'numeric', month: 'short' });
    const rows = b.entries.map(e => `<li class="home-book-entry" id="home-book-${e.id}"><p><b>${esc(e.handle)}</b><small> · ${when(e.at)}</small></p><p>${esc(e.body)}</p>${b.owner ? `<button class="secondary" data-home="book-delete" data-id="${e.id}" aria-label="ลบข้อความของ ${esc(e.handle)}">ลบ</button>` : ''}</li>`).join('');
    const form = this.visiting ? `<form class="home-book-form" id="home-book-form"><label for="home-book-text" class="chat-sr">ข้อความถึงเจ้าของเต็นท์</label><input id="home-book-text" type="text" maxlength="${GUESTBOOK.maxChars}" autocomplete="off" placeholder="ฝากข้อความถึง ${esc(this.visiting.handle)}"><button class="primary" type="submit" id="home-book-send"${this.bookBusy ? ' disabled' : ''}>ฝาก</button></form>` : '';
    return `<div class="pet-page">${form}${this.bookNote ? `<p class="pet-why" id="home-book-why" role="status">${esc(this.bookNote)}</p>` : ''}
      <p class="camp-note">${this.visiting ? 'ข้อความเห็นได้เฉพาะเจ้าของเต็นท์และเพื่อนที่มาเยี่ยม · อย่าใส่ข้อมูลส่วนตัว' : 'ข้อความจากเพื่อนที่มาเยี่ยม · ลบได้เฉพาะเจ้าของเต็นท์'}</p>
      ${rows ? `<ol class="home-book-list" id="home-book-list">${rows}</ol>` : '<p class="camp-note" id="home-book-empty">ยังไม่มีข้อความ</p>'}</div>`;
  }
  private async loadBook(): Promise<void> {
    const port = this.guestbookPort; if (!port) return;
    this.book = 'loading'; const visiting = this.visiting;
    const out = await port.guestbook(visiting?.ref);
    if (!this.el || this.visiting !== visiting) return;
    if (out.kind === 'ok') this.book = out.value; else { this.book = { entries: [], owner: !visiting }; this.bookNote = BOOK_ERROR[out.kind === 'refused' ? out.error : out.reason] ?? 'โหลดสมุดเยี่ยมไม่ได้'; }
    if (this.view === 'guestbook') this.drawPanel();
  }
  private async writeBook(): Promise<void> {
    const port = this.guestbookPort; const visiting = this.visiting; const input = this.el?.querySelector<HTMLInputElement>('#home-book-text');
    if (!port || !visiting || !input || this.bookBusy) return;
    const text = input.value; this.bookBusy = true;
    const out = await port.guestbookWrite(visiting.ref, text); this.bookBusy = false;
    if (!this.el || this.visiting !== visiting) return;
    if (out.kind === 'ok') { this.bookNote = 'ฝากข้อความแล้ว'; this.book = undefined; } else this.bookNote = BOOK_ERROR[out.kind === 'refused' ? out.error : out.reason] ?? 'ฝากข้อความไม่สำเร็จ';
    this.drawPanel(); if (out.kind !== 'ok') { const box = this.el.querySelector<HTMLInputElement>('#home-book-text'); if (box) { box.value = text; box.focus({ preventScroll: true }); } }
  }
  private async deleteBook(id: number): Promise<void> {
    const port = this.guestbookPort; if (!port || this.visiting) return;
    const out = await port.guestbookDelete(id); if (!this.el) return;
    this.bookNote = out.kind === 'ok' ? 'ลบข้อความแล้ว' : BOOK_ERROR[out.kind === 'refused' ? out.error : out.reason] ?? 'ลบไม่สำเร็จ'; this.book = undefined; this.drawPanel();
  }

  // OD-64: any hero in the company can walk the home (saved in `profile.home.hero`, save v75).
  private heroPanel(p: Profile): string {
    const ids = p.company;
    return `<div class="pet-page"><p class="camp-note">เลือกฮีโร่ที่จะเดินเล่นในเต็นท์ · ไม่เปลี่ยนทีมหรือการต่อสู้</p><div class="pet-release-list">${ids.map(id => {
      const on = id === this.hero;
      return `<button id="home-hero-${id}" class="pet-release home-hero-row secondary" data-home="hero" data-hero="${id}" aria-pressed="${on}">${portrait(id)}<span>${this.heroName(id)}</span><b>${on ? 'อยู่ในเต็นท์' : 'เลือก'}</b></button>`; }).join('')}</div></div>`;
  }
  private setHero(id: string): void {
    const p = this.profile; if (!p || !p.company.includes(id) || id === this.hero) return;
    this.send({ kind: 'homeHero', heroId: id }); this.focusIn(`#home-hero-${id}`);
  }

  // ---- H3 decorating: shop, storage, the placed pieces, and tap-to-place on the floor grid. ----
  private decorPanel(p: Profile): string {
    const r = this.map.home; const home = homeOf(p, r);
    if (this.placing) {
      const def = furniture(r, this.placing.item)!;
      return `<div class="home-placing"><p class="camp-note" id="home-place-hint">${this.placing.uid ? 'ย้าย' : 'วาง'}${def.name} · แตะพื้นห้องตรงที่ต้องการ</p>${this.decorNote ? `<p class="pet-why" id="home-place-why" role="status">${this.decorNote}</p>` : ''}
        <div class="pet-actions"><button id="home-place-flip" class="secondary" data-home="place-flip" aria-pressed="${this.placing.flip}">หมุนกลับด้าน</button><button id="home-place-cancel" class="secondary" data-home="place-cancel">ยกเลิก</button></div></div>`;
    }
    const thumb = (id: FurnitureId) => `<img class="home-thumb" src="${FURNITURE_ART[id]}" alt="" draggable="false">`;
    const shop = r.furniture.map(def => {
      const why = buyReason(p, this.maps, this.map, def.id); const owned = home.owned[def.id] ?? 0;
      return `<div class="home-shop-row" id="home-item-${def.id}">${thumb(def.id)}<span><b>${def.name}</b><small>มี ${owned}/${def.limit}${storedCount(home, def.id) ? ` · ในคลัง ${storedCount(home, def.id)}` : ''}</small></span>
        <button id="home-buy-${def.id}" class="secondary" data-home="buy" data-item="${def.id}"${why ? ` disabled title="${buyWhy[why] ?? ''}"` : ''}>${def.price} ทอง</button>${storedCount(home, def.id) ? `<button id="home-place-${def.id}" class="primary" data-home="place-start" data-item="${def.id}">วาง</button>` : ''}</div>`;
    }).join('');
    const placed = home.placed.map(piece => `<div class="home-shop-row" id="home-piece-${piece.uid}">${thumb(piece.id)}<span><b>${furniture(r, piece.id)?.name ?? ''}</b></span>
      <button id="home-move-${piece.uid}" class="secondary" data-home="move-start" data-uid="${piece.uid}">ย้าย</button><button id="home-flip-${piece.uid}" class="secondary" data-home="flip" data-uid="${piece.uid}">หมุน</button><button id="home-store-${piece.uid}" class="secondary" data-home="store" data-uid="${piece.uid}">เก็บ</button></div>`).join('');
    const cur = backdropOf(p, r);
    const bdRow = (b: { id: string; name: string; price: number }) => {
      const owned = backdropOwned(p, r, b.id); const why = owned ? '' : buyBackdropReason(p, this.maps, this.map, b.id);
      const act = owned ? `<b>${b.id === cur ? 'ใช้อยู่' : 'เลือก'}</b>` : `<b>${b.price} ทอง</b>`;
      return `<button id="home-backdrop-${b.id}" class="pet-release secondary" data-home="${owned ? 'backdrop' : 'backdrop-buy'}" data-backdrop="${b.id}" aria-pressed="${b.id === cur}"${why ? ` disabled title="${buyWhy[why] ?? ''}"` : ''}><span class="home-bd-swatch" style="background-image:url(${HOME_BACKDROP_ART[b.id]?.swatch ?? ''})" aria-hidden="true"></span><span>${b.name}${owned ? '' : '<small> · ยังไม่มี</small>'}</span>${act}</button>`;
    };
    const backdrops = `<h4 class="home-sub">ฉากหลังห้อง</h4><div class="pet-release-list home-backdrops" role="group" aria-label="ฉากหลังห้อง">${r.backdrops.map(bdRow).join('')}</div>`;
    return `<div class="pet-page"><div class="pet-eggs"><span class="glass-capsule">ทอง <b>${p.bank.gold}</b></span><span class="glass-capsule">วางแล้ว <b>${home.placed.length}/${r.maxPlaced}</b></span></div>
      <p class="camp-note">ของแต่งเต็นท์ซื้อด้วยทอง เป็นของตกแต่งเท่านั้น ไม่มีผลต่อการต่อสู้</p>${backdrops}<h4 class="home-sub">ร้านของแต่งเต็นท์</h4>${shop}
      <h4 class="home-sub">ในห้อง</h4>${placed || '<p class="camp-note">ยังไม่มีของในห้อง</p>'}</div>`;
  }
  private startPlacing(p: { item: FurnitureId; uid?: number; flip: boolean }): void {
    this.placing = p; this.decorNote = ''; this.el!.classList.add('placing'); this.drawPanel(); this.focusIn('#home-place-hint');
  }
  private stopPlacing(): void {
    this.placing = undefined; this.decorNote = ''; this.el?.classList.remove('placing'); if (this.el) { this.drawPanel(); this.focusIn('#pet-home-panel-title'); }
  }
  // The tapped cell is the piece's bottom-middle cell; the rules check the spot before the command goes out.
  private placeAt(p: HomePoint): void {
    const pl = this.placing!; const r = this.map.home; const def = furniture(r, pl.item)!; const c = cellAt(r, p);
    const at: HomeCell = { col: Math.min(r.cols - def.w, Math.max(0, c.col - Math.floor((def.w - 1) / 2))), row: Math.min(r.rows - def.h, Math.max(0, c.row - def.h + 1)) };
    const why = placeReason(homeOf(this.profile!, r), r, pl.item, at, pl.uid);
    if (why) { this.decorNote = `วางตรงนี้ไม่ได้ · ${placeWhy[why] ?? why}`; this.drawPanel(); return; }
    this.send(pl.uid ? { kind: 'moveFurniture', uid: pl.uid, col: at.col, row: at.row, flip: pl.flip } : { kind: 'placeFurniture', item: pl.item, col: at.col, row: at.row, flip: pl.flip });
    this.stopPlacing();
  }
  private drawFurniture(home: HomeState): void {
    const layer = this.el!.querySelector<HTMLElement>('#pet-home-furniture')!; const r = this.map.home;
    layer.innerHTML = home.placed.map(piece => {
      const def = furniture(r, piece.id); if (!def) return '';
      const box = cellRect(r, piece, def.w, def.h);
      // Solid pieces stand on their footprint's front edge and sort with the actors; rugs lie under everyone.
      const z = def.walkable ? 1 : Math.round(box.y1 * 10) - 5;
      return `<img class="home-piece${def.walkable ? ' rug' : ''}${piece.flip ? ' flip' : ''}" data-item="${piece.id}" data-uid="${piece.uid}" src="${FURNITURE_ART[piece.id]}" alt="" draggable="false" style="left:${((box.x0 + box.x1) / 2).toFixed(3)}%;top:${box.y1.toFixed(3)}%;width:${(box.x1 - box.x0).toFixed(3)}%;z-index:${z}">`;
    }).join('');
  }

  private addPet(kind: PetKind, isNew: boolean): void {
    const def = this.map.pets.kinds.find(k => k.id === kind); if (!def || !this.el) return;
    const el = document.createElement('button'); el.className = 'home-pet'; el.dataset.home = 'pet'; el.dataset.pet = kind; el.id = `home-pet-${kind}`;
    el.setAttribute('aria-label', `เล่นกับ${def.name}`);
    el.innerHTML = `<span class="home-shadow" aria-hidden="true"></span><span class="home-body">${petFollowerSprite(kind)}</span><span class="home-mood" aria-hidden="true"></span>`;
    this.el.querySelector('#pet-home-actors')!.append(el);
    // New pets hop out of the nest; the others start spread over the floor.
    const at = isNew ? clampWalk({ x: 24, y: 60 }, this.blocks) : wanderTarget(this.rng, this.blocks);
    const a: PetActor = { el, kind, at, speed: 0, left: this.rng() < .5, act: { kind: 'rest', seconds: 1 + this.rng() * 2 }, rest: 1 + this.rng() * 2 };
    this.pets.set(kind, a); this.place(a);
  }

  private click(e: MouseEvent): void {
    const t = e.target as HTMLElement; const b = t.closest<HTMLButtonElement>('button[data-home]');
    if (b) {
      if (b.disabled) return;
      // A visit is read-only: only walking, poses, playing with pets and the guestbook.
      if (this.visiting && !['back', 'panel', 'panel-close', 'sit', 'cheer', 'pet'].includes(b.dataset.home!)) return;
      if (this.visiting && b.dataset.home === 'panel' && b.dataset.view !== 'guestbook') return;
      switch (b.dataset.home) {
        case 'back': this.hide(); return;
        case 'panel': { const v = b.dataset.view as PetHomeView; this.view = this.view === v ? undefined : v; if (v === 'guestbook' && this.view) { this.book = undefined; this.bookNote = ''; } this.drawPanel(); this.focusIn(this.view ? '#pet-home-panel-title' : this.opener(v)); return; }
        case 'panel-close': { const v = this.view; this.view = undefined; this.drawPanel(); this.focusIn(this.opener(v)); return; }
        case 'hero': this.setHero(b.dataset.hero!); return;
        case 'backdrop-buy': this.send({ kind: 'buyBackdrop', id: b.dataset.backdrop! }); this.focusIn(`#home-backdrop-${b.dataset.backdrop}`); return;
        case 'backdrop': { const id = b.dataset.backdrop!; if (id !== backdropOf(this.profile!, this.map.home)) { this.send({ kind: 'homeBackdrop', id }); this.focusIn(`#home-backdrop-${id}`); } return; }
        case 'sit': this.sit(); return;
        case 'cheer': this.cheer(); return;
        case 'pet': { const a = this.pets.get(b.dataset.pet as PetKind); if (a) { const m = this.rng() < .5 ? 'love' : 'play'; this.mood(a.kind, m, 1600, true); this.live?.send({ t: 'petMood', pet: a.kind, mood: m }); if (this.me) { this.me.left = a.at.x < this.me.at.x; this.place(this.me); } } return; }
        case 'release': {
          const kind = b.dataset.pet as PetKind; const out = !petsOut(this.profile!.pets, recalledOf(this.profile!)).includes(kind);
          this.send({ kind: 'homePet', pet: kind, out }); this.focusIn(`#home-release-${kind}`); return;
        }
        case 'buy': this.send({ kind: 'buyFurniture', item: b.dataset.item as FurnitureId }); this.focusIn(`#home-buy-${b.dataset.item}`); return;
        case 'place-start': this.startPlacing({ item: b.dataset.item as FurnitureId, flip: false }); return;
        case 'move-start': { const piece = homeOf(this.profile!, this.map.home).placed.find(x => x.uid === Number(b.dataset.uid)); if (piece) this.startPlacing({ item: piece.id, uid: piece.uid, flip: piece.flip }); return; }
        case 'flip': { const piece = homeOf(this.profile!, this.map.home).placed.find(x => x.uid === Number(b.dataset.uid)); if (piece) this.send({ kind: 'moveFurniture', uid: piece.uid, col: piece.col, row: piece.row, flip: !piece.flip }); this.focusIn(`#home-flip-${b.dataset.uid}`); return; }
        case 'book-delete': void this.deleteBook(Number(b.dataset.id)); return;
        case 'store': this.send({ kind: 'storeFurniture', uid: Number(b.dataset.uid) }); this.focusIn('#pet-home-panel-title'); return;
        case 'place-flip': if (this.placing) { this.placing.flip = !this.placing.flip; this.drawPanel(); this.focusIn('#home-place-flip'); } return;
        case 'place-cancel': this.stopPlacing(); return;
      }
      return;
    }
    // A tap on the room (not a control or the panel) walks there.
    if (t.closest('.home-panel, .home-hud, .home-poses, .home-top, button')) return;
    const room = this.el!.getBoundingClientRect();
    const at = { x: (e.clientX - room.left) / room.width * 100, y: (e.clientY - room.top) / room.height * 100 };
    if (this.placing) { this.placeAt(at); return; }
    this.walkTo(at);
  }

  private walkTo(p: HomePoint): void {
    const me = this.me; if (!me) return;
    const to = clampWalk(p, this.blocks); me.pose = 'stand'; me.to = to; me.cheer = undefined; this.endCheer(); me.left = to.x < me.at.x ? true : to.x > me.at.x ? false : me.left;
    this.el!.querySelector('#home-sit')!.setAttribute('aria-pressed', 'false');
    const mark = this.el!.querySelector<HTMLElement>('.home-marker')!; mark.hidden = false; mark.style.left = `${to.x}%`; mark.style.top = `${to.y}%`;
    mark.classList.remove('ping'); void mark.offsetWidth; mark.classList.add('ping');
    // Reduced motion: arrive at once (in a live room the walk still plays, so the others see a real walk).
    if (this.reduced.matches && !this.live?.connected) { me.at = to; me.to = undefined; mark.hidden = true; }
    this.place(me);
  }
  private sit(): void {
    const me = this.me; if (!me) return; me.to = undefined;
    me.pose = me.pose === 'sit' ? 'stand' : 'sit'; me.cheer = undefined; this.endCheer(); this.sendPose(me.pose);
    this.el!.querySelector('#home-sit')!.setAttribute('aria-pressed', String(me.pose === 'sit')); this.place(me);
  }
  // Cheering hops and sparkles; pets close by cheer back.
  private cheer(): void {
    const me = this.me; if (!me) return; me.to = undefined; me.pose = 'cheer'; me.cheer = 1.1; this.sendPose('cheer');
    this.el!.querySelector('#home-sit')!.setAttribute('aria-pressed', 'false');
    me.el.classList.remove('cheering'); void me.el.offsetWidth; me.el.classList.add('cheering');
    this.drawnCheer();
    for (const a of this.pets.values()) if (Math.hypot(a.at.x - me.at.x, (a.at.y - me.at.y) * 1.6) < 40) this.mood(a.kind, 'joy', 1500, true);
    this.place(me);
  }
  // The drawn cheer plays its frames once and holds the last until the cheer ends (reduced motion: the held frame only).
  private cheerTimer = 0;
  private drawnCheer(): void {
    const c = DRAWN[this.hero]?.cheer; const me = this.me; const art = me?.el.querySelector<HTMLElement>('.home-cheer-art');
    if (!c || !me || !art) return;
    window.clearTimeout(this.cheerTimer); me.el.classList.add('cheer-drawn'); art.hidden = false;
    const show = (i: number) => { const f = c.frames[i]!;
      Object.assign(art.style, { left: pct(f.x), top: pct(f.y), width: pct(f.w), height: pct(f.h),
        backgroundSize: `${c.width / f.fw * 100}% ${c.height / f.fh * 100}%`,
        backgroundPosition: `${c.width === f.fw ? 0 : f.fx / (c.width - f.fw) * 100}% ${c.height === f.fh ? 0 : f.fy / (c.height - f.fh) * 100}%` }); };
    const last = c.frames.length - 1;
    if (this.reduced.matches) { show(last); me.cheer = 1.1; return; }
    me.cheer = c.frames.length * c.frameMs / 1000 + .7;
    let i = 0; const step = () => { show(i); if (i++ < last) this.cheerTimer = window.setTimeout(step, c.frameMs); }; step();
  }
  private endCheer(): void {
    window.clearTimeout(this.cheerTimer); const me = this.me; if (!me) return;
    me.el.classList.remove('cheer-drawn', 'cheering'); const art = me.el.querySelector<HTMLElement>('.home-cheer-art'); if (art) art.hidden = true;
  }

  private mood(kind: PetKind, mood: HomeMood, ms: number, happy = false): void {
    const a = this.pets.get(kind); if (!a) return;
    const bubble = a.el.querySelector<HTMLElement>('.home-mood')!; bubble.textContent = MOOD_EMOJI[mood]; bubble.dataset.mood = mood;
    a.el.classList.add('moody'); a.mood = ms / 1000;
    if (happy) { a.happy = Math.min(ms / 1000, 1.2); if (!this.petClock) { a.to = undefined; a.act = { kind: 'rest', seconds: 1.4 }; a.rest = 1.4; } }
    this.place(a);
  }

  private tick(now: number): void {
    if (!this.el) return;
    const dt = Math.min(.1, (now - this.last) / 1000); this.last = now;
    const still = this.reduced.matches;
    const me = this.me!;
    if (me.to) { const s = stepToward(me.at, me.to, me.speed, dt, this.blocks); me.at = s.at; if (s.arrived) { me.to = undefined; this.el.querySelector<HTMLElement>('.home-marker')!.hidden = true; } this.place(me); }
    this.sendMove(now);
    for (const r of this.remotes.values()) this.glide(r, dt);
    const petTime = this.petClock ? (Date.now() + this.petClock.offset - this.petClock.t0) / 1000 : 0;
    if (me.cheer !== undefined) { me.cheer -= dt; if (me.cheer <= 0) { me.cheer = undefined; if (me.pose === 'cheer') me.pose = 'stand'; this.endCheer(); this.place(me); } }
    for (const a of this.pets.values()) {
      let dirty = false;
      if (a.mood !== undefined) { a.mood -= dt; if (a.mood <= 0) { a.mood = undefined; a.el.classList.remove('moody'); dirty = true; } }
      if (a.happy !== undefined) { a.happy -= dt; if (a.happy <= 0) { a.happy = undefined; dirty = true; } }
      // H5: in a live room every device walks the pets on the room's shared route (reduced motion: they stay put).
      const route = this.petClock?.routes.get(a.kind);
      if (route) { if (!still) { const r = route.at(petTime); const walking = r.seg.kind !== 'rest'; const to = walking ? r.seg.to : undefined;
        if (r.point.x !== a.at.x || r.point.y !== a.at.y || to !== a.to) { a.at = r.point; a.to = to; a.speed = r.seg.kind === 'run' ? 24 : 9; if (to) a.left = to.x < r.seg.from.x; dirty = true; } } }
      // Reduced motion: pets stay where they are (bubbles still show).
      else if (!still && a.happy === undefined) {
        if (a.to) { const s = stepToward(a.at, a.to, a.speed, dt, this.blocks); a.at = s.at; dirty = true; if (s.arrived) { a.to = undefined; a.rest = .6 + this.rng() * 1.6; } }
        else if ((a.rest -= dt) <= 0) {
          a.act = nextActivity(this.rng, a.at, this.blocks);
          if (a.act.kind === 'rest') { a.rest = a.act.seconds; if (a.act.seconds > 4.2 && a.mood === undefined) this.mood(a.kind, 'sleepy', 1800); }
          else { a.to = a.act.to; a.speed = a.act.speed; a.left = a.to.x < a.at.x; }
          dirty = true;
        }
      }
      if (dirty) this.place(a);
    }
    this.frame = requestAnimationFrame(t => this.tick(t));
  }

  // Feet on (x, y); farther back is a little smaller and drawn behind.
  private place(a: Walker): void {
    const el = a.el; el.style.left = `${a.at.x}%`; el.style.top = `${a.at.y}%`; el.style.zIndex = String(Math.round(a.at.y * 10));
    el.style.setProperty('--depth', (.82 + (a.at.y - 50) / 29 * .22).toFixed(3));
    el.classList.toggle('face-left', a.left);
    const pet = a as PetActor; const me = this.me;
    if (pet.kind) {
      el.classList.toggle('walking', !!pet.to); el.classList.toggle('running', !!pet.to && pet.speed > 15);
      el.querySelector('.follow-idle')?.setAttribute('data-pose', pet.happy !== undefined ? 'happy' : 'idle');
      const idle = el.querySelector<HTMLElement>('.follow-idle'); if (idle) idle.style.setProperty('--c', pet.happy !== undefined ? '3' : '0');
    } else if (me && a === me) {
      el.dataset.pose = me.to ? 'walk' : me.pose;
    } else if ((a as Remote).remote) {
      const r = a as Remote; el.dataset.pose = r.to ? 'walk' : r.person.pose === 'cheer' ? 'stand' : r.person.pose; el.classList.toggle('away', !!r.person.away);
    }
  }

  // ---- H5 live room: online only (the guestbook port can open the room); offline the home is exactly as before. ----
  private startLive(): void {
    const port = this.guestbookPort; if (!port?.openHomeRoom || this.live) return;
    const ref = this.visiting?.ref;
    this.live = new HomeLiveLink(() => port.openHomeRoom(ref), this.heroIds, this.map.pets.kinds.map(k => k.id), m => this.onLive(m), s => this.onLiveStatus(s));
    this.live.start();
  }
  private stopLive(): void {
    window.clearTimeout(this.refreshTimer); this.live?.stop(); this.live = undefined; this.liveId = undefined; this.liveStatus = undefined;
    for (const r of this.remotes.values()) r.el.remove(); this.remotes.clear(); this.petClock = undefined; this.sentAt = undefined;
  }
  private onLiveStatus(s: LiveStatus): void {
    this.liveStatus = s;
    if (s.kind === 'off') { for (const r of this.remotes.values()) r.el.remove(); this.remotes.clear(); this.petClock = undefined; if (this.profile) this.update(this.profile); }
    this.drawLive();
  }
  private drawLive(): void {
    const box = this.el?.querySelector<HTMLElement>('#pet-home-live'); const s = this.liveStatus; if (!box) return;
    const here = [...this.remotes.values()].filter(r => !r.person.away).length + 1;
    const text = !s ? '' : s.kind === 'live' ? `🟢 ห้องสด · ${here} คน` : s.kind === 'off' ? (s.reason === 'live_off' || s.reason === 'friends_off' ? '' : LIVE_TEXT[s.reason] ?? '') : LIVE_TEXT[s.kind]!;
    box.hidden = !text; box.textContent = text; box.dataset.live = s?.kind ?? '';
  }
  private onLive(m: ServerMessage): void {
    if (!this.el || !this.me) return;
    switch (m.t) {
      case 'snapshot': {
        this.liveId = m.you; for (const r of this.remotes.values()) r.el.remove(); this.remotes.clear();
        for (const p of m.people) if (p.id === m.you) { this.me.at = { x: p.x, y: p.y }; this.me.to = undefined; this.sentAt = { ...this.me.at }; this.place(this.me); } else this.addRemote(p);
        this.setPets(m.pets, m.now); break;
      }
      case 'join': { const old = this.remotes.get(m.person.id); if (old) { old.el.remove(); this.remotes.delete(m.person.id); } if (m.person.id !== this.liveId) this.addRemote(m.person); break; }
      case 'leave': { const r = this.remotes.get(m.id); if (r) { r.el.remove(); this.remotes.delete(m.id); } break; }
      case 'away': { const r = this.remotes.get(m.id); if (r) { r.person.away = m.away || undefined; this.place(r); } break; }
      case 'move': { const r = this.remotes.get(m.id); if (r) { r.person.away = undefined; r.to = { x: m.x, y: m.y }; r.left = m.face === 'left'; r.person.pose = 'stand'; this.place(r); } break; }
      case 'pose': { const r = this.remotes.get(m.id); if (r) { r.person.pose = m.pose; r.to = undefined; if (m.pose === 'cheer') this.remoteCheer(r); this.place(r); } break; }
      case 'petMood': this.mood(m.pet, m.mood, m.mood === 'new' ? 2200 : 1600, m.mood !== 'new'); break;
      case 'you': this.me.at = { x: m.x, y: m.y }; this.me.to = undefined; this.sentAt = { ...this.me.at }; this.el.querySelector<HTMLElement>('.home-marker')!.hidden = true; this.place(this.me); break;
      case 'room': {
        this.setPets(m.pets, m.now);
        // A guest reads the owner's new layout (the room only says it changed).
        const v = this.visiting; const port = this.guestbookPort;
        if (v && port) void port.homeVisit(v.ref).then(out => {
          const view = out.kind === 'ok' ? parseHomeVisit(out.value.home, this.map, this.heroIds()) : undefined;
          if (view && this.visiting === v && this.profile) { v.view = view; this.setPets(m.pets, m.now); this.update(this.profile); }
        });
        break;
      }
      case 'pong': case 'refused': break;
    }
    this.drawLive();
  }
  private setPets(pets: LivePets, now: number): void {
    this.petClock = { routes: new Map(pets.kinds.map(k => [k, new PetRoute(pets.seed, k, this.blocks)])), t0: pets.t0, offset: now - Date.now(), kinds: pets.kinds };
    if (this.profile) this.update(this.profile);
  }
  private addRemote(p: LivePerson): void {
    const actors = this.el!.querySelector('#pet-home-actors')!;
    const el = document.createElement('div'); el.className = 'home-avatar remote'; el.dataset.person = p.id; el.setAttribute('aria-hidden', 'true');
    el.innerHTML = `<span class="home-shadow"></span>${avatarHtml(p.hero)}<span class="home-sparkle"></span><span class="home-name${p.role === 'owner' ? ' owner' : ''}">${p.role === 'owner' ? '🏠 ' : ''}${esc(p.handle)}</span>`;
    el.classList.toggle('drawn', !!DRAWN[p.hero]);
    actors.append(el);
    const r: Remote = { remote: true, el, person: { ...p }, at: { x: p.x, y: p.y }, speed: WALK_SPEED, left: p.face === 'left' };
    this.remotes.set(p.id, r); this.place(r);
  }
  // Between updates the others glide toward their last reported spot, a little faster than walking so they keep up.
  private glide(r: Remote, dt: number): void {
    if (r.cheer !== undefined) { r.cheer -= dt; if (r.cheer <= 0) { r.cheer = undefined; r.el.classList.remove('cheering'); if (r.person.pose === 'cheer') r.person.pose = 'stand'; this.place(r); } }
    if (!r.to) return;
    const d = Math.hypot(r.to.x - r.at.x, r.to.y - r.at.y);
    if (d < .05 || this.reduced.matches) { r.at = r.to; r.to = undefined; this.place(r); return; }
    const speed = Math.max(WALK_SPEED, d / (LIVE.sendEveryMs / 1000 * 2)); const k = Math.min(1, speed * dt / d);
    r.at = { x: r.at.x + (r.to.x - r.at.x) * k, y: r.at.y + (r.to.y - r.at.y) * k }; if (k >= 1) r.to = undefined; this.place(r);
  }
  private remoteCheer(r: Remote): void {
    r.el.classList.remove('cheering'); void r.el.offsetWidth; r.el.classList.add('cheering'); r.cheer = 1.1;
    for (const a of this.pets.values()) if (Math.hypot(a.at.x - r.at.x, (a.at.y - r.at.y) * 1.6) < 40) this.mood(a.kind, 'joy', 1500, true);
  }
  // My position goes out while I walk (at most every `LIVE.sendEveryMs`) and once when I stop.
  private sendMove(now: number): void {
    const me = this.me; const live = this.live; if (!me || !live?.connected || !this.liveId) return;
    const at = this.sentAt; if (at && Math.abs(at.x - me.at.x) < .01 && Math.abs(at.y - me.at.y) < .01) return;
    if (me.to && now - this.lastSent < LIVE.sendEveryMs) return;
    const r2 = (n: number) => Math.round(n * 100) / 100;
    live.send({ t: 'move', x: r2(me.at.x), y: r2(me.at.y), face: me.left ? 'left' : 'right' }); this.lastSent = now; this.sentAt = { ...me.at };
  }
  private sendPose(pose: LivePose): void { this.sendMove(performance.now() + LIVE.sendEveryMs); this.live?.send({ t: 'pose', pose }); }

  private opener(v: PetHomeView | undefined): string { return v === 'hero' ? '#pet-home-hero' : v === 'guestbook' ? '#pet-home-book' : `#home-${v}`; }
  private focusIn(sel: string): void { this.el?.querySelector<HTMLElement>(sel)?.focus({ preventScroll: true }); }
  focusDefault(): void { this.focusIn(this.view ? '#pet-home-panel-title' : '#pet-home-back'); }

  // Escape closes the panel, then the home. Arrows/WASD walk a short step (the keyboard way to move).
  private key(e: KeyboardEvent): void {
    if (!this.el || shortcutBlocked(e) || this.root.hidden || this.root.closest('[inert]') || this.root.querySelector('.pet-hatch')) return;
    if (e.key === 'Escape') { e.preventDefault(); if (this.placing) { this.stopPlacing(); return; } if (this.view) { const v = this.view; this.view = undefined; this.drawPanel(); this.focusIn(this.opener(v)); } else this.hide(); return; }
    const step: Record<string, [number, number]> = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -5], ArrowDown: [0, 5], a: [-8, 0], d: [8, 0], w: [0, -5], s: [0, 5] };
    const d = step[e.key.length === 1 ? e.key.toLowerCase() : e.key]; const tag = (e.target as HTMLElement).closest?.('.home-panel');
    if (!d || tag || !this.me || e.repeat && this.me.to) return;
    e.preventDefault(); const from = this.me.to ?? this.me.at; this.walkTo({ x: from.x + d[0], y: from.y + d[1] });
  }
}
