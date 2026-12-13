import { query, withTransaction } from '../config/db';
import { PoolClient } from 'pg';

const LANGS = ['tk', 'ru', 'en'] as const;

export function pickLang(json: any, lang: string): string {
  if (!json || typeof json !== 'object') return '';
  return json[lang] || json.tk || json.en || json.ru || '';
}

export function normalizeTr(input: any): Record<string, string> {
  const out: Record<string, string> = {};
  for (const l of LANGS) out[l] = String(input?.[l] ?? '').trim();
  return out;
}

/* ---------- Explanations (rows per language, grouped by sort_order) ---------- */
export async function listExplanations(topicId: number, publishedOnly: boolean) {
  const r = await query(
    `SELECT id, topic_id, lang, body, sort_order, is_published, created_at, updated_at
     FROM explanations WHERE topic_id = $1
       AND ($2::boolean = false OR is_published = true)
     ORDER BY sort_order, lang`,
    [topicId, publishedOnly],
  );
  // Group into blocks by sort_order
  const map = new Map<number, { sortOrder: number; isPublished: boolean; bodies: Record<string, string>; ids: Record<string, number> }>();
  for (const row of r.rows) {
    let b = map.get(row.sort_order);
    if (!b) {
      b = { sortOrder: row.sort_order, isPublished: row.is_published, bodies: {}, ids: {} };
      map.set(row.sort_order, b);
    }
    b.bodies[row.lang] = row.body;
    b.ids[row.lang] = row.id;
  }
  return Array.from(map.values()).sort((a, b) => a.sortOrder - b.sortOrder);
}

export async function saveExplanationBlock(
  topicId: number,
  sortOrder: number | null,
  bodies: Record<string, string>,
  isPublished: boolean,
) {
  return withTransaction(async (c) => {
    let order = sortOrder;
    if (order == null) {
      const r = await c.query('SELECT COALESCE(MAX(sort_order), -1) + 1 AS n FROM explanations WHERE topic_id = $1', [topicId]);
      order = r.rows[0].n;
    } else {
      await c.query('DELETE FROM explanations WHERE topic_id = $1 AND sort_order = $2', [topicId, order]);
    }
    for (const lang of LANGS) {
      await c.query(
        `INSERT INTO explanations (topic_id, lang, body, sort_order, is_published) VALUES ($1,$2,$3,$4,$5)`,
        [topicId, lang, bodies[lang] || '', order, isPublished],
      );
    }
    return order as number;
  });
}

export async function deleteExplanationBlock(topicId: number, sortOrder: number) {
  await query('DELETE FROM explanations WHERE topic_id = $1 AND sort_order = $2', [topicId, sortOrder]);
}

/* ---------- Examples ---------- */
export async function listExamples(topicId: number, publishedOnly: boolean) {
  const r = await query(
    `SELECT * FROM examples WHERE topic_id = $1 AND ($2::boolean = false OR is_published = true)
     ORDER BY sort_order, id`,
    [topicId, publishedOnly],
  );
  return r.rows.map(mapExample);
}

