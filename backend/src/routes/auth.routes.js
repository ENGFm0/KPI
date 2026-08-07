'use strict';
const express = require('express');
const bcrypt = require('bcryptjs');
const { z } = require('zod');
const { query } = require('../db/pool');
const env = require('../config/env');
const { validate } = require('../middleware/validate');
const { requireAuth } = require('../middleware/auth');
const { AppError, asyncHandler } = require('../middleware/error');
const { signAccessToken, issueRefreshToken, consumeRefreshToken, revokeRefreshToken } = require('../utils/tokens');

const router = express.Router();
const pub = (u) => ({ id: u.id, username: u.username, full_name: u.full_name, job_title: u.job_title, role: u.role, must_change_password: u.must_change_password });

// تسجيل الدخول
router.post('/login', validate(z.object({ username: z.string().min(1), password: z.string().min(1) })), asyncHandler(async (req, res) => {
  const { rows } = await query('SELECT * FROM users WHERE username=$1', [req.body.username]);
  const u = rows[0];
  if (!u || !(await bcrypt.compare(req.body.password, u.password_hash))) throw new AppError(401, 'اسم المستخدم أو كلمة المرور غير صحيحة');
  if (!u.is_active) throw new AppError(403, 'الحساب معطّل');
  await query('UPDATE users SET last_login_at=now() WHERE id=$1', [u.id]);
  res.json({ accessToken: signAccessToken(u), refreshToken: await issueRefreshToken(u.id), user: pub(u) });
}));

router.post('/refresh', validate(z.object({ refreshToken: z.string().min(10) })), asyncHandler(async (req, res) => {
  const rec = await consumeRefreshToken(req.body.refreshToken);
  if (!rec || !rec.is_active) throw new AppError(401, 'رمز التحديث غير صالح');
  res.json({ accessToken: signAccessToken({ id: rec.user_id, username: rec.username, role: rec.role }) });
}));

router.post('/logout', validate(z.object({ refreshToken: z.string().min(10) })), asyncHandler(async (req, res) => {
  await revokeRefreshToken(req.body.refreshToken);
  res.json({ ok: true });
}));

router.get('/me', requireAuth, asyncHandler(async (req, res) => res.json({ user: pub(req.user) })));

// تغيير كلمة المرور (يشمل إنهاء must_change_password)
router.post('/change-password', requireAuth,
  validate(z.object({ currentPassword: z.string().min(1), newPassword: z.string().min(8).max(300) })),
  asyncHandler(async (req, res) => {
    const { rows } = await query('SELECT password_hash FROM users WHERE id=$1', [req.user.id]);
    if (!(await bcrypt.compare(req.body.currentPassword, rows[0].password_hash))) throw new AppError(400, 'كلمة المرور الحالية غير صحيحة');
    const hash = await bcrypt.hash(req.body.newPassword, env.bcryptRounds);
    await query('UPDATE users SET password_hash=$1, must_change_password=false WHERE id=$2', [hash, req.user.id]);
    res.json({ ok: true });
  }));

// تغيير بيانات الحساب الشخصي (الاسم/اسم المستخدم) — يشمل المدير
router.patch('/me', requireAuth,
  validate(z.object({ username: z.string().min(3).max(150).optional(), full_name: z.string().max(255).optional().nullable() })),
  asyncHandler(async (req, res) => {
    if (req.body.username && req.body.username !== req.user.username) {
      const dup = await query('SELECT 1 FROM users WHERE username=$1 AND id<>$2', [req.body.username, req.user.id]);
      if (dup.rowCount) throw new AppError(409, 'اسم المستخدم مستخدم بالفعل');
    }
    const fields = [], vals = []; let i = 1;
    for (const k of ['username', 'full_name']) if (req.body[k] !== undefined) { fields.push(`${k}=$${i++}`); vals.push(req.body[k]); }
    if (!fields.length) throw new AppError(400, 'لا توجد حقول للتحديث');
    vals.push(req.user.id);
    const { rows } = await query(`UPDATE users SET ${fields.join(',')} WHERE id=$${i} RETURNING id,username,full_name,job_title,role,must_change_password`, vals);
    res.json({ user: pub(rows[0]) });
  }));

module.exports = router;
