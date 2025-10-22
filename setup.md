# Recruit Hub - Full Stack Setup Guide

This guide will help you set up both the frontend (React) and backend (Node.js/Express) for the Recruit Hub application.

## Prerequisites

Before starting, make sure you have the following installed:

1. **Node.js** (v16 or higher) - [Download here](https://nodejs.org/)
2. **MySQL** (v8.0 or higher) - [Download here](https://dev.mysql.com/downloads/)
3. **Git** (optional) - [Download here](https://git-scm.com/)

## Quick Start

### 1. Install Dependencies

Run the setup script to install all dependencies:

```bash
npm run setup
```

This will install dependencies for both frontend and backend.

### 2. Set Up MySQL Database

1. **Start MySQL service:**
   ```bash
   # On macOS with Homebrew
   brew services start mysql
   
   # On Windows
   # Start MySQL service from Services or MySQL Workbench
   
   # On Linux
   sudo systemctl start mysql
   ```

2. **Create database:**
   ```sql
   CREATE DATABASE recruit_hub;
   ```

3. **Update backend/.env file:**
   ```env
   DB_HOST=localhost
   DB_PORT=3306
   DB_NAME=recruit_hub
   DB_USER=root
   DB_PASSWORD=your_mysql_password
   ```

### 3. Start the Application

#### Option A: Run Both Frontend and Backend Together
```bash
npm run dev:full
```

#### Option B: Run Separately

**Terminal 1 - Frontend:**
```bash
npm run dev
```

**Terminal 2 - Backend:**
```bash
npm run dev:backend
```

## Access Points

- **Frontend (Admin Panel):** http://localhost:8080
- **Backend API:** http://localhost:3001
- **API Health Check:** http://localhost:3001/api/health

## Default Admin Account

After the first run, you can login with:
- **Email:** admin@recruithub.com
- **Password:** admin123

**⚠️ Important:** Change the default admin password in production!

## API Documentation

### Authentication Endpoints

#### Register User
```bash
POST http://localhost:3001/api/auth/register
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123",
  "phone": "+1234567890"
}
```

#### Login
```bash
POST http://localhost:3001/api/auth/login
Content-Type: application/json

{
  "email": "admin@recruithub.com",
  "password": "admin123"
}
```

#### Get Profile
```bash
GET http://localhost:3001/api/auth/profile
Authorization: Bearer <your_jwt_token>
```

### Job Management

#### Get All Jobs
```bash
GET http://localhost:3001/api/jobs?page=1&limit=10&search=developer&location=remote
```

#### Create Job (Admin only)
```bash
POST http://localhost:3001/api/jobs
Authorization: Bearer <admin_jwt_token>
Content-Type: application/json

{
  "title": "Senior React Developer",
  "description": "We are looking for an experienced React developer...",
  "company": "Tech Corp",
  "location": "San Francisco, CA",
  "category_id": 1,
  "employment_type": "full-time",
  "experience_level": "senior",
  "salary_min": 80000,
  "salary_max": 120000
}
```

### Category Management

#### Get All Categories
```bash
GET http://localhost:3001/api/categories
```

#### Create Category (Admin only)
```bash
POST http://localhost:3001/api/categories
Authorization: Bearer <admin_jwt_token>
Content-Type: application/json

{
  "name": "Software Development",
  "description": "Programming and software engineering roles",
  "icon": "💻"
}
```

## Database Schema

The application automatically creates the following tables:

- **users** - User accounts and profiles
- **categories** - Job categories
- **jobs** - Regular job postings
- **local_jobs** - Local job postings
- **banners** - Promotional banners
- **premium_posters** - Premium job posters
- **job_applications** - Job application tracking

## Development Scripts

```bash
# Frontend only
npm run dev

# Backend only
npm run dev:backend

# Both frontend and backend
npm run dev:full

# Install all dependencies
npm run setup

# Build for production
npm run build
```

## Troubleshooting

### Common Issues

1. **MySQL Connection Error:**
   - Ensure MySQL is running
   - Check database credentials in `.env` file
   - Verify database `recruit_hub` exists

2. **Port Already in Use:**
   - Frontend (8080): Change port in `vite.config.ts`
   - Backend (3001): Change `PORT` in `backend/.env`

3. **CORS Issues:**
   - Check `FRONTEND_URL` in `backend/.env`
   - Ensure frontend is running on the correct port

4. **File Upload Issues:**
   - Check `UPLOAD_PATH` in `backend/.env`
   - Ensure uploads directory has write permissions

### Logs

- **Frontend logs:** Check browser console
- **Backend logs:** Check terminal where backend is running
- **Database logs:** Check MySQL error logs

## Production Deployment

1. **Environment Variables:**
   - Set `NODE_ENV=production`
   - Use strong JWT secrets
   - Configure production database

2. **Security:**
   - Change default admin password
   - Use HTTPS in production
   - Configure proper CORS settings

3. **Database:**
   - Use production MySQL instance
   - Set up proper backups
   - Configure connection pooling

## Support

If you encounter any issues:

1. Check the logs for error messages
2. Verify all prerequisites are installed
3. Ensure MySQL is running and accessible
4. Check that all environment variables are set correctly

## Next Steps

1. **Customize the admin panel** - Modify the React components
2. **Add more API endpoints** - Extend the backend functionality
3. **Set up file uploads** - Configure image upload for jobs/banners
4. **Add email notifications** - Implement job application notifications
5. **Mobile app integration** - Use the same API for mobile development
