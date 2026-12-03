import { checkMove, fullBudget, GUEST_MOODS, LIVE, OWNER_MOODS, pace, parseClientMessage, REFUSAL_CLOSE, type LivePerson, type LivePets, type LivePose, type LiveRefusal, type LiveRole, type Pace, type ServerMessage } from '../core/world/home-live';
import { blockedAt, homeBlocks, HOME_SPAWN, type HomeRect } from '../core/world/pet-home';
import type { HomeVisitView } from '../core/world/home-visit';
import type { HomePiece, HomeRules } from '../core/world/types';

// PET-HOME H5 (OD-64, docs/design/PET_HOME_PLAN_TH.md §H5): one `HomeRoom` Durable Object per home, using the WebSocket
// Hibernation API (the object sleeps between messages). The Worker has already checked who may come in (the owner, or a
// mutual friend with no block) and passes who they are; the room keeps people's positions and poses only while they
// are here. Each socket's person lives in its attachment (survives hibernation); people whose connection dropped wait in
// storage for `LIVE.awayMs` (a reconnect takes back the same id), and the room's pets (seed, start time, kinds) and layout
// live in storage while anyone is in the room. Layout and pets are read from the owner's account object (`/home`), never
// from a device. Platform-neutral: the real object adapts Cloudflare's sockets and storage (`worker.ts`), tests use fakes.

export interface JoinInfo { owner: string; account: string; role: LiveRole; handle: string; hero: string }
// A socket's person (the socket attachment). `gone`: already left or replaced (its close changes nothing).
export interface SocketTag { sock: string; account: string; person: LivePerson; budget: number; lastMove: number; pace?: Pace; refresh?: Pace; gone?: boolean }
export interface RoomSocket { send(text: string): void; close(code: number, reason: string): void; tag(): SocketTag | null; setTag(tag: SocketTag): void }
export interface RoomStore {
  get<T>(key: string): Promise<T | undefined>; put(key: string, value: unknown): Promise<void>; delete(key: string): Promise<void>;
  setAlarm(at: number): Promise<void>;
}
interface RoomMeta { owner: string; placed: HomePiece[]; pets: LivePets }
interface Away { account: string; person: LivePerson; until: number }

export class HomeRoomHost {
  private meta: RoomMeta | undefined; private blocks: readonly HomeRect[] = [];
  constructor(private readonly store: RoomStore, private readonly sockets: () => RoomSocket[], private readonly readHome: (owner: string) => Promise<HomeVisitView | null>,
    private readonly rules: HomeRules, private readonly now: () => number, private readonly random: () => number) {}

  private live(): { s: RoomSocket; tag: SocketTag }[] { return this.sockets().flatMap(s => { const tag = s.tag(); return tag && !tag.gone ? [{ s, tag }] : []; }); }
  private async loadMeta(): Promise<RoomMeta | undefined> {
    if (!this.meta) { this.meta = await this.store.get<RoomMeta>('meta'); if (this.meta) this.blocks = homeBlocks(this.meta, this.rules); }
    return this.meta;
  }
  private setMeta(meta: RoomMeta): Promise<void> { this.meta = meta; this.blocks = homeBlocks(meta, this.rules); return this.store.put('meta', meta); }
  private freshPets(home: HomeVisitView): LivePets { return { seed: Math.floor(this.random() * 2 ** 31), t0: this.now(), kinds: home.pets.map(p => p.kind) }; }
  private async awayList(): Promise<Away[]> { return (await this.store.get<Away[]>('away')) ?? []; }
  private send(s: RoomSocket, m: ServerMessage): void { try { s.send(JSON.stringify(m)); } catch { /* a closing socket */ } }
  private broadcast(m: ServerMessage, except?: string): void { for (const { s, tag } of this.live()) if (tag.sock !== except) this.send(s, m); }
  private refuse(s: RoomSocket, reason: LiveRefusal): void { this.send(s, { t: 'refused', reason }); try { s.close(REFUSAL_CLOSE[reason], reason); } catch { /* closed */ } }
  private newId(taken: ReadonlySet<string>): string {
    for (;;) { const id = Math.floor(this.random() * 0x1_0000_0000).toString(16).padStart(8, '0'); if (!taken.has(id)) return id; }
  }

