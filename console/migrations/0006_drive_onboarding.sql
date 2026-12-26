-- Recovery journal for account setup. No plaintext keys or presented proofs.
CREATE TABLE IF NOT EXISTS drive_onboarding (
 profile TEXT PRIMARY KEY,
 email TEXT NOT NULL,
 folder_id TEXT NOT NULL,
 verifier TEXT NOT NULL,
 content_md5 TEXT NOT NULL,
 content_size INTEGER NOT NULL,
 created TEXT NOT NULL
);
