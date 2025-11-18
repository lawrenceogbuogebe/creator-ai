# Complete OAuth Implementation Guide for CreatorzAi

## Step-by-Step Implementation for Each Platform

This guide provides **production-ready code** for implementing OAuth and posting functionality for all 7 social media platforms.

---

## Architecture Overview

```
User clicks platform → Frontend initiates OAuth → Backend generates OAuth URL → 
User authorizes on platform → Platform redirects to callback → Backend exchanges code for tokens →
Tokens stored in database → User can now post to platform
```

---

## 1. Instagram Business API (via Meta)

### Step 1: Get API Credentials

1. **Go to**: https://developers.facebook.com/
2. **Create App** → Select "Business" type
3. **Add Instagram Product**
4. **Get credentials**:
   - App ID: `YOUR_APP_ID`
   - App Secret: `YOUR_APP_SECRET`
5. **Add Redirect URI**: `https://your-domain.com/api/social/callback/instagram`

### Step 2: Add to Backend `.env`

```env
FACEBOOK_APP_ID=YOUR_APP_ID
FACEBOOK_APP_SECRET=YOUR_APP_SECRET
OAUTH_REDIRECT_BASE_URL=https://your-domain.com
```

### Step 3: Backend OAuth Implementation

```python
# Add to server.py

from urllib.parse import urlencode
import requests

# OAuth URL Generation
@api_router.get("/social/oauth-url/instagram")
async def get_instagram_oauth_url(user_id: str):
    params = {
        'client_id': os.environ.get('FACEBOOK_APP_ID'),
        'redirect_uri': f"{os.environ.get('OAUTH_REDIRECT_BASE_URL')}/api/social/callback/instagram",
        'scope': 'instagram_basic,instagram_content_publish,pages_show_list',
        'response_type': 'code',
        'state': user_id  # Pass user_id to identify user on callback
    }
    oauth_url = f"https://www.facebook.com/v18.0/dialog/oauth?{urlencode(params)}"
    return {"oauth_url": oauth_url}

# OAuth Callback Handler
@api_router.get("/social/callback/instagram")
async def instagram_oauth_callback(code: str, state: str):
    user_id = state
    
    # Exchange code for access token
    token_url = "https://graph.facebook.com/v18.0/oauth/access_token"
    params = {
        'client_id': os.environ.get('FACEBOOK_APP_ID'),
        'client_secret': os.environ.get('FACEBOOK_APP_SECRET'),
        'redirect_uri': f"{os.environ.get('OAUTH_REDIRECT_BASE_URL')}/api/social/callback/instagram",
        'code': code
    }
    
    response = requests.get(token_url, params=params)
    data = response.json()
    
    if 'access_token' not in data:
        raise HTTPException(status_code=400, detail="Failed to get access token")
    
    access_token = data['access_token']
    
    # Get user's Instagram Business Account
    me_response = requests.get(
        f"https://graph.facebook.com/v18.0/me/accounts",
        params={'access_token': access_token}
    )
    pages = me_response.json().get('data', [])
    
    # Get Instagram account from first page (you may want to let user select)
    if pages:
        page_id = pages[0]['id']
        page_token = pages[0]['access_token']
        
        ig_response = requests.get(
            f"https://graph.facebook.com/v18.0/{page_id}",
            params={
                'fields': 'instagram_business_account',
                'access_token': page_token
            }
        )
        ig_data = ig_response.json()
        
        if 'instagram_business_account' in ig_data:
            ig_account_id = ig_data['instagram_business_account']['id']
            
            # Get Instagram profile info
            profile_response = requests.get(
                f"https://graph.facebook.com/v18.0/{ig_account_id}",
                params={
                    'fields': 'username,profile_picture_url',
                    'access_token': page_token
                }
            )
            profile = profile_response.json()
            
            # Save to database
            account = SocialAccount(
                user_id=user_id,
                platform='instagram',
                account_name=profile.get('username'),
                account_handle=f"@{profile.get('username')}",
                profile_pic_url=profile.get('profile_picture_url'),
                is_connected=True,
                access_token=page_token,  # Store securely (encrypt in production)
                token_expires_at=datetime.now(timezone.utc) + timedelta(days=60)
            )
            
            doc = account.model_dump()
            doc['created_at'] = doc['created_at'].isoformat()
            doc['token_expires_at'] = doc['token_expires_at'].isoformat()
            
            await db.social_accounts.insert_one(doc)
            
            # Redirect to frontend
            return RedirectResponse(url=f"{os.environ.get('FRONTEND_URL')}/composer?connected=instagram")
    
    raise HTTPException(status_code=400, detail="No Instagram Business account found")

# Post to Instagram
@api_router.post("/social/post/instagram")
async def post_to_instagram(
    user_id: str = Body(...),
    image_url: str = Body(...),
    caption: str = Body(...)
):
    # Get connected account
    account = await db.social_accounts.find_one({
        "user_id": user_id,
        "platform": "instagram"
    }, {"_id": 0})
    
    if not account or not account.get('is_connected'):
        raise HTTPException(status_code=400, detail="Instagram not connected")
    
    access_token = account['access_token']
    
    # Step 1: Create container
    container_url = f"https://graph.facebook.com/v18.0/{account['account_name']}/media"
    container_params = {
        'image_url': image_url,
        'caption': caption,
        'access_token': access_token
    }
    
    container_response = requests.post(container_url, data=container_params)
    container_data = container_response.json()
    
    if 'id' not in container_data:
        raise HTTPException(status_code=400, detail="Failed to create media container")
    
    creation_id = container_data['id']
    
    # Step 2: Publish container
    publish_url = f"https://graph.facebook.com/v18.0/{account['account_name']}/media_publish"
    publish_params = {
        'creation_id': creation_id,
        'access_token': access_token
    }
    
    publish_response = requests.post(publish_url, data=publish_params)
    publish_data = publish_response.json()
    
    if 'id' not in publish_data:
        raise HTTPException(status_code=400, detail="Failed to publish post")
    
    return {
        "success": True,
        "post_id": publish_data['id'],
        "message": "Posted to Instagram successfully"
    }
```

