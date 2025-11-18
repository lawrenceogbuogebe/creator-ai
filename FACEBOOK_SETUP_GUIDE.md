# Facebook/Instagram OAuth Setup Guide

## ✅ Your Credentials (Already Added to Backend)

```
App ID: 691643767008876
App Secret: 8d53e73e6848fbabd0beffc750a6efc9
```

These have been added to `/app/backend/.env` ✅

---

## 📋 Callback URLs You Need to Add

### For Current Testing (Emergentagent Preview):
```
https://content-genius-103.preview.emergentagent.com/api/social/callback/instagram
https://content-genius-103.preview.emergentagent.com/api/social/callback/facebook
```

### For Vercel Deployment (After You Deploy):

**Option 1: Vercel Auto-Generated Domain**
```
https://creatorzai.vercel.app/api/social/callback/instagram
https://creatorzai.vercel.app/api/social/callback/facebook
```

**Option 2: Custom Domain (If you add one)**
```
https://creatorzai.com/api/social/callback/instagram
https://creatorzai.com/api/social/callback/facebook
```

**Option 3: Multiple Domains (Recommended - add all)**
```
https://content-genius-103.preview.emergentagent.com/api/social/callback/instagram
https://creatorzai.vercel.app/api/social/callback/instagram
https://creatorzai.com/api/social/callback/instagram

https://content-genius-103.preview.emergentagent.com/api/social/callback/facebook
https://creatorzai.vercel.app/api/social/callback/facebook
https://creatorzai.com/api/social/callback/facebook
```

---

## 🔧 Step-by-Step Facebook Developer Console Setup

### Step 1: Go to Your App Settings
1. **Visit**: https://developers.facebook.com/apps/691643767008876/
2. **Login** with your Facebook account
3. You should see your app **"CreatorzAi"** (or whatever you named it)

### Step 2: Add OAuth Redirect URIs

#### For Instagram:
1. **In left sidebar**, click **"Instagram"** or **"Instagram Basic Display"**
2. Click **"Settings"** or **"Configure"**
3. Find **"Valid OAuth Redirect URIs"** or **"Redirect URIs"**
4. **Add these URLs** (one per line):
   ```
   https://content-genius-103.preview.emergentagent.com/api/social/callback/instagram
   ```
5. Click **"Save Changes"**

#### For Facebook Login:
1. **In left sidebar**, click **"Facebook Login"** → **"Settings"**
2. Find **"Valid OAuth Redirect URIs"**
3. **Add these URLs**:
   ```
   https://content-genius-103.preview.emergentagent.com/api/social/callback/facebook
   ```
4. Click **"Save Changes"**

### Step 3: Configure App Settings

