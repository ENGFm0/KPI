'use strict';
const express = require('express');
const { z } = require('zod');
const { query } = require('../db/pool');
const { validate } = require('../middleware/validate');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { AppError, asyncHandler } = require('../middleware/error');

const router = express.Router();
router.use(requireAuth);
const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

// الموظف يرى مهامه؛ المدير يرى الكل أو حسب owner
router.get('/', validate(z.object({ owner_id: z.coerce.number().int().positive().optional(), kind: z.enum(['task', 'plan']).optional() }), 'query'),
  asyncHandler(async (req, res) => {
    const where = [], vals = []; let i = 1;
    if (req.query.owner_id && req.user.role === 'admin') { where.push(`t.owner_id=$${i++}`); vals.push(req.query.owner_id); }
    else if (req.user.role !== 'admin' || !req.query.owner_id) { where.push(`t.owner_id=$${i++}`); vals.push(req.user.id); }
    if (req.query.kind) { where.push(`t.kind=$${i++}`); vals.push(req.query.kind); }
    const { rows } = await query(
      `SELECT t.*, k.title AS kpi_title, ab.full_name AS assigned_by_name
         FROM tasks t LEFT JOIN kpis k ON k.id=t.kpi_id LEFT JOIN users ab ON ab.id=t.assigned_by
        WHERE ${where.join(' AND ')} ORDER BY t.due_date NULLS LAST, t.created_at DESC`, vals);
    res.json({ data: rows });
  }));

const baseSchema = z.object({
  title: z.string().min(1).max(255),
  kind: z.enum(['task', 'plan']).default('task'),
  owner_id: z.coerce.number().int().positive().optional(),   // للمدير: إسناد لموظف
  kpi_id: z.coerce.number().int().positive().optional().nullable(),
  priority: z.enum(['low', 'medium', 'high', 'critical']).default('medium'),
  status: z.enum(['todo', 'in_progress', 'done']).default('todo'),
  due_date: dateStr.optional().nullable(),
  progress: z.coerce.number().int().min(0).max(100).optional(),
});

router.post('/', validate(baseSchema), asyncHandler(async (req, res) => {
  const b = req.body;
  const ownerId = (req.user.role === 'admin' && b.owner_id) ? b.owner_id : req.user.id;
  const assignedBy = ownerId !== req.user.id ? req.user.id : null;
  const { rows } = await query(
    `INSERT INTO tasks (title, kind, owner_id, assigned_by, kpi_id, priority, status, due_date, progress, completed_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
    [b.title, b.kind, ownerId, assignedBy, b.kpi_id || null, b.priority, b.status, b.due_date || null, b.progress || 0,
     b.status === 'done' ? new Date() : null]);
  res.status(201).json({ data: rows[0] });
}));

router.patch('/:id', validate(baseSchema.partial()), asyncHandler(async (req, res) => {
  const cur = await query('SELECT * FROM tasks WHERE id=$1', [req.params.id]);
  if (!cur.rowCount) throw new AppError(404, 'المهمة غير موجودة');
  const task = cur.rows[0];
  if (req.user.role !== 'admin' && String(task.owner_id) !== String(req.user.id)) throw new AppError(403, 'غير مصرّح');
  const fields = [], vals = []; let i = 1;
  for (const k of ['title', 'kind', 'kpi_id', 'priority', 'status', 'due_date', 'progress', 'owner_id']) if (req.body[k] !== undefined) { fields.push(`${k}=$${i++}`); vals.push(req.body[k]); }
  let kpiDelta = 0;
  if (req.body.status !== undefined) {
    if (req.body.status === 'done' && task.status !== 'done') { fields.push('completed_at=now()'); kpiDelta = 1; }
    else if (req.body.status !== 'done' && task.status === 'done') { fields.push('completed_at=NULL'); kpiDelta = -1; }
  }
  if (!fields.length) throw new AppError(400, 'لا توجد حقول للتحديث');
  vals.push(req.params.id);
  const { rows } = await query(`UPDATE tasks SET ${fields.join(',')} WHERE id=$${i} RETURNING *`, vals);
  if (kpiDelta && task.kpi_id) await query('UPDATE kpis SET current_value=GREATEST(0,current_value+$1) WHERE id=$2', [kpiDelta, task.kpi_id]);
  res.json({ data: rows[0] });
}));

router.delete('/:id', asyncHandler(async (req, res) => {
  const cur = await query('SELECT * FROM tasks WHERE id=$1', [req.params.id]);
  if (!cur.rowCount) throw new AppError(404, 'المهمة غير موجودة');
  const task = cur.rows[0];
  if (req.user.role !== 'admin' && String(task.owner_id) !== String(req.user.id)) throw new AppError(403, 'غير مصرّح');
  await query('DELETE FROM tasks WHERE id=$1', [req.params.id]);
  if (task.status === 'done' && task.kpi_id) await query('UPDATE kpis SET current_value=GREATEST(0,current_value-1) WHERE id=$1', [task.kpi_id]);
  res.json({ ok: true });
}));

module.exports = router;
