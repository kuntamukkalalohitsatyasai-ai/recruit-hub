#!/bin/bash

# AWS Credentials Setup Script
# This script helps you set up AWS credentials securely

echo "=========================================="
echo "  AWS Credentials Setup"
echo "=========================================="
echo ""

echo "Choose how you want to set up your AWS credentials:"
echo ""
echo "1. Set environment variables (temporary, for this session)"
echo "2. Create AWS config files (permanent)"
echo "3. Use aws configure command"
echo ""

read -p "Enter your choice (1, 2, or 3): " choice

case $choice in
    1)
        echo ""
        echo "Setting up environment variables..."
        echo "Enter your AWS credentials:"
        read -p "AWS Access Key ID: " ACCESS_KEY
        read -s -p "AWS Secret Access Key: " SECRET_KEY
        echo ""
        read -p "AWS Region (default: us-east-1): " REGION
        REGION=${REGION:-us-east-1}
        
        export AWS_ACCESS_KEY_ID=$ACCESS_KEY
        export AWS_SECRET_ACCESS_KEY=$SECRET_KEY
        export AWS_DEFAULT_REGION=$REGION
        
        echo ""
        echo "Testing credentials..."
        if aws sts get-caller-identity &> /dev/null; then
            AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
            echo "✅ AWS credentials are valid!"
            echo "Account ID: $AWS_ACCOUNT_ID"
            echo "Region: $REGION"
            echo ""
            echo "🚀 Ready to deploy! Run:"
            echo "./quick-deploy.sh"
        else
            echo "❌ AWS credentials are invalid. Please check and try again."
        fi
        ;;
    2)
        echo ""
        echo "Creating AWS config files..."
        mkdir -p ~/.aws
        
        echo "Enter your AWS credentials:"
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
            echo "✅ AWS credentials are valid!"
            echo "Account ID: $AWS_ACCOUNT_ID"
            echo "Region: $REGION"
            echo ""
            echo "🚀 Ready to deploy! Run:"
            echo "./quick-deploy.sh"
        else
            echo "❌ AWS credentials are invalid. Please check and try again."
        fi
        ;;
    3)
        echo ""
        echo "Running aws configure..."
        echo "This will prompt you to enter your credentials interactively."
        aws configure
        echo ""
        echo "Testing credentials..."
        if aws sts get-caller-identity &> /dev/null; then
            AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
            echo "✅ AWS credentials are valid!"
            echo "Account ID: $AWS_ACCOUNT_ID"
            echo ""
            echo "🚀 Ready to deploy! Run:"
            echo "./quick-deploy.sh"
        else
            echo "❌ AWS credentials are invalid. Please check and try again."
        fi
        ;;
    *)
        echo "Invalid choice. Please run the script again and choose 1, 2, or 3."
        ;;
esac
