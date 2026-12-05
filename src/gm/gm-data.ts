import type { AdminOverview, ChatAdmin, TelemetryRow, WorldBossStatus } from '../platform/server-client';

// GM dashboard data (owner 2026-12-05): pure summaries of what the admin routes answer, so the page only draws.

export interface DayActivity {
  day: string; sessions: number; commanders: number; runStarts: number; runsComplete: number; runsWiped: number; runsWithdrawn: number;
  battlesWon: number; battlesLost: number; gacha: number; errors: number; feedback: number;
}
const blankDay = (day: string): DayActivity => ({ day, sessions: 0, commanders: 0, runStarts: 0, runsComplete: 0, runsWiped: 0, runsWithdrawn: 0,
  battlesWon: 0, battlesLost: 0, gacha: 0, errors: 0, feedback: 0 });

// The Asia/Bangkok calendar day, as the server keys telemetry (`telemetryDay`).
export const bangkokDay = (at: number): string => new Date(at + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);

// One row per day, oldest first, `days` long and ending today (days without telemetry are zero, never skipped).
export function dailyActivity(rows: readonly TelemetryRow[], now: number, days: number): DayActivity[] {
  const out: DayActivity[] = [];
  for (let i = days - 1; i >= 0; i--) out.push(blankDay(bangkokDay(now - i * 24 * 60 * 60 * 1000)));
  const byDay = new Map(out.map(d => [d.day, d]));
  for (const r of rows) {
    const d = byDay.get(r.day); if (!d) continue;
    if (r.kind === 'session') d.sessions += r.count;
    else if (r.kind === 'commander') d.commanders += r.count;
    else if (r.kind === 'run_start') d.runStarts += r.count;
    else if (r.kind === 'run_end') {
      if (r.key.endsWith(':complete')) d.runsComplete += r.count; else if (r.key.endsWith(':wiped')) d.runsWiped += r.count; else d.runsWithdrawn += r.count;
    } else if (r.kind === 'battle') { if (r.key.endsWith(':won')) d.battlesWon += r.count; else if (r.key.endsWith(':lost')) d.battlesLost += r.count; }
    else if (r.kind === 'gacha') d.gacha += r.count;
    else if (r.kind === 'client_error') d.errors += r.count;
    else if (r.kind === 'feedback') d.feedback += r.count;
  }
  return out;
}

export interface ErrorTotal { code: string; place: string; today: number; total: number }
// Device error reports by code and screen, most first.
export function errorTotals(rows: readonly TelemetryRow[], now: number): ErrorTotal[] {
  const today = bangkokDay(now); const map = new Map<string, ErrorTotal>();
  for (const r of rows) {
    if (r.kind !== 'client_error') continue;
    const [code = 'other', place = 'unknown'] = r.key.split(':');
    const e = map.get(r.key) ?? { code, place, today: 0, total: 0 };
    e.total += r.count; if (r.day === today) e.today += r.count; map.set(r.key, e);
  }
  return [...map.values()].sort((a, b) => b.total - a.total || a.code.localeCompare(b.code));
}

// Battles lost most often over the period (encounter id, losses, wins), for balance checks.
export function hardestBattles(rows: readonly TelemetryRow[], limit = 5): { encounter: string; lost: number; won: number }[] {
  const map = new Map<string, { encounter: string; lost: number; won: number }>();
  for (const r of rows) {
    if (r.kind !== 'battle') continue;
    const at = r.key.lastIndexOf(':'); const encounter = r.key.slice(0, at), result = r.key.slice(at + 1);
    const e = map.get(encounter) ?? { encounter, lost: 0, won: 0 };
    if (result === 'lost') e.lost += r.count; else if (result === 'won') e.won += r.count;
    map.set(encounter, e);
  }
  return [...map.values()].filter(e => e.lost > 0).sort((a, b) => b.lost - a.lost || a.encounter.localeCompare(b.encounter)).slice(0, limit);
}

export type Level = 'good' | 'warning' | 'critical';
export interface Alert { level: Level; text: string }

// What needs the GM's eye first. `reachable`: the overview answered; `pageContent`: the content version this page was
// built with (`__CONTENT_VERSION__`).
export function alerts(input: { reachable: boolean; latencyMs: number; overview: AdminOverview | null; days: readonly DayActivity[];
  chat: ChatAdmin | null; boss: WorldBossStatus | null; pageContent: string; now: number }): Alert[] {
  const out: Alert[] = [];
  const o = input.overview;
  if (!input.reachable || !o) return [{ level: 'critical', text: 'ติดต่อเซิร์ฟเวอร์ไม่ได้ หรือบัญชีนี้ไม่ใช่ผู้ดูแล' }];
  if (input.latencyMs > 2000) out.push({ level: 'warning', text: `เซิร์ฟเวอร์ตอบช้า ${Math.round(input.latencyMs)} ms` });
  if (o.server.contentVersion && input.pageContent && o.server.contentVersion !== input.pageContent)
    out.push({ level: o.server.previousVersions.includes(input.pageContent) ? 'warning' : 'critical',
      text: `เวอร์ชันเนื้อหาไม่ตรงกัน: เซิร์ฟเวอร์ ${o.server.contentVersion} · หน้าเว็บ ${input.pageContent}` });
  if (o.server.previousUntil && o.server.previousUntil > input.now) out.push({ level: 'warning', text: 'อยู่ในช่วงผ่อนผันหลังอัปเดต: ยังรับเครื่องที่ใช้เวอร์ชันเก่า' });
  if (o.server.chat === 'closed') out.push({ level: 'warning', text: 'แชทปิดอยู่ (ไม่มีเซิร์ฟเวอร์แชท)' });
  if (!o.server.worldBoss || !input.boss) out.push({ level: 'warning', text: 'อ่านสถานะบอสโลกไม่ได้' });
  const today = input.days.at(-1), earlier = input.days.slice(0, -1);
  const avg = earlier.length ? earlier.reduce((a, d) => a + d.errors, 0) / earlier.length : 0;
  if (today && today.errors >= 10 && today.errors > avg * 2) out.push({ level: 'warning', text: `ข้อผิดพลาดจากอุปกรณ์วันนี้ ${today.errors} ครั้ง (เฉลี่ย ${avg.toFixed(1)}/วัน)` });
  const waiting = input.chat?.rows.filter(r => r.reports > 0 && !r.hidden).length ?? 0;
  if (waiting) out.push({ level: 'warning', text: `ข้อความแชทถูกรายงานรอตรวจ ${waiting} ข้อความ` });
  if (o.feedback.last7d.bug) out.push({ level: 'warning', text: `ผู้เล่นแจ้งบั๊ก ${o.feedback.last7d.bug} เรื่องใน 7 วัน` });
  if (o.players.byStatus.deleting) out.push({ level: 'good', text: `บัญชีรอลบ ${o.players.byStatus.deleting} บัญชี (ลบเองเมื่อครบกำหนด)` });
  if (!out.some(a => a.level !== 'good')) out.unshift({ level: 'good', text: 'ระบบปกติ ไม่มีเรื่องเร่งด่วน' });
  return out;
}
