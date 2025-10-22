# Recruit Hub - Complete Installation Guide

## 🚀 Quick Setup (Recommended)

### Step 1: Install MySQL

#### On macOS (using Homebrew):
```bash
# Install Homebrew if you don't have it
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# Install MySQL
brew install mysql

# Start MySQL service
brew services start mysql

# Secure MySQL installation
mysql_secure_installation
```

#### On Windows:
1. Download MySQL from: https://dev.mysql.com/downloads/mysql/
2. Run the installer and follow the setup wizard
3. Remember the root password you set during installation

#### On Linux (Ubuntu/Debian):
```bash
# Update package list
sudo apt update

# Install MySQL
sudo apt install mysql-server

# Start MySQL service
sudo systemctl start mysql
sudo systemctl enable mysql

# Secure MySQL installation
sudo mysql_secure_installation
```

### Step 2: Create Database
```sql
-- Connect to MySQL
mysql -u root -p

-- Create database
CREATE DATABASE recruit_hub;

-- Create a user (optional, for better security)
CREATE USER 'recruit_user'@'localhost' IDENTIFIED BY 'your_secure_password';
GRANT ALL PRIVILEGES ON recruit_hub.* TO 'recruit_user'@'localhost';
FLUSH PRIVILEGES;

-- Exit MySQL
EXIT;
```

### Step 3: Install Project Dependencies
```bash
# Install all dependencies (frontend + backend)
npm run setup
```

### Step 4: Configure Environment
Update `backend/.env` file with your MySQL credentials:
```env
# Database Configuration
DB_HOST=localhost
DB_PORT=3306
DB_NAME=recruit_hub
DB_USER=root
DB_PASSWORD=your_mysql_root_password
```

### Step 5: Start the Application

#### Option A: Run Everything Together
```bash
npm run dev:full
```

#### Option B: Run Separately
```bash
# Terminal 1 - Frontend
npm run dev

# Terminal 2 - Backend
npm run dev:backend
```

## 🔧 Manual Setup (If Quick Setup Fails)

### 1. Install Node.js Dependencies

**Frontend:**
```bash
npm install
```

**Backend:**
```bash
cd backend
npm install
cd ..
```

### 2. Test Database Connection
```bash
cd backend
node test-connection.js
```

### 3. Start Backend Server
```bash
cd backend
npm run dev
```

### 4. Start Frontend (in new terminal)
```bash
npm run dev
```

## 🌐 Access Your Application

- **Frontend (Admin Panel):** http://localhost:8080
- **Backend API:** http://localhost:3001
- **API Health Check:** http://localhost:3001/api/health

## 🔑 Default Login Credentials

After first run, login with:
- **Email:** admin@recruithub.com
- **Password:** admin123

**⚠️ Change this password in production!**

## 🛠️ Troubleshooting

### MySQL Issues

**Problem:** "MySQL not found" or connection errors
**Solution:**
1. Ensure MySQL is installed and running
2. Check if MySQL service is started:
   ```bash
   # macOS
   brew services list | grep mysql
   
   # Linux
   sudo systemctl status mysql
   
   # Windows
   # Check Services in Task Manager
   ```

**Problem:** "Access denied" for user
**Solution:**
1. Check username and password in `.env` file
2. Try connecting manually:
   ```bash
   mysql -u root -p
   ```
3. Reset MySQL root password if needed

**Problem:** "Database doesn't exist"
**Solution:**
```sql
CREATE DATABASE recruit_hub;
```

### Port Issues

**Problem:** Port 3001 or 8080 already in use
**Solution:**
1. Change backend port in `backend/.env`:
   ```env
   PORT=3002
   ```
2. Change frontend port in `vite.config.ts`:
   ```typescript
   server: {
     port: 8081
   }
   ```

### Node.js Issues

**Problem:** "Cannot find module" errors
**Solution:**
```bash
# Clear npm cache
npm cache clean --force

# Delete node_modules and reinstall
rm -rf node_modules package-lock.json
rm -rf backend/node_modules backend/package-lock.json

# Reinstall
npm run setup
```

## 📱 API Testing

Test your API endpoints:

### Health Check
```bash
curl http://localhost:3001/api/health
```

### Register User
```bash
curl -X POST http://localhost:3001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test User",
    "email": "test@example.com",
    "password": "password123"
  }'
```

### Login
```bash
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@recruithub.com",
    "password": "admin123"
  }'
```

## 🚀 Production Deployment

### Environment Variables
```env
NODE_ENV=production
PORT=3001
DB_HOST=your_production_db_host
DB_NAME=recruit_hub_prod
DB_USER=your_production_user
DB_PASSWORD=your_secure_password
JWT_SECRET=your_very_secure_jwt_secret
```

### Security Checklist
- [ ] Change default admin password
- [ ] Use strong JWT secret
- [ ] Enable HTTPS
- [ ] Configure proper CORS
- [ ] Set up database backups
- [ ] Use environment variables for secrets

## 📞 Support

If you're still having issues:

1. **Check the logs:**
   - Frontend: Browser console
   - Backend: Terminal output
   - Database: MySQL error logs

2. **Verify prerequisites:**
   - Node.js v16+
   - MySQL v8.0+
   - All dependencies installed

3. **Test components individually:**
   - Database connection: `node backend/test-connection.js`
   - Backend only: `cd backend && npm run dev`
   - Frontend only: `npm run dev`

## 🎯 Next Steps

Once everything is running:

1. **Explore the admin panel** at http://localhost:8080
2. **Test API endpoints** using the provided curl commands
3. **Create your first job posting** through the admin panel
4. **Customize the application** for your needs
5. **Set up mobile app integration** using the same API

## 📚 API Documentation

The API provides endpoints for:
- User authentication and management
- Job posting (regular and local jobs)
- Category management
- Banner management
- Premium poster management

All endpoints are documented in `backend/README.md` with examples.
