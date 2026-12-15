CREATE TABLE IF NOT EXISTS questions (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  text TEXT NOT NULL,
  theme TEXT NOT NULL,
  notion TEXT NOT NULL,
  subcategory TEXT NOT NULL,
  difficulty TEXT NOT NULL,
  explanation TEXT NOT NULL,
  memory_tip TEXT NOT NULL,
  common_mistake TEXT,
  reference_url TEXT NOT NULL,
  reference_title TEXT NOT NULL,
  source_url TEXT NOT NULL,
  source_title TEXT NOT NULL,
  source_verified_at TEXT NOT NULL,
  last_reviewed_at TEXT NOT NULL,
  confidence TEXT NOT NULL,
  review_reason TEXT,
  retired INTEGER NOT NULL DEFAULT 0,
  tags TEXT NOT NULL DEFAULT '[]',
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS questions_theme_idx ON questions(theme);
CREATE INDEX IF NOT EXISTS questions_type_idx ON questions(type);

CREATE TABLE IF NOT EXISTS question_exams (
  question_id TEXT NOT NULL,
  exam_type TEXT NOT NULL,
  theme TEXT NOT NULL,
  notion TEXT NOT NULL,
  position INTEGER NOT NULL,
  official_text TEXT NOT NULL,
  PRIMARY KEY (question_id, exam_type)
);
CREATE INDEX IF NOT EXISTS qe_exam_idx ON question_exams(exam_type);

CREATE TABLE IF NOT EXISTS choices (
  id TEXT PRIMARY KEY,
  question_id TEXT NOT NULL,
  text TEXT NOT NULL,
  is_correct INTEGER NOT NULL,
  position INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS choices_q_idx ON choices(question_id);

CREATE TABLE IF NOT EXISTS sources (
  exam_type TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  page_url TEXT NOT NULL,
  document_url TEXT NOT NULL,
  verified_at TEXT NOT NULL,
  count INTEGER NOT NULL,
  unique_count INTEGER NOT NULL,
  sha256 TEXT NOT NULL,
  snapshot TEXT NOT NULL,
  duplicates TEXT NOT NULL,
  warnings TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sync_runs (
  id TEXT PRIMARY KEY,
  run_at TEXT NOT NULL,
  status TEXT NOT NULL,
  report TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS testimonies (
  id TEXT PRIMARY KEY,
  url TEXT,
  title TEXT NOT NULL,
  published_at TEXT,
  verified_at TEXT,
  exam_types TEXT NOT NULL,
  kind TEXT NOT NULL,
  reliability TEXT NOT NULL,
  summary TEXT NOT NULL,
  topics TEXT NOT NULL,
  difficulties TEXT NOT NULL,
  caveats TEXT
);

CREATE TABLE IF NOT EXISTS answers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  question_id TEXT NOT NULL,
  exam_type TEXT NOT NULL,
  mode TEXT NOT NULL,
  session_id TEXT,
  choice_id TEXT,
  correct INTEGER NOT NULL,
  response_ms INTEGER,
  confidence INTEGER,
  first_attempt INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS answers_exam_idx ON answers(exam_type, created_at);
CREATE INDEX IF NOT EXISTS answers_q_idx ON answers(question_id);

CREATE TABLE IF NOT EXISTS srs_state (
  question_id TEXT PRIMARY KEY,
  box INTEGER NOT NULL,
  ease INTEGER NOT NULL,
  interval_min INTEGER NOT NULL,
  due_at TEXT NOT NULL,
  reps INTEGER NOT NULL,
  lapses INTEGER NOT NULL,
  streak INTEGER NOT NULL,
  last_answered_at TEXT NOT NULL,
  last_correct INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS exam_sessions (
  id TEXT PRIMARY KEY,
  exam_type TEXT NOT NULL,
  started_at TEXT NOT NULL,
  ends_at TEXT NOT NULL,
  finished_at TEXT,
  question_ids TEXT NOT NULL,
  responses TEXT NOT NULL DEFAULT '{}',
  flags TEXT NOT NULL DEFAULT '[]',
  score INTEGER,
  total INTEGER NOT NULL,
  passed INTEGER,
  composition TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS browse_cursor (
  exam_type TEXT NOT NULL,
  filter_key TEXT NOT NULL,
  question_id TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (exam_type, filter_key)
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS contributions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL,
  exam_type TEXT NOT NULL,
  exam_month TEXT,
  topic TEXT NOT NULL,
  difficulty TEXT,
  details TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  moderated_at TEXT
);
