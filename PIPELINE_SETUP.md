# 🚀 CI/CD Pipeline Setup Guide

## Overview
This repository now includes automated CI/CD pipelines for deploying your Recruit Hub application to AWS.

## 📋 Pipeline Features

### 1. **Frontend Deployment** (`.github/workflows/deploy.yml`)
- ✅ Automatically builds React app
- ✅ Deploys to S3 static website hosting
- ✅ Configures S3 bucket policies
- ✅ Updates on every push to main/master

### 2. **Backend Deployment** (`.github/workflows/backend-deploy.yml`)
- ✅ Deploys Node.js backend to EC2
- ✅ Installs dependencies and PM2
- ✅ Configures environment variables
- ✅ Restarts application services

### 3. **Full Stack Deployment** (`.github/workflows/full-deploy.yml`)
- ✅ Deploys both frontend and backend
- ✅ Links frontend to backend API
- ✅ Provides deployment summary

## 🔧 Required GitHub Secrets

Add these secrets to your GitHub repository:

### AWS Credentials
```
AWS_ACCESS_KEY_ID=your-access-key
AWS_SECRET_ACCESS_KEY=your-secret-key
AWS_REGION=ap-south-2
```

### S3 Configuration
```
S3_BUCKET_NAME=recruit-hub-frontend
```

### EC2 Configuration (for backend)
```
EC2_INSTANCE_ID=i-1234567890abcdef0
EC2_SSH_KEY=your-private-key-content
```

### Application Configuration
```
API_BASE_URL=http://your-api-domain.com/api
FRONTEND_URL=http://your-frontend-domain.com
JWT_SECRET=your-jwt-secret-key
```

## 🚀 How to Use

### 1. **Setup GitHub Repository**
```bash
# Initialize git repository
git init
git add .
git commit -m "Initial commit with CI/CD pipelines"

# Add remote repository
git remote add origin https://github.com/yourusername/recruit-hub.git
git push -u origin main
```

### 2. **Configure Secrets**
1. Go to your GitHub repository
2. Click **Settings** → **Secrets and variables** → **Actions**
3. Add all required secrets listed above

### 3. **Deploy**
- **Automatic**: Push to `main` or `master` branch
- **Manual**: Go to **Actions** tab → **Full Stack Deployment** → **Run workflow**

## 📊 Pipeline Workflow

```mermaid
graph TD
    A[Push to main] --> B[Checkout Code]
    B --> C[Install Dependencies]
    C --> D[Build Frontend]
    D --> E[Deploy to S3]
    E --> F[Deploy Backend to EC2]
    F --> G[Update Environment]
    G --> H[Restart Services]
    H --> I[Deployment Complete]
```

## 🔍 Monitoring Deployments

### Check Deployment Status
1. Go to **Actions** tab in your GitHub repository
2. View workflow runs and logs
3. Check deployment URLs in the summary

### Health Checks
- **Frontend**: `http://your-bucket.s3-website.region.amazonaws.com`
- **Backend**: `http://your-ec2-ip:3001/api/health`

## 🛠️ Customization

### Environment Variables
Update the workflow files to modify:
- Node.js version
- Build commands
- Deployment regions
- Environment variables

### Deployment Triggers
Modify the `on:` section to change when pipelines run:
```yaml
on:
  push:
    branches: [ main, develop ]
  schedule:
    - cron: '0 2 * * *'  # Daily at 2 AM
```

## 🚨 Troubleshooting

### Common Issues

1. **S3 Bucket Already Exists**
   - Change `S3_BUCKET_NAME` secret to a unique name

2. **EC2 Connection Failed**
   - Verify `EC2_INSTANCE_ID` and `EC2_SSH_KEY` secrets
   - Check EC2 security group allows SSH (port 22)

3. **Build Failures**
   - Check Node.js version compatibility
   - Verify all dependencies are in package.json

4. **Permission Errors**
   - Ensure AWS credentials have required permissions:
     - S3: Full access
     - EC2: Describe instances
     - IAM: Pass roles

### Debug Steps
1. Check GitHub Actions logs
2. Verify all secrets are set correctly
3. Test AWS credentials locally
4. Check EC2 instance status

## 📈 Benefits

- ✅ **Automated Deployments**: No manual intervention needed
- ✅ **Consistent Environment**: Same deployment process every time
- ✅ **Rollback Capability**: Easy to revert to previous versions
- ✅ **Monitoring**: Built-in deployment status tracking
- ✅ **Scalability**: Easy to add more environments (staging, production)

## 🎯 Next Steps

1. **Set up monitoring** with AWS CloudWatch
2. **Add database migrations** to the pipeline
3. **Implement blue-green deployments** for zero downtime
4. **Add automated testing** before deployment
5. **Set up notifications** for deployment status

---

**🎉 Your CI/CD pipeline is ready! Push your code and watch the magic happen!**