#### Basic Settings:
1. Go to **Settings** → **Basic**
2. **App Domains**: Add `content-nexus-39.preview.emergentagent.com` (without https://)
3. **Privacy Policy URL**: Add your privacy policy URL (required for public apps)
4. **Terms of Service URL**: (Optional but recommended)
5. Click **"Save Changes"**

### Step 4: Set App to Development or Live Mode

#### Development Mode (For Testing):
- Your app is probably in **"Development"** mode
- This means only you and test users can use it
- This is PERFECT for testing!

#### To Switch to Live (Later, when ready):
1. Go to **Settings** → **Basic**
2. Toggle **"App Mode"** from Development to Live
3. You'll need to complete **App Review** first

---

## 🔒 Required Permissions/Products

### Make Sure These Are Added:

#### Instagram Product:
1. **Left sidebar** → **"Add Product"** → Select **"Instagram"**
2. Or if already added, ensure it's configured

**Required Permissions:**
- ✅ `instagram_basic`
- ✅ `instagram_content_publish`
- ✅ `pages_show_list`
- ✅ `pages_read_engagement`

#### Facebook Login Product:
1. **Left sidebar** → **"Add Product"** → Select **"Facebook Login"**

**Required Permissions:**
- ✅ `pages_manage_posts`
- ✅ `pages_read_engagement`
- ✅ `pages_show_list`

---

## 📱 Instagram Business Account Requirements

### IMPORTANT: Instagram Requirements

To post to Instagram via API, you need:
1. ✅ **Facebook Page** (create one if you don't have)
2. ✅ **Instagram Business Account** (not personal account)
3. ✅ **Link Instagram to Facebook Page**

### How to Link Instagram to Facebook Page:

#### Step A: Convert to Business Account
1. Open **Instagram app** on your phone
2. Go to **Settings** → **Account**
3. Switch to **"Professional Account"**
4. Choose **"Business"** (not Creator)

#### Step B: Connect to Facebook Page
1. In Instagram settings → **"Account"** → **"Linked accounts"**
2. Select **"Facebook"**
3. Choose the **Facebook Page** you want to link
4. Confirm connection

#### Step C: Verify Connection
1. Go to your **Facebook Page** on desktop
2. Click **"Settings"** → **"Instagram"**
3. You should see your Instagram account connected
4. If not, click **"Connect Account"** and login

---

## 🧪 Testing the OAuth Flow

### Test Instagram Connection:
1. Go to: https://content-genius-103.preview.emergentagent.com/composer
2. Click the **Instagram** platform card
3. You'll be redirected to Facebook login
4. **Grant permissions** when asked
5. You'll be redirected back to composer
6. ✅ Your Instagram profile pic and handle will appear!

### Test Facebook Connection:
1. Same process as above
2. Click **Facebook** platform card
3. Authorize and grant permissions
4. ✅ Your Facebook Page name and profile pic will appear!

---

## 🚨 Common Issues & Solutions

### Issue 1: "URL Blocked: This redirect failed"
**Solution**: Make sure you added the callback URL in Facebook settings:
- Go to **Facebook Login** → **Settings** → **Valid OAuth Redirect URIs**
- Add: `https://content-genius-103.preview.emergentagent.com/api/social/callback/instagram`

### Issue 2: "No Instagram Business Account found"
**Solution**: 
- Make sure your Instagram is a **Business Account**
- Link it to your **Facebook Page**
- See "Instagram Business Account Requirements" above

### Issue 3: "No Facebook Page found"
**Solution**:
- Create a Facebook Page first
- Go to: https://www.facebook.com/pages/create
- Any page type works (Business, Community, etc.)

### Issue 4: "App Not Set Up: This app is still in development mode"
**Solution**:
- This is normal for testing!
- Add yourself as a **Test User** or **Developer**
- Go to **Roles** → **Roles** → Add your Facebook account

### Issue 5: Permissions Error
**Solution**:
- Go to **App Review** → **Permissions and Features**
- Request advanced permissions if needed
- For testing, Development mode has all permissions

---

## 🌐 For Vercel Deployment

### When You Deploy to Vercel:

#### Step 1: Deploy Your App
```bash
# In your project root
vercel deploy
```

Your app will be at: `https://creatorzai.vercel.app` (or custom domain)

#### Step 2: Update Backend .env on Vercel
1. Go to **Vercel Dashboard** → Your Project → **Settings** → **Environment Variables**
2. Add:
   ```
   OAUTH_REDIRECT_BASE_URL=https://creatorzai.vercel.app
   FRONTEND_URL=https://creatorzai.vercel.app
   FACEBOOK_APP_ID=691643767008876
   FACEBOOK_APP_SECRET=8d53e73e6848fbabd0beffc750a6efc9
   ```

#### Step 3: Add New Callback URLs to Facebook
1. Go to Facebook Developer Console
2. Add Vercel URLs:
   ```
   https://creatorzai.vercel.app/api/social/callback/instagram
   https://creatorzai.vercel.app/api/social/callback/facebook
   ```
3. Update **App Domains** to include: `creatorzai.vercel.app`

#### Step 4: Redeploy
```bash
vercel deploy --prod
```

---

## ✅ Final Checklist

Before testing, make sure:
- [ ] App ID and Secret are in `/app/backend/.env`
- [ ] Callback URLs added to Facebook Developer Console
- [ ] Instagram product is added to your app
- [ ] Facebook Login product is added to your app
- [ ] You have a Facebook Page created
- [ ] Your Instagram is a Business Account
- [ ] Instagram is linked to your Facebook Page
- [ ] App Domains configured in Facebook settings
- [ ] Backend is running: `sudo supervisorctl restart backend`
- [ ] Frontend is running: `sudo supervisorctl restart frontend`

---

## 📞 Test Now!

**Current Testing URL**: https://content-genius-103.preview.emergentagent.com/composer

1. **Login to CreatorzAi**
2. **Go to Composer**
3. **Click Instagram or Facebook**
4. **Authorize on Facebook**
5. **✨ See your profile connected!**

---

## 📚 Reference Links

- **Your App Dashboard**: https://developers.facebook.com/apps/691643767008876/
- **Facebook Login Docs**: https://developers.facebook.com/docs/facebook-login/web
- **Instagram API Docs**: https://developers.facebook.com/docs/instagram-api
- **Meta Business Help**: https://www.facebook.com/business/help

---

## 🎯 Next Steps After Testing

Once Instagram & Facebook OAuth work:

1. **Test posting** - Create a post and publish to both platforms
2. **Add other platforms** - Twitter, LinkedIn, etc. (follow `/app/OAUTH_IMPLEMENTATION_GUIDE.md`)
3. **Deploy to Vercel** - Use custom domain
4. **Apply for App Review** - Switch to Live mode
5. **Add payment system** - Stripe for subscriptions

---

**You're all set! Test the OAuth flow now!** 🚀
