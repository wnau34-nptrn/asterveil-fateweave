import { BEARER_PROTOCOL, LIVE_PROTOCOL } from '../core/world/home-live';
import type { ClientGame } from '../core/command/client-view';
import type { CommandReply, CommandRequest } from '../core/command/command-envelope';
import type { GameCommand } from '../core/command/game-command';
import type { StoragePort } from '../core/save/expedition-save';
import type { AdminOverview } from '../server/admin';

// P09-02c: the game's connection to the development API (docs/design/p09/SERVER_P09_02B_TH.md §3). It keeps the guest
// token, this page's session id (D12: one session plays an account at a time) and the account's last sequence number,
// and sends one command at a time as `{ requestId, seq, command }`. A request that got no answer is sent again with the
// same requestId and seq, so the server either runs it once or hands back the answer it already stored. The server
// decides every outcome (owner D10 = ค); the device only ever receives seed-free views. Off unless switched on
// (`serverSwitch`); local play is the default.

export const CONTENT_HEADER = 'X-Fateweave-Content';
export const SESSION_HEADER = 'X-Fateweave-Session';
// `clock` (P09 ledger): the server's game day, when the next starts and its time (ms); missing from older servers.
export interface ServerClock { day: number; next: number; now: number }
export interface ServerState { lastSeq: number; view: ClientGame | null; clock?: ServerClock }
// Commands whose calendar day the server stamps itself (P09 ledger); the device leaves its own day out.
const DATED_KINDS: ReadonlySet<string> = new Set(['sweep', 'claimBoard', 'worldBoss', 'claimWorldBoss', 'depart', 'syncHireBoard']);
// `deleting` (P09-02g): the account waits for deletion; the game refuses until the player cancels in the account panel.
export type ServerFailure = 'content_version' | 'unauthorized' | 'network' | 'server' | 'deleting';
export type ServerOutcome =
  // The command used its sequence number: applied (new view + events) or refused by the rules (nothing changed).
  | { kind: 'reply'; reply: CommandReply }
  // The command did not run because this device was behind (409 stale/gap): here is the server's current state.
  | { kind: 'resynced'; state: ServerState }
  // Another session entered the account (423): nothing runs here until this one enters again.
  | { kind: 'otherDevice' }
  // No definitive answer; `retry()` sends the same request again.
  | { kind: 'failed'; reason: ServerFailure };
// P09-02d account (owner D1): Google link/sign-in and one-time recovery codes.
export interface AccountInfo { accountId: string; status: 'guest' | 'linked' | 'deleting' | 'suspended'; google: boolean; recoveryCodeAt: number | null; deleteAfter?: number | null; admin?: boolean }
// `refused`: the server answered with a definite no (`identity_in_use`, `already_linked`, `not_linked`, `invalid_code`,
// `google_token`, `google_unset`, `rate_limited`, …); `failed`: no definite answer.
export type AccountOutcome<T> = { kind: 'ok'; value: T } | { kind: 'refused'; error: string } | { kind: 'failed'; reason: ServerFailure };
// P09-02e (owner D11): importing this device's local save once. `refused` carries the server's reason (`has_game`,
// `already_imported`, `fingerprint_used`, `replay_failed`, `import_closed`, `too_large`, an envelope issue, …).
export type ImportOutcome = { kind: 'imported'; state: ServerState; from: number } | { kind: 'refused'; error: string } | { kind: 'otherDevice' } | { kind: 'failed'; reason: ServerFailure };
export type EnterOutcome = { kind: 'state'; state: ServerState } | { kind: 'otherDevice' } | { kind: 'failed'; reason: ServerFailure };

export interface ServerPort {
  fetch(url: string, init: RequestInit): Promise<Response>;
  sleep(ms: number): Promise<void>;
  randomHex(bytes: number): string;
  now?(): number;
  // PET-HOME H5: opens a WebSocket (absent: no live rooms on this port).
  socket?(url: string, protocols: string[]): WebSocket;
}
export const browserServerPort = (): ServerPort => ({
  fetch: (url, init) => fetch(url, init),
  socket: (url, protocols) => new WebSocket(url, protocols),
  sleep: ms => new Promise(resolve => setTimeout(resolve, ms)),
  randomHex: bytes => Array.from(crypto.getRandomValues(new Uint8Array(bytes)), b => b.toString(16).padStart(2, '0')).join(''),
});

