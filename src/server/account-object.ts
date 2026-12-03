import { canonicalJson, type CommandBook, type CommandRequest } from '../core/command/command-envelope';
import type { CloudSaveUpload } from '../core/cloud/cloud-save';
import type { Game } from '../core/save/expedition-save';
import { sha256Hex } from './accounts';
import type { RateLimiter } from './rate-limit';
import { isTeam, type HitTeam, type LedgerRow } from './ledger';
import { isWbBoss, type WorldBossShared } from '../core/world/world-boss';
import { OTHER_DEVICE, type GameHost, type HostState, type HostStore, type ImportRecord, type LogEntry, type Snapshot } from './game-host';

// The Worker forwards the device's session id (checked there) in this header.
export const SESSION_HEADER = 'X-Fateweave-Session';
// P09-03: from the Durable Object to the Worker only (telemetry items of a committed command).
export const TELEMETRY_HEADER = 'X-Fateweave-Telemetry';
// P11-04, between the Worker and the Durable Object only: the shared HP the Worker read for a `claimWorldBoss` (in), and
// the account's World Boss hits still waiting for the shared object (out).
export const BOSS_HEADER = 'X-Fateweave-Boss';
export const HITS_HEADER = 'X-Fateweave-Hits';

// P09-02b: the Durable Object for one account (SQLite storage backend). It adapts the DO's SQL storage to `HostStore`
// and its HTTP requests from the Worker to `GameHost`. Only the Worker reaches it (no public route).

// The subset of the Durable Object SQLite API used here.
export interface SqlCursor<T> { toArray(): T[] }
export interface SqlStorageLike { exec<T = Record<string, unknown>>(query: string, ...bindings: unknown[]): SqlCursor<T> }
export interface DurableStateLike { storage: { sql: SqlStorageLike; transactionSync<T>(fn: () => T): T; deleteAll?(): Promise<void> } }

const SCHEMA = [
  'CREATE TABLE IF NOT EXISTS state (id INTEGER PRIMARY KEY CHECK (id = 1), game TEXT, book TEXT NOT NULL, updated_at INTEGER NOT NULL)',
  `CREATE TABLE IF NOT EXISTS log (seq INTEGER PRIMARY KEY, request_id TEXT NOT NULL, command TEXT NOT NULL, seeds TEXT NOT NULL,
     status TEXT NOT NULL, content_version TEXT NOT NULL, at INTEGER NOT NULL)`,
  'CREATE TABLE IF NOT EXISTS session (id INTEGER PRIMARY KEY CHECK (id = 1), active TEXT NOT NULL, claimed_at INTEGER NOT NULL)',
  // P09-02e: snapshots the log replays from, and the one imported local save (D11), kept verbatim.
  'CREATE TABLE IF NOT EXISTS snapshots (seq INTEGER PRIMARY KEY, game TEXT, origin TEXT NOT NULL, at INTEGER NOT NULL)',
  `CREATE TABLE IF NOT EXISTS legacy_import (id INTEGER PRIMARY KEY CHECK (id = 1), request_id TEXT NOT NULL, payload_sha256 TEXT NOT NULL,
     save_version INTEGER NOT NULL, seq INTEGER NOT NULL, payload TEXT NOT NULL, at INTEGER NOT NULL)`,
  // P09 reward ledger: one row per payout (sweep or quest-board claim); the receipt id is unique, so a payout is recorded
  // once. Lives in the account's own SQLite (Durable Object storage), not in D1.
  `CREATE TABLE IF NOT EXISTS reward_ledger (receipt TEXT PRIMARY KEY, seq INTEGER NOT NULL, kind TEXT NOT NULL, period TEXT NOT NULL,
     ref TEXT NOT NULL, reward TEXT NOT NULL, day INTEGER NOT NULL, at INTEGER NOT NULL)`,
  // P11-04: World Boss hits waiting for (sent = 0) or taken by (sent = 1) the shared World Boss object.
  'CREATE TABLE IF NOT EXISTS wb_hits (id TEXT PRIMARY KEY, week INTEGER NOT NULL, damage INTEGER NOT NULL, sent INTEGER NOT NULL, at INTEGER NOT NULL)',
];
// Columns added after a table was first made (an object created earlier gets them on its next start): the log's after
// P09-02b; P11-05 the trio boss of a hit and the boss shards a payout recorded.
const ADDED_COLUMNS: readonly [string, string, string][] = [['log', 'day', 'INTEGER'], ['log', 'refused', 'TEXT'], ['log', 'boss', 'TEXT'],
  ['wb_hits', 'boss', 'TEXT'], ['wb_hits', 'team', 'TEXT'], ['reward_ledger', 'boss', 'TEXT'], ['reward_ledger', 'shards', 'INTEGER'], ['reward_ledger', 'detail', 'TEXT']];
