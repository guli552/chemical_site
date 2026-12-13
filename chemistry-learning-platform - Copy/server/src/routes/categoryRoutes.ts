import { Router } from 'express';
import { query } from '../config/db';
import { authenticate } from '../middleware/auth';
import { listCategories } from '../services/categoryService';
import { listTopics } from '../services/topicService';
import { logActivity } from '../services/userService';
import { HttpError, asyncHandler, intParam } from '../utils/http';

const router = Router();
router.use(authenticate);

// Students only ever see PUBLISHED categories (even an admin using this endpoint).
router.get('/', asyncHandler(async (_req, res) => {
  res.json({ categories: await listCategories({ includeHidden: false }) });
}));

router.get('/recent', asyncHandler(async (req, res) => {
  const r = await query(
    `SELECT entity_id, MAX(created_at) AS last FROM activity_logs
     WHERE user_id=$1 AND action='category_view' AND entity_id IS NOT NULL
     GROUP BY entity_id ORDER BY last DESC LIMIT 6`,
    [req.user!.id],
  );
  const all = await listCategories({ includeHidden: false });
  const order = r.rows.map((x) => x.entity_id as number);
  res.json({
    categories: order.map((id) => all.find((c) => c.id === id)).filter(Boolean).slice(0, 4),
  });
}));

router.get('/:id', asyncHandler(async (req, res) => {
  const id = intParam(req.params.id);
  const [cat] = await listCategories({ includeHidden: false, id });
  if (!cat) throw new HttpError(404, 'not_found');
  await logActivity(req.user!.id, 'category_view', 'category', id);
  const topics = await listTopics({ includeHidden: false, categoryId: id });
  res.json({ category: cat, topics });
}));

router.get('/:id/topics', asyncHandler(async (req, res) => {
  const id = intParam(req.params.id);
  const [cat] = await listCategories({ includeHidden: false, id });
  if (!cat) throw new HttpError(404, 'not_found');
  const topics = await listTopics({ includeHidden: false, categoryId: id });
  res.json({ topics });
}));

export default router;
