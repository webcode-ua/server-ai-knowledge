const { AppError } = require('../errors/app-error');

const databaseErrorToHttp = (error) => {
  if (error.code === '22P02') {
    return new AppError(400, 'bad_request', 'Invalid identifier format');
  }

  if (error.code === '23505') {
    return new AppError(409, 'conflict', 'Unique constraint conflict', { detail: error.detail });
  }

  return null;
};

const errorHandler = (error, _req, res, _next) => {
  const mappedDbError = databaseErrorToHttp(error);
  const finalError = mappedDbError || error;

  if (finalError instanceof AppError) {
    return res.status(finalError.statusCode).json({
      error: finalError.error,
      message: finalError.message,
      ...(finalError.details ? { details: finalError.details } : {})
    });
  }

  console.error(finalError);
  return res.status(500).json({
    error: 'internal_error',
    message: 'Internal server error'
  });
};

module.exports = { errorHandler };
