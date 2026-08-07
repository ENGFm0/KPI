'use strict';
const { AppError } = require('./error');
function validate(schema, part = 'body') {
  return (req, res, next) => {
    const r = schema.safeParse(req[part]);
    if (!r.success) {
      const details = r.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));
      return next(new AppError(422, 'بيانات غير صالحة', details));
    }
    req[part] = r.data;
    next();
  };
}
module.exports = { validate };
