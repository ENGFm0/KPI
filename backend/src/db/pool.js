'use strict';
const { Pool } = require('pg');
const env = require('../config/env');

const pool = new Pool({
  host: env.db.host, port: env.db.port, user: env.db.user,
  password: env.db.password, database: env.db.database,
  max: 10, idleTimeoutMillis: 30000, connectionTimeoutMillis: 10000,
});
pool.on('error', (e) => console.error('[db] pool error', e.message));

async function query(text, params) { return pool.query(text, params); }

module.exports = { pool, query };
