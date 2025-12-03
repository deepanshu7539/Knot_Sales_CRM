const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const leadRoutes = require('./routes/leads');
const userRoutes = require('./routes/users');
const { errorHandler } = require('./middleware/errorHandler');
const { createDatabase, testConnection } = require('./config/database');

const app = express();
const PORT = process.env.PORT || 5000;
const NODE_ENV = process.env.NODE_ENV || 'development';

// Trust proxy to get real client IP (important for IP-based access control)
app.set('trust proxy', true);

// Security middleware
app.use(helmet());
app.use(cors({
  origin: [
    process.env.FRONTEND_URL || 'http://localhost:3000',
    'http://localhost:5173', // Vite default port
    'http://localhost:3000'  // React default port
  ],
  credentials: true
}));

// Rate limiting - More lenient for development
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 1000, // Increased limit for development
  message: {
    error: 'Too many requests from this IP, please try again later.',
    retryAfter: Math.ceil((parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000) / 1000)
  },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => {
    // Skip rate limiting for development
    return process.env.NODE_ENV === 'development';
  }
});
app.use(limiter);

// Body parsing middleware
app.use(express.json({ 
  limit: process.env.BODY_PARSER_LIMIT || '10mb',
  type: 'application/json'
}));
app.use(express.urlencoded({ 
  extended: process.env.BODY_PARSER_EXTENDED !== 'false',
  limit: process.env.BODY_PARSER_LIMIT || '10mb'
}));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/leads', leadRoutes);
app.use('/api/users', userRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Error handling middleware
app.use(errorHandler);

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

// Initialize database and start server
const startServer = async () => {
  try {
    // Create database if not exists
    await createDatabase();
    
    // Test connection
    await testConnection();
    
    // Import models to trigger table creation (with longer delays to prevent deadlocks)
    console.log('📋 Creating database tables...');
    require('./models/User');
    await new Promise(resolve => setTimeout(resolve, 500)); // 500ms delay
    
    require('./models/Lead');
    await new Promise(resolve => setTimeout(resolve, 500)); // 500ms delay
    
    require('./models/OTP');
    await new Promise(resolve => setTimeout(resolve, 500)); // 500ms delay
    
    console.log('✅ Database tables created successfully');
    
    // Start server
    app.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
      console.log(`🌍 Environment: ${NODE_ENV}`);
      console.log(`📊 Database: ${process.env.DB_NAME || 'sales_crm'}`);
      console.log(`🔗 API Base URL: http://localhost:${PORT}/api`);
      console.log(`📧 Email: ${process.env.EMAIL_USER ? 'Configured' : 'Not configured'}`);
      console.log(`🔐 JWT: ${process.env.JWT_SECRET ? 'Configured' : 'Using default (change for production)'}`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error.message);
    process.exit(1);
  }
};

startServer();
