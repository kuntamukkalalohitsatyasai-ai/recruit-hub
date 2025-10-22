#!/bin/bash

# Deploy Recruit Hub Admin Panel to AWS
# This script will deploy your admin panel with minimal setup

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
echo "  🚀 Recruit Hub Admin Panel Deployment"
echo "=========================================="
echo ""

# Check if AWS CLI is available
if ! command -v aws &> /dev/null; then
    print_error "AWS CLI is not installed. Please install it first:"
    echo "brew install awscli"
    exit 1
fi

print_status "AWS CLI is installed ✓"

# Check AWS credentials
print_status "Checking AWS credentials..."

if ! aws sts get-caller-identity &> /dev/null; then
    print_warning "AWS credentials not configured. Let's set them up:"
    echo ""
    print_instruction "Please run one of these commands to set up your AWS credentials:"
    echo ""
    echo "Option 1: Environment variables (temporary)"
    echo "export AWS_ACCESS_KEY_ID=your-access-key"
    echo "export AWS_SECRET_ACCESS_KEY=your-secret-key"
    echo "export AWS_DEFAULT_REGION=us-east-1"
    echo ""
    echo "Option 2: AWS configure (interactive)"
    echo "aws configure"
    echo ""
    echo "Option 3: Manual config files"
    echo "mkdir -p ~/.aws"
    echo "nano ~/.aws/credentials"
    echo "nano ~/.aws/config"
    echo ""
    print_instruction "After setting up credentials, run this script again:"
    echo "./deploy-now.sh"
    exit 1
fi

# Get AWS account info
AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
# Allow override via env (default to us-east-1 for Free Tier friendliness)
AWS_REGION=${AWS_REGION:-$(aws configure get region)}
if [ -z "$AWS_REGION" ] || [ "$AWS_REGION" = "None" ]; then
  AWS_REGION="us-east-1"
fi
print_status "AWS credentials configured ✓ (Account: $AWS_ACCOUNT_ID, Region: $AWS_REGION)"

# Create unique names for resources
TIMESTAMP=$(date +%s)
DEPLOYMENT_BUCKET="recruit-hub-deploy-$TIMESTAMP"
IMAGES_BUCKET="recruit-hub-images-$TIMESTAMP"
KEY_FILE="recruit-hub-key-$TIMESTAMP.pem"

print_status "Creating S3 bucket for images (frontend)..."
aws s3 mb "s3://$IMAGES_BUCKET" --region $AWS_REGION || true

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

# Disable block public access for the images bucket
aws s3api put-public-access-block --bucket $IMAGES_BUCKET --public-access-block-configuration "BlockPublicAcls=false,IgnorePublicAcls=false,BlockPublicPolicy=false,RestrictPublicBuckets=false"

# Wait a moment for the setting to take effect
sleep 5

# Now set the bucket policy for public read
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
    --query 'GroupId' --output text --region $AWS_REGION)

# Allow necessary ports
aws ec2 authorize-security-group-ingress \
    --group-id $EC2_SG_ID \
    --protocol tcp \
    --port 22 \
    --cidr 0.0.0.0/0 --region $AWS_REGION

aws ec2 authorize-security-group-ingress \
    --group-id $EC2_SG_ID \
    --protocol tcp \
    --port 80 \
    --cidr 0.0.0.0/0 --region $AWS_REGION

aws ec2 authorize-security-group-ingress \
    --group-id $EC2_SG_ID \
    --protocol tcp \
    --port 3001 \
    --cidr 0.0.0.0/0 --region $AWS_REGION

print_status "Security groups created ✓"

# Create key pair
print_status "Creating key pair..."
aws ec2 create-key-pair \
    --key-name recruit-hub-key-$TIMESTAMP \
    --query 'KeyMaterial' \
    --output text --region $AWS_REGION > "$KEY_FILE"

chmod 400 "$KEY_FILE"
print_status "Key pair created ✓"

# Get latest Amazon Linux 2 AMI
print_status "Getting latest Amazon Linux 2023 AMI..."
AMI_ID=$(aws ec2 describe-images \
    --owners amazon \
    --filters "Name=name,Values=al2023-ami-*-x86_64" \
    --query 'Images | sort_by(@, &CreationDate) | [-1].ImageId' \
    --output text --region $AWS_REGION)

