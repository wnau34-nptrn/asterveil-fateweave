import { expect, test, type Browser, type Page, type Route } from '@playwright/test';
import { contentVersion } from '../../scripts/content-version.mjs';
import { SESSION_HEADER } from '../../src/server/account-object';
import { CONTENT_HEADER, handle } from '../../src/server/api';
import { server, type Server } from '../fixtures/server-fakes';
import { homeProfile, importHome } from '../fixtures/home-owner';

// PET-HOME H4 (OD-64) at 390 px: two players through one real Worker in this process (as friends-od56.spec.ts). A visits
// B's home from the friend list (B is not playing), walks, writes in the guestbook; B opens their own home and deletes it.
const API = 'https://api.test';
const SHOTS = 'docs/validation/pets/pet-home';

async function route(page: Page, s: Server): Promise<void> {
  await page.route(`${API}/**`, async (r: Route) => {
    const req = r.request(); const body = req.postData() ?? undefined; s.clock.t += 1000;
    const response = await handle(new Request(req.url(), { method: req.method(), headers: await req.allHeaders(), ...(body !== undefined && req.method() !== 'GET' ? { body } : {}) }), s.deps);
    await r.fulfill({ status: response.status, headers: Object.fromEntries(response.headers), body: Buffer.from(await response.arrayBuffer()) });
  });
}
const api = (s: Server, path: string, token: string, body?: unknown) => { s.clock.t += 3000; return handle(new Request(`${API}${path}`, { method: body === undefined ? 'GET' : 'POST', headers: { Authorization: `Bearer ${token}`, 'CF-Connecting-IP': '198.51.100.7', 'Content-Type': 'application/json' }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) }), s.deps); };
async function player(s: Server, name: string, n: number) {
  const g = await (await handle(new Request(`${API}/v1/guest`, { method: 'POST', headers: { 'CF-Connecting-IP': `203.0.113.${n}` } }), s.deps)).json() as { accountId: string; token: string };
  const headers = { Authorization: `Bearer ${g.token}`, [CONTENT_HEADER]: contentVersion(), [SESSION_HEADER]: String(n).repeat(32).slice(0, 32), 'Content-Type': 'application/json' };
  const r = await handle(new Request(`${API}/v1/command`, { method: 'POST', headers, body: JSON.stringify({ requestId: `setup-request-00000${n}`, seq: 1, command: { kind: 'createCommander', commander: { name, crest: 'star', color: 'gold', camp: `ค่าย${name}` }, replace: false } }) }), s.deps);
  expect(r.status).toBe(200);
  return g;
}
async function befriend(s: Server, a: { token: string }, b: { token: string }): Promise<void> {
  const code = (await (await api(s, '/v1/friends', b.token)).json() as { code: string }).code;
  expect((await api(s, '/v1/friends/request', a.token, { code })).status).toBe(201);
  const ref = (await (await api(s, '/v1/friends', b.token)).json() as { incoming: { ref: string }[] }).incoming[0]!.ref;
  expect((await api(s, '/v1/friends/respond', b.token, { ref, accept: true })).status).toBe(200);
}
async function camp(browser: Browser, s: Server, token: string, base: string): Promise<Page> {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, baseURL: base });
  const page = await ctx.newPage(); await route(page, s);
  await page.addInitScript(([k, v]) => { localStorage.setItem(k!, v!); }, [`fateweave-server-token:${API}`, token]);
  await page.goto(`./?server=${encodeURIComponent(API)}`);
  await page.locator('#continue').click();
  await expect(page.locator('#lobby-chat')).toBeEnabled();
  return page;
}

