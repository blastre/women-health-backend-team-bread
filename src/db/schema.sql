-- App version, single row (id = 1) tracks the current published app version.
CREATE TABLE IF NOT EXISTS app_version (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  version TEXT NOT NULL,
  min_supported_version TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT OR IGNORE INTO app_version (id, version, min_supported_version, updated_at)
VALUES (1, '1.0.0', '1.0.0', datetime('now'));

-- One row per app install. Sequential id (1, 2, 3, ...) is what the app uses to identify itself.
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- One profile row per user (luna:profile).
CREATE TABLE IF NOT EXISTS profiles (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  name TEXT,
  email TEXT,
  age INTEGER,
  birth_year INTEGER,
  cycle_length INTEGER,
  period_length INTEGER,
  last_period_start TEXT,
  goals TEXT,               -- JSON array
  track_priorities TEXT,    -- JSON array
  period_frequency TEXT,    -- regular | irregular | none | unknown
  health_conditions TEXT,   -- JSON array
  birth_control TEXT,
  reminder_enabled INTEGER, -- 0/1
  reminder_days_before INTEGER,
  reminder_time TEXT,
  reminder_message TEXT,
  reminder_sound TEXT,
  onboarded INTEGER NOT NULL DEFAULT 0, -- 0/1
  theme TEXT,               -- light | dark
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- One email maps to one account; NULLs (anonymous installs) are unconstrained.
CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_email ON profiles (email) WHERE email IS NOT NULL;

-- One row per logged day per user (luna:logs entry).
CREATE TABLE IF NOT EXISTS logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date TEXT NOT NULL,       -- YYYY-MM-DD
  flow TEXT,                -- none | light | medium | heavy
  mood TEXT,                -- JSON array
  symptoms TEXT,            -- JSON array
  note TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (user_id, date)
);

CREATE INDEX IF NOT EXISTS idx_logs_user_date ON logs (user_id, date);

-- Fixed-window request counters backing the rate limit middleware.
CREATE TABLE IF NOT EXISTS rate_limits (
  bucket_key TEXT PRIMARY KEY,
  window_start INTEGER NOT NULL,
  count INTEGER NOT NULL
);
