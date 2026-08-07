'use strict';
const log = require('../utils/logger');

class AppError extends Error {
  constructor(status, message, details) { super(message); this.status = status; this.details = details; }
}
function notFound(req, res) { res.status(404).json({ error: 'المسار غير موجود', path: req.originalUrl }); }
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const status = err.status || 500;
  if (status >= 500) log.error('خطأ', { msg: err.message, stack: err.stack });
  const body = { error: status >= 500 ? 'خطأ داخلي في الخادم' : err.message };
  if (err.details && status < 500) body.details = err.details;
  res.status(status).json(body);
}
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
module.exports = { AppError, notFound, errorHandler, asyncHandler };
