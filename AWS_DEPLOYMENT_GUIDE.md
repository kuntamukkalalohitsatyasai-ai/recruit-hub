# 🚀 AWS Deployment Guide - Recruit Hub Admin Panel

## 📋 Table of Contents
1. [Prerequisites](#prerequisites)
2. [AWS Account Setup](#aws-account-setup)
3. [AWS CLI Installation](#aws-cli-installation)
4. [AWS Credentials Configuration](#aws-credentials-configuration)
5. [Deployment Process](#deployment-process)
6. [Post-Deployment](#post-deployment)
7. [Troubleshooting](#troubleshooting)
8. [Cost Management](#cost-management)

## Prerequisites

### Required Software
- **macOS/Linux/Windows** with terminal access
- **Node.js** (v18 or higher)
- **npm** (comes with Node.js)
- **Git** (for version control)

### AWS Account Requirements
- **AWS Account** with billing enabled
- **Administrator access** or permissions for:
  - EC2 (Elastic Compute Cloud)
  - S3 (Simple Storage Service)
  - IAM (Identity and Access Management)
  - VPC (Virtual Private Cloud)

## AWS Account Setup

### 1. Create AWS Account
1. Go to [AWS Console](https://aws.amazon.com/console/)
2. Click **"Create an AWS Account"**
3. Follow the registration process
4. **Important**: Add a payment method (required for account activation)

### 2. Enable Required Services
1. Sign in to AWS Console
2. Navigate to **Services** and enable:
   - **EC2** (Elastic Compute Cloud)
   - **S3** (Simple Storage Service)
   - **RDS** (Relational Database Service)
   - **IAM** (Identity and Access Management)

## AWS CLI Installation

### macOS (using Homebrew)
```bash
# Install Homebrew (if not already installed)
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# Install AWS CLI
brew install awscli

# Verify installation
aws --version
```

### Linux (Ubuntu/Debian)
```bash
# Download and install AWS CLI
curl "https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip" -o "awscliv2.zip"
unzip awscliv2.zip
sudo ./aws/install

# Verify installation
aws --version
```

### Windows
1. Download AWS CLI installer from [AWS CLI Downloads](https://aws.amazon.com/cli/)
2. Run the installer
3. Open Command Prompt and verify:
```cmd
aws --version
```

## AWS Credentials Configuration

### Method 1: Interactive Configuration (Recommended)
```bash
aws configure
```

You'll be prompted to enter:
- **AWS Access Key ID**: Your access key
- **AWS Secret Access Key**: Your secret key
- **Default region name**: `us-east-1` (or your preferred region)
- **Default output format**: `json`

### Method 2: Environment Variables
```bash
export AWS_ACCESS_KEY_ID=your-access-key-here
export AWS_SECRET_ACCESS_KEY=your-secret-key-here
export AWS_DEFAULT_REGION=us-east-1
```

### Method 3: Configuration Files
Create `~/.aws/credentials`:
```ini
[default]
aws_access_key_id = your-access-key-here
aws_secret_access_key = your-secret-key-here
```

Create `~/.aws/config`:
```ini
[default]
region = us-east-1
output = json
```

### Getting AWS Credentials
1. Go to [AWS Console](https://aws.amazon.com/console/)
2. Click your username (top right) → **Security credentials**
3. Scroll to **Access keys** section
4. Click **Create access key**
5. Choose **Command Line Interface (CLI)**
6. Download or copy the credentials

## Deployment Process

### Step 1: Verify Prerequisites
```bash
# Check if AWS CLI is installed
aws --version

# Check if credentials are configured
aws sts get-caller-identity
```

### Step 2: Run Deployment Script
```bash
# Make deployment script executable
chmod +x deploy-now.sh

# Run deployment
./deploy-now.sh
```

### Step 3: Monitor Deployment
The deployment script will:
1. ✅ Create S3 buckets for deployment and images
2. ✅ Launch EC2 instance (t3.small)
3. ✅ Create security groups
4. ✅ Generate SSH key pair
5. ✅ Deploy backend API
6. ✅ Deploy frontend to S3
7. ✅ Configure everything for production

### Step 4: Get Your URLs
After successful deployment, you'll receive:
- **Frontend URL**: Your admin panel interface
- **API URL**: Backend API endpoints
- **SSH Access**: EC2 instance details

## Post-Deployment

### Access Your Admin Panel
1. **Open your browser** and go to the Frontend URL
2. **Login with default credentials**:
   - Email: `admin@recruithub.com`
   - Password: `admin123`
3. **Change default password** immediately after first login

### SSH Access to Server
```bash
# Connect to your EC2 instance
ssh -i recruit-hub-key.pem ec2-user@YOUR_EC2_IP

# Check application status
pm2 status

# View logs
pm2 logs

# Restart application if needed
pm2 restart recruit-hub-api
```

### Database Management
The deployment includes a local MySQL database. For production, consider:
1. **AWS RDS** for managed database
2. **Database backups** and monitoring
3. **Connection pooling** for better performance

## Troubleshooting

### Common Issues

#### 1. AWS Credentials Not Found
```bash
# Check if credentials are set
aws configure list

# Reconfigure if needed
aws configure
```

#### 2. Permission Denied Errors
- Ensure your AWS user has necessary permissions
- Check IAM policies for EC2, S3, and VPC access

#### 3. EC2 Instance Not Starting
- Check security group rules
- Verify key pair permissions
- Check AWS region availability

#### 4. Application Not Loading
- Check EC2 instance status
- Verify security group allows HTTP/HTTPS
- Check application logs: `pm2 logs`

#### 5. S3 Upload Failures
- Verify S3 bucket permissions
- Check CORS configuration
- Ensure AWS credentials have S3 access

### Useful Commands

#### Check AWS Resources
```bash
# List EC2 instances
aws ec2 describe-instances

# List S3 buckets
aws s3 ls

# Check security groups
aws ec2 describe-security-groups
```

#### Application Management
```bash
# SSH into EC2
ssh -i recruit-hub-key.pem ec2-user@YOUR_EC2_IP

# Check PM2 status
pm2 status

# View application logs
pm2 logs recruit-hub-api

# Restart application
pm2 restart recruit-hub-api

# Monitor resources
pm2 monit
```

## Cost Management

### Estimated Monthly Costs
- **EC2 (t3.small)**: ~$15-20/month
- **S3 Storage**: ~$1-5/month
- **Data Transfer**: ~$5-10/month
- **Total**: ~$20-35/month

### Cost Optimization Tips
1. **Use t3.micro** for development (cheaper)
2. **Enable S3 lifecycle policies** for old files
3. **Monitor usage** with AWS Cost Explorer
4. **Set up billing alerts**
5. **Stop EC2 instance** when not in use

### Setting Up Billing Alerts
1. Go to AWS Console → **Billing & Cost Management**
2. Click **Budgets** → **Create budget**
3. Set budget amount (e.g., $50/month)
4. Configure alerts for 80% and 100% usage

## Security Best Practices

### 1. Change Default Credentials
- Update admin password immediately
- Use strong, unique passwords
- Enable two-factor authentication if possible

### 2. Network Security
- Review security group rules
- Use HTTPS in production
- Implement rate limiting
- Regular security updates

### 3. Data Protection
- Enable S3 encryption
- Regular database backups
- Monitor access logs
- Implement data retention policies

## Monitoring and Maintenance

### Application Monitoring
```bash
# Check application health
curl http://YOUR_EC2_IP:3001/api/health

# Monitor system resources
pm2 monit

# View detailed logs
pm2 logs --lines 100
```

### AWS CloudWatch
1. Go to AWS Console → **CloudWatch**
2. Monitor EC2 metrics (CPU, Memory, Disk)
3. Set up alarms for high usage
4. Configure log groups for application logs

### Regular Maintenance
- **Weekly**: Check application logs
- **Monthly**: Review AWS costs
- **Quarterly**: Update dependencies
- **Annually**: Security audit

## Support and Resources

### AWS Documentation
- [AWS EC2 Documentation](https://docs.aws.amazon.com/ec2/)
- [AWS S3 Documentation](https://docs.aws.amazon.com/s3/)
- [AWS CLI Documentation](https://docs.aws.amazon.com/cli/)

### Application Support
- Check application logs: `pm2 logs`
- Monitor system resources: `pm2 monit`
- Restart services: `pm2 restart all`

### Emergency Procedures
1. **Application Down**: SSH to EC2 and run `pm2 restart all`
2. **High Costs**: Stop EC2 instance in AWS Console
3. **Security Issues**: Review security groups and access logs

---

## 🎯 Quick Start Summary

1. **Install AWS CLI**: `brew install awscli`
2. **Configure credentials**: `aws configure`
3. **Deploy application**: `./deploy-now.sh`
4. **Access admin panel**: Use provided URL
5. **Login**: admin@recruithub.com / admin123
6. **Change password**: Immediately after first login

**Your Recruit Hub Admin Panel will be live on AWS in about 15 minutes!** 🚀
