const fs = require('fs');
const path = require('path');

const envContent = `# ===========================================
# SALES CRM BACKEND ENVIRONMENT CONFIGURATION
# ===========================================

# ===========================================
# APPLICATION CONFIGURATION
# ===========================================
APP_NAME=Sales CRM
NODE_ENV=development
PORT=5000
FRONTEND_URL=http://localhost:5173

# ===========================================
# DATABASE CONFIGURATION
# ===========================================
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=sales_crm

# Database Connection Pool Settings
DB_CONNECTION_LIMIT=10
DB_QUEUE_LIMIT=0
DB_SSL=false

# ===========================================
# JWT AUTHENTICATION CONFIGURATION
# ===========================================
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production-12345
JWT_EXPIRE=7d
JWT_ISSUER=sales-crm
JWT_AUDIENCE=sales-crm-users

# ===========================================
# EMAIL CONFIGURATION
# ===========================================
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_SECURE=false
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password
EMAIL_TLS_REJECT_UNAUTHORIZED=true

# ===========================================
# OTP CONFIGURATION
# ===========================================
OTP_EXPIRE_MINUTES=10

# ===========================================
# SECURITY CONFIGURATION
# ===========================================
BCRYPT_SALT_ROUNDS=12

# ===========================================
# RATE LIMITING CONFIGURATION
# ===========================================
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# ===========================================
# BODY PARSER CONFIGURATION
# ===========================================
BODY_PARSER_LIMIT=10mb
BODY_PARSER_EXTENDED=true

# ===========================================
# LOGGING CONFIGURATION
# ===========================================
LOG_LEVEL=info
LOG_FILE=logs/app.log

# ===========================================
# CORS CONFIGURATION
# ===========================================
CORS_ORIGIN=http://localhost:3000
CORS_CREDENTIALS=true
`;

const envPath = path.join(__dirname, '../.env');

try {
  // Check if .env already exists
  if (fs.existsSync(envPath)) {
    console.log('✅ .env file already exists');
    console.log('📝 Current .env file location:', envPath);
  } else {
    // Create .env file
    fs.writeFileSync(envPath, envContent);
    console.log('✅ .env file created successfully!');
    console.log('📝 File location:', envPath);
    console.log('');
    console.log('🔧 Please update the following values in your .env file:');
    console.log('   - DB_PASSWORD: Your MySQL password');
    console.log('   - JWT_SECRET: Change to a secure random string');
    console.log('   - EMAIL_USER: Your email address');
    console.log('   - EMAIL_PASS: Your email app password');
    console.log('');
    console.log('📋 All environment variables are now configurable:');
    console.log('   - Database settings (host, user, password, pool settings)');
    console.log('   - JWT settings (secret, expiration, issuer, audience)');
    console.log('   - Email settings (host, port, security, TLS)');
    console.log('   - Security settings (bcrypt salt rounds)');
    console.log('   - Rate limiting settings');
    console.log('   - CORS settings');
    console.log('   - Application settings');
  }
} catch (error) {
  console.error('❌ Error creating .env file:', error.message);
  console.log('');
  console.log('📝 Please create .env file manually with the following content:');
  console.log('');
  console.log(envContent);
}
