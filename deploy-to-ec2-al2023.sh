#!/bin/bash
set -e

# Update system
sudo dnf update -y

# Install Node.js 18 (should work on AL2023)
curl -fsSL https://rpm.nodesource.com/setup_18.x | sudo bash -
sudo dnf install -y nodejs

# Install PM2
sudo npm install -g pm2

# Install AWS CLI
curl "https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip" -o "awscliv2.zip"
unzip awscliv2.zip
sudo ./aws/install

# Download and extract deployment package
aws s3 cp s3://recruit-hub-deploy-1760903935/deployment.zip .
unzip deployment.zip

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
JWT_SECRET=zEv6KmCNYj/vUaf5QI2ZME2kvH7s+J8ntTeDVZn28gk=
FRONTEND_URL=http://18.61.75.19
AWS_REGION=ap-south-2
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
S3_BUCKET_NAME=recruit-hub-images-1760903852
MAX_FILE_SIZE=10485760
ALLOWED_FILE_TYPES=image/jpeg,image/png,image/gif,image/webp
EOL

# Start application
pm2 start ecosystem.config.js --env production
pm2 startup
pm2 save

echo "Deployment completed successfully!"
echo "API URL: http://18.61.75.19:3001/api"
echo "Health check: http://18.61.75.19:3001/api/health"