// A stored team that is missing or no longer well-formed is left off the hit (the leaderboard then shows none).
const parseTeam = (raw: string | null): HitTeam | undefined => { if (!raw) return undefined; try { const t: unknown = JSON.parse(raw); return isTeam(t) ? t : undefined; } catch { return undefined; } };
const STATE_UPSERT = 'INSERT INTO state (id, game, book, updated_at) VALUES (1, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET game = excluded.game, book = excluded.book, updated_at = excluded.updated_at';
const SNAPSHOT_UPSERT = 'INSERT INTO snapshots (seq, game, origin, at) VALUES (?, ?, ?, ?) ON CONFLICT(seq) DO UPDATE SET game = excluded.game, origin = excluded.origin, at = excluded.at';
const gameText = (game: Game | null) => game ? JSON.stringify(game) : null;

export function sqlStore(state: DurableStateLike): HostStore {
  const { sql } = state.storage;
  for (const s of SCHEMA) sql.exec(s);
  for (const table of new Set(ADDED_COLUMNS.map(c => c[0]))) {
    const have = new Set(sql.exec<{ name: string }>(`PRAGMA table_info(${table})`).toArray().map(c => c.name));
    for (const [t, name, type] of ADDED_COLUMNS) if (t === table && !have.has(name)) sql.exec(`ALTER TABLE ${table} ADD COLUMN ${name} ${type}`);
  }
  // P09-02f: the book (up to RECENT_REPLIES stored answers, each with a whole view) is only ever replaced, never changed
  // in place (`processCommand` builds a new one), so it is shared instead of copied on every load and commit; the game
  // is still copied.
  let cached: HostState | null | undefined;
  const copy = (s: HostState): HostState => ({ game: structuredClone(s.game), book: s.book });
  let session: string | null | undefined;
  return {
    load() {
      if (cached === undefined) {
        const row = sql.exec<{ game: string | null; book: string }>('SELECT game, book FROM state WHERE id = 1').toArray()[0];
        cached = row ? { game: row.game ? JSON.parse(row.game) as Game : null, book: JSON.parse(row.book) as CommandBook } : null;
      }
      return cached ? copy(cached) : null;
    },
    commit(next, e, snapshot, ledger = [], hits = []) {
      state.storage.transactionSync(() => {
        sql.exec(STATE_UPSERT, gameText(next.game), JSON.stringify(next.book), e.at);
        sql.exec('INSERT INTO log (seq, request_id, command, seeds, status, content_version, at, day, refused, boss) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
          e.seq, e.requestId, JSON.stringify(e.command), JSON.stringify(e.seeds), e.status, e.contentVersion, e.at, e.day ?? null, e.refused ?? null, e.boss ? JSON.stringify(e.boss) : null);
        for (const h of hits) sql.exec('INSERT INTO wb_hits (id, week, damage, sent, at, boss, team) VALUES (?, ?, ?, 0, ?, ?, ?)', h.id, h.week, h.damage, e.at, h.boss ?? null, h.team ? JSON.stringify(h.team) : null);
        if (snapshot) sql.exec(SNAPSHOT_UPSERT, snapshot.seq, gameText(snapshot.game), snapshot.origin, snapshot.at);
        // A receipt that exists already fails the INSERT and rolls the whole command back.
        for (const r of ledger) sql.exec('INSERT INTO reward_ledger (receipt, seq, kind, period, ref, reward, day, at, boss, shards, detail) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
          r.receipt, r.seq, r.kind, r.period, r.ref, JSON.stringify(r.reward), r.day, r.at, r.boss ?? null, r.shards ?? null, r.gacha ? JSON.stringify(r.gacha) : null);
      });
      cached = copy(next);
    },
    pendingHits() {
      return sql.exec<{ id: string; week: number; damage: number; boss: string | null; team: string | null }>('SELECT id, week, damage, boss, team FROM wb_hits WHERE sent = 0 ORDER BY at, id LIMIT 64').toArray()
        .map(r => { const team = parseTeam(r.team); return { id: r.id, week: r.week, damage: r.damage, ...(r.boss && isWbBoss(r.boss) ? { boss: r.boss } : {}), ...(team ? { team } : {}) }; });
    },
    markHits(ids) { for (const id of ids) sql.exec('UPDATE wb_hits SET sent = 1 WHERE id = ?', id); },
    hasReceipt(receipt) { return sql.exec('SELECT 1 FROM reward_ledger WHERE receipt = ?', receipt).toArray().length > 0; },
    ledger() {
      return sql.exec<{ receipt: string; seq: number; kind: LedgerRow['kind']; period: string; ref: string; reward: string; day: number; at: number; boss: string | null; shards: number | null; detail: string | null }>(
        'SELECT receipt, seq, kind, period, ref, reward, day, at, boss, shards, detail FROM reward_ledger ORDER BY seq, receipt').toArray()
        .map(({ boss, shards, detail, ...r }) => ({ ...r, reward: JSON.parse(r.reward) as LedgerRow['reward'], ...(boss && isWbBoss(boss) ? { boss } : {}), ...(shards ? { shards } : {}),
          ...(detail ? { gacha: JSON.parse(detail) as NonNullable<LedgerRow['gacha']> } : {}) }));
    },
    entries(after = 0) {
      return sql.exec<{ seq: number; request_id: string; command: string; seeds: string; status: LogEntry['status']; content_version: string; at: number; day: number | null; refused: string | null; boss: string | null }>(
        'SELECT seq, request_id, command, seeds, status, content_version, at, day, refused, boss FROM log WHERE seq > ? ORDER BY seq', after).toArray()
        .map(r => ({ seq: r.seq, requestId: r.request_id, command: JSON.parse(r.command), seeds: JSON.parse(r.seeds) as number[], status: r.status, contentVersion: r.content_version, at: r.at,
          ...(r.day !== null ? { day: r.day } : {}), ...(r.refused === 'receipt' ? { refused: 'receipt' as const } : {}), ...(r.boss ? { boss: JSON.parse(r.boss) as LogEntry['boss'] } : {}) }));
    },
    latestSnapshot() {
      const r = sql.exec<{ seq: number; game: string | null; origin: Snapshot['origin']; at: number }>('SELECT seq, game, origin, at FROM snapshots ORDER BY seq DESC LIMIT 1').toArray()[0];
      return r ? { seq: r.seq, game: r.game ? JSON.parse(r.game) as Game : null, origin: r.origin, at: r.at } : null;
    },
    imported() {
      const r = sql.exec<{ request_id: string; payload_sha256: string; save_version: number; seq: number; at: number }>(
        'SELECT request_id, payload_sha256, save_version, seq, at FROM legacy_import WHERE id = 1').toArray()[0];
      return r ? { requestId: r.request_id, payloadSha256: r.payload_sha256, saveVersion: r.save_version, seq: r.seq, at: r.at } satisfies ImportRecord : null;
    },
    commitImport(next, snapshot, record, payload) {
      state.storage.transactionSync(() => {
        sql.exec(STATE_UPSERT, gameText(next.game), JSON.stringify(next.book), record.at);
        sql.exec(SNAPSHOT_UPSERT, snapshot.seq, gameText(snapshot.game), snapshot.origin, snapshot.at);
        sql.exec('INSERT INTO legacy_import (id, request_id, payload_sha256, save_version, seq, payload, at) VALUES (1, ?, ?, ?, ?, ?, ?)',
          record.requestId, record.payloadSha256, record.saveVersion, record.seq, payload, record.at);
      });
      cached = copy(next);
    },
    activeSession() {
      if (session === undefined) session = sql.exec<{ active: string }>('SELECT active FROM session WHERE id = 1').toArray()[0]?.active ?? null;
      return session;
    },
    setActiveSession(next, at) {
      sql.exec('INSERT INTO session (id, active, claimed_at) VALUES (1, ?, ?) ON CONFLICT(id) DO UPDATE SET active = excluded.active, claimed_at = excluded.claimed_at', next, at);
      session = next;
    },
  };
}

