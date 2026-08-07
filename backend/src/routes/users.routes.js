'use strict';
const express = require('express');
const bcrypt = require('bcryptjs');
const { z } = require('zod');
const { query } = require('../db/pool');
const env = require('../config/env');
const { validate } = require('../middleware/validate');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { AppError, asyncHandler } = require('../middleware/error');
const { genTempPassword } = require('../utils/tokens');

const router = express.Router();
router.use(requireAuth, requireAdmin); // إدارة المستخدمين للمدير فقط
const COLS = 'id, username, full_name, job_title, role, must_change_password, is_active, last_login_at, created_at';

router.get('/', asyncHandler(async (req, res) => {
  const { rows } = await query(`SELECT ${COLS} FROM users ORDER BY role='admin' DESC, created_at DESC`);
  res.json({ data: rows });
}));

// إنشاء موظف — بكلمة مرور مؤقتة (افتراضية أو مولّدة) يغيّرها عند أول دخول
router.post('/', validate(z.object({
  username: z.string().min(3).max(150),
  full_name: z.string().max(255).optional().nullable(),
  job_title: z.string().max(150).optional().nullable(),
  temp_password: z.string().min(6).max(300).optional(),
})), asyncHandler(async (req, res) => {
  const { username, full_name, job_title } = req.body;
  if ((await query('SELECT 1 FROM users WHERE username=$1', [username])).rowCount) throw new AppError(409, 'اسم المستخدم مستخدم بالفعل');
  const temp = req.body.temp_password || env.defaultTempPassword;
  const hash = await bcrypt.hash(temp, env.bcryptRounds);
  const { rows } = await query(
    `INSERT INTO users (username, full_name, job_title, password_hash, role, must_change_password, is_active)
     VALUES ($1,$2,$3,$4,'employee',true,true) RETURNING ${COLS}`,
    [username, full_name || null, job_title || null, hash]);
  res.status(201).json({ data: rows[0], temp_password: temp });
}));

const patchSchema = z.object({
  username: z.string().min(3).max(150).optional(),
  full_name: z.string().max(255).optional().nullable(),
  job_title: z.string().max(150).optional().nullable(),
  is_active: z.boolean().optional(),
});
router.patch('/:id', validate(patchSchema), asyncHandler(async (req, res) => {
  const cur = await query('SELECT id, role FROM users WHERE id=$1', [req.params.id]);
  if (!cur.rowCount) throw new AppError(404, 'المستخدم غير موجود');
  if (req.body.username) {
    const dup = await query('SELECT 1 FROM users WHERE username=$1 AND id<>$2', [req.body.username, req.params.id]);
    if (dup.rowCount) throw new AppError(409, 'اسم المستخدم مستخدم بالفعل');
  }
  const fields = [], vals = []; let i = 1;
  for (const k of ['username', 'full_name', 'job_title', 'is_active']) if (req.body[k] !== undefined) { fields.push(`${k}=$${i++}`); vals.push(req.body[k]); }
  if (!fields.length) throw new AppError(400, 'لا توجد حقول للتحديث');
  vals.push(req.params.id);
  const { rows } = await query(`UPDATE users SET ${fields.join(',')} WHERE id=$${i} RETURNING ${COLS}`, vals);
  res.json({ data: rows[0] });
}));

// إعادة تعيين كلمة المرور: توليد مؤقتة جديدة + إجبار التغيير
router.post('/:id/reset-password', asyncHandler(async (req, res) => {
  const cur = await query('SELECT id FROM users WHERE id=$1', [req.params.id]);
  if (!cur.rowCount) throw new AppError(404, 'المستخدم غير موجود');
  const temp = genTempPassword();
  const hash = await bcrypt.hash(temp, env.bcryptRounds);
  await query('UPDATE users SET password_hash=$1, must_change_password=true WHERE id=$2', [hash, req.params.id]);
  res.json({ temp_password: temp });
}));

router.delete('/:id', asyncHandler(async (req, res) => {
  const cur = await query('SELECT role FROM users WHERE id=$1', [req.params.id]);
  if (!cur.rowCount) throw new AppError(404, 'المستخدم غير موجود');
  if (cur.rows[0].role === 'admin') throw new AppError(400, 'لا يمكن حذف المدير');
  await query('DELETE FROM users WHERE id=$1', [req.params.id]);
  res.json({ ok: true });
}));

module.exports = router;
