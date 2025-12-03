const express = require('express');
const router = express.Router();

const {
  getUsers,
  getUser,
  createUser,
  updateUser,
  deleteUser,
  updateAllowedIPs,
  getAllowedIPs
} = require('../controllers/userController');

const {
  authenticate,
  requireAdmin,
  requireSalesOrAdmin,
  requireTLOrAdmin
} = require('../middleware/auth');

const { validateUser } = require('../middleware/validation');

// All routes require authentication
router.use(authenticate);

// Get all users (admin and TL can see all users)
router.get('/', requireTLOrAdmin, getUsers);

// Get single user
router.get('/:id', requireSalesOrAdmin, getUser);

// Create new user (admin only)
router.post('/', requireAdmin, validateUser, createUser);

// Update user
router.put('/:id', requireSalesOrAdmin, updateUser);

// Delete user (admin only)
router.delete('/:id', requireAdmin, deleteUser);

// Get allowed IPs for a user
router.get('/:id/ips', requireSalesOrAdmin, getAllowedIPs);

// Update allowed IPs for a user (admin only)
router.put('/:id/ips', requireAdmin, updateAllowedIPs);

module.exports = router;
