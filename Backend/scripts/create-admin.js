const bcrypt = require('bcryptjs');
const mysql = require('mysql2/promise');
require('dotenv').config();

const createAdminUser = async () => {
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
    const hashedPassword = await bcrypt.hash('8826765127', saltRounds);

    // Check if admin already exists
    const [existingUsers] = await connection.execute(
      'SELECT id FROM users WHERE email = ?',
      ['deepanshu75378@gmail.com']
    );

    if (existingUsers.length > 0) {
      console.log('⚠️  Admin user already exists with this email');
      console.log('📧 Email: deepanshu75378@gmail.com');
      console.log('🔑 Password: 8826765127');
      console.log('👤 Role: admin');
      return;
    }

    // Create admin user
    const [result] = await connection.execute(
      `INSERT INTO users (name, email, password, role, isActive, createdAt, updatedAt) 
       VALUES (?, ?, ?, ?, ?, NOW(), NOW())`,
      ['Deepanshu Kumar', 'deepanshu75378@gmail.com', hashedPassword, 'admin', true]
    );

    console.log('✅ Admin user created successfully!');
    console.log('📧 Email: deepanshu75378@gmail.com');
    console.log('🔑 Password: 8826765127');
    console.log('👤 Role: admin');
    console.log('🆔 User ID:', result.insertId);

  } catch (error) {
    console.error('❌ Error creating admin user:', error.message);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
};

// Run the script
createAdminUser();