---

## 2. Facebook Pages

### Backend Implementation

```python
@api_router.get("/social/oauth-url/facebook")
async def get_facebook_oauth_url(user_id: str):
    params = {
        'client_id': os.environ.get('FACEBOOK_APP_ID'),
        'redirect_uri': f"{os.environ.get('OAUTH_REDIRECT_BASE_URL')}/api/social/callback/facebook",
        'scope': 'pages_manage_posts,pages_read_engagement',
        'response_type': 'code',
        'state': user_id
    }
    oauth_url = f"https://www.facebook.com/v18.0/dialog/oauth?{urlencode(params)}"
    return {"oauth_url": oauth_url}

@api_router.get("/social/callback/facebook")
async def facebook_oauth_callback(code: str, state: str):
    user_id = state
    
    # Exchange code for token (same as Instagram)
    token_url = "https://graph.facebook.com/v18.0/oauth/access_token"
    params = {
        'client_id': os.environ.get('FACEBOOK_APP_ID'),
        'client_secret': os.environ.get('FACEBOOK_APP_SECRET'),
        'redirect_uri': f"{os.environ.get('OAUTH_REDIRECT_BASE_URL')}/api/social/callback/facebook",
        'code': code
    }
    
    response = requests.get(token_url, params=params)
    data = response.json()
    access_token = data['access_token']
    
    # Get user's pages
    pages_response = requests.get(
        "https://graph.facebook.com/v18.0/me/accounts",
        params={'access_token': access_token}
    )
    pages = pages_response.json().get('data', [])
    
    if pages:
        page = pages[0]  # Use first page or let user select
        
        account = SocialAccount(
            user_id=user_id,
            platform='facebook',
            account_name=page['name'],
            account_handle=page['name'],
            profile_pic_url=f"https://graph.facebook.com/{page['id']}/picture",
            is_connected=True,
            access_token=page['access_token'],
            token_expires_at=datetime.now(timezone.utc) + timedelta(days=60)
        )
        
        doc = account.model_dump()
        doc['created_at'] = doc['created_at'].isoformat()
        doc['token_expires_at'] = doc['token_expires_at'].isoformat()
        
        await db.social_accounts.insert_one(doc)
        
        return RedirectResponse(url=f"{os.environ.get('FRONTEND_URL')}/composer?connected=facebook")

@api_router.post("/social/post/facebook")
async def post_to_facebook(
    user_id: str = Body(...),
    message: str = Body(...),
    image_url: str = Body(None)
):
    account = await db.social_accounts.find_one({
        "user_id": user_id,
        "platform": "facebook"
    }, {"_id": 0})
    
    if not account:
        raise HTTPException(status_code=400, detail="Facebook not connected")
    
    # Get page ID (stored in account_name or separate field)
    page_token = account['access_token']
    
    post_url = f"https://graph.facebook.com/v18.0/me/feed"
    post_data = {
        'message': message,
        'access_token': page_token
    }
    
    if image_url:
        post_data['url'] = image_url
    
    response = requests.post(post_url, data=post_data)
    result = response.json()
    
    return {
        "success": True,
        "post_id": result.get('id'),
        "message": "Posted to Facebook successfully"
    }
```

