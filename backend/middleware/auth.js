const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Main authentication middleware
const auth = async (req, res, next) => {
  try {
    // Get token from header
    const authHeader = req.header('Authorization');
    
    if (!authHeader) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. No token provided.'
      });
    }

    // Check if token starts with 'Bearer '
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. Invalid token format.'
      });
    }

    // Extract token
    const token = authHeader.substring(7);

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. Token missing.'
      });
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Get user from database
    const user = await User.findById(decoded.userId).select('-aadhaarHash');
    
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. User not found.'
      });
    }

    if (!user.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. Account is inactive.'
      });
    }

    if (user.isBlocked) {
      return res.status(401).json({
        success: false,
        message: `Access denied. Account is blocked. Reason: ${user.blockReason || 'Not specified'}`
      });
    }

    // Add user info to request
    req.user = {
      userId: user._id,
      userType: user.userType,
      walletAddress: user.walletAddress,
      phoneNumber: user.phoneNumber,
      email: user.email,
      name: user.name,
      timestamp: decoded.timestamp
    };

    next();

  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        message: 'Access denied. Invalid token.'
      });
    }

    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Access denied. Token expired.'
      });
    }

    console.error('Auth middleware error:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error during authentication.'
    });
  }
};

// Role-based authentication middleware
const requireRole = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.'
      });
    }

    if (!roles.includes(req.user.userType)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Insufficient permissions.',
        required: roles,
        current: req.user.userType
      });
    }

    next();
  };
};

// Patient only middleware
const requirePatient = requireRole('patient');

// Hospital only middleware
const requireHospital = requireRole('hospital');

// Admin only middleware
const requireAdmin = requireRole('admin');

// Hospital or Admin middleware
const requireHospitalOrAdmin = requireRole('hospital', 'admin');

// Patient or Hospital middleware
const requirePatientOrHospital = requireRole('patient', 'hospital');

// Optional authentication middleware (for public endpoints that benefit from user context)
const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.header('Authorization');
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next(); // Continue without authentication
    }

    const token = authHeader.substring(7);
    
    if (!token) {
      return next(); // Continue without authentication
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId).select('-aadhaarHash');
    
    if (user && user.isActive && !user.isBlocked) {
      req.user = {
        userId: user._id,
        userType: user.userType,
        walletAddress: user.walletAddress,
        phoneNumber: user.phoneNumber,
        email: user.email,
        name: user.name,
        timestamp: decoded.timestamp
      };
    }

    next();

  } catch (error) {
    // For optional auth, we don't return errors, just continue without user context
    next();
  }
};

// Middleware to check if user owns the resource
const requireOwnership = (getResourceUserId) => {
  return async (req, res, next) => {
    try {
      const resourceUserId = await getResourceUserId(req);
      
      if (!resourceUserId) {
        return res.status(404).json({
          success: false,
          message: 'Resource not found.'
        });
      }

      // Admin can access everything
      if (req.user.userType === 'admin') {
        return next();
      }

      // Check if user owns the resource
      if (req.user.userId.toString() !== resourceUserId.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Access denied. You can only access your own resources.'
        });
      }

      next();

    } catch (error) {
      console.error('Ownership middleware error:', error);
      return res.status(500).json({
        success: false,
        message: 'Error checking resource ownership.'
      });
    }
  };
};

// Rate limiting middleware for sensitive operations
const sensitiveOpRateLimit = (windowMs = 15 * 60 * 1000, maxAttempts = 5) => {
  const attempts = new Map();

  return (req, res, next) => {
    const key = req.user ? req.user.userId : req.ip;
    const now = Date.now();
    
    // Clean up old entries
    for (const [k, v] of attempts.entries()) {
      if (now - v.firstAttempt > windowMs) {
        attempts.delete(k);
      }
    }

    const userAttempts = attempts.get(key);

    if (!userAttempts) {
      attempts.set(key, { count: 1, firstAttempt: now });
      return next();
    }

    if (now - userAttempts.firstAttempt < windowMs) {
      if (userAttempts.count >= maxAttempts) {
        return res.status(429).json({
          success: false,
          message: 'Too many attempts. Please try again later.',
          retryAfter: Math.ceil((windowMs - (now - userAttempts.firstAttempt)) / 1000)
        });
      }
      userAttempts.count++;
    } else {
      // Reset counter for new window
      attempts.set(key, { count: 1, firstAttempt: now });
    }

    next();
  };
};

module.exports = {
  auth,
  requireRole,
  requirePatient,
  requireHospital,
  requireAdmin,
  requireHospitalOrAdmin,
  requirePatientOrHospital,
  optionalAuth,
  requireOwnership,
  sensitiveOpRateLimit
};