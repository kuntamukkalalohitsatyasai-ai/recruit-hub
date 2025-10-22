#!/bin/bash

# Fix S3 Permissions Script
# This script fixes the "Block Public Access" issue for your S3 bucket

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
echo "  🔧 Fix S3 Permissions"
echo "=========================================="
echo ""

# Check if AWS CLI is configured
if ! aws sts get-caller-identity &> /dev/null; then
    print_error "AWS CLI is not configured. Please run 'aws configure' first."
    exit 1
fi

print_status "AWS CLI configured ✓"

# Get the bucket name from the error or ask user
echo "Please enter your S3 bucket name (the one that's causing the error):"
echo "Example: recruit-hub-images-1760903852"
read -p "Bucket name: " BUCKET_NAME

if [ -z "$BUCKET_NAME" ]; then
    print_error "Bucket name is required."
    exit 1
fi

print_status "Fixing permissions for bucket: $BUCKET_NAME"

# Disable block public access
print_status "Disabling block public access..."
aws s3api put-public-access-block --bucket $BUCKET_NAME --public-access-block-configuration "BlockPublicAcls=false,IgnorePublicAcls=false,BlockPublicPolicy=false,RestrictPublicBuckets=false"

# Wait a moment for the setting to take effect
sleep 5

# Set the bucket policy for public read
print_status "Setting bucket policy for public read..."
aws s3api put-bucket-policy --bucket $BUCKET_NAME --policy "{
    \"Version\": \"2012-10-17\",
    \"Statement\": [
        {
            \"Sid\": \"PublicReadGetObject\",
            \"Effect\": \"Allow\",
            \"Principal\": \"*\",
            \"Action\": \"s3:GetObject\",
            \"Resource\": \"arn:aws:s3:::$BUCKET_NAME/*\"
        }
    ]
}"

# Configure CORS
print_status "Configuring CORS..."
aws s3api put-bucket-cors --bucket $BUCKET_NAME --cors-configuration '{
    "CORSRules": [
        {
            "AllowedHeaders": ["*"],
            "AllowedMethods": ["GET", "PUT", "POST", "DELETE"],
            "AllowedOrigins": ["*"],
            "ExposeHeaders": []
        }
    ]
}'

print_status "✅ S3 permissions fixed successfully!"
echo ""
print_instruction "Your S3 bucket is now configured for public read access."
print_instruction "You can now continue with your deployment or test image uploads."
echo ""
print_warning "Security Note:"
echo "This bucket is now publicly readable. Only upload images and non-sensitive files."
echo "For production, consider using CloudFront for better security and performance."