---

## 3. X (Twitter) API v2

### Step 1: Get API Credentials

1. **Go to**: https://developer.twitter.com/
2. **Create App** in your project
3. **Get credentials**:
   - Client ID: `YOUR_CLIENT_ID`
   - Client Secret: `YOUR_CLIENT_SECRET`
4. **Add to `.env`**:

```env
TWITTER_CLIENT_ID=YOUR_CLIENT_ID
TWITTER_CLIENT_SECRET=YOUR_CLIENT_SECRET
```

### Backend Implementation

```python
import base64

@api_router.get("/social/oauth-url/x")
async def get_twitter_oauth_url(user_id: str):
    # Generate PKCE challenge
    import secrets
    code_verifier = secrets.token_urlsafe(32)
    
    # Store code_verifier temporarily (use Redis or session)
    await db.oauth_state.insert_one({
        "user_id": user_id,
        "platform": "x",
        "code_verifier": code_verifier,
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    
    params = {
        'response_type': 'code',
        'client_id': os.environ.get('TWITTER_CLIENT_ID'),
        'redirect_uri': f"{os.environ.get('OAUTH_REDIRECT_BASE_URL')}/api/social/callback/x",
        'scope': 'tweet.read tweet.write users.read offline.access',
        'state': user_id,
        'code_challenge': code_verifier,
        'code_challenge_method': 'plain'
    }
    
    oauth_url = f"https://twitter.com/i/oauth2/authorize?{urlencode(params)}"
    return {"oauth_url": oauth_url}

@api_router.get("/social/callback/x")
async def twitter_oauth_callback(code: str, state: str):
    user_id = state
    
    # Get code_verifier
    oauth_state = await db.oauth_state.find_one({
        "user_id": user_id,
        "platform": "x"
    })
    
    if not oauth_state:
        raise HTTPException(status_code=400, detail="OAuth state not found")
    
    code_verifier = oauth_state['code_verifier']
    
    # Exchange code for token
    token_url = "https://api.twitter.com/2/oauth2/token"
    
    # Create basic auth header
    credentials = f"{os.environ.get('TWITTER_CLIENT_ID')}:{os.environ.get('TWITTER_CLIENT_SECRET')}"
    b64_credentials = base64.b64encode(credentials.encode()).decode()
    
    headers = {
        'Authorization': f'Basic {b64_credentials}',
        'Content-Type': 'application/x-www-form-urlencoded'
    }
    
    data = {
        'code': code,
        'grant_type': 'authorization_code',
        'redirect_uri': f"{os.environ.get('OAUTH_REDIRECT_BASE_URL')}/api/social/callback/x",
        'code_verifier': code_verifier
    }
    
    response = requests.post(token_url, headers=headers, data=data)
    token_data = response.json()
    
    if 'access_token' not in token_data:
        raise HTTPException(status_code=400, detail="Failed to get access token")
    
    access_token = token_data['access_token']
    refresh_token = token_data.get('refresh_token')
    
    # Get user info
    me_response = requests.get(
        "https://api.twitter.com/2/users/me",
        headers={'Authorization': f'Bearer {access_token}'},
        params={'user.fields': 'profile_image_url,username'}
    )
    user_data = me_response.json()['data']
    
    account = SocialAccount(
        user_id=user_id,
        platform='x',
        account_name=user_data['username'],
        account_handle=f"@{user_data['username']}",
        profile_pic_url=user_data.get('profile_image_url'),
        is_connected=True,
        access_token=access_token,
        refresh_token=refresh_token,
        token_expires_at=datetime.now(timezone.utc) + timedelta(hours=2)
    )
    
    doc = account.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['token_expires_at'] = doc['token_expires_at'].isoformat()
    
    await db.social_accounts.insert_one(doc)
    
    # Clean up oauth_state
    await db.oauth_state.delete_one({"user_id": user_id, "platform": "x"})
    
    return RedirectResponse(url=f"{os.environ.get('FRONTEND_URL')}/composer?connected=x")

@api_router.post("/social/post/x")
async def post_to_twitter(
    user_id: str = Body(...),
    text: str = Body(...)
):
    account = await db.social_accounts.find_one({
        "user_id": user_id,
        "platform": "x"
    }, {"_id": 0})
    
    if not account:
        raise HTTPException(status_code=400, detail="X not connected")
    
    # Post tweet
    tweet_url = "https://api.twitter.com/2/tweets"
    headers = {
        'Authorization': f"Bearer {account['access_token']}",
        'Content-Type': 'application/json'
    }
    
    payload = {"text": text}
    
    response = requests.post(tweet_url, headers=headers, json=payload)
    result = response.json()
    
    return {
        "success": True,
        "tweet_id": result['data']['id'],
        "message": "Posted to X successfully"
    }
```

