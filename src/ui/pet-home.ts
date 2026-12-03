import { clampWalk, homeHero, HOME_SPAWN, MOOD_EMOJI, nextActivity, petsOut, seededRng, stepToward, wanderTarget, type HomeMood, type HomePoint, type PetActivity, type Rng } from '../core/world/pet-home';
import type { MapDefinition, PetKind, Profile } from '../core/world/types';
import { icon } from './icons';
import { heroArt, portrait } from './portraits';
import { HOME_ART, petFollowerSprite, PET_EGG_URL } from './pet-art';
import { petHomePanel, type PetHomeView } from './pet-panel';
import { shortcutBlocked } from '../platform/keyboard';
import homeHeroes from './pet-home-heroes.json';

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
// room, and (later) decorating. Presentation only: commands go through the lobby's `data-lobby` buttons, so hatching
// and feeding keep their rules; positions are never saved. The room's “out” list is a device preference.

const RECALL_KEY = 'asterveil.fateweave.petHome.recalled';
const readRecalled = (): string[] => { try { const v = JSON.parse(localStorage.getItem(RECALL_KEY) ?? '[]') as unknown; return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []; } catch { return []; } };
const writeRecalled = (v: readonly string[]): void => { try { localStorage.setItem(RECALL_KEY, JSON.stringify(v)); } catch { /* private mode: the room just forgets */ } };

const HERO_KEY = 'asterveil.fateweave.petHome.hero';
const readHero = (): string | undefined => { try { return localStorage.getItem(HERO_KEY) ?? undefined; } catch { return undefined; } };
const writeHero = (id: string): void => { try { localStorage.setItem(HERO_KEY, id); } catch { /* private mode */ } };

const WALK_SPEED = 26; // percent of the frame per second
const panelTitle: Record<PetHomeView, string> = { hatch: 'ฟักไข่', feed: 'ให้อาหาร', status: 'สถานะสัตว์เลี้ยง', release: 'ปล่อยเล่น', decor: 'แต่งห้อง', hero: 'เลือกฮีโร่ในบ้าน' };
const hudItems: readonly [PetHomeView, string, string][] = [
  ['hatch', 'ฟักไข่', `<span class="home-egg-icon" style="--esheet:url(${PET_EGG_URL})"></span>`],
  ['feed', 'ให้อาหาร', '<span class="home-glyph">🥣</span>'],
  ['status', 'สถานะ', icon('stat-level')],
  ['release', 'ปล่อยเล่น', icon('tab-pet')],
  ['decor', 'แต่งห้อง', '<span class="home-glyph">🪑</span>'],
];

interface Walker { el: HTMLElement; at: HomePoint; to?: HomePoint; speed: number; left: boolean }
interface PetActor extends Walker { kind: PetKind; act: PetActivity; rest: number; mood?: number; happy?: number }

