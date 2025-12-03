-- Create database
CREATE DATABASE IF NOT EXISTS sales_crm;
USE sales_crm;

-- Users table
CREATE TABLE IF NOT EXISTS users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role ENUM('admin', 'sales') DEFAULT 'sales',
    isActive BOOLEAN DEFAULT TRUE,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Leads table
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
);

-- OTP table for authentication
CREATE TABLE IF NOT EXISTS otps (
    id INT PRIMARY KEY AUTO_INCREMENT,
    email VARCHAR(100) NOT NULL,
    otp VARCHAR(6) NOT NULL,
    type ENUM('login', 'password_reset') DEFAULT 'login',
    expiresAt TIMESTAMP NOT NULL,
    isUsed BOOLEAN DEFAULT FALSE,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insert default admin user
INSERT INTO users (name, email, password, role) VALUES 
('Admin User', 'admin@example.com', '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj4J/8QZqK2O', 'admin')
ON DUPLICATE KEY UPDATE name = name;

-- Insert sample sales users
INSERT INTO users (name, email, password, role) VALUES 
('John Doe', 'john@example.com', '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj4J/8QZqK2O', 'sales'),
('Jane Smith', 'jane@example.com', '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj4J/8QZqK2O', 'sales')
ON DUPLICATE KEY UPDATE name = name;

-- Insert sample leads
INSERT INTO leads (name, email, phone, company, status, source, salesRepId) VALUES 
('Alice Johnson', 'alice@company.com', '+1234567890', 'Tech Corp', 'new', 'website', 2),
('Bob Wilson', 'bob@business.com', '+1234567891', 'Business Inc', 'contacted', 'referral', 2),
('Carol Davis', 'carol@enterprise.com', '+1234567892', 'Enterprise Ltd', 'qualified', 'cold-call', 3),
('David Brown', 'david@startup.com', '+1234567893', 'Startup Co', 'converted', 'social-media', 3),
('Eva Miller', 'eva@corp.com', '+1234567894', 'Corp Solutions', 'lost', 'website', 2);

-- Create indexes for better performance
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_leads_salesRepId ON leads(salesRepId);
CREATE INDEX idx_leads_status ON leads(status);
CREATE INDEX idx_leads_createdAt ON leads(createdAt);
CREATE INDEX idx_otps_email ON otps(email);
CREATE INDEX idx_otps_expiresAt ON otps(expiresAt);
