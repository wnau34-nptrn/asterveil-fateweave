import { SAVE_VERSION } from '../../src/core/save/expedition-save';
import { SESSION_HEADER } from '../../src/server/account-object';
import { sha256Hex } from '../../src/server/accounts';
import { CONTENT_HEADER, handle } from '../../src/server/api';
import { chapterOne } from '../../src/content/world/chapter1';
import { MAPS } from '../../src/content/world/maps';
import { newProfile } from '../../src/core/world/profile';
import type { PetBook, Profile } from '../../src/core/world/types';
import type { Server } from './server-fakes';

// PET-HOME H4 tests: give a server account a game whose pet home is open (every map cleared, some pets), through the
// real one-time import (`/v1/import`), as a player's local save would arrive.
export function homeProfile(name: string, pets: PetBook, patch: Partial<Profile> = {}): Profile {
  const p = newProfile(chapterOne, 17, ['guardian', 'tracer', 'weaver', 'healer']); p.tutorialDone = true; p.cleared = MAPS.map(m => m.id);
  p.commander = { name, crest: 'star', color: 'gold', camp: `ค่าย${name}` }; p.pets = pets;
  p.guides = Object.fromEntries(chapterOne.guides.map(g => [g.id, 'skipped' as const]));
  return { ...p, ...patch };
}
export async function importHome(s: Server, token: string, content: string, session: string, profile: Profile, api = 'https://api.test'): Promise<number> {
  const headers = { Authorization: `Bearer ${token}`, [CONTENT_HEADER]: content, [SESSION_HEADER]: session, 'Content-Type': 'application/json' };
  s.clock.t += 1000; await handle(new Request(`${api}/v1/session`, { method: 'POST', headers }), s.deps);
  const payload = JSON.stringify({ version: SAVE_VERSION, profile, run: null }); const sha = await sha256Hex(payload);
  const body = { format: 1, requestId: `imp_${sha.slice(0, 40)}`, baseRevision: 0, saveVersion: SAVE_VERSION, payload, payloadBytes: new TextEncoder().encode(payload).byteLength, payloadSha256: sha };
  s.clock.t += 12_000;
  return (await handle(new Request(`${api}/v1/import`, { method: 'POST', headers, body: JSON.stringify(body) }), s.deps)).status;
}
