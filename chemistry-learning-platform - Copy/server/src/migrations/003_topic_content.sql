-- Examples (worked examples) + content visibility flags + quiz attempts detail

CREATE TABLE IF NOT EXISTS examples (
  id           INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  topic_id     INTEGER     NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
  sort_order   INTEGER     NOT NULL DEFAULT 0,
  is_published BOOLEAN     NOT NULL DEFAULT FALSE,
  title        JSONB       NOT NULL DEFAULT '{}',
  problem      JSONB       NOT NULL DEFAULT '{}',
  solution     JSONB       NOT NULL DEFAULT '{}',
  answer       JSONB       NOT NULL DEFAULT '{}',
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS examples_topic_idx ON examples (topic_id, sort_order);
CREATE TRIGGER examples_updated_at BEFORE UPDATE ON examples FOR EACH ROW EXECUTE FUNCTION set_updated_at();

ALTER TABLE explanations ADD COLUMN IF NOT EXISTS is_published BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE tasks ADD COLUMN IF NOT EXISTS difficulty VARCHAR(10) NOT NULL DEFAULT 'MEDIUM'
  CHECK (difficulty IN ('EASY', 'MEDIUM', 'HARD'));
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS task_type VARCHAR(20) NOT NULL DEFAULT 'OPEN'
  CHECK (task_type IN ('OPEN', 'SHORT', 'NUMERIC'));

CREATE TABLE IF NOT EXISTS student_quiz_attempts (
  id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id      INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  quiz_id      INTEGER     NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  answers      JSONB       NOT NULL DEFAULT '{}',
  score        NUMERIC(6,2),
  max_score    NUMERIC(6,2),
  percent      INTEGER,
  passed       BOOLEAN,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS quiz_attempts_user_idx ON student_quiz_attempts (user_id, submitted_at DESC);
CREATE INDEX IF NOT EXISTS quiz_attempts_quiz_idx ON student_quiz_attempts (quiz_id);

ALTER TABLE student_progress ADD COLUMN IF NOT EXISTS theory_viewed BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE student_progress ADD COLUMN IF NOT EXISTS examples_viewed BOOLEAN NOT NULL DEFAULT FALSE;