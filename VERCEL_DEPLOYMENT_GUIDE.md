# Vercel Deployment Guide for CreatorzAi

## 🚀 Your Production URL
**https://www.creatorzai.vercel.app**

---

## 📋 Callback URLs for Facebook/Instagram

### Add these to Facebook Developer Console:

```
https://www.creatorzai.vercel.app/api/social/callback/instagram
https://www.creatorzai.vercel.app/api/social/callback/facebook
```

### Steps to Add:
1. Go to: https://developers.facebook.com/apps/691643767008876/
2. **Instagram Settings** → Valid OAuth Redirect URIs:
   ```
   https://www.creatorzai.vercel.app/api/social/callback/instagram
   ```
3. **Facebook Login Settings** → Valid OAuth Redirect URIs:
   ```
   https://www.creatorzai.vercel.app/api/social/callback/facebook
   ```
4. **Settings → Basic → App Domains**:
   ```
   www.creatorzai.vercel.app
   ```

---

## 📝 Legal Pages URLs

### For Facebook App Setup:

**Terms of Service URL:**
```
https://www.creatorzai.vercel.app/terms
```

**Privacy Policy URL:**
```
https://www.creatorzai.vercel.app/privacy
```

### Add these in Facebook Developer Console:
1. Go to **Settings → Basic**
2. **Privacy Policy URL**: `https://www.creatorzai.vercel.app/privacy`
3. **Terms of Service URL**: `https://www.creatorzai.vercel.app/terms`
4. Click **Save Changes**

---

## 🛠️ Step-by-Step Deployment

### 1. Install Vercel CLI

```bash
npm install -g vercel
```

### 2. Login to Vercel

```bash
vercel login
```

### 3. Deploy from Project Root

```bash
cd /app
vercel deploy
```

Follow the prompts:
- **Set up and deploy?** Yes
- **Which scope?** Your personal account
- **Link to existing project?** No
- **Project name?** creatorzai
- **In which directory is your code?** `./`

### 4. Configure Environment Variables

In Vercel Dashboard → Your Project → Settings → Environment Variables:

```env
# MongoDB
MONGO_URL=your_mongodb_connection_string
DB_NAME=creatorzai_db

# API Keys
EMERGENT_LLM_KEY=sk-emergent-18d3621E533A1Db718
FACEBOOK_APP_ID=691643767008876
FACEBOOK_APP_SECRET=8d53e73e6848fbabd0beffc750a6efc9

# OAuth URLs
OAUTH_REDIRECT_BASE_URL=https://www.creatorzai.vercel.app
FRONTEND_URL=https://www.creatorzai.vercel.app

# CORS
CORS_ORIGINS=https://www.creatorzai.vercel.app
```

**Add X (Twitter) credentials when provided**:
```env
TWITTER_CLIENT_ID=your_twitter_client_id
TWITTER_CLIENT_SECRET=your_twitter_client_secret
```

### 5. Deploy to Production

```bash
vercel --prod
```

Your app will be live at: **https://www.creatorzai.vercel.app**

---

## 🔧 Vercel Configuration

### Create `vercel.json` in Project Root

```json
{
  "version": 2,
  "builds": [
    {
      "src": "backend/server.py",
      "use": "@vercel/python"
    },
    {
      "src": "frontend/package.json",
      "use": "@vercel/static-build",
      "config": {
        "distDir": "build"
      }
    }
  ],
  "routes": [
    {
      "src": "/api/(.*)",
      "dest": "backend/server.py"
    },
    {
      "src": "/(.*)",
      "dest": "frontend/$1"
    }
  ]
}
```

---

## 🗄️ MongoDB Setup for Production

### Option 1: MongoDB Atlas (Recommended)

1. Go to: https://www.mongodb.com/cloud/atlas
2. Create a free cluster
3. **Whitelist IP**: Add `0.0.0.0/0` (allow from anywhere)
4. Create database user
5. Get connection string:
   ```
   mongodb+srv://username:password@cluster.mongodb.net/creatorzai_db
   ```
6. Add to Vercel Environment Variables as `MONGO_URL`

### Option 2: Self-Hosted MongoDB

Use your own MongoDB server and add connection string to Vercel.

