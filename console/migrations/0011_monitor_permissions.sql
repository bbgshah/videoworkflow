-- Explicit monitor-only roles for current verified Drive identities.
-- A missing row is None; migration never grants any account access.
CREATE TABLE monitor_permissions (
 profile TEXT PRIMARY KEY,
 email TEXT NOT NULL,
 mode TEXT NOT NULL CHECK(mode IN ('full','read_only','none')),
 updated TEXT NOT NULL
);
--> statement-breakpoint
-- Identity-level grant survives ordinary same-identity key rotation.
-- Disconnection/reassociation is an atomic invalidation, not a paused grant.
CREATE TRIGGER monitor_permission_profile_changed
AFTER UPDATE OF id,email,active ON drive_profiles
WHEN NEW.active!=1 OR OLD.id!=NEW.id OR lower(OLD.email)!=lower(NEW.email)
BEGIN
 DELETE FROM monitor_permissions WHERE profile=OLD.id;
END;
--> statement-breakpoint
CREATE TRIGGER monitor_permission_profile_deleted
AFTER DELETE ON drive_profiles
BEGIN
 DELETE FROM monitor_permissions WHERE profile=OLD.id;
END;
--> statement-breakpoint
CREATE TRIGGER monitor_permission_key_identity_changed
AFTER UPDATE OF profile,email ON drive_access_keys
WHEN OLD.profile!=NEW.profile OR OLD.email!=NEW.email
BEGIN
 DELETE FROM monitor_permissions WHERE profile=OLD.profile;
END;
