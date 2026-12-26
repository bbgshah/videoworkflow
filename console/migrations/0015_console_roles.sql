-- Existing identity-level grants keep their explicit mode; missing remains None.
-- No credentials, plaintext proofs or implicit grants are created.
CREATE TABLE console_stepup (
 id TEXT PRIMARY KEY,
 session_id TEXT NOT NULL,
 profile TEXT NOT NULL,
 key_created TEXT NOT NULL,
 role_updated TEXT NOT NULL,
 action TEXT NOT NULL,
 payload_hash TEXT NOT NULL,
 owner_revision TEXT,
 expires INTEGER NOT NULL
);
CREATE INDEX console_stepup_expiry ON console_stepup(expires);
CREATE INDEX console_stepup_session ON console_stepup(session_id);
ALTER TABLE discord_notification_config ADD COLUMN setup_scope TEXT NOT NULL DEFAULT 'owner' CHECK(setup_scope IN ('owner','drive'));
ALTER TABLE discord_notification_config ADD COLUMN setup_role_updated TEXT;
ALTER TABLE requests ADD COLUMN actor_session TEXT;
ALTER TABLE requests ADD COLUMN actor_role_updated TEXT;
ALTER TABLE requests ADD COLUMN actor_key_created TEXT;
ALTER TABLE requests ADD COLUMN actor_target_email TEXT;
ALTER TABLE requests ADD COLUMN actor_target_key_created TEXT;
ALTER TABLE requests ADD COLUMN actor_run_epoch INTEGER;
ALTER TABLE requests ADD COLUMN actor_run_head TEXT;
ALTER TABLE requests ADD COLUMN claim_id TEXT;
ALTER TABLE requests ADD COLUMN claim_expires INTEGER;
CREATE INDEX console_delegated_requests ON requests(actor_session,status);
CREATE TRIGGER console_delegated_role_changed
AFTER UPDATE OF mode,updated,email ON monitor_permissions
WHEN OLD.mode!=NEW.mode OR OLD.updated!=NEW.updated OR OLD.email!=NEW.email
BEGIN
 UPDATE requests SET status='cancelled',result='Delegated authorization changed',updated=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE status='pending' AND actor_session IN (SELECT id FROM drive_access_sessions WHERE profile=OLD.profile);
 UPDATE push_subscriptions SET active=0 WHERE actor IN (SELECT 'console-delegated:'||id FROM drive_access_sessions WHERE profile=OLD.profile);
END;
CREATE TRIGGER console_delegated_role_deleted AFTER DELETE ON monitor_permissions
BEGIN
 UPDATE requests SET status='cancelled',result='Delegated authorization removed',updated=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE status='pending' AND actor_session IN (SELECT id FROM drive_access_sessions WHERE profile=OLD.profile);
 UPDATE push_subscriptions SET active=0 WHERE actor IN (SELECT 'console-delegated:'||id FROM drive_access_sessions WHERE profile=OLD.profile);
END;
CREATE TRIGGER console_delegated_session_deleted AFTER DELETE ON drive_access_sessions
BEGIN
 UPDATE requests SET status='cancelled',result='Delegated session ended',updated=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE status='pending' AND actor_session=OLD.id;
 UPDATE push_subscriptions SET active=0 WHERE actor='console-delegated:'||OLD.id;
END;
CREATE TRIGGER console_master_key_changed AFTER UPDATE OF salt,verifier ON owner_key
WHEN OLD.verifier IS NOT NULL AND (OLD.salt!=NEW.salt OR OLD.verifier!=NEW.verifier)
BEGIN
 DELETE FROM owner_sessions;
END;

-- The old canonical browser actor was not attributable to a master session.
-- Retain rows and history; explicit re-opt-in will bind the exact device.
UPDATE push_subscriptions SET active=0 WHERE actor='cloudflare-owner';
CREATE TRIGGER console_master_session_deleted AFTER DELETE ON owner_sessions
BEGIN
 UPDATE push_subscriptions SET active=0 WHERE actor='console-master:'||OLD.id;
END;
