import { blockedAt, HOME_FLOOR, nextActivity, seededRng, wanderTarget, type HomeMood, type HomePoint, type HomeRect } from './pet-home';
import type { PetKind } from './types';

// PET-HOME H5 (owner 2026-12-03 “เปิด session ใหม่ ทำ H5 ต่อ”, OD-64, docs/design/PET_HOME_PLAN_TH.md §H5): the live room.
// The wire protocol between a device and the home's `HomeRoom` Durable Object, the server's movement check, and the pets'
// shared wander route. Pure: no clocks, sockets or randomness (callers pass times in milliseconds and the room's seed).
// Nothing here is saved: positions and poses live only in the room object while people are in it.

// Draft numbers (OD-64: up to 4 guests at once plus the owner).
export const LIVE = {
  maxGuests: 4,
  // The home walk speed (percent of the frame per second, `ui/pet-home.ts`) and the server's allowance on top of it.
  walkSpeed: 26, speedSlack: 1.25,
  // A burst of moves may use up to this many seconds of walking at once (messages bunch up on a slow network).
  burstSeconds: 1.2,
  // Messages a second: more are ignored; `closeAt` in one second closes the socket.
  perSecond: 12, closeAt: 40,
  maxBytes: 512,
  // A dropped connection keeps its person (and id) this long before the others see them leave.
  awayMs: 8_000,
  // Devices send their position at most this often while walking (and once on arrival).
  sendEveryMs: 150,
  // Keep-alive: the device pings this often (the sleeping room answers without waking: `setWebSocketAutoResponse`).
  pingEveryMs: 30_000,
  // Joins per account a minute (Worker), refreshes of the room by its owner a minute (room).
  joinsPerMinute: 12, refreshesPerMinute: 6,
} as const;

export type LivePose = 'stand' | 'sit' | 'cheer';
export type LiveRole = 'owner' | 'guest';
// Moods anyone may show over a pet (a tap or a cheer); the owner's device also shows feeding and hatching.
export const GUEST_MOODS: readonly HomeMood[] = ['love', 'play', 'joy'];
export const OWNER_MOODS: readonly HomeMood[] = ['love', 'play', 'joy', 'yum', 'new'];

export interface LivePerson { id: string; handle: string; hero: string; role: LiveRole; x: number; y: number; face: 'left' | 'right'; pose: LivePose; away?: boolean }
// What the room tells every device about its pets so they all walk the same way (`petRoute`).
export interface LivePets { seed: number; t0: number; kinds: PetKind[] }

// device → room
export type ClientMessage =
  | { t: 'move'; x: number; y: number; face: 'left' | 'right' }
  | { t: 'pose'; pose: LivePose }
  | { t: 'petMood'; pet: PetKind; mood: HomeMood }
  | { t: 'refresh' }
  | { t: 'ping' };
// room → device
export type ServerMessage =
  | { t: 'snapshot'; you: string; now: number; people: LivePerson[]; pets: LivePets; max: number }
  | { t: 'join'; person: LivePerson }
  | { t: 'leave'; id: string }
  | { t: 'away'; id: string; away: boolean }
  | { t: 'move'; id: string; x: number; y: number; face: 'left' | 'right' }
  | { t: 'pose'; id: string; pose: LivePose }
  | { t: 'petMood'; id: string; pet: PetKind; mood: HomeMood }
  | { t: 'you'; x: number; y: number }
  | { t: 'room'; now: number; pets: LivePets }
  | { t: 'pong'; now?: number }
  | { t: 'refused'; reason: LiveRefusal };

// Why a device cannot be in the room (shown to the player). `replaced`: the same account joined from another page.
export type LiveRefusal = 'room_full' | 'not_friends' | 'home_closed' | 'live_off' | 'friends_off' | 'unauthorized' | 'rate_limited' | 'replaced' | 'closed' | 'bad_message';
export const REFUSAL_CLOSE: Readonly<Record<LiveRefusal, number>> = {
  room_full: 4003, not_friends: 4003, home_closed: 4004, live_off: 4005, friends_off: 4005, unauthorized: 4001, rate_limited: 4029, replaced: 4009, closed: 4000, bad_message: 4008,
};
// The browser cannot read the HTTP status of a refused upgrade, so a refusal is a socket that sends this and closes.
export const LIVE_PROTOCOL = 'fateweave.home';
export const BEARER_PROTOCOL = 'bearer.';
export const PING = '{"t":"ping"}', PONG = '{"t":"pong"}';

const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const face = (v: unknown): v is 'left' | 'right' => v === 'left' || v === 'right';
const POSES: readonly LivePose[] = ['stand', 'sit', 'cheer'];

