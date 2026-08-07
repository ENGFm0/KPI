'use strict';
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const { pool, query } = require('./pool');
const env = require('../config/env');
const log = require('../utils/logger');

async function migrate() {
  await query(fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8'));
  log.info('تم تطبيق مخطط قاعدة البيانات.');
  // إنشاء المدير الأولي إن لم يوجد
  const { rows } = await query("SELECT COUNT(*)::int c FROM users WHERE role='admin'");
  if (rows[0].c === 0) {
    const hash = await bcrypt.hash(env.admin.password, env.bcryptRounds);
    await query(
      `INSERT INTO users (username, full_name, password_hash, role, must_change_password, is_active)
       VALUES ($1, $2, $3, 'admin', false, true) ON CONFLICT (username) DO NOTHING`,
      [env.admin.username, 'مدير النظام', hash]
    );
    log.info(`تم إنشاء المدير الأولي: ${env.admin.username}`);
  }
}

module.exports = { migrate };

if (require.main === module) {
  migrate().then(() => pool.end()).then(() => process.exit(0))
    .catch((e) => { log.error('فشل الترحيل: ' + e.message); process.exit(1); });
}
