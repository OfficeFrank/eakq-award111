-- IP and device hashes are HMACs; raw IP addresses and device tokens are not stored.
CREATE TABLE IF NOT EXISTS vote_guards (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  category_id bigint NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  ip_hash text NOT NULL,
  device_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (category_id, ip_hash),
  UNIQUE (category_id, device_hash)
);
CREATE INDEX IF NOT EXISTS vote_guards_created_at_idx ON vote_guards(created_at);
