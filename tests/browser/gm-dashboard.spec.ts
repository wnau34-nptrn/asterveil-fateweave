import { test, expect, type Page } from '@playwright/test';

// GM dashboard (owner 2026-12-05): gm.html reads the admin routes with this browser's game account. The API is mocked
// here (the server side is covered by tests/server-telemetry.test.ts); the page must draw every block and act on chat.
const API = 'https://api.gm.test';
const shots = 'docs/validation/gm-dashboard';
const DAY = 86_400_000;
const bkk = (at: number) => new Date(at + 7 * 3600_000).toISOString().slice(0, 10);

async function open(page: Page, overviewStatus = 200): Promise<{ hidden: number[]; muted: string[] }> {
  const now = Date.now(); const acted = { hidden: [] as number[], muted: [] as string[] };
  const telemetry = Array.from({ length: 14 }, (_, i) => [
    { day: bkk(now - i * DAY), kind: 'session', key: 'enter', count: 40 + ((i * 17) % 35) },
    { day: bkk(now - i * DAY), kind: 'run_start', key: 'crystal-mine', count: 12 + (i % 5) },
    { day: bkk(now - i * DAY), kind: 'battle', key: 'mine-giant:lost', count: 2 + (i % 3) },
    { day: bkk(now - i * DAY), kind: 'battle', key: 'mine-giant:won', count: 5 },
  ]).flat().concat([{ day: bkk(now), kind: 'client_error', key: 'network:battle', count: 3 }, { day: bkk(now - DAY), kind: 'client_error', key: 'js_error:lobby', count: 1 }]);
  const chatRows = [{ id: 7, account: 'acc-bad', handle: 'ค่ายทดสอบ#12', text: 'ข้อความที่ถูกรายงาน', at: now - 3600_000, hidden: null as string | null, reports: 2, reasons: ['spam'] }];
  await page.route(`${API}/v1/**`, async route => {
    const url = new URL(route.request().url()); const path = url.pathname;
    const body = route.request().postDataJSON() as Record<string, unknown> | null;
    if (path === '/v1/admin/overview') return overviewStatus === 200 ? route.fulfill({ json: {
      at: now, dbMs: 4,
      server: { contentVersion: 'x', previousVersions: [], previousUntil: null, chat: 'all', friends: true, worldBoss: true, legacyImport: false, google: true },
      players: { total: 1284, byStatus: { guest: 911, linked: 368, deleting: 3, suspended: 2 }, new1d: 21, new7d: 143, active2d: 402, active7d: 690, admins: 2 },
      feedback: { total: 57, last7d: { bug: 4, balance: 3, idea: 6, other: 1 } },
      audit: [{ action: 'overview_read', target: 'dashboard', result: 'players:1284', at: now - 60_000 }, { action: 'chat_mute', target: 'acc-old', result: 'ok', at: now - 7200_000 }],
    } }) : route.fulfill({ status: overviewStatus, json: { error: 'forbidden' } });
    if (path === '/v1/account') return route.fulfill({ json: { accountId: 'acc-me-123', status: 'guest', google: false, recoveryCodeAt: null } });
    if (path === '/v1/admin/telemetry') return route.fulfill({ json: { days: 14, rows: telemetry } });
    if (path === '/v1/admin/feedback') return route.fulfill({ json: { rows: [
      { id: 57, accountId: 'acc-1234567890', category: 'bug', text: 'กดปุ่มสกิลแล้วค้างตอนสู้ยักษ์ผลึก', place: 'battle', contentVersion: 'x', at: now - 1800_000 },
      { id: 56, accountId: 'acc-2234567890', category: 'idea', text: 'อยากให้มีโหมดเร่งความเร็วการต่อสู้', place: 'lobby', contentVersion: 'x', at: now - 5 * 3600_000 },
      { id: 55, accountId: 'acc-3234567890', category: 'balance', text: 'บอสแผนที่ 5 ยากไปนิด', place: 'world', contentVersion: 'x', at: now - DAY },
    ] } });
    if (path === '/v1/admin/chat') return route.fulfill({ json: { rows: chatRows, mutes: acted.muted.map(a => ({ account: a, until: now + 3600_000 })) } });
    if (path === '/v1/admin/chat/hide') { acted.hidden.push(body!.id as number); chatRows[0]!.hidden = body!.hidden ? 'admin' : null; return route.fulfill({ json: { ok: true } }); }
    if (path === '/v1/admin/chat/mute') { acted.muted.push(body!.accountId as string); return route.fulfill({ json: { until: now + 3600_000 } }); }
    if (path === '/v1/worldboss') return route.fulfill({ json: { week: 2971, current: null, last: null, bars: [
      { boss: 'kragmor', week: 2971, hp: 100000, left: 62000, accounts: 88, attempts: 240 }, { boss: 'valdrakk', week: 2971, hp: 100000, left: 15000, accounts: 120, attempts: 410 }] } });
    return route.fulfill({ status: 404, json: { error: 'not_found' } });
  });
  await page.addInitScript(api => { localStorage.setItem('fateweave-server', api); localStorage.setItem(`fateweave-server-token:${api}`, `${'a'.repeat(32)}.${'b'.repeat(64)}`); }, API);
  await page.goto('./gm.html');
  return acted;
}

