ALTER TABLE votes ADD COLUMN IF NOT EXISTS voter_ip_hash text;
CREATE UNIQUE INDEX IF NOT EXISTS votes_category_ip_unique
  ON votes (category_id, voter_ip_hash) WHERE voter_ip_hash IS NOT NULL;
