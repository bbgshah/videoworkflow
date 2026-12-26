-- Dedupe owner-approved account-specific notifications. No mail body, raw keys,
-- passwords or OAuth credentials are stored. No public service write route.
CREATE TABLE IF NOT EXISTS project_mail_events (
 event_key TEXT PRIMARY KEY,
 profile TEXT NOT NULL,
 recipient TEXT NOT NULL,
 kind TEXT NOT NULL,
 template_version INTEGER NOT NULL,
 status TEXT NOT NULL CHECK (status IN ('pending','sending','sent','uncertain','cancelled')),
 created TEXT NOT NULL,
 updated TEXT NOT NULL,
 message_id TEXT
);
CREATE INDEX IF NOT EXISTS project_mail_events_status ON project_mail_events(status,updated);
