const jwt = require('jsonwebtoken');
const User = require('../models/User');
const OTP = require('../models/OTP');
const { sendOTPEmail } = require('../config/email');
const getClientIP = require('../utils/getClientIP');

// Generate JWT token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '7d',
    issuer: process.env.JWT_ISSUER || 'sales-crm',
    audience: process.env.JWT_AUDIENCE || 'sales-crm-users'
  });
};

// Register user
const register = async (req, res) => {
  try {
    const { name, email, password, role = 'sales' } = req.body;

    // Check if user already exists
    const existingUser = await User.findByEmail(email);
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'User already exists with this email'
      });
    }

    // Create user
    const userId = await User.create({ name, email, password, role });
    
    // Generate OTP
    const { otp } = await OTP.create(email, 'login');
    
    // Send OTP email (in production or when email is configured)
    if (process.env.NODE_ENV === 'production' || process.env.EMAIL_USER) {
      await sendOTPEmail(email, otp);
    } else {
      console.log(`OTP for ${email}: ${otp}`);
    }

    res.status(201).json({
      success: true,
      message: 'User registered successfully. Please verify your email with the OTP sent.',
      data: { userId, email }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Registration failed',
      error: error.message
    });
  }
};

// Login user
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Find user (including inactive users to check status)
    const user = await User.findByEmailIncludeInactive(email);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Check if user is active
    if (!user.isActive) {
      return res.status(403).json({
        success: false,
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
        errorMessage = `Access denied. You are connecting from localhost (${clientIP}). To access from localhost, please add "127.0.0.1" or "::1" to your allowed locations. Your current allowed location is: ${allowedIPs.join(', ')}.`;
      } else if (ipCount === 0) {
        errorMessage = `Access denied. Your location (IP: ${clientIP}) is not authorized. Please contact your administrator to add your location to the allowed list.`;
      } else if (ipCount === 1) {
        errorMessage = `Access denied. Your location (IP: ${clientIP}) is not allowed. This account can only be accessed from location: ${allowedIPs[0]}. Please contact your administrator if you need access from a different location.`;
      } else {
        errorMessage = `Access denied. Your location (IP: ${clientIP}) is not in the allowed list. This account can only be accessed from ${ipCount} authorized locations: ${allowedIPs.join(', ')}. Please contact your administrator to add your location.`;
      }
      
      return res.status(403).json({
        success: false,
        message: errorMessage,
        data: {
          clientIP: clientIP,
          allowedIPCount: ipCount,
          hasRestrictions: true
        }
      });
    }

    // Verify password
    const isPasswordValid = await user.verifyPassword(password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Generate OTP
    const { otp } = await OTP.create(email, 'login');
    
    // Send OTP email (in production or when email is configured)
    if (process.env.NODE_ENV === 'production' || process.env.EMAIL_USER) {
      await sendOTPEmail(email, otp);
    } else {
      console.log(`OTP for ${email}: ${otp}`);
    }

    res.json({
      success: true,
      message: 'OTP sent to your email. Please verify to continue.',
      data: { email }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Login failed',
      error: error.message
    });
  }
};

// Verify OTP and complete login
const verifyOTP = async (req, res) => {
  try {
    const { email, otp } = req.body;

    // Verify OTP
    const otpResult = await OTP.verify(email, otp, 'login');
    if (!otpResult.valid) {
      return res.status(400).json({
        success: false,
        message: otpResult.message
      });
    }

    // Get user (including inactive users to check status)
    const user = await User.findByEmailIncludeInactive(email);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Check if user is active
    if (!user.isActive) {
      return res.status(403).json({
        success: false,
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
        errorMessage = `Access denied. You are connecting from localhost (${clientIP}). To access from localhost, please add "127.0.0.1" or "::1" to your allowed locations. Your current allowed location is: ${allowedIPs.join(', ')}.`;
      } else if (ipCount === 0) {
        errorMessage = `Access denied. Your location (IP: ${clientIP}) is not authorized. Please contact your administrator to add your location to the allowed list.`;
      } else if (ipCount === 1) {
        errorMessage = `Access denied. Your location (IP: ${clientIP}) is not allowed. This account can only be accessed from location: ${allowedIPs[0]}. Please contact your administrator if you need access from a different location.`;
      } else {
        errorMessage = `Access denied. Your location (IP: ${clientIP}) is not in the allowed list. This account can only be accessed from ${ipCount} authorized locations: ${allowedIPs.join(', ')}. Please contact your administrator to add your location.`;
      }
      
      return res.status(403).json({
        success: false,
        message: errorMessage,
        data: {
          clientIP: clientIP,
          allowedIPCount: ipCount,
          hasRestrictions: true
        }
      });
    }

    // Update current login IP
    await User.updateCurrentLoginIP(user.id, clientIP);

    // Generate token
    const token = generateToken(user.id);

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        token,
        user: user.toJSON()
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'OTP verification failed',
      error: error.message
    });
  }
};

// Forgot password
const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    // Check if user exists (including inactive users to check status)
    const user = await User.findByEmailIncludeInactive(email);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found with this email'
      });
    }

    // Check if user is active
    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Your account is inactive. Please contact the administrator to reset your password.'
      });
    }

    // Generate OTP for password reset
    const { otp } = await OTP.create(email, 'password_reset');
    
    // Send OTP email (in production or when email is configured)
    if (process.env.NODE_ENV === 'production' || process.env.EMAIL_USER) {
      await sendOTPEmail(email, otp);
    } else {
      console.log(`Password Reset OTP for ${email}: ${otp}`);
    }

    res.json({
      success: true,
      message: 'Password reset OTP sent to your email',
      data: { email }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Password reset request failed',
      error: error.message
    });
  }
};

// Reset password
const resetPassword = async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;

    // Verify OTP
    const otpResult = await OTP.verify(email, otp, 'password_reset');
    if (!otpResult.valid) {
      return res.status(400).json({
        success: false,
        message: otpResult.message
      });
    }

    // Update password
    const bcrypt = require('bcryptjs');
    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash(newPassword, saltRounds);
    
    const updated = await User.update(
      (await User.findByEmail(email)).id,
      { password: hashedPassword }
    );

    if (!updated) {
      return res.status(500).json({
        success: false,
        message: 'Password update failed'
      });
    }

    res.json({
      success: true,
      message: 'Password reset successful. Please login with your new password.'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Password reset failed',
      error: error.message
    });
  }
};

// Get current user
const getMe = async (req, res) => {
  try {
    // Fetch fresh user data from database to get latest currentLoginIP
    const freshUser = await User.findById(req.user.id);
    
    if (!freshUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    res.json({
      success: true,
      data: {
        user: freshUser.toJSON()
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get user data',
      error: error.message
    });
  }
};

module.exports = {
  register,
  login,
  verifyOTP,
  forgotPassword,
  resetPassword,
  getMe
};
