const bcrypt = require('bcryptjs');
const mysql = require('mysql2/promise');
require('dotenv').config();

const createSalesUser = async () => {
  let connection;
  
  try {
    // Create database connection
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'sales_crm'
    });

    console.log('🔗 Connected to database');

    // Hash password
    const saltRounds = parseInt(process.env.BCRYPT_SALT_ROUNDS) || 12;
    const hashedPassword = await bcrypt.hash('123456', saltRounds);

    // Check if sales user already exists
    const [existingUsers] = await connection.execute(
      'SELECT id FROM users WHERE email = ?',
      ['sales@example.com']
    );

    if (existingUsers.length > 0) {
      console.log('⚠️  Sales user already exists with this email');
      console.log('📧 Email: sales@example.com');
      console.log('🔑 Password: 123456');
      console.log('👤 Role: sales');
      return;
    }

    // Create sales user
    const [result] = await connection.execute(
      `INSERT INTO users (name, email, password, role, isActive, createdAt, updatedAt) 
       VALUES (?, ?, ?, ?, ?, NOW(), NOW())`,
      ['Sales Rep', 'sales@example.com', hashedPassword, 'sales', true]
    );

    console.log('✅ Sales user created successfully!');
    console.log('📧 Email: sales@example.com');
    console.log('🔑 Password: 123456');
    console.log('👤 Role: sales');
    console.log('🆔 User ID:', result.insertId);

  } catch (error) {
    console.error('❌ Error creating sales user:', error.message);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
};

// Run the script
createSalesUser();
