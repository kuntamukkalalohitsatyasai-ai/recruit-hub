#!/bin/bash

# Quick Deployment Script for Recruit Hub Admin Panel
# This script deploys your admin panel to AWS with minimal setup

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

print_status() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

print_instruction() {
    echo -e "${BLUE}[INSTRUCTION]${NC} $1"
}

echo "=========================================="
echo "  Recruit Hub Admin Panel - Quick Deploy"
echo "=========================================="
echo ""

# Check if AWS CLI is configured
print_status "Checking AWS configuration..."

if ! aws sts get-caller-identity &> /dev/null; then
    print_error "AWS CLI is not configured or credentials are invalid."
    echo ""
    print_instruction "Please set up your AWS credentials first:"
    echo "1. Run: ./setup-credentials.sh"
    echo "2. Or set environment variables:"
    echo "   export AWS_ACCESS_KEY_ID=AKIA5YH6WYPK367PJEXO"
    echo "   export AWS_SECRET_ACCESS_KEY=your-secret-key"
    echo "   export AWS_DEFAULT_REGION=ap-south-2"
    echo ""
    exit 1
fi

# Get AWS account info
AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
AWS_REGION=$(aws configure get region)
print_status "AWS CLI configured ✓ (Account: $AWS_ACCOUNT_ID, Region: $AWS_REGION)"

# Create unique names for resources
TIMESTAMP=$(date +%s)
DEPLOYMENT_BUCKET="recruit-hub-deploy-$TIMESTAMP"
IMAGES_BUCKET="recruit-hub-images-$TIMESTAMP"

print_status "Creating S3 buckets..."
aws s3 mb "s3://$DEPLOYMENT_BUCKET" --region $AWS_REGION
aws s3 mb "s3://$IMAGES_BUCKET" --region $AWS_REGION

# Configure images bucket for public read
aws s3api put-bucket-cors --bucket $IMAGES_BUCKET --cors-configuration '{
    "CORSRules": [
        {
            "AllowedHeaders": ["*"],
            "AllowedMethods": ["GET", "PUT", "POST", "DELETE"],
            "AllowedOrigins": ["*"],
            "ExposeHeaders": []
        }
    ]
}'

aws s3api put-bucket-policy --bucket $IMAGES_BUCKET --policy "{
    \"Version\": \"2012-10-17\",
    \"Statement\": [
        {
            \"Sid\": \"PublicReadGetObject\",
            \"Effect\": \"Allow\",
            \"Principal\": \"*\",
            \"Action\": \"s3:GetObject\",
            \"Resource\": \"arn:aws:s3:::$IMAGES_BUCKET/*\"
        }
    ]
}"

print_status "S3 buckets created ✓"

# Create security group for EC2
print_status "Creating security groups..."
EC2_SG_ID=$(aws ec2 create-security-group \
    --group-name recruit-hub-ec2-sg-$TIMESTAMP \
    --description "Security group for Recruit Hub EC2" \
    --query 'GroupId' --output text)

# Allow necessary ports
aws ec2 authorize-security-group-ingress \
    --group-id $EC2_SG_ID \
    --protocol tcp \
    --port 22 \
    --cidr 0.0.0.0/0

aws ec2 authorize-security-group-ingress \
    --group-id $EC2_SG_ID \
    --protocol tcp \
    --port 80 \
    --cidr 0.0.0.0/0

aws ec2 authorize-security-group-ingress \
    --group-id $EC2_SG_ID \
    --protocol tcp \
    --port 3001 \
    --cidr 0.0.0.0/0

print_status "Security groups created ✓"

# Create key pair
print_status "Creating key pair..."
aws ec2 create-key-pair \
    --key-name recruit-hub-key-$TIMESTAMP \
    --query 'KeyMaterial' \
    --output text > recruit-hub-key.pem

chmod 400 recruit-hub-key.pem
print_status "Key pair created ✓"

# Get latest Amazon Linux 2 AMI
print_status "Getting latest AMI..."
AMI_ID=$(aws ec2 describe-images \
    --owners amazon \
    --filters "Name=name,Values=amzn2-ami-hvm-*-x86_64-gp2" \
    --query 'Images | sort_by(@, &CreationDate) | [-1].ImageId' \
    --output text)

