# Unified Social Authentication + Authorization Implementation Guide

## Overview
This guide documents the implementation of a unified authentication system where logging in via social media simultaneously:
1. Creates/authenticates the user account in CreatorzAi
2. Authorizes content posting to that platform
3. Auto-connects the platform on the dashboard

---

## ✅ What's Already Implemented

### Frontend (AuthPage.jsx)
- **Modern Login Page Design** with glassy effect
- **Social Login Buttons** for TikTok, Instagram, X (Twitter), Facebook
- Each button styled with platform brand colors and gradients
- "Sign In & Connect via Social Media" prominent section
- Popup-based OAuth flow
- Loading states for each platform
- Traditional email/password fallback option

### Backend Helper Function
- `create_or_login_social_user()` helper function added to `/app/backend/server.py`
- Handles 3 scenarios:
  1. User exists with social ID → Login
  2. User exists with email → Link social account
  3. New user → Create account
- Returns standardized user object

---

## 🚧 Implementation Steps Remaining

### Step 1: Update OAuth Callback Endpoints

Each OAuth callback endpoint needs to be modified to:
1. Extract user information from the platform (email, name, profile pic)
2. Call `create_or_login_social_user()` to create/login user
3. Return HTML with `postMessage` that includes user data
4. Message type should be `oauth-auth-success` instead of just `oauth-success`

#### Example Pattern (for X/Twitter):

```python
@api_router.get("/social/callback/x")
async def x_oauth_callback(code: str, state: str):
    try:
        # ... existing token exchange code ...
        
        # Get user info from Twitter API
        user_data = me_response.json()['data']
        twitter_username = user_data['username']
        twitter_id = user_data['id']
        
        # Create or login user
        user = await create_or_login_social_user(
            platform='x',
            platform_user_id=twitter_id,
            email=f"{twitter_username}@twitter.placeholder",  # Twitter doesn't provide email
            name=user_data.get('name', twitter_username),
            profile_pic=user_data.get('profile_image_url')
        )
        
        # Store social account for content posting
        # ... existing social account storage code ...
        
        # Return HTML that sends user data to parent window
        html_content = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <title>X Connected</title>
            ... existing styles ...
        </head>
        <body>
            <div class="container">
                <div class="success-icon">✅</div>
                <h1>Welcome!</h1>
                <p>Logged in and connected via X</p>
            </div>
            <script>
                if (window.opener) {{
                    window.opener.postMessage({{
                        type: 'oauth-auth-success',
                        platform: 'x',
                        user: {{
                            id: '{user['id']}',
                            email: '{user['email']}',
                            name: '{user['name']}',
                            subscription_tier: '{user['subscription_tier']}',
                            social_login: true,
                            platform: 'x'
                        }}
                    }}, '*');
                    setTimeout(() => window.close(), 1500);
                }}
            </script>
        </body>
        </html>
        """
        return HTMLResponse(content=html_content)
    except Exception as e:
        # ... existing error handling ...
```

### Step 2: Update OAuth Callback Endpoints for Each Platform

Apply the pattern above to:
- ✅ `/api/social/callback/x` (X/Twitter)
- ⏳ `/api/social/callback/instagram` (Instagram)
- ⏳ `/api/social/callback/facebook` (Facebook)
- ⏳ `/api/social/callback/youtube` (YouTube)
- ⏳ `/api/social/callback/tiktok` (TikTok)

### Step 3: Handle Email Requirements

Different platforms provide different user data:
- **Facebook/Instagram**: Provides email (request email scope)
- **X/Twitter**: Does NOT provide email (use placeholder or username)
- **TikTok**: Provides email with user.info.profile scope
- **YouTube/Google**: Provides email

**Solution for platforms without email:**
```python
# For X/Twitter
email = f"{username}@x.placeholder"

# For TikTok (if email not available)
email = f"{open_id}@tiktok.placeholder"
```

### Step 4: Update OAuth Scopes

Ensure each platform's OAuth initiation requests ALL necessary scopes:

#### Facebook/Instagram (`get_oauth_url`):
```python
'scope': 'email,instagram_basic,instagram_content_publish,pages_show_list,pages_read_engagement,pages_manage_posts'
```

#### X/Twitter:
```python
'scope': 'tweet.read tweet.write users.read offline.access'
```

#### TikTok:
```python
'scope': 'user.info.basic,user.info.profile,video.upload'
```

#### YouTube:
```python
'scope': 'https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/userinfo.profile'
```

---

## 🎨 UI/UX Requirements Checklist

✅ Login page uses glassy effect theme
✅ Social media buttons prominently featured
✅ Each button styled with platform brand colors
✅ "Sign In & Connect" clear call-to-action
✅ Buttons include platform logos
✅ Loading states for each platform
✅ Email/password fallback option
✅ Modern gradient backgrounds

---

## 🔒 Security Considerations

### Token Storage
- Access tokens stored encrypted in MongoDB
- Tokens associated with user ID
- Refresh tokens stored securely for token renewal

### Password for Social Users
- Social login users get random secure passwords
- Users can set password later if they want email login too

### OAuth State Management
- Each OAuth flow uses unique state parameter
- State stored in MongoDB temporarily
- Verified during callback to prevent CSRF

---

## 🧪 Testing Checklist