# Launch EC2 instance
print_status "Launching EC2 instance..."
# Allow override of instance type; default to t2.micro (Free Tier)
INSTANCE_TYPE=${INSTANCE_TYPE:-t2.micro}
INSTANCE_ID=$(aws ec2 run-instances \
    --image-id $AMI_ID \
    --count 1 \
    --instance-type $INSTANCE_TYPE \
    --key-name recruit-hub-key-$TIMESTAMP \
    --security-group-ids $EC2_SG_ID \
    --query 'Instances[0].InstanceId' \
    --output text --region $AWS_REGION)

print_status "EC2 instance launching: $INSTANCE_ID"
print_warning "Waiting for instance to be running..."

# Wait for instance to be running
aws ec2 wait instance-running --instance-ids $INSTANCE_ID --region $AWS_REGION

# Get public IP
PUBLIC_IP=$(aws ec2 describe-instances \
    --instance-ids $INSTANCE_ID \
    --query 'Reservations[0].Instances[0].PublicIpAddress' \
    --output text --region $AWS_REGION)

print_status "EC2 instance is running at: $PUBLIC_IP"

# Upload deployment package to S3
print_status "Packaging application for EC2..."
cd deploy-package
zip -r ../deployment.zip . -x "node_modules/*" "*.log" "uploads/*"
cd ..

# Create deployment script for EC2
print_status "Creating deployment script for EC2..."
cat > deploy-to-ec2.sh << EOF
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
scp -i "$KEY_FILE" -o StrictHostKeyChecking=no deploy-to-ec2.sh ec2-user@$PUBLIC_IP:/home/ec2-user/
ssh -i "$KEY_FILE" -o StrictHostKeyChecking=no ec2-user@$PUBLIC_IP 'chmod +x deploy-to-ec2.sh && ./deploy-to-ec2.sh'

print_status "Deploying frontend to S3..."
# Create environment file for frontend
cat > deploy-package/frontend/.env << EOF
VITE_API_BASE_URL=http://$PUBLIC_IP:3001/api
VITE_APP_NAME=Recruit Hub Admin Panel
VITE_APP_VERSION=1.0.0
VITE_NODE_ENV=production
EOF

# Upload frontend to S3
aws s3 sync deploy-package/frontend/ "s3://$IMAGES_BUCKET-frontend/" --delete --region $AWS_REGION || true

# Configure static website hosting
aws s3 mb "s3://$IMAGES_BUCKET-frontend" --region $AWS_REGION || true
aws s3 website "s3://$IMAGES_BUCKET-frontend/" --index-document index.html --error-document index.html --region $AWS_REGION

FRONTEND_URL="http://$IMAGES_BUCKET-frontend.s3-website-$AWS_REGION.amazonaws.com"

print_status "🎉 Deployment completed successfully!"
echo ""
print_instruction "Your Recruit Hub Admin Panel is now live:"
echo "  🌐 Frontend: $FRONTEND_URL"
echo "  🔗 API: http://$PUBLIC_IP:3001/api"
echo "  ❤️  Health Check: http://$PUBLIC_IP:3001/api/health"
echo ""
print_warning "Important information:"
echo "  🔑 Default admin login: admin@recruithub.com / admin123"
echo "  🖥️  SSH access: ssh -i $KEY_FILE ec2-user@$PUBLIC_IP"
echo "  💾 Keep the $KEY_FILE file safe"
echo "  💰 Monitor costs in AWS Console"
echo ""
print_instruction "🎯 To access your admin panel, visit:"
echo "$FRONTEND_URL"
echo ""
print_status "Deployment Summary:"
echo "  ✅ EC2 Instance: $INSTANCE_ID"
echo "  ✅ S3 Buckets: $DEPLOYMENT_BUCKET, $IMAGES_BUCKET"
echo "  ✅ Security Groups: $EC2_SG_ID"
echo "  ✅ Key Pair: recruit-hub-key-$TIMESTAMP"
