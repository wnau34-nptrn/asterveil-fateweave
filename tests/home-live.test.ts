import { describe, expect, it } from 'vitest';
import { chapterOne as home } from '../src/content/world/chapter1';
import { checkMove, fullBudget, LIVE, LIVE_PROTOCOL, pace, parseClientMessage, parseServerMessage, PetRoute, type ServerMessage } from '../src/core/world/home-live';
import { blockedAt, homeBlocks, HOME_FLOOR, HOME_SPAWN } from '../src/core/world/pet-home';
import { homeOf } from '../src/core/world/home';
import { handle, roomRefusal } from '../src/server/api';
import { fireRoomAlarms, server, VERSION, type FakeRoomSocket, type Server } from './fixtures/server-fakes';
import { homeProfile, importHome } from './fixtures/home-owner';

// PET-HOME H5 (OD-64): the live room — protocol, movement check and the pets' shared route (pure), then the Worker's
// checks and the `HomeRoom` object through the real routes (fake sockets, SQLite D1).
const blocks = homeBlocks(homeOf({}, home.home), home.home);
const kinds = home.pets.kinds.map(k => k.id);

describe('live room protocol (pure)', () => {
  it('reads only well-formed device messages', () => {
    expect(parseClientMessage('{"t":"move","x":40,"y":70,"face":"left"}', kinds)).toEqual({ t: 'move', x: 40, y: 70, face: 'left' });
    expect(parseClientMessage('{"t":"pose","pose":"sit"}', kinds)).toEqual({ t: 'pose', pose: 'sit' });
    expect(parseClientMessage('{"t":"petMood","pet":"meadow_fox","mood":"love"}', kinds)).toMatchObject({ pet: 'meadow_fox' });
    for (const bad of ['nope', '7', '{"t":"move","x":"1","y":2,"face":"left"}', '{"t":"move","x":1,"y":2,"face":"up"}', '{"t":"pose","pose":"dance"}',
      '{"t":"petMood","pet":"dragon","mood":"love"}', '{"t":"petMood","pet":"meadow_fox","mood":"angry"}', '{"t":"teleport"}', `{"t":"ping","pad":"${'x'.repeat(LIVE.maxBytes)}"}`])
      expect(parseClientMessage(bad, kinds)).toBeUndefined();
    const snap: ServerMessage = { t: 'snapshot', you: '0000abcd', now: 5, max: 4, pets: { seed: 9, t0: 1, kinds: ['meadow_fox'] }, people: [{ id: '0000abcd', handle: 'ค่าย#1', hero: 'guardian', role: 'owner', x: 50, y: 76, face: 'right', pose: 'stand' }] };
    expect(parseServerMessage(JSON.stringify(snap), ['guardian'], kinds)).toEqual(snap);
    expect(parseServerMessage(JSON.stringify({ ...snap, people: [{ ...snap.people[0], hero: 'x' }] }), ['guardian'], kinds)).toBeUndefined();
    expect(parseServerMessage('{"t":"refused","reason":"room_full"}', [], kinds)).toEqual({ t: 'refused', reason: 'room_full' });
    expect(parseServerMessage('{"t":"refused","reason":"whatever"}', [], kinds)).toBeUndefined();
  });

  it('accepts walking speed (with a short burst), refuses faster moves, off-floor and furniture', () => {
    const from = { ...HOME_SPAWN }; const full = fullBudget();
    expect(checkMove(from, { x: from.x - 3, y: from.y }, full, 150, blocks).ok).toBe(true);
    // A burst after a quiet second: up to `burstSeconds` of walking at once, no more.
    expect(checkMove(from, { x: from.x - LIVE.walkSpeed, y: from.y }, full, 1000, blocks).ok).toBe(true);
    expect(checkMove(from, { x: from.x - 40, y: from.y }, full, 1000, blocks).ok).toBe(false);
    // An empty budget refills at the walk speed: 0.1 s allows ~3 %, not 10 %.
    expect(checkMove(from, { x: from.x - 10, y: from.y }, 0, 100, blocks).ok).toBe(false);
    expect(checkMove(from, { x: from.x - 3, y: from.y }, 0, 100, blocks).ok).toBe(true);
    expect(checkMove(from, { x: from.x, y: HOME_FLOOR.y1 + 2 }, full, 1000, blocks).ok).toBe(false);
    const nest = blocks[0]!; const inNest = { x: (nest.x0 + nest.x1) / 2, y: (nest.y0 + nest.y1) / 2 };
    expect(checkMove(inNest, inNest, full, 1000, blocks).ok).toBe(false);
  });

  it('paces messages: drop above the rate, close far above it', () => {
    let p; const out: string[] = [];
    for (let i = 0; i < LIVE.closeAt + 1; i++) { const r = pace(p, 1000); p = r.pace; out.push(r.verdict); }
    expect(out.slice(0, LIVE.perSecond).every(v => v === 'ok')).toBe(true);
    expect(out[LIVE.perSecond]).toBe('drop'); expect(out.at(-1)).toBe('close');
    expect(pace(p, 2000).verdict).toBe('ok'); // a new second
  });

  it('every device computes the same pet walk from the seed, never inside furniture', () => {
    const a = new PetRoute(1234, 'meadow_fox', blocks), b = new PetRoute(1234, 'meadow_fox', blocks), c = new PetRoute(1235, 'meadow_fox', blocks);
    const late = new PetRoute(1234, 'meadow_fox', blocks); // joined later: asks for a late time first
    let moved = 0, differs = 0;
    for (let t = 0; t < 120; t += .25) {
      const p = a.at(t).point; expect(b.at(t).point).toEqual(p); expect(blockedAt(p, blocks)).toBe(false);
      expect(p.x).toBeGreaterThanOrEqual(HOME_FLOOR.x0); expect(p.y).toBeLessThanOrEqual(HOME_FLOOR.y1);
      if (a.at(t).seg.kind !== 'rest') moved++; if (Math.hypot(c.at(t).point.x - p.x, c.at(t).point.y - p.y) > 1) differs++;
    }
    for (let t = 120; t <= 300; t += .5) a.at(t); // a device that was there all along
    expect(late.at(300).point).toEqual(a.at(300).point);
    expect(moved).toBeGreaterThan(40); expect(differs).toBeGreaterThan(100);
    expect(new PetRoute(1234, 'thicket_piglet', blocks).at(10).point).not.toEqual(a.at(10).point); // each pet its own walk
  });
});

