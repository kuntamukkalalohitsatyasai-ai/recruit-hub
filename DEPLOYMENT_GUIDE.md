# Recruit Hub Admin Panel - AWS Deployment Guide

## Overview
This guide will help you deploy the Recruit Hub Admin Panel to AWS with the following architecture:
- **Frontend**: React app served via S3 + CloudFront
- **Backend**: Node.js API on EC2
- **Database**: MySQL on RDS
- **File Storage**: S3 bucket for images

## Prerequisites
- AWS Account with appropriate permissions
- AWS CLI installed and configured
- Node.js and npm installed locally
- Domain name (optional but recommended)

## Step 1: Set up AWS RDS Database

### 1.1 Create RDS MySQL Instance
```bash
# Using AWS CLI
aws rds create-db-instance \
    --db-instance-identifier recruit-hub-db \
    --db-instance-class db.t3.micro \
    --engine mysql \
    --master-username admin \
    --master-user-password YourSecurePassword123! \
    --allocated-storage 20 \
    --vpc-security-group-ids sg-xxxxxxxxx \
    --db-subnet-group-name your-subnet-group \
    --backup-retention-period 7 \
    --multi-az false \
    --publicly-accessible true
```

### 1.2 Configure Security Group
- Allow inbound MySQL (port 3306) from your EC2 security group
- Allow inbound MySQL from your IP for initial setup

## Step 2: Create S3 Bucket for Images

### 2.1 Create S3 Bucket
```bash
aws s3 mb s3://recruit-hub-images-$(date +%s) --region ap-south-2
```

### 2.2 Configure Bucket Policy
```json
{
    "Version": "2012-10-17",
    "Statement": [
        {
            "Sid": "PublicReadGetObject",
            "Effect": "Allow",
            "Principal": "*",
            "Action": "s3:GetObject",
            "Resource": "arn:aws:s3:::your-bucket-name/*"
        }
    ]
}
```

### 2.3 Enable CORS
```json
[
    {
        "AllowedHeaders": ["*"],
        "AllowedMethods": ["GET", "PUT", "POST", "DELETE"],
        "AllowedOrigins": ["*"],
        "ExposeHeaders": []
    }
]
```

## Step 3: Launch EC2 Instance

### 3.1 Create EC2 Instance
- **AMI**: Amazon Linux 2 or Ubuntu 20.04 LTS
- **Instance Type**: t3.small or larger
- **Storage**: 20GB minimum
- **Security Group**: Allow HTTP (80), HTTPS (443), and SSH (22)

### 3.2 Connect to EC2
```bash
ssh -i your-key.pem ec2-user@your-ec2-ip
```

### 3.3 Install Dependencies
```bash
# Update system
sudo yum update -y

# Install Node.js
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
source ~/.bashrc
nvm install 18
nvm use 18

# Install PM2
npm install -g pm2

# Install MySQL client (for database setup)
sudo yum install mysql -y
```

## Step 4: Deploy Backend

### 4.1 Upload Code to EC2
```bash
# From your local machine
scp -i your-key.pem -r deploy-package/ ec2-user@your-ec2-ip:/home/ec2-user/
```

### 4.2 Configure Environment Variables
```bash
# On EC2
cd /home/ec2-user/deploy-package
nano .env
```

Add your production environment variables:
```bash
NODE_ENV=production
PORT=3001
DB_HOST=your-rds-endpoint.amazonaws.com
DB_PORT=3306
DB_USER=admin
DB_PASSWORD=YourSecurePassword123!
DB_NAME=recruit_hub
JWT_SECRET=your-super-secure-jwt-secret
FRONTEND_URL=https://your-domain.com
AWS_REGION=ap-south-2
AWS_ACCESS_KEY_ID=your-access-key
AWS_SECRET_ACCESS_KEY=your-secret-key
S3_BUCKET_NAME=your-bucket-name
```

### 4.3 Install Dependencies and Start
```bash
npm install
npm run deploy
```

## Step 5: Deploy Frontend

### 5.1 Upload to S3
```bash
# From your local machine
aws s3 sync dist/ s3://your-frontend-bucket --delete
```

### 5.2 Configure S3 for Static Website Hosting
```bash
aws s3 website s3://your-frontend-bucket --index-document index.html --error-document index.html
```