// R11 (draft numbers): a request the player waits for is sent at most 3 times (backoff 0.4 s, 0.8 s), each with a 7 s
// timeout, so a dead connection shows the "cannot connect" card after ~23 s instead of ~80 s. Every attempt carries the
// same requestId/seq, so the server never runs it twice. The slow import upload keeps the older, longer limits.
export const SEND_ATTEMPTS = 3;
export const ATTEMPT_TIMEOUT_MS = 7_000;
export const LONG_SEND_ATTEMPTS = 5;
export const LONG_TIMEOUT_MS = 15_000;
const TIMEOUT_MS = LONG_TIMEOUT_MS; // fire-and-forget reports and chat polls
const TOKEN_KEY = 'fateweave-server-token:';
// P09-03 rotation: the next credential is stored before it is sent (so a lost answer never strands the device), and the
// time of the last rotation decides when the next one is due.
const NEXT_KEY = 'fateweave-server-token-next:';
const AT_KEY = 'fateweave-server-token-at:';
export const ROTATE_EVERY_MS = 24 * 60 * 60 * 1000;
// P09-03 device error reports (fixed vocabulary, see src/server/telemetry.ts); each code/place once per page load.
export type ReportCode = 'js_error' | 'promise_error' | 'network' | 'server' | 'content_version' | 'other_device' | 'deleting' | 'unauthorized';
export type ReportPlace = 'title' | 'commander' | 'lobby' | 'world' | 'battle' | 'account' | 'unknown';
export type FeedbackCategory = 'bug' | 'balance' | 'idea' | 'other';
export interface FeedbackRow { id: number; accountId: string; category: string; text: string; place: string; contentVersion: string; at: number }
// P11-04: `GET /v1/worldboss`.
export interface SharedBoss { week: number; hp: number; left: number; accounts: number }
// P11-05: every bar of the week (`boss`: a trio boss or `warden`); `current`/`last` stay the warden's bar.
export interface SharedBar extends SharedBoss { boss: 'warden' | 'kragmor' | 'valdrakk' | 'morvane'; attempts: number }
export interface WorldBossStatus { week: number; current: SharedBoss | null; last: SharedBoss | null; bars?: SharedBar[]; lastBars?: SharedBar[] }
// World Boss leaderboard (owner 2026-11-28): `GET /v1/worldboss/board?boss=&last=1`; handles only, `you` = this account.
export type WbBoardBoss = 'all' | SharedBar['boss'];
// `team`: camp level and fielded heroes (id, stars) of the camp's best attempt (none for attempts before 2026-11-28).
export interface WbBoardRow { rank: number; handle: string; total: number; attempts: number; best: number; you: boolean; team?: { level: number; heroes: [string, number][] } }
export interface WbBoard { week: number; boss: WbBoardBoss; players: number; rows: WbBoardRow[]; you: { rank: number; total: number; attempts: number; best: number } | null }
// P11 chat (docs/design/CHAT_P11_TH.md).
export interface ChatMessage { id: number; handle: string; text: string; at: number; mine: boolean }
export interface ChatRead { messages: ChatMessage[]; hidden: number[]; last: number; muted: number | null; write: string | null }
export type ChatReportReason = 'abuse' | 'spam' | 'personal' | 'other';
export interface ChatContextLine { account: string; handle: string; text: string; at: number }
export interface ChatAdminRow { id: number; account: string; handle: string; text: string; at: number; hidden: string | null; reports: number; reasons: string[]; channel?: 'world' | 'dm'; context?: ChatContextLine[] }
// OD-56 friends: the device sees handles and opaque refs only.
export interface FriendEntry { ref: string; handle: string; at: number }
export interface FriendRow { ref: string; handle: string; since: number; unread: number }
export interface FriendsView { code: string; friends: FriendRow[]; incoming: FriendEntry[]; outgoing: FriendEntry[]; blocked: FriendEntry[]; unread: number; limits: { maxFriends: number; maxOutgoing: number } }
export type FriendAction = 'respond' | 'cancel' | 'remove' | 'block' | 'unblock';
// PET-HOME H4: a friend's home (checked again on the device with `parseHomeVisit`) and the guestbook.
export interface HomeVisitAnswer { handle: string; home: unknown }
export interface GuestbookEntry { id: number; handle: string; body: string; at: number; mine: boolean }
export interface GuestbookView { entries: GuestbookEntry[]; owner: boolean }
export interface ChatAdmin { rows: ChatAdminRow[]; mutes: { account: string; until: number }[] }
export interface TelemetryRow { day: string; kind: string; key: string; count: number }
export type { AdminOverview };
const SERVER_KEY = 'fateweave-server';

