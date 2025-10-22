import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'recruit_hub',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
};

// Create connection pool
const pool = mysql.createPool(dbConfig);

// Test database connection
export const testConnection = async () => {
  try {
    const connection = await pool.getConnection();
    console.log('✅ Database connected successfully');
    connection.release();
    return true;
  } catch (error) {
    console.error('❌ Database connection failed:', error.message);
    return false;
  }
};
  
// Initialize database tables
export const initializeDatabase = async () => {
  try {
    // First, create database if it doesn't exist using a direct connection
    const tempConnection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || ''
    });
    
    await tempConnection.execute(`CREATE DATABASE IF NOT EXISTS ${process.env.DB_NAME || 'recruit_hub'}`);
    await tempConnection.end();
    
    // Now get connection to the specific database
    const connection = await pool.getConnection();
    
    // Create tables
    await createTables(connection);
    
    connection.release();
    console.log('✅ Database initialized successfully');
    return true;
  } catch (error) {
    console.error('❌ Database initialization failed:', error.message);
    return false;
  }
};

const createTables = async (connection) => {
  // Users table
  await connection.execute(`
    CREATE TABLE IF NOT EXISTS users (
      id INT PRIMARY KEY AUTO_INCREMENT,
      name VARCHAR(255) NOT NULL,
      email VARCHAR(255) UNIQUE NOT NULL,
      password VARCHAR(255) NOT NULL,
      role ENUM('admin', 'user') DEFAULT 'user',
      phone VARCHAR(20),
      avatar VARCHAR(500),
      is_active BOOLEAN DEFAULT true,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);

  // Categories table
  await connection.execute(`
    CREATE TABLE IF NOT EXISTS categories (
      id INT PRIMARY KEY AUTO_INCREMENT,
      name VARCHAR(255) NOT NULL,
      description TEXT,
      icon VARCHAR(500),
      is_active BOOLEAN DEFAULT true,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);

  // Jobs table - Updated to match admin panel structure
  await connection.execute(`
    CREATE TABLE IF NOT EXISTS jobs (
      id INT PRIMARY KEY AUTO_INCREMENT,
      title VARCHAR(255) NOT NULL,
      subtitle VARCHAR(255),
      description TEXT,
      category VARCHAR(100) NOT NULL,
      from_date DATE NOT NULL,
      to_date DATE NOT NULL,
      application_link VARCHAR(500),
      image_url VARCHAR(500),
      posted_by INT,
      is_active BOOLEAN DEFAULT true,
      is_featured BOOLEAN DEFAULT false,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (posted_by) REFERENCES users(id) ON DELETE SET NULL
    )
  `);

  // Local Jobs table (for local job postings)
  await connection.execute(`
    CREATE TABLE IF NOT EXISTS local_jobs (
      id INT PRIMARY KEY AUTO_INCREMENT,
      title VARCHAR(255) NOT NULL,
      description TEXT NOT NULL,
      company VARCHAR(255) NOT NULL,
      location VARCHAR(255) NOT NULL,
      salary_min DECIMAL(10,2),
      salary_max DECIMAL(10,2),
      employment_type ENUM('full-time', 'part-time', 'contract', 'internship') DEFAULT 'full-time',
      experience_level ENUM('entry', 'mid', 'senior', 'executive') DEFAULT 'entry',
      category_id INT,
      posted_by INT,
      is_active BOOLEAN DEFAULT true,
      is_featured BOOLEAN DEFAULT false,
      application_deadline DATE,
      image_url VARCHAR(500),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL,
      FOREIGN KEY (posted_by) REFERENCES users(id) ON DELETE SET NULL
    )
  `);

  // Banners table
  await connection.execute(`
    CREATE TABLE IF NOT EXISTS banners (
      id INT PRIMARY KEY AUTO_INCREMENT,
      title VARCHAR(255) NOT NULL,
      description TEXT,
      image_url VARCHAR(500) NOT NULL,
      link_url VARCHAR(500),
      position ENUM('top', 'middle', 'bottom') DEFAULT 'top',
      is_active BOOLEAN DEFAULT true,
      start_date DATE,
      end_date DATE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);

  // Premium Posters table
  await connection.execute(`
    CREATE TABLE IF NOT EXISTS premium_posters (
      id INT PRIMARY KEY AUTO_INCREMENT,
      title VARCHAR(255) NOT NULL,
      description TEXT,
      image_url VARCHAR(500) NOT NULL,
      link_url VARCHAR(500),
      price DECIMAL(10,2),
      is_active BOOLEAN DEFAULT true,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);

  // Job Applications table
  await connection.execute(`
    CREATE TABLE IF NOT EXISTS job_applications (
      id INT PRIMARY KEY AUTO_INCREMENT,
      job_id INT NOT NULL,
      user_id INT NOT NULL,
      cover_letter TEXT,
      resume_url VARCHAR(500),
      status ENUM('pending', 'reviewed', 'accepted', 'rejected') DEFAULT 'pending',
      applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // Analytics tables for mobile app tracking
  await connection.execute(`
    CREATE TABLE IF NOT EXISTS job_views (
      id INT PRIMARY KEY AUTO_INCREMENT,
      job_id INT NOT NULL,
      user_id INT,
      ip_address VARCHAR(45),
      user_agent TEXT,
      viewed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    )
  `);

  await connection.execute(`
    CREATE TABLE IF NOT EXISTS job_likes (
      id INT PRIMARY KEY AUTO_INCREMENT,
      job_id INT NOT NULL,
      user_id INT NOT NULL,
      liked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE KEY unique_user_job_like (user_id, job_id)
    )
  `);

  await connection.execute(`
    CREATE TABLE IF NOT EXISTS user_activity (
      id INT PRIMARY KEY AUTO_INCREMENT,
      user_id INT,
      activity_type ENUM('login', 'logout', 'job_view', 'job_like', 'job_apply', 'search') NOT NULL,
      job_id INT,
      search_query VARCHAR(255),
      ip_address VARCHAR(45),
      user_agent TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
      FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE SET NULL
    )
  `);

  // Insert default admin user
  const bcrypt = await import('bcryptjs');
  const hashedPassword = await bcrypt.default.hash('admin123', 10);
  
  await connection.execute(`
    INSERT IGNORE INTO users (name, email, password, role) 
    VALUES ('Admin User', 'admin@recruithub.com', ?, 'admin')
  `, [hashedPassword]);

  // Insert default categories
  await connection.execute(`
    INSERT IGNORE INTO categories (name, icon) VALUES 
    ('Technology', '💻'),
    ('Healthcare', '🏥'),
    ('Finance', '💰'),
    ('Education', '📚'),
    ('Marketing', '📢'),
    ('Sales', '💼')
  `);
};

export default pool;
