'use strict';
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { query } = require('../db/pool');

const sha256 = (v) => crypto.createHash('sha256').update(v).digest('hex');

function signAccessToken(u) {
  return jwt.sign({ sub: String(u.id), username: u.username, role: u.role }, env.jwt.accessSecret, { expiresIn: env.jwt.accessTtl });
}
function verifyAccessToken(t) { return jwt.verify(t, env.jwt.accessSecret); }

async function issueRefreshToken(userId) {
  const raw = crypto.randomBytes(48).toString('hex');
  const expiresAt = new Date(Date.now() + env.jwt.refreshTtlDays * 864e5);
  await query('INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES ($1,$2,$3)', [userId, sha256(raw), expiresAt]);
  return raw;
}
async function consumeRefreshToken(raw) {
  const { rows } = await query(
    `SELECT rt.user_id, u.username, u.role, u.is_active FROM refresh_tokens rt JOIN users u ON u.id=rt.user_id
      WHERE rt.token_hash=$1 AND rt.revoked_at IS NULL AND rt.expires_at>now()`, [sha256(String(raw || ''))]);
  return rows[0] || null;
}
async function revokeRefreshToken(raw) {
  await query('UPDATE refresh_tokens SET revoked_at=now() WHERE token_hash=$1 AND revoked_at IS NULL', [sha256(String(raw || ''))]);
}
// توليد كلمة مرور مؤقتة قابلة للقراءة
function genTempPassword() {
  const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ', b = 'abcdefghijkmnpqrstuvwxyz', d = '23456789', s = '@#$%';
  const pick = (set, n) => Array.from({ length: n }, () => set[crypto.randomInt(set.length)]).join('');
  return pick(a, 2) + pick(b, 4) + pick(d, 3) + pick(s, 1);
}
module.exports = { signAccessToken, verifyAccessToken, issueRefreshToken, consumeRefreshToken, revokeRefreshToken, genTempPassword };
