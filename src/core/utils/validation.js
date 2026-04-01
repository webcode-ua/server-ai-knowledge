const { ZodError } = require('zod');
const { AppError } = require('../errors/app-error');

const validate = (schema, value, message = 'Request validation failed') => {
  try {
    return schema.parse(value);
  } catch (error) {
    if (error instanceof ZodError) {
      throw new AppError(400, 'bad_request', message, { issues: error.issues });
    }
    throw error;
  }
};

module.exports = { validate };
