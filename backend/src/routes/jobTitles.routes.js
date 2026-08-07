'use strict';
const express = require('express');
const { z } = require('zod');
const { query } = require('../db/pool');
const { validate } = require('../middleware/validate');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { AppError, asyncHandler } = require('../middleware/error');

const router = express.Router();
router.use(requireAuth, requireAdmin);

router.get('/', asyncHandler(async (req, res) => {
  const { rows } = await query(
    `SELECT jt.id, jt.name, (SELECT COUNT(*)::int FROM users u WHERE u.job_title=jt.name AND u.is_active) AS members
       FROM job_titles jt ORDER BY jt.name`);
  res.json({ data: rows });
}));

router.post('/', validate(z.object({ name: z.string().min(1).max(150) })), asyncHandler(async (req, res) => {
  const name = req.body.name.trim();
  if ((await query('SELECT 1 FROM job_titles WHERE name=$1', [name])).rowCount) throw new AppError(409, 'المسمى موجود بالفعل');
  const { rows } = await query('INSERT INTO job_titles (name) VALUES ($1) RETURNING id, name', [name]);
  res.status(201).json({ data: { ...rows[0], members: 0 } });
}));

router.delete('/:id', asyncHandler(async (req, res) => {
  const { rows } = await query('DELETE FROM job_titles WHERE id=$1 RETURNING id', [req.params.id]);
  if (!rows[0]) throw new AppError(404, 'المسمى غير موجود');
  res.json({ ok: true });
}));

module.exports = router;
