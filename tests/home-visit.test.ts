import { describe, expect, it } from 'vitest';
import { chapterOne as home } from '../src/content/world/chapter1';
import { MAPS as maps } from '../src/content/world/maps';
import { buyFurniture, placeFurniture, setHomeHero, setPetOut } from '../src/core/world/home';
import { GUESTBOOK, homeVisitView, parseHomeVisit } from '../src/core/world/home-visit';
import { newProfile } from '../src/core/world/profile';
import { handle } from '../src/server/api';
import { purgeDue } from '../src/server/deletion';
import { server, VERSION, type Server } from './fixtures/server-fakes';
import { homeProfile, importHome } from './fixtures/home-owner';

// PET-HOME H4 (OD-64): visits by mutual friends and the guestbook, through the real Worker routes on SQLite (D1).
describe('home visit view (pure)', () => {
  it('shows only the layout, the home hero, pets out and a waiting egg; the device accepts only known values', () => {
    let p = newProfile(home, 17, ['guardian', 'tracer']); p.tutorialDone = true; p.cleared = maps.map(m => m.id); p.bank.gold = 999;
    p.pets = { eggs: 1, shards: 4, owned: [{ kind: 'meadow_fox', level: 3, exp: 1 }, { kind: 'thicket_piglet', level: 1, exp: 0 }], chosen: 'meadow_fox', from: [] };
    p = buyFurniture(p, maps, home, 'rug_b').profile; p = placeFurniture(p, maps, home, 'rug_b', { col: 9, row: 3 }, true).profile;
    p = setHomeHero(p, maps, home, 'tracer').profile; p = setPetOut(p, maps, home, 'thicket_piglet', false).profile;
    const v = homeVisitView(p, home, maps);
    expect(homeVisitView(p, home, maps)).toEqual({ open: true, hero: 'tracer', placed: p.home!.placed, pets: [{ kind: 'meadow_fox', level: 3 }], egg: true });
    expect(JSON.stringify(v)).not.toMatch(/gold|bank|shards|company|commander/);
    expect(homeVisitView(null, home)).toMatchObject({ open: false, pets: [] });
    expect(homeVisitView(newProfile(home, 1, ['guardian']), home, maps).open).toBe(false); // pets locked: the home is closed
    const heroes = ['guardian', 'tracer'];
    expect(parseHomeVisit(JSON.parse(JSON.stringify(v)), home, heroes)).toEqual(v);
    for (const bad of [{ ...v, open: false }, { ...v, hero: 'x' }, { ...v, pets: [{ kind: 'dragon', level: 1 }] }, { ...v, placed: [{ ...v.placed[0], id: 'sofa' }] }, { ...v, pets: [{ kind: 'meadow_fox', level: 99 }] }, null, 7])
      expect(parseHomeVisit(bad, home, heroes)).toBeUndefined();
  });
});

const IP = '198.51.100.9';
const headers = (token: string, json = false) => ({ Authorization: `Bearer ${token}`, 'CF-Connecting-IP': IP, ...(json ? { 'Content-Type': 'application/json' } : {}) });
const call = (s: Server, path: string, init: RequestInit = {}) => { s.clock.t += 3000; return handle(new Request(`https://api.test${path}`, init), s.deps); };
let ipn = 0;
async function guest(s: Server) { return await (await call(s, '/v1/guest', { method: 'POST', headers: { 'CF-Connecting-IP': `203.0.113.${++ipn % 250}` } })).json() as { accountId: string; token: string }; }
const post = (s: Server, token: string, path: string, body: unknown) => call(s, path, { method: 'POST', headers: headers(token, true), body: JSON.stringify(body) });
const get = (s: Server, token: string, path: string) => call(s, path, { headers: headers(token) });
const friendsOf = async (s: Server, token: string) => await (await get(s, token, '/v1/friends')).json() as { code: string; friends: { ref: string }[]; incoming: { ref: string }[] };
async function befriend(s: Server, a: { token: string }, b: { token: string }) {
  await post(s, a.token, '/v1/friends/request', { code: (await friendsOf(s, b.token)).code });
  await post(s, b.token, '/v1/friends/respond', { ref: (await friendsOf(s, b.token)).incoming[0]!.ref, accept: true });
  return { aRef: (await friendsOf(s, a.token)).friends.at(-1)!.ref, bRef: (await friendsOf(s, b.token)).friends.at(-1)!.ref };
}
interface Book { entries: { id: number; handle: string; body: string; mine: boolean }[]; owner: boolean }

