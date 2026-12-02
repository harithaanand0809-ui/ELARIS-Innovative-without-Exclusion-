const { verifyAccessToken } = require('../utils/auth');
const User = require('../models/User');

/**
 * Primary Authentication Middleware
 * Decodes JWT from Authorization header and verifies user in MongoDB
 */
const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    let token = null;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1];
    }

    // Support fallback dev header if token is absent
    const fallbackUserId = req.headers['x-user-id'] || req.headers['x-admin-id'] || req.headers['x-student-id'];

    let decoded = null;
    if (token) {
      decoded = verifyAccessToken(token);
    }

    let user = null;
    if (decoded && decoded.userId) {
      user = await User.findOne({ userId: decoded.userId });
    } else if (fallbackUserId) {
      user = await User.findOne({ userId: fallbackUserId });
    }

    if (!user) {
      return res.status(401).json({ error: 'Authentication required. Please log in.' });
    }

    // Check account status
    if (user.status === 'suspended') {
      return res.status(403).json({
        error: `Account suspended. Reason: ${user.suspensionReason || 'Administrative disciplinary action'}. Please contact support.`,
        code: 'ACCOUNT_SUSPENDED',
      });
    }

    if (user.status === 'rejected') {
      return res.status(403).json({
        error: 'Your registration application was reviewed and rejected by administration.',
        code: 'ACCOUNT_REJECTED',
      });
    }

    if (user.status === 'deactivated') {
      return res.status(403).json({
        error: 'This account has been deactivated. Please contact support.',
        code: 'ACCOUNT_DEACTIVATED',
      });
    }

    req.user = user;
    next();
  } catch (err) {
    console.error('[Auth Middleware Error]:', err.message);
    return res.status(401).json({ error: 'Session expired or invalid. Please log in again.' });
  }
};

/**
 * Role-Based Access Control Middleware
 * Ensures the authenticated user possesses one of the authorized roles
 */
const requireRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized: Authentication required.' });
    }

    const roleHierarchy = {
      primary_admin: ['primary_admin', 'admin', 'moderator'],
      admin: ['admin', 'moderator'],
      moderator: ['moderator'],
      teacher: ['teacher'],
      student: ['student'],
      tutor: ['tutor'],
      mentor: ['mentor'],
    };

    const userRoles = roleHierarchy[req.user.role] || [req.user.role];
    const isAllowed = allowedRoles.some((role) => userRoles.includes(role));

    if (!isAllowed) {
      return res.status(403).json({
        error: `Forbidden: Access requires ${allowedRoles.join(' or ').toUpperCase()} privileges. Your current role is ${req.user.role}.`,
        code: 'INSUFFICIENT_ROLE',
      });
    }

    next();
  };
};

/**
 * Verification requirement middleware (e.g. for teachers that require approval)
 */
const requireVerified = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Unauthorized.' });
  }

  if (req.user.verificationStatus === 'pending') {
    return res.status(403).json({
      error: 'Your account registration is currently pending administrative verification and approval.',
      code: 'VERIFICATION_PENDING',
    });
  }

  if (req.user.verificationStatus === 'rejected') {
    return res.status(403).json({
      error: 'Your verification was declined. Please contact the administrator.',
      code: 'VERIFICATION_REJECTED',
    });
  }

  next();
};

/**
 * Strict JWT-only Authentication Middleware (no dev header fallback).
 * Required for model training, label modification, and sensitive user mutations.
 */
const authenticateStrict = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Valid Bearer token authentication required.' });
    }
    const token = authHeader.split(' ')[1];
    const decoded = verifyAccessToken(token);
    if (!decoded || !decoded.userId) {
      return res.status(401).json({ error: 'Invalid or expired authentication token.' });
    }
    const user = await User.findOne({ userId: decoded.userId });
    if (!user) {
      return res.status(401).json({ error: 'Authenticated user account not found.' });
    }
    if (['suspended', 'rejected', 'deactivated'].includes(user.status)) {
      return res.status(403).json({ error: `Account is ${user.status}. Access denied.` });
    }
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Authentication verification failed.' });
  }
};

module.exports = {
  authenticate,
  authenticateStrict,
  requireRole,
  requireVerified,
};