// The switch: `?server=<https url>` turns server play on and remembers the address; `?server=off` turns it off again
// (remembered too, also over a build preset).
// A build may preset an address with VITE_FATEWEAVE_API. Only https (or http on localhost) is accepted.
export function serverSwitch(search: string, storage: StoragePort | undefined, preset = ''): string | undefined {
  const asked = new URLSearchParams(search).get('server');
  if (asked === 'off' || asked === 'local') { try { storage?.setItem(SERVER_KEY, 'off'); } catch { /* not remembered */ } return undefined; }
  const valid = (raw: string | null | undefined) => {
    if (!raw) return undefined;
    try {
      const url = new URL(raw);
      const local = url.hostname === 'localhost' || url.hostname === '127.0.0.1';
      return url.protocol === 'https:' || (local && url.protocol === 'http:') ? url.origin : undefined;
    } catch { return undefined; }
  };
  const chosen = valid(asked);
  if (chosen) { try { storage?.setItem(SERVER_KEY, chosen); } catch { /* not remembered */ } return chosen; }
  let saved: string | null = null;
  try { saved = storage?.getItem(SERVER_KEY) ?? null; } catch { /* unreadable */ }
  return saved === 'off' ? undefined : valid(saved) ?? valid(preset);
}

export class ServerClient {
  private lastSeq = 0;
  // A request sent but not yet answered for sure; `retry()` sends it again unchanged.
  private pending: CommandRequest | undefined;
  readonly session: string;
  constructor(readonly base: string, private readonly contentVersion: string, private readonly storage: StoragePort | undefined,
    private readonly port: ServerPort = browserServerPort()) {
    this.session = port.randomHex(16);
  }
  get waitingRetry(): boolean { return this.pending !== undefined; }
  // P09 ledger: the last clock the server sent and this device's time when it arrived.
  private clock: { at: number; server: ServerClock } | undefined;
  private noteClock(clock: ServerClock | undefined): void { if (clock && Number.isInteger(clock.day)) this.clock = { at: this.now(), server: clock }; }
  // The server's game day as of now (moved on locally once the server's next day has started), for what the screens
  // show; the server stamps the real day on each command. Undefined until the server has answered once.
  get day(): number | undefined {
    if (!this.clock) return undefined;
    const { at, server } = this.clock;
    const afterReset = server.now + (this.now() - at) - server.next;
    return afterReset < 0 ? server.day : server.day + 1 + Math.floor(afterReset / 86_400_000);
  }

  private token(): string | null { return this.read(TOKEN_KEY); }
  private read(key: string): string | null { try { return this.storage?.getItem(key + this.base) ?? null; } catch { return null; } }
  private write(key: string, value: string): boolean { try { if (!this.storage) return false; this.storage.setItem(key + this.base, value); return true; } catch { return false; } }
  private drop(key: string): void { try { this.storage?.removeItem?.(key + this.base); } catch { /* ignore */ } }
  private now(): number { return this.port.now?.() ?? Date.now(); }
  // This device's credential from now on (after a new guest, a sign-in, a recovery or a rotation).
  private keep(token: string): void {
    this.write(TOKEN_KEY, token); this.write(AT_KEY, String(this.now())); this.drop(NEXT_KEY);
    this.memoryToken = token;
  }
  private forget(): void { this.drop(TOKEN_KEY); this.drop(NEXT_KEY); this.drop(AT_KEY); this.memoryToken = null; }