test('pet home visit: a friend opens the home from the friend list, writes the guestbook; the owner reads and deletes', async ({ browser }, info) => {
  test.setTimeout(180_000);
  const s = server(undefined, contentVersion());
  const base = info.project.use.baseURL ?? 'http://127.0.0.1:5173/';
  s.deps.allowedOrigins = [new URL(base).origin];
  const a = await player(s, 'อารี', 1);
  // B's camp has the pet home open, three pets out and a small rug moved (a v75 layout), imported as a local save.
  const b = await (await handle(new Request(`${API}/v1/guest`, { method: 'POST', headers: { 'CF-Connecting-IP': '203.0.113.2' } }), s.deps)).json() as { accountId: string; token: string };
  const owned = (['meadow_fox', 'thicket_piglet', 'rift_crystal_moth'] as const).map(kind => ({ kind, level: 2, exp: 0 }));
  expect(await importHome(s, b.token, contentVersion(), '2'.repeat(32), homeProfile('บุญ', { eggs: 1, shards: 0, owned, chosen: 'meadow_fox', from: [] }), API)).toBe(201);
  await befriend(s, a, b);
  // A visits B (B has no page open: the home comes from B's stored game).
  const pa = await camp(browser, s, a.token, base); pa.setDefaultTimeout(10_000);
  await pa.locator('#lobby-chat').click(); await pa.locator('[data-chat-tab="dm"]').click();
  const visit = pa.locator('[data-friend="visit"]'); await expect(visit).toHaveCount(1);
  // The list re-renders on every poll (the button is replaced), so measure with a retry.
  await expect.poll(async () => (await visit.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(44);
  await visit.click();
  await expect(pa.locator('#pet-home.visiting')).toBeVisible(); await expect(pa.locator('#chat-dialog')).toBeHidden();
  await expect(pa.locator('#pet-home-title')).toContainText('เต็นท์ของ'); await expect(pa.locator('.home-hud')).toBeHidden();
  await expect(pa.locator('.home-piece')).toHaveCount(4); await expect(pa.locator('.home-pet')).toHaveCount(3); // B's room and pets
  await expect(pa.locator('.home-nest')).toHaveAttribute('data-egg', 'true');
  await pa.waitForFunction(() => [...document.querySelectorAll<HTMLElement>('.home-pet .pet-sprite')].every(e => getComputedStyle(e).backgroundImage !== 'none')); await pa.waitForTimeout(600);
  await pa.screenshot({ path: `${SHOTS}/home-visit-390.png` });
  await pa.locator('#pet-home-room').dispatchEvent('click', { clientX: 120, clientY: 600, bubbles: true });
  await pa.locator('#pet-home-book').click(); await expect(pa.locator('#home-book-empty')).toBeVisible();
  await pa.locator('#home-book-text').fill('www.spam.com'); await pa.locator('#home-book-send').click();
  await expect(pa.locator('#home-book-why')).toContainText('ลิงก์');
  await pa.locator('#home-book-text').fill('บ้านน่ารักมาก แวะมาเยี่ยมนะ'); await pa.locator('#home-book-send').click();
  await expect(pa.locator('#home-book-list li')).toHaveCount(1); await expect(pa.locator('#home-book-list')).toContainText('บ้านน่ารักมาก');
  for (const el of await pa.locator('#pet-home button:visible, #pet-home input:visible').all()) expect((await el.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await pa.screenshot({ path: `${SHOTS}/home-visit-guestbook-390.png` });
  await pa.locator('#pet-home-back').click(); await expect(pa.locator('#pet-home')).toHaveCount(0);
  // B opens their own home: the note is there, B deletes it.
  const pb = await camp(browser, s, b.token, base); pb.setDefaultTimeout(10_000);
  await pb.locator('#pet-den').click(); await pb.locator('#pet-home-book').click();
  await expect(pb.locator('#home-book-list li')).toHaveCount(1); await expect(pb.locator('#home-book-form')).toHaveCount(0);
  await pb.screenshot({ path: `${SHOTS}/home-guestbook-owner-390.png` });
  await pb.locator('[data-home="book-delete"]').click(); await expect(pb.locator('#home-book-empty')).toBeVisible();
});
