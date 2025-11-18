# Social Media API Keys & OAuth Setup Guide

## Overview
This guide explains how to obtain API keys and set up OAuth for each social media platform integration in CreatorzAi.

---

## 1. Instagram (Meta Graph API)

### Steps to Get API Keys:
1. **Go to**: https://developers.facebook.com/
2. **Create an App**:
   - Click "My Apps" → "Create App"
   - Select "Business" type
   - Fill in app details (name, contact email)
3. **Add Instagram Product**:
   - In your app dashboard, click "Add Product"
   - Select "Instagram" and set it up
4. **Get Credentials**:
   - Navigate to Settings → Basic
   - Copy **App ID** and **App Secret**
5. **Configure OAuth**:
   - Add redirect URI: `https://your-domain.com/api/social/callback/instagram`
   - Enable Instagram Basic Display and Instagram Graph API
6. **Required Permissions**:
   - `instagram_basic`
   - `instagram_content_publish`
   - `pages_show_list`
   - `pages_read_engagement`

### Implementation Notes:
- Instagram requires a Facebook Page connected
- Must use Instagram Business/Creator account
- Test with sandbox mode first

---

## 2. Facebook

### Steps to Get API Keys:
1. **Same as Instagram** (they use the same Meta developer platform)
2. **Add Facebook Login Product**
3. **Get Credentials**:
   - App ID and App Secret from Settings → Basic
4. **Configure OAuth**:
   - Valid OAuth Redirect URIs: `https://your-domain.com/api/social/callback/facebook`
5. **Required Permissions**:
   - `pages_manage_posts`
   - `pages_read_engagement`
   - `publish_to_groups` (optional)

### Notes:
- Requires app review for production
- Start with development mode
- Can publish to Pages and Groups

---

## 3. X (Twitter) API v2

### Steps to Get API Keys:
1. **Go to**: https://developer.twitter.com/
2. **Apply for Developer Account**:
   - Click "Sign up" → "Apply for a developer account"
   - Choose "Hobbyist" or "Professional" tier
   - Describe your use case
3. **Create Project & App**:
   - Create a new Project
   - Create an App within the project
4. **Get Credentials**:
   - API Key (Consumer Key)
   - API Secret Key (Consumer Secret)
   - Bearer Token
   - Access Token & Secret (for user context)
5. **Configure OAuth 2.0**:
   - Enable OAuth 2.0 in User authentication settings
   - Callback URL: `https://your-domain.com/api/social/callback/x`
   - Website URL: Your app's URL
6. **Required Scopes**:
   - `tweet.read`
   - `tweet.write`
   - `users.read`
   - `offline.access` (for refresh tokens)

### Notes:
- Free tier: 1,500 tweets/month
- Basic tier: $100/month for more API calls
- OAuth 2.0 is recommended over OAuth 1.0a

---

## 4. LinkedIn

### Steps to Get API Keys:
1. **Go to**: https://www.linkedin.com/developers/
2. **Create an App**:
   - Click "Create app"
   - Fill in app name, LinkedIn Page, privacy policy URL
3. **Verify Your App**:
   - Verify your LinkedIn Page (required)
4. **Get Credentials**:
   - Client ID
   - Client Secret
   - Navigate to "Auth" tab
5. **Configure OAuth**:
   - Authorized Redirect URLs: `https://your-domain.com/api/social/callback/linkedin`
6. **Request API Access**:
   - Apply for "Share on LinkedIn" product
   - Apply for "Sign In with LinkedIn" product
7. **Required Scopes**:
   - `w_member_social` (share content)
   - `r_basicprofile`
   - `r_liteprofile`

### Notes:
- Requires company LinkedIn Page
- App review process for production access
- Rate limits apply

---

## 5. TikTok for Developers

### Steps to Get API Keys:
1. **Go to**: https://developers.tiktok.com/
2. **Register**:
   - Sign up for TikTok for Developers
3. **Create an App**:
   - Navigate to "Manage apps" → "Connect an app"
   - Select "Web" platform
4. **Get Credentials**:
   - Client Key
   - Client Secret
5. **Configure OAuth**:
   - Redirect URI: `https://your-domain.com/api/social/callback/tiktok`
6. **Apply for API Access**:
   - Request access to "Content Posting API"
   - Requires app review and approval
7. **Required Scopes**:
   - `user.info.basic`
   - `video.upload`
   - `video.publish`

### Notes:
- Strict approval process
- Business account recommended
- Limited to certain regions initially

---

## 6. YouTube Data API v3

### Steps to Get API Keys:
1. **Go to**: https://console.cloud.google.com/
2. **Create a Project**:
   - Click "New Project"
   - Name your project
3. **Enable YouTube Data API v3**:
   - Navigate to "APIs & Services" → "Library"
   - Search for "YouTube Data API v3"
   - Click "Enable"
