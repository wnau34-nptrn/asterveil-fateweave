import type { D1Like } from './accounts';
import { FEEDBACK_CATEGORIES } from './telemetry';

// GM dashboard (owner 2026-12-05 “dashboard สำหรับให้ gm ตรวจสอบสถานะต่างๆ ในเกม”): one admin-only read with the player
// counts, the server's switches and how the database answers, feedback totals and the latest admin actions. Counts only:
// no account ids except in the audit rows (admin ids, already admin-only). Activity uses `devices.last_seen`, which moves
// when a device is made or rotates its credential (about once a day), so "active" counts are approximate.

const DAY = 24 * 60 * 60 * 1000;

export interface OverviewServer {
  contentVersion: string; previousVersions: readonly string[]; previousUntil: number | null;
  chat: 'all' | 'linked' | 'off' | 'closed'; friends: boolean; worldBoss: boolean; legacyImport: boolean; google: boolean;
}
export interface AdminOverview {
  at: number; dbMs: number; server: OverviewServer;
  players: {
    total: number; byStatus: Record<'guest' | 'linked' | 'deleting' | 'suspended', number>;
    new1d: number; new7d: number; active2d: number; active7d: number; admins: number;
  };
  feedback: { total: number; last7d: Record<string, number> };
  audit: { action: string; target: string; result: string; at: number }[];
}

const count = async (db: D1Like, sql: string, ...bind: unknown[]): Promise<number> =>
  (await db.prepare(sql).bind(...bind).first<{ n: number }>())?.n ?? 0;

export async function adminOverview(db: D1Like, server: OverviewServer, now: number, clock: () => number = () => now): Promise<AdminOverview> {
  const started = clock();
  const statusRows = (await db.prepare('SELECT status, COUNT(*) AS n FROM accounts GROUP BY status').bind().all<{ status: string; n: number }>()).results;
  const dbMs = Math.max(0, clock() - started);
  const byStatus = { guest: 0, linked: 0, deleting: 0, suspended: 0 };
  for (const r of statusRows) if (r.status in byStatus) byStatus[r.status as keyof typeof byStatus] = r.n;
  const total = Object.values(byStatus).reduce((a, b) => a + b, 0);
  const active = (since: number) => count(db, 'SELECT COUNT(DISTINCT account_id) AS n FROM devices WHERE revoked_at IS NULL AND last_seen >= ?', since);
  const players = {
    total, byStatus,
    new1d: await count(db, 'SELECT COUNT(*) AS n FROM accounts WHERE created_at >= ?', now - DAY),
    new7d: await count(db, 'SELECT COUNT(*) AS n FROM accounts WHERE created_at >= ?', now - 7 * DAY),
    active2d: await active(now - 2 * DAY), active7d: await active(now - 7 * DAY),
    admins: await count(db, 'SELECT COUNT(*) AS n FROM admins'),
  };
  const last7d: Record<string, number> = Object.fromEntries(FEEDBACK_CATEGORIES.map(c => [c, 0]));
  for (const r of (await db.prepare('SELECT category, COUNT(*) AS n FROM feedback WHERE at >= ? GROUP BY category').bind(now - 7 * DAY).all<{ category: string; n: number }>()).results)
    if (r.category in last7d) last7d[r.category] = r.n;
  const feedback = { total: await count(db, 'SELECT COUNT(*) AS n FROM feedback'), last7d };
  const audit = (await db.prepare('SELECT action, target, result, at FROM admin_audit ORDER BY id DESC LIMIT 15').bind()
    .all<{ action: string; target: string; result: string; at: number }>()).results;
  return { at: now, dbMs, server, players, feedback, audit };
}
