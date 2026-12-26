-- Owner-confirmed account key replacement queue; plaintext never enters D1.
CREATE TABLE IF NOT EXISTS drive_key_rotations (
 id TEXT PRIMARY KEY,
 profile TEXT NOT NULL,
 email TEXT NOT NULL,
 folder_id TEXT NOT NULL,
 key_file_id TEXT NOT NULL,
 key_created TEXT NOT NULL,
 status TEXT NOT NULL CHECK (status IN ('pending','processing','completed','blocked')),
 created TEXT NOT NULL,
 updated TEXT NOT NULL,
 result TEXT NOT NULL DEFAULT '',
 old_md5 TEXT,
 next_md5 TEXT,
 next_size INTEGER,
 next_verifier TEXT,
 next_created TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS drive_key_rotation_one_active
ON drive_key_rotations(profile) WHERE status IN ('pending','processing');
