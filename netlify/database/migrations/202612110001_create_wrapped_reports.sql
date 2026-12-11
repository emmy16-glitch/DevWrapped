CREATE TABLE IF NOT EXISTS wrapped_reports (
  id TEXT PRIMARY KEY CHECK (id ~ '^[0-9a-f]{36}$'),
  owner_login TEXT NOT NULL UNIQUE CHECK (owner_login = lower(owner_login)),
  report JSONB NOT NULL CHECK (jsonb_typeof(report) = 'object'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS wrapped_reports_created_at_idx
  ON wrapped_reports (created_at DESC);