export const serverSeed = (): number => crypto.getRandomValues(new Uint32Array(1))[0]!;

const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

function asRequest(v: unknown): CommandRequest | null {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return null;
  const r = v as Record<string, unknown>;
  if (Object.keys(r).some(k => !['requestId', 'seq', 'command'].includes(k))) return null;
  return typeof r.requestId === 'string' && typeof r.seq === 'number' && 'command' in r ? { requestId: r.requestId, seq: r.seq, command: r.command } : null;
}

// P09-02g: the object's own count of an account's game requests (exact: one object serves one account), and the purge
// of a deleted account (only the Worker's Cron sends it, after the grace period; see deletion.ts).
export interface AccountObjectOptions {
  limiter?: RateLimiter;
  now?: () => number;
  limits?: { commandPerSecond: number; readPerSecond: number };
  purge?: () => Promise<void>;
}

// P11-04: the shared HP the Worker read (`{ week, hp, left }`, whole numbers, and P11-05 the trio `boss` of the bar);
// anything else is ignored (no shared HP).
function bossOf(raw: string | null): WorldBossShared | undefined {
  if (!raw) return undefined;
  try {
    const v = JSON.parse(raw) as Record<string, unknown>;
    if (v.boss !== undefined && !isWbBoss(v.boss)) return undefined;
    return ['week', 'hp', 'left'].every(k => Number.isSafeInteger(v[k]) && (v[k] as number) >= 0)
      ? { week: v.week as number, hp: v.hp as number, left: v.left as number, ...(v.boss ? { boss: v.boss } : {}) } : undefined;
  } catch { return undefined; }
}
// Every answer to the Worker carries the hits still waiting, so a hit lost between commit and delivery is sent again.
function withHits(host: GameHost, response: Response): Response {
  const hits = host.pendingHits();
  if (hits.length) response.headers.set(HITS_HEADER, JSON.stringify(hits));
  return response;
}

