CREATE TABLE account_stat_submissions (
  id TEXT PRIMARY KEY,
  evidence_key TEXT NOT NULL UNIQUE,
  content_type TEXT NOT NULL,
  player_id TEXT NOT NULL,
  account_id TEXT NOT NULL,
  payload TEXT NOT NULL,
  submitted_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','reviewing','approved','rejected','needs_correction'))
);
CREATE INDEX account_stat_player ON account_stat_submissions(player_id,status,submitted_at);

CREATE TABLE account_stat_links (
  account_id TEXT PRIMARY KEY,
  player_id TEXT NOT NULL,
  linked_at TEXT NOT NULL
);

CREATE TABLE account_stat_reviews (
  id TEXT PRIMARY KEY,
  submission_id TEXT NOT NULL REFERENCES account_stat_submissions(id),
  status TEXT NOT NULL,
  payload TEXT NOT NULL,
  reason TEXT NOT NULL,
  reviewed_at TEXT NOT NULL
);
CREATE INDEX account_review_history ON account_stat_reviews(submission_id,reviewed_at);
