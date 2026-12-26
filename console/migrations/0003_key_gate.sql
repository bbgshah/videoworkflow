CREATE TABLE owner_key (id INTEGER PRIMARY KEY CHECK(id=1), salt TEXT NOT NULL, verifier TEXT, invite_hash TEXT, invite_expires INTEGER);
CREATE TABLE owner_sessions (id TEXT PRIMARY KEY, expires INTEGER NOT NULL);
CREATE INDEX owner_sessions_expiry ON owner_sessions(expires);
CREATE TABLE auth_rate (id TEXT PRIMARY KEY, bucket INTEGER NOT NULL, count INTEGER NOT NULL);
CREATE TABLE sync_inbox (id TEXT PRIMARY KEY, payload TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending', created TEXT NOT NULL, updated TEXT NOT NULL, result TEXT);
CREATE INDEX sync_inbox_pending ON sync_inbox(status,created);
