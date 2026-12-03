import { encounterById } from '../content/encounters/catalog';
import { chapterOne } from '../content/world/chapter1';
import { MAPS } from '../content/world/maps';
import type { D1Like } from './accounts';
import { handleAccountRequest, serverSeed, sqlStore, type DurableStateLike } from './account-object';
import { handle, LIMITS } from './api';
import { purgeDue } from './deletion';
import { durableGate, handleLimitRequest, RateLimiter } from './rate-limit';
import { GameHost, type GameContext } from './game-host';
import { GOOGLE_JWKS_URL, googleVerifier, type GoogleVerifier } from './google';
import { ChatHost, handleChatRequest } from './chat';
import type { ChatWrite } from './api';
import { handleBossRequest, sqlBossStore, WorldBossHost } from './world-boss';
import { HomeRoomHost, joinInfo, type RoomSocket, type SocketTag } from './home-room';
import { LIVE_PROTOCOL, PING, PONG, REFUSAL_CLOSE } from '../core/world/home-live';
import type { HomeVisitView } from '../core/world/home-visit';
import { roomRefusal } from './api';

// P09-02b Cloudflare entry (bundled by Wrangler from cloudflare/wrangler.json): the Worker and the per-account
// Durable Object class `GameAccount` (SQLite storage). Bindings and vars are declared in wrangler.json.

interface DurableObjectNamespaceLike {
  idFromName(name: string): unknown;
  get(id: unknown): { fetch(request: Request): Promise<Response> };
}
export interface Env {
  DB: D1Like; GAME: DurableObjectNamespaceLike; LIMIT?: DurableObjectNamespaceLike; WORLD_BOSS?: DurableObjectNamespaceLike; CHAT?: DurableObjectNamespaceLike; CHAT_WRITE?: string; FRIENDS?: string;
  HOME_ROOM?: DurableObjectNamespaceLike; PET_HOME?: string;
  CONTENT_VERSION?: string; ALLOWED_ORIGINS?: string; GOOGLE_CLIENT_ID?: string; LEGACY_IMPORT?: string; LEGACY_IMPORT_UNTIL?: string; CONTENT_PREVIOUS?: string; CONTENT_PREVIOUS_UNTIL?: string;
}
interface ExecutionContextLike { waitUntil(promise: Promise<unknown>): void }

// D11 / P09-02g: importing local saves is open until the owner closes it (`LEGACY_IMPORT` = closed) or, when
// `LEGACY_IMPORT_UNTIL` holds an ISO date-time, until that moment (docs/design/p09/SAFETY_P09_02G_TH.md §4).
export function legacyImportOpen(env: Pick<Env, 'LEGACY_IMPORT' | 'LEGACY_IMPORT_UNTIL'>, now: number): boolean {
  if (env.LEGACY_IMPORT?.trim() === 'closed') return false;
  const until = env.LEGACY_IMPORT_UNTIL?.trim();
  if (!until) return true;
  const at = Date.parse(until);
  return Number.isFinite(at) ? now < at : false;
}

// The same content the game shell runs (`ui/game-shell.ts`).
export const GAME_CONTEXT: GameContext = { home: chapterOne, maps: MAPS, lookup: encounterById };
const contentVersion = (env: Env) => env.CONTENT_VERSION?.trim() ?? '';
// Deploy grace: `CONTENT_PREVIOUS` (comma list of earlier 16-hex content versions, at most 3) is taken until the ISO
// date-time in `CONTENT_PREVIOUS_UNTIL`. Both are written by the deploy workflow (scripts/content-grace.mjs); anything
// malformed means no grace.
export function contentGrace(env: Pick<Env, 'CONTENT_PREVIOUS' | 'CONTENT_PREVIOUS_UNTIL'>): { previousVersions: string[]; previousUntil: number } | undefined {
  const list = (env.CONTENT_PREVIOUS ?? '').split(',').map(v => v.trim()).filter(Boolean);
  const until = Date.parse(env.CONTENT_PREVIOUS_UNTIL?.trim() ?? '');
  if (!list.length || list.length > 3 || !list.every(v => /^[0-9a-f]{16}$/.test(v)) || !Number.isFinite(until)) return undefined;
  return { previousVersions: list, previousUntil: until };
}
const limiter = new RateLimiter();
// One verifier per isolate keeps Google's keys cached between requests.
let google: { clientId: string; verify: GoogleVerifier } | undefined;
function googleFor(env: Env): GoogleVerifier | undefined {
  const clientId = env.GOOGLE_CLIENT_ID?.trim() ?? '';
  if (!clientId) return undefined;
  if (google?.clientId !== clientId) google = { clientId, verify: googleVerifier(clientId, () => fetch(GOOGLE_JWKS_URL)) };
  return google.verify;
}

