-- Owner-private planning proposals (never live workflow state).
CREATE TABLE IF NOT EXISTS studio_planner_drafts(
 profile TEXT PRIMARY KEY,
 revision INTEGER NOT NULL,
 payload TEXT NOT NULL,
 updated TEXT NOT NULL
);