// Request handling shared by the real Durable Object and tests.
export async function handleAccountRequest(host: GameHost, request: Request, options: AccountObjectOptions = {}): Promise<Response> {
  const path = new URL(request.url).pathname;
  if (path === '/purge' && request.method === 'POST') {
    if (!options.purge) return reply({ error: 'not_found' }, 404);
    await options.purge();
    return reply({ purged: true });
  }
  if (path === '/verify' && request.method === 'POST') return reply(host.verify());
  // PET-HOME H4: the home a friend visits (Worker-internal; the Worker checked the friendship). Not a session route.
  if (path === '/home' && request.method === 'GET') return reply(host.homeView());
  // P11-04: the Worker reports the hits the shared World Boss object has taken.
  if (path === '/hits/taken' && request.method === 'POST') {
    let ids: unknown;
    try { ids = (JSON.parse(await request.text()) as { ids?: unknown }).ids; } catch { return reply({ error: 'invalid_json' }, 400); }
    if (!Array.isArray(ids) || ids.length > 64 || !ids.every(id => typeof id === 'string')) return reply({ error: 'invalid_request' }, 400);
    host.markHits(ids as string[]);
    return reply({ ok: true });
  }
  if (options.limiter && options.limits && (path === '/command' || path === '/state' || path === '/session')) {
    const writes = path === '/command';
    const limit = writes ? options.limits.commandPerSecond : options.limits.readPerSecond;
    if (!options.limiter.allow(writes ? 'cmd' : 'read', limit, 1000, (options.now ?? Date.now)())) {
      return Response.json({ error: 'rate_limited' }, { status: 429, headers: { 'Cache-Control': 'no-store', 'Retry-After': '1' } });
    }
  }
  const session = request.headers.get(SESSION_HEADER) ?? '';
  // D12: entering on this session takes the account over; any other session now gets 423 until it enters again.
  // P09 ledger: entering and reading also carry the server's calendar (the device shows the server's day; command answers
  // stay byte-identical on a retry, so they carry none).
  if (path === '/session' && request.method === 'POST') { host.claim(session); return withHits(host, reply({ ...host.view(), clock: host.clock() })); }
  const known = ((path === '/state' || path === '/gacha') && request.method === 'GET') || ((path === '/command' || path === '/import') && request.method === 'POST');
  if (!known) return reply({ error: 'not_found' }, 404);
  if (!host.admits(session)) return reply(OTHER_DEVICE.body, OTHER_DEVICE.status);
  if (path === '/state') return withHits(host, reply({ ...host.view(), clock: host.clock() }));
  // P10: the gacha journal from the ledger, newest first (`before` a serial, at most `limit` ≤ 50 entries).
  if (path === '/gacha') {
    const q = new URL(request.url).searchParams; const before = Number(q.get('before') ?? 0), limit = Number(q.get('limit') ?? 20);
    if (!Number.isSafeInteger(before) || before < 0 || !Number.isSafeInteger(limit) || limit < 1 || limit > 50) return reply({ error: 'invalid_request' }, 400);
    return reply(host.gachaHistory(before, limit));
  }
  // P09-02e (D11): the Worker already ran `checkUpload` and holds the save's fingerprint for this account.
  if (path === '/import') {
    let upload: CloudSaveUpload;
    try { upload = JSON.parse(await request.text()) as CloudSaveUpload; } catch { return reply({ error: 'invalid_json' }, 400); }
    const answer = host.importSave(upload);
    return reply(answer.body, answer.status);
  }
  let parsed: unknown;
  try { parsed = JSON.parse(await request.text()); } catch { return reply({ error: 'invalid_json' }, 400); }
  const req = asRequest(parsed);
  if (!req) return reply({ error: 'invalid_request' }, 400);
  // Hash before entering the synchronous load → process → commit section (no await inside it).
  const digest = await sha256Hex(canonicalJson(req.command));
  const answer = host.command(req, digest, bossOf(request.headers.get(BOSS_HEADER)));
  const out = withHits(host, reply(answer.body, answer.status));
  // P09-03: the Worker adds these to the daily totals and does not pass the header on.
  if (answer.status === 200 && answer.telemetry?.length) out.headers.set(TELEMETRY_HEADER, JSON.stringify(answer.telemetry));
  return out;
}