function mapExample(r: any) {
  return {
    id: r.id,
    topicId: r.topic_id,
    sortOrder: r.sort_order,
    isPublished: r.is_published,
    title: r.title || {},
    problem: r.problem || {},
    solution: r.solution || {},
    answer: r.answer || {},
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export async function createExample(topicId: number, d: any) {
  const r = await query(
    `INSERT INTO examples (topic_id, sort_order, is_published, title, problem, solution, answer)
     VALUES ($1, COALESCE($2, (SELECT COALESCE(MAX(sort_order),0)+1 FROM examples WHERE topic_id=$1)), $3, $4, $5, $6, $7)
     RETURNING *`,
    [topicId, d.sortOrder ?? null, !!d.isPublished, JSON.stringify(normalizeTr(d.title)),
      JSON.stringify(normalizeTr(d.problem)), JSON.stringify(normalizeTr(d.solution)), JSON.stringify(normalizeTr(d.answer))],
  );
  return mapExample(r.rows[0]);
}

export async function updateExample(id: number, d: any) {
  const r = await query(
    `UPDATE examples SET title=$1, problem=$2, solution=$3, answer=$4, is_published=$5,
       sort_order = COALESCE($6, sort_order), updated_at = NOW()
     WHERE id = $7 RETURNING *`,
    [JSON.stringify(normalizeTr(d.title)), JSON.stringify(normalizeTr(d.problem)),
      JSON.stringify(normalizeTr(d.solution)), JSON.stringify(normalizeTr(d.answer)),
      !!d.isPublished, d.sortOrder ?? null, id],
  );
  return r.rows[0] ? mapExample(r.rows[0]) : null;
}

export async function deleteExample(id: number) {
  await query('DELETE FROM examples WHERE id = $1', [id]);
}

/* ---------- Tasks ---------- */
export async function listTasks(topicId: number, publishedOnly: boolean) {
  const r = await query(
    `SELECT * FROM tasks WHERE topic_id = $1 AND ($2::boolean = false OR is_published = true)
     ORDER BY sort_order, id`,
    [topicId, publishedOnly],
  );
  return r.rows.map(mapTask);
}

function mapTask(r: any) {
  return {
    id: r.id,
    topicId: r.topic_id,
    sortOrder: r.sort_order,
    isPublished: r.is_published,
    title: r.title || {},
    body: r.body || {},
    correctAnswer: r.correct_answer,
    points: r.points,
    difficulty: r.difficulty || 'MEDIUM',
    taskType: r.task_type || 'OPEN',
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export async function createTask(topicId: number, d: any) {
  const r = await query(
    `INSERT INTO tasks (topic_id, title, body, correct_answer, points, sort_order, is_published, difficulty, task_type)
     VALUES ($1,$2,$3,$4,$5, COALESCE($6,(SELECT COALESCE(MAX(sort_order),0)+1 FROM tasks WHERE topic_id=$1)), $7, $8, $9)
     RETURNING *`,
    [topicId, JSON.stringify(normalizeTr(d.title)), JSON.stringify(normalizeTr(d.body)),
      d.correctAnswer ? JSON.stringify(d.correctAnswer) : null, d.points ?? 1, d.sortOrder ?? null,
      !!d.isPublished, d.difficulty || 'MEDIUM', d.taskType || 'OPEN'],
  );
  return mapTask(r.rows[0]);
}

export async function updateTask(id: number, d: any) {
  const r = await query(
    `UPDATE tasks SET title=$1, body=$2, correct_answer=$3, points=$4, is_published=$5,
       difficulty=$6, task_type=$7, sort_order=COALESCE($8,sort_order), updated_at=NOW()
     WHERE id=$9 RETURNING *`,
    [JSON.stringify(normalizeTr(d.title)), JSON.stringify(normalizeTr(d.body)),
      d.correctAnswer ? JSON.stringify(d.correctAnswer) : null, d.points ?? 1, !!d.isPublished,
      d.difficulty || 'MEDIUM', d.taskType || 'OPEN', d.sortOrder ?? null, id],
  );
  return r.rows[0] ? mapTask(r.rows[0]) : null;
}

export async function deleteTask(id: number) {
  await query('DELETE FROM tasks WHERE id = $1', [id]);
}

/* ---------- Materials ---------- */
export async function listMaterials(topicId: number) {
  const r = await query(
    `SELECT * FROM educational_materials WHERE topic_id = $1 ORDER BY sort_order, id`,
    [topicId],
  );
  return r.rows.map((r) => ({
    id: r.id,
    topicId: r.topic_id,
    kind: r.kind,
    title: r.title || {},
    url: r.url,
    sortOrder: r.sort_order,
    createdAt: r.created_at,
  }));
}

export async function createMaterial(topicId: number, d: any) {
  const r = await query(
    `INSERT INTO educational_materials (topic_id, kind, title, url, sort_order)
     VALUES ($1,$2,$3,$4, COALESCE($5,(SELECT COALESCE(MAX(sort_order),0)+1 FROM educational_materials WHERE topic_id=$1)))
     RETURNING *`,
    [topicId, d.kind, JSON.stringify(normalizeTr(d.title)), d.url, d.sortOrder ?? null],
  );
  const x = r.rows[0];
  return { id: x.id, topicId: x.topic_id, kind: x.kind, title: x.title, url: x.url, sortOrder: x.sort_order, createdAt: x.created_at };
}

export async function updateMaterial(id: number, d: any) {
  const r = await query(
    `UPDATE educational_materials SET kind=$1, title=$2, url=$3, sort_order=COALESCE($4,sort_order) WHERE id=$5 RETURNING *`,
    [d.kind, JSON.stringify(normalizeTr(d.title)), d.url, d.sortOrder ?? null, id],
  );
  if (!r.rows[0]) return null;
  const x = r.rows[0];
  return { id: x.id, topicId: x.topic_id, kind: x.kind, title: x.title, url: x.url, sortOrder: x.sort_order, createdAt: x.created_at };
}

export async function deleteMaterial(id: number) {
  await query('DELETE FROM educational_materials WHERE id = $1', [id]);
}

/* ---------- Quizzes ---------- */
export async function listQuizzes(topicId: number, publishedOnly: boolean, includeQuestions: boolean) {
  const r = await query(
    `SELECT * FROM quizzes WHERE topic_id = $1 AND ($2::boolean = false OR is_published = true) ORDER BY id`,
    [topicId, publishedOnly],
  );
  const quizzes = [];
  for (const q of r.rows) {
    const item: any = {
      id: q.id,
      topicId: q.topic_id,
      kind: q.kind,
      title: q.title || {},
      timeLimitSec: q.time_limit_sec,
      passPercent: q.pass_percent,
      isPublished: q.is_published,
      createdAt: q.created_at,
      updatedAt: q.updated_at,
    };
    if (includeQuestions) {
      item.questions = await listQuestions(q.id, !publishedOnly);
    } else {
      const c = await query('SELECT COUNT(*)::int AS n FROM quiz_questions WHERE quiz_id=$1', [q.id]);
      item.questionCount = c.rows[0].n;
    }
    quizzes.push(item);
  }
  return quizzes;
}

export async function listQuestions(quizId: number, includeCorrect: boolean) {
  const qs = await query('SELECT * FROM quiz_questions WHERE quiz_id=$1 ORDER BY sort_order, id', [quizId]);
  const out = [];
  for (const q of qs.rows) {
    const ans = await query('SELECT * FROM quiz_answers WHERE question_id=$1 ORDER BY sort_order, id', [q.id]);
    out.push({
      id: q.id,
      quizId: q.quiz_id,
      text: q.text || {},
      points: q.points,
      sortOrder: q.sort_order,
      answers: ans.rows.map((a) => ({
        id: a.id,
        text: a.text || {},
        isCorrect: includeCorrect ? a.is_correct : undefined,
        sortOrder: a.sort_order,
      })),
    });
  }
  return out;
}

export async function createQuiz(topicId: number, d: any) {
  const r = await query(
    `INSERT INTO quizzes (topic_id, kind, title, time_limit_sec, pass_percent, is_published)
     VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
    [topicId, d.kind || 'QUIZ', JSON.stringify(normalizeTr(d.title)), d.timeLimitSec ?? null, d.passPercent ?? 60, !!d.isPublished],
  );
  const q = r.rows[0];
  return {
    id: q.id, topicId: q.topic_id, kind: q.kind, title: q.title, timeLimitSec: q.time_limit_sec,
    passPercent: q.pass_percent, isPublished: q.is_published, createdAt: q.created_at, updatedAt: q.updated_at, questionCount: 0,
  };
}

export async function updateQuiz(id: number, d: any) {
  const r = await query(
    `UPDATE quizzes SET title=$1, kind=$2, time_limit_sec=$3, pass_percent=$4, is_published=$5, updated_at=NOW()
     WHERE id=$6 RETURNING *`,
    [JSON.stringify(normalizeTr(d.title)), d.kind || 'QUIZ', d.timeLimitSec ?? null, d.passPercent ?? 60, !!d.isPublished, id],
  );
  if (!r.rows[0]) return null;
  const q = r.rows[0];
  return {
    id: q.id, topicId: q.topic_id, kind: q.kind, title: q.title, timeLimitSec: q.time_limit_sec,
    passPercent: q.pass_percent, isPublished: q.is_published, createdAt: q.created_at, updatedAt: q.updated_at,
  };
}

export async function deleteQuiz(id: number) {
  await query('DELETE FROM quizzes WHERE id = $1', [id]);
}

export async function saveQuestion(quizId: number, d: any, questionId?: number) {
  return withTransaction(async (c: PoolClient) => {
    let qid = questionId;
    if (qid) {
      await c.query(
        `UPDATE quiz_questions SET text=$1, points=$2, sort_order=COALESCE($3,sort_order) WHERE id=$4 AND quiz_id=$5`,
        [JSON.stringify(normalizeTr(d.text)), d.points ?? 1, d.sortOrder ?? null, qid, quizId],
      );
      await c.query('DELETE FROM quiz_answers WHERE question_id=$1', [qid]);
    } else {
      const r = await c.query(
        `INSERT INTO quiz_questions (quiz_id, text, points, sort_order)
         VALUES ($1,$2,$3, COALESCE($4,(SELECT COALESCE(MAX(sort_order),0)+1 FROM quiz_questions WHERE quiz_id=$1)))
         RETURNING id`,
        [quizId, JSON.stringify(normalizeTr(d.text)), d.points ?? 1, d.sortOrder ?? null],
      );
      qid = r.rows[0].id;
    }
    const answers = Array.isArray(d.answers) ? d.answers : [];
    let i = 0;
    for (const a of answers) {
      await c.query(
        `INSERT INTO quiz_answers (question_id, text, is_correct, sort_order) VALUES ($1,$2,$3,$4)`,
        [qid, JSON.stringify(normalizeTr(a.text)), !!a.isCorrect, i++],
      );
    }
    return qid as number;
  });
}

export async function deleteQuestion(id: number) {
  await query('DELETE FROM quiz_questions WHERE id = $1', [id]);
}

/* ---------- Progress helpers ---------- */
export async function touchProgress(userId: number, topicId: number, patch: Partial<{ theory: boolean; examples: boolean; percent: number; status: string }>) {
  await query(
    `INSERT INTO student_progress (user_id, topic_id, status, progress_percent, theory_viewed, examples_viewed, last_accessed_at)
     VALUES ($1,$2,'IN_PROGRESS',$3,$4,$5,NOW())
     ON CONFLICT (user_id, topic_id) DO UPDATE SET
       last_accessed_at = NOW(),
       theory_viewed = student_progress.theory_viewed OR EXCLUDED.theory_viewed,
       examples_viewed = student_progress.examples_viewed OR EXCLUDED.examples_viewed,
       progress_percent = GREATEST(student_progress.progress_percent, EXCLUDED.progress_percent),
       status = CASE
         WHEN EXCLUDED.progress_percent >= 100 OR student_progress.progress_percent >= 100 THEN 'COMPLETED'
         ELSE 'IN_PROGRESS' END,
       completed_at = CASE
         WHEN EXCLUDED.progress_percent >= 100 OR student_progress.progress_percent >= 100 THEN COALESCE(student_progress.completed_at, NOW())
         ELSE student_progress.completed_at END`,
    [userId, topicId, patch.percent ?? 0, !!patch.theory, !!patch.examples],
  );
}
