PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS units (
  id INTEGER PRIMARY KEY,
  unit_number INTEGER NOT NULL UNIQUE,
  roman_numeral TEXT NOT NULL,
  title TEXT NOT NULL,
  question_weightage INTEGER NOT NULL,
  official_syllabus_text TEXT NOT NULL,
  description TEXT
);

CREATE TABLE IF NOT EXISTS topics (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  unit_id INTEGER NOT NULL REFERENCES units(id) ON DELETE CASCADE,
  slug TEXT NOT NULL UNIQUE,
  order_index INTEGER NOT NULL,
  title TEXT NOT NULL,
  official_phrase TEXT NOT NULL,
  summary TEXT,
  high_yield_weight INTEGER DEFAULT 2
);

CREATE TABLE IF NOT EXISTS subtopics (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  topic_id INTEGER NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
  order_index INTEGER NOT NULL,
  title TEXT NOT NULL,
  official_phrase TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS topic_explanations (
  topic_id INTEGER PRIMARY KEY REFERENCES topics(id) ON DELETE CASCADE,
  concept_overview TEXT NOT NULL,
  fundamentals_to_ae TEXT NOT NULL,
  tamil_explanation TEXT NOT NULL,
  working_principles TEXT NOT NULL,
  applications TEXT NOT NULL,
  comparisons_json TEXT NOT NULL DEFAULT '[]',
  diagrams_json TEXT NOT NULL DEFAULT '[]',
  solved_examples_json TEXT NOT NULL DEFAULT '[]',
  exam_points_json TEXT NOT NULL DEFAULT '[]',
  common_mistakes_json TEXT NOT NULL DEFAULT '[]',
  quick_revision_notes TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS formulas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  topic_id INTEGER NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
  order_index INTEGER NOT NULL DEFAULT 1,
  title TEXT NOT NULL,
  formula_latex TEXT NOT NULL,
  symbols_json TEXT NOT NULL DEFAULT '[]',
  units_note TEXT DEFAULT '',
  shortcut_tip TEXT DEFAULT '',
  is_high_yield INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS pyq_questions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  canonical_key TEXT NOT NULL UNIQUE,
  question_text TEXT NOT NULL,
  has_diagram INTEGER NOT NULL DEFAULT 0,
  diagram_description TEXT DEFAULT '',
  diagram_image_path TEXT DEFAULT '',
  verified_answer TEXT CHECK (verified_answer IN ('A','B','C','D') OR verified_answer IS NULL),
  verification_status TEXT NOT NULL DEFAULT 'unverified' CHECK (verification_status IN ('verified','disputed','unverified')),
  verification_note TEXT DEFAULT '',
  explanation TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS pyq_options (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  pyq_id INTEGER NOT NULL REFERENCES pyq_questions(id) ON DELETE CASCADE,
  option_key TEXT NOT NULL CHECK (option_key IN ('A','B','C','D','E')),
  option_text TEXT NOT NULL,
  UNIQUE(pyq_id, option_key)
);

CREATE TABLE IF NOT EXISTS pyq_sources (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  pyq_id INTEGER NOT NULL REFERENCES pyq_questions(id) ON DELETE CASCADE,
  exam_year INTEGER NOT NULL,
  paper_code TEXT NOT NULL DEFAULT '400',
  question_number INTEGER NOT NULL,
  pdf_page INTEGER NOT NULL,
  continued_on_page INTEGER,
  pdf_tick TEXT CHECK (pdf_tick IN ('A','B','C','D') OR pdf_tick IS NULL),
  source_pdf TEXT NOT NULL,
  UNIQUE(exam_year, question_number)
);

CREATE TABLE IF NOT EXISTS question_topic_mapping (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  pyq_id INTEGER NOT NULL REFERENCES pyq_questions(id) ON DELETE CASCADE,
  unit_id INTEGER NOT NULL REFERENCES units(id) ON DELETE CASCADE,
  topic_id INTEGER NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
  subtopic_id INTEGER REFERENCES subtopics(id) ON DELETE SET NULL,
  is_primary INTEGER NOT NULL DEFAULT 1,
  UNIQUE(pyq_id, topic_id)
);

CREATE TABLE IF NOT EXISTS practice_questions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  unit_id INTEGER NOT NULL REFERENCES units(id) ON DELETE CASCADE,
  topic_id INTEGER NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
  subtopic_id INTEGER REFERENCES subtopics(id) ON DELETE SET NULL,
  question_text TEXT NOT NULL,
  option_a TEXT NOT NULL,
  option_b TEXT NOT NULL,
  option_c TEXT NOT NULL,
  option_d TEXT NOT NULL,
  correct_option TEXT NOT NULL CHECK (correct_option IN ('A','B','C','D')),
  explanation TEXT NOT NULL,
  difficulty TEXT NOT NULL DEFAULT 'medium' CHECK (difficulty IN ('easy','medium','hard')),
  source_label TEXT NOT NULL DEFAULT 'generated'
);

CREATE TABLE IF NOT EXISTS user_progress (
  topic_id INTEGER PRIMARY KEY REFERENCES topics(id) ON DELETE CASCADE,
  completed INTEGER NOT NULL DEFAULT 0,
  completed_at TEXT,
  bookmarked INTEGER NOT NULL DEFAULT 0,
  needs_revision INTEGER NOT NULL DEFAULT 0,
  last_studied_at TEXT,
  study_seconds INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS mock_tests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  mode TEXT NOT NULL,
  config_json TEXT NOT NULL,
  question_refs_json TEXT NOT NULL,
  total_questions INTEGER NOT NULL,
  duration_seconds INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS mock_test_attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  mock_test_id INTEGER NOT NULL REFERENCES mock_tests(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress','submitted')),
  started_at TEXT NOT NULL DEFAULT (datetime('now')),
  submitted_at TEXT,
  time_taken_seconds INTEGER NOT NULL DEFAULT 0,
  remaining_seconds INTEGER NOT NULL DEFAULT 0,
  current_index INTEGER NOT NULL DEFAULT 0,
  answers_json TEXT NOT NULL DEFAULT '{}',
  review_flags_json TEXT NOT NULL DEFAULT '{}',
  score INTEGER DEFAULT 0,
  correct_count INTEGER DEFAULT 0,
  incorrect_count INTEGER DEFAULT 0,
  unanswered_count INTEGER DEFAULT 0,
  accuracy_pct REAL DEFAULT 0,
  unit_breakdown_json TEXT DEFAULT '[]',
  weak_topics_json TEXT DEFAULT '[]'
);

CREATE TABLE IF NOT EXISTS user_attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  question_kind TEXT NOT NULL CHECK (question_kind IN ('pyq','practice')),
  question_id INTEGER NOT NULL,
  selected_option TEXT CHECK (selected_option IN ('A','B','C','D','E')),
  is_correct INTEGER NOT NULL,
  time_spent_seconds INTEGER DEFAULT 0,
  practice_mode TEXT NOT NULL,
  mock_attempt_id INTEGER REFERENCES mock_test_attempts(id) ON DELETE SET NULL,
  attempted_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS bookmarks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  item_type TEXT NOT NULL CHECK (item_type IN ('topic','pyq','formula','practice')),
  item_id INTEGER NOT NULL,
  note TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(item_type, item_id)
);

CREATE TABLE IF NOT EXISTS revision_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  item_type TEXT NOT NULL CHECK (item_type IN ('topic','pyq','formula')),
  item_id INTEGER NOT NULL,
  note TEXT DEFAULT '',
  review_count INTEGER NOT NULL DEFAULT 0,
  last_reviewed_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(item_type, item_id)
);

