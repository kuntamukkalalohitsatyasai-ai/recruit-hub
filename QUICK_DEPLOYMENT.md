# ⚡ Quick Deployment Guide - Recruit Hub Admin Panel

## 🚀 5-Minute Deployment

### Step 1: Install AWS CLI
```bash
# macOS
brew install awscli

# Linux
curl "https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip" -o "awscliv2.zip"
unzip awscliv2.zip
sudo ./aws/install
```

### Step 2: Configure AWS Credentials
```bash
aws configure
```
Enter your:
- AWS Access Key ID
- AWS Secret Access Key  
- Default region: `us-east-1`
- Default output: `json`

### Step 3: Deploy Your Application
```bash
./deploy-now.sh
```

### Step 4: Access Your Admin Panel
- **URL**: Provided after deployment
- **Login**: admin@recruithub.com / admin123
- **Change password**: Immediately after first login

## 🔧 Getting AWS Credentials

1. Go to [AWS Console](https://aws.amazon.com/console/)
2. Click username → **Security credentials**
3. **Access keys** → **Create access key**
4. Choose **Command Line Interface (CLI)**
5. Copy your credentials

## 📱 What You'll Get

- ✅ **Admin Panel** - Complete job management system
- ✅ **API Backend** - RESTful API with authentication
- ✅ **Image Upload** - S3 integration for file storage
- ✅ **User Management** - Admin and user accounts
- ✅ **Analytics Dashboard** - Usage statistics and insights
- ✅ **Responsive Design** - Works on all devices

## 💰 Cost Estimate
- **Monthly**: ~$20-35
- **EC2**: t3.small instance
- **S3**: Storage for images and deployment
- **Free Tier**: First 12 months may have free usage

## 🛠️ Troubleshooting

### AWS Credentials Issues
```bash
# Check credentials
aws sts get-caller-identity

# Reconfigure if needed
aws configure
```

### Application Issues
```bash
# SSH to your server
ssh -i recruit-hub-key.pem ec2-user@YOUR_EC2_IP

# Check application status
pm2 status

# View logs
pm2 logs

# Restart if needed
pm2 restart recruit-hub-api
```

### Common Solutions
- **Permission denied**: Check AWS IAM permissions
- **Instance not starting**: Verify security groups
- **App not loading**: Check EC2 status and logs
- **High costs**: Stop EC2 instance when not needed

## 📞 Support

### Quick Commands
```bash
# Check deployment status
aws ec2 describe-instances

# List S3 buckets
aws s3 ls

# Check application health
curl http://YOUR_EC2_IP:3001/api/health
```

### Emergency Stop
1. Go to AWS Console → EC2
2. Select your instance
3. Click **Instance State** → **Stop**

### Emergency Restart
```bash
# SSH to server
ssh -i recruit-hub-key.pem ec2-user@YOUR_EC2_IP

# Restart application
pm2 restart all
```

## 🎯 Success Checklist

- [ ] AWS CLI installed and configured
- [ ] Deployment script completed successfully
- [ ] Admin panel accessible via URL
- [ ] Can login with default credentials
- [ ] Changed default password
- [ ] Tested job creation/management
- [ ] Verified image upload works
- [ ] Set up billing alerts (optional)

## 🚀 You're Ready!

Your Recruit Hub Admin Panel is now live on AWS with:
- Complete job management system
- User authentication
- Image upload capabilities
- Analytics dashboard
- Responsive design
- Production-ready infrastructure

**Deployment time: ~15 minutes** ⏱️
