CREATE TABLE IF NOT EXISTS kick_accounts (
  kick_id text PRIMARY KEY,
  username text NOT NULL,
  display_name text NOT NULL,
  avatar_url text,
  profile_url text NOT NULL,
  registered_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS users (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  kick_id text NOT NULL UNIQUE REFERENCES kick_accounts(kick_id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS categories (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  symbol text NOT NULL,
  description text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'not_started'
    CHECK (status IN ('not_started', 'open', 'closed', 'announced')),
  shield_image text,
  shield_model text,
  active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS nominees (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  category_id bigint NOT NULL REFERENCES categories(id),
  kick_id text NOT NULL REFERENCES kick_accounts(kick_id),
  description text NOT NULL DEFAULT '',
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (category_id, kick_id),
  UNIQUE (category_id, id)
);

CREATE TABLE IF NOT EXISTS votes (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id bigint NOT NULL REFERENCES users(id),
  category_id bigint NOT NULL REFERENCES categories(id),
  nominee_id bigint NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (category_id, nominee_id) REFERENCES nominees(category_id, id),
  UNIQUE (user_id, category_id)
);

CREATE TABLE IF NOT EXISTS winners (
  category_id bigint PRIMARY KEY REFERENCES categories(id),
  nominee_id bigint NOT NULL,
  published_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (category_id, nominee_id) REFERENCES nominees(category_id, id)
);

CREATE TABLE IF NOT EXISTS website_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL
);