export class PetHome {
  private el: HTMLElement | undefined;
  private view: PetHomeView | undefined;
  private profile: Profile | undefined;
  private hero = 'guardian';
  private me: (Walker & { pose: 'stand' | 'sit' | 'cheer'; cheer?: number }) | undefined;
  private pets = new Map<PetKind, PetActor>();
  private rng: Rng = seededRng(1);
  private frame = 0; private last = 0;
  private recalled = readRecalled();
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)');

  constructor(private readonly root: HTMLElement, private readonly map: MapDefinition, private readonly maps: readonly MapDefinition[], private readonly closed: () => void,
    private readonly heroName: (id: string) => string = id => id) {
    root.ownerDocument.addEventListener('keydown', e => this.key(e));
  }
  get open(): boolean { return !!this.el; }

  show(p: Profile): void {
    if (this.el) { this.update(p); return; }
    this.profile = p; this.view = undefined; this.rng = seededRng(Math.floor(performance.now()) ^ 0x5eed);
    this.hero = homeHero(p.company, readHero()) ?? 'guardian';
    const shell = this.root.querySelector('.lobby-shell') ?? this.root;
    const el = document.createElement('section'); this.el = el;
    el.id = 'pet-home'; el.className = 'pet-home'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'pet-home-title');
    el.innerHTML = `<div class="home-room" id="pet-home-room">
        <div class="home-backdrop" aria-hidden="true" style="background-image:url(${HOME_ART.room})"></div>
        <img class="home-rug" data-rug="a" src="${HOME_ART.rugA}" alt="" draggable="false"><img class="home-rug" data-rug="b" src="${HOME_ART.rugB}" alt="" draggable="false">
        <span class="home-prop home-nest" data-prop="nest" aria-hidden="true"><img data-egg="false" src="${HOME_ART.nestEmpty}" alt="" draggable="false"><img data-egg="true" src="${HOME_ART.nestEgg}" alt="" draggable="false"></span>
        <img class="home-prop home-table" data-prop="table" src="${HOME_ART.table}" alt="" draggable="false">
        <img class="home-prop home-bench" data-prop="bench" src="${HOME_ART.bench}" alt="" draggable="false">
        <span class="home-marker" hidden aria-hidden="true"></span>
        <div class="home-actors" id="pet-home-actors"></div>
      </div>
      <header class="home-top"><button id="pet-home-back" data-home="back" class="round-glass" aria-label="กลับค่าย">${icon('left')}</button><h2 id="pet-home-title" tabindex="-1">บ้านสัตว์เลี้ยง</h2><button id="pet-home-hero" data-home="panel" data-view="hero" class="round-glass home-hero-pick" aria-expanded="false" aria-controls="pet-home-panel"></button><span class="glass-capsule home-count" id="pet-home-count"></span></header>
      <p class="home-hint" id="pet-home-hint">แตะพื้นเพื่อเดิน · แตะสัตว์เพื่อเล่นด้วย</p>
      <div class="home-poses"><button id="home-sit" data-home="sit" class="home-pose" aria-pressed="false"><span class="home-glyph">🪑</span><span>นั่ง</span></button><button id="home-cheer" data-home="cheer" class="home-pose"><span class="home-glyph">😊</span><span>ดีใจ</span></button></div>
      <nav class="home-hud" aria-label="บ้านสัตว์เลี้ยง">${hudItems.map(([v, label, glyph]) => `<button id="home-${v}" data-home="panel" data-view="${v}" class="home-hud-button" aria-expanded="false" aria-controls="pet-home-panel">${glyph}<span>${label}</span><small class="home-badge" hidden></small></button>`).join('')}</nav>
      <section id="pet-home-panel" class="home-panel" role="region" aria-labelledby="pet-home-panel-title" hidden></section>`;
    shell.append(el);
    this.root.querySelector<HTMLElement>('.lobby-pan')?.setAttribute('inert', '');
    this.root.classList.add('pet-home-open');
    el.addEventListener('click', e => this.click(e));
    const actors = el.querySelector('#pet-home-actors')!;
    const me = document.createElement('div'); me.className = 'home-avatar'; me.id = 'home-avatar'; me.setAttribute('aria-hidden', 'true');
    me.innerHTML = `<span class="home-shadow"></span>${avatarHtml(this.hero)}<span class="home-sparkle"></span>`; me.classList.toggle('drawn', !!DRAWN[this.hero]);
    actors.append(me); this.me = { el: me, at: { ...HOME_SPAWN }, speed: WALK_SPEED, left: false, pose: 'stand' };
    this.update(p);
    this.place(this.me);
    this.last = performance.now(); this.frame = requestAnimationFrame(t => this.tick(t));
    el.querySelector<HTMLElement>('#pet-home-back')!.focus({ preventScroll: true });
  }

  hide(): void {
    if (!this.el) return;
    cancelAnimationFrame(this.frame); window.clearTimeout(this.cheerTimer); this.el.remove(); this.el = undefined; this.me = undefined; this.pets.clear(); this.view = undefined;
    this.root.querySelector<HTMLElement>('.lobby-pan')?.removeAttribute('inert'); this.root.classList.remove('pet-home-open');
    this.closed();
  }

  // After every committed command (hatch, feed, choose) the lobby passes the new profile: the panel redraws from it,
  // new pets arrive with a 🎉 bubble and a fed pet says 😋.
  update(p: Profile): void {
    const before = this.profile; this.profile = p; const el = this.el; if (!el) return;
    if (!el.isConnected) (this.root.querySelector('.lobby-shell') ?? this.root).append(el);
    const out = petsOut(p.pets, this.recalled);
    for (const [kind, a] of this.pets) if (!out.includes(kind)) { a.el.remove(); this.pets.delete(kind); }
    for (const kind of out) if (!this.pets.has(kind)) {
      const isNew = !!before && !before.pets?.owned.some(o => o.kind === kind);
      this.addPet(kind, isNew); if (isNew) this.mood(kind, 'new', 2200);
    }
    for (const o of p.pets?.owned ?? []) { const was = before?.pets?.owned.find(b => b.kind === o.kind); if (was && (was.level !== o.level || was.exp !== o.exp)) this.mood(o.kind, 'yum', 1800, true); }
    const owned = p.pets?.owned.length ?? 0;
    const pick = el.querySelector<HTMLElement>('#pet-home-hero')!; pick.innerHTML = portrait(this.hero); pick.setAttribute('aria-label', `เลือกฮีโร่ในบ้าน · ตอนนี้ ${this.heroName(this.hero)}`);
    el.querySelector('#pet-home-count')!.textContent = `🐾 ${out.length}/${owned} ตัว`;
    el.querySelector('#pet-home-count')!.setAttribute('aria-label', `สัตว์ในห้อง ${out.length} จาก ${owned} ตัว`);
    const eggs = p.pets?.eggs ?? 0; const badge = el.querySelector<HTMLElement>('#home-hatch .home-badge')!; badge.hidden = !eggs; badge.textContent = String(eggs);
    el.querySelector<HTMLElement>('.home-nest')!.dataset.egg = String(eggs > 0);
    el.querySelector<HTMLElement>('#pet-home-hint')!.textContent = owned ? 'แตะพื้นเพื่อเดิน · แตะสัตว์เพื่อเล่นด้วย' : 'ห้องยังว่าง · กด “ฟักไข่” เมื่อมีไข่';
    this.drawPanel();
  }

  private drawPanel(): void {
    const el = this.el!; const panel = el.querySelector<HTMLElement>('#pet-home-panel')!; const v = this.view;
    for (const b of el.querySelectorAll<HTMLElement>('[data-home="panel"]')) { const on = b.dataset.view === v; b.setAttribute('aria-expanded', String(on)); b.classList.toggle('active', on); }
    el.classList.toggle('panel-open', !!v);
    if (!v || !this.profile) { panel.hidden = true; panel.innerHTML = ''; return; }
    const scroll = panel.querySelector('.home-panel-body')?.scrollTop;
    panel.hidden = false;
    panel.innerHTML = `<div class="home-panel-head"><h3 id="pet-home-panel-title" tabindex="-1">${panelTitle[v]}</h3><button data-home="panel-close" class="round-glass" aria-label="ปิดแผง">${icon('close')}</button></div>
      <div class="home-panel-body">${v === 'hero' ? this.heroPanel(this.profile) : petHomePanel(this.profile, this.maps, this.map, v, petsOut(this.profile.pets, this.recalled))}</div>`;
    if (scroll) panel.querySelector('.home-panel-body')!.scrollTop = scroll;
  }

  // OD-64: any hero in the company can walk the home; a device preference until save v75 (H3).
  private heroPanel(p: Profile): string {
    const ids = p.company;
    return `<div class="pet-page"><p class="camp-note">เลือกฮีโร่ที่จะเดินเล่นในบ้าน · ไม่เปลี่ยนทีมหรือการต่อสู้</p><div class="pet-release-list">${ids.map(id => {
      const on = id === this.hero;
      return `<button id="home-hero-${id}" class="pet-release home-hero-row secondary" data-home="hero" data-hero="${id}" aria-pressed="${on}">${portrait(id)}<span>${this.heroName(id)}</span><b>${on ? 'อยู่ในบ้าน' : 'เลือก'}</b></button>`; }).join('')}</div></div>`;
  }
  private setHero(id: string): void {
    const p = this.profile; if (!p || !this.me || homeHero(p.company, id) !== id) return;
    this.hero = id; writeHero(id);
    this.me.el.querySelector('.home-flip')!.outerHTML = avatarHtml(id); this.me.el.classList.toggle('drawn', !!DRAWN[id]); this.endCheer();
    this.update(p); this.focusIn(`#home-hero-${id}`);
  }

  private addPet(kind: PetKind, isNew: boolean): void {
    const def = this.map.pets.kinds.find(k => k.id === kind); if (!def || !this.el) return;
    const el = document.createElement('button'); el.className = 'home-pet'; el.dataset.home = 'pet'; el.dataset.pet = kind; el.id = `home-pet-${kind}`;
    el.setAttribute('aria-label', `เล่นกับ${def.name}`);
    el.innerHTML = `<span class="home-shadow" aria-hidden="true"></span><span class="home-body">${petFollowerSprite(kind)}</span><span class="home-mood" aria-hidden="true"></span>`;
    this.el.querySelector('#pet-home-actors')!.append(el);
    // New pets hop out of the nest; the others start spread over the floor.
    const at = isNew ? { x: 24, y: 60 } : wanderTarget(this.rng);
    const a: PetActor = { el, kind, at, speed: 0, left: this.rng() < .5, act: { kind: 'rest', seconds: 1 + this.rng() * 2 }, rest: 1 + this.rng() * 2 };
    this.pets.set(kind, a); this.place(a);
  }

  private click(e: MouseEvent): void {
    const t = e.target as HTMLElement; const b = t.closest<HTMLButtonElement>('button[data-home]');
    if (b) {
      if (b.disabled) return;
      switch (b.dataset.home) {
        case 'back': this.hide(); return;
        case 'panel': { const v = b.dataset.view as PetHomeView; this.view = this.view === v ? undefined : v; this.drawPanel(); this.focusIn(this.view ? '#pet-home-panel-title' : v === 'hero' ? '#pet-home-hero' : `#home-${v}`); return; }
        case 'panel-close': { const v = this.view; this.view = undefined; this.drawPanel(); this.focusIn(v === 'hero' ? '#pet-home-hero' : `#home-${v}`); return; }
        case 'hero': this.setHero(b.dataset.hero!); return;
        case 'sit': this.sit(); return;
        case 'cheer': this.cheer(); return;
        case 'pet': { const a = this.pets.get(b.dataset.pet as PetKind); if (a) { this.mood(a.kind, this.rng() < .5 ? 'love' : 'play', 1600, true); if (this.me) { this.me.left = a.at.x < this.me.at.x; this.place(this.me); } } return; }
        case 'release': {
          const kind = b.dataset.pet!; this.recalled = this.recalled.includes(kind) ? this.recalled.filter(k => k !== kind) : [...this.recalled, kind];
          writeRecalled(this.recalled); this.update(this.profile!); this.focusIn(`#home-release-${kind}`); return;
        }
      }
      return;
    }
    // A tap on the room (not a control or the panel) walks there.
    if (t.closest('.home-panel, .home-hud, .home-poses, .home-top, button')) return;
    const room = this.el!.getBoundingClientRect();
    this.walkTo({ x: (e.clientX - room.left) / room.width * 100, y: (e.clientY - room.top) / room.height * 100 });
  }

  private walkTo(p: HomePoint): void {
    const me = this.me; if (!me) return;
    const to = clampWalk(p); me.pose = 'stand'; me.to = to; me.cheer = undefined; this.endCheer(); me.left = to.x < me.at.x ? true : to.x > me.at.x ? false : me.left;
    this.el!.querySelector('#home-sit')!.setAttribute('aria-pressed', 'false');
    const mark = this.el!.querySelector<HTMLElement>('.home-marker')!; mark.hidden = false; mark.style.left = `${to.x}%`; mark.style.top = `${to.y}%`;
    mark.classList.remove('ping'); void mark.offsetWidth; mark.classList.add('ping');
    if (this.reduced.matches) { me.at = to; me.to = undefined; mark.hidden = true; }
    this.place(me);
  }
  private sit(): void {
    const me = this.me; if (!me) return; me.to = undefined;
    me.pose = me.pose === 'sit' ? 'stand' : 'sit'; me.cheer = undefined; this.endCheer();
    this.el!.querySelector('#home-sit')!.setAttribute('aria-pressed', String(me.pose === 'sit')); this.place(me);
  }
  // Cheering hops and sparkles; pets close by cheer back.
  private cheer(): void {
    const me = this.me; if (!me) return; me.to = undefined; me.pose = 'cheer'; me.cheer = 1.1;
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
    if (happy) { a.happy = Math.min(ms / 1000, 1.2); a.to = undefined; a.act = { kind: 'rest', seconds: 1.4 }; a.rest = 1.4; }
    this.place(a);
  }

  private tick(now: number): void {
    if (!this.el) return;
    const dt = Math.min(.1, (now - this.last) / 1000); this.last = now;
    const still = this.reduced.matches;
    const me = this.me!;
    if (me.to) { const s = stepToward(me.at, me.to, me.speed, dt); me.at = s.at; if (s.arrived) { me.to = undefined; this.el.querySelector<HTMLElement>('.home-marker')!.hidden = true; } this.place(me); }
    if (me.cheer !== undefined) { me.cheer -= dt; if (me.cheer <= 0) { me.cheer = undefined; if (me.pose === 'cheer') me.pose = 'stand'; this.endCheer(); this.place(me); } }
    for (const a of this.pets.values()) {
      let dirty = false;
      if (a.mood !== undefined) { a.mood -= dt; if (a.mood <= 0) { a.mood = undefined; a.el.classList.remove('moody'); dirty = true; } }
      if (a.happy !== undefined) { a.happy -= dt; if (a.happy <= 0) { a.happy = undefined; dirty = true; } }
      // Reduced motion: pets stay where they are (bubbles still show).
      if (!still && a.happy === undefined) {
        if (a.to) { const s = stepToward(a.at, a.to, a.speed, dt); a.at = s.at; dirty = true; if (s.arrived) { a.to = undefined; a.rest = .6 + this.rng() * 1.6; } }
        else if ((a.rest -= dt) <= 0) {
          a.act = nextActivity(this.rng, a.at);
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
    }
  }

  private focusIn(sel: string): void { this.el?.querySelector<HTMLElement>(sel)?.focus({ preventScroll: true }); }
  focusDefault(): void { this.focusIn(this.view ? '#pet-home-panel-title' : '#pet-home-back'); }

  // Escape closes the panel, then the home. Arrows/WASD walk a short step (the keyboard way to move).
  private key(e: KeyboardEvent): void {
    if (!this.el || shortcutBlocked(e) || this.root.hidden || this.root.closest('[inert]') || this.root.querySelector('.pet-hatch')) return;
    if (e.key === 'Escape') { e.preventDefault(); if (this.view) { const v = this.view; this.view = undefined; this.drawPanel(); this.focusIn(v === 'hero' ? '#pet-home-hero' : `#home-${v}`); } else this.hide(); return; }
    const step: Record<string, [number, number]> = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -5], ArrowDown: [0, 5], a: [-8, 0], d: [8, 0], w: [0, -5], s: [0, 5] };
    const d = step[e.key.length === 1 ? e.key.toLowerCase() : e.key]; const tag = (e.target as HTMLElement).closest?.('.home-panel');
    if (!d || tag || !this.me || e.repeat && this.me.to) return;
    e.preventDefault(); const from = this.me.to ?? this.me.at; this.walkTo({ x: from.x + d[0], y: from.y + d[1] });
  }
}