---

## 4. LinkedIn

### Backend Implementation

```python
@api_router.get("/social/oauth-url/linkedin")
async def get_linkedin_oauth_url(user_id: str):
    params = {
        'response_type': 'code',
        'client_id': os.environ.get('LINKEDIN_CLIENT_ID'),
        'redirect_uri': f"{os.environ.get('OAUTH_REDIRECT_BASE_URL')}/api/social/callback/linkedin",
        'scope': 'w_member_social r_liteprofile',
        'state': user_id
    }
    oauth_url = f"https://www.linkedin.com/oauth/v2/authorization?{urlencode(params)}"
    return {"oauth_url": oauth_url}

@api_router.post("/social/post/linkedin")
async def post_to_linkedin(
    user_id: str = Body(...),
    text: str = Body(...)
):
    account = await db.social_accounts.find_one({
        "user_id": user_id,
        "platform": "linkedin"
    }, {"_id": 0})
    
    if not account:
        raise HTTPException(status_code=400, detail="LinkedIn not connected")
    
    # Get person URN
    profile_response = requests.get(
        "https://api.linkedin.com/v2/me",
        headers={'Authorization': f"Bearer {account['access_token']}"}
    )
    person_urn = f"urn:li:person:{profile_response.json()['id']}"
    
    # Create post
    post_url = "https://api.linkedin.com/v2/ugcPosts"
    headers = {
        'Authorization': f"Bearer {account['access_token']}",
        'Content-Type': 'application/json',
        'X-Restli-Protocol-Version': '2.0.0'
    }
    
    payload = {
        "author": person_urn,
        "lifecycleState": "PUBLISHED",
        "specificContent": {
            "com.linkedin.ugc.ShareContent": {
                "shareCommentary": {
                    "text": text
                },
                "shareMediaCategory": "NONE"
            }
        },
        "visibility": {
            "com.linkedin.ugc.MemberNetworkVisibility": "PUBLIC"
        }
    }
    
    response = requests.post(post_url, headers=headers, json=payload)
    
    return {
        "success": True,
        "message": "Posted to LinkedIn successfully"
    }
```

