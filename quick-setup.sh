#!/bin/bash

# Quick AWS Setup and Deployment
# This script helps you set up AWS credentials and deploy immediately

echo "=========================================="
echo "  🚀 Quick AWS Setup & Deployment"
echo "=========================================="
echo ""

echo "To deploy your admin panel, you need to set up AWS credentials."
echo ""

echo "Please choose your preferred method:"
echo ""
echo "1. I'll set environment variables manually"
echo "2. I'll use aws configure command"
echo "3. I'll create config files manually"
echo ""

read -p "Enter your choice (1, 2, or 3): " choice

case $choice in
    1)
        echo ""
        echo "Please run these commands in your terminal:"
        echo ""
        echo "export AWS_ACCESS_KEY_ID=your-access-key-here"
        echo "export AWS_SECRET_ACCESS_KEY=your-secret-key-here"
        echo "export AWS_DEFAULT_REGION=us-east-1"
        echo ""
        echo "Then run: ./deploy-now.sh"
        ;;
    2)
        echo ""
        echo "Running aws configure..."
        echo "Please enter your credentials when prompted:"
        aws configure
        echo ""
        echo "Testing credentials..."
        if aws sts get-caller-identity &> /dev/null; then
            echo "✅ AWS credentials configured successfully!"
            echo ""
            echo "🚀 Starting deployment..."
            ./deploy-now.sh
        else
            echo "❌ AWS credentials are invalid. Please try again."
        fi
        ;;
    3)
        echo ""
        echo "Creating AWS config files..."
        echo "Please enter your AWS credentials:"
        read -p "AWS Access Key ID: " ACCESS_KEY
        read -s -p "AWS Secret Access Key: " SECRET_KEY
        echo ""
        read -p "AWS Region (default: us-east-1): " REGION
        REGION=${REGION:-us-east-1}
        
        # Create credentials file
        cat > ~/.aws/credentials << EOF
[default]
aws_access_key_id = $ACCESS_KEY
aws_secret_access_key = $SECRET_KEY
EOF
        
        # Create config file
        cat > ~/.aws/config << EOF
[default]
region = $REGION
output = json
EOF
        
        echo ""
        echo "Testing credentials..."
        if aws sts get-caller-identity &> /dev/null; then
            AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
            echo "✅ AWS credentials configured successfully!"
            echo "Account ID: $AWS_ACCOUNT_ID"
            echo "Region: $REGION"
            echo ""
            echo "🚀 Starting deployment..."
            ./deploy-now.sh
        else
            echo "❌ AWS credentials are invalid. Please check and try again."
        fi
        ;;
    *)
        echo "Invalid choice. Please run the script again and choose 1, 2, or 3."
        ;;
esac