describe('home visits through the Worker', () => {
  it('a mutual friend opens the home (owner offline) and writes the guestbook; others get the same not_friends', async () => {
    const s = server(); const a = await guest(s); const b = await guest(s); const c = await guest(s);
    const { aRef } = await befriend(s, a, b); // a names b by aRef
    expect((await get(s, a.token, `/v1/home/visit?friend=${aRef}`)).status).toBe(404); // b has no open home yet
    expect(await importHome(s, b.token, VERSION, 'b'.repeat(32), homeProfile('บุญ', { eggs: 0, shards: 0, owned: [{ kind: 'meadow_fox', level: 2, exp: 0 }], chosen: 'meadow_fox', from: [] }))).toBe(201);
    const visit = await get(s, a.token, `/v1/home/visit?friend=${aRef}`); expect(visit.status).toBe(200);
    const v = await visit.json() as { handle: string; home: unknown };
    expect(typeof v.handle).toBe('string'); expect(parseHomeVisit(v.home, home, ['guardian'])).toMatchObject({ open: true, hero: 'guardian', pets: [{ kind: 'meadow_fox', level: 2 }] });
    expect((await get(s, c.token, `/v1/home/visit?friend=${aRef}`)).status).toBe(403); // someone else's ref names nothing
    expect((await get(s, a.token, '/v1/home/visit?friend=zz')).status).toBe(400);
    const w = await post(s, a.token, '/v1/home/guestbook/write', { friend: aRef, text: '  บ้านน่ารักมาก  ' }); expect(w.status).toBe(201);
    expect((await post(s, a.token, '/v1/home/guestbook/write', { friend: aRef, text: 'www.spam.com' })).status).toBe(400);
    expect((await post(s, a.token, '/v1/home/guestbook/write', { friend: aRef, text: 'x'.repeat(GUESTBOOK.maxChars + 1) })).status).toBe(400);
    const seen = await (await get(s, a.token, `/v1/home/guestbook?friend=${aRef}`)).json() as Book;
    expect(seen.owner).toBe(false); expect(seen.entries.map(e => [e.body, e.mine])).toEqual([['บ้านน่ารักมาก', true]]);
    const own = await (await get(s, b.token, '/v1/home/guestbook')).json() as Book;
    expect(own.owner).toBe(true); expect(own.entries[0]!.mine).toBe(false);
    // Only the owner deletes; a visitor's delete names nothing in their own home.
    expect((await post(s, a.token, '/v1/home/guestbook/delete', { id: own.entries[0]!.id })).status).toBe(404);
    expect((await post(s, b.token, '/v1/home/guestbook/delete', { id: own.entries[0]!.id })).status).toBe(200);
    expect((await (await get(s, b.token, '/v1/home/guestbook')).json() as Book).entries).toEqual([]);
  });
  it('a block or removal ends visits; the daily cap per home holds; purge removes the notes', async () => {
    const s = server(); const a = await guest(s); const b = await guest(s);
    const { aRef, bRef } = await befriend(s, a, b);
    expect((await post(s, a.token, '/v1/home/guestbook/write', { friend: aRef, text: 'ยังไม่เปิด' })).status).toBe(404); // home_closed
    await importHome(s, b.token, VERSION, 'b'.repeat(32), homeProfile('บุญ', { eggs: 0, shards: 0, owned: [], from: [] }));
    for (let i = 0; i < GUESTBOOK.perHomePerDay; i++) { s.clock.t += 20_000; expect((await post(s, a.token, '/v1/home/guestbook/write', { friend: aRef, text: `โน้ต ${i}` })).status).toBe(201); }
    s.clock.t += 20_000; expect((await post(s, a.token, '/v1/home/guestbook/write', { friend: aRef, text: 'อีก' })).status).toBe(429);
    expect((await post(s, b.token, '/v1/friends/block', { ref: bRef })).status).toBe(200);
    expect((await get(s, a.token, `/v1/home/visit?friend=${aRef}`)).status).toBe(403);
    expect((await post(s, a.token, '/v1/home/guestbook/write', { friend: aRef, text: 'หลังบล็อก' })).status).toBe(403);
    s.d1.db.prepare("UPDATE accounts SET status = 'deleting', delete_after = 0 WHERE id = ?").run(a.accountId);
    await purgeDue(s.d1, async () => true, s.clock.t + 10 * 86_400_000);
    expect(s.d1.db.prepare('SELECT COUNT(*) AS n FROM home_guestbook').get()).toEqual({ n: 0 });
  });
});
