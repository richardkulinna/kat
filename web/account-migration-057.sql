CREATE TABLE IF NOT EXISTS kulinna_toolkit_preferences (
  username TEXT NOT NULL REFERENCES kulinna_accounts(username) ON DELETE CASCADE,
  preference TEXT NOT NULL,
  value TEXT NOT NULL,
  revision INTEGER NOT NULL CHECK (revision > 0),
  source TEXT NOT NULL CHECK (source IN ('desktop', 'web')),
  PRIMARY KEY (username, preference)
);
