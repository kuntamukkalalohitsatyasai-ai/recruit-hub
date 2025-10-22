#!/bin/bash
set -e

### Amazon Linux 2023 provisioning ###
# Update system
sudo dnf update -y

# Install Node.js 18 via NodeSource (Amazon Linux 2023)
curl -fsSL https://rpm.nodesource.com/setup_18.x | sudo bash -
sudo dnf install -y nodejs

# Install PM2
sudo npm install -g pm2

# Install unzip
sudo dnf install -y unzip

# Extract deployment package (uploaded via scp)
unzip -o deployment.zip

# Install dependencies
npm install

# Create environment file
cat > .env << EOL
NODE_ENV=production
PORT=3001
DB_HOST=localhost
DB_PORT=3306
DB_USER=admin
DB_PASSWORD=admin123
DB_NAME=recruit_hub
JWT_SECRET=6Hp6WXp6OsaEYb7bkk7UR5M1BVNcO26PSQojCjTjKFc=
FRONTEND_URL=http://3.90.199.122
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
S3_BUCKET_NAME=recruit-hub-images-1761124089
MAX_FILE_SIZE=10485760
ALLOWED_FILE_TYPES=image/jpeg,image/png,image/gif,image/webp
EOL

# Start application
pm2 start ecosystem.config.js --env production
pm2 startup
pm2 save

echo "Deployment completed successfully!"
echo "API URL: http://3.90.199.122:3001/api"
echo "Health check: http://3.90.199.122:3001/api/health"
