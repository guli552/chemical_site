import { Router } from 'express';
import { z } from 'zod';
import { query } from '../config/db';
import { authenticate, requireRole } from '../middleware/auth';
import {
  createExample, createMaterial, createQuiz, createTask,
  deleteExample, deleteExplanationBlock, deleteMaterial, deleteQuestion, deleteQuiz, deleteTask,
  listExamples, listExplanations, listMaterials, listQuestions, listQuizzes, listTasks,
  saveExplanationBlock, saveQuestion, touchProgress, updateExample, updateMaterial, updateQuiz, updateTask,
  pickLang,
} from '../services/contentService';
import { listTopics } from '../services/topicService';
import { HttpError, asyncHandler, intParam } from '../utils/http';

const tr3 = z.object({ tk: z.string(), ru: z.string(), en: z.string() }).partial().transform((v) => ({
  tk: v.tk ?? '', ru: v.ru ?? '', en: v.en ?? '',
}));

const admin = Router();
admin.use(authenticate, requireRole('ADMIN'));

async function assertTopic(id: number) {
  const r = await query('SELECT id FROM topics WHERE id=$1', [id]);
  if (!r.rows[0]) throw new HttpError(404, 'not_found');
}

/* ---- full content bundle for admin ---- */
admin.get('/topics/:topicId/content', asyncHandler(async (req, res) => {
  const topicId = intParam(req.params.topicId);
  const [topic] = await listTopics({ includeHidden: true, id: topicId });
  if (!topic) throw new HttpError(404, 'not_found');
  const [explanations, examples, tasks, quizzes, materials] = await Promise.all([
    listExplanations(topicId, false),
    listExamples(topicId, false),
    listTasks(topicId, false),
    listQuizzes(topicId, false, true),
    listMaterials(topicId),
  ]);
  res.json({ topic, explanations, examples, tasks, quizzes, materials });
}));

/* Explanations */
admin.post('/topics/:topicId/explanations', asyncHandler(async (req, res) => {
  const topicId = intParam(req.params.topicId);
  await assertTopic(topicId);
  const d = z.object({ bodies: tr3, isPublished: z.boolean().optional(), sortOrder: z.number().int().optional() }).parse(req.body);
  const sortOrder = await saveExplanationBlock(topicId, d.sortOrder ?? null, d.bodies, d.isPublished ?? true);
  res.status(201).json({ sortOrder, explanations: await listExplanations(topicId, false) });
}));
admin.put('/topics/:topicId/explanations/:sortOrder', asyncHandler(async (req, res) => {
  const topicId = intParam(req.params.topicId);
  const sortOrder = Number(req.params.sortOrder);
  const d = z.object({ bodies: tr3, isPublished: z.boolean().optional() }).parse(req.body);
  await saveExplanationBlock(topicId, sortOrder, d.bodies, d.isPublished ?? true);
  res.json({ explanations: await listExplanations(topicId, false) });
}));
admin.delete('/topics/:topicId/explanations/:sortOrder', asyncHandler(async (req, res) => {
  await deleteExplanationBlock(intParam(req.params.topicId), Number(req.params.sortOrder));
  res.json({ ok: true });
}));

/* Examples */
admin.post('/topics/:topicId/examples', asyncHandler(async (req, res) => {
  const topicId = intParam(req.params.topicId);
  await assertTopic(topicId);
  const d = z.object({
    title: tr3, problem: tr3, solution: tr3, answer: tr3,
    isPublished: z.boolean().optional(), sortOrder: z.number().int().optional(),
  }).parse(req.body);
  res.status(201).json({ example: await createExample(topicId, d) });
}));
admin.put('/examples/:id', asyncHandler(async (req, res) => {
  const d = z.object({
    title: tr3, problem: tr3, solution: tr3, answer: tr3,
    isPublished: z.boolean().optional(), sortOrder: z.number().int().optional(),
  }).parse(req.body);
  const example = await updateExample(intParam(req.params.id), d);
  if (!example) throw new HttpError(404, 'not_found');
  res.json({ example });
}));
admin.delete('/examples/:id', asyncHandler(async (req, res) => {
  await deleteExample(intParam(req.params.id));
  res.json({ ok: true });
}));

