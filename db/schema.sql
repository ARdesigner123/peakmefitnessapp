-- Peak Me database schema (idempotent: safe to run many times)

CREATE TABLE IF NOT EXISTS users (
  id             SERIAL PRIMARY KEY,
  name           TEXT NOT NULL,
  email          TEXT NOT NULL UNIQUE,
  password_hash  TEXT NOT NULL,
  avatar         TEXT,                -- uploaded photo as a small data URL, NULL = cute default avatar
  height_cm      REAL,
  weight_kg      REAL,
  age            INTEGER,
  sex            TEXT,                -- 'male' | 'female' | 'other'
  activity_level TEXT DEFAULT 'moderate',
  water_goal_ml  INTEGER DEFAULT 2500,
  calorie_goal   INTEGER,
  onboarded      BOOLEAN DEFAULT FALSE,
  created_at     TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS food_logs (
  id         SERIAL PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day        DATE NOT NULL,
  name       TEXT NOT NULL,
  calories   INTEGER NOT NULL,
  meal       TEXT DEFAULT 'snack',
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS food_logs_user_day ON food_logs(user_id, day);

CREATE TABLE IF NOT EXISTS water_logs (
  id         SERIAL PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day        DATE NOT NULL,
  amount_ml  INTEGER NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS water_logs_user_day ON water_logs(user_id, day);

CREATE TABLE IF NOT EXISTS supplements (
  id         SERIAL PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name       TEXT NOT NULL,
  dose       TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS supplement_logs (
  id            SERIAL PRIMARY KEY,
  user_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  supplement_id INTEGER NOT NULL REFERENCES supplements(id) ON DELETE CASCADE,
  day           DATE NOT NULL,
  UNIQUE (supplement_id, day)
);

CREATE TABLE IF NOT EXISTS workouts (
  id           SERIAL PRIMARY KEY,
  user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day          DATE NOT NULL,
  exercise     TEXT NOT NULL,
  category     TEXT,
  sets         INTEGER,
  reps         INTEGER,
  weight_kg    REAL,
  duration_min REAL,
  calories     INTEGER DEFAULT 0,
  notes        TEXT,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS workouts_user_day ON workouts(user_id, day);

CREATE TABLE IF NOT EXISTS runs (
  id           SERIAL PRIMARY KEY,
  user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day          DATE NOT NULL,
  started_at   TIMESTAMPTZ,
  duration_sec INTEGER NOT NULL,
  distance_m   REAL NOT NULL,
  calories     INTEGER DEFAULT 0,
  path         JSONB,                 -- [[lat, lng], ...]
  created_at   TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS runs_user_day ON runs(user_id, day);

CREATE TABLE IF NOT EXISTS groups (
  id          SERIAL PRIMARY KEY,
  name        TEXT NOT NULL,
  description TEXT,
  invite_code TEXT NOT NULL UNIQUE,
  owner_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS group_members (
  group_id  INTEGER NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  user_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role      TEXT NOT NULL DEFAULT 'member',   -- 'admin' | 'member'
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (group_id, user_id)
);

CREATE TABLE IF NOT EXISTS schedules (
  id           SERIAL PRIMARY KEY,
  user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  group_id     INTEGER REFERENCES groups(id) ON DELETE SET NULL,
  title        TEXT NOT NULL,
  activity     TEXT,
  location     TEXT,
  day          DATE NOT NULL,
  start_time   TEXT NOT NULL,          -- 'HH:MM' in the user's local time
  duration_min INTEGER DEFAULT 60,
  notes        TEXT,
  done         BOOLEAN DEFAULT FALSE,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS schedules_user_day ON schedules(user_id, day);
CREATE INDEX IF NOT EXISTS schedules_group_day ON schedules(group_id, day);

-- v2: settings, premium membership and rewards
ALTER TABLE users ADD COLUMN IF NOT EXISTS theme TEXT DEFAULT 'light';
ALTER TABLE users ADD COLUMN IF NOT EXISTS points INTEGER DEFAULT 0;   -- spendable points
ALTER TABLE users ADD COLUMN IF NOT EXISTS xp INTEGER DEFAULT 0;       -- lifetime points (drives level)
ALTER TABLE users ADD COLUMN IF NOT EXISTS character_id TEXT DEFAULT 'classic';
ALTER TABLE users ADD COLUMN IF NOT EXISTS premium_until TIMESTAMPTZ;
ALTER TABLE users ADD COLUMN IF NOT EXISTS premium_source TEXT;       -- 'stripe' | 'demo'
ALTER TABLE users ADD COLUMN IF NOT EXISTS stripe_customer_id TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS stripe_subscription_id TEXT;

CREATE TABLE IF NOT EXISTS reward_claims (
  id         SERIAL PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind       TEXT NOT NULL,          -- 'quest' | 'achievement'
  reward_id  TEXT NOT NULL,
  period_key TEXT NOT NULL,          -- day / week start for quests, 'once' for achievements
  points     INTEGER NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (user_id, kind, reward_id, period_key)
);

CREATE TABLE IF NOT EXISTS user_characters (
  user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  character_id TEXT NOT NULL,
  unlocked_at  TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (user_id, character_id)
);
