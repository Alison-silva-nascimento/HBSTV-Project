CREATE TABLE player_stat_batches (
  id TEXT PRIMARY KEY,
  source TEXT NOT NULL,
  imported_at TEXT NOT NULL,
  approved_at TEXT,
  reviewer TEXT
);

CREATE TABLE player_stat_snapshots (
  batch_id TEXT NOT NULL REFERENCES player_stat_batches(id),
  player_id TEXT NOT NULL,
  external_id TEXT,
  nick TEXT NOT NULL,
  mode TEXT NOT NULL CHECK(mode IN ('queue','cvc','tournament')),
  scope TEXT NOT NULL CHECK(scope IN ('monthly','cumulative')),
  period TEXT NOT NULL,
  collected_at TEXT NOT NULL,
  payload TEXT NOT NULL,
  PRIMARY KEY (batch_id, player_id, mode, scope, period)
);
CREATE INDEX player_stat_history ON player_stat_snapshots(player_id, mode, scope, period);

CREATE TABLE player_stat_links (
  source TEXT NOT NULL,
  external_id TEXT NOT NULL,
  player_id TEXT NOT NULL,
  nick TEXT NOT NULL,
  batch_id TEXT NOT NULL REFERENCES player_stat_batches(id),
  linked_at TEXT NOT NULL,
  PRIMARY KEY (source, external_id)
);