  // A person comes in (or back). Guests beyond `LIVE.maxGuests` are refused with the reason.
  async join(socket: RoomSocket, info: JoinInfo): Promise<void> {
    let meta = await this.loadMeta();
    if (!meta || meta.owner !== info.owner) {
      const home = await this.readHome(info.owner);
      if (!home?.open) { this.refuse(socket, 'home_closed'); return; }
      meta = { owner: info.owner, placed: home.placed, pets: this.freshPets(home) }; await this.setMeta(meta);
    }
    const now = this.now();
    let away = await this.awayList();
    const expired = away.filter(a => a.until <= now); away = away.filter(a => a.until > now);
    for (const a of expired) this.broadcast({ t: 'leave', id: a.person.id });
    const live = this.live();
    const prior = live.find(l => l.tag.account === info.account); const back = away.find(a => a.account === info.account);
    const guests = new Set([...live.filter(l => l.tag.person.role === 'guest').map(l => l.tag.account), ...away.filter(a => a.person.role === 'guest').map(a => a.account)]);
    guests.delete(info.account);
    if (info.role === 'guest' && guests.size >= LIVE.maxGuests) { if (expired.length) await this.store.put('away', away); this.refuse(socket, 'room_full'); return; }
    const was = prior?.tag.person ?? back?.person;
    const id = was?.id ?? this.newId(new Set([...live.map(l => l.tag.person.id), ...away.map(a => a.person.id)]));
    const at = was && !blockedAt(was, this.blocks) ? { x: was.x, y: was.y } : { ...HOME_SPAWN };
    const person: LivePerson = { id, handle: info.handle, hero: info.hero, role: info.role, x: at.x, y: at.y, face: was?.face ?? 'right', pose: 'stand' };
    // The same account from another page: the old socket ends quietly (no leave), the person stays one.
    if (prior) { prior.tag.gone = true; prior.s.setTag(prior.tag); this.refuse(prior.s, 'replaced'); }
    if (back || expired.length) await this.store.put('away', away.filter(a => a.account !== info.account));
    const tag: SocketTag = { sock: this.newId(new Set(live.map(l => l.tag.sock))), account: info.account, person, budget: fullBudget(), lastMove: now };
    socket.setTag(tag);
    const others = [...this.live().filter(l => l.tag.sock !== tag.sock).map(l => l.tag.person), ...away.filter(a => a.account !== info.account).map(a => ({ ...a.person, away: true as const }))];
    this.send(socket, { t: 'snapshot', you: id, now, people: [person, ...others], pets: meta.pets, max: LIVE.maxGuests });
    this.broadcast({ t: 'join', person }, tag.sock);
  }

