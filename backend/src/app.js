'use strict';
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const env = require('./config/env');
const { notFound, errorHandler } = require('./middleware/error');

function buildApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(cors({ origin: env.corsOrigin.includes('*') ? true : env.corsOrigin, credentials: true }));
  app.use(express.json({ limit: '1mb' }));
  app.use(morgan(env.isProd() ? 'combined' : 'dev'));

  app.get('/health', (req, res) => res.json({ status: 'ok', ts: new Date().toISOString() }));

  const limiter = rateLimit({ windowMs: env.rateLimit.windowMs, max: env.rateLimit.max, standardHeaders: true, legacyHeaders: false });
  app.use('/api', limiter);
  const authLimiter = rateLimit({ windowMs: env.rateLimit.windowMs, max: env.rateLimit.authMax, standardHeaders: true, legacyHeaders: false });

  app.use('/api/auth', authLimiter, require('./routes/auth.routes'));
  app.use('/api/users', require('./routes/users.routes'));
  app.use('/api/job-titles', require('./routes/jobTitles.routes'));
  app.use('/api/kpis', require('./routes/kpis.routes'));
  app.use('/api/tasks', require('./routes/tasks.routes'));
  app.use('/api/reports', require('./routes/reports.routes'));

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
module.exports = { buildApp };
