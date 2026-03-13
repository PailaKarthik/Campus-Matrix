/**
 * Authentication Middleware
 * Verifies JWT token and attaches user info to request
 */

const { verifyToken } = require('../utils/generateToken');
const { formatResponse } = require('../utils/responseFormatter');

/**
 * Verify JWT token from Authorization header
 */
const authenticate = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res
        .status(401)
        .json(formatResponse(false, 'Missing or invalid authorization header'));
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix
    const decoded = verifyToken(token);

    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json(formatResponse(false, 'Invalid or expired token'));
  }
};

/**
 * Optional authentication - doesn't fail if no token
 */
const optionalAuth = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      const decoded = verifyToken(token);
      req.user = decoded;
    }

    next();
  } catch (error) {
    // Continue without authentication
    next();
  }
};

/**
 * Admin-only route guard
 * Requires authentication + admin role
 */
const adminOnly = (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json(formatResponse(false, 'Authentication required'));
    }

    if (req.user.role !== 'admin') {
      return res.status(403).json(formatResponse(false, 'Admin access required'));
    }

    next();
  } catch (error) {
    return res.status(500).json(formatResponse(false, 'authorization error'));
  }
};

module.exports = {
  authenticate,
  optionalAuth,
  adminOnly,
};