# Launch EC2 instance
print_status "Launching EC2 instance..."
INSTANCE_ID=$(aws ec2 run-instances \
    --image-id $AMI_ID \
    --count 1 \
    --instance-type t3.small \
    --key-name recruit-hub-key-$TIMESTAMP \
    --security-group-ids $EC2_SG_ID \
    --query 'Instances[0].InstanceId' \
    --output text)

print_status "EC2 instance launching: $INSTANCE_ID"
print_warning "Waiting for instance to be running..."

# Wait for instance to be running
aws ec2 wait instance-running --instance-ids $INSTANCE_ID

# Get public IP
PUBLIC_IP=$(aws ec2 describe-instances \
    --instance-ids $INSTANCE_ID \
    --query 'Reservations[0].Instances[0].PublicIpAddress' \
    --output text)

print_status "EC2 instance is running at: $PUBLIC_IP"

# Upload deployment package to S3
print_status "Uploading deployment package..."
cd deploy-package
zip -r ../deployment.zip . -x "node_modules/*" "*.log" "uploads/*"
cd ..
aws s3 cp deployment.zip "s3://$DEPLOYMENT_BUCKET/deployment.zip"

# Create deployment script for EC2
print_status "Creating deployment script for EC2..."
cat > deploy-to-ec2.sh << EOF
#!/bin/bash
set -e

# Update system
sudo yum update -y

# Install Node.js
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
source ~/.bashrc
nvm install 18
nvm use 18

# Install PM2
npm install -g pm2

# Install AWS CLI
curl "https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip" -o "awscliv2.zip"
unzip awscliv2.zip
sudo ./aws/install

# Download and extract deployment package
aws s3 cp s3://$DEPLOYMENT_BUCKET/deployment.zip .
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
JWT_SECRET=$(openssl rand -base64 32)
FRONTEND_URL=http://$PUBLIC_IP
AWS_REGION=$AWS_REGION
AWS_ACCESS_KEY_ID=$AWS_ACCESS_KEY_ID
AWS_SECRET_ACCESS_KEY=$AWS_SECRET_ACCESS_KEY
S3_BUCKET_NAME=$IMAGES_BUCKET
MAX_FILE_SIZE=10485760
ALLOWED_FILE_TYPES=image/jpeg,image/png,image/gif,image/webp
EOL

# Start application
pm2 start ecosystem.config.js --env production
pm2 startup
pm2 save

echo "Deployment completed successfully!"
echo "API URL: http://$PUBLIC_IP:3001/api"
echo "Health check: http://$PUBLIC_IP:3001/api/health"
EOF

# Upload and execute deployment script
print_status "Deploying to EC2..."
scp -i recruit-hub-key.pem -o StrictHostKeyChecking=no deploy-to-ec2.sh ec2-user@$PUBLIC_IP:/home/ec2-user/
ssh -i recruit-hub-key.pem -o StrictHostKeyChecking=no ec2-user@$PUBLIC_IP 'chmod +x deploy-to-ec2.sh && ./deploy-to-ec2.sh'

# Deploy frontend to S3
print_status "Deploying frontend to S3..."
# Create environment file for frontend
cat > deploy-package/frontend/.env << EOF
VITE_API_BASE_URL=http://$PUBLIC_IP:3001/api
VITE_APP_NAME=Recruit Hub Admin Panel
VITE_APP_VERSION=1.0.0
VITE_NODE_ENV=production
EOF

# Upload frontend to S3
aws s3 sync deploy-package/frontend/ "s3://$DEPLOYMENT_BUCKET/" --delete

# Configure static website hosting
aws s3 website "s3://$DEPLOYMENT_BUCKET/" --index-document index.html --error-document index.html

FRONTEND_URL="http://$DEPLOYMENT_BUCKET.s3-website-$AWS_REGION.amazonaws.com"

print_status "🎉 Deployment completed successfully!"
echo ""
print_instruction "Your Recruit Hub Admin Panel is now live:"
echo "  Frontend: $FRONTEND_URL"
echo "  API: http://$PUBLIC_IP:3001/api"
echo "  Health Check: http://$PUBLIC_IP:3001/api/health"
echo ""
print_warning "Important notes:"
echo "1. Default admin login: admin@recruithub.com / admin123"
echo "2. SSH access: ssh -i recruit-hub-key.pem ec2-user@$PUBLIC_IP"
echo "3. Keep the recruit-hub-key.pem file safe"
echo "4. Monitor costs in AWS Console"
echo ""
print_instruction "To access your admin panel, visit:"
echo "$FRONTEND_URL"