  // P09-03: replaces the credential's secret about once a day. The server keeps the old one working for a few minutes,
  // so a lost answer is simply sent again with the stored next credential. Without storage nothing rotates (the
  // credential ends with the page anyway). Failures leave the current credential in use.
  private async freshen(token: string): Promise<string> {
    if (!this.storage) return token;
    const device = token.split('.')[0]!;
    let next = this.read(NEXT_KEY);
    if (!next && this.now() - Number(this.read(AT_KEY) ?? '0') < ROTATE_EVERY_MS) return token;
    if (!next || next.split('.')[0] !== device) {
      next = `${device}.${this.port.randomHex(32)}`;
      if (!this.write(NEXT_KEY, next)) return token;
    }
    const r = await this.request('/v1/token/rotate', { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ token: next }) });
    if (r?.status === 200) { this.keep(next); return next; }
    if (r?.status === 400 || r?.status === 409) this.drop(NEXT_KEY);
    return token;
  }
  private headers(token: string, json: boolean): Record<string, string> {
    return { Authorization: `Bearer ${token}`, [CONTENT_HEADER]: this.contentVersion, [SESSION_HEADER]: this.session, ...(json ? { 'Content-Type': 'application/json' } : {}) };
  }

  // R11: called once an attempt got no usable answer and another attempt follows (the page shows "reconnecting…").
  onReconnecting?: () => void;
  // One request with retries on no answer, 5xx and 429. Returns the final response, or null when none came.
  private async request(path: string, init: RequestInit, attempts = SEND_ATTEMPTS, timeoutMs = ATTEMPT_TIMEOUT_MS): Promise<Response | null> {
    let last: Response | null = null;
    for (let attempt = 0; attempt < attempts; attempt++) {
      if (attempt > 0) {
        try { this.onReconnecting?.(); } catch { /* presentation only */ }
        const after = Number(last?.headers.get('Retry-After') ?? '');
        await this.port.sleep(Number.isFinite(after) && after > 0 ? Math.min(after, 5) * 1000 : 400 * 2 ** (attempt - 1));
      }
      try {
        last = await this.port.fetch(this.base + path, { ...init, signal: AbortSignal.timeout(timeoutMs) });
        if (last.status < 500 && last.status !== 429) return last;
      } catch { last = null; }
    }
    return last;
  }

  private async newGuest(): Promise<string | ServerFailure> {
    const r = await this.request('/v1/guest', { method: 'POST' });
    if (!r) return 'network';
    if (r.status !== 201) return 'server';
    const { token } = await r.json() as { token: string };
    this.keep(token);
    return token;
  }
  private memoryToken: string | null = null;

  private static failure(r: Response | null): ServerFailure {
    if (!r) return 'network';
    if (r.status === 401) return 'unauthorized';
    if (r.status === 409) return 'content_version';
    // Game routes answer 403 only for an account that waits for deletion (`account_deleting`).
    if (r.status === 403) return 'deleting';
    return 'server';
  }

  // Entering the game on this page: make a guest account the first time, then take the account over (D12) and read it.
  async enter(): Promise<EnterOutcome> {
    let token = this.memoryToken ?? this.token();
    let madeGuest = false, triedNext = false;
    for (let tries = 0; tries < 3; tries++) {
      if (!token) { const made = await this.newGuest(); if (made === 'network' || made === 'server') return { kind: 'failed', reason: made }; token = made; madeGuest = true; }
      else token = await this.freshen(token);
      const r = await this.request('/v1/session', { method: 'POST', headers: this.headers(token, false) });
      if (r?.status === 401) {
        // P09-03: a rotation went through but its answer was lost (and the old secret has expired): the stored next
        // credential is the current one.
        const next = this.read(NEXT_KEY);
        if (next && next !== token && !triedNext) { triedNext = true; this.keep(next); token = next; continue; }
        // A development token the server no longer knows (its database was reset): start a new guest account once.
        if (!madeGuest) { this.forget(); token = null; continue; }
      }
      if (r?.status === 423) return { kind: 'otherDevice' };
      if (!r || r.status !== 200) return { kind: 'failed', reason: ServerClient.failure(r) };
      const state = await r.json() as ServerState;
      this.lastSeq = state.lastSeq; this.pending = undefined; this.noteClock(state.clock);
      return { kind: 'state', state };
    }
    return { kind: 'failed', reason: 'unauthorized' };
  }

  // The server's current state for this session (after a 409, or to check on a lost answer).
  async state(): Promise<EnterOutcome> {
    const token = this.memoryToken ?? this.token();
    if (!token) return { kind: 'failed', reason: 'unauthorized' };
    const r = await this.request('/v1/state', { method: 'GET', headers: this.headers(token, false) });
    if (r?.status === 423) return { kind: 'otherDevice' };
    if (!r || r.status !== 200) return { kind: 'failed', reason: ServerClient.failure(r) };
    const state = await r.json() as ServerState;
    this.lastSeq = state.lastSeq; this.noteClock(state.clock);
    return { kind: 'state', state };
  }

  // P11-04: the World Boss's shared HP this week and last (`null` when that week has no record or the server has none).
  async worldBoss(): Promise<WorldBossStatus | null> {
    const token = this.memoryToken ?? this.token();
    if (!token) return null;
    const r = await this.request('/v1/worldboss', { method: 'GET', headers: this.headers(token, false) });
    return r?.status === 200 ? await r.json() as WorldBossStatus : null;
  }
  // The week's leaderboard (`null`: offline or the server has none).
  async worldBossBoard(boss: WbBoardBoss, last: boolean): Promise<WbBoard | null> {
    const token = this.memoryToken ?? this.token();
    if (!token) return null;
    const r = await this.request(`/v1/worldboss/board?boss=${boss}${last ? '&last=1' : ''}`, { method: 'GET', headers: this.headers(token, false) });
    return r?.status === 200 ? await r.json() as WbBoard : null;
  }

  // ---- P09-02d account ----
  private async accountCall<T>(path: string, init: RequestInit, ok: number, read: (body: unknown) => T): Promise<AccountOutcome<T>> {
    const r = await this.request(path, init);
    if (!r) return { kind: 'failed', reason: 'network' };
    const body: unknown = await r.json().catch(() => ({}));
    if (r.status === ok) return { kind: 'ok', value: read(body) };
    if (r.status === 401 && !(body as { error?: string }).error?.startsWith('google')) return { kind: 'failed', reason: 'unauthorized' };
    if (r.status >= 500 && (body as { error?: string }).error !== 'google_unset') return { kind: 'failed', reason: 'server' };
    return { kind: 'refused', error: (body as { error?: string }).error ?? `http_${r.status}` };
  }
  private bearer(json: boolean): Record<string, string> | null {
    const token = this.memoryToken ?? this.token();
    return token ? { Authorization: `Bearer ${token}`, ...(json ? { 'Content-Type': 'application/json' } : {}) } : null;
  }
  async account(): Promise<AccountOutcome<AccountInfo>> {
    const headers = this.bearer(false);
    if (!headers) return { kind: 'failed', reason: 'unauthorized' };
    return this.accountCall('/v1/account', { method: 'GET', headers }, 200, b => b as AccountInfo);
  }
  // Links Google to the account this device plays. `identity_in_use`: that Google account already has another game
  // account (never merged; `signIn` switches this device to it).
  async link(idToken: string): Promise<AccountOutcome<AccountInfo>> {
    const headers = this.bearer(true);
    if (!headers) return { kind: 'failed', reason: 'unauthorized' };
    return this.accountCall('/v1/link', { method: 'POST', headers, body: JSON.stringify({ idToken }) }, 200, b => b as AccountInfo);
  }
  // P09-02g: asks the server to delete this account after the grace period (the panel asks the player to confirm first);
  // answers the account with `status: 'deleting'` and `deleteAfter`. Cancel brings it back (`not_deleting`, `too_late`).
  async deleteAccount(): Promise<AccountOutcome<AccountInfo>> {
    const headers = this.bearer(true);
    if (!headers) return { kind: 'failed', reason: 'unauthorized' };
    return this.accountCall('/v1/account/delete', { method: 'POST', headers, body: JSON.stringify({ confirm: 'delete' }) }, 200, b => b as AccountInfo);
  }
  async cancelDeletion(): Promise<AccountOutcome<AccountInfo>> {
    const headers = this.bearer(false);
    if (!headers) return { kind: 'failed', reason: 'unauthorized' };
    return this.accountCall('/v1/account/cancel', { method: 'POST', headers }, 200, b => b as AccountInfo);
  }
  // ---- P09-03 reports, feedback and the admin views ----
  private reported = new Set<string>();
  // Fire and forget: one request, no retries, and each code/place at most once per page load.
  report(code: ReportCode, place: ReportPlace): void {
    const token = this.memoryToken ?? this.token();
    const id = `${code}:${place}`;
    if (!token || this.reported.has(id) || this.reported.size >= 20) return;
    this.reported.add(id);
    void this.port.fetch(this.base + '/v1/telemetry', { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ events: [{ code, place }] }), keepalive: true, signal: AbortSignal.timeout(TIMEOUT_MS) }).catch(() => undefined);
  }
  async feedback(category: FeedbackCategory, text: string, place: ReportPlace): Promise<AccountOutcome<number>> {
    const headers = this.bearer(true);
    if (!headers) return { kind: 'failed', reason: 'unauthorized' };
    return this.accountCall('/v1/feedback', { method: 'POST', headers, body: JSON.stringify({ category, text, place }) }, 201, b => (b as { id: number }).id);
  }
  async adminFeedback(before?: number): Promise<AccountOutcome<FeedbackRow[]>> {
    const headers = this.bearer(false);
    if (!headers) return { kind: 'failed', reason: 'unauthorized' };
    return this.accountCall(`/v1/admin/feedback?limit=30${before ? `&before=${before}` : ''}`, { method: 'GET', headers }, 200, b => (b as { rows: FeedbackRow[] }).rows);
  }
  async adminTelemetry(days = 14): Promise<AccountOutcome<TelemetryRow[]>> {
    const headers = this.bearer(false);
    if (!headers) return { kind: 'failed', reason: 'unauthorized' };
    return this.accountCall(`/v1/admin/telemetry?days=${days}`, { method: 'GET', headers }, 200, b => (b as { rows: TelemetryRow[] }).rows);
  }
  // GM dashboard (owner 2026-12-05): players, server switches, feedback totals, latest admin actions (`src/server/admin.ts`).
  async adminOverview(): Promise<AccountOutcome<AdminOverview>> {
    const headers = this.bearer(false);
    if (!headers) return { kind: 'failed', reason: 'unauthorized' };
    return this.accountCall('/v1/admin/overview', { method: 'GET', headers }, 200, b => b as AdminOverview);
  }
  // ---- P11 chat ----
  // Reads once without retries (the panel polls again anyway).
  // `friend` (OD-56): the friend's ref for a private conversation; without it the world channel.
  async chatRead(after: number, friend?: string): Promise<AccountOutcome<ChatRead>> {
    const headers = this.bearer(false);
    if (!headers) return { kind: 'failed', reason: 'unauthorized' };
    let r: Response;
    try { r = await this.port.fetch(`${this.base}/v1/chat?after=${after}${friend ? `&channel=dm&friend=${encodeURIComponent(friend)}` : ''}`, { method: 'GET', headers, signal: AbortSignal.timeout(TIMEOUT_MS) }); } catch { return { kind: 'failed', reason: 'network' }; }
    const body: unknown = await r.json().catch(() => ({}));
    if (r.status === 200) return { kind: 'ok', value: body as ChatRead };
    if (r.status === 401) return { kind: 'failed', reason: 'unauthorized' };
    return { kind: 'refused', error: (body as { error?: string }).error ?? `http_${r.status}` };
  }
  // One send, never retried (a lost answer could otherwise post twice). `refused` carries the server's reason
  // (filter refusals, `too_fast`, `duplicate`, `muted`, `chat_linked_only` ...).
  async chatSend(text: string, friend?: string): Promise<AccountOutcome<ChatMessage> & { until?: number; retryAfter?: number }> {
    const headers = this.bearer(true);
    if (!headers) return { kind: 'failed', reason: 'unauthorized' };
    let r: Response;
    try { r = await this.port.fetch(`${this.base}/v1/chat/send`, { method: 'POST', headers, body: JSON.stringify(friend ? { text, channel: 'dm', friend } : { text }), signal: AbortSignal.timeout(TIMEOUT_MS) }); } catch { return { kind: 'failed', reason: 'network' }; }
    const body = await r.json().catch(() => ({})) as { message?: ChatMessage; error?: string; until?: number; retryAfter?: number };
    if (r.status === 201 && body.message) return { kind: 'ok', value: body.message };
    if (r.status === 401) return { kind: 'failed', reason: 'unauthorized' };
    if (r.status >= 500) return { kind: 'failed', reason: 'server' };
    return { kind: 'refused', error: body.error ?? `http_${r.status}`, ...(body.until ? { until: body.until } : {}), ...(body.retryAfter ? { retryAfter: body.retryAfter } : {}) };
  }
  async chatReport(id: number, reason: ChatReportReason, friend?: string): Promise<AccountOutcome<true>> {
    const headers = this.bearer(true);
    if (!headers) return { kind: 'failed', reason: 'unauthorized' };
    return this.accountCall('/v1/chat/report', { method: 'POST', headers, body: JSON.stringify(friend ? { id, reason, channel: 'dm', friend } : { id, reason }) }, 200, () => true as const);
  }
  // ---- OD-56 friends: one request each, never retried (the panel reads again; a lost answer is safe to repeat by hand) ----
  private async once<T>(path: string, body: unknown, ok: readonly number[], read: (b: unknown) => T): Promise<AccountOutcome<T>> {
    const headers = this.bearer(body !== undefined);
    if (!headers) return { kind: 'failed', reason: 'unauthorized' };
    let r: Response;
    try {
      r = await this.port.fetch(this.base + path, { method: body === undefined ? 'GET' : 'POST', headers, ...(body === undefined ? {} : { body: JSON.stringify(body) }), signal: AbortSignal.timeout(TIMEOUT_MS) });
    } catch { return { kind: 'failed', reason: 'network' }; }
    const b: unknown = await r.json().catch(() => ({}));
    if (ok.includes(r.status)) return { kind: 'ok', value: read(b) };
    if (r.status === 401) return { kind: 'failed', reason: 'unauthorized' };
    if (r.status >= 500) return { kind: 'failed', reason: 'server' };
    return { kind: 'refused', error: (b as { error?: string }).error ?? `http_${r.status}` };
  }
  friends(): Promise<AccountOutcome<FriendsView>> { return this.once('/v1/friends', undefined, [200], b => b as FriendsView); }
  // `sent` (waiting for the other side) or `friends` (they had asked too).
  friendRequest(code: string): Promise<AccountOutcome<'sent' | 'friends'>> { return this.once('/v1/friends/request', { code }, [200, 201], b => (b as { status: 'sent' | 'friends' }).status); }
  friendAction(action: FriendAction, ref: string, accept?: boolean): Promise<AccountOutcome<true>> {
    return this.once(`/v1/friends/${action}`, action === 'respond' ? { ref, accept: accept === true } : { ref }, [200], () => true as const);
  }
  friendNewCode(): Promise<AccountOutcome<string>> { return this.once('/v1/friends/code', {}, [200], b => (b as { code: string }).code); }
  // PET-HOME H4 (mutual friends only; the server answers 403 `not_friends` otherwise).
  homeVisit(friend: string): Promise<AccountOutcome<HomeVisitAnswer>> { return this.once(`/v1/home/visit?friend=${encodeURIComponent(friend)}`, undefined, [200], b => b as HomeVisitAnswer); }
  guestbook(friend?: string): Promise<AccountOutcome<GuestbookView>> { return this.once(`/v1/home/guestbook${friend ? `?friend=${encodeURIComponent(friend)}` : ''}`, undefined, [200], b => b as GuestbookView); }
  guestbookWrite(friend: string, text: string): Promise<AccountOutcome<string>> { return this.once('/v1/home/guestbook/write', { friend, text }, [201], b => (b as { text: string }).text); }
  // PET-HOME H5: the home's live room (own home without `friend`). The browser cannot put headers on a WebSocket, so the
  // credential goes as a subprotocol next to `fateweave.home`; the Worker checks it and the friendship before the room.
  openHomeRoom(friend?: string): WebSocket | undefined {
    const token = this.memoryToken ?? this.token(); if (!token || !this.port.socket) return undefined;
    const url = `${this.base.replace(/^http/, 'ws')}/v1/home/room${friend ? `?friend=${encodeURIComponent(friend)}` : ''}`;
    try { return this.port.socket(url, [LIVE_PROTOCOL, BEARER_PROTOCOL + token]); } catch { return undefined; }
  }
  guestbookDelete(id: number): Promise<AccountOutcome<true>> { return this.once('/v1/home/guestbook/delete', { id }, [200], () => true as const); }
  async chatAdmin(): Promise<AccountOutcome<ChatAdmin>> {
    const headers = this.bearer(false);
    if (!headers) return { kind: 'failed', reason: 'unauthorized' };
    return this.accountCall('/v1/admin/chat', { method: 'GET', headers }, 200, b => b as ChatAdmin);
  }
  async chatHide(id: number, hidden: boolean): Promise<AccountOutcome<true>> {
    const headers = this.bearer(true);
    if (!headers) return { kind: 'failed', reason: 'unauthorized' };
    return this.accountCall('/v1/admin/chat/hide', { method: 'POST', headers, body: JSON.stringify({ id, hidden }) }, 200, () => true as const);
  }
  async chatMute(accountId: string, minutes: number): Promise<AccountOutcome<number | null>> {
    const headers = this.bearer(true);
    if (!headers) return { kind: 'failed', reason: 'unauthorized' };
    return this.accountCall('/v1/admin/chat/mute', { method: 'POST', headers, body: JSON.stringify({ accountId, minutes }) }, 200, b => (b as { until: number | null }).until);
  }

  // A new recovery code (replaces the old one); shown once.
  async recoveryCode(): Promise<AccountOutcome<string>> {
    const headers = this.bearer(false);
    if (!headers) return { kind: 'failed', reason: 'unauthorized' };
    return this.accountCall('/v1/recovery-code', { method: 'POST', headers }, 201, b => (b as { code: string }).code);
  }
  // P09-02f sign-out. `this`: the server revokes this device's credential and the device forgets it (the next `enter()`
  // starts a new guest account); `unrecoverable` is refused unless `confirm` (nothing else could reach the account).
  // `others`: every other device of the account is signed out; this one keeps playing.
  async signOut(scope: 'this' | 'others', confirm = false): Promise<AccountOutcome<number>> {
    const headers = this.bearer(true);
    if (!headers) return { kind: 'failed', reason: 'unauthorized' };
    const out = await this.accountCall('/v1/sessions/revoke', { method: 'POST', headers, body: JSON.stringify(confirm ? { scope, confirm } : { scope }) }, 200,
      b => (b as { revoked: number }).revoked);
    if (out.kind === 'ok' && scope === 'this') { this.forget(); this.pending = undefined; this.lastSeq = 0; }
    return out;
  }
  // Sign-in with Google or a recovery code: this device makes its new credential itself and sends it along, so a
  // retried request whose answer was lost still works (the code is used once). On success the device plays that
  // account from now on; `enter()` takes it over (D12) and reads it.
  async signIn(idToken: string): Promise<AccountOutcome<string>> { return this.switchAccount('/v1/signin', { idToken }); }
  async recover(code: string): Promise<AccountOutcome<string>> { return this.switchAccount('/v1/recover', { code }); }
  private async switchAccount(path: string, body: Record<string, string>): Promise<AccountOutcome<string>> {
    const token = `${this.port.randomHex(16)}.${this.port.randomHex(32)}`;
    const out = await this.accountCall(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...body, token }) }, 200,
      b => (b as { accountId: string }).accountId);
    if (out.kind === 'ok') { this.keep(token); this.pending = undefined; this.lastSeq = 0; }
    return out;
  }

  // ---- P09-02e: one-time import of the local save (owner D11) ----
  // Sends the exact local save string. The requestId comes from the save's SHA-256, so asking again after a lost
  // answer is the same request and the server answers it as before. On success the server's game is this save.
  async importSave(raw: string): Promise<ImportOutcome> {
    const token = this.memoryToken ?? this.token();
    if (!token) return { kind: 'failed', reason: 'unauthorized' };
    let saveVersion: unknown;
    try { saveVersion = (JSON.parse(raw) as { version?: unknown }).version; } catch { return { kind: 'refused', error: 'payloadJson' }; }
    const bytes = new TextEncoder().encode(raw);
    const sha = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), b => b.toString(16).padStart(2, '0')).join('');
    const upload = { format: 1, requestId: `imp_${sha.slice(0, 40)}`, baseRevision: 0, saveVersion, payload: raw, payloadBytes: bytes.byteLength, payloadSha256: sha };
    const r = await this.request('/v1/import', { method: 'POST', headers: this.headers(token, true), body: JSON.stringify(upload) }, LONG_SEND_ATTEMPTS, LONG_TIMEOUT_MS);
    if (!r) return { kind: 'failed', reason: 'network' };
    if (r.status === 423) return { kind: 'otherDevice' };
    const body: unknown = await r.json().catch(() => ({}));
    if (r.status === 201) {
      const { lastSeq, view, from } = body as ServerState & { from: number };
      this.lastSeq = lastSeq; this.pending = undefined;
      return { kind: 'imported', state: { lastSeq, view }, from };
    }
    const code = (body as { error?: string }).error;
    if (r.status === 401) return { kind: 'failed', reason: 'unauthorized' };
    if (r.status === 409 && code === 'content_version') return { kind: 'failed', reason: 'content_version' };
    if (r.status >= 500 || r.status === 429) return { kind: 'failed', reason: 'server' };
    return { kind: 'refused', error: code ?? `http_${r.status}` };
  }

  async send(command: GameCommand): Promise<ServerOutcome> {
    if (this.pending) return { kind: 'failed', reason: 'network' };
    // The server refuses a device day on dated commands ('client_day') and uses its own.
    const sent = DATED_KINDS.has(command.kind) ? Object.fromEntries(Object.entries(command).filter(([k]) => k !== 'day')) as GameCommand : command;
    this.pending = { requestId: `c${this.port.randomHex(16)}`, seq: this.lastSeq + 1, command: sent };
    return this.retry();
  }

  // Sends the unanswered request again: same requestId, same seq, same command.
  async retry(): Promise<ServerOutcome> {
    const req = this.pending; const token = this.memoryToken ?? this.token();
    if (!req) return { kind: 'failed', reason: 'server' };
    if (!token) { this.pending = undefined; return { kind: 'failed', reason: 'unauthorized' }; }
    const r = await this.request('/v1/command', { method: 'POST', headers: this.headers(token, true), body: JSON.stringify(req) });
    if (!r) return { kind: 'failed', reason: 'network' };
    // Still no definitive answer (server error or rate limit after every attempt): keep the request for `retry()`.
    if (r.status >= 500 || r.status === 429) return { kind: 'failed', reason: 'server' };
    if (r.status === 200) {
      const reply = await r.json() as CommandReply;
      this.lastSeq = reply.seq; this.pending = undefined;
      return { kind: 'reply', reply };
    }
    if (r.status === 423) { this.pending = undefined; return { kind: 'otherDevice' }; }
    const body = await r.json().catch(() => ({})) as { error?: string };
    if (r.status === 409 && (body.error === 'stale' || body.error === 'gap' || body.error === 'request_reused')) {
      // Nothing ran for this request: drop it and catch up with the server.
      this.pending = undefined;
      const now = await this.state();
      return now.kind === 'state' ? { kind: 'resynced', state: now.state } : now;
    }
    // A definitive refusal from the front door (content version, auth, size, shape): the request is not kept.
    this.pending = undefined;
    return { kind: 'failed', reason: ServerClient.failure(r) };
  }
}
