-- Future educational content. Tables are created EMPTY – no lessons are inserted.
-- Hierarchy:  category -> topic -> (explanations, materials, tasks, quizzes)
-- Multilingual text: topics use a translation table; the other entities store
-- {"tk": "...", "ru": "...", "en": "..."} in JSONB columns (simple to extend).

CREATE TABLE topics (
  id           INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  category_id  INTEGER     NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  slug         VARCHAR(160) NOT NULL,
  sort_order   INTEGER     NOT NULL DEFAULT 0,
  is_published BOOLEAN     NOT NULL DEFAULT FALSE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (category_id, slug)
);
CREATE INDEX topics_category_idx ON topics (category_id, sort_order);
CREATE TRIGGER topics_updated_at BEFORE UPDATE ON topics FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE topic_translations (
  topic_id INTEGER      NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
  lang     VARCHAR(2)   NOT NULL CHECK (lang IN ('tk', 'ru', 'en')),
  title    VARCHAR(200) NOT NULL,
  summary  TEXT         NOT NULL DEFAULT '',
  PRIMARY KEY (topic_id, lang)
);

CREATE TABLE explanations (
  id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  topic_id   INTEGER     NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
  lang       VARCHAR(2)  NOT NULL CHECK (lang IN ('tk', 'ru', 'en')),
  body       TEXT        NOT NULL,
  sort_order INTEGER     NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX explanations_topic_idx ON explanations (topic_id, lang, sort_order);
CREATE TRIGGER explanations_updated_at BEFORE UPDATE ON explanations FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE educational_materials (
  id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  topic_id   INTEGER     NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
  kind       VARCHAR(20) NOT NULL CHECK (kind IN ('IMAGE', 'VIDEO', 'PDF', 'LINK', 'OTHER')),
  title      JSONB       NOT NULL DEFAULT '{}',
  url        TEXT        NOT NULL,
  sort_order INTEGER     NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX materials_topic_idx ON educational_materials (topic_id, sort_order);

CREATE TABLE tasks (
  id             INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  topic_id       INTEGER     NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
  title          JSONB       NOT NULL DEFAULT '{}',
  body           JSONB       NOT NULL DEFAULT '{}',
  correct_answer JSONB,
  points         INTEGER     NOT NULL DEFAULT 1,
  sort_order     INTEGER     NOT NULL DEFAULT 0,
  is_published   BOOLEAN     NOT NULL DEFAULT FALSE,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX tasks_topic_idx ON tasks (topic_id, sort_order);
CREATE TRIGGER tasks_updated_at BEFORE UPDATE ON tasks FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE quizzes (
  id             INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  topic_id       INTEGER     NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
  kind           VARCHAR(10) NOT NULL DEFAULT 'QUIZ' CHECK (kind IN ('QUIZ', 'TEST')),
  title          JSONB       NOT NULL DEFAULT '{}',
  time_limit_sec INTEGER,
  pass_percent   INTEGER     NOT NULL DEFAULT 60 CHECK (pass_percent BETWEEN 0 AND 100),
  is_published   BOOLEAN     NOT NULL DEFAULT FALSE,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX quizzes_topic_idx ON quizzes (topic_id);
CREATE TRIGGER quizzes_updated_at BEFORE UPDATE ON quizzes FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE quiz_questions (
  id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  quiz_id    INTEGER     NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  text       JSONB       NOT NULL DEFAULT '{}',
  points     INTEGER     NOT NULL DEFAULT 1,
  sort_order INTEGER     NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX quiz_questions_quiz_idx ON quiz_questions (quiz_id, sort_order);

CREATE TABLE quiz_answers (
  id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  question_id INTEGER NOT NULL REFERENCES quiz_questions(id) ON DELETE CASCADE,
  text        JSONB   NOT NULL DEFAULT '{}',
  is_correct  BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order  INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX quiz_answers_question_idx ON quiz_answers (question_id, sort_order);

CREATE TABLE student_submissions (
  id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id      INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  task_id      INTEGER REFERENCES tasks(id) ON DELETE CASCADE,
  quiz_id      INTEGER REFERENCES quizzes(id) ON DELETE CASCADE,
  answers      JSONB       NOT NULL DEFAULT '{}',
  score        NUMERIC(6,2),
  max_score    NUMERIC(6,2),
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (task_id IS NOT NULL OR quiz_id IS NOT NULL)
);
CREATE INDEX submissions_user_idx ON student_submissions (user_id, submitted_at DESC);
CREATE INDEX submissions_task_idx ON student_submissions (task_id);
CREATE INDEX submissions_quiz_idx ON student_submissions (quiz_id);

CREATE TABLE student_progress (
  id               INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id          INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  topic_id         INTEGER     NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
  status           VARCHAR(12) NOT NULL DEFAULT 'IN_PROGRESS' CHECK (status IN ('IN_PROGRESS', 'COMPLETED')),
  progress_percent INTEGER     NOT NULL DEFAULT 0 CHECK (progress_percent BETWEEN 0 AND 100),
  completed_at     TIMESTAMPTZ,
  last_accessed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, topic_id)
);
CREATE INDEX progress_user_idx ON student_progress (user_id, status);
CREATE INDEX progress_topic_idx ON student_progress (topic_id);
CREATE TRIGGER student_progress_updated_at BEFORE UPDATE ON student_progress FOR EACH ROW EXECUTE FUNCTION set_updated_at();
