const express = require('express');
const router = express.Router();

const {
  getLeads,
  getLead,
  createLead,
  updateLead,
  deleteLead,
  getAnalytics,
  getSalesRepPerformance,
  getTeamLeaderPerformance
} = require('../controllers/leadController');

const {
  authenticate,
  requireSalesOrAdmin,
  requireAdmin,
  canAccessLead
} = require('../middleware/auth');

const { validateLead } = require('../middleware/validation');

// All routes require authentication
router.use(authenticate);

// Get analytics
router.get('/analytics', getAnalytics);

// Get sales rep performance
router.get('/performance', requireSalesOrAdmin, getSalesRepPerformance);

// Get Team Leader performance (admin only)
router.get('/performance/team-leaders', requireAdmin, getTeamLeaderPerformance);

// Get all leads
router.get('/', getLeads);

// Get single lead
router.get('/:id', canAccessLead, getLead);

// Create new lead
router.post('/', validateLead, createLead);

// Update lead
router.put('/:id', canAccessLead, updateLead);

// Delete lead
router.delete('/:id', canAccessLead, deleteLead);

module.exports = router;
