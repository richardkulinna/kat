CREATE TABLE IF NOT EXISTS kulinna_accounts (
  username TEXT PRIMARY KEY NOT NULL,
  password TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('owner', 'admin', 'member')),
  products INTEGER NOT NULL DEFAULT 0 CHECK (products BETWEEN 0 AND 3),
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
  must_change INTEGER NOT NULL DEFAULT 0 CHECK (must_change IN (0, 1)),
  password_version INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS kulinna_one_owner
  ON kulinna_accounts(role) WHERE role = 'owner';

CREATE TABLE IF NOT EXISTS kulinna_sessions (
  id TEXT PRIMARY KEY NOT NULL,
  token_hash TEXT UNIQUE,
  username TEXT NOT NULL REFERENCES kulinna_accounts(username) ON DELETE CASCADE,
  password_version INTEGER NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('browser', 'toolkit')),
  installation TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS kulinna_sessions_user ON kulinna_sessions(username, expires);

CREATE TABLE IF NOT EXISTS kulinna_pairings (
  code TEXT PRIMARY KEY NOT NULL,
  proof TEXT UNIQUE NOT NULL,
  installation TEXT NOT NULL,
  expires INTEGER NOT NULL,
  session_id TEXT
);

CREATE TABLE IF NOT EXISTS kulinna_account_limits (
  key TEXT PRIMARY KEY NOT NULL,
  hits INTEGER NOT NULL,
  expires INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS kulinna_account_events (
  name TEXT PRIMARY KEY NOT NULL,
  completed_at INTEGER NOT NULL
);
