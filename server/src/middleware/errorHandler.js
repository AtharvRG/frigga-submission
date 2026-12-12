import { AppError } from '../utils/AppError.js';
import { logEvent } from '../utils/logger.js';

/**
 * Fallback middleware for unmatched routes.
 */
export function notFoundHandler(req, _res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
}

/**
 * Centralized Express error-handling middleware.
 */
export function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let details = err.details || null;

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    statusCode = 400;
    message = 'Malformed JSON payload';
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation failed';
    details = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message
    }));
  } else if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  } else if (err.code === 11000) {
    statusCode = 409;
    const duplicateField = Object.keys(err.keyPattern || {})[0] || 'resource';
    message = `Duplicate value for ${duplicateField}`;
  }

  const logger = res.app.locals.logger || logEvent;
  logger({
    event: 'request_failed',
    level: statusCode >= 500 ? 'error' : 'warn',
    requestId: _req.requestId,
    method: _req.method,
    path: _req.path,
    statusCode,
    errorName: err.name || 'Error'
  });

  res.status(statusCode).json({
    success: false,
    error: {
      message,
      ...(details ? { details } : {})
    }
  });
}
