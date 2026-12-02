ALTER TABLE users ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'user';

ALTER TABLE hackathon_events ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'approved';
ALTER TABLE hackathon_events ADD COLUMN IF NOT EXISTS submitted_by TEXT REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE hackathon_events ADD COLUMN IF NOT EXISTS normalized_url TEXT NOT NULL DEFAULT '';
ALTER TABLE hackathon_events ADD COLUMN IF NOT EXISTS rejection_reason TEXT NOT NULL DEFAULT '';

CREATE INDEX IF NOT EXISTS idx_events_status ON hackathon_events(status);
CREATE INDEX IF NOT EXISTS idx_events_normalized_url ON hackathon_events(normalized_url);

-- Prevent duplicate active submissions for the same official link.
CREATE UNIQUE INDEX IF NOT EXISTS idx_events_active_normalized_url
  ON hackathon_events (normalized_url)
  WHERE normalized_url <> '' AND status IN ('pending', 'approved');
