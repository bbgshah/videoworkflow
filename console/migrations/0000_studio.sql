CREATE TABLE workspace (id TEXT PRIMARY KEY, payload TEXT NOT NULL, updated TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE drive_profiles (id TEXT PRIMARY KEY, email TEXT NOT NULL, payload TEXT NOT NULL, updated TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE handoffs (id TEXT PRIMARY KEY, run TEXT NOT NULL, revision INTEGER NOT NULL, title TEXT NOT NULL, detail TEXT NOT NULL, created TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE requests (id TEXT PRIMARY KEY, actor TEXT NOT NULL, profile TEXT NOT NULL, run TEXT NOT NULL, revision INTEGER NOT NULL, kind TEXT NOT NULL, value TEXT NOT NULL, status TEXT NOT NULL, result TEXT, created TEXT NOT NULL, updated TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE analytics_history (id TEXT PRIMARY KEY, payload TEXT NOT NULL, updated TEXT NOT NULL);