  async message(socket: RoomSocket, text: string): Promise<void> {
    const tag = socket.tag(); if (!tag || tag.gone) return;
    const now = this.now(); const p = pace(tag.pace, now); tag.pace = p.pace;
    if (p.verdict === 'close') { await this.depart(socket, tag, false); this.refuse(socket, 'rate_limited'); return; }
    if (p.verdict === 'drop') { socket.setTag(tag); return; }
    const meta = await this.loadMeta(); if (!meta) { socket.setTag(tag); return; }
    const msg = parseClientMessage(text, meta.pets.kinds);
    const me = tag.person;
    if (msg) switch (msg.t) {
      case 'move': {
        const check = checkMove(me, msg, tag.budget, now - tag.lastMove, this.blocks); tag.budget = check.budget; tag.lastMove = now;
        if (!check.ok) { this.send(socket, { t: 'you', x: me.x, y: me.y }); break; }
        me.x = msg.x; me.y = msg.y; me.face = msg.face; if (me.pose !== 'stand') me.pose = 'stand';
        this.broadcast({ t: 'move', id: me.id, x: me.x, y: me.y, face: me.face }, tag.sock); break;
      }
      case 'pose': me.pose = msg.pose as LivePose; this.broadcast({ t: 'pose', id: me.id, pose: me.pose }, tag.sock); break;
      case 'petMood':
        if ((me.role === 'owner' ? OWNER_MOODS : GUEST_MOODS).includes(msg.mood)) this.broadcast({ t: 'petMood', id: me.id, pet: msg.pet, mood: msg.mood }, tag.sock);
        break;
      case 'refresh': {
        // The owner changed the layout or which pets are out: read the home again; everyone gets the new pets' route.
        if (me.role !== 'owner') break;
        const r = !tag.refresh || now - tag.refresh.start >= 60_000 ? { start: now, count: 1 } : { start: tag.refresh.start, count: tag.refresh.count + 1 };
        tag.refresh = r; socket.setTag(tag); if (r.count > LIVE.refreshesPerMinute) break;
        const home = await this.readHome(meta.owner); if (!home?.open) break;
        const next = { owner: meta.owner, placed: home.placed, pets: this.freshPets(home) }; await this.setMeta(next);
        this.broadcast({ t: 'room', now, pets: next.pets }); break;
      }
      case 'ping': this.send(socket, { t: 'pong', now }); break;
    }
    socket.setTag(tag);
  }

  // The socket closed. 1000 is a goodbye (the device left the home): the person leaves at once. Anything else is a
  // dropped connection: they stay (shown as away) for `LIVE.awayMs`, then leave unless they came back.
  async closed(socket: RoomSocket, code: number): Promise<void> {
    const tag = socket.tag(); if (!tag || tag.gone) return;
    await this.depart(socket, tag, code !== 1000);
  }
  private async depart(socket: RoomSocket, tag: SocketTag, wait: boolean): Promise<void> {
    tag.gone = true; socket.setTag(tag);
    const now = this.now();
    if (!wait) { this.broadcast({ t: 'leave', id: tag.person.id }); await this.tidy(now); return; }
    const away = (await this.awayList()).filter(a => a.account !== tag.account);
    away.push({ account: tag.account, person: { ...tag.person, pose: 'stand' }, until: now + LIVE.awayMs });
    await this.store.put('away', away);
    await this.store.setAlarm(Math.min(...away.map(a => a.until)));
    this.broadcast({ t: 'away', id: tag.person.id, away: true });
  }
  // The alarm: people away too long leave; an empty room forgets its pets (the next visit starts a new walk).
  async alarm(): Promise<void> {
    const now = this.now(); const away = await this.awayList();
    const keep = away.filter(a => a.until > now);
    for (const a of away) if (a.until <= now) this.broadcast({ t: 'leave', id: a.person.id });
    await this.store.put('away', keep);
    if (keep.length) await this.store.setAlarm(Math.min(...keep.map(a => a.until)));
    await this.tidy(now);
  }
  private async tidy(now: number): Promise<void> {
    if (this.live().length) return;
    const away = (await this.awayList()).filter(a => a.until > now);
    if (away.length) return;
    this.meta = undefined; this.blocks = [];
    await this.store.delete('meta'); await this.store.delete('away');
  }
}

// The room's join request from the Worker: `X-Home-Join` carries the checked `JoinInfo` (URI-encoded JSON: handles are Thai).
export const JOIN_HEADER = 'X-Home-Join';
export function joinInfo(request: Request): JoinInfo | undefined {
  try {
    const j = JSON.parse(decodeURIComponent(request.headers.get(JOIN_HEADER) ?? '')) as Partial<JoinInfo>;
    if (typeof j.owner === 'string' && typeof j.account === 'string' && (j.role === 'owner' || j.role === 'guest') && typeof j.handle === 'string' && typeof j.hero === 'string') return j as JoinInfo;
  } catch { /* none */ }
  return;
}