/* Tasks */
admin.post('/topics/:topicId/tasks', asyncHandler(async (req, res) => {
  const topicId = intParam(req.params.topicId);
  await assertTopic(topicId);
  const d = z.object({
    title: tr3, body: tr3, correctAnswer: z.any().optional(),
    points: z.number().int().min(1).max(100).optional(),
    isPublished: z.boolean().optional(), sortOrder: z.number().int().optional(),
    difficulty: z.enum(['EASY', 'MEDIUM', 'HARD']).optional(),
    taskType: z.enum(['OPEN', 'SHORT', 'NUMERIC']).optional(),
  }).parse(req.body);
  res.status(201).json({ task: await createTask(topicId, d) });
}));
admin.put('/tasks/:id', asyncHandler(async (req, res) => {
  const d = z.object({
    title: tr3, body: tr3, correctAnswer: z.any().optional(),
    points: z.number().int().min(1).max(100).optional(),
    isPublished: z.boolean().optional(), sortOrder: z.number().int().optional(),
    difficulty: z.enum(['EASY', 'MEDIUM', 'HARD']).optional(),
    taskType: z.enum(['OPEN', 'SHORT', 'NUMERIC']).optional(),
  }).parse(req.body);
  const task = await updateTask(intParam(req.params.id), d);
  if (!task) throw new HttpError(404, 'not_found');
  res.json({ task });
}));
admin.delete('/tasks/:id', asyncHandler(async (req, res) => {
  await deleteTask(intParam(req.params.id));
  res.json({ ok: true });
}));

/* Materials */
admin.post('/topics/:topicId/materials', asyncHandler(async (req, res) => {
  const topicId = intParam(req.params.topicId);
  await assertTopic(topicId);
  const d = z.object({
    kind: z.enum(['IMAGE', 'VIDEO', 'PDF', 'LINK', 'OTHER']),
    title: tr3, url: z.string().min(1).max(2000),
    sortOrder: z.number().int().optional(),
  }).parse(req.body);
  res.status(201).json({ material: await createMaterial(topicId, d) });
}));
admin.put('/materials/:id', asyncHandler(async (req, res) => {
  const d = z.object({
    kind: z.enum(['IMAGE', 'VIDEO', 'PDF', 'LINK', 'OTHER']),
    title: tr3, url: z.string().min(1).max(2000),
    sortOrder: z.number().int().optional(),
  }).parse(req.body);
  const material = await updateMaterial(intParam(req.params.id), d);
  if (!material) throw new HttpError(404, 'not_found');
  res.json({ material });
}));
admin.delete('/materials/:id', asyncHandler(async (req, res) => {
  await deleteMaterial(intParam(req.params.id));
  res.json({ ok: true });
}));

/* Quizzes */
admin.post('/topics/:topicId/quizzes', asyncHandler(async (req, res) => {
  const topicId = intParam(req.params.topicId);
  await assertTopic(topicId);
  const d = z.object({
    title: tr3, kind: z.enum(['QUIZ', 'TEST']).optional(),
    timeLimitSec: z.number().int().positive().nullable().optional(),
    passPercent: z.number().int().min(0).max(100).optional(),
    isPublished: z.boolean().optional(),
  }).parse(req.body);
  res.status(201).json({ quiz: await createQuiz(topicId, d) });
}));
admin.put('/quizzes/:id', asyncHandler(async (req, res) => {
  const d = z.object({
    title: tr3, kind: z.enum(['QUIZ', 'TEST']).optional(),
    timeLimitSec: z.number().int().positive().nullable().optional(),
    passPercent: z.number().int().min(0).max(100).optional(),
    isPublished: z.boolean().optional(),
  }).parse(req.body);
  const quiz = await updateQuiz(intParam(req.params.id), d);
  if (!quiz) throw new HttpError(404, 'not_found');
  res.json({ quiz });
}));
admin.delete('/quizzes/:id', asyncHandler(async (req, res) => {
  await deleteQuiz(intParam(req.params.id));
  res.json({ ok: true });
}));

