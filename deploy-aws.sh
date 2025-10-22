#!/bin/bash

# AWS Deployment Script for Recruit Hub Admin Panel
# This script helps deploy the application to AWS

set -e

echo "🚀 Starting AWS Deployment for Recruit Hub Admin Panel"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if required tools are installed
check_dependencies() {
    print_status "Checking dependencies..."
    
    if ! command -v npm &> /dev/null; then
        print_error "npm is not installed. Please install Node.js first."
        exit 1
    fi
    
    if ! command -v aws &> /dev/null; then
        print_warning "AWS CLI is not installed. You'll need to install it for deployment."
    fi
    
    print_status "Basic dependencies are installed ✓"
}

# Build frontend
build_frontend() {
    print_status "Building frontend..."
    npm install
    npm run build
    print_status "Frontend build completed ✓"
}

# Install backend dependencies
setup_backend() {
    print_status "Setting up backend..."
    cd backend
    npm install
    cd ..
    print_status "Backend setup completed ✓"
}

# Create deployment package
create_deployment_package() {
    print_status "Creating deployment package..."
    
    # Create deployment directory
    mkdir -p deploy-package
    
    # Copy backend files
    cp -r backend/* deploy-package/
    
    # Copy frontend build
    cp -r dist deploy-package/frontend
    
    # Copy deployment files
    cp aws-deployment-config.md deploy-package/
    cp deploy-aws.sh deploy-package/
    
    # Create production environment file
    cat > deploy-package/.env << EOF
NODE_ENV=production
PORT=3001
DB_HOST=\${DB_HOST}
DB_PORT=3306
DB_USER=\${DB_USER}
DB_PASSWORD=\${DB_PASSWORD}
DB_NAME=\${DB_NAME}
JWT_SECRET=\${JWT_SECRET}
FRONTEND_URL=\${FRONTEND_URL}
AWS_REGION=\${AWS_REGION}
AWS_ACCESS_KEY_ID=\${AWS_ACCESS_KEY_ID}
AWS_SECRET_ACCESS_KEY=\${AWS_SECRET_ACCESS_KEY}
S3_BUCKET_NAME=\${S3_BUCKET_NAME}
EOF
    
    print_status "Deployment package created ✓"
}

# Main deployment function
main() {
    echo "=========================================="
    echo "  Recruit Hub Admin Panel - AWS Deployment"
    echo "=========================================="
    echo ""
    
    check_dependencies
    build_frontend
    setup_backend
    create_deployment_package
    
    echo ""
    print_status "Deployment package is ready in 'deploy-package' directory"
    echo ""
    print_warning "Next steps:"
    echo "1. Set up AWS RDS MySQL database"
    echo "2. Create S3 bucket for images"
    echo "3. Launch EC2 instance"
    echo "4. Upload deploy-package to EC2"
    echo "5. Configure environment variables on EC2"
    echo "6. Start the application with PM2"
    echo ""
    print_status "See aws-deployment-config.md for detailed configuration"
}

# Run main function
main "$@"
