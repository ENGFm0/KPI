'use strict';
require('dotenv').config();
const int = (v, d) => (Number.isFinite(parseInt(v, 10)) ? parseInt(v, 10) : d);
const list = (v, d = []) => (v ? String(v).split(',').map((s) => s.trim()).filter(Boolean) : d);

module.exports = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: int(process.env.PORT, 4000),
  corsOrigin: list(process.env.CORS_ORIGIN, ['*']),
  db: {
    host: process.env.PGHOST || 'localhost',
    port: int(process.env.PGPORT, 5432),
    user: process.env.PGUSER || 'enjaz',
    password: process.env.PGPASSWORD || 'postgres',
    database: process.env.PGDATABASE || 'enjaz',
  },
  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET || 'dev-access-secret',
    refreshSecret: process.env.JWT_REFRESH_SECRET || 'dev-refresh-secret',
    accessTtl: process.env.JWT_ACCESS_TTL || '30m',
    refreshTtlDays: int(process.env.JWT_REFRESH_TTL_DAYS, 7),
  },
  bcryptRounds: int(process.env.BCRYPT_ROUNDS, 12),
  admin: {
    username: process.env.ADMIN_USERNAME || 'admin',
    password: process.env.ADMIN_PASSWORD || 'ChangeMe_Admin_123!',
  },
  defaultTempPassword: process.env.DEFAULT_TEMP_PASSWORD || 'Enjaz@12345',
  rateLimit: { windowMs: 15 * 60 * 1000, max: 400, authMax: 30 },
  isProd() { return this.nodeEnv === 'production'; },
};