admin.post('/quizzes/:id/questions', asyncHandler(async (req, res) => {
  const quizId = intParam(req.params.id);
  const d = z.object({
    text: tr3, points: z.number().int().min(1).optional(), sortOrder: z.number().int().optional(),
    answers: z.array(z.object({ text: tr3, isCorrect: z.boolean() })).min(2),
  }).parse(req.body);
  if (!d.answers.some((a) => a.isCorrect)) throw new HttpError(400, 'validation', { answers: 'required' });
  const id = await saveQuestion(quizId, d);
  res.status(201).json({ questionId: id, questions: await listQuestions(quizId, true) });
}));
admin.put('/questions/:id', asyncHandler(async (req, res) => {
  const qid = intParam(req.params.id);
  const row = await query('SELECT quiz_id FROM quiz_questions WHERE id=$1', [qid]);
  if (!row.rows[0]) throw new HttpError(404, 'not_found');
  const d = z.object({
    text: tr3, points: z.number().int().min(1).optional(), sortOrder: z.number().int().optional(),
    answers: z.array(z.object({ text: tr3, isCorrect: z.boolean() })).min(2),
  }).parse(req.body);
  await saveQuestion(row.rows[0].quiz_id, d, qid);
  res.json({ questions: await listQuestions(row.rows[0].quiz_id, true) });
}));
admin.delete('/questions/:id', asyncHandler(async (req, res) => {
  await deleteQuestion(intParam(req.params.id));
  res.json({ ok: true });
}));

export const adminContentRoutes = admin;

/* ===================== Student content ===================== */
const student = Router();
student.use(authenticate);

student.get('/topics/:topicId', asyncHandler(async (req, res) => {
  const topicId = intParam(req.params.topicId);
  const [topic] = await listTopics({ includeHidden: false, id: topicId });
  if (!topic) throw new HttpError(404, 'not_found');
  // Ensure parent category is published
  const cat = await query('SELECT is_published FROM categories WHERE id=$1', [topic.categoryId]);
  if (!cat.rows[0]?.is_published) throw new HttpError(404, 'not_found');

  const [explanations, examples, tasks, quizzes, materials] = await Promise.all([
    listExplanations(topicId, true),
    listExamples(topicId, true),
    listTasks(topicId, true),
    listQuizzes(topicId, true, true), // questions without isCorrect for students - wait, listQuestions with includeCorrect=false
    listMaterials(topicId),
  ]);

  // Strip correct answers from quizzes for students
  const safeQuizzes = quizzes.map((q: any) => ({
    ...q,
    questions: (q.questions || []).map((qq: any) => ({
      ...qq,
      answers: (qq.answers || []).map((a: any) => ({ id: a.id, text: a.text, sortOrder: a.sortOrder })),
    })),
  }));

  await touchProgress(req.user!.id, topicId, { theory: true, percent: 5 });

  const prog = await query(
    `SELECT status, progress_percent, theory_viewed, examples_viewed FROM student_progress WHERE user_id=$1 AND topic_id=$2`,
    [req.user!.id, topicId],
  );

  res.json({
    topic,
    explanations,
    examples,
    tasks: tasks.map((t) => ({ ...t, correctAnswer: undefined })),
    quizzes: safeQuizzes,
    materials,
    progress: prog.rows[0]
      ? { status: prog.rows[0].status, percent: prog.rows[0].progress_percent, theoryViewed: prog.rows[0].theory_viewed, examplesViewed: prog.rows[0].examples_viewed }
      : { status: 'IN_PROGRESS', percent: 5, theoryViewed: true, examplesViewed: false },
  });
}));

