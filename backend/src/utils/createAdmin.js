import bcrypt from 'bcryptjs';
import pool from '../../config/database.js';
import dotenv from 'dotenv';

dotenv.config();

const createAdminUser = async () => {
  try {
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@recruithub.com';
    const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';
    const adminName = process.env.ADMIN_NAME || 'Admin User';

    // Check if admin already exists
    const [existingAdmins] = await pool.execute(
      'SELECT id FROM users WHERE email = ? AND role = "admin"',
      [adminEmail]
    );

    if (existingAdmins.length > 0) {
      console.log('✅ Admin user already exists');
      return;
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(adminPassword, 10);

    // Create admin user
    const [result] = await pool.execute(
      'INSERT INTO users (name, email, password, role, is_active) VALUES (?, ?, ?, ?, ?)',
      [adminName, adminEmail, hashedPassword, 'admin', 1]
    );

    console.log('✅ Admin user created successfully');
    console.log(`📧 Email: ${adminEmail}`);
    console.log(`🔑 Password: ${adminPassword}`);
    console.log(`🆔 Admin ID: ${result.insertId}`);
    
  } catch (error) {
    console.error('❌ Error creating admin user:', error);
  }
};

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  createAdminUser().then(() => {
    process.exit(0);
  });
}

export default createAdminUser;
