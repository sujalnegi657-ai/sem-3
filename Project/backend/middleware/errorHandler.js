/**
 * Wraps an async Express route handler so rejected promises
 * are automatically forwarded to the global error handler.
 */
export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

/**
 * Handles requests to unknown API endpoints.
 */
export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    error: `API route not found: ${req.method} ${req.originalUrl}`,
  });
}

/**
 * Centralized Express error handler.
 * Never leaks stack traces or secrets in production responses.
 */
export function errorHandler(err, req, res, _next) {
  const statusCode = err.statusCode || (err.code === '22P02' ? 400 : 500);

  // Map common PostgreSQL error codes to user-friendly messages
  let message = err.message || 'An unexpected server error occurred.';
  if (err.code === '23505') {
    message = 'A record with these details already exists.';
  } else if (err.code === '23503') {
    message = 'Referenced record does not exist or cannot be modified.';
  } else if (err.code === '22P02') {
    message = 'Invalid input format provided.';
  } else if (statusCode >= 500 && process.env.NODE_ENV === 'production' && !err.statusCode) {
    message = 'Internal server error. Please try again later.';
  }

  console.error(`[API Error] ${req.method} ${req.originalUrl}:`, err.message);

  res.status(err.code === '23505' ? 409 : statusCode).json({
    success: false,
    error: message,
  });
}
