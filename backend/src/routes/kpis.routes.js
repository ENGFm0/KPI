'use strict';
const express = require('express');
const { z } = require('zod');
const { query } = require('../db/pool');
const { validate } = require('../middleware/validate');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { AppError, asyncHandler } = require('../middleware/error');

const router = express.Router();
router.use(requireAuth);
const numeric = z.union([z.number(), z.string().regex(/^-?\d+(\.\d+)?$/)]).transform(Number);

// عرض: الموظف يرى مؤشراته؛ المدير يرى الكل أو حسب owner
router.get('/', validate(z.object({ owner_id: z.coerce.number().int().positive().optional(), mine: z.enum(['true', 'false']).optional() }), 'query'),
  asyncHandler(async (req, res) => {
    const where = [], vals = []; let i = 1;
    if (req.query.mine === 'true') { where.push(`k.owner_id=$${i++}`); vals.push(req.user.id); }
    else if (req.query.owner_id) { where.push(`k.owner_id=$${i++}`); vals.push(req.query.owner_id); }
    else if (req.user.role !== 'admin') { where.push(`k.owner_id=$${i++}`); vals.push(req.user.id); }
    const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const { rows } = await query(
      `SELECT k.*, u.full_name AS owner_name, u.username AS owner_username, u.job_title AS owner_job_title
         FROM kpis k LEFT JOIN users u ON u.id=k.owner_id ${clause} ORDER BY k.created_at DESC`, vals);
    res.json({ data: rows });
  }));

const baseSchema = z.object({
  title: z.string().min(1).max(255),
  owner_id: z.coerce.number().int().positive().optional(),
  target_value: numeric.optional().nullable(),
  current_value: numeric.optional(),
  unit: z.string().max(30).optional().nullable(),
  period: z.enum(['daily', 'weekly', 'monthly', 'quarterly', 'annual']).default('monthly'),
});

// إنشاء: للمدير (لأي موظف)، أو الموظف لنفسه
router.post('/', validate(baseSchema), asyncHandler(async (req, res) => {
  const b = req.body;
  const ownerId = req.user.role === 'admin' ? (b.owner_id || req.user.id) : req.user.id;
  const { rows } = await query(
    `INSERT INTO kpis (title, owner_id, target_value, current_value, unit, period, created_by)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
    [b.title, ownerId, b.target_value ?? null, b.current_value ?? 0, b.unit || null, b.period, req.user.id]);
  res.status(201).json({ data: rows[0] });
}));

// إسناد جماعي حسب المسمى الوظيفي (للمدير)
router.post('/assign-group', requireAdmin, validate(baseSchema.extend({ job_title: z.string().min(1) })), asyncHandler(async (req, res) => {
  const b = req.body;
  const members = await query("SELECT id FROM users WHERE job_title=$1 AND is_active AND role='employee'", [b.job_title]);
  if (!members.rowCount) throw new AppError(400, 'لا يوجد موظفون بهذا المسمى');
  for (const m of members.rows) {
    await query(`INSERT INTO kpis (title, owner_id, target_value, current_value, unit, period, created_by) VALUES ($1,$2,$3,$4,$5,$6,$7)`,
      [b.title, m.id, b.target_value ?? null, b.current_value ?? 0, b.unit || null, b.period, req.user.id]);
  }
  res.status(201).json({ count: members.rowCount });
}));

async function canManage(req, kpi) {
  return req.user.role === 'admin' || String(kpi.owner_id) === String(req.user.id) || String(kpi.created_by) === String(req.user.id);
}

router.patch('/:id', validate(baseSchema.partial()), asyncHandler(async (req, res) => {
  const cur = await query('SELECT * FROM kpis WHERE id=$1', [req.params.id]);
  if (!cur.rowCount) throw new AppError(404, 'المؤشر غير موجود');
  if (!(await canManage(req, cur.rows[0]))) throw new AppError(403, 'غير مصرّح');
  const fields = [], vals = []; let i = 1;
  for (const k of ['title', 'owner_id', 'target_value', 'current_value', 'unit', 'period']) if (req.body[k] !== undefined) { fields.push(`${k}=$${i++}`); vals.push(req.body[k]); }
  if (!fields.length) throw new AppError(400, 'لا توجد حقول للتحديث');
  vals.push(req.params.id);
  const { rows } = await query(`UPDATE kpis SET ${fields.join(',')} WHERE id=$${i} RETURNING *`, vals);
  res.json({ data: rows[0] });
}));

router.delete('/:id', asyncHandler(async (req, res) => {
  const cur = await query('SELECT * FROM kpis WHERE id=$1', [req.params.id]);
  if (!cur.rowCount) throw new AppError(404, 'المؤشر غير موجود');
  if (!(await canManage(req, cur.rows[0]))) throw new AppError(403, 'غير مصرّح');
  await query('DELETE FROM kpis WHERE id=$1', [req.params.id]);
  res.json({ ok: true });
}));

module.exports = router;
