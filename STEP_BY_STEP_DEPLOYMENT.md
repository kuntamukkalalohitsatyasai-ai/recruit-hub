# 📹 Step-by-Step AWS Deployment Guide

## 🎬 Video-Style Instructions

### Scene 1: Prerequisites Check (2 minutes)

**What you need:**
- AWS Account with billing enabled
- Terminal/Command Prompt access
- Your AWS credentials ready

**Action:**
```bash
# Check if you have Node.js
node --version

# Check if you have npm
npm --version

# If not installed, install Node.js from nodejs.org
```

### Scene 2: AWS CLI Installation (3 minutes)

**macOS:**
```bash
# Install Homebrew (if not already installed)
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# Install AWS CLI
brew install awscli

# Verify installation
aws --version
```

**Linux:**
```bash
# Download AWS CLI
curl "https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip" -o "awscliv2.zip"
unzip awscliv2.zip
sudo ./aws/install

# Verify installation
aws --version
```

**Windows:**
1. Download from [AWS CLI Downloads](https://aws.amazon.com/cli/)
2. Run the installer
3. Open Command Prompt: `aws --version`

### Scene 3: AWS Credentials Setup (5 minutes)

**Step 1: Get Your AWS Credentials**
1. Go to [AWS Console](https://aws.amazon.com/console/)
2. Sign in to your account
3. Click your username (top right corner)
4. Click **"Security credentials"**
5. Scroll down to **"Access keys"** section
6. Click **"Create access key"**
7. Choose **"Command Line Interface (CLI)"**
8. Click **"Create access key"**
9. **IMPORTANT**: Copy both Access Key ID and Secret Access Key
10. Download the CSV file (backup)

**Step 2: Configure AWS CLI**
```bash
aws configure
```

**Enter when prompted:**
- AWS Access Key ID: `[paste your access key]`
- AWS Secret Access Key: `[paste your secret key]`
- Default region name: `us-east-1`
- Default output format: `json`

**Step 3: Test Configuration**
```bash
aws sts get-caller-identity
```
*You should see your AWS account ID*

### Scene 4: Application Deployment (10 minutes)

**Step 1: Navigate to Project Directory**
```bash
cd /Users/thisislohit/Downloads/recruit-hub-panel-main
```

**Step 2: Make Scripts Executable**
```bash
chmod +x deploy-now.sh
chmod +x quick-setup.sh
```

**Step 3: Run Deployment**
```bash
./deploy-now.sh
```

**What happens during deployment:**
1. ✅ Creates S3 buckets for deployment and images
2. ✅ Launches EC2 instance (t3.small)
3. ✅ Creates security groups
4. ✅ Generates SSH key pair
5. ✅ Uploads deployment package to S3
6. ✅ Connects to EC2 and installs dependencies
7. ✅ Deploys backend API
8. ✅ Deploys frontend to S3
9. ✅ Configures everything for production

**Expected output:**
```
==========================================
  🚀 Recruit Hub Admin Panel Deployment
==========================================

[INFO] AWS CLI is installed ✓
[INFO] AWS credentials configured ✓ (Account: 123456789, Region: us-east-1)
[INFO] Creating S3 buckets...
[INFO] S3 buckets created ✓
[INFO] Creating security groups...
[INFO] Security groups created ✓
[INFO] Creating key pair...
[INFO] Key pair created ✓
[INFO] Getting latest AMI...
[INFO] Launching EC2 instance...
[INFO] EC2 instance launching: i-1234567890abcdef0
[WARNING] Waiting for instance to be running...
[INFO] EC2 instance is running at: 54.123.45.67
[INFO] Uploading deployment package...
[INFO] Deploying to EC2...
[INFO] Deploying frontend to S3...
[INFO] 🎉 Deployment completed successfully!

Your Recruit Hub Admin Panel is now live:
  🌐 Frontend: http://recruit-hub-deploy-1234567890.s3-website-us-east-1.amazonaws.com
  🔗 API: http://54.123.45.67:3001/api
  ❤️  Health Check: http://54.123.45.67:3001/api/health

Important information:
  🔑 Default admin login: admin@recruithub.com / admin123
  🖥️  SSH access: ssh -i recruit-hub-key.pem ec2-user@54.123.45.67
  💾 Keep the recruit-hub-key.pem file safe
  💰 Monitor costs in AWS Console
```

### Scene 5: Access Your Admin Panel (2 minutes)

**Step 1: Open Your Browser**
- Copy the Frontend URL from the deployment output
- Paste it in your browser
- You should see the Recruit Hub Admin Panel login page

**Step 2: Login**
- Email: `admin@recruithub.com`
- Password: `admin123`
- Click **"Sign In"**

**Step 3: Change Default Password**
1. Click on your profile (top right)
2. Go to **"Settings"** or **"Profile"**
3. Change the password to something secure
4. Save changes

### Scene 6: Test Your Application (5 minutes)

**Test 1: Dashboard**
- Verify you can see the dashboard
- Check if statistics are loading
- Navigate through different sections

**Test 2: Job Management**
1. Go to **"Jobs"** section
2. Click **"Add New Job"**
3. Fill in job details
4. Upload an image
5. Save the job
6. Verify it appears in the jobs list

**Test 3: User Management**
1. Go to **"Users"** section
2. View existing users
3. Test user creation (if available)

**Test 4: Analytics**
1. Go to **"Analytics"** section
2. Check if charts are loading
3. Verify data is being displayed

### Scene 7: Server Management (3 minutes)

**SSH Access:**
```bash
# Connect to your server
ssh -i recruit-hub-key.pem ec2-user@YOUR_EC2_IP

# Check application status
pm2 status

# View application logs
pm2 logs

# Monitor system resources
pm2 monit

# Restart application if needed
pm2 restart recruit-hub-api
```

**Application Health Check:**
```bash
# Check if API is responding
curl http://YOUR_EC2_IP:3001/api/health

# Expected response:
# {"status":"OK","message":"Recruit Hub API is running","timestamp":"2024-01-15T10:30:00.000Z"}
```

### Scene 8: Cost Management (2 minutes)

**Check AWS Costs:**
1. Go to [AWS Console](https://aws.amazon.com/console/)
2. Navigate to **"Billing & Cost Management"**
3. Click **"Cost Explorer"**
4. Monitor your daily/monthly costs

**Set Up Billing Alerts:**
1. Go to **"Budgets"** in Billing section
2. Click **"Create budget"**
3. Set budget amount (e.g., $50/month)
4. Configure alerts for 80% and 100% usage

**Stop Instance When Not Needed:**
1. Go to **EC2** in AWS Console
2. Select your instance
3. Click **"Instance State"** → **"Stop"**
4. To restart: **"Instance State"** → **"Start"**

## 🎯 Success Checklist

- [ ] AWS CLI installed and working
- [ ] AWS credentials configured
- [ ] Deployment script completed successfully
- [ ] Admin panel accessible via browser
- [ ] Can login with default credentials
- [ ] Changed default password
- [ ] Tested job creation and management
- [ ] Verified image upload works
- [ ] Checked analytics dashboard
- [ ] Set up billing alerts
- [ ] Know how to SSH to server
- [ ] Understand how to restart application

## 🚨 Troubleshooting Common Issues

### Issue 1: "Unable to locate credentials"
**Solution:**
```bash
aws configure
# Re-enter your credentials
```

### Issue 2: "Permission denied" errors
**Solution:**
- Check your AWS IAM permissions
- Ensure you have EC2, S3, and VPC access

### Issue 3: EC2 instance not starting
**Solution:**
- Check AWS region availability
- Verify security group configuration
- Check if you've reached EC2 limits

### Issue 4: Application not loading
**Solution:**
```bash
# SSH to server and check status
ssh -i recruit-hub-key.pem ec2-user@YOUR_EC2_IP
pm2 status
pm2 logs
pm2 restart recruit-hub-api
```

### Issue 5: High AWS costs
**Solution:**
- Stop EC2 instance when not in use
- Use t3.micro instead of t3.small for development
- Set up billing alerts
- Monitor usage in AWS Console

## 🎉 Congratulations!

You've successfully deployed your Recruit Hub Admin Panel to AWS! 

**What you've accomplished:**
- ✅ Built a production-ready admin panel
- ✅ Deployed to AWS cloud infrastructure
- ✅ Set up automated deployment process
- ✅ Configured security and monitoring
- ✅ Created a scalable job management system

**Your admin panel is now live and ready for production use!** 🚀
