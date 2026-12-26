-- Device/session metadata is subordinate to existing authenticated sessions.
-- Do not preserve a history after expiration, logout, or key/session revocation.
CREATE TABLE session_info (
  display_id TEXT PRIMARY KEY,
  owner_id TEXT UNIQUE REFERENCES owner_sessions(id) ON DELETE CASCADE,
  drive_id TEXT UNIQUE REFERENCES drive_access_sessions(id) ON DELETE CASCADE,
  login_at INTEGER,
  first_seen INTEGER NOT NULL,
  last_seen INTEGER NOT NULL,
  browser TEXT,
  os TEXT,
  device TEXT,
  city TEXT,
  region TEXT,
  country TEXT,
  CHECK ((owner_id IS NOT NULL AND drive_id IS NULL) OR (owner_id IS NULL AND drive_id IS NOT NULL))
);
CREATE INDEX session_info_last_seen ON session_info(last_seen);
