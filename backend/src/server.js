'use strict';
const { buildApp } = require('./app');
const { migrate } = require('./db/migrate');
const { pool } = require('./db/pool');
const env = require('./config/env');
const log = require('./utils/logger');

async function start() {
  let attempts = 0;
  while (true) {
    try { await migrate(); break; }
    catch (e) {
      if (++attempts >= 10) { log.error('تعذّر تهيئة قاعدة البيانات: ' + e.message); process.exit(1); }
      const wait = Math.min(2000 * attempts, 10000);
      log.warn(`قاعدة البيانات غير جاهزة (${attempts}/10)، إعادة خلال ${wait}ms`);
      await new Promise((r) => setTimeout(r, wait));
    }
  }
  const server = buildApp().listen(env.port, () => log.info(`الخادم يعمل على المنفذ ${env.port} (${env.nodeEnv})`));
  const shutdown = () => server.close(async () => { await pool.end().catch(() => {}); process.exit(0); });
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}
start().catch((e) => { log.error('فشل بدء التشغيل: ' + e.message); process.exit(1); });
