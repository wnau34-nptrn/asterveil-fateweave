import { GUESTBOOK } from '../core/world/home-visit';
import type { D1Like } from './accounts';

// PET-HOME H4 (OD-64, docs/design/PET_HOME_PLAN_TH.md §H4): the pet home's guestbook in D1 (migration 0008). Only the
// Worker calls these, with the account it authenticated; it checks the friendship (`mutualFriend`) before a visitor
// reads or writes, and turns author ids into chat handles before answering (the device never sees an account id).

export interface GuestbookRow { id: number; author: string; body: string; at: number }

// The home's notes, newest first (at most `GUESTBOOK.keep`, which is all that is kept).
export async function guestbook(db: D1Like, owner: string): Promise<GuestbookRow[]> {
  return (await db.prepare('SELECT id, author_id AS author, body, at FROM home_guestbook WHERE owner_id = ? ORDER BY id DESC LIMIT ?')
    .bind(owner, GUESTBOOK.keep).all<GuestbookRow>()).results;
}

// A note from `author` to `owner`'s home (the body already filtered). At most `perHomePerDay` notes from one author to
// one home in 24 hours; the home keeps its newest `keep` notes.
export async function writeGuestbook(db: D1Like, owner: string, author: string, body: string, now: number): Promise<'written' | 'daily_limit'> {
  const n = (await db.prepare('SELECT COUNT(*) AS n FROM home_guestbook WHERE owner_id = ? AND author_id = ? AND at > ?')
    .bind(owner, author, now - 86_400_000).first<{ n: number }>())!.n;
  if (n >= GUESTBOOK.perHomePerDay) return 'daily_limit';
  await db.batch([
    db.prepare('INSERT INTO home_guestbook (owner_id, author_id, body, at) VALUES (?, ?, ?, ?)').bind(owner, author, body, now),
    db.prepare('DELETE FROM home_guestbook WHERE owner_id = ?1 AND id NOT IN (SELECT id FROM home_guestbook WHERE owner_id = ?1 ORDER BY id DESC LIMIT ?2)').bind(owner, GUESTBOOK.keep),
  ]);
  return 'written';
}

// The owner removes a note from their own home (another home's note names nothing).
export async function deleteGuestbook(db: D1Like, owner: string, id: number): Promise<boolean> {
  const row = await db.prepare('SELECT 1 AS ok FROM home_guestbook WHERE owner_id = ? AND id = ?').bind(owner, id).first<{ ok: number }>();
  if (!row) return false;
  await db.prepare('DELETE FROM home_guestbook WHERE owner_id = ? AND id = ?').bind(owner, id).run();
  return true;
}

// Account purge (deletion.ts): the account's own guestbook and every note it wrote elsewhere.
export const HOME_PURGE: readonly (readonly [string, string])[] = [['home_guestbook', 'owner_id = ?1 OR author_id = ?1']];
