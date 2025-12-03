const jwt = require('jsonwebtoken');
const User = require('../models/User');
const getClientIP = require('../utils/getClientIP');

// Verify JWT token
const authenticate = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ message: 'Access denied. No token provided.' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findByIdIncludeInactive(decoded.id);
    
    if (!user) {
      return res.status(401).json({ message: 'Invalid token. User not found.' });
    }

    // Check if user is active
    if (!user.isActive) {
      return res.status(403).json({ 
        message: 'Your account is inactive. Please contact the administrator.' 
      });
    }

    // Get client IP address
    const clientIP = getClientIP(req);
    
    // Check if IP is allowed (if IP restrictions are set)
    if (!user.isIPAllowed(clientIP)) {
      const allowedIPs = user.allowedIPs || [];
      const ipCount = allowedIPs.length;
      
      // Check if connecting from localhost
      const isLocalhost = clientIP === '127.0.0.1' || clientIP === '::1' || clientIP === '::ffff:127.0.0.1';
      
      let errorMessage;
      if (isLocalhost) {
        errorMessage = `Access denied. You are connecting from localhost (${clientIP}). To access from localhost, please add "127.0.0.1" or "::1" to your allowed locations. Your current allowed locations are: ${allowedIPs.join(', ')}.`;
      } else if (ipCount === 0) {
        errorMessage = `Access denied. Your location (IP: ${clientIP}) is not authorized. Please contact your administrator to add your location to the allowed list.`;
      } else if (ipCount === 1) {
        errorMessage = `Access denied. Your location (IP: ${clientIP}) is not allowed. This account can only be accessed from location: ${allowedIPs[0]}. Please contact your administrator if you need access from a different location.`;
      } else {
        errorMessage = `Access denied. Your location (IP: ${clientIP}) is not in the allowed list. This account can only be accessed from ${ipCount} authorized locations: ${allowedIPs.join(', ')}. Please contact your administrator to add your location.`;
      }
      
      return res.status(403).json({ 
        message: errorMessage,
        clientIP: clientIP,
        allowedIPCount: ipCount
      });
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ message: 'Invalid token.' });
    }
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Token expired.' });
    }
    res.status(500).json({ message: 'Token verification failed.' });
  }
};

// Check if user is admin
const requireAdmin = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Access denied. Admin role required.' });
  }
  next();
};

// Check if user is sales rep, team leader, or admin
const requireSalesOrAdmin = (req, res, next) => {
  if (req.user.role !== 'admin' && req.user.role !== 'sales' && req.user.role !== 'tl') {
    return res.status(403).json({ message: 'Access denied. Sales, Team Leader, or Admin role required.' });
  }
  next();
};

// Check if user is team leader or admin
const requireTLOrAdmin = (req, res, next) => {
  if (req.user.role !== 'admin' && req.user.role !== 'tl') {
    return res.status(403).json({ message: 'Access denied. Team Leader or Admin role required.' });
  }
  next();
};

// Check if user can access lead (sales rep can only access their own leads)
const canAccessLead = async (req, res, next) => {
  try {
    const leadId = req.params.id;
    const Lead = require('../models/Lead');
    const lead = await Lead.findById(leadId);
    
    if (!lead) {
      return res.status(404).json({ message: 'Lead not found.' });
    }
    
    // Admin and Team Leader can access all leads
    if (req.user.role === 'admin' || req.user.role === 'tl') {
      return next();
    }
    
    // Sales rep can only access their own leads
    if (req.user.role === 'sales' && lead.salesRepId !== req.user.id) {
      return res.status(403).json({ message: 'Access denied. You can only access your own leads.' });
    }
    
    next();
  } catch (error) {
    res.status(500).json({ message: 'Error checking lead access.' });
  }
};

module.exports = {
  authenticate,
  requireAdmin,
  requireSalesOrAdmin,
  requireTLOrAdmin,
  canAccessLead
};