// A device message, or undefined when it is malformed (the room ignores it and counts it against the rate).
export function parseClientMessage(text: string, kinds: readonly string[]): ClientMessage | undefined {
  if (text.length > LIVE.maxBytes) return;
  let raw: unknown; try { raw = JSON.parse(text); } catch { return; }
  if (typeof raw !== 'object' || raw === null) return;
  const m = raw as Record<string, unknown>;
  switch (m.t) {
    case 'move': return num(m.x) && num(m.y) && face(m.face) ? { t: 'move', x: m.x, y: m.y, face: m.face } : undefined;
    case 'pose': return POSES.includes(m.pose as LivePose) ? { t: 'pose', pose: m.pose as LivePose } : undefined;
    case 'petMood': return typeof m.pet === 'string' && kinds.includes(m.pet) && OWNER_MOODS.includes(m.mood as HomeMood) ? { t: 'petMood', pet: m.pet as PetKind, mood: m.mood as HomeMood } : undefined;
    case 'refresh': return { t: 'refresh' };
    case 'ping': return { t: 'ping' };
  }
  return;
}

// The room's check of a move: on the floor, not inside furniture, and no faster than walking allows. The mover's
// `budget` is how far they may still go (it refills at the walk speed up to `burstSeconds` of walking).
export interface MoveCheck { ok: boolean; budget: number }
export function checkMove(from: HomePoint, to: HomePoint, budget: number, sinceMs: number, blocks: readonly HomeRect[]): MoveCheck {
  const speed = LIVE.walkSpeed * LIVE.speedSlack;
  const cap = speed * LIVE.burstSeconds;
  const refilled = Math.min(cap, budget + speed * Math.max(0, sinceMs) / 1000);
  const onFloor = to.x >= HOME_FLOOR.x0 && to.x <= HOME_FLOOR.x1 && to.y >= HOME_FLOOR.y0 && to.y <= HOME_FLOOR.y1;
  const d = Math.hypot(to.x - from.x, to.y - from.y);
  if (!onFloor || blockedAt(to, blocks) || d > refilled + 0.5) return { ok: false, budget: refilled };
  return { ok: true, budget: Math.max(0, refilled - d) };
}
export const fullBudget = (): number => LIVE.walkSpeed * LIVE.speedSlack * LIVE.burstSeconds;

// Message pace: a fixed one-second window. `drop`: ignore this message; `close`: far too many, end the socket.
export interface Pace { start: number; count: number }
export function pace(p: Pace | undefined, now: number): { pace: Pace; verdict: 'ok' | 'drop' | 'close' } {
  const next = !p || now - p.start >= 1000 ? { start: now, count: 1 } : { start: p.start, count: p.count + 1 };
  return { pace: next, verdict: next.count > LIVE.closeAt ? 'close' : next.count > LIVE.perSecond ? 'drop' : 'ok' };
}

// ---- The pets' shared route. Every device computes the same walk from the room's seed: a list of segments (rest in
// place, or walk/run in a straight line that crosses no furniture), so a pet's spot at any time is a lookup, not a
// frame-by-frame simulation, and no pet positions go over the wire.
export interface PetSegment { t: number; dur: number; from: HomePoint; to: HomePoint; kind: 'rest' | 'walk' | 'run' }
const clearLine = (a: HomePoint, b: HomePoint, blocks: readonly HomeRect[]): boolean => {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y)); for (let i = 1; i <= n; i++) if (blockedAt({ x: a.x + (b.x - a.x) * i / n, y: a.y + (b.y - a.y) * i / n }, blocks)) return false; return true;
};
const hash = (s: string): number => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };

