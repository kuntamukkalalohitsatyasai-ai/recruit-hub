# Recruit Hub API Documentation

## Base URLs
- **Admin Panel**: `http://localhost:3001/api/admin/`
- **Mobile App**: `http://localhost:3001/api/user/`
- **General**: `http://localhost:3001/api/`

## Authentication

### Admin Authentication (`/api/admin/auth/`)

#### 1. Admin Login
- **POST** `/api/admin/auth/login`
- **Body**:
  ```json
  {
    "email": "admin@recruithub.com",
    "password": "admin123"
  }
  ```
- **Response**:
  ```json
  {
    "success": true,
    "message": "Admin login successful",
    "data": {
      "admin": {
        "id": 1,
        "name": "Admin User",
        "email": "admin@recruithub.com",
        "role": "admin"
      },
      "token": "jwt_token_here"
    }
  }
  ```

#### 2. Admin Profile
- **GET** `/api/admin/auth/profile`
- **Headers**: `Authorization: Bearer <token>`
- **Response**:
  ```json
  {
    "success": true,
    "data": {
      "admin": {
        "id": 1,
        "name": "Admin User",
        "email": "admin@recruithub.com",
        "role": "admin",
        "phone": null,
        "avatar": null,
        "created_at": "2024-01-01T00:00:00.000Z"
      }
    }
  }
  ```

#### 3. Admin Logout
- **POST** `/api/admin/auth/logout`
- **Headers**: `Authorization: Bearer <token>`

#### 4. Verify Admin Token
- **GET** `/api/admin/auth/verify`
- **Headers**: `Authorization: Bearer <token>`

### User Authentication (`/api/user/auth/`)

#### 1. User Registration
- **POST** `/api/user/auth/register`
- **Body**:
  ```json
  {
    "name": "John Doe",
    "email": "john@example.com",
    "password": "password123",
    "phone": "+1234567890"
  }
  ```

#### 2. User Login
- **POST** `/api/user/auth/login`
- **Body**:
  ```json
  {
    "email": "john@example.com",
    "password": "password123"
  }
  ```

#### 3. User Profile
- **GET** `/api/user/auth/profile`
- **Headers**: `Authorization: Bearer <token>`

#### 4. User Logout
- **POST** `/api/user/auth/logout`
- **Headers**: `Authorization: Bearer <token>`

#### 5. Verify User Token
- **GET** `/api/user/auth/verify`
- **Headers**: `Authorization: Bearer <token>`

## Error Responses

All endpoints return consistent error responses:

```json
{
  "success": false,
  "message": "Error description",
  "errors": [] // Optional: validation errors
}
```

## Status Codes

- `200` - Success
- `201` - Created
- `400` - Bad Request (Validation errors)
- `401` - Unauthorized (Invalid credentials/token)
- `403` - Forbidden (Insufficient permissions)
- `404` - Not Found
- `500` - Internal Server Error

## Setup Instructions

1. **Install Dependencies**:
   ```bash
   cd backend
   npm install
   ```

2. **Environment Variables**:
   Create a `.env` file with:
   ```
   DB_HOST=localhost
   DB_USER=your_username
   DB_PASSWORD=your_password
   DB_NAME=recruit_hub
   JWT_SECRET=your_jwt_secret
   JWT_EXPIRES_IN=24h
   ADMIN_EMAIL=admin@recruithub.com
   ADMIN_PASSWORD=admin123
   ADMIN_NAME=Admin User
   FRONTEND_URL=http://localhost:8080
   PORT=3001
   ```

3. **Create Admin User**:
   ```bash
   npm run create-admin
   ```

4. **Start Server**:
   ```bash
   npm run dev
   ```

## Testing the API

### Test Admin Login
```bash
curl -X POST http://localhost:3001/api/admin/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@recruithub.com","password":"admin123"}'
```

### Test User Registration
```bash
curl -X POST http://localhost:3001/api/user/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test User","email":"test@example.com","password":"password123"}'
```

## Security Features

- Password hashing with bcrypt
- JWT token authentication
- Role-based access control
- Input validation
- CORS protection
- Helmet security headers
- Rate limiting (can be added)