### 5.3 Set up CloudFront Distribution (Optional but Recommended)
- Create CloudFront distribution
- Set S3 bucket as origin
- Configure custom domain and SSL certificate
- Set up caching rules

## Step 6: Configure Domain and SSL

### 6.1 Route 53 (if using custom domain)
- Create hosted zone for your domain
- Create A record pointing to CloudFront distribution
- Create CNAME record for API subdomain pointing to EC2

### 6.2 SSL Certificate
- Request SSL certificate in AWS Certificate Manager
- Validate domain ownership
- Configure CloudFront to use the certificate

## Step 7: Database Setup

### 7.1 Connect to RDS and Initialize
```bash
mysql -h your-rds-endpoint.amazonaws.com -u admin -p recruit_hub
```

### 7.2 Run Database Initialization
The backend will automatically create tables on first run, or you can run:
```bash
cd /home/ec2-user/deploy-package
node src/utils/createAdmin.js
```

## Step 8: Monitoring and Maintenance

### 8.1 Set up CloudWatch
- Monitor EC2 instance metrics
- Set up alarms for CPU, memory, and disk usage
- Monitor RDS performance

### 8.2 Log Management
```bash
# View PM2 logs
pm2 logs recruit-hub-api

# View specific log files
tail -f logs/combined.log
```

### 8.3 Backup Strategy
- Enable automated RDS backups
- Set up S3 lifecycle policies for old images
- Regular database exports

## Environment Variables Reference

### Backend (.env)
```bash
NODE_ENV=production
PORT=3001
DB_HOST=your-rds-endpoint.amazonaws.com
DB_PORT=3306
DB_USER=admin
DB_PASSWORD=your-secure-password
DB_NAME=recruit_hub
JWT_SECRET=your-jwt-secret
FRONTEND_URL=https://your-domain.com
AWS_REGION=ap-south-2
AWS_ACCESS_KEY_ID=your-access-key
AWS_SECRET_ACCESS_KEY=your-secret-key
S3_BUCKET_NAME=your-bucket-name
MAX_FILE_SIZE=10485760
ALLOWED_FILE_TYPES=image/jpeg,image/png,image/gif,image/webp
```

### Frontend (.env.production)
```bash
VITE_API_BASE_URL=https://api.your-domain.com/api
VITE_APP_NAME=Recruit Hub Admin Panel
VITE_APP_VERSION=1.0.0
VITE_NODE_ENV=production
```

## Troubleshooting

### Common Issues

1. **Database Connection Failed**
   - Check security group rules
   - Verify RDS endpoint and credentials
   - Ensure database is publicly accessible

2. **S3 Upload Failed**
   - Check AWS credentials
   - Verify bucket permissions
   - Check CORS configuration

3. **Frontend Not Loading**
   - Check S3 bucket policy
   - Verify CloudFront configuration
   - Check browser console for errors

4. **API Not Responding**
   - Check PM2 status: `pm2 status`
   - Check logs: `pm2 logs`
   - Verify security group allows HTTP/HTTPS

### Useful Commands

```bash
# Check PM2 status
pm2 status

# Restart application
pm2 restart recruit-hub-api

# View logs
pm2 logs recruit-hub-api --lines 100

# Monitor resources
pm2 monit

# Check disk space
df -h

# Check memory usage
free -h
```

## Security Best Practices

1. **Use IAM roles** instead of access keys when possible
2. **Enable MFA** for AWS console access
3. **Regular security updates** for EC2 instance
4. **Use HTTPS** for all communications
5. **Implement rate limiting** in your application
6. **Regular backups** of database and files
7. **Monitor access logs** for suspicious activity

## Cost Optimization

1. **Use appropriate instance sizes** based on traffic
2. **Enable S3 lifecycle policies** for old files
3. **Use CloudFront caching** to reduce S3 requests
4. **Monitor usage** with AWS Cost Explorer
5. **Consider Reserved Instances** for long-term usage

## Support

For issues or questions:
1. Check the logs first
2. Review AWS CloudWatch metrics
3. Check security group configurations
4. Verify environment variables
5. Test database connectivity

---

**Note**: This guide assumes basic AWS knowledge. Adjust configurations based on your specific requirements and security policies.
