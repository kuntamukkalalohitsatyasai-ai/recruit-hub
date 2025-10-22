# Recruit Hub Backend API

This is the backend API for the Recruit Hub application, built with Node.js, Express.js, and MySQL.

## Features

- **Authentication & Authorization**: JWT-based authentication with role-based access control
- **User Management**: Complete CRUD operations for users
- **Job Management**: Regular jobs and local jobs with advanced filtering
- **Category Management**: Job categories with hierarchical structure
- **Banner Management**: Dynamic banner system for promotions
- **Premium Posters**: Premium job posting management
- **File Upload**: Support for image uploads
- **Database**: MySQL with connection pooling
- **Security**: Helmet, CORS, input validation, password hashing

## API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/profile` - Get current user profile

### Users
- `GET /api/users` - Get all users (Admin only)
- `GET /api/users/:id` - Get user by ID
- `PUT /api/users/:id` - Update user
- `PATCH /api/users/:id/toggle-status` - Toggle user status (Admin only)
- `DELETE /api/users/:id` - Delete user (Admin only)

### Jobs
- `GET /api/jobs` - Get all jobs with filtering
- `GET /api/jobs/:id` - Get job by ID
- `POST /api/jobs` - Create job (Admin only)
- `PUT /api/jobs/:id` - Update job (Admin only)
- `PATCH /api/jobs/:id/toggle-status` - Toggle job status (Admin only)
- `DELETE /api/jobs/:id` - Delete job (Admin only)

### Local Jobs
- `GET /api/local-jobs` - Get all local jobs with filtering
- `GET /api/local-jobs/:id` - Get local job by ID
- `POST /api/local-jobs` - Create local job (Admin only)
- `PUT /api/local-jobs/:id` - Update local job (Admin only)
- `PATCH /api/local-jobs/:id/toggle-status` - Toggle local job status (Admin only)
- `DELETE /api/local-jobs/:id` - Delete local job (Admin only)

### Categories
- `GET /api/categories` - Get all categories
- `GET /api/categories/:id` - Get category by ID
- `POST /api/categories` - Create category (Admin only)
- `PUT /api/categories/:id` - Update category (Admin only)
- `PATCH /api/categories/:id/toggle-status` - Toggle category status (Admin only)
- `DELETE /api/categories/:id` - Delete category (Admin only)

### Banners
- `GET /api/banners` - Get all banners
- `GET /api/banners/:id` - Get banner by ID
- `POST /api/banners` - Create banner (Admin only)
- `PUT /api/banners/:id` - Update banner (Admin only)
- `PATCH /api/banners/:id/toggle-status` - Toggle banner status (Admin only)
- `DELETE /api/banners/:id` - Delete banner (Admin only)

### Premium Posters
- `GET /api/premium-posters` - Get all premium posters
- `GET /api/premium-posters/:id` - Get premium poster by ID
- `POST /api/premium-posters` - Create premium poster (Admin only)
- `PUT /api/premium-posters/:id` - Update premium poster (Admin only)
- `PATCH /api/premium-posters/:id/toggle-status` - Toggle premium poster status (Admin only)
- `DELETE /api/premium-posters/:id` - Delete premium poster (Admin only)

## Database Schema

The API uses the following main tables:
- `users` - User accounts and profiles
- `categories` - Job categories
- `jobs` - Regular job postings
- `local_jobs` - Local job postings
- `banners` - Promotional banners
- `premium_posters` - Premium job posters
- `job_applications` - Job application tracking

## Environment Variables

Create a `.env` file in the backend directory with the following variables:

```env
# Server Configuration
PORT=3001
NODE_ENV=development

# Database Configuration
DB_HOST=localhost
DB_PORT=3306
DB_NAME=recruit_hub
DB_USER=root
DB_PASSWORD=your_mysql_password

# JWT Configuration
JWT_SECRET=your_super_secret_jwt_key_here
JWT_EXPIRES_IN=7d

# File Upload Configuration
UPLOAD_PATH=./uploads
MAX_FILE_SIZE=5242880

# CORS Configuration
FRONTEND_URL=http://localhost:8080
```

## Installation & Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Set up MySQL database:**
   - Install MySQL on your system
   - Create a database named `recruit_hub`
   - Update the `.env` file with your MySQL credentials

3. **Start the server:**
   ```bash
   # Development mode with auto-reload
   npm run dev
   
   # Production mode
   npm start
   ```

4. **Database initialization:**
   The server will automatically create all necessary tables and insert default data when it starts.

## Default Admin Account

After the first run, you can login with:
- **Email:** admin@recruithub.com
- **Password:** admin123

**Important:** Change the default admin password in production!

## API Response Format

All API responses follow this format:

```json
{
  "success": true|false,
  "message": "Response message",
  "data": {
    // Response data
  },
  "errors": [] // Only present if validation fails
}
```

## Authentication

Include the JWT token in the Authorization header:
```
Authorization: Bearer <your_jwt_token>
```

## Error Handling

The API includes comprehensive error handling:
- Input validation with detailed error messages
- Database error handling
- Authentication and authorization errors
- File upload error handling
- CORS configuration

## Development

- The server runs on port 3001 by default
- Health check endpoint: `GET /api/health`
- Auto-reload with nodemon in development mode
- Comprehensive logging with morgan