// ---- Through the Worker and the room object.
const call = (s: Server, path: string, init: RequestInit = {}) => { s.clock.t += 300; return handle(new Request(`https://api.test${path}`, init), s.deps); };
let ipn = 0;
async function guest(s: Server) { return await (await call(s, '/v1/guest', { method: 'POST', headers: { 'CF-Connecting-IP': `203.0.113.${++ipn % 250}` } })).json() as { accountId: string; token: string }; }
const post = (s: Server, token: string, path: string, body: unknown) => call(s, path, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const friendsOf = async (s: Server, token: string) => await (await call(s, '/v1/friends', { headers: { Authorization: `Bearer ${token}` } })).json() as { code: string; friends: { ref: string }[]; incoming: { ref: string }[] };
async function befriend(s: Server, a: { token: string }, b: { token: string }): Promise<string> {
  await post(s, a.token, '/v1/friends/request', { code: (await friendsOf(s, b.token)).code });
  await post(s, b.token, '/v1/friends/respond', { ref: (await friendsOf(s, b.token)).incoming[0]!.ref, accept: true });
  return (await friendsOf(s, a.token)).friends.at(-1)!.ref; // how a names b
}
const upgrade = (token: string | undefined, extra: Record<string, string> = {}) => ({ Upgrade: 'websocket', 'Sec-WebSocket-Protocol': token === undefined ? LIVE_PROTOCOL : `${LIVE_PROTOCOL}, bearer.${token}`, ...extra });
async function enter(s: Server, token: string | undefined, ref?: string): Promise<{ status: number; error?: string; ws?: FakeRoomSocket }> {
  const r = await call(s, `/v1/home/room${ref ? `?friend=${ref}` : ''}`, { headers: upgrade(token) });
  const ws = (r as Response & { webSocket?: FakeRoomSocket }).webSocket;
  return ws ? { status: r.status, ws } : { status: r.status, error: (await r.json() as { error: string }).error };
}
async function ownerWithHome(s: Server) {
  const b = await guest(s);
  const owned = (['meadow_fox', 'thicket_piglet'] as const).map(kind => ({ kind, level: 2, exp: 0 }));
  expect(await importHome(s, b.token, VERSION, 'b'.repeat(32), homeProfile('บุญ', { eggs: 0, shards: 0, owned, chosen: 'meadow_fox', from: [] }))).toBe(201);
  return b;
}
const people = (ws: FakeRoomSocket) => ws.last('snapshot')!.people;

describe('live room through the Worker', () => {
  it('checks the switch, the upgrade, the token, the friendship and the open home before the room sees anyone', async () => {
    const s = server(); const a = await guest(s); const b = await guest(s); const c = await guest(s);
    const ref = await befriend(s, a, b);
    expect(await enter(s, a.token, ref)).toMatchObject({ status: 404, error: 'home_closed' }); // b has no open home
    await importHome(s, b.token, VERSION, 'b'.repeat(32), homeProfile('บุญ', { eggs: 0, shards: 0, owned: [{ kind: 'meadow_fox', level: 1, exp: 0 }], chosen: 'meadow_fox', from: [] }));
    expect(await enter(s, undefined, ref)).toMatchObject({ status: 401 });
    expect(await enter(s, c.token, ref)).toMatchObject({ status: 403, error: 'not_friends' });
    expect((await call(s, `/v1/home/room?friend=${ref}`, { headers: { Authorization: `Bearer ${a.token}` } })).status).toBe(401); // no subprotocol token
    expect((await call(s, `/v1/home/room?friend=${ref}`, { headers: { 'Sec-WebSocket-Protocol': `${LIVE_PROTOCOL}, bearer.${a.token}` } })).status).toBe(426);
    expect((await call(s, `/v1/home/room?friend=${ref}`, { headers: upgrade(a.token, { Origin: 'https://evil.example' }) })).status).toBe(403);
    s.deps.petHome = false; expect(await enter(s, a.token, ref)).toMatchObject({ status: 403, error: 'live_off' }); s.deps.petHome = true;
    s.deps.friends = false; expect(await enter(s, a.token, ref)).toMatchObject({ status: 403, error: 'friends_off' }); s.deps.friends = true;
    // A block either way ends visits.
    await post(s, b.token, '/v1/friends/block', { ref: (await friendsOf(s, b.token)).friends[0]!.ref });
    expect(await enter(s, a.token, ref)).toMatchObject({ status: 403, error: 'not_friends' });
    expect(roomRefusal(403, 'not_friends')).toBe('not_friends'); expect(roomRefusal(429, 'rate_limited')).toBe('rate_limited'); expect(roomRefusal(401, undefined)).toBe('unauthorized'); expect(roomRefusal(500, 'x')).toBe('closed');
  });

  it('the owner and a friend see each other join, walk, pose and play with pets; bad moves are corrected', async () => {
    const s = server(); const a = await guest(s); const b = await ownerWithHome(s); const ref = await befriend(s, a, b);
    const owner = (await enter(s, b.token)).ws!;
    const snap = owner.last('snapshot')!;
    expect(snap.people).toHaveLength(1); expect(snap.people[0]).toMatchObject({ role: 'owner', hero: 'guardian', x: HOME_SPAWN.x, y: HOME_SPAWN.y });
    expect(snap.pets.kinds).toEqual(['meadow_fox', 'thicket_piglet']); expect(snap.max).toBe(LIVE.maxGuests);
    const guestWs = (await enter(s, a.token, ref)).ws!;
    const gs = guestWs.last('snapshot')!; expect(gs.people).toHaveLength(2); expect(gs.pets).toEqual(snap.pets); // the same pet walk
    const me = gs.you; expect(owner.last('join')!.person).toMatchObject({ id: me, role: 'guest' });
    // Nothing on the wire names an account.
    for (const m of [...owner.sent, ...guestWs.sent]) expect(JSON.stringify(m)).not.toMatch(new RegExp(`${a.accountId}|${b.accountId}`));
    s.clock.t += 500; await guestWs.say({ t: 'move', x: 46, y: 75, face: 'left' });
    expect(owner.last('move')).toEqual({ t: 'move', id: me, x: 46, y: 75, face: 'left' });
    s.clock.t += 50; await guestWs.say({ t: 'move', x: 10, y: 60, face: 'left' }); // 36 % in 50 ms after a burst
    expect(guestWs.last('you')).toEqual({ t: 'you', x: 46, y: 75 }); expect(owner.last('move')!.x).toBe(46);
    s.clock.t += 2000; await guestWs.say({ t: 'move', x: 46, y: 30, face: 'left' }); // the back wall
    expect(owner.sent.filter(m => m.t === 'move')).toHaveLength(1);
    await guestWs.say({ t: 'pose', pose: 'cheer' }); expect(owner.last('pose')).toEqual({ t: 'pose', id: me, pose: 'cheer' });
    await guestWs.say({ t: 'petMood', pet: 'meadow_fox', mood: 'love' }); expect(owner.last('petMood')).toMatchObject({ id: me, pet: 'meadow_fox', mood: 'love' });
    await guestWs.say({ t: 'petMood', pet: 'meadow_fox', mood: 'yum' }); expect(owner.sent.filter(m => m.t === 'petMood')).toHaveLength(1); // guests cannot feed
    await guestWs.say({ t: 'refresh' }); expect(owner.last('room')).toBeUndefined(); // only the owner refreshes
    await guestWs.say({ t: 'ping' }); expect(guestWs.last('pong')).toBeDefined();
  });

  it('at most four guests; a fifth is told the room is full', async () => {
    const s = server(); const b = await ownerWithHome(s); const owner = (await enter(s, b.token)).ws!;
    const guests = [];
    for (let i = 0; i < LIVE.maxGuests + 1; i++) { const g = await guest(s); guests.push({ g, ref: await befriend(s, g, b) }); }
    for (const { g, ref } of guests.slice(0, LIVE.maxGuests)) expect((await enter(s, g.token, ref)).ws!.last('snapshot')).toBeDefined();
    const fifth = (await enter(s, guests[4]!.g.token, guests[4]!.ref)).ws!;
    expect(fifth.sent).toEqual([{ t: 'refused', reason: 'room_full' }]); expect(fifth.closedWith).toEqual({ code: 4003, reason: 'room_full' });
    expect(owner.sent.filter(m => m.t === 'join')).toHaveLength(LIVE.maxGuests);
    // One leaves (goodbye): the fifth gets in.
    const first = s.rooms.get(b.accountId)!.sockets.find(x => x.last('snapshot') && x !== owner)!;
    await first.drop(1000); expect(owner.last('leave')).toBeDefined();
    expect((await enter(s, guests[4]!.g.token, guests[4]!.ref)).ws!.last('snapshot')!.people).toHaveLength(LIVE.maxGuests + 1);
  });

  it('a dropped connection waits as away, comes back with the same id, or leaves after the grace; a second page replaces the first', async () => {
    const s = server(); const a = await guest(s); const b = await ownerWithHome(s); const ref = await befriend(s, a, b);
    const owner = (await enter(s, b.token)).ws!; let g = (await enter(s, a.token, ref)).ws!; const id = g.last('snapshot')!.you;
    s.clock.t += 1000; await g.say({ t: 'move', x: 40, y: 70, face: 'left' });
    await g.drop(1006); expect(owner.last('away')).toEqual({ t: 'away', id, away: true });
    s.clock.t += LIVE.awayMs / 2; g = (await enter(s, a.token, ref)).ws!;
    expect(g.last('snapshot')!.you).toBe(id); expect(people(g)).toHaveLength(2); // the same person, not a copy
    expect(people(g).find(p => p.id === id)).toMatchObject({ x: 40, y: 70 }); // back where they were
    // A second page of the same account: the first ends quietly, still one person.
    const g2 = (await enter(s, a.token, ref)).ws!;
    expect(g.closedWith?.reason).toBe('replaced'); expect(g2.last('snapshot')!.you).toBe(id); expect(people(g2)).toHaveLength(2);
    await g.drop(1006); expect(owner.last('away')).toEqual({ t: 'away', id, away: true }); // only the first drop was announced
    // Drop and stay away: gone after the grace.
    await g2.drop(1006); expect(owner.sent.filter(m => m.t === 'away')).toHaveLength(2);
    s.clock.t += LIVE.awayMs - 1; await fireRoomAlarms(s); expect(owner.last('leave')).toBeUndefined();
    s.clock.t += 2; await fireRoomAlarms(s); expect(owner.last('leave')).toEqual({ t: 'leave', id });
  });

  it('the owner refreshes the room after changing it; a flood closes the socket; an empty room forgets its pets', async () => {
    const s = server(); const b = await ownerWithHome(s); const owner = (await enter(s, b.token)).ws!;
    const seed = owner.last('snapshot')!.pets.seed;
    s.clock.t += 1000; await owner.say({ t: 'refresh' });
    const room = owner.last('room')!; expect(room.pets.kinds).toEqual(['meadow_fox', 'thicket_piglet']); expect(room.pets.t0).toBe(s.clock.t);
    expect(room.pets.seed).not.toBe(seed);
    for (let i = 0; i < LIVE.closeAt + 1; i++) await owner.say({ t: 'ping' });
    expect(owner.closedWith).toEqual({ code: 4029, reason: 'rate_limited' });
    expect(s.rooms.get(b.accountId)!.store.has('meta')).toBe(false); // nobody left: next visit starts a new walk
  });
});
