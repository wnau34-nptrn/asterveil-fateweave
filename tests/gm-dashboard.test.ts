import { describe, expect, it } from 'vitest';
import { alerts, bangkokDay, dailyActivity, errorTotals, hardestBattles } from '../src/gm/gm-data';
import type { AdminOverview, TelemetryRow } from '../src/platform/server-client';

// GM dashboard (owner 2026-12-05): the page's summaries of the admin reads.
const now = Date.UTC(2026, 11, 5, 3, 0); // 10:00 in Bangkok
const today = bangkokDay(now), yesterday = bangkokDay(now - 86_400_000);
const rows: TelemetryRow[] = [
  { day: today, kind: 'session', key: 'enter', count: 12 }, { day: yesterday, kind: 'session', key: 'enter', count: 5 },
  { day: today, kind: 'run_start', key: 'crystal-mine', count: 4 }, { day: today, kind: 'run_end', key: 'crystal-mine:complete', count: 2 },
  { day: today, kind: 'run_end', key: 'crystal-mine:hard:wiped', count: 1 }, { day: today, kind: 'run_end', key: 'moon-lake:withdrawn', count: 1 },
  { day: today, kind: 'battle', key: 'mine-giant:lost', count: 3 }, { day: today, kind: 'battle', key: 'mine-giant:won', count: 1 },
  { day: yesterday, kind: 'battle', key: 'lake-elite:lost', count: 1 }, { day: today, kind: 'battle', key: 'bat:won', count: 9 },
  { day: today, kind: 'client_error', key: 'network:battle', count: 2 }, { day: yesterday, kind: 'client_error', key: 'network:battle', count: 1 },
  { day: yesterday, kind: 'client_error', key: 'js_error:lobby', count: 1 }, { day: '2026-01-01', kind: 'session', key: 'enter', count: 99 },
];
const overview = (patch: Partial<AdminOverview['server']> = {}): AdminOverview => ({
  at: now, dbMs: 3,
  server: { contentVersion: 'v1', previousVersions: [], previousUntil: null, chat: 'all', friends: true, worldBoss: true, legacyImport: true, google: true, ...patch },
  players: { total: 10, byStatus: { guest: 7, linked: 3, deleting: 0, suspended: 0 }, new1d: 1, new7d: 4, active2d: 5, active7d: 8, admins: 1 },
  feedback: { total: 2, last7d: { bug: 0, balance: 1, idea: 1, other: 0 } }, audit: [],
});
const boss = { week: 1, current: null, last: null, bars: [] };

describe('GM dashboard data', () => {
  it('lays telemetry out one row per Bangkok day, oldest first, ignoring days outside the window', () => {
    const days = dailyActivity(rows, now, 7);
    expect(days).toHaveLength(7); expect(days.at(-1)!.day).toBe(today); expect(days.at(-2)!.day).toBe(yesterday);
    expect(days.at(-1)).toMatchObject({ sessions: 12, runStarts: 4, runsComplete: 2, runsWiped: 1, runsWithdrawn: 1, battlesWon: 10, battlesLost: 3, errors: 2 });
    expect(days.at(-2)).toMatchObject({ sessions: 5, battlesLost: 1, errors: 2 });
    expect(days.slice(0, 5).every(d => d.sessions === 0)).toBe(true);
  });
  it('totals device errors per code and screen, and lists the battles lost most', () => {
    expect(errorTotals(rows, now)).toEqual([{ code: 'network', place: 'battle', today: 2, total: 3 }, { code: 'js_error', place: 'lobby', today: 0, total: 1 }]);
    expect(hardestBattles(rows)).toEqual([{ encounter: 'mine-giant', lost: 3, won: 1 }, { encounter: 'lake-elite', lost: 1, won: 0 }]);
  });
  it('says all is well, or names what needs the GM first', () => {
    const days = dailyActivity(rows, now, 7);
    const base = { reachable: true, latencyMs: 120, overview: overview(), days, chat: { rows: [], mutes: [] }, boss, pageContent: 'v1', now };
    expect(alerts(base)).toEqual([{ level: 'good', text: 'ระบบปกติ ไม่มีเรื่องเร่งด่วน' }]);
    expect(alerts({ ...base, reachable: false, overview: null })[0]!.level).toBe('critical');
    expect(alerts({ ...base, pageContent: 'v0' })[0]).toMatchObject({ level: 'critical' });
    expect(alerts({ ...base, overview: overview({ previousVersions: ['v0'], previousUntil: now + 1000 }), pageContent: 'v0' }).map(a => a.level)).toEqual(['warning', 'warning']);
    const reported = { rows: [{ id: 1, account: 'a', handle: 'h', text: 't', at: now, hidden: null, reports: 2, reasons: ['spam'] }], mutes: [] };
    expect(alerts({ ...base, chat: reported, latencyMs: 3000, boss: null }).map(a => a.text)).toEqual([
      'เซิร์ฟเวอร์ตอบช้า 3000 ms', 'อ่านสถานะบอสโลกไม่ได้', 'ข้อความแชทถูกรายงานรอตรวจ 1 ข้อความ']);
  });
});
