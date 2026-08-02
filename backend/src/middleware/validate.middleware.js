const ApiError = require('../utils/ApiError');

/**
 * Validates a request property (`body` by default, or `query`/`params`)
 * against a Joi schema before the request reaches the controller. On
 * failure, returns a single 400 with every field error collected — never
 * a half-validated request reaching business logic.
 *
 * Usage:
 *   router.post('/register', validate(registerSchema), authController.register)
 *   router.get('/', validate(courseQuerySchema, 'query'), courseController.list)
 */
const validate = (schema, target = 'body') => (req, res, next) => {
  const { error, value } = schema.validate(req[target], {
    abortEarly: false,
    stripUnknown: true,
  });

  if (error) {
    const errors = error.details.map((d) => ({
      field: d.path.join('.'),
      message: d.message.replace(/"/g, ''),
    }));
    return next(new ApiError(400, 'Validation failed', errors));
  }

  req[target] = value;
  next();
};

module.exports = validate;
