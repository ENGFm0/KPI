'use strict';
function emit(level, msg, meta) {
  const line = { ts: new Date().toISOString(), level, msg, ...(meta || {}) };
  (level === 'error' || level === 'warn' ? process.stderr : process.stdout).write(JSON.stringify(line) + '\n');
}
module.exports = {
  info: (m, x) => emit('info', m, x),
  warn: (m, x) => emit('warn', m, x),
  error: (m, x) => emit('error', m, x),
};