export class GameAccount {
  private readonly host: GameHost;
  private readonly limiter = new RateLimiter(16);
  private purged = false;
  constructor(private readonly state: DurableStateLike, env: Env) {
    this.host = new GameHost(sqlStore(state), GAME_CONTEXT, serverSeed, contentVersion(env));
  }
  fetch(request: Request): Promise<Response> {
    if (this.purged) return Promise.resolve(Response.json({ purged: true }, { status: new URL(request.url).pathname === '/purge' ? 200 : 410 }));
    return handleAccountRequest(this.host, request, {
      limiter: this.limiter, limits: LIMITS,
      purge: async () => { await this.state.storage.deleteAll?.(); this.purged = true; },
    });
  }
}

// P09-02g: one object per rate-limit key (an IP network or an account and route), so the count holds across isolates.
export class RateLimit {
  private readonly limiter = new RateLimiter(4);
  fetch(request: Request): Promise<Response> { return handleLimitRequest(this.limiter, request, Date.now()); }
}

// P11-04: the one World Boss object (name `world-boss`): each week's shared HP and the hits taken (world-boss.ts).
export class WorldBoss {
  private readonly host: WorldBossHost;
  constructor(state: DurableStateLike) { this.host = new WorldBossHost(sqlBossStore(state), chapterOne.worldBoss); }
  fetch(request: Request): Promise<Response> { return handleBossRequest(this.host, request); }
}

// P11 chat: one object (name `chat`) for the world channel's messages, reports and mutes (chat.ts).
export class Chat {
  private readonly host: ChatHost;
  constructor(state: DurableStateLike) { this.host = new ChatHost(state); }
  fetch(request: Request): Promise<Response> { return handleChatRequest(this.host, request); }
}
// PET-HOME H5: one live room per home (name = the owner's account id), on the WebSocket Hibernation API. The socket's
// person is its attachment; away people, the layout and the pets' seed are in the object's storage (home-room.ts).
interface HibernatingSocket { send(text: string): void; close(code?: number, reason?: string): void; accept?(): void; serializeAttachment(v: unknown): void; deserializeAttachment(): unknown }
interface RoomState {
  acceptWebSocket(ws: HibernatingSocket): void; getWebSockets(): HibernatingSocket[]; setWebSocketAutoResponse?(pair: unknown): void;
  storage: { get<T>(key: string): Promise<T | undefined>; put(key: string, value: unknown): Promise<void>; delete(key: string): Promise<boolean>; setAlarm(at: number): Promise<void> };
}
declare const WebSocketPair: { new(): { 0: HibernatingSocket; 1: HibernatingSocket } };
declare const WebSocketRequestResponsePair: { new(request: string, response: string): unknown };
const roomSocket = (ws: HibernatingSocket): RoomSocket => ({
  send: t => ws.send(t), close: (c, r) => ws.close(c, r),
  tag: () => (ws.deserializeAttachment() as SocketTag | null) ?? null, setTag: tag => ws.serializeAttachment(tag),
});
export class HomeRoom {
  private readonly host: HomeRoomHost;
  constructor(private readonly state: RoomState, env: Env) {
    this.host = new HomeRoomHost(
      { get: k => state.storage.get(k), put: (k, v) => state.storage.put(k, v), delete: async k => { await state.storage.delete(k); }, setAlarm: at => state.storage.setAlarm(at) },
      () => state.getWebSockets().map(roomSocket),
      async owner => { const r = await env.GAME.get(env.GAME.idFromName(owner)).fetch(new Request('https://game/home')); return r.ok ? await r.json() as HomeVisitView : null; },
      chapterOne.home, () => Date.now(), () => crypto.getRandomValues(new Uint32Array(1))[0]! / 2 ** 32);
    // Keep-alive pings are answered without waking the object (they do not count against the message pace).
    state.setWebSocketAutoResponse?.(new WebSocketRequestResponsePair(PING, PONG));
  }
  async fetch(request: Request): Promise<Response> {
    const info = joinInfo(request);
    if (!info || request.headers.get('Upgrade') !== 'websocket') return Response.json({ error: 'not_found' }, { status: 404 });
    const pair = new WebSocketPair(); const server = pair[1];
    this.state.acceptWebSocket(server);
    await this.host.join(roomSocket(server), info);
    return new Response(null, { status: 101, webSocket: pair[0], headers: { 'Sec-WebSocket-Protocol': LIVE_PROTOCOL } } as ResponseInit);
  }
  webSocketMessage(ws: HibernatingSocket, message: string | ArrayBuffer): Promise<void> {
    return typeof message === 'string' ? this.host.message(roomSocket(ws), message) : Promise.resolve();
  }
  webSocketClose(ws: HibernatingSocket, code: number): Promise<void> { return this.host.closed(roomSocket(ws), code); }
  webSocketError(ws: HibernatingSocket): Promise<void> { return this.host.closed(roomSocket(ws), 1006); }
  alarm(): Promise<void> { return this.host.alarm(); }
}
// The browser never sees why an upgrade was refused (only that it failed), so a refusal is a socket that says why.
async function refusedSocket(answer: Response): Promise<Response> {
  let code: string | undefined; try { code = (await answer.clone().json() as { error?: string }).error; } catch { /* none */ }
  const reason = roomRefusal(answer.status, code);
  const pair = new WebSocketPair(); const server = pair[1];
  server.accept?.(); server.send(JSON.stringify({ t: 'refused', reason })); server.close(REFUSAL_CLOSE[reason], reason);
  return new Response(null, { status: 101, webSocket: pair[0], headers: { 'Sec-WebSocket-Protocol': LIVE_PROTOCOL } } as ResponseInit);
}
export const petHomeOn = (raw: string | undefined): boolean => raw?.trim() === 'on';

