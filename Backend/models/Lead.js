const { pool } = require('../config/database');
const { withLock } = require('../utils/databaseLock');

// Create leads table if not exists
const createLeadsTable = async () => {
  try {
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS leads (
        id INT PRIMARY KEY AUTO_INCREMENT,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(100) NOT NULL,
        phone VARCHAR(20),
        company VARCHAR(100),
        status ENUM('new', 'contacted', 'qualified', 'converted', 'lost') DEFAULT 'new',
        source VARCHAR(50),
        notes TEXT,
        salesRepId INT,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (salesRepId) REFERENCES users(id) ON DELETE SET NULL
      )
    `);
    
      // Create indexes sequentially to prevent deadlocks
      const indexes = [
        { name: 'idx_leads_salesRepId', query: 'CREATE INDEX idx_leads_salesRepId ON leads(salesRepId)' },
        { name: 'idx_leads_status', query: 'CREATE INDEX idx_leads_status ON leads(status)' },
        { name: 'idx_leads_createdAt', query: 'CREATE INDEX idx_leads_createdAt ON leads(createdAt)' }
      ];
      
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
    console.error('Error creating leads table:', error.message);
  }
};

// Initialize table creation
createLeadsTable();

class Lead {
  constructor(data) {
    this.id = data.id;
    this.name = data.name;
    this.email = data.email;
    this.phone = data.phone;
    this.company = data.company;
    this.status = data.status;
    this.source = data.source;
    this.notes = data.notes;
    this.salesRepId = data.salesRepId;
    this.salesRepName = data.salesRepName; // Add sales rep name
    this.createdAt = data.createdAt;
    this.updatedAt = data.updatedAt;
  }

  // Check for duplicate lead by email or phone
  static async findDuplicate(email, phone) {
    try {
      if (!email && !phone) {
        return null;
      }

      let query = 'SELECT * FROM leads WHERE ';
      const params = [];

      if (email && phone) {
        query += '(email = ? OR phone = ?)';
        params.push(email, phone);
      } else if (email) {
        query += 'email = ?';
        params.push(email);
      } else if (phone) {
        query += 'phone = ?';
        params.push(phone);
      }

      const [rows] = await pool.execute(query, params);
      return rows.length > 0 ? new Lead(rows[0]) : null;
    } catch (error) {
      throw new Error(`Error checking for duplicate lead: ${error.message}`);
    }
  }

  // Create a new lead
  static async create(leadData) {
    try {
      const { name, email, phone, company, status = 'new', source, notes, salesRepId } = leadData;
      
      // Check for duplicate lead
      const duplicate = await Lead.findDuplicate(email, phone);
      if (duplicate) {
        const duplicateFields = [];
        if (email && duplicate.email === email) {
          duplicateFields.push('email');
        }
        if (phone && duplicate.phone === phone) {
          duplicateFields.push('phone');
        }
        throw new Error(`Lead already exists with this ${duplicateFields.join(' and ')}`);
      }
      
      const [result] = await pool.execute(
        `INSERT INTO leads (name, email, phone, company, status, source, notes, salesRepId) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [name, email, phone, company, status, source, notes, salesRepId]
      );
      
      return result.insertId;
    } catch (error) {
      throw error; // Re-throw to preserve the error message
    }
  }

  // Find lead by ID
  static async findById(id) {
    try {
      const [rows] = await pool.execute(
        `SELECT l.*, u.name as salesRepName 
         FROM leads l 
         LEFT JOIN users u ON l.salesRepId = u.id 
         WHERE l.id = ?`,
        [id]
      );
      return rows.length > 0 ? new Lead(rows[0]) : null;
    } catch (error) {
      throw new Error(`Error finding lead by ID: ${error.message}`);
    }
  }

  // Get leads with role-based access
  static async findAll(userRole, userId, filters = {}) {
    try {
      let query = `
        SELECT l.*, u.name as salesRepName, u.teamLeaderId
        FROM leads l 
        LEFT JOIN users u ON l.salesRepId = u.id 
        WHERE 1=1
      `;
      const params = [];

      // Role-based filtering
      if (userRole === 'sales') {
        // Sales rep can only see their own leads
        query += ' AND l.salesRepId = ?';
        params.push(userId);
      } else if (userRole === 'tl') {
        // TL can only see leads from sales reps assigned to them
        query += ' AND u.teamLeaderId = ?';
        params.push(userId);
      }
      // Admin can see all leads (no additional filter needed)

      // Additional filters
      if (filters.status) {
        query += ' AND l.status = ?';
        params.push(filters.status);
      }

      if (filters.salesRepId) {
        query += ' AND l.salesRepId = ?';
        params.push(filters.salesRepId);
      }

      if (filters.dateFrom) {
        query += ' AND DATE(l.createdAt) >= ?';
        params.push(filters.dateFrom);
      }

      if (filters.dateTo) {
        query += ' AND DATE(l.createdAt) <= ?';
        params.push(filters.dateTo);
      }

      query += ' ORDER BY l.createdAt DESC';

      if (filters.limit) {
        query += ' LIMIT ?';
        params.push(parseInt(filters.limit));
      }

      const [rows] = await pool.execute(query, params);
      return rows.map(row => new Lead(row));
    } catch (error) {
      throw new Error(`Error fetching leads: ${error.message}`);
    }
  }

  // Update lead
  static async update(id, updateData, userRole, userId) {
    try {
      // First check if lead exists
      const existingLead = await this.findById(id);
      if (!existingLead) {
        throw new Error('Lead not found');
      }

      // Check if user has permission to update this lead
      // Admin and TL can update any lead, sales can only update their own
      if (userRole === 'sales' && existingLead.salesRepId !== userId) {
        throw new Error('Unauthorized to update this lead');
      }

      const fields = [];
      const values = [];
      
      // Only update allowed fields
      const allowedFields = ['name', 'email', 'phone', 'company', 'status', 'source', 'notes'];
      
      Object.keys(updateData).forEach(key => {
        if (updateData[key] !== undefined && allowedFields.includes(key)) {
          fields.push(`${key} = ?`);
          values.push(updateData[key]);
        }
      });
      
      if (fields.length === 0) {
        throw new Error('No valid fields to update');
      }
      
      values.push(id);
      
      const [result] = await pool.execute(
        `UPDATE leads SET ${fields.join(', ')}, updatedAt = NOW() WHERE id = ?`,
        values
      );
      
      if (result.affectedRows === 0) {
        throw new Error('No rows were updated');
      }
      
      return true;
    } catch (error) {
      console.error('Lead update error:', error);
      throw new Error(`Error updating lead: ${error.message}`);
    }
  }

  // Delete lead
  static async delete(id, userRole, userId) {
    try {
      // Check if user has permission to delete this lead
      // Admin and TL can delete any lead, sales can only delete their own
      if (userRole === 'sales') {
        const lead = await this.findById(id);
        if (!lead || lead.salesRepId !== userId) {
          throw new Error('Unauthorized to delete this lead');
        }
      }

      const [result] = await pool.execute('DELETE FROM leads WHERE id = ?', [id]);
      return result.affectedRows > 0;
    } catch (error) {
      throw new Error(`Error deleting lead: ${error.message}`);
    }
  }

  // Get analytics data
  static async getAnalytics(userRole, userId) {
    try {
      let query, params;

      if (userRole === 'sales') {
        // Sales rep can only see their own analytics
        query = `
          SELECT 
            COUNT(*) as totalLeads,
            SUM(CASE WHEN status = 'new' THEN 1 ELSE 0 END) as newLeads,
            SUM(CASE WHEN status = 'contacted' THEN 1 ELSE 0 END) as contactedLeads,
            SUM(CASE WHEN status = 'qualified' THEN 1 ELSE 0 END) as qualifiedLeads,
            SUM(CASE WHEN status = 'converted' THEN 1 ELSE 0 END) as convertedLeads,
            SUM(CASE WHEN status = 'lost' THEN 1 ELSE 0 END) as lostLeads
          FROM leads 
          WHERE salesRepId = ?
        `;
        params = [userId];
      } else if (userRole === 'tl') {
        // TL can only see analytics from sales reps assigned to them
        query = `
          SELECT 
            COUNT(*) as totalLeads,
            SUM(CASE WHEN l.status = 'new' THEN 1 ELSE 0 END) as newLeads,
            SUM(CASE WHEN l.status = 'contacted' THEN 1 ELSE 0 END) as contactedLeads,
            SUM(CASE WHEN l.status = 'qualified' THEN 1 ELSE 0 END) as qualifiedLeads,
            SUM(CASE WHEN l.status = 'converted' THEN 1 ELSE 0 END) as convertedLeads,
            SUM(CASE WHEN l.status = 'lost' THEN 1 ELSE 0 END) as lostLeads
          FROM leads l
          INNER JOIN users u ON l.salesRepId = u.id
          WHERE u.teamLeaderId = ?
        `;
        params = [userId];
      } else {
        // Admin can see all analytics
        query = `
          SELECT 
            COUNT(*) as totalLeads,
            SUM(CASE WHEN status = 'new' THEN 1 ELSE 0 END) as newLeads,
            SUM(CASE WHEN status = 'contacted' THEN 1 ELSE 0 END) as contactedLeads,
            SUM(CASE WHEN status = 'qualified' THEN 1 ELSE 0 END) as qualifiedLeads,
            SUM(CASE WHEN status = 'converted' THEN 1 ELSE 0 END) as convertedLeads,
            SUM(CASE WHEN status = 'lost' THEN 1 ELSE 0 END) as lostLeads
          FROM leads
        `;
        params = [];
      }

      const [rows] = await pool.execute(query, params);
      return rows[0];
    } catch (error) {
      throw new Error(`Error fetching analytics: ${error.message}`);
    }
  }

  // Get sales rep performance
  static async getSalesRepPerformance(userRole, userId) {
    try {
      let query, params;
      
      if (userRole === 'admin') {
        // Admin can see all sales reps
        query = `
          SELECT 
            u.id,
            u.name,
            COUNT(l.id) as totalLeads,
            SUM(CASE WHEN l.status = 'converted' THEN 1 ELSE 0 END) as convertedLeads,
            SUM(CASE WHEN l.status = 'new' THEN 1 ELSE 0 END) as newLeads,
            ROUND(
              (SUM(CASE WHEN l.status = 'converted' THEN 1 ELSE 0 END) / COUNT(l.id)) * 100, 
              2
            ) as conversionRate
          FROM users u
          LEFT JOIN leads l ON u.id = l.salesRepId
          WHERE u.role = 'sales' AND u.isActive = true
          GROUP BY u.id, u.name
          ORDER BY convertedLeads DESC
        `;
        params = [];
      } else if (userRole === 'tl') {
        // TL can only see sales reps assigned to them
        query = `
          SELECT 
            u.id,
            u.name,
            COUNT(l.id) as totalLeads,
            SUM(CASE WHEN l.status = 'converted' THEN 1 ELSE 0 END) as convertedLeads,
            SUM(CASE WHEN l.status = 'new' THEN 1 ELSE 0 END) as newLeads,
            ROUND(
              (SUM(CASE WHEN l.status = 'converted' THEN 1 ELSE 0 END) / COUNT(l.id)) * 100, 
              2
            ) as conversionRate
          FROM users u
          LEFT JOIN leads l ON u.id = l.salesRepId
          WHERE u.role = 'sales' AND u.isActive = true AND u.teamLeaderId = ?
          GROUP BY u.id, u.name
          ORDER BY convertedLeads DESC
        `;
        params = [userId];
      } else {
        // Sales rep can only see their own performance
        query = `
          SELECT 
            u.id,
            u.name,
            COUNT(l.id) as totalLeads,
            SUM(CASE WHEN l.status = 'converted' THEN 1 ELSE 0 END) as convertedLeads,
            SUM(CASE WHEN l.status = 'new' THEN 1 ELSE 0 END) as newLeads,
            ROUND(
              (SUM(CASE WHEN l.status = 'converted' THEN 1 ELSE 0 END) / COUNT(l.id)) * 100, 
              2
            ) as conversionRate
          FROM users u
          LEFT JOIN leads l ON u.id = l.salesRepId
          WHERE u.id = ? AND u.role = 'sales' AND u.isActive = true
          GROUP BY u.id, u.name
          ORDER BY convertedLeads DESC
        `;
        params = [userId];
      }

      const [rows] = await pool.execute(query, params);
      return rows;
    } catch (error) {
      throw new Error(`Error fetching sales rep performance: ${error.message}`);
    }
  }

  // Get Team Leader performance (aggregated from their assigned sales reps)
  static async getTeamLeaderPerformance() {
    try {
      const query = `
        SELECT 
          tl.id,
          tl.name,
          COUNT(DISTINCT sr.id) as totalSalesReps,
          COUNT(l.id) as totalLeads,
          SUM(CASE WHEN l.status = 'converted' THEN 1 ELSE 0 END) as convertedLeads,
          SUM(CASE WHEN l.status = 'new' THEN 1 ELSE 0 END) as newLeads,
          ROUND(
            (SUM(CASE WHEN l.status = 'converted' THEN 1 ELSE 0 END) / NULLIF(COUNT(l.id), 0)) * 100, 
            2
          ) as conversionRate
        FROM users tl
        LEFT JOIN users sr ON sr.teamLeaderId = tl.id AND sr.role = 'sales' AND sr.isActive = true
        LEFT JOIN leads l ON l.salesRepId = sr.id
        WHERE tl.role = 'tl' AND tl.isActive = true
        GROUP BY tl.id, tl.name
        ORDER BY convertedLeads DESC
      `;
      
      const [rows] = await pool.execute(query);
      return rows;
    } catch (error) {
      throw new Error(`Error fetching team leader performance: ${error.message}`);
    }
  }
}

module.exports = Lead;
