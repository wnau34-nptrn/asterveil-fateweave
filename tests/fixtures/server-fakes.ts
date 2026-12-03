import { ChatHost, handleChatRequest } from '../../src/server/chat';
import { handleBossRequest, sqlBossStore, WorldBossHost } from '../../src/server/world-boss';
import { readdirSync, readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { sequenceSeeds } from '../../src/core/command/seed-source';
import type { D1Like, D1Stmt } from '../../src/server/accounts';
import { handleAccountRequest, sqlStore, type DurableStateLike } from '../../src/server/account-object';
import { LIMITS, RateLimiter, type ApiDeps } from '../../src/server/api';
import { GameHost, type GameContext } from '../../src/server/game-host';
import { GAME_CONTEXT } from '../../src/server/worker';
import { currentActorId, resolveCommand } from '../../src/core/battle/engine';
import type { Command } from '../../src/core/battle/types';
import type { Game } from '../../src/core/save/expedition-save';
import { battleData, battleState } from '../../src/core/world/world';
import { HomeRoomHost, joinInfo, type RoomSocket, type RoomStore, type SocketTag } from '../../src/server/home-room';
import type { ServerMessage } from '../../src/core/world/home-live';
import type { HomeVisitView } from '../../src/core/world/home-visit';

// The P09-02b Worker and per-account Durable Object in Node: real SQLite (node:sqlite) stands in for D1 and the Durable
// Object's SQL storage. Shared by tests/server-api.test.ts and tests/server-client.test.ts.

export const VERSION = 'test-content-1';

export function fakeD1(): D1Like & { db: DatabaseSync } {
  const db = new DatabaseSync(':memory:');
  const dir = new URL('../../cloudflare/migrations/', import.meta.url);
  for (const f of readdirSync(dir).filter(n => n.endsWith('.sql')).sort()) db.exec(readFileSync(new URL(f, dir), 'utf8'));
  const stmt = (sql: string, values: unknown[] = []): D1Stmt => ({
    bind: (...v) => stmt(sql, v),
    first: async <T>() => (db.prepare(sql).get(...values as never[]) ?? null) as T | null,
    all: async <T>() => ({ results: db.prepare(sql).all(...values as never[]) as T[] }),
    run: async () => db.prepare(sql).run(...values as never[]),
  });
  return {
    db, prepare: sql => stmt(sql),
    batch: async (list) => {
      db.exec('BEGIN');
      try { for (const s of list) await s.run(); db.exec('COMMIT'); } catch (e) { db.exec('ROLLBACK'); throw e; }
      return [];
    },
  };
}
export function fakeDurableState(): DurableStateLike & { db: DatabaseSync } {
  const db = new DatabaseSync(':memory:');
  return {
    db,
    storage: {
      // Like the real API, exec runs the statement at once; the cursor only hands out the rows.
      sql: { exec: <T>(q: string, ...b: unknown[]) => { const rows = db.prepare(q).all(...b as never[]) as T[]; return { toArray: () => rows }; } },
      transactionSync: <T>(fn: () => T): T => {
        db.exec('BEGIN');
        try { const out = fn(); db.exec('COMMIT'); return out; } catch (e) { db.exec('ROLLBACK'); throw e; }
      },
    },
  };
}

// PET-HOME H5: a live room's server end in Node. `sent` holds what the room told this device; `listen` forwards it (the
// Playwright spec bridges it to the page's WebSocket). The tag goes through JSON like a hibernated attachment.
export class FakeRoomSocket implements RoomSocket {
  sent: ServerMessage[] = []; closedWith: { code: number; reason: string } | undefined;
  private t: string | null = null; private listener: ((text: string) => void) | undefined; private closer: ((code: number, reason: string) => void) | undefined;
  constructor(readonly room: FakeRoom) {}
  send(text: string): void { if (this.closedWith) throw new Error('closed'); this.sent.push(JSON.parse(text) as ServerMessage); this.listener?.(text); }
  close(code: number, reason: string): void { if (this.closedWith) return; this.closedWith = { code, reason }; this.closer?.(code, reason); }
  tag(): SocketTag | null { return this.t ? JSON.parse(this.t) as SocketTag : null; }
  setTag(tag: SocketTag): void { this.t = JSON.stringify(tag); }
  listen(onText: (text: string) => void, onClose: (code: number, reason: string) => void): void { for (const m of this.sent) onText(JSON.stringify(m)); this.listener = onText; this.closer = onClose; }
  // The device sends / goes away (1000 = left the home; anything else = the connection dropped).
  say(m: unknown): Promise<void> { return this.room.host.message(this, typeof m === 'string' ? m : JSON.stringify(m)); }
  async drop(code = 1006): Promise<void> { if (this.closedWith) return; this.closedWith = { code, reason: '' }; await this.room.host.closed(this, code); }
  last<T extends ServerMessage['t']>(t: T): Extract<ServerMessage, { t: T }> | undefined { return [...this.sent].reverse().find(m => m.t === t) as Extract<ServerMessage, { t: T }> | undefined; }
}
export interface FakeRoom { host: HomeRoomHost; sockets: FakeRoomSocket[]; store: Map<string, unknown>; alarmAt: { at?: number } }
function fakeRoom(s: Pick<Server, 'deps' | 'clock'>, ids: () => number, context: GameContext): FakeRoom {
  const store = new Map<string, unknown>(); const alarmAt: { at?: number } = {};
  const kv: RoomStore = {
    get: async <T>(k: string) => (store.has(k) ? JSON.parse(JSON.stringify(store.get(k))) as T : undefined),
    put: async (k, v) => { store.set(k, JSON.parse(JSON.stringify(v))); }, delete: async k => { store.delete(k); }, setAlarm: async at => { alarmAt.at = at; },
  };
  const room: FakeRoom = { host: undefined as unknown as HomeRoomHost, sockets: [], store, alarmAt };
  room.host = new HomeRoomHost(kv, () => room.sockets.filter(x => !x.closedWith), async owner => {
    const r = await s.deps.game(owner).fetch(new Request('https://game/home')); return r.ok ? await r.json() as HomeVisitView : null;
  }, context.home.home, () => s.clock.t, ids);
  return room;
}

export interface Server { rooms: Map<string, FakeRoom>; deps: ApiDeps; d1: ReturnType<typeof fakeD1>; objects: Map<string, { host: GameHost; state: ReturnType<typeof fakeDurableState>; limiter: RateLimiter }>; clock: { t: number }; boss: { host: WorldBossHost; up: boolean }; chat: { host: ChatHost; up: boolean; state: ReturnType<typeof fakeDurableState> } }
export function server(seeds: number[] = [11, 22, 33, 44, 55, 66, 77, 88, 99], contentVersion = VERSION, context: GameContext = GAME_CONTEXT): Server {
  const d1 = fakeD1(); const objects: Server['objects'] = new Map(); const clock = { t: 1_000_000 };
  const draw = sequenceSeeds(seeds);
  // P11-04: the shared World Boss object (SQLite like the real one); `up = false` makes it fail every request.
  const boss = { host: new WorldBossHost(sqlBossStore(fakeDurableState()), context.home.worldBoss, () => clock.t), up: true };
  // P11: the one chat object (SQLite like the real one); `up = false` makes it fail every request.
  const chatState = fakeDurableState();
  const chat = { host: new ChatHost(chatState, () => clock.t), up: true, state: chatState };
  const deps: ApiDeps = {
    chat: { fetch: (r: Request) => chat.up ? handleChatRequest(chat.host, r) : Promise.reject(new Error('down')) }, chatWrite: 'all',
    boss: { fetch: (r: Request) => boss.up ? handleBossRequest(boss.host, r) : Promise.reject(new Error('down')) },
    db: d1, contentVersion, allowedOrigins: ['https://wnau34-nptrn.github.io'], now: () => clock.t, limiter: new RateLimiter(),
    game(accountId) {
      let o = objects.get(accountId);
      if (!o) { const state = fakeDurableState(); o = { state, limiter: new RateLimiter(), host: new GameHost(sqlStore(state), context, () => draw.next(), contentVersion, () => clock.t) }; objects.set(accountId, o); }
      const { host, limiter } = o;
      // P09-02g: the object's own rate count, and the purge (the fake forgets the object, like deleteAll).
      return { fetch: (r: Request) => handleAccountRequest(host, r, { limiter, limits: LIMITS, now: () => clock.t, purge: async () => { objects.delete(accountId); } }) };
    },
  };
  // PET-HOME H5: one fake room per home; an accepted join answers 200 with the server end as `webSocket` (Node cannot make
  // a 101 response), which `handle` passes through untouched like the real upgrade.
  const rooms: Server['rooms'] = new Map(); let n = 0; const ids = () => ((n = (n * 1103515245 + 12345) >>> 0) / 2 ** 32);
  deps.petHome = true;
  deps.homeRoom = owner => ({
    fetch: async (r: Request) => {
      let room = rooms.get(owner); if (!room) { room = fakeRoom({ deps, clock }, ids, context); rooms.set(owner, room); }
      const info = joinInfo(r); if (!info) return Response.json({ error: 'not_found' }, { status: 404 });
      const socket = new FakeRoomSocket(room); room.sockets.push(socket);
      await room.host.join(socket, info);
      return Object.assign(new Response(null, { status: 200 }), { webSocket: socket });
    },
  });
  return { deps, d1, objects, clock, boss, chat, rooms };
}
// The room's alarm, when it is due on the fake clock.
export async function fireRoomAlarms(s: Server): Promise<void> {
  for (const room of s.rooms.values()) if (room.alarmAt.at !== undefined && room.alarmAt.at <= s.clock.t) { room.alarmAt.at = undefined; await room.host.alarm(); }
}

// P09-02f: the owner makes an account an admin with a D1 row (`wrangler d1 execute`); tests do the same.
export const grantAdmin = (s: Server, accountId: string): void => { s.d1.db.prepare('INSERT INTO admins (account_id, granted_at) VALUES (?, ?)').run(accountId, s.clock.t); };

export const storedGame = (s: Server, accountId: string): Game | null => s.objects.get(accountId)!.host['store'].load()?.game ?? null;

// Plain attacks on the first legal foe until the battle ends (enough for the prologue).
export function battleTurns(g: Game): Command[] {
  const data = battleData(g.run!, GAME_CONTEXT.home, GAME_CONTEXT.lookup)!; let st = battleState(g.run!, GAME_CONTEXT.home, GAME_CONTEXT.lookup)!;
  for (let n = 0; n < 400 && st.outcome === 'active'; n++) {
    const heroId = currentActorId(st)!; let done = false;
    for (const e of st.enemies) {
      try { st = resolveCommand(st, data, { beat: st.beat, heroId, action: 'attack', targetId: e.id }, true).state; done = true; break; } catch { /* next */ }
    }
    if (!done) throw new Error('no legal turn');
  }
  return st.commands;
}
