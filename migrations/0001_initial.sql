-- Members (Telegram users in the group)
CREATE TABLE members (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  telegram_user_id TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  preferred_locale TEXT NOT NULL DEFAULT 'fa' CHECK (preferred_locale IN ('en', 'fa')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Per-member habits (all visible to the group)
CREATE TABLE habits (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  member_id INTEGER NOT NULL REFERENCES members (id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  emoji TEXT,
  -- JSON schedule; v1 validates type "daily" only
  schedule_json TEXT NOT NULL DEFAULT '{"type":"daily"}',
  archived_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_habits_member_active ON habits (member_id) WHERE archived_at IS NULL;

-- One row per habit per calendar day (day_key in GROUP_TIMEZONE, YYYY-MM-DD)
CREATE TABLE check_ins (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  habit_id INTEGER NOT NULL REFERENCES habits (id) ON DELETE CASCADE,
  member_id INTEGER NOT NULL REFERENCES members (id) ON DELETE CASCADE,
  day_key TEXT NOT NULL,
  done INTEGER NOT NULL DEFAULT 0 CHECK (done IN (0, 1)),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (habit_id, day_key)
);

CREATE INDEX idx_check_ins_member_day ON check_ins (member_id, day_key);
CREATE INDEX idx_check_ins_day ON check_ins (day_key);