4. **Create Credentials**:
   - Go to "Credentials" → "Create Credentials" → "OAuth 2.0 Client ID"
   - Application type: "Web application"
5. **Get Credentials**:
   - Client ID
   - Client Secret
6. **Configure OAuth**:
   - Authorized redirect URIs: `https://your-domain.com/api/social/callback/youtube`
7. **Required Scopes**:
   - `https://www.googleapis.com/auth/youtube.upload`
   - `https://www.googleapis.com/auth/youtube.readonly`
   - `https://www.googleapis.com/auth/youtube.force-ssl`

### Notes:
- Daily quota: 10,000 units/day (free)
- Video upload costs 1,600 units
- Requires verified domain for production

---

## 7. WhatsApp Business API

### Steps to Get API Access:
1. **Go to**: https://business.whatsapp.com/
2. **Set up WhatsApp Business Platform**:
   - This is more complex and typically requires:
   - Business verification
   - Facebook Business Manager account
3. **Two Options**:
   
   **Option A: WhatsApp Cloud API (Recommended)**
   - Use Meta's hosted solution
   - Go to https://developers.facebook.com/
   - Create app → Add WhatsApp product
   - Get Phone Number ID and Access Token
   
   **Option B: On-Premise API**
   - Requires partnership with WhatsApp Business Solution Provider
   - More expensive, enterprise-level

4. **Get Credentials**:
   - Phone Number ID
   - WhatsApp Business Account ID
   - Access Token
5. **Configure Webhooks**:
   - Webhook URL: `https://your-domain.com/api/social/webhook/whatsapp`
   - Verify token: (set your own secret)

### Notes:
- Status updates limited to contacts who've messaged you first
- WhatsApp has strict policies
- Consider using Cloud API for easier setup
- May require business verification

---

## Implementation Checklist

### For Each Platform:

- [ ] Register developer account
- [ ] Create app/project
- [ ] Obtain API credentials (Client ID, Secret, etc.)
- [ ] Configure OAuth redirect URIs
- [ ] Request necessary permissions/scopes
- [ ] Complete app review (if required)
- [ ] Store credentials securely in backend/.env
- [ ] Implement OAuth flow in backend
- [ ] Test with development/sandbox accounts
- [ ] Handle token refresh logic
- [ ] Implement error handling
- [ ] Add rate limiting
- [ ] Monitor API usage quotas

---

## Security Best Practices

1. **Never commit API keys to version control**
   - Use environment variables
   - Add `.env` to `.gitignore`

2. **Use HTTPS for all OAuth redirects**
   - Required by most platforms
   - Protects token exchange

3. **Implement CSRF protection**
   - Use state parameter in OAuth flow
   - Validate on callback

4. **Store tokens securely**
   - Encrypt access/refresh tokens in database
   - Use secure session management

5. **Implement token rotation**
   - Automatically refresh expired tokens
   - Handle revocation gracefully

6. **Rate limiting**
   - Respect platform rate limits
   - Implement exponential backoff
   - Cache API responses when possible

---

## Cost Breakdown

| Platform | Free Tier | Paid Tier | Notes |
|----------|-----------|-----------|-------|
| Instagram | Limited sandbox | Free with limits | Requires Facebook Page |
| Facebook | Free with limits | Free for most use | Business verification may be needed |
| X (Twitter) | 1,500 tweets/month | $100/month (Basic) | Significant limits on free tier |
| LinkedIn | Limited | Contact sales | App review required |
| TikTok | Limited | Contact sales | Strict approval process |
| YouTube | 10,000 units/day | Contact for more | Sufficient for small apps |
| WhatsApp | Free (Cloud API) | $0.005-0.09/message | Message-based pricing |

---

## Next Steps

1. **Start with sandbox/test accounts** for each platform
2. **Implement OAuth flow** in backend (one platform at a time)
3. **Store connected accounts** in MongoDB with encrypted tokens
4. **Test posting functionality** with test content
5. **Handle errors gracefully** (expired tokens, rate limits, etc.)
6. **Apply for production access** once tested
7. **Monitor API usage** and costs

---

## Support Resources

- **Instagram/Facebook**: https://developers.facebook.com/support/
- **X (Twitter)**: https://twittercommunity.com/
- **LinkedIn**: https://www.linkedin.com/help/linkedin/
- **TikTok**: https://developers.tiktok.com/support/
- **YouTube**: https://support.google.com/youtube/
- **WhatsApp**: https://developers.facebook.com/support/whatsapp/

---

## Current Implementation Status

✅ **Implemented (MVP)**:
- OAuth preparation endpoints
- Social account storage in MongoDB
- Mock OAuth flow for testing
- Platform selection UI
- Connected accounts display

🔄 **To Implement (Production)**:
- Real OAuth flows for each platform
- Token refresh logic
- Actual posting to platforms via their APIs
- Error handling for failed posts
- Rate limiting per platform
- Analytics data fetching from platforms

---

For questions or issues, consult each platform's developer documentation.
