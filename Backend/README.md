# Sales CRM Backend API

A complete Node.js backend API for the Sales CRM system with role-based access control, OTP authentication, and MySQL database.

## 🚀 Features

- **Role-based Authentication**: Admin and Sales user roles
- **OTP Verification**: Two-step authentication with email OTP
- **Password Reset**: Secure password reset with OTP
- **Lead Management**: Full CRUD operations for leads
- **User Management**: Admin can manage all users
- **Data Isolation**: Sales users only see their own data
- **Analytics**: Real-time analytics and reporting
- **Security**: JWT tokens, rate limiting, input validation

## 📋 Prerequisites

- Node.js (v14 or higher)
- MySQL (v8.0 or higher)
- npm or yarn

## 🛠️ Installation

1. **Clone and navigate to backend directory**
   ```bash
   cd Backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   Create a `.env` file in the Backend directory:
   ```env
   # Database Configuration
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=your_mysql_password
   DB_NAME=sales_crm

   # JWT Configuration
   JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
   JWT_EXPIRE=7d

   # Email Configuration (for OTP)
   EMAIL_HOST=smtp.gmail.com
   EMAIL_PORT=587
   EMAIL_USER=your-email@gmail.com
   EMAIL_PASS=your-app-password

   # Server Configuration
   PORT=5000
   NODE_ENV=development
   FRONTEND_URL=http://localhost:3000
   ```

4. **Initialize database**
   ```bash
   npm run init-db
   ```

5. **Start the server**
   ```bash
   # Development
   npm run dev

   # Production
   npm start
   ```

## 📊 Database Schema

### Users Table
- `id`: Primary key
- `name`: User's full name
- `email`: Unique email address
- `password`: Hashed password
- `role`: 'admin' or 'sales'
- `isActive`: Account status
- `createdAt`, `updatedAt`: Timestamps

### Leads Table
- `id`: Primary key
- `name`: Lead's name
- `email`: Lead's email
- `phone`: Contact number
- `company`: Company name
- `status`: Lead status (new, contacted, qualified, converted, lost)
- `source`: Lead source
- `notes`: Additional notes
- `salesRepId`: Assigned sales representative
- `createdAt`, `updatedAt`: Timestamps

### OTP Table
- `id`: Primary key
- `email`: Email address
- `otp`: 6-digit OTP code
- `type`: 'login' or 'password_reset'
- `expiresAt`: Expiration timestamp
- `isUsed`: Usage status
- `createdAt`: Creation timestamp

## 🔐 Authentication Flow

1. **Login**: User provides email/password
2. **OTP Generation**: System generates and sends OTP
3. **OTP Verification**: User enters OTP to complete login
4. **JWT Token**: System returns JWT token for API access

## 📡 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/verify-otp` - Verify OTP
- `POST /api/auth/forgot-password` - Request password reset
- `POST /api/auth/reset-password` - Reset password with OTP
- `GET /api/auth/me` - Get current user

### Leads
- `GET /api/leads` - Get all leads (role-based filtering)
- `GET /api/leads/:id` - Get single lead
- `POST /api/leads` - Create new lead
- `PUT /api/leads/:id` - Update lead
- `DELETE /api/leads/:id` - Delete lead
- `GET /api/leads/analytics` - Get analytics data
- `GET /api/leads/performance` - Get sales rep performance (admin only)

### Users
- `GET /api/users` - Get all users (admin only)
- `GET /api/users/:id` - Get single user
- `POST /api/users` - Create new user (admin only)
- `PUT /api/users/:id` - Update user
- `DELETE /api/users/:id` - Delete user (admin only)

## 🔒 Role-based Access Control

### Admin Users
- Can view all leads from all sales reps
- Can manage all users
- Can view analytics for entire system
- Can assign leads to any sales rep

### Sales Users
- Can only view their own leads
- Can only view their own profile
- Can create and update their own leads
- Cannot access other users' data

## 🛡️ Security Features

- **JWT Authentication**: Secure token-based authentication
- **Password Hashing**: bcrypt with salt rounds
- **Rate Limiting**: Prevents abuse
- **Input Validation**: Comprehensive request validation
- **CORS Protection**: Configurable cross-origin requests
- **Helmet**: Security headers
- **OTP Expiration**: Time-limited OTP codes

## 📧 Email Configuration

For production, configure SMTP settings in `.env`:
```env
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password
```

For development, OTP codes are logged to console.

## 🚀 Default Credentials

After running `npm run init-db`:

**Admin User:**
- Email: `admin@example.com`
- Password: `password123`

**Sales Users:**
- Email: `john@example.com` / `jane@example.com`
- Password: `password123`

## 📝 API Usage Examples

### Login Flow
```javascript
// 1. Login
POST /api/auth/login
{
  "email": "admin@example.com",
  "password": "password123"
}

// 2. Verify OTP
POST /api/auth/verify-otp
{
  "email": "admin@example.com",
  "otp": "123456"
}

// 3. Use token in headers
Authorization: Bearer <jwt-token>
```

### Lead Management
```javascript
// Get leads (sales users see only their own)
GET /api/leads
Authorization: Bearer <token>

// Create lead
POST /api/leads
{
  "name": "John Doe",
  "email": "john@example.com",
  "company": "Tech Corp",
  "status": "new"
}
```

## 🔧 Development

- **Hot Reload**: `npm run dev`
- **Database Reset**: `npm run init-db`
- **Logs**: Check console for OTP codes in development

## 📦 Production Deployment

1. Set `NODE_ENV=production`
2. Configure proper database credentials
3. Set up email service
4. Use environment variables for secrets
5. Enable HTTPS
6. Set up monitoring and logging

## 🤝 Contributing

1. Follow the existing code structure
2. Add proper error handling
3. Include input validation
4. Write clear comments
5. Test all endpoints

## 📄 License

This project is licensed under the ISC License.