student.post('/topics/:topicId/progress', asyncHandler(async (req, res) => {
  const topicId = intParam(req.params.topicId);
  const d = z.object({
    theory: z.boolean().optional(),
    examples: z.boolean().optional(),
    percent: z.number().int().min(0).max(100).optional(),
  }).parse(req.body);
  await touchProgress(req.user!.id, topicId, d);
  res.json({ ok: true });
}));

student.post('/tasks/:id/submit', asyncHandler(async (req, res) => {
  const taskId = intParam(req.params.id);
  const d = z.object({ answer: z.string().max(5000) }).parse(req.body);
  const t = await query('SELECT * FROM tasks WHERE id=$1 AND is_published=true', [taskId]);
  if (!t.rows[0]) throw new HttpError(404, 'not_found');
  const task = t.rows[0];
  let score: number | null = null;
  let maxScore = task.points;
  const correct = task.correct_answer;
  if (correct && (task.task_type === 'SHORT' || task.task_type === 'NUMERIC')) {
    const expected = typeof correct === 'object' ? String(correct.value ?? correct.tk ?? correct.en ?? '').trim().toLowerCase() : String(correct).trim().toLowerCase();
    score = d.answer.trim().toLowerCase() === expected ? task.points : 0;
  }
  await query(
    `INSERT INTO student_submissions (user_id, task_id, answers, score, max_score) VALUES ($1,$2,$3,$4,$5)`,
    [req.user!.id, taskId, JSON.stringify({ answer: d.answer }), score, maxScore],
  );
  await touchProgress(req.user!.id, task.topic_id, { percent: 40 });
  res.status(201).json({
    ok: true,
    score,
    maxScore,
    feedback: score === null ? 'submitted' : score > 0 ? 'correct' : 'incorrect',
  });
}));

student.post('/quizzes/:id/submit', asyncHandler(async (req, res) => {
  const quizId = intParam(req.params.id);
  const d = z.object({
    answers: z.record(z.string(), z.union([z.number(), z.array(z.number())])),
  }).parse(req.body);

  const quiz = await query('SELECT * FROM quizzes WHERE id=$1 AND is_published=true', [quizId]);
  if (!quiz.rows[0]) throw new HttpError(404, 'not_found');
  const q = quiz.rows[0];

  const questions = await listQuestions(quizId, true);
  let score = 0;
  let maxScore = 0;
  const review: any[] = [];

  for (const question of questions) {
    maxScore += question.points;
    const selected = d.answers[String(question.id)];
    const correctIds = question.answers.filter((a: any) => a.isCorrect).map((a: any) => a.id);
    let ok = false;
    if (Array.isArray(selected)) {
      ok = selected.length === correctIds.length && selected.every((id) => correctIds.includes(id));
    } else if (typeof selected === 'number') {
      ok = correctIds.length === 1 && correctIds[0] === selected;
    }
    if (ok) score += question.points;
    review.push({
      questionId: question.id,
      text: question.text,
      correct: ok,
      correctAnswerIds: correctIds,
      selected,
      answers: question.answers,
      points: question.points,
    });
  }

  const percent = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;
  const passed = percent >= (q.pass_percent ?? 60);

  await query(
    `INSERT INTO student_quiz_attempts (user_id, quiz_id, answers, score, max_score, percent, passed)
     VALUES ($1,$2,$3,$4,$5,$6,$7)`,
    [req.user!.id, quizId, JSON.stringify(d.answers), score, maxScore, percent, passed],
  );
  await query(
    `INSERT INTO student_submissions (user_id, quiz_id, answers, score, max_score) VALUES ($1,$2,$3,$4,$5)`,
    [req.user!.id, quizId, JSON.stringify(d.answers), score, maxScore],
  );
  await touchProgress(req.user!.id, q.topic_id, { percent: passed ? 100 : 70 });

  res.status(201).json({ score, maxScore, percent, passed, review });
}));

export const studentContentRoutes = student;
