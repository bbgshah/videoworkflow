CREATE TABLE IF NOT EXISTS drive_access_keys (
 profile TEXT PRIMARY KEY,
 email TEXT NOT NULL,
 verifier TEXT NOT NULL,
 folder_id TEXT NOT NULL,
 key_file_id TEXT NOT NULL,
 created TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS drive_access_email ON drive_access_keys(email);
CREATE TABLE IF NOT EXISTS drive_access_sessions (
 id TEXT PRIMARY KEY,
 profile TEXT NOT NULL,
 email TEXT NOT NULL,
 key_created TEXT NOT NULL,
 expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS drive_access_session_expiry ON drive_access_sessions(expires);
CREATE TABLE IF NOT EXISTS managed_drive_run_folders (
 profile TEXT NOT NULL,
 run TEXT NOT NULL,
 folder_id TEXT NOT NULL,
 root_id TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'active',
 created TEXT NOT NULL,
 updated TEXT NOT NULL,
 PRIMARY KEY(profile, run)
);
