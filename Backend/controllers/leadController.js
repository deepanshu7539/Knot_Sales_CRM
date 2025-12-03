const Lead = require('../models/Lead');

// Get all leads
const getLeads = async (req, res) => {
  try {
    const { status, salesRepId, dateFrom, dateTo, limit } = req.query;
    const filters = { status, salesRepId, dateFrom, dateTo, limit };
    
    const leads = await Lead.findAll(
      req.user.role,
      req.user.id,
      filters
    );

    res.json({
      success: true,
      count: leads.length,
      data: leads
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch leads',
      error: error.message
    });
  }
};

// Get single lead
const getLead = async (req, res) => {
  try {
    const lead = await Lead.findById(req.params.id);
    
    if (!lead) {
      return res.status(404).json({
        success: false,
        message: 'Lead not found'
      });
    }

    // Check access permissions
    // Admin and TL can view all leads, sales can only view their own
    if (req.user.role === 'sales' && lead.salesRepId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only view your own leads.'
      });
    }

    res.json({
      success: true,
      data: lead
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch lead',
      error: error.message
    });
  }
};

// Create new lead
const createLead = async (req, res) => {
  try {
    // Ensure salesRepId is always assigned
    let salesRepId = req.body.salesRepId;
    
    // If no salesRepId provided, assign to current user
    if (!salesRepId) {
      salesRepId = req.user.id;
    }
    
    // If admin is creating lead without specifying salesRepId, assign to admin
    if (req.user.role === 'admin' && !req.body.salesRepId) {
      salesRepId = req.user.id;
    }

    const leadData = {
      ...req.body,
      salesRepId: salesRepId
    };

    // Check for duplicate lead before creating
    const duplicate = await Lead.findDuplicate(leadData.email, leadData.phone);
    if (duplicate) {
      const duplicateFields = [];
      if (leadData.email && duplicate.email === leadData.email) {
        duplicateFields.push('email');
      }
      if (leadData.phone && duplicate.phone === leadData.phone) {
        duplicateFields.push('phone');
      }
      return res.status(400).json({
        success: false,
        message: `Lead already exists with this ${duplicateFields.join(' and ')}`,
        error: `A lead with this ${duplicateFields.join(' and ')} already exists in the system.`
      });
    }

    const leadId = await Lead.create(leadData);
    const lead = await Lead.findById(leadId);

    res.status(201).json({
      success: true,
      message: 'Lead created successfully',
      data: lead
    });
  } catch (error) {
    // Check if it's a duplicate error
    if (error.message.includes('already exists')) {
      return res.status(400).json({
        success: false,
        message: error.message,
        error: error.message
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'Failed to create lead',
      error: error.message
    });
  }
};

// Update lead
const updateLead = async (req, res) => {
  try {
    // Validate that we have at least one field to update
    const allowedFields = ['name', 'email', 'phone', 'company', 'status', 'source', 'notes'];
    const updateFields = Object.keys(req.body).filter(key => allowedFields.includes(key));
    
    if (updateFields.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid fields to update',
        allowedFields: allowedFields
      });
    }

    const updated = await Lead.update(
      req.params.id,
      req.body,
      req.user.role,
      req.user.id
    );

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: 'Lead not found or update failed'
      });
    }

    const lead = await Lead.findById(req.params.id);

    res.json({
      success: true,
      message: 'Lead updated successfully',
      data: lead
    });
  } catch (error) {
    console.error('Update lead error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update lead',
      error: error.message
    });
  }
};

// Delete lead
const deleteLead = async (req, res) => {
  try {
    const deleted = await Lead.delete(
      req.params.id,
      req.user.role,
      req.user.id
    );

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'Lead not found or delete failed'
      });
    }

    res.json({
      success: true,
      message: 'Lead deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to delete lead',
      error: error.message
    });
  }
};

// Get analytics
const getAnalytics = async (req, res) => {
  try {
    const analytics = await Lead.getAnalytics(req.user.role, req.user.id);
    
    res.json({
      success: true,
      data: analytics
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch analytics',
      error: error.message
    });
  }
};

// Get sales rep performance
const getSalesRepPerformance = async (req, res) => {
  try {
    const performance = await Lead.getSalesRepPerformance(req.user.role, req.user.id);
    
    res.json({
      success: true,
      data: performance
    });
  } catch (error) {
    console.error('Sales rep performance error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch sales rep performance',
      error: error.message
    });
  }
};

// Get Team Leader performance (admin only)
const getTeamLeaderPerformance = async (req, res) => {
  try {
    // Only admin can access this endpoint
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Admin role required.'
      });
    }
    
    const performance = await Lead.getTeamLeaderPerformance();
    
    res.json({
      success: true,
      data: performance
    });
  } catch (error) {
    console.error('Team Leader performance error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch team leader performance',
      error: error.message
    });
  }
};

module.exports = {
  getLeads,
  getLead,
  createLead,
  updateLead,
  deleteLead,
  getAnalytics,
  getSalesRepPerformance,
  getTeamLeaderPerformance
};
