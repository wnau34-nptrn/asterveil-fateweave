import { expect, test, type Browser, type Page, type Route } from '@playwright/test';
import { contentVersion } from '../../scripts/content-version.mjs';
import { handle, roomRefusal } from '../../src/server/api';
import { BEARER_PROTOCOL, LIVE_PROTOCOL, REFUSAL_CLOSE } from '../../src/core/world/home-live';
import { server, type FakeRoomSocket, type Server } from '../fixtures/server-fakes';
import { homeProfile, importHome } from '../fixtures/home-owner';
import { homeOf } from '../../src/core/world/home';
import { chapterOne } from '../../src/content/world/chapter1';

// PET-HOME H5 (OD-64) at 390 px: two players through one real Worker and one `HomeRoom` in this process. B (owner) is in
// their home; A visits from the friend list; each sees the other walk, the same pets on the same route, and a cheer.
// The page's WebSocket is bridged to the fake room (`routeWebSocket`); the fake clock runs in real time so the room's
// speed check sees real walking.
const API = 'https://api.test';
const SHOTS = 'docs/validation/pets/pet-home';

function realClock(s: Server): void {
  const start = Date.now(); let extra = 1_000_000;
  Object.defineProperty(s.clock, 't', { get: () => Date.now() - start + extra, set: (v: number) => { extra += v - (Date.now() - start + extra); } });
}
async function route(page: Page, s: Server, token: string, origin: string): Promise<void> {
  await page.route(`${API}/**`, async (r: Route) => {
    const req = r.request(); const body = req.postData() ?? undefined;
    const response = await handle(new Request(req.url(), { method: req.method(), headers: await req.allHeaders(), ...(body !== undefined && req.method() !== 'GET' ? { body } : {}) }), s.deps);
    await r.fulfill({ status: response.status, headers: Object.fromEntries(response.headers), body: Buffer.from(await response.arrayBuffer()) });
  });
  // The page cannot show us its subprotocols here, so the bridge adds this player's token the way the device sends it.
  await page.routeWebSocket(/\/v1\/home\/room/, async ws => {
    const r = await handle(new Request(ws.url().replace(/^ws/, 'http'), { headers: { Upgrade: 'websocket', Origin: origin, 'Sec-WebSocket-Protocol': `${LIVE_PROTOCOL}, ${BEARER_PROTOCOL}${token}` } }), s.deps);
    const sock = (r as Response & { webSocket?: FakeRoomSocket }).webSocket;
    if (!sock) { const reason = roomRefusal(r.status, (await r.json() as { error?: string }).error); ws.send(JSON.stringify({ t: 'refused', reason })); await ws.close({ code: REFUSAL_CLOSE[reason], reason }); return; }
    sock.listen(text => ws.send(text), (code, reason) => void ws.close({ code, reason }));
    ws.onMessage(m => { if (typeof m === 'string') void sock.say(m); });
    ws.onClose(code => void sock.drop(code ?? 1006));
  });
}
const api = (s: Server, path: string, token: string, body?: unknown) => { s.clock.t += 3000; return handle(new Request(`${API}${path}`, { method: body === undefined ? 'GET' : 'POST', headers: { Authorization: `Bearer ${token}`, 'CF-Connecting-IP': '198.51.100.7', 'Content-Type': 'application/json' }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) }), s.deps); };
async function befriend(s: Server, a: { token: string }, b: { token: string }): Promise<void> {
  const code = (await (await api(s, '/v1/friends', b.token)).json() as { code: string }).code;
  expect((await api(s, '/v1/friends/request', a.token, { code })).status).toBe(201);
  const ref = (await (await api(s, '/v1/friends', b.token)).json() as { incoming: { ref: string }[] }).incoming[0]!.ref;
  expect((await api(s, '/v1/friends/respond', b.token, { ref, accept: true })).status).toBe(200);
}
async function camp(browser: Browser, s: Server, token: string, base: string): Promise<Page> {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, baseURL: base, reducedMotion: 'no-preference' }); // walking is what this checks
  const page = await ctx.newPage(); await route(page, s, token, new URL(base).origin);
  await page.addInitScript(([k, v]) => { localStorage.setItem(k!, v!); }, [`fateweave-server-token:${API}`, token]);
  await page.goto(`./?server=${encodeURIComponent(API)}`);
  await page.locator('#continue').click();
  await expect(page.locator('#lobby-chat')).toBeEnabled();
  page.setDefaultTimeout(10_000);
  return page;
}
const spot = (page: Page, sel: string) => page.locator(sel).evaluate(e => ({ x: parseFloat((e as HTMLElement).style.left), y: parseFloat((e as HTMLElement).style.top) }));

