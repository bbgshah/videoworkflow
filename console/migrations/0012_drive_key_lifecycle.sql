-- Owner-revoked email identities remain tombstoned even after reconnect.
CREATE TABLE drive_key_lifecycle (
 email TEXT PRIMARY KEY,
 profile TEXT NOT NULL,
 folder_id TEXT NOT NULL,
 key_file_id TEXT NOT NULL,
 key_created TEXT NOT NULL,
 job TEXT NOT NULL,
 status TEXT NOT NULL CHECK(status IN ('revoke_pending','revoked','generate_pending','generated')),
 updated TEXT NOT NULL,
 result TEXT NOT NULL DEFAULT '',
 next_md5 TEXT,
 next_size INTEGER,
 next_verifier TEXT,
 next_created TEXT,
 next_file_id TEXT
);
--> statement-breakpoint
CREATE TRIGGER drive_lifecycle_revoke_insert AFTER INSERT ON drive_key_lifecycle
WHEN NEW.status='revoke_pending'
BEGIN
 DELETE FROM drive_access_sessions WHERE profile=NEW.profile AND email=NEW.email;
 DELETE FROM drive_access_keys WHERE profile=NEW.profile AND email=NEW.email AND folder_id=NEW.folder_id AND key_file_id=NEW.key_file_id AND created=NEW.key_created;
 DELETE FROM drive_onboarding WHERE profile=NEW.profile AND email=NEW.email;
END;
--> statement-breakpoint
CREATE TRIGGER drive_lifecycle_revoke_update AFTER UPDATE OF status ON drive_key_lifecycle
WHEN NEW.status='revoke_pending' AND OLD.status='generated'
BEGIN
 DELETE FROM drive_access_sessions WHERE profile=NEW.profile AND email=NEW.email;
 DELETE FROM drive_access_keys WHERE profile=NEW.profile AND email=NEW.email AND folder_id=NEW.folder_id AND key_file_id=NEW.key_file_id AND created=NEW.key_created;
 DELETE FROM drive_onboarding WHERE profile=NEW.profile AND email=NEW.email;
END;
--> statement-breakpoint
CREATE TRIGGER drive_lifecycle_guard_registration BEFORE INSERT ON drive_access_keys
WHEN EXISTS(SELECT 1 FROM drive_key_lifecycle WHERE email=NEW.email AND status!='generated')
BEGIN
 SELECT RAISE(ABORT,'Drive key has been revoked');
END;
--> statement-breakpoint
CREATE TRIGGER drive_lifecycle_guard_reassociation BEFORE UPDATE OF profile,email ON drive_access_keys
WHEN EXISTS(SELECT 1 FROM drive_key_lifecycle WHERE email=NEW.email AND status!='generated')
BEGIN
 SELECT RAISE(ABORT,'Drive key has been revoked');
END;
--> statement-breakpoint
CREATE TRIGGER drive_lifecycle_guard_rotation BEFORE INSERT ON drive_key_rotations
WHEN NOT EXISTS(SELECT 1 FROM drive_access_keys k WHERE k.profile=NEW.profile AND k.email=NEW.email AND k.created=NEW.key_created AND k.folder_id=NEW.folder_id AND k.key_file_id=NEW.key_file_id)
BEGIN
 SELECT RAISE(ABORT,'Drive registration changed');
END;
--> statement-breakpoint
-- Registration and completion are one transaction; a collision aborts both.
CREATE TRIGGER drive_lifecycle_complete_generation AFTER UPDATE OF status ON drive_key_lifecycle
WHEN OLD.status='generate_pending' AND NEW.status='generated'
BEGIN
 SELECT CASE WHEN EXISTS(SELECT 1 FROM drive_access_keys WHERE profile=NEW.profile OR email=NEW.email) OR NEW.next_verifier IS NULL OR NEW.next_created IS NULL OR NEW.next_file_id IS NULL THEN RAISE(ABORT,'Drive generation conflict') END;
 INSERT INTO drive_access_keys(profile,email,verifier,folder_id,key_file_id,created) VALUES(NEW.profile,NEW.email,NEW.next_verifier,NEW.folder_id,NEW.next_file_id,NEW.next_created);
 DELETE FROM drive_access_sessions WHERE profile=NEW.profile AND email=NEW.email;
 UPDATE drive_key_lifecycle SET key_file_id=NEW.next_file_id,key_created=NEW.next_created,next_verifier=NULL,next_md5=NULL,next_size=NULL,next_created=NULL,next_file_id=NULL WHERE email=NEW.email;
END;