CREATE TABLE IF NOT EXISTS study_activity_daily (
  study_date TEXT PRIMARY KEY,
  topics_studied INTEGER NOT NULL DEFAULT 0,
  questions_answered INTEGER NOT NULL DEFAULT 0,
  correct_answers INTEGER NOT NULL DEFAULT 0,
  study_seconds INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_topics_unit ON topics(unit_id);
CREATE INDEX IF NOT EXISTS idx_subtopics_topic ON subtopics(topic_id);
CREATE INDEX IF NOT EXISTS idx_pyq_sources_year ON pyq_sources(exam_year);
CREATE INDEX IF NOT EXISTS idx_qtm_topic ON question_topic_mapping(topic_id);
CREATE INDEX IF NOT EXISTS idx_qtm_unit ON question_topic_mapping(unit_id);
CREATE INDEX IF NOT EXISTS idx_qtm_pyq ON question_topic_mapping(pyq_id);
CREATE INDEX IF NOT EXISTS idx_practice_topic ON practice_questions(topic_id);
CREATE INDEX IF NOT EXISTS idx_attempts_q ON user_attempts(question_kind, question_id);

-- ==================== Per-Account Isolated User Tables ====================
CREATE TABLE IF NOT EXISTS acc_user_progress (
  user_uid TEXT NOT NULL,
  topic_id INTEGER NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
  completed INTEGER NOT NULL DEFAULT 0,
  completed_at TEXT,
  bookmarked INTEGER NOT NULL DEFAULT 0,
  needs_revision INTEGER NOT NULL DEFAULT 0,
  last_studied_at TEXT,
  study_seconds INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_uid, topic_id)
);

