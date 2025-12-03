const express = require('express');
const router = express.Router();

const {
  register,
  login,
  verifyOTP,
  forgotPassword,
  resetPassword,
  getMe
} = require('../controllers/authController');

const {
  validateUser,
  validateLogin,
  validateOTP,
  validatePasswordReset,
  validateEmail
} = require('../middleware/validation');

const { authenticate } = require('../middleware/auth');

// Public routes
router.post('/register', validateUser, register);
router.post('/login', validateLogin, login);
router.post('/verify-otp', validateOTP, verifyOTP);
router.post('/forgot-password', validateEmail, forgotPassword);
router.post('/reset-password', validatePasswordReset, resetPassword);

// Protected routes
router.get('/me', authenticate, getMe);

module.exports = router;
