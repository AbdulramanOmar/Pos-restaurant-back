const ApiError = require('../utils/ApiError');

const validate = (schema) => {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const messages = result.error.issues
        .map((issue) => issue.message)
        .join('، ');
      return next(new ApiError(400, messages));
    }
    req.body = result.data;
    next();
  };
};

const validateQuery = (schema) => {
  return (req, res, next) => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      const messages = result.error.issues
        .map((issue) => issue.message)
        .join('، ');
      return next(new ApiError(400, messages));
    }
    req.query = result.data;
    next();
  };
};

module.exports = { validate, validateQuery };
