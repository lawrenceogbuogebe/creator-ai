# 🚀 Complete Vercel Deployment Guide for CreatorzAi

## 📋 Prerequisites

Before starting, ensure you have:
- ✅ GitHub account
- ✅ Vercel account (sign up at [vercel.com](https://vercel.com))
- ✅ MongoDB Atlas account (for production database)
- ✅ All social media API credentials ready

---

## 📦 Step 1: Prepare Your Repository

### 1.1 Push to GitHub

```bash
# Initialize git if not already done
cd /app
git init

# Add all files
git add .

# Commit
git commit -m "Initial commit - CreatorzAi complete application"

# Add your GitHub repository as remote
git remote add origin https://github.com/YOUR_USERNAME/creatorzai.git

# Push to GitHub
git push -u origin main
```

### 1.2 Repository Structure (Already Set Up)

```
creatorzai/
├── backend/
│   ├── server.py
│   ├── requirements.txt
│   ├── .env (DO NOT COMMIT - add to .gitignore)
│   └── vercel.json
├── frontend/
│   ├── src/
│   ├── public/
│   ├── package.json
│   └── .env (DO NOT COMMIT - add to .gitignore)
├── vercel.json
├── .vercelignore
└── README.md
```

---

## 🗄️ Step 2: Set Up MongoDB Atlas (Production Database)

### 2.1 Create MongoDB Atlas Cluster

1. Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Sign in or create an account
3. Click **"Build a Database"**
4. Choose **"FREE Shared"** tier (M0)
5. Select a cloud provider and region (closest to your users)
6. Name your cluster (e.g., `creatorzai-prod`)
7. Click **"Create Cluster"**

### 2.2 Configure Database Access

1. In Atlas dashboard, go to **"Database Access"**
2. Click **"Add New Database User"**
3. Choose **"Password"** authentication
4. Username: `creatorzai-user`
5. Password: Generate a strong password (save this!)
6. User Privileges: **"Read and write to any database"**
7. Click **"Add User"**

### 2.3 Configure Network Access

1. Go to **"Network Access"**
2. Click **"Add IP Address"**
3. Click **"Allow Access from Anywhere"** (for Vercel)
   - IP Address: `0.0.0.0/0`
   - Comment: "Vercel deployment"
4. Click **"Confirm"**

### 2.4 Get Connection String

1. Go to **"Database"** → Click **"Connect"**
2. Choose **"Connect your application"**
3. Driver: **Python**, Version: **3.11 or later**
4. Copy the connection string:
   ```
   mongodb+srv://creatorzai-user:<password>@creatorzai-prod.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```
5. Replace `<password>` with your actual password
6. Save this connection string for Step 4

---

## ☁️ Step 3: Deploy to Vercel

### 3.1 Import Project

1. Go to [vercel.com/new](https://vercel.com/new)
2. Click **"Import Git Repository"**
3. Select your `creatorzai` repository from GitHub
4. Click **"Import"**

### 3.2 Configure Project

**Framework Preset:** Vite (or React)
**Root Directory:** `./` (leave as root)
**Build Command:** `cd frontend && yarn build`
**Output Directory:** `frontend/build`
**Install Command:** `cd frontend && yarn install`

### 3.3 Advanced Settings (Optional)

- **Node.js Version:** 18.x
- **Function Region:** Choose closest to your users

---

## 🔐 Step 4: Configure Environment Variables

### 4.1 Add Environment Variables in Vercel

Go to your Vercel project → **Settings** → **Environment Variables**

Add each of the following variables:

#### **Backend Configuration**

```bash
# MongoDB
MONGO_URL=mongodb+srv://creatorzai-user:YOUR_PASSWORD@creatorzai-prod.xxxxx.mongodb.net/?retryWrites=true&w=majority
DB_NAME=creatorzai_db

# CORS
CORS_ORIGINS=https://creatorzai.vercel.app

# Emergent LLM (for AI features)
EMERGENT_LLM_KEY=sk-emergent-18d3621E533A1Db718

# Facebook/Instagram OAuth
FACEBOOK_APP_ID=691643767008876
FACEBOOK_APP_SECRET=8d53e73e6848fbabd0beffc750a6efc9

# X (Twitter) OAuth
TWITTER_CLIENT_ID=N2VxVFh2YXBRMGNkQkVkUlBCMWE6MTpjaQ
TWITTER_CLIENT_SECRET=E1QDaol4JHQb9Jv-0LG1v_qcyMCWggyQOcViJqLreO45sll2Ud

# YouTube OAuth
YOUTUBE_CLIENT_ID=245593397414-cg502trvvap1qpi29eucecthnsct7ivm.apps.googleusercontent.com
YOUTUBE_CLIENT_SECRET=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

# TikTok OAuth
TIKTOK_CLIENT_KEY=aw2bmof4ehswmdud
TIKTOK_CLIENT_SECRET=Lzr7dwkhBQbtAbBqgj1Xibpryl8AuQov

# WhatsApp Business API
WHATSAPP_ACCESS_TOKEN=EAAJ1C90LLmwBPw2gwMwUH2oZCMWtbtkiQqTpoqd78M2YoNApJvZC5A8msxr6RvDeOAJZCo9kiPmkWaBGQf9IDVirc7Wa24mLjE7I5CZAG4Ewd95k2LW0mosBRzHUYqFU08npkGp5NznJp4AgDjB3hJEgcSr5wXb4pGL6CJrTZAhDqnswZCSow3j690ZCB5UlkJFKCdlYT5SStdIpXNVPPbbxa9TGcVrOBH5Gz9gy2qE1UWJRkrZB52tgkiWbIb1kXtN6MSnyS1RhMz6ZCKjrxMv9U7exYnwsc1C4szsAuju4ZD
WHATSAPP_PHONE_NUMBER_ID=your_phone_number_id_here
META_WEBHOOK_VERIFY_TOKEN=CREATORZAI_META_2025_SECRET_TOKEN

# OAuth Redirect URLs (UPDATE WITH YOUR VERCEL URL)
OAUTH_REDIRECT_BASE_URL=https://creatorzai.vercel.app
FRONTEND_URL=https://creatorzai.vercel.app
```

#### **Frontend Configuration**

```bash
REACT_APP_BACKEND_URL=https://creatorzai.vercel.app
```

### 4.2 Important Notes

- ⚠️ **Replace `creatorzai.vercel.app` with your actual Vercel URL** after first deployment
- ⚠️ Make sure NO trailing slashes in URLs
- ⚠️ Set all variables for **Production, Preview, and Development** environments

---

## 🔄 Step 5: Update Social Media OAuth Redirect URIs

After your first deployment, you'll have your Vercel URL (e.g., `https://your-app.vercel.app`). 

### Update Redirect URIs in Each Platform:

#### TikTok Developer Portal
1. Go to [developers.tiktok.com](https://developers.tiktok.com/)
2. Select your app
3. **Redirect URIs:**
   ```
   https://your-app.vercel.app/api/social/callback/tiktok
   ```

#### Facebook/Instagram (Meta for Developers)
1. Go to [developers.facebook.com](https://developers.facebook.com/)
2. Select your app → Settings → Basic
3. **Valid OAuth Redirect URIs:**
   ```
   https://your-app.vercel.app/api/social/callback/facebook
   https://your-app.vercel.app/api/social/callback/instagram
   ```

#### X (Twitter) Developer Portal
1. Go to [developer.twitter.com](https://developer.twitter.com/)
2. Select your app → OAuth 2.0 Settings
3. **Callback URI:**
   ```
   https://your-app.vercel.app/api/social/callback/x
   ```

#### YouTube (Google Cloud Console)
1. Go to [console.cloud.google.com](https://console.cloud.google.com/)
2. Select your project → APIs & Services → Credentials
3. Edit OAuth 2.0 Client ID
4. **Authorized redirect URIs:**
   ```
   https://your-app.vercel.app/api/social/callback/youtube
   ```

#### WhatsApp (Meta Business Suite)
1. Go to Meta for Developers
2. Select your app → WhatsApp → Configuration
3. **Webhook URL:**
   ```
   https://your-app.vercel.app/api/social/webhook/whatsapp
   ```
4. **Verify Token:** `CREATORZAI_META_2025_SECRET_TOKEN`

---

## 🧪 Step 6: Test Your Deployment

### 6.1 Basic Health Checks

```bash
# Test backend API
curl https://your-app.vercel.app/api/health

# Test frontend
curl https://your-app.vercel.app/
```

### 6.2 Test Social Media OAuth Flows

1. Go to `https://your-app.vercel.app/auth`
2. Click each social login button:
   - ✅ TikTok
   - ✅ Instagram
   - ✅ X (Twitter)
   - ✅ Facebook
3. Complete OAuth flow
4. Verify redirect back to dashboard
5. Check if platform shows as "Connected"

### 6.3 Test AI Features

1. Upload an image in Composer
2. Click "Generate Captions"
3. Verify AI-generated captions appear
4. Test thumbnail generation

---

## 🐛 Troubleshooting

### Issue: OAuth Redirect Mismatch

**Error:** `redirect_uri_mismatch`

**Solution:**
1. Check that Vercel URL matches EXACTLY in platform developer portals
2. Ensure NO trailing slashes
3. Protocol must be `https://`
4. Update `OAUTH_REDIRECT_BASE_URL` in Vercel environment variables

### Issue: MongoDB Connection Failed

**Error:** `MongoServerError: Authentication failed`

**Solution:**
1. Verify MongoDB Atlas username and password
2. Check Network Access whitelist includes `0.0.0.0/0`
3. Ensure connection string format is correct
4. Test connection string locally first

### Issue: CORS Errors

**Error:** `Access-Control-Allow-Origin`

**Solution:**
1. Update `CORS_ORIGINS` in environment variables
2. Include your Vercel URL
3. Redeploy after updating

### Issue: Build Failures

**Solution:**
1. Check Vercel build logs
2. Ensure all dependencies are in `package.json` and `requirements.txt`
3. Verify Node.js and Python versions
4. Check for syntax errors

### Issue: Environment Variables Not Loading

**Solution:**
1. Verify all variables are added in Vercel Settings
2. Redeploy to apply changes
3. Check variable names match exactly (case-sensitive)

---

## 🔒 Security Best Practices

### Production Checklist

- [ ] All API keys stored as environment variables (never in code)
- [ ] MongoDB connection uses secure password
- [ ] Network access properly configured
- [ ] OAuth redirect URIs use HTTPS
- [ ] CORS configured to allow only your domain
- [ ] Rate limiting enabled (if applicable)
- [ ] Webhook verify tokens are strong and unique
- [ ] Regular security updates applied

### Monitoring

1. **Vercel Analytics:** Enable in project settings
2. **Error Tracking:** Consider Sentry integration
3. **Uptime Monitoring:** Use UptimeRobot or similar
4. **MongoDB Monitoring:** Use Atlas monitoring dashboard

---

## 🔄 Continuous Deployment

### Automatic Deployments

Every push to GitHub `main` branch automatically:
1. Triggers Vercel build
2. Runs tests (if configured)
3. Deploys to production
4. Updates with zero downtime

### Branch Deployments

- Pushes to other branches create preview deployments
- Preview URL: `https://creatorzai-git-branch-name.vercel.app`
- Test features before merging to main

---

## 📊 Performance Optimization

### Frontend Optimizations

```javascript
// Already implemented in your app:
- Code splitting with React.lazy()
- Image optimization
- Minified builds
- Gzip compression (automatic on Vercel)
```

### Backend Optimizations

```python
# Consider adding:
- Response caching
- Database connection pooling
- Async operations (already using FastAPI async)
- CDN for static assets
```

---

## 🆘 Support Resources

### Official Documentation
- [Vercel Docs](https://vercel.com/docs)
- [MongoDB Atlas Docs](https://docs.atlas.mongodb.com/)
- [FastAPI Deployment](https://fastapi.tiangolo.com/deployment/)
- [React Deployment](https://create-react-app.dev/docs/deployment/)

### Social Platform Docs
- [TikTok for Developers](https://developers.tiktok.com/doc/)
- [Meta for Developers](https://developers.facebook.com/docs/)
- [Twitter API](https://developer.twitter.com/en/docs)
- [YouTube API](https://developers.google.com/youtube/v3)

---

## ✅ Post-Deployment Checklist

After successful deployment:

- [ ] Test all social login flows
- [ ] Verify OAuth redirects work
- [ ] Test AI caption generation
- [ ] Test content composer
- [ ] Verify database connections
- [ ] Check WhatsApp webhook verification
- [ ] Monitor error logs for 24 hours
- [ ] Set up custom domain (optional)
- [ ] Enable Vercel Analytics
- [ ] Configure backups for MongoDB
- [ ] Document any custom configuration
- [ ] Share app with beta users for testing

---

## 🎯 Quick Reference Commands

```bash
# View Vercel logs
vercel logs

# Pull environment variables locally
vercel env pull

# Redeploy
vercel --prod

# Check deployment status
vercel inspect [deployment-url]
```

---

## 📞 Need Help?

If you encounter issues:
1. Check Vercel deployment logs
2. Review MongoDB Atlas logs
3. Test API endpoints with curl/Postman
4. Verify all environment variables
5. Check platform developer console errors

---

**Deployment Status:** Ready for Production ✅

**Last Updated:** January 2025

**Version:** 1.0.0