---

## ✅ Post-Deployment Checklist

### Facebook/Instagram:
- [ ] Add callback URLs to Facebook Developer Console
- [ ] Add Terms of Service URL
- [ ] Add Privacy Policy URL
- [ ] Update App Domains
- [ ] Test Instagram OAuth
- [ ] Test Facebook OAuth

### X (Twitter):
- [ ] Add X API credentials to Vercel env vars
- [ ] Add callback URL: `https://www.creatorzai.vercel.app/api/social/callback/x`
- [ ] Test X OAuth

### General:
- [ ] Environment variables set in Vercel
- [ ] MongoDB connection working
- [ ] Test image upload
- [ ] Test AI caption generation
- [ ] Test AI thumbnail generation
- [ ] Test posting to platforms
- [ ] Test scheduling
- [ ] Check all pages load (Landing, Dashboard, Composer, etc.)
- [ ] Test Terms and Privacy pages
- [ ] Verify all links work

---

## 🔐 Security Checklist

- [ ] All secrets in environment variables (not in code)
- [ ] HTTPS enabled (automatic on Vercel)
- [ ] CORS configured properly
- [ ] MongoDB connection string secured
- [ ] API keys not exposed in frontend
- [ ] Social media tokens encrypted in database

---

## 📊 Monitoring

### Vercel Dashboard
- View deployment logs
- Monitor function invocations
- Check error rates
- View analytics

### Add Monitoring Tools (Optional)
- **Sentry** for error tracking
- **LogRocket** for session replay
- **Google Analytics** for user analytics
- **Datadog** for performance monitoring

---

## 🔄 Update Workflow

### When You Make Changes:

```bash
# 1. Make changes locally
# 2. Test locally
# 3. Deploy to Vercel

vercel --prod

# Or push to GitHub (if connected to auto-deploy)
git push origin main
```

---

## 🌐 Custom Domain (Optional)

### To use `creatorzai.com` instead of `creatorzai.vercel.app`:

1. **Buy domain** from GoDaddy, Namecheap, etc.
2. **In Vercel Dashboard**:
   - Go to Project → Settings → Domains
   - Add custom domain: `creatorzai.com`
   - Add www subdomain: `www.creatorzai.com`
3. **Update DNS records** at your domain provider:
   ```
   Type: A
   Name: @
   Value: 76.76.21.21

   Type: CNAME
   Name: www
   Value: cname.vercel-dns.com
   ```
4. **Update all URLs** to use new domain:
   - Callback URLs in Facebook
   - Environment variables in Vercel
   - Backend .env file

---

## 🆘 Troubleshooting

### Issue: "Build Failed"
**Solution**: Check build logs in Vercel dashboard, ensure all dependencies are in package.json/requirements.txt

### Issue: "Environment Variable Not Found"
**Solution**: Add to Vercel → Settings → Environment Variables, then redeploy

### Issue: "MongoDB Connection Failed"
**Solution**: Check MONGO_URL format, ensure IP is whitelisted in MongoDB Atlas

### Issue: "OAuth Callback Error"
**Solution**: Verify callback URLs exactly match in Facebook Developer Console

### Issue: "CORS Error"
**Solution**: Add frontend URL to CORS_ORIGINS in backend environment variables

---

## 📞 Support Resources

- **Vercel Docs**: https://vercel.com/docs
- **MongoDB Atlas Docs**: https://docs.atlas.mongodb.com/
- **Facebook OAuth Docs**: https://developers.facebook.com/docs/facebook-login

---

## 🎯 Production URLs Summary

| Service | URL |
|---------|-----|
| **Main App** | https://www.creatorzai.vercel.app |
| **Terms of Service** | https://www.creatorzai.vercel.app/terms |
| **Privacy Policy** | https://www.creatorzai.vercel.app/privacy |
| **Instagram Callback** | https://www.creatorzai.vercel.app/api/social/callback/instagram |
| **Facebook Callback** | https://www.creatorzai.vercel.app/api/social/callback/facebook |
| **X Callback** | https://www.creatorzai.vercel.app/api/social/callback/x |

---

**You're ready to deploy! 🚀**

After deployment, test everything thoroughly before announcing to users!
