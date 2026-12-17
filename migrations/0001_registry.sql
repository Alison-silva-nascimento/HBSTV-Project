CREATE TABLE IF NOT EXISTS submissions (
  id TEXT PRIMARY KEY,
  payload TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')),
  created_at TEXT NOT NULL,
  reviewed_at TEXT,
  reason TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS submissions_status_created ON submissions(status,created_at);
CREATE TABLE IF NOT EXISTS submission_limits (bucket TEXT PRIMARY KEY, count INTEGER NOT NULL);
