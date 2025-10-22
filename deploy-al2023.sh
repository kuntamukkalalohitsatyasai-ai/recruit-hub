#!/bin/bash

# Deploy to Amazon Linux 2023 (which has newer GLIBC)
# This script will terminate the current instance and launch a new one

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
echo "  🚀 Deploying to Amazon Linux 2023"
echo "=========================================="
echo ""

# Check if AWS CLI is configured
if ! aws sts get-caller-identity &> /dev/null; then
    print_error "AWS CLI is not configured. Please run 'aws configure' first."
    exit 1
fi

AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
AWS_REGION=$(aws configure get region)
print_status "AWS CLI configured ✓ (Account: $AWS_ACCOUNT_ID, Region: $AWS_REGION)"

# Terminate current instance
print_status "Terminating current instance..."
aws ec2 terminate-instances --instance-ids i-0a44428022cb4abd8
print_status "Instance terminated ✓"

# Wait for termination
print_warning "Waiting for instance to terminate..."
aws ec2 wait instance-terminated --instance-ids i-0a44428022cb4abd8

# Get latest Amazon Linux 2023 AMI
print_status "Getting latest Amazon Linux 2023 AMI..."
AMI_ID=$(aws ec2 describe-images \
    --owners amazon \
    --filters "Name=name,Values=al2023-ami-*-x86_64" \
    --query 'Images | sort_by(@, &CreationDate) | [-1].ImageId' \
    --output text)

print_status "Using AMI: $AMI_ID"

# Use existing security group or create new one
print_status "Setting up security group..."
EC2_SG_ID=$(aws ec2 describe-security-groups --group-names recruit-hub-ec2-sg-al2023 --query 'SecurityGroups[0].GroupId' --output text 2>/dev/null || aws ec2 create-security-group \
    --group-name recruit-hub-ec2-sg-al2023-$(date +%s) \
    --description "Security group for Recruit Hub EC2 AL2023" \
    --query 'GroupId' --output text)

# Allow necessary ports (ignore if already exists)
aws ec2 authorize-security-group-ingress \
    --group-id $EC2_SG_ID \
    --protocol tcp \
    --port 22 \
    --cidr 0.0.0.0/0 2>/dev/null || true

aws ec2 authorize-security-group-ingress \
    --group-id $EC2_SG_ID \
    --protocol tcp \
    --port 80 \
    --cidr 0.0.0.0/0 2>/dev/null || true

aws ec2 authorize-security-group-ingress \
    --group-id $EC2_SG_ID \
    --protocol tcp \
    --port 3001 \
    --cidr 0.0.0.0/0 2>/dev/null || true

print_status "Security group ready ✓"

# Use existing key pair or create new one
print_status "Setting up key pair..."
if [ ! -f "recruit-hub-key-al2023.pem" ]; then
    aws ec2 create-key-pair \
        --key-name recruit-hub-key-al2023-$(date +%s) \
        --query 'KeyMaterial' \
        --output text > recruit-hub-key-al2023.pem
    chmod 400 recruit-hub-key-al2023.pem
    print_status "Key pair created ✓"
else
    print_status "Using existing key pair ✓"
fi

# Launch EC2 instance with Amazon Linux 2023
print_status "Launching EC2 instance with Amazon Linux 2023..."
INSTANCE_ID=$(aws ec2 run-instances \
    --image-id $AMI_ID \
    --count 1 \
    --instance-type t3.small \
    --key-name recruit-hub-key-al2023 \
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

# Create deployment script for AL2023
print_status "Creating deployment script for Amazon Linux 2023..."
cat > deploy-to-ec2-al2023.sh << EOF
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
JWT_SECRET=$(openssl rand -base64 32)
FRONTEND_URL=http://$PUBLIC_IP
AWS_REGION=$AWS_REGION
AWS_ACCESS_KEY_ID=$AWS_ACCESS_KEY_ID
AWS_SECRET_ACCESS_KEY=$AWS_SECRET_ACCESS_KEY
S3_BUCKET_NAME=recruit-hub-images-1760903852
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

# Upload deployment package to S3 (if not already there)
print_status "Uploading deployment package to S3..."
cd deploy-package
zip -r ../deployment.zip . -x "node_modules/*" "*.log" "uploads/*"
cd ..
aws s3 cp deployment.zip "s3://recruit-hub-deploy-1760903935/deployment.zip"

# Upload and execute deployment script
print_status "Deploying to EC2..."
scp -i recruit-hub-key-al2023.pem -o StrictHostKeyChecking=no deploy-to-ec2-al2023.sh ec2-user@$PUBLIC_IP:/home/ec2-user/
ssh -i recruit-hub-key-al2023.pem -o StrictHostKeyChecking=no ec2-user@$PUBLIC_IP 'chmod +x deploy-to-ec2-al2023.sh && ./deploy-to-ec2-al2023.sh'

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
aws s3 sync deploy-package/frontend/ "s3://recruit-hub-deploy-1760903935/" --delete

# Configure static website hosting
aws s3 website "s3://recruit-hub-deploy-1760903935/" --index-document index.html --error-document index.html

FRONTEND_URL="http://recruit-hub-deploy-1760903935.s3-website-$AWS_REGION.amazonaws.com"

print_status "🎉 Deployment completed successfully!"
echo ""
print_instruction "Your Recruit Hub Admin Panel is now live:"
echo "  🌐 Frontend: $FRONTEND_URL"
echo "  🔗 API: http://$PUBLIC_IP:3001/api"
echo "  ❤️  Health Check: http://$PUBLIC_IP:3001/api/health"
echo ""
print_warning "Important information:"
echo "  🔑 Default admin login: admin@recruithub.com / admin123"
echo "  🖥️  SSH access: ssh -i recruit-hub-key-al2023.pem ec2-user@$PUBLIC_IP"
echo "  💾 Keep the recruit-hub-key-al2023.pem file safe"
echo "  💰 Monitor costs in AWS Console"
echo ""
print_instruction "🎯 To access your admin panel, visit:"
echo "$FRONTEND_URL"
