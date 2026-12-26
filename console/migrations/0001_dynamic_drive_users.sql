-- The connector coordinator discovers stable profile IDs for new installs.
-- Legacy profile data in an existing installation must be mapped only by its
-- verified owner-specific migration; never hardcode connected account IDs.
ALTER TABLE drive_profiles ADD COLUMN label TEXT NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE drive_profiles ADD COLUMN active INTEGER NOT NULL DEFAULT 1;
