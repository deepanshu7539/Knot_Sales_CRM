const User = require('../models/User');

// Get all users (admin and TL can view, but TL only sees assigned sales reps)
const getUsers = async (req, res) => {
  try {
    const users = await User.findAll(req.user.role, req.user.id);
    
    res.json({
      success: true,
      count: users.length,
      data: users
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch users',
      error: error.message
    });
  }
};

// Get single user
const getUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Check access permissions
    // Admin and TL can view any user, sales can only view their own profile
    if (req.user.role === 'sales' && req.user.id !== parseInt(req.params.id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only view your own profile.'
      });
    }

    res.json({
      success: true,
      data: user.toJSON()
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch user',
      error: error.message
    });
  }
};

// Create new user (admin only - TL cannot create users)
const createUser = async (req, res) => {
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

    const userId = await User.create({ name, email, password, role, teamLeaderId });
    const user = await User.findById(userId);

    res.status(201).json({
      success: true,
      message: 'User created successfully',
      data: user.toJSON()
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to create user',
      error: error.message
    });
  }
};

// Update user
const updateUser = async (req, res) => {
  try {
    const userId = parseInt(req.params.id);
    
    // Check access permissions
    // Admin and TL can update any user, sales can only update their own profile
    if (req.user.role === 'sales' && req.user.id !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only update your own profile.'
      });
    }

    // Sales and TL users cannot change their role (only admin can)
    if (req.user.role === 'sales' && req.body.role) {
      delete req.body.role;
    }
    if (req.user.role === 'tl' && req.body.role) {
      delete req.body.role;
    }

    const updated = await User.update(userId, req.body);

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: 'User not found or update failed'
      });
    }

    const user = await User.findById(userId);

    res.json({
      success: true,
      message: 'User updated successfully',
      data: user.toJSON()
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to update user',
      error: error.message
    });
  }
};

// Delete user (admin only - TL cannot delete users)
const deleteUser = async (req, res) => {
  try {
    const userId = parseInt(req.params.id);
    
    // Prevent admin from deleting themselves
    if (req.user.id === userId) {
      return res.status(400).json({
        success: false,
        message: 'You cannot delete your own account'
      });
    }

    const deleted = await User.delete(userId);

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'User not found or delete failed'
      });
    }

    res.json({
      success: true,
      message: 'User deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to delete user',
      error: error.message
    });
  }
};

// Update allowed IPs for a user (admin only)
const updateAllowedIPs = async (req, res) => {
  try {
    const userId = parseInt(req.params.id);
    const { allowedIPs } = req.body;

    // Validate input exists
    if (allowedIPs === undefined || allowedIPs === null) {
      return res.status(400).json({
        success: false,
        message: 'allowedIPs field is required. Provide an array of IP addresses or an empty array to remove restrictions.'
      });
    }

    // Validate allowedIPs is an array
    if (!Array.isArray(allowedIPs)) {
      return res.status(400).json({
        success: false,
        message: 'allowedIPs must be an array of IP addresses. Example: ["192.168.1.100", "10.0.0.50"]'
      });
    }

    // Validate IP addresses format
    const ipRegex = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
    const invalidIPs = [];
    
    for (const ip of allowedIPs) {
      if (typeof ip !== 'string') {
        invalidIPs.push(`${ip} (not a string)`);
      } else if (!ipRegex.test(ip.trim())) {
        invalidIPs.push(ip);
      }
    }

    if (invalidIPs.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Invalid IP address format(s): ${invalidIPs.join(', ')}. Please use valid IPv4 addresses (e.g., 192.168.1.100).`
      });
    }

    // Check for duplicate IPs
    const uniqueIPs = [...new Set(allowedIPs.map(ip => ip.trim()))];
    if (uniqueIPs.length !== allowedIPs.length) {
      return res.status(400).json({
        success: false,
        message: 'Duplicate IP addresses found. Each IP address can only be added once.'
      });
    }

    // Check if user exists
    const existingUser = await User.findByIdIncludeInactive(userId);
    if (!existingUser) {
      return res.status(404).json({
        success: false,
        message: `User with ID ${userId} not found. Please verify the user exists.`
      });
    }

    // Update allowed IPs
    const updated = await User.updateAllowedIPs(userId, uniqueIPs);

    if (!updated) {
      return res.status(500).json({
        success: false,
        message: 'Failed to update IP restrictions. Please try again or contact support if the issue persists.'
      });
    }

    // Get updated user data
    const user = await User.findById(userId);
    const ipCount = (user.allowedIPs || []).length;

    // Generate success message based on IP count
    let successMessage;
    if (ipCount === 0) {
      successMessage = `Location restrictions removed successfully. ${existingUser.name} can now login from any location.`;
    } else if (ipCount === 1) {
      successMessage = `Location restriction updated successfully. ${existingUser.name} can now only login from location: ${user.allowedIPs[0]}.`;
    } else {
      successMessage = `Location restrictions updated successfully. ${existingUser.name} can now login from ${ipCount} allowed location${ipCount > 1 ? 's' : ''}.`;
    }

    res.json({
      success: true,
      message: successMessage,
      data: {
        userId: user.id,
        userName: user.name,
        allowedIPs: user.allowedIPs || [],
        ipCount: ipCount,
        restrictionsActive: ipCount > 0
      }
    });
  } catch (error) {
    console.error('Error updating allowed IPs:', error);
    res.status(500).json({
      success: false,
      message: 'An unexpected error occurred while updating IP restrictions.',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Get allowed IPs for a user
const getAllowedIPs = async (req, res) => {
  try {
    const userId = parseInt(req.params.id);
    
    // Validate userId
    if (isNaN(userId) || userId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user ID. Please provide a valid user ID.'
      });
    }
    
    // Check access permissions
    // Admin can view any user's IPs, sales can only view their own
    if (req.user.role === 'sales' && req.user.id !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only view your own IP settings. Contact an administrator for assistance.'
      });
    }

    const user = await User.findByIdIncludeInactive(userId);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: `User with ID ${userId} not found. The user may have been deleted or the ID is incorrect.`
      });
    }

    const allowedIPs = user.allowedIPs || [];
    const ipCount = allowedIPs.length;

    res.json({
      success: true,
      message: ipCount === 0 
        ? 'No location restrictions set. User can login from any location.'
        : `User has ${ipCount} allowed location${ipCount > 1 ? 's' : ''}.`,
      data: {
        userId: user.id,
        userName: user.name,
        allowedIPs: allowedIPs,
        currentLoginIP: user.currentLoginIP || null,
        ipCount: ipCount,
        restrictionsActive: ipCount > 0,
        lastLoginIP: user.currentLoginIP || 'Not available'
      }
    });
  } catch (error) {
    console.error('Error fetching allowed IPs:', error);
    res.status(500).json({
      success: false,
      message: 'An unexpected error occurred while fetching IP settings. Please try again or contact support.',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

module.exports = {
  getUsers,
  getUser,
  createUser,
  updateUser,
  deleteUser,
  updateAllowedIPs,
  getAllowedIPs
};
