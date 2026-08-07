'use strict';
const { verifyAccessToken } = require('../utils/tokens');
const { query } = require('../db/pool');
const { AppError, asyncHandler } = require('./error');

const requireAuth = asyncHandler(async (req, res, next) => {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : null;
  if (!token) throw new AppError(401, 'رمز الوصول مفقود');
  let payload;
  try { payload = verifyAccessToken(token); } catch { throw new AppError(401, 'رمز الوصول غير صالح أو منتهي'); }
  const { rows } = await query(
    'SELECT id, username, full_name, job_title, role, must_change_password, is_active FROM users WHERE id=$1', [payload.sub]);
  const user = rows[0];
  if (!user || !user.is_active) throw new AppError(401, 'الحساب غير موجود أو معطّل');
  req.user = user;
  next();
});

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') return next(new AppError(403, 'صلاحيات المدير مطلوبة'));
  next();
}
module.exports = { requireAuth, requireAdmin };
