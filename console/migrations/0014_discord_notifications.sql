-- Private owner-controlled Discord setup and notification delivery; disabled by default.
CREATE TABLE discord_notification_config (
 id INTEGER PRIMARY KEY CHECK(id=1),
 generation INTEGER NOT NULL DEFAULT 1 CHECK(generation>=1),
 guild_id TEXT,
 channel_id TEXT,
 enabled INTEGER NOT NULL DEFAULT 0 CHECK(enabled IN (0,1)),
 category_mask INTEGER NOT NULL DEFAULT 0 CHECK(category_mask BETWEEN 0 AND 31),
 setup_hash TEXT,
 setup_session TEXT,
 setup_expires INTEGER,
 last_interaction TEXT,
 cooldown_until INTEGER NOT NULL DEFAULT 0,
 updated INTEGER NOT NULL DEFAULT 0,
 CHECK((guild_id IS NULL)=(channel_id IS NULL)),
 CHECK(enabled=0 OR (channel_id IS NOT NULL AND category_mask>0))
);
INSERT INTO discord_notification_config(id) VALUES(1);
CREATE TABLE discord_notice_outbox (
 event_id TEXT PRIMARY KEY CHECK(length(event_id) BETWEEN 1 AND 256),
 generation INTEGER NOT NULL,
 category TEXT NOT NULL CHECK(category IN ('run_connected','stage_completed','handoff','approval_waiting','workflow_complete','test')),
 status TEXT NOT NULL CHECK(status IN ('pending','sending','accepted','uncertain','failed','cancelled')),
 attempts INTEGER NOT NULL DEFAULT 0 CHECK(attempts BETWEEN 0 AND 3),
 created INTEGER NOT NULL,
 updated INTEGER NOT NULL,
 next_attempt INTEGER NOT NULL
);
CREATE INDEX discord_notice_due ON discord_notice_outbox(status,next_attempt,created);
CREATE INDEX discord_notice_created ON discord_notice_outbox(created);
