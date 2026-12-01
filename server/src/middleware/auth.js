const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { sendError } = require('../utils/apiResponse');

const protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  } else if (req.cookies && req.cookies.token) {
    token = req.cookies.token;
  }

  if (!token) {
    return sendError(res, 'Not authorized to access this route', 401);
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');

    if (!user) {
      return sendError(res, 'No user found with this token', 401);
    }

    if (!user.isActive) {
      return sendError(res, 'Your account has been deactivated', 401);
    }

    if (user.role === 'faculty' && user.status === 'pending') {
      return sendError(res, 'Your faculty account is pending admin approval', 403);
    }

    if (user.role === 'faculty' && user.status === 'rejected') {
      return sendError(res, 'Your faculty registration has been rejected', 403);
    }

    req.user = user;
    next();
  } catch (err) {
    return sendError(res, 'Invalid or expired token', 401);
  }
};

const optionalProtect = async (req, res, next) => {
  const authorization = req.headers.authorization;
  if (!authorization) return next();
  if (!authorization.startsWith('Bearer ')) {
    return sendError(res, 'Invalid authorization header', 401);
  }

  const token = authorization.slice('Bearer '.length).trim();
  if (!token) return sendError(res, 'Not authorized to access this route', 401);

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');
    if (!user) return sendError(res, 'No user found with this token', 401);
    if (!user.isActive) return sendError(res, 'Your account has been deactivated', 401);
    if (user.role === 'faculty' && user.status !== 'approved') {
      return sendError(res, 'Your faculty account is not approved', 403);
    }

    req.user = user;
    return next();
  } catch (err) {
    return sendError(res, 'Invalid or expired token', 401);
  }
};

const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return sendError(res, `Role '${req.user.role}' is not authorized to access this route`, 403);
    }
    next();
  };
};

module.exports = { protect, optionalProtect, authorize };
