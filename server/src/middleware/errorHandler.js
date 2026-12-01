const { sendError } = require('../utils/apiResponse');

const errorHandler = (err, req, res, next) => {
  console.error('API error:', {
    name: err.name,
    method: req.method,
    path: req.path,
  });

  // Invalid Mongoose ObjectId
  if (err.name === 'CastError') {
    return sendError(res, 'Invalid resource identifier', 400);
  }

  // Mongoose duplicate key
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || err.keyPattern || {})[0] || 'field';
    const message = `A record with this ${field} already exists`;
    return sendError(res, message, 400);
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const message = Object.values(err.errors).map((val) => val.message).join(', ');
    return sendError(res, message, 400);
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    return sendError(res, 'Invalid token', 401);
  }

  if (err.name === 'TokenExpiredError') {
    return sendError(res, 'Token has expired', 401);
  }

  // Multer errors
  if (err.name === 'MulterError') {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return sendError(res, 'File size exceeds 5MB limit', 400);
    }
    return sendError(res, err.message, 400);
  }

  const statusCode = err.statusCode || 500;
  sendError(res, statusCode < 500 ? err.message : 'Internal server error', statusCode);
};

module.exports = errorHandler;