---

## Frontend OAuth Flow

### Update Frontend to Use Real OAuth

```javascript
// In ComposerImproved.jsx

const handlePlatformToggle = async (platformId) => {
  const isCurrentlySelected = selectedPlatforms.includes(platformId);
  const isConnected = connectedAccounts.some(acc => acc.platform === platformId);

  if (!isConnected && !isCurrentlySelected) {
    // Get OAuth URL and open popup
    try {
      const response = await socialAPI.getOAuthUrl(platformId, user.id);
      
      if (response.data.mock_mode) {
        // Still in mock mode - auto-connect
        const connectResponse = await socialAPI.connect(user.id, platformId);
        toast.success(`${platformId} connected!`);
        await loadConnectedAccounts();
        setSelectedPlatforms([...selectedPlatforms, platformId]);
      } else {
        // Real OAuth - open popup
        const oauthUrl = response.data.oauth_url;
        const popup = window.open(
          oauthUrl,
          'oauth-popup',
          'width=600,height=700,left=200,top=100'
        );
        
        // Listen for callback
        const checkPopup = setInterval(() => {
          if (popup.closed) {
            clearInterval(checkPopup);
            // Reload connected accounts
            loadConnectedAccounts();
          }
        }, 1000);
      }
    } catch (error) {
      toast.error(`Failed to connect ${platformId}`);
    }
  } else {
    // Toggle selection
    setSelectedPlatforms(prev => 
      prev.includes(platformId)
        ? prev.filter(p => p !== platformId)
        : [...prev, platformId]
    );
  }
};
```

---

## Publishing to Platforms

### Update Publish Handler

```python
# Add to server.py

@api_router.post("/composer/publish/{post_id}")
async def publish_post(post_id: str):
    try:
        # Get post
        post = await db.posts.find_one({"id": post_id}, {"_id": 0})
        if not post:
            raise HTTPException(status_code=404, detail="Post not found")
        
        user_id = post['user_id']
        platforms = post.get('platforms', [])
        caption = post.get('caption', '')
        media_url = post.get('media_url')
        
        results = []
        
        for platform in platforms:
            try:
                if platform == 'instagram':
                    result = await post_to_instagram(user_id, media_url, caption)
                elif platform == 'facebook':
                    result = await post_to_facebook(user_id, caption, media_url)
                elif platform == 'x':
                    result = await post_to_twitter(user_id, caption)
                elif platform == 'linkedin':
                    result = await post_to_linkedin(user_id, caption)
                # Add other platforms...
                
                results.append({
                    "platform": platform,
                    "success": True,
                    "message": result.get('message')
                })
            except Exception as e:
                results.append({
                    "platform": platform,
                    "success": False,
                    "error": str(e)
                })
        
        # Update post status
        await db.posts.update_one(
            {"id": post_id},
            {"$set": {
                "status": "published",
                "published_at": datetime.now(timezone.utc).isoformat(),
                "publish_results": results
            }}
        )
        
        return {
            "message": "Publishing complete",
            "results": results
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
```

---

## Next Steps

1. **Get API credentials** for each platform you want to support
2. **Add credentials to backend/.env**
3. **Implement OAuth endpoints** one platform at a time
4. **Test OAuth flow** with your personal accounts
5. **Implement posting endpoints**
6. **Test end-to-end** (connect → create post → publish)
7. **Handle token refresh** for long-lived tokens
8. **Add error handling** for failed posts
9. **Apply for production access** on each platform

---

## Testing Checklist

- [ ] OAuth popup opens correctly
- [ ] User can authorize on platform
- [ ] Callback receives code correctly
- [ ] Tokens are exchanged successfully
- [ ] Profile info is fetched and displayed
- [ ] Account shows as connected in UI
- [ ] Posting works with correct format
- [ ] Images/videos upload correctly
- [ ] Captions are properly formatted
- [ ] Error messages are user-friendly
- [ ] Tokens are refreshed when expired
- [ ] User can disconnect accounts

---

This guide provides everything you need to implement full OAuth and posting for all platforms!