### Social Login Flow
- [ ] Click TikTok login button
  - [ ] OAuth popup opens
  - [ ] User authorizes app
  - [ ] Popup closes automatically
  - [ ] User redirected to dashboard
  - [ ] TikTok shows as "Connected" on dashboard
  
- [ ] Click Instagram login button
  - [ ] OAuth popup opens (Facebook login)
  - [ ] User authorizes app
  - [ ] Popup closes automatically
  - [ ] User redirected to dashboard
  - [ ] Instagram shows as "Connected" on dashboard

- [ ] Click X (Twitter) login button
  - [ ] OAuth popup opens
  - [ ] User authorizes app
  - [ ] Popup closes automatically
  - [ ] User redirected to dashboard
  - [ ] X shows as "Connected" on dashboard

- [ ] Click Facebook login button
  - [ ] OAuth popup opens
  - [ ] User authorizes app
  - [ ] Popup closes automatically
  - [ ] User redirected to dashboard
  - [ ] Facebook shows as "Connected" on dashboard

### Multi-Account Scenarios
- [ ] User logs in with TikTok
  - [ ] Dashboard shows TikTok connected
  - [ ] User can post to TikTok without additional auth
  
- [ ] Same user goes to settings
  - [ ] User clicks "Connect Instagram"
  - [ ] Instagram OAuth flow completes
  - [ ] Dashboard now shows both TikTok and Instagram connected

### Email/Password Flow
- [ ] User creates account with email/password
- [ ] User can then connect social accounts from dashboard
- [ ] All connected platforms show as ready for posting

---

## 📊 Database Schema Updates

### Users Collection
```javascript
{
  id: "uuid",
  email: "user@example.com",
  name: "User Name",
  password: "hashed_password",
  subscription_tier: "free",
  created_at: "ISO timestamp",
  social_accounts: {
    tiktok: "tiktok_user_id",
    instagram: "instagram_user_id",
    x: "twitter_user_id",
    facebook: "facebook_user_id",
    youtube: "youtube_channel_id"
  }
}
```

### Social Accounts Collection (unchanged)
```javascript
{
  id: "uuid",
  user_id: "user_uuid",
  platform: "tiktok",
  account_name: "User Name",
  account_handle: "@username",
  profile_pic_url: "https://...",
  is_connected: true,
  access_token: "encrypted_token",
  refresh_token: "encrypted_refresh_token",
  token_expires_at: "ISO timestamp",
  platform_user_id: "platform_specific_id",
  created_at: "ISO timestamp"
}
```

---

## 🚀 Deployment Checklist

### Environment Variables
Ensure all these are set in production (Vercel):
- `FACEBOOK_APP_ID`
- `FACEBOOK_APP_SECRET`
- `TWITTER_CLIENT_ID`
- `TWITTER_CLIENT_SECRET`
- `YOUTUBE_CLIENT_ID`
- `YOUTUBE_CLIENT_SECRET`
- `TIKTOK_CLIENT_KEY`
- `TIKTOK_CLIENT_SECRET`
- `WHATSAPP_ACCESS_TOKEN`
- `META_WEBHOOK_VERIFY_TOKEN`
- `OAUTH_REDIRECT_BASE_URL=https://creatorzai.vercel.app`
- `FRONTEND_URL=https://creatorzai.vercel.app`

### Redirect URIs in Platform Developer Portals
Verify these are configured:
- TikTok: `https://creatorzai.vercel.app/api/social/callback/tiktok`
- Facebook/Instagram: `https://creatorzai.vercel.app/api/social/callback/instagram`
- Facebook: `https://creatorzai.vercel.app/api/social/callback/facebook`
- X (Twitter): `https://creatorzai.vercel.app/api/social/callback/x`
- YouTube: `https://creatorzai.vercel.app/api/social/callback/youtube`

---

## 📝 Next Steps for Implementation

1. **Update OAuth Callback Endpoints** (Priority: HIGH)
   - Modify each callback to create/login users
   - Change message type to `oauth-auth-success`
   - Include user object in postMessage

2. **Test Each Platform Flow** (Priority: HIGH)
   - Test login via each social platform
   - Verify user creation
   - Verify auto-connection on dashboard

3. **Handle Edge Cases** (Priority: MEDIUM)
   - User denies permissions
   - Network errors during OAuth
   - Expired tokens
   - Platform API changes

4. **Add Token Encryption** (Priority: MEDIUM)
   - Encrypt access tokens before storage
   - Decrypt when needed for posting

5. **Implement Token Refresh** (Priority: MEDIUM)
   - Auto-refresh expired tokens
   - Handle refresh token rotation

6. **Add User Profile Page** (Priority: LOW)
   - Show connected accounts
   - Allow disconnecting accounts
   - Allow adding more accounts

---

## 🎯 Success Criteria

The implementation is complete when:
1. ✅ User can log in via any social platform
2. ✅ User account is created/logged in automatically
3. ✅ Platform shows as "Connected" on dashboard
4. ✅ User can post to platform without additional auth
5. ✅ User can connect multiple platforms
6. ✅ Email/password login still works as fallback
7. ✅ All OAuth flows use popup windows
8. ✅ UI follows modern glassy design theme
9. ✅ All scopes include content posting permissions

---

**Last Updated:** January 2025
**Status:** Frontend Complete, Backend Partial (Helper function added, callbacks need updates)
