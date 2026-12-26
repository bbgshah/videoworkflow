CREATE TABLE push_subscriptions (id TEXT PRIMARY KEY, actor TEXT NOT NULL, endpoint TEXT NOT NULL, p256dh TEXT NOT NULL, auth TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1, created TEXT NOT NULL, updated TEXT NOT NULL, last_test TEXT);
--> statement-breakpoint
CREATE TABLE push_deliveries (event_id TEXT NOT NULL, subscription_id TEXT NOT NULL, payload TEXT NOT NULL, status TEXT NOT NULL, attempts INTEGER NOT NULL DEFAULT 0, next_attempt TEXT NOT NULL, updated TEXT NOT NULL, result TEXT, PRIMARY KEY(event_id,subscription_id));
--> statement-breakpoint
CREATE INDEX idx_push_pending ON push_deliveries(status,next_attempt);