test('pet home live room: owner and visiting friend see each other walk and cheer, with the same pets', async ({ browser }, info) => {
  test.setTimeout(180_000);
  const s = server(undefined, contentVersion()); realClock(s);
  const base = info.project.use.baseURL ?? 'http://127.0.0.1:5173/';
  s.deps.allowedOrigins = [new URL(base).origin];
  const guest = async (n: number) => await (await handle(new Request(`${API}/v1/guest`, { method: 'POST', headers: { 'CF-Connecting-IP': `203.0.113.${n}` } }), s.deps)).json() as { accountId: string; token: string };
  const owned = (['meadow_fox', 'thicket_piglet', 'rift_crystal_moth'] as const).map(kind => ({ kind, level: 2, exp: 0 }));
  const a = await guest(1); const b = await guest(2);
  expect(await importHome(s, a.token, contentVersion(), '1'.repeat(32), homeProfile('อารี', { eggs: 0, shards: 0, owned: [], from: [] }, { home: { ...homeOf({}, chapterOne.home), hero: 'tracer' } }), API)).toBe(201);
  expect(await importHome(s, b.token, contentVersion(), '2'.repeat(32), homeProfile('บุญ', { eggs: 1, shards: 0, owned, chosen: 'meadow_fox', from: [] }), API)).toBe(201);
  await befriend(s, a, b);

  // B is at home.
  const pb = await camp(browser, s, b.token, base);
  await pb.locator('#pet-den').click(); await expect(pb.locator('#pet-home')).toBeVisible();
  await expect(pb.locator('#pet-home-live')).toHaveText(/ห้องสด · 1 คน/);
  // A visits from the friend list and lands in the live room with B.
  const pa = await camp(browser, s, a.token, base);
  await pa.locator('#lobby-chat').click(); await pa.locator('[data-chat-tab="dm"]').click();
  await pa.locator('[data-friend="visit"]').click();
  await expect(pa.locator('#pet-home.visiting')).toBeVisible();
  await expect(pa.locator('#pet-home-live')).toHaveText(/ห้องสด · 2 คน/); await expect(pb.locator('#pet-home-live')).toHaveText(/ห้องสด · 2 คน/);
  await expect(pa.locator('.home-avatar.remote')).toHaveCount(1); await expect(pb.locator('.home-avatar.remote')).toHaveCount(1);
  await expect(pa.locator('.home-avatar.remote .home-name')).toContainText('🏠');

  // A walks left; B sees A's avatar arrive there.
  const room = await pa.locator('#pet-home-room').boundingBox();
  await pa.locator('#pet-home-room').dispatchEvent('click', { clientX: room!.x + room!.width * .25, clientY: room!.y + room!.height * .70, bubbles: true });
  await expect.poll(async () => (await spot(pb, '.home-avatar.remote')).x, { timeout: 8000 }).toBeLessThan(30);
  // Once A stops, B shows A exactly where A is.
  await expect(pa.locator('#home-avatar')).not.toHaveAttribute('data-pose', 'walk');
  await expect.poll(async () => { const m = await spot(pa, '#home-avatar'), r = await spot(pb, '.home-avatar.remote'); return Math.hypot(m.x - r.x, m.y - r.y); }).toBeLessThan(0.5);
  // B walks right; A sees it.
  await pb.locator('#pet-home-room').dispatchEvent('click', { clientX: room!.x + room!.width * .78, clientY: room!.y + room!.height * .66, bubbles: true });
  await expect.poll(async () => (await spot(pa, '.home-avatar.remote')).x, { timeout: 8000 }).toBeGreaterThan(70);

  // Both devices walk the pets on the room's route: the same spots (within a short walk) at the same moment.
  for (const kind of ['meadow_fox', 'thicket_piglet', 'rift_crystal_moth']) {
    const [p1, p2] = await Promise.all([spot(pa, `#home-pet-${kind}`), spot(pb, `#home-pet-${kind}`)]);
    expect(Math.hypot(p1.x - p2.x, p1.y - p2.y)).toBeLessThan(6);
  }
  // A cheers: B sees the cheer.
  await pa.locator('#home-cheer').click();
  await expect(pb.locator('.home-avatar.remote.cheering')).toHaveCount(1);
  await pa.waitForTimeout(500);
  await pb.screenshot({ path: `${SHOTS}/home-live-owner-390.png` });
  await pa.screenshot({ path: `${SHOTS}/home-live-guest-390.png` });

  // A leaves (goodbye): gone at once from B's room. Offline-only pages never open a socket (covered by the H1–H4 specs).
  await pa.locator('#pet-home-back').click();
  await expect(pb.locator('.home-avatar.remote')).toHaveCount(0); await expect(pb.locator('#pet-home-live')).toHaveText(/ห้องสด · 1 คน/);
});
