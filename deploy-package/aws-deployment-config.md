# AWS Deployment Configuration

## Environment Variables for Production

### Backend (.env.production)
```bash
NODE_ENV=production
PORT=3001

# Database Configuration (AWS RDS)
DB_HOST=your-rds-endpoint.amazonaws.com
DB_PORT=3306
DB_USER=admin
DB_PASSWORD=your-secure-password
DB_NAME=recruit_hub

# JWT Configuration
JWT_SECRET=your-super-secure-jwt-secret-key-for-production
JWT_EXPIRES_IN=24h

# CORS Configuration
FRONTEND_URL=https://your-admin-panel-domain.com

# AWS S3 Configuration
AWS_REGION=ap-south-2
AWS_ACCESS_KEY_ID=your-access-key
AWS_SECRET_ACCESS_KEY=your-secret-key
S3_BUCKET_NAME=recruit-hub-images

# File Upload Configuration
MAX_FILE_SIZE=10485760
ALLOWED_FILE_TYPES=image/jpeg,image/png,image/gif,image/webp

# Security Configuration
BCRYPT_ROUNDS=12
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

### Frontend (.env.production)
```bash
VITE_API_BASE_URL=https://your-api-domain.com/api
VITE_APP_NAME=Recruit Hub Admin Panel
VITE_APP_VERSION=1.0.0
VITE_NODE_ENV=production
```

## AWS Services Required

1. **EC2 Instance** - For hosting the backend API
2. **RDS MySQL** - For database
3. **S3 Bucket** - For image storage
4. **CloudFront** - For CDN (optional)
5. **Route 53** - For domain management (optional)
6. **Application Load Balancer** - For load balancing (optional)

## Deployment Steps

1. Set up RDS MySQL database
2. Create S3 bucket for images
3. Deploy backend to EC2
4. Deploy frontend to S3 + CloudFront
5. Configure domain and SSL certificates
