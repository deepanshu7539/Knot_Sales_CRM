const { pool } = require('../config/database');
const { withLock } = require('../utils/databaseLock');

// Create otps table if not exists
const createOTPsTable = async () => {
  try {
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS otps (
        id INT PRIMARY KEY AUTO_INCREMENT,
        email VARCHAR(100) NOT NULL,
        otp VARCHAR(6) NOT NULL,
        type ENUM('login', 'password_reset') DEFAULT 'login',
        expiresAt TIMESTAMP NOT NULL,
        isUsed BOOLEAN DEFAULT FALSE,
        createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    
      // Create indexes sequentially to prevent deadlocks
      const indexes = [
        { name: 'idx_otps_email', query: 'CREATE INDEX idx_otps_email ON otps(email)' },
        { name: 'idx_otps_expiresAt', query: 'CREATE INDEX idx_otps_expiresAt ON otps(expiresAt)' }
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
    console.error('Error creating otps table:', error.message);
  }
};

// Initialize table creation
createOTPsTable();

class OTP {
  constructor(data) {
    this.id = data.id;
    this.email = data.email;
    this.otp = data.otp;
    this.type = data.type; // 'login' or 'password_reset'
    this.expiresAt = data.expiresAt;
    this.isUsed = data.isUsed;
    this.createdAt = data.createdAt;
  }

  // Create OTP
  static async create(email, type = 'login') {
    try {
      // Generate 6-digit OTP
      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      
      // Set expiration time (configurable minutes from now)
      const expireMinutes = parseInt(process.env.OTP_EXPIRE_MINUTES) || 10;
      const expiresAt = new Date(Date.now() + expireMinutes * 60 * 1000);
      
      // Delete any existing OTPs for this email and type
      await pool.execute(
        'DELETE FROM otps WHERE email = ? AND type = ?',
        [email, type]
      );
      
      // Insert new OTP
      const [result] = await pool.execute(
        `INSERT INTO otps (email, otp, type, expiresAt, isUsed) 
         VALUES (?, ?, ?, ?, ?)`,
        [email, otp, type, expiresAt, false]
      );
      
      return { id: result.insertId, otp };
    } catch (error) {
      throw new Error(`Error creating OTP: ${error.message}`);
    }
  }

  // Verify OTP
  static async verify(email, otp, type = 'login') {
    try {
      const [rows] = await pool.execute(
        `SELECT * FROM otps 
         WHERE email = ? AND otp = ? AND type = ? AND isUsed = false AND expiresAt > NOW()`,
        [email, otp, type]
      );
      
      if (rows.length === 0) {
        return { valid: false, message: 'Invalid or expired OTP' };
      }
      
      // Mark OTP as used
      await pool.execute(
        'UPDATE otps SET isUsed = true WHERE id = ?',
        [rows[0].id]
      );
      
      return { valid: true, message: 'OTP verified successfully' };
    } catch (error) {
      throw new Error(`Error verifying OTP: ${error.message}`);
    }
  }

  // Clean expired OTPs
  static async cleanExpired() {
    try {
      const [result] = await pool.execute(
        'DELETE FROM otps WHERE expiresAt < NOW() OR isUsed = true'
      );
      return result.affectedRows;
    } catch (error) {
      throw new Error(`Error cleaning expired OTPs: ${error.message}`);
    }
  }
}

module.exports = OTP;
