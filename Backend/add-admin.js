const bcrypt = require('bcryptjs');
const { pool } = require('./config/database');
require('dotenv').config();


// # Full form
// node add-admin.js --name "test test" --email "admin@example.com" --password "password123"

// # Short form
// node add-admin.js -n "Admin Name" -e "admin@example.com" -p "password123"
// Get command line arguments
const args = process.argv.slice(2);

// Parse command line arguments
function parseArgs() {
  const config = {
    name: null,
    email: null,
    password: null
  };

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--name' || args[i] === '-n') {
      config.name = args[i + 1];
      i++;
    } else if (args[i] === '--email' || args[i] === '-e') {
      config.email = args[i + 1];
      i++;
    } else if (args[i] === '--password' || args[i] === '-p') {
      config.password = args[i + 1];
      i++;
    }
  }

  return config;
}

// Create admin user
const createAdminUser = async (name, email, password) => {
  let connection;
  
  try {
    // Validate inputs
    if (!name || !email || !password) {
      throw new Error('Name, email, and password are required');
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      throw new Error('Invalid email format');
    }

    // Validate password length
    if (password.length < 6) {
      throw new Error('Password must be at least 6 characters long');
    }

    console.log('🔗 Connecting to database...');
    connection = await pool.getConnection();

    // Check if admin already exists
    const [existingUsers] = await connection.execute(
      'SELECT id, name, email, role, isActive FROM users WHERE email = ?',
      [email]
    );

    if (existingUsers.length > 0) {
      const existingUser = existingUsers[0];
      console.log('\n⚠️  User already exists with this email!');
      console.log('📋 User Details:');
      console.log(`   ID: ${existingUser.id}`);
      console.log(`   Name: ${existingUser.name}`);
      console.log(`   Email: ${existingUser.email}`);
      console.log(`   Role: ${existingUser.role}`);
      console.log(`   Status: ${existingUser.isActive ? 'Active' : 'Inactive'}`);
      
      if (existingUser.role === 'admin' && existingUser.isActive) {
        console.log('\n✅ This user is already an active admin.');
      } else {
        console.log('\n🔄 Updating user to admin and activating...');
        await connection.execute(
          'UPDATE users SET role = ?, isActive = 1, updatedAt = NOW() WHERE id = ?',
          ['admin', existingUser.id]
        );
        console.log('✅ User updated to active admin successfully!');
      }
      return;
    }

    // Hash password
    const saltRounds = parseInt(process.env.BCRYPT_SALT_ROUNDS) || 12;
    console.log('🔐 Hashing password...');
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // Create admin user
    console.log('👤 Creating admin user...');
    const [result] = await connection.execute(
      `INSERT INTO users (name, email, password, role, isActive, createdAt, updatedAt) 
       VALUES (?, ?, ?, ?, 1, NOW(), NOW())`,
      [name, email, hashedPassword, 'admin']
    );

    // Verify the created user
    const [createdUser] = await connection.execute(
      'SELECT id, name, email, role, isActive FROM users WHERE id = ?',
      [result.insertId]
    );

    console.log('\n✅ Admin user created successfully!');
    console.log('📋 User Details:');
    console.log(`   ID: ${createdUser[0].id}`);
    console.log(`   Name: ${createdUser[0].name}`);
    console.log(`   Email: ${createdUser[0].email}`);
    console.log(`   Role: ${createdUser[0].role}`);
    console.log(`   Status: ${createdUser[0].isActive ? 'Active ✅' : 'Inactive ❌'}`);
    console.log(`   Password: ${password} (please save this securely)`);
    
    if (!createdUser[0].isActive) {
      console.log('\n⚠️  Warning: User was created but isActive is false. Updating...');
      await connection.execute(
        'UPDATE users SET isActive = 1 WHERE id = ?',
        [result.insertId]
      );
      console.log('✅ User status updated to Active');
    }

  } catch (error) {
    console.error('\n❌ Error creating admin user:');
    console.error(`   ${error.message}`);
    
    if (error.code === 'ER_DUP_ENTRY') {
      console.error('\n💡 A user with this email already exists.');
    } else if (error.code === 'ER_NO_SUCH_TABLE') {
      console.error('\n💡 Users table does not exist. Please run database initialization first.');
    } else if (error.code === 'ECONNREFUSED' || error.code === 'ETIMEDOUT') {
      console.error('\n💡 Cannot connect to database. Please check your database configuration in .env file.');
    }
    
    process.exit(1);
  } finally {
    if (connection) {
      connection.release();
    }
    await pool.end();
  }
};

// Main execution
const main = async () => {
  console.log('🚀 Admin User Creation Script\n');
  console.log('='.repeat(50));

  const config = parseArgs();

  // If arguments provided, use them
  if (config.name && config.email && config.password) {
    await createAdminUser(config.name, config.email, config.password);
  } else {
    // Interactive mode - prompt for input
    console.log('📝 Interactive Mode - Please provide admin details:\n');
    
    const readline = require('readline');
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });

    const question = (query) => new Promise((resolve) => rl.question(query, resolve));

    try {
      const name = await question('👤 Enter admin name: ');
      const email = await question('📧 Enter admin email: ');
      const password = await question('🔑 Enter admin password: ');
      
      rl.close();
      
      if (!name || !email || !password) {
        console.error('\n❌ All fields are required!');
        process.exit(1);
      }

      await createAdminUser(name.trim(), email.trim(), password.trim());
    } catch (error) {
      rl.close();
      console.error('\n❌ Error:', error.message);
      process.exit(1);
    }
  }
};

// Show usage if help requested
if (args.includes('--help') || args.includes('-h')) {
  console.log(`
📖 Admin User Creation Script

Usage:
  node add-admin.js [options]

Options:
  --name, -n <name>        Admin user's full name
  --email, -e <email>       Admin user's email address
  --password, -p <password> Admin user's password
  --help, -h               Show this help message

Examples:
  # Interactive mode (will prompt for input)
  node add-admin.js

  # Command line mode
  node add-admin.js --name "John Doe" --email "admin@example.com" --password "secure123"

  # Short form
  node add-admin.js -n "John Doe" -e "admin@example.com" -p "secure123"

Notes:
  - Password must be at least 6 characters long
  - Email must be in valid format
  - If user already exists, their role will be updated to admin
  - Make sure your .env file has correct database configuration
  `);
  process.exit(0);
}

// Run the script
main().catch((error) => {
  console.error('\n💥 Unexpected error:', error);
  process.exit(1);
});