CREATE TABLE IF NOT EXISTS acc_mock_tests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_uid TEXT NOT NULL,
  title TEXT NOT NULL,
  mode TEXT NOT NULL,
  config_json TEXT NOT NULL,
  question_refs_json TEXT NOT NULL,
  total_questions INTEGER NOT NULL,
  duration_seconds INTEGER NOT NULL,
  negative_marking REAL NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS acc_mock_test_attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_uid TEXT NOT NULL,
  mock_test_id INTEGER NOT NULL REFERENCES acc_mock_tests(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress','submitted')),
  started_at TEXT NOT NULL DEFAULT (datetime('now')),
  submitted_at TEXT,
  time_taken_seconds INTEGER NOT NULL DEFAULT 0,
  remaining_seconds INTEGER NOT NULL DEFAULT 0,
  current_index INTEGER NOT NULL DEFAULT 0,
  answers_json TEXT NOT NULL DEFAULT '{}',
  review_flags_json TEXT NOT NULL DEFAULT '{}',
  question_times_json TEXT NOT NULL DEFAULT '{}',
  score REAL DEFAULT 0,
  negative_penalty REAL DEFAULT 0,
  correct_count INTEGER DEFAULT 0,
  incorrect_count INTEGER DEFAULT 0,
  unanswered_count INTEGER DEFAULT 0,
  accuracy_pct REAL DEFAULT 0,
  unit_breakdown_json TEXT DEFAULT '[]',
  weak_topics_json TEXT DEFAULT '[]'
);

CREATE TABLE IF NOT EXISTS acc_user_attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_uid TEXT NOT NULL,
  question_kind TEXT NOT NULL CHECK (question_kind IN ('pyq','practice')),
  question_id INTEGER NOT NULL,
  selected_option TEXT CHECK (selected_option IN ('A','B','C','D','E')),
  is_correct INTEGER NOT NULL,
  time_spent_seconds INTEGER DEFAULT 0,
  practice_mode TEXT NOT NULL,
  mock_attempt_id INTEGER REFERENCES acc_mock_test_attempts(id) ON DELETE SET NULL,
  attempted_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS acc_bookmarks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_uid TEXT NOT NULL,
  item_type TEXT NOT NULL CHECK (item_type IN ('topic','pyq','formula','practice')),
  item_id INTEGER NOT NULL,
  note TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(user_uid, item_type, item_id)
);

CREATE TABLE IF NOT EXISTS acc_revision_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_uid TEXT NOT NULL,
  item_type TEXT NOT NULL CHECK (item_type IN ('topic','pyq','formula')),
  item_id INTEGER NOT NULL,
  note TEXT DEFAULT '',
  review_count INTEGER NOT NULL DEFAULT 0,
  last_reviewed_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(user_uid, item_type, item_id)
);

CREATE TABLE IF NOT EXISTS acc_study_activity_daily (
  user_uid TEXT NOT NULL,
  study_date TEXT NOT NULL,
  topics_studied INTEGER NOT NULL DEFAULT 0,
  questions_answered INTEGER NOT NULL DEFAULT 0,
  correct_answers INTEGER NOT NULL DEFAULT 0,
  study_seconds INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_uid, study_date)
);

CREATE INDEX IF NOT EXISTS idx_acc_progress_uid ON acc_user_progress(user_uid);
CREATE INDEX IF NOT EXISTS idx_acc_attempts_uid_q ON acc_user_attempts(user_uid, question_kind, question_id);
CREATE INDEX IF NOT EXISTS idx_acc_bookmarks_uid ON acc_bookmarks(user_uid, item_type);
CREATE INDEX IF NOT EXISTS idx_acc_revision_uid ON acc_revision_items(user_uid, item_type);
CREATE INDEX IF NOT EXISTS idx_acc_mock_tests_uid ON acc_mock_tests(user_uid);
CREATE INDEX IF NOT EXISTS idx_acc_mock_attempts_uid ON acc_mock_test_attempts(user_uid);

-- ==================== Persistent AI Teacher Explanations & Doubts ====================
CREATE TABLE IF NOT EXISTS teacher_explanations (
  cache_key TEXT PRIMARY KEY,
  question_id TEXT NOT NULL DEFAULT '',
  question_hash TEXT NOT NULL,
  language TEXT NOT NULL DEFAULT 'en',
  question_text TEXT NOT NULL,
  options_json TEXT NOT NULL DEFAULT '{}',
  correct_key TEXT NOT NULL DEFAULT '',
  unit_title TEXT NOT NULL DEFAULT '',
  topic_title TEXT NOT NULL DEFAULT '',
  explanation_json TEXT NOT NULL,
  model TEXT NOT NULL DEFAULT 'gemini-helium',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS teacher_doubts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  explanation_key TEXT NOT NULL REFERENCES teacher_explanations(cache_key) ON DELETE CASCADE,
  question_id TEXT NOT NULL DEFAULT '',
  language TEXT NOT NULL DEFAULT 'en',
  doubt_question TEXT NOT NULL,
  answer_json TEXT NOT NULL,
  model TEXT NOT NULL DEFAULT 'gemini-helium',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_teacher_exp_qid ON teacher_explanations(question_id, language);
CREATE INDEX IF NOT EXISTS idx_teacher_doubts_key ON teacher_doubts(explanation_key, id);
