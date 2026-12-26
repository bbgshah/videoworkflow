-- Queue retries/backoff; existing queued rows continue to be immediately eligible.
ALTER TABLE sync_inbox ADD COLUMN attempts INTEGER NOT NULL DEFAULT 0;
ALTER TABLE sync_inbox ADD COLUMN next_attempt TEXT;
ALTER TABLE sync_inbox ADD COLUMN failure_kind TEXT;
CREATE INDEX sync_inbox_due ON sync_inbox(status,next_attempt,created);
-- Bounded private workflow checkpoints. No keys, sessions, tokens, Drive inventory or analytics.
CREATE TABLE IF NOT EXISTS run_checkpoints (
 id TEXT PRIMARY KEY,
 payload TEXT NOT NULL,
 run_count INTEGER NOT NULL,
 created TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS run_checkpoints_created ON run_checkpoints(created);
-- Retain distinct generations for a run ID that was deleted and recreated.
CREATE TABLE IF NOT EXISTS run_lifecycle (
 run TEXT PRIMARY KEY,
 generation INTEGER NOT NULL CHECK(generation>=1),
 active INTEGER NOT NULL DEFAULT 1,
 updated TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS handoffs_run ON handoffs(run);