const chatObject = (env: Env) => env.CHAT?.get(env.CHAT.idFromName('chat'));
// OD-56: friends and private chat are on unless `FRIENDS` is `off` (a Worker variable, no code deploy needed).
export const friendsOn = (raw: string | undefined): boolean => raw?.trim() !== 'off';
export const chatWrite = (raw: string | undefined): ChatWrite => { const v = raw?.trim(); return v === 'linked' || v === 'off' ? v : 'all'; };

// The account's chat messages go first (P11), then its game object; a failure of either is retried next hour.
async function purgeGame(env: Env, accountId: string): Promise<boolean> {
  const chat = chatObject(env);
  if (chat) {
    const c = await chat.fetch(new Request('https://chat/purge', { method: 'POST', body: JSON.stringify({ account: accountId }), headers: { 'Content-Type': 'application/json' } }));
    if (c.status !== 200) return false;
  }
  const r = await env.GAME.get(env.GAME.idFromName(accountId)).fetch(new Request('https://game/purge', { method: 'POST' }));
  return r.status === 200;
}

function apiFetch(request: Request, env: Env, ctx?: ExecutionContextLike): Promise<Response> {
  const verify = googleFor(env);
  return handle(request, {
    db: env.DB,
    game: accountId => env.GAME.get(env.GAME.idFromName(accountId)),
    contentVersion: contentVersion(env),
    ...contentGrace(env),
    allowedOrigins: (env.ALLOWED_ORIGINS ?? '').split(',').map(s => s.trim()).filter(Boolean),
    now: () => Date.now(),
    limiter,
    ...(env.LIMIT ? { gate: durableGate(env.LIMIT) } : {}),
    ...(env.WORLD_BOSS ? { boss: env.WORLD_BOSS.get(env.WORLD_BOSS.idFromName('world-boss')) } : {}),
    ...(env.CHAT ? { chat: chatObject(env)!, chatWrite: chatWrite(env.CHAT_WRITE) } : {}),
    friends: friendsOn(env.FRIENDS),
    petHome: petHomeOn(env.PET_HOME),
    ...(env.HOME_ROOM ? { homeRoom: (owner: string) => env.HOME_ROOM!.get(env.HOME_ROOM!.idFromName(owner)) } : {}),
    legacyImport: legacyImportOpen(env, Date.now()),
    ...(ctx ? { defer: (work: Promise<unknown>) => ctx.waitUntil(work) } : {}),
    ...(verify ? { google: verify } : {}),
  });
}

export default {
  async fetch(request: Request, env: Env, ctx?: ExecutionContextLike): Promise<Response> {
    const answer = await apiFetch(request, env, ctx);
    const upgrade = (request.headers.get('Upgrade') ?? '').toLowerCase() === 'websocket' && new URL(request.url).pathname === '/v1/home/room';
    return upgrade && answer.status !== 101 ? refusedSocket(answer) : answer;
  },
  // P09-02g: the hourly Cron removes accounts whose deletion grace period has passed.
  scheduled(_event: unknown, env: Env, ctx: ExecutionContextLike): void {
    ctx.waitUntil(purgeDue(env.DB, id => purgeGame(env, id), Date.now()).then(r => { if (r.due) console.log(JSON.stringify({ purge: r })); }));
  },
};