test('GM dashboard: server, players, activity, errors, feedback, reported chat and audit', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.message));
  await page.setViewportSize({ width: 390, height: 844 });
  const acted = await open(page);
  await expect(page.locator('#gm-server')).toBeVisible();
  await expect(page.locator('.gm-status')).toContainText('ออนไลน์');
  await expect(page.locator('.gm-tile').first()).toContainText('1,284');
  await expect(page.locator('.gm-chart li')).toHaveCount(14);
  await expect(page.locator('.gm-bars li')).toHaveCount(2);
  await expect(page.locator('#gm-errors ~ table')).toContainText('เครือข่าย');
  await expect(page.locator('#gm-battles ~ table')).toContainText('mine-giant');
  // The page was built with another content version than the mocked server's: flagged first.
  await expect(page.locator('.gm-alert').first()).toHaveAttribute('data-level', 'critical');
  await expect(page.locator('.gm-alert')).toContainText(['เวอร์ชันเนื้อหาไม่ตรงกัน']);
  await page.screenshot({ path: `${shots}/gm-top-390.png` });
  // Feedback: filter by category.
  await expect(page.locator('#gm-feedback ~ .gm-feedback li')).toHaveCount(3);
  await page.locator('[data-gm="filter"][data-cat="bug"]').click();
  await expect(page.locator('#gm-feedback ~ .gm-feedback li')).toHaveCount(1);
  await expect(page.locator('#gm-feedback ~ .gm-feedback li')).toContainText('ค้าง');
  // Reported chat: hide and mute go to the admin routes, then the list reloads.
  await page.locator('[data-gm="hide"]').click();
  await expect(page.locator('[data-gm="hide"]')).toHaveText('คืนข้อความ'); expect(acted.hidden).toEqual([7]);
  await page.locator('[data-gm="mute"][data-minutes="60"]').click();
  await expect(page.locator('#gm-chat ~ .gm-note')).toContainText('ปิดเสียงอยู่ 1 บัญชี'); expect(acted.muted).toEqual(['acc-bad']);
  for (const b of await page.locator('.gm button:visible').all()) expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await page.locator('#gm-feedback').scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${shots}/gm-feedback-390.png` });
  await page.setViewportSize({ width: 1280, height: 900 }); await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: `${shots}/gm-desktop-1280.png` });
  expect(errors).toEqual([]);
});

test('GM dashboard: a non-admin account sees how to get access', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, 403);
  await expect(page.locator('.gm-denied')).toContainText('ไม่ใช่ผู้ดูแล'); await expect(page.locator('.gm-denied')).toContainText('acc-me-123');
  await expect(page.locator('#gm-server')).toHaveCount(0);
});