export class PetRoute {
  private readonly rng; private readonly segs: PetSegment[] = [];
  constructor(seed: number, kind: PetKind, private readonly blocks: readonly HomeRect[]) {
    this.rng = seededRng((seed ^ hash(kind)) >>> 0);
    const start = wanderTarget(this.rng, blocks);
    this.segs.push({ t: 0, dur: 1 + this.rng() * 2, from: start, to: start, kind: 'rest' });
  }
  private grow(): PetSegment {
    const last = this.segs[this.segs.length - 1]!; const at = last.to; const t = last.t + last.dur;
    // After a walk a short pause; after a rest the next activity.
    if (last.kind !== 'rest') return { t, dur: .6 + this.rng() * 1.6, from: at, to: at, kind: 'rest' };
    const act = nextActivity(this.rng, at, this.blocks);
    if (act.kind === 'rest' || !clearLine(at, act.to, this.blocks)) return { t, dur: act.kind === 'rest' ? act.seconds : 1, from: at, to: at, kind: 'rest' };
    return { t, dur: Math.max(.05, Math.hypot(act.to.x - at.x, act.to.y - at.y) / act.speed), from: at, to: act.to, kind: act.kind };
  }
  // The segment a pet is in `seconds` after the room's pets started (keeps only a short history).
  at(seconds: number): { seg: PetSegment; point: HomePoint } {
    const s = Math.max(0, seconds);
    while (this.segs[this.segs.length - 1]!.t + this.segs[this.segs.length - 1]!.dur <= s) { this.segs.push(this.grow()); if (this.segs.length > 64) this.segs.splice(0, 32); }
    let seg = this.segs[0]!; for (const g of this.segs) if (g.t <= s) seg = g;
    const k = seg.dur > 0 ? Math.min(1, Math.max(0, (s - seg.t) / seg.dur)) : 1;
    return { seg, point: { x: seg.from.x + (seg.to.x - seg.from.x) * k, y: seg.from.y + (seg.to.y - seg.from.y) * k } };
  }
}

// The device's check of a room message (a wrong or unknown shape is ignored).
export function parseServerMessage(text: string, heroes: readonly string[], kinds: readonly string[]): ServerMessage | undefined {
  let raw: unknown; try { raw = JSON.parse(text); } catch { return; }
  if (typeof raw !== 'object' || raw === null) return;
  const m = raw as Record<string, unknown>;
  const id = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f]{8}$/.test(v);
  const person = (v: unknown): LivePerson | undefined => {
    const p = v as Record<string, unknown>;
    if (typeof p !== 'object' || p === null || !id(p.id) || typeof p.handle !== 'string' || p.handle.length > 40 || typeof p.hero !== 'string' || !heroes.includes(p.hero)
      || (p.role !== 'owner' && p.role !== 'guest') || !num(p.x) || !num(p.y) || !face(p.face) || !POSES.includes(p.pose as LivePose)) return;
    return { id: p.id, handle: p.handle, hero: p.hero, role: p.role, x: p.x, y: p.y, face: p.face, pose: p.pose as LivePose, ...(p.away === true ? { away: true } : {}) };
  };
  const pets = (v: unknown): LivePets | undefined => {
    const p = v as Record<string, unknown>;
    if (typeof p !== 'object' || p === null || !Number.isSafeInteger(p.seed) || !num(p.t0) || !Array.isArray(p.kinds) || !p.kinds.every(k => typeof k === 'string' && kinds.includes(k))) return;
    return { seed: p.seed as number, t0: p.t0, kinds: p.kinds as PetKind[] };
  };
  switch (m.t) {
    case 'snapshot': {
      if (!id(m.you) || !num(m.now) || !Array.isArray(m.people) || m.people.length > LIVE.maxGuests + 1 || !Number.isSafeInteger(m.max)) return;
      const people = m.people.map(person); const p = pets(m.pets);
      return people.every(Boolean) && p ? { t: 'snapshot', you: m.you, now: m.now, people: people as LivePerson[], pets: p, max: m.max as number } : undefined;
    }
    case 'join': { const p = person(m.person); return p ? { t: 'join', person: p } : undefined; }
    case 'leave': return id(m.id) ? { t: 'leave', id: m.id } : undefined;
    case 'away': return id(m.id) && typeof m.away === 'boolean' ? { t: 'away', id: m.id, away: m.away } : undefined;
    case 'move': return id(m.id) && num(m.x) && num(m.y) && face(m.face) ? { t: 'move', id: m.id, x: m.x, y: m.y, face: m.face } : undefined;
    case 'pose': return id(m.id) && POSES.includes(m.pose as LivePose) ? { t: 'pose', id: m.id, pose: m.pose as LivePose } : undefined;
    case 'petMood': return id(m.id) && typeof m.pet === 'string' && kinds.includes(m.pet) && OWNER_MOODS.includes(m.mood as HomeMood) ? { t: 'petMood', id: m.id, pet: m.pet as PetKind, mood: m.mood as HomeMood } : undefined;
    case 'you': return num(m.x) && num(m.y) ? { t: 'you', x: m.x, y: m.y } : undefined;
    case 'room': { const p = pets(m.pets); return num(m.now) && p ? { t: 'room', now: m.now, pets: p } : undefined; }
    case 'pong': return { t: 'pong', ...(num(m.now) ? { now: m.now } : {}) };
    case 'refused': return typeof m.reason === 'string' && m.reason in REFUSAL_CLOSE ? { t: 'refused', reason: m.reason as LiveRefusal } : undefined;
  }
  return;
}
