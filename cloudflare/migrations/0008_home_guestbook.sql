-- PET-HOME H4 (OD-64, docs/design/PET_HOME_PLAN_TH.md): the pet home's guestbook. A mutual friend writes a short note
-- to `owner_id`'s home (works while the owner is offline); the owner reads and deletes them. Kept to the newest
-- GUESTBOOK.keep per home; removed with either account when it is purged (deletion.ts, HOME_PURGE).
CREATE TABLE home_guestbook (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_id TEXT NOT NULL,
  author_id TEXT NOT NULL,
  body TEXT NOT NULL,
  at INTEGER NOT NULL
);
CREATE INDEX home_guestbook_owner ON home_guestbook(owner_id, id);
CREATE INDEX home_guestbook_author ON home_guestbook(author_id, at);
