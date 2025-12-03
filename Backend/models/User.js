const { pool } = require('../config/database');
const { withLock } = require('../utils/databaseLock');
const bcrypt = require('bcryptjs');

// Create users table if not exists
const createUsersTable = async () => {
  try {
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS users (
        id INT PRIMARY KEY AUTO_INCREMENT,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(100) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role ENUM('admin', 'sales', 'tl') DEFAULT 'sales',
        teamLeaderId INT NULL,
        isActive BOOLEAN DEFAULT TRUE,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (teamLeaderId) REFERENCES users(id) ON DELETE SET NULL
      )
    `);
    
    // Add teamLeaderId column if it doesn't exist (for existing databases)
    try {
      // Check if column exists first
      const [columns] = await pool.execute(`
        SELECT COLUMN_NAME 
        FROM INFORMATION_SCHEMA.COLUMNS 
        WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'users' 
        AND COLUMN_NAME = 'teamLeaderId'
      `);
      
      if (columns.length === 0) {
        // Column doesn't exist, add it
        console.log('🔄 Adding teamLeaderId column to users table...');
        await pool.execute(`
          ALTER TABLE users 
          ADD COLUMN teamLeaderId INT NULL
        `);
        console.log('✅ Added teamLeaderId column');
        
        // Add foreign key constraint
        try {
          await pool.execute(`
            ALTER TABLE users 
            ADD CONSTRAINT fk_users_teamLeader 
            FOREIGN KEY (teamLeaderId) REFERENCES users(id) ON DELETE SET NULL
          `);
          console.log('✅ Added foreign key constraint for teamLeaderId');
        } catch (fkError) {
          // Constraint might already exist, that's OK
          if (!fkError.message.includes('Duplicate key name') && 
              !fkError.message.includes('already exists')) {
            console.warn('⚠️  Could not add foreign key constraint:', fkError.message);
          }
        }
      } else {
        console.log('✅ teamLeaderId column already exists');
      }
    } catch (alterError) {
      console.error('⚠️  Error checking/adding teamLeaderId column:', alterError.message);
    }
    
    // Add allowedIPs and currentLoginIP columns if they don't exist
    try {
      const [ipColumns] = await pool.execute(`
        SELECT COLUMN_NAME 
        FROM INFORMATION_SCHEMA.COLUMNS 
        WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'users' 
        AND COLUMN_NAME IN ('allowedIPs', 'currentLoginIP')
      `);
      
      const existingColumns = ipColumns.map(col => col.COLUMN_NAME);
      
      if (!existingColumns.includes('allowedIPs')) {
        console.log('🔄 Adding allowedIPs column to users table...');
        await pool.execute(`
          ALTER TABLE users 
          ADD COLUMN allowedIPs JSON NULL
        `);
        console.log('✅ Added allowedIPs column');
      }
      
      if (!existingColumns.includes('currentLoginIP')) {
        console.log('🔄 Adding currentLoginIP column to users table...');
        await pool.execute(`
          ALTER TABLE users 
          ADD COLUMN currentLoginIP VARCHAR(45) NULL
        `);
        console.log('✅ Added currentLoginIP column');
      }
    } catch (ipError) {
      console.error('⚠️  Error checking/adding IP columns:', ipError.message);
    }
    
      // Create indexes sequentially to prevent deadlocks
      const indexes = [
        { name: 'idx_users_email', query: 'CREATE INDEX idx_users_email ON users(email)' },
        { name: 'idx_users_role', query: 'CREATE INDEX idx_users_role ON users(role)' }
      ];
      
      // Only add teamLeaderId index if the column exists
      const [teamLeaderColumn] = await pool.execute(`
        SELECT COLUMN_NAME 
        FROM INFORMATION_SCHEMA.COLUMNS 
        WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'users' 
        AND COLUMN_NAME = 'teamLeaderId'
      `);
      
      if (teamLeaderColumn.length > 0) {
        indexes.push({ 
          name: 'idx_users_teamLeaderId', 
          query: 'CREATE INDEX idx_users_teamLeaderId ON users(teamLeaderId)' 
        });
      }
      
      for (const index of indexes) {
        try {
          await withLock(async () => {
            await pool.execute(index.query);
            await new Promise(resolve => setTimeout(resolve, 100)); // Small delay after each index
          });
        } catch (error) {
          if (!error.message.includes('Duplicate key name')) {
            console.error(`Error creating ${index.name}:`, error.message);
          }
        }
      }
  } catch (error) {
    console.error('Error creating users table:', error.message);
  }
};

// Initialize table creation
createUsersTable();

class User {
  constructor(data) {
    this.id = data.id;
    this.name = data.name;
    this.email = data.email;
    this.password = data.password;
    this.role = data.role;
    this.teamLeaderId = data.teamLeaderId;
    this.isActive = data.isActive;
    this.allowedIPs = data.allowedIPs ? (typeof data.allowedIPs === 'string' ? JSON.parse(data.allowedIPs) : data.allowedIPs) : null;
    this.currentLoginIP = data.currentLoginIP;
    this.createdAt = data.createdAt;
    this.updatedAt = data.updatedAt;
  }

  // Create a new user
  static async create(userData) {
    try {
      const { name, email, password, role = 'sales', teamLeaderId = null } = userData;
      
      // Hash password
      const saltRounds = parseInt(process.env.BCRYPT_SALT_ROUNDS) || 12;
      const hashedPassword = await bcrypt.hash(password, saltRounds);
      
      const [result] = await pool.execute(
        `INSERT INTO users (name, email, password, role, teamLeaderId, isActive) 
         VALUES (?, ?, ?, ?, ?, ?)`,
        [name, email, hashedPassword, role, teamLeaderId, true]
      );
      
      return result.insertId;
    } catch (error) {
      throw new Error(`Error creating user: ${error.message}`);
    }
  }

  // Find user by email (only active users)
  static async findByEmail(email) {
    try {
      const [rows] = await pool.execute(
        'SELECT * FROM users WHERE email = ? AND isActive = true',
        [email]
      );
      return rows.length > 0 ? new User(rows[0]) : null;
    } catch (error) {
      throw new Error(`Error finding user by email: ${error.message}`);
    }
  }

  // Find user by email (including inactive users - for login checks)
  static async findByEmailIncludeInactive(email) {
    try {
      const [rows] = await pool.execute(
        'SELECT * FROM users WHERE email = ?',
        [email]
      );
      return rows.length > 0 ? new User(rows[0]) : null;
    } catch (error) {
      throw new Error(`Error finding user by email: ${error.message}`);
    }
  }

  // Find user by ID (only active users)
  static async findById(id) {
    try {
      const [rows] = await pool.execute(
        'SELECT * FROM users WHERE id = ? AND isActive = true',
        [id]
      );
      return rows.length > 0 ? new User(rows[0]) : null;
    } catch (error) {
      throw new Error(`Error finding user by ID: ${error.message}`);
    }
  }

  // Find user by ID (including inactive users - for middleware checks)
  static async findByIdIncludeInactive(id) {
    try {
      const [rows] = await pool.execute(
        'SELECT * FROM users WHERE id = ?',
        [id]
      );
      return rows.length > 0 ? new User(rows[0]) : null;
    } catch (error) {
      throw new Error(`Error finding user by ID: ${error.message}`);
    }
  }

  // Get all users with role-based filtering
  // Admin: sees all users
  // TL: sees only assigned sales reps
  // Sales: sees only themselves
  static async findAll(userRole = 'admin', userId = null) {
    try {
      // Admin can see IP information, others cannot
      const selectFields = userRole === 'admin' 
        ? 'id, name, email, role, teamLeaderId, isActive, allowedIPs, currentLoginIP, createdAt'
        : 'id, name, email, role, teamLeaderId, isActive, createdAt';
      
      let query = `SELECT ${selectFields} FROM users WHERE 1=1`;
      const params = [];
      
      // Role-based filtering
      if (userRole === 'tl') {
        // TL can only see sales reps assigned to them
        query += ' AND (role = ? AND teamLeaderId = ?)';
        params.push('sales', userId);
      } else if (userRole === 'sales') {
        // Sales rep can only see themselves
        query += ' AND id = ?';
        params.push(userId);
      }
      // Admin sees all users (no additional filter)
      
      query += ' ORDER BY createdAt DESC';
      
      const [rows] = await pool.execute(query, params);
      
      // Convert data types
      const usersWithBooleanStatus = rows.map(user => {
        const userData = {
          ...user,
          isActive: Boolean(user.isActive),
          teamLeaderId: user.teamLeaderId || null
        };
        
        // Parse allowedIPs if it exists
        if (user.allowedIPs) {
          userData.allowedIPs = typeof user.allowedIPs === 'string' 
            ? JSON.parse(user.allowedIPs) 
            : user.allowedIPs;
        } else {
          userData.allowedIPs = null;
        }
        
        return userData;
      });
      
      return usersWithBooleanStatus;
    } catch (error) {
      throw new Error(`Error fetching users: ${error.message}`);
    }
  }
  
  // Get sales reps assigned to a specific team leader
  static async findByTeamLeader(teamLeaderId) {
    try {
      const [rows] = await pool.execute(
        'SELECT id, name, email, role, teamLeaderId, isActive, createdAt FROM users WHERE role = ? AND teamLeaderId = ? AND isActive = true ORDER BY name ASC',
        ['sales', teamLeaderId]
      );
      
      return rows.map(user => ({
        ...user,
        isActive: Boolean(user.isActive),
        teamLeaderId: user.teamLeaderId || null
      }));
    } catch (error) {
      throw new Error(`Error fetching sales reps for team leader: ${error.message}`);
    }
  }

  // Update user
  static async update(id, updateData) {
    try {
      const fields = [];
      const values = [];
      
      Object.keys(updateData).forEach(key => {
        if (updateData[key] !== undefined) {
          fields.push(`${key} = ?`);
          values.push(updateData[key]);
        }
      });
      
      if (fields.length === 0) {
        throw new Error('No fields to update');
      }
      
      values.push(id);
      
      const [result] = await pool.execute(
        `UPDATE users SET ${fields.join(', ')}, updatedAt = NOW() WHERE id = ?`,
        values
      );
      
      return result.affectedRows > 0;
    } catch (error) {
      throw new Error(`Error updating user: ${error.message}`);
    }
  }

  // Delete user (soft delete)
  static async delete(id) {
    try {
      const [result] = await pool.execute(
        'UPDATE users SET isActive = false, updatedAt = NOW() WHERE id = ?',
        [id]
      );
      return result.affectedRows > 0;
    } catch (error) {
      throw new Error(`Error deleting user: ${error.message}`);
    }
  }

  // Verify password
  async verifyPassword(password) {
    try {
      return await bcrypt.compare(password, this.password);
    } catch (error) {
      throw new Error(`Error verifying password: ${error.message}`);
    }
  }

  // Get user without password
  toJSON() {
    const { password, ...userWithoutPassword } = this;
    return userWithoutPassword;
  }

  // Check if IP is allowed
  isIPAllowed(ip) {
    // If no IP restrictions, allow all IPs
    if (!this.allowedIPs || (Array.isArray(this.allowedIPs) && this.allowedIPs.length === 0)) {
      return true;
    }
    
    // Normalize IPv6 localhost to IPv4 localhost for comparison
    let normalizedIP = ip;
    if (ip === '::1' || ip === '::ffff:127.0.0.1') {
      normalizedIP = '127.0.0.1';
    }
    
    const allowedIPs = Array.isArray(this.allowedIPs) ? this.allowedIPs : [];
    
    // Check if the IP (or normalized version) is in the allowed list
    if (allowedIPs.includes(ip) || allowedIPs.includes(normalizedIP)) {
      return true;
    }
    
    // Check localhost variants
    const isLocalhost = normalizedIP === '127.0.0.1' || ip === '127.0.0.1' || ip === '::1';
    if (isLocalhost) {
      // Check if any localhost variant is in the allowed list
      return allowedIPs.includes('127.0.0.1') || allowedIPs.includes('::1') || allowedIPs.includes('localhost');
    }
    
    return false;
  }

  // Update allowed IPs (admin only)
  static async updateAllowedIPs(userId, allowedIPs) {
    try {
      const ipArray = Array.isArray(allowedIPs) ? allowedIPs : [];
      const [result] = await pool.execute(
        'UPDATE users SET allowedIPs = ?, updatedAt = NOW() WHERE id = ?',
        [JSON.stringify(ipArray), userId]
      );
      return result.affectedRows > 0;
    } catch (error) {
      throw new Error(`Error updating allowed IPs: ${error.message}`);
    }
  }

  // Update current login IP
  static async updateCurrentLoginIP(userId, ip) {
    try {
      const [result] = await pool.execute(
        'UPDATE users SET currentLoginIP = ?, updatedAt = NOW() WHERE id = ?',
        [ip, userId]
      );
      return result.affectedRows > 0;
    } catch (error) {
      throw new Error(`Error updating current login IP: ${error.message}`);
    }
  }
}

module.exports = User;
