from fastapi import FastAPI, APIRouter, HTTPException, UploadFile, File, Form, Body, Request, Query
from fastapi.responses import JSONResponse, HTMLResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import secrets
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import base64
from io import BytesIO
from PIL import Image
import json

from emergentintegrations.llm.chat import LlmChat, UserMessage, FileContent
from emergentintegrations.llm.openai.image_generation import OpenAIImageGeneration
import re

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")

# Get API keys
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY')

# ==================== MODELS ====================

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    name: str
    password: str  # In production, hash this
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    subscription_tier: str = "free"  # free, starter, creator, agency, enterprise

class UserCreate(BaseModel):
    email: EmailStr
    name: str
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class Post(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    media_url: Optional[str] = None
    media_type: Optional[str] = None  # image, video
    caption: Optional[str] = None
    thumbnail_url: Optional[str] = None
    platforms: List[str] = []  # instagram, facebook, x, linkedin, tiktok, youtube
    status: str = "draft"  # draft, scheduled, published, failed
    scheduled_for: Optional[datetime] = None
    published_at: Optional[datetime] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    analytics: Optional[Dict[str, Any]] = {}

class PostCreate(BaseModel):
    user_id: str
    platforms: List[str] = []

class BrandKit(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    brand_name: str
    colors: List[str] = []  # hex colors
    fonts: List[str] = []
    voice_tone: str = "professional"  # playful, professional, inspirational, friendly, expert
    banned_words: List[str] = []
    hashtags: List[str] = []
    logo_url: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class BrandKitCreate(BaseModel):
    user_id: str
    brand_name: str
    colors: List[str] = []
    fonts: List[str] = []
    voice_tone: str = "professional"
    banned_words: List[str] = []
    hashtags: List[str] = []

class CaptionGenerateRequest(BaseModel):
    post_id: str
    prompt: str
    tone: str = "professional"
    length: str = "medium"  # short, medium, long
    platforms: List[str] = []

class ThumbnailGenerateRequest(BaseModel):
    post_id: str
    prompt: str
    style: str = "modern"

class ScheduleRequest(BaseModel):
    post_id: str
    scheduled_for: str  # ISO datetime string
    timezone: str = "UTC"

class SocialAccount(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    platform: str  # instagram, facebook, x, linkedin, tiktok, youtube, whatsapp
    account_name: str
    account_handle: Optional[str] = None
    profile_pic_url: Optional[str] = None
    is_connected: bool = False
    access_token: Optional[str] = None
    refresh_token: Optional[str] = None
    token_expires_at: Optional[datetime] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class TeamMember(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str  # owner
    member_email: EmailStr
    role: str = "editor"  # admin, editor, creator, reviewer
    status: str = "pending"  # pending, active
    invited_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Analytics(BaseModel):
    total_posts: int = 0
    scheduled_posts: int = 0
    published_posts: int = 0
    total_impressions: int = 0
    total_engagement: int = 0
    engagement_rate: float = 0.0

# ==================== AUTH ENDPOINTS ====================

@api_router.post("/auth/signup")
async def signup(user_data: UserCreate):
    # Check if user exists
    existing = await db.users.find_one({"email": user_data.email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="User already exists")
    
    user = User(**user_data.model_dump())
    doc = user.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    
    await db.users.insert_one(doc)
    
    return {
        "message": "User created successfully",
        "user": {
            "id": user.id,
            "email": user.email,
            "name": user.name,
            "subscription_tier": user.subscription_tier
        }
    }

@api_router.post("/auth/login")
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    
    if not user or user.get('password') != credentials.password:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    return {
        "message": "Login successful",
        "user": {
            "id": user['id'],
            "email": user['email'],
            "name": user['name'],
            "subscription_tier": user.get('subscription_tier', 'free')
        }
    }

# ==================== COMPOSER ENDPOINTS ====================

@api_router.post("/composer/upload")
async def upload_media(file: UploadFile = File(...), user_id: str = Form(...)):
    try:
        # Read file
        contents = await file.read()
        
        # Determine media type
        media_type = "image" if file.content_type.startswith("image") else "video"
        
        # Convert to base64 for storage (in production, use S3/cloud storage)
        base64_data = base64.b64encode(contents).decode('utf-8')
        media_url = f"data:{file.content_type};base64,{base64_data}"
        
        # Create post
        post = Post(user_id=user_id, media_url=media_url, media_type=media_type)
        doc = post.model_dump()
        doc['created_at'] = doc['created_at'].isoformat()
        doc['updated_at'] = doc['updated_at'].isoformat()
        if doc.get('scheduled_for'):
            doc['scheduled_for'] = doc['scheduled_for'].isoformat()
        if doc.get('published_at'):
            doc['published_at'] = doc['published_at'].isoformat()
        
        await db.posts.insert_one(doc)
        
        return {
            "message": "Media uploaded successfully",
            "post_id": post.id,
            "media_url": media_url,
            "media_type": media_type
        }
    except Exception as e:
        logging.error(f"Upload error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.post("/composer/generate-captions")
async def generate_captions(request: CaptionGenerateRequest):
    try:
        # Get post to analyze image
        post = await db.posts.find_one({"id": request.post_id}, {"_id": 0})
        if not post:
            raise HTTPException(status_code=404, detail="Post not found")
        
        # Analyze image if available
        image_analysis = ""
        if post.get('media_url') and post.get('media_type') == 'image':
            try:
                # Extract base64 from data URL
                media_url = post['media_url']
                if 'base64,' in media_url:
                    # Get content type and base64 data
                    parts = media_url.split('base64,')
                    content_type = parts[0].split(':')[1].split(';')[0]  # e.g., 'image/png'
                    base64_data = parts[1]
                    
                    # Create FileContent for vision
                    file_content = FileContent(
                        content_type=content_type,
                        file_content_base64=base64_data
                    )
                    
                    # Analyze image with GPT-4o Vision
                    vision_chat = LlmChat(
                        api_key=EMERGENT_LLM_KEY,
                        session_id=f"vision-{request.post_id}",
                        system_message="You are an expert at analyzing images for social media. Describe what you see in detail."
                    ).with_model("openai", "gpt-4o")
                    
                    vision_message = UserMessage(
                        text="Analyze this image in detail. Describe: 1) What's in the image (objects, people, setting), 2) The mood/vibe, 3) Colors and composition, 4) Best content angle (e.g., birthday, business, lifestyle, celebration, product, nature, food, fashion, travel, fitness, etc.). Be specific and detailed.",
                        file_contents=[file_content]
                    )
                    
                    image_analysis = await vision_chat.send_message(vision_message)
                    logging.info(f"Image analysis: {image_analysis[:200]}")
                    
            except Exception as e:
                logging.error(f"Image analysis failed: {str(e)}")
                image_analysis = "Image uploaded - create general engaging captions"
        
        # Generate captions with image context
        user_context = request.prompt if request.prompt else "Create engaging social media content based on the image"
        platforms_text = ', '.join(request.platforms) if request.platforms else 'Instagram, Facebook, X'
        
        caption_prompt = f"""You are a viral social media expert. Generate 5 unique, engaging, human-sounding captions.

IMAGE ANALYSIS: {image_analysis if image_analysis else 'No image provided'}
USER CONTEXT: {user_context}
PLATFORMS: {platforms_text}
TONE: {request.tone}

IMPORTANT RULES:
✓ Base captions on what you see in the IMAGE
✓ Sound completely human and natural (NOT robotic or AI-like)
✓ Use 2-3 emojis MAX (only if they fit naturally)
✓ Make each caption DIFFERENT in style and approach
✓ Be creative, witty, and engaging
✓ Include hooks that stop the scroll
✓ Match the {request.tone} tone perfectly
✓ Reference specific elements from the image

Create 5 DISTINCT variations:
1. Short & punchy (1-2 sentences)
2. Storytelling style (3-4 sentences)
3. Question-based hook
4. Call-to-action focused
5. Relatable/conversational

Return ONLY this JSON format (no markdown, no code blocks):
[
  {{"caption_text": "First caption here", "hashtags": ["tag1", "tag2", "tag3", "tag4", "tag5"], "style": "Short & Punchy", "best_for": "Instagram, TikTok"}},
  {{"caption_text": "Second caption here", "hashtags": ["tag1", "tag2", "tag3", "tag4", "tag5"], "style": "Storytelling", "best_for": "Facebook, LinkedIn"}},
  {{"caption_text": "Third caption here", "hashtags": ["tag1", "tag2", "tag3", "tag4", "tag5"], "style": "Question Hook", "best_for": "X, Instagram"}},
  {{"caption_text": "Fourth caption here", "hashtags": ["tag1", "tag2", "tag3", "tag4", "tag5"], "style": "Call-to-Action", "best_for": "All platforms"}},
  {{"caption_text": "Fifth caption here", "hashtags": ["tag1", "tag2", "tag3", "tag4", "tag5"], "style": "Relatable", "best_for": "Instagram, TikTok"}}
]"""
        
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"caption-{request.post_id}",
            system_message="You are a viral social media expert. Generate authentic, human-sounding captions based on image content."
        ).with_model("openai", "gpt-4o")
        
        user_message = UserMessage(text=caption_prompt)
        response = await chat.send_message(user_message)
        
        # Parse response - try to extract JSON
        captions = []
        try:
            if isinstance(response, str):
                # Remove markdown code blocks if present
                clean_response = response.strip()
                if '```' in clean_response:
                    # Extract content between code blocks
                    start = clean_response.find('[')
                    end = clean_response.rfind(']') + 1
                    if start != -1 and end > start:
                        clean_response = clean_response[start:end]
                
                # Try to parse JSON
                captions = json.loads(clean_response)
                
                # Validate structure
                if not isinstance(captions, list) or len(captions) == 0:
                    raise ValueError("Invalid caption format")
                    
            else:
                captions = response if isinstance(response, list) else [response]
                
        except Exception as e:
            logging.error(f"Failed to parse captions JSON: {str(e)}, Response: {response[:200] if isinstance(response, str) else response}")
            
            # Fallback: Create proper captions from the text response
            base_text = response if isinstance(response, str) else "Check out this amazing content!"
            
            captions = [
                {
                    "caption_text": f"{base_text[:150]}... ✨",
                    "hashtags": ["#viral", "#trending", "#content", "#creative", "#fyp"],
                    "style": "Short & Engaging",
                    "best_for": "Instagram, TikTok"
                },
                {
                    "caption_text": f"✨ {base_text[:120]}... What do you think?",
                    "hashtags": ["#socialmedia", "#content", "#viral", "#trending", "#community"],
                    "style": "Question Hook",
                    "best_for": "Facebook, Instagram"
                },
                {
                    "caption_text": f"💫 {base_text[:130]}... Link in bio!",
                    "hashtags": ["#newpost", "#contentcreator", "#viral", "#trending", "#explore"],
                    "style": "Call-to-Action",
                    "best_for": "All platforms"
                },
                {
                    "caption_text": f"{base_text[:140]}... 🔥",
                    "hashtags": ["#lifestyle", "#inspiration", "#viral", "#trending", "#motivation"],
                    "style": "Inspirational",
                    "best_for": "LinkedIn, Instagram"
                },
                {
                    "caption_text": f"This! 👏 {base_text[:120]}...",
                    "hashtags": ["#relatable", "#real", "#viral", "#trending", "#mood"],
                    "style": "Relatable",
                    "best_for": "X, TikTok"
                }
            ]
        
        return {
            "post_id": request.post_id,
            "captions": captions if isinstance(captions, list) else [captions],
            "generated_at": datetime.now(timezone.utc).isoformat()
        }
    except Exception as e:
        logging.error(f"Caption generation error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Caption generation failed: {str(e)}")

@api_router.post("/composer/generate-thumbnail")
async def generate_thumbnail(request: ThumbnailGenerateRequest):
    try:
        # Initialize image generator
        image_gen = OpenAIImageGeneration(api_key=EMERGENT_LLM_KEY)
        
        # Generate image
        images = await image_gen.generate_images(
            prompt=f"Professional social media thumbnail: {request.prompt}. Style: {request.style}, high quality, modern design, eye-catching",
            model="gpt-image-1",
            number_of_images=1
        )
        
        if images and len(images) > 0:
            # Convert to base64
            image_base64 = base64.b64encode(images[0]).decode('utf-8')
            thumbnail_url = f"data:image/png;base64,{image_base64}"
            
            # Update post with thumbnail
            await db.posts.update_one(
                {"id": request.post_id},
                {"$set": {"thumbnail_url": thumbnail_url, "updated_at": datetime.now(timezone.utc).isoformat()}}
            )
            
            return {
                "post_id": request.post_id,
                "thumbnail_url": thumbnail_url,
                "generated_at": datetime.now(timezone.utc).isoformat()
            }
        else:
            raise HTTPException(status_code=500, detail="No image was generated")
    except Exception as e:
        logging.error(f"Thumbnail generation error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Thumbnail generation failed: {str(e)}")

@api_router.post("/composer/schedule")
async def schedule_post(request: ScheduleRequest):
    try:
        scheduled_datetime = datetime.fromisoformat(request.scheduled_for.replace('Z', '+00:00'))
        
        result = await db.posts.update_one(
            {"id": request.post_id},
            {"$set": {
                "scheduled_for": scheduled_datetime.isoformat(),
                "status": "scheduled",
                "updated_at": datetime.now(timezone.utc).isoformat()
            }}
        )
        
        if result.modified_count == 0:
            raise HTTPException(status_code=404, detail="Post not found")
        
        return {
            "message": "Post scheduled successfully",
            "post_id": request.post_id,
            "scheduled_for": scheduled_datetime.isoformat()
        }
    except Exception as e:
        logging.error(f"Schedule error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.post("/composer/publish/{post_id}")
async def publish_post(post_id: str):
    try:
        # Get post
        post = await db.posts.find_one({"id": post_id}, {"_id": 0})
        if not post:
            raise HTTPException(status_code=404, detail="Post not found")
        
        # In production, integrate with actual social media APIs
        # For now, mark as published
        result = await db.posts.update_one(
            {"id": post_id},
            {"$set": {
                "status": "published",
                "published_at": datetime.now(timezone.utc).isoformat(),
                "updated_at": datetime.now(timezone.utc).isoformat()
            }}
        )
        
        return {
            "message": "Post published successfully",
            "post_id": post_id,
            "platforms": post.get('platforms', []),
            "published_at": datetime.now(timezone.utc).isoformat()
        }
    except Exception as e:
        logging.error(f"Publish error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.patch("/composer/update-caption/{post_id}")
async def update_caption(post_id: str, caption: str = Body(..., embed=True)):
    try:
        result = await db.posts.update_one(
            {"id": post_id},
            {"$set": {"caption": caption, "updated_at": datetime.now(timezone.utc).isoformat()}}
        )
        
        if result.modified_count == 0:
            raise HTTPException(status_code=404, detail="Post not found")
        
        return {"message": "Caption updated", "post_id": post_id}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@api_router.patch("/composer/update-platforms/{post_id}")
async def update_platforms(post_id: str, platforms: List[str] = Body(..., embed=True)):
    try:
        result = await db.posts.update_one(
            {"id": post_id},
            {"$set": {"platforms": platforms, "updated_at": datetime.now(timezone.utc).isoformat()}}
        )
        
        if result.modified_count == 0:
            raise HTTPException(status_code=404, detail="Post not found")
        
        return {"message": "Platforms updated", "post_id": post_id}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# ==================== POSTS & CALENDAR ====================

@api_router.get("/posts/{user_id}")
async def get_user_posts(user_id: str, status: Optional[str] = None):
    try:
        query = {"user_id": user_id}
        if status:
            query["status"] = status
        
        posts = await db.posts.find(query, {"_id": 0}).sort("created_at", -1).to_list(100)
        return {"posts": posts}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/posts/detail/{post_id}")
async def get_post_detail(post_id: str):
    try:
        post = await db.posts.find_one({"id": post_id}, {"_id": 0})
        if not post:
            raise HTTPException(status_code=404, detail="Post not found")
        return post
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/calendar/{user_id}")
async def get_calendar_posts(user_id: str):
    try:
        posts = await db.posts.find(
            {"user_id": user_id, "status": {"$in": ["scheduled", "published"]}},
            {"_id": 0}
        ).to_list(200)
        
        return {"posts": posts}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# ==================== ANALYTICS ====================

@api_router.get("/analytics/{user_id}")
async def get_analytics(user_id: str):
    try:
        # Get all posts for user
        posts = await db.posts.find({"user_id": user_id}, {"_id": 0}).to_list(1000)
        
        total_posts = len(posts)
        scheduled = len([p for p in posts if p.get('status') == 'scheduled'])
        published = len([p for p in posts if p.get('status') == 'published'])
        
        # Simulate analytics (in production, fetch from social APIs)
        analytics = Analytics(
            total_posts=total_posts,
            scheduled_posts=scheduled,
            published_posts=published,
            total_impressions=published * 1250,  # Mock data
            total_engagement=published * 87,  # Mock data
            engagement_rate=6.96  # Mock data
        )
        
        # Get recent posts with mock analytics
        recent_posts = posts[:5]
        for post in recent_posts:
            if post.get('status') == 'published':
                post['analytics'] = {
                    "impressions": 1250,
                    "likes": 45,
                    "comments": 12,
                    "shares": 8,
                    "clicks": 22
                }
        
        return {
            "summary": analytics.model_dump(),
            "recent_posts": recent_posts
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# ==================== BRAND KIT ====================

@api_router.post("/brandkit")
async def create_brandkit(brandkit_data: BrandKitCreate):
    try:
        # Check if user already has a brand kit
        existing = await db.brandkits.find_one({"user_id": brandkit_data.user_id}, {"_id": 0})
        if existing:
            raise HTTPException(status_code=400, detail="Brand kit already exists. Use update endpoint.")
        
        brandkit = BrandKit(**brandkit_data.model_dump())
        doc = brandkit.model_dump()
        doc['created_at'] = doc['created_at'].isoformat()
        
        await db.brandkits.insert_one(doc)
        return {"message": "Brand kit created", "brandkit": brandkit.model_dump()}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/brandkit/{user_id}")
async def get_brandkit(user_id: str):
    try:
        brandkit = await db.brandkits.find_one({"user_id": user_id}, {"_id": 0})
        if not brandkit:
            return {"brandkit": None}
        return {"brandkit": brandkit}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@api_router.put("/brandkit/{user_id}")
async def update_brandkit(user_id: str, updates: Dict[str, Any]):
    try:
        result = await db.brandkits.update_one(
            {"user_id": user_id},
            {"$set": updates}
        )
        
        if result.modified_count == 0 and result.matched_count == 0:
            raise HTTPException(status_code=404, detail="Brand kit not found")
        
        return {"message": "Brand kit updated"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# ==================== SOCIAL ACCOUNTS ====================

@api_router.get("/social/accounts/{user_id}")
async def get_social_accounts(user_id: str):
    try:
        accounts = await db.social_accounts.find({"user_id": user_id}, {"_id": 0}).to_list(20)
        return {"accounts": accounts}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# Helper function for social authentication
async def create_or_login_social_user(platform: str, platform_user_id: str, email: str, name: str, profile_pic: str = None):
    """
    Create new user or login existing user via social authentication
    Returns user object
    """
    # Check if user exists with this social platform ID
    existing_user = await db.users.find_one({
        f"social_accounts.{platform}": platform_user_id
    }, {"_id": 0})
    
    if existing_user:
        # User exists, return user data
        return {
            "id": existing_user['id'],
            "email": existing_user.get('email', email),
            "name": existing_user['name'],
            "subscription_tier": existing_user.get('subscription_tier', 'free'),
            "social_login": True,
            "platform": platform
        }
    
    # Check if user exists with this email
    existing_email_user = await db.users.find_one({"email": email}, {"_id": 0})
    
    if existing_email_user:
        # User exists with email, link social account
        user_id = existing_email_user['id']
        await db.users.update_one(
            {"id": user_id},
            {"$set": {f"social_accounts.{platform}": platform_user_id}}
        )
        return {
            "id": user_id,
            "email": existing_email_user['email'],
            "name": existing_email_user['name'],
            "subscription_tier": existing_email_user.get('subscription_tier', 'free'),
            "social_login": True,
            "platform": platform
        }
    
    # Create new user
    new_user = User(
        email=email,
        name=name,
        password=f"social_{platform}_{secrets.token_urlsafe(16)}",  # Random password for social users
        subscription_tier="free"
    )
    
    user_doc = new_user.model_dump()
    user_doc['created_at'] = user_doc['created_at'].isoformat()
    user_doc[f'social_accounts'] = {platform: platform_user_id}
    
    await db.users.insert_one(user_doc)
    
    return {
        "id": new_user.id,
        "email": new_user.email,
        "name": new_user.name,
        "subscription_tier": new_user.subscription_tier,
        "social_login": True,
        "platform": platform
    }

@api_router.get("/social/oauth-url/{platform}")
async def get_oauth_url(platform: str, user_id: str):
    """
    Returns OAuth URL for platform connection
    """
    from urllib.parse import urlencode
    import secrets
    
    if platform in ['instagram', 'facebook']:
        # Real OAuth for Instagram/Facebook
        params = {
            'client_id': os.environ.get('FACEBOOK_APP_ID'),
            'redirect_uri': f"{os.environ.get('OAUTH_REDIRECT_BASE_URL')}/api/social/callback/{platform}",
            'scope': 'instagram_basic,instagram_content_publish,pages_show_list,pages_read_engagement,pages_manage_posts' if platform == 'instagram' else 'pages_manage_posts,pages_read_engagement',
            'response_type': 'code',
            'state': user_id
        }
        oauth_url = f"https://www.facebook.com/v18.0/dialog/oauth?{urlencode(params)}"
        return {
            "platform": platform,
            "oauth_url": oauth_url,
            "mock_mode": False
        }
    elif platform == 'x':
        # Real OAuth for X (Twitter)
        # Generate PKCE challenge
        code_verifier = secrets.token_urlsafe(32)
        
        # Store code_verifier temporarily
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
        return {
            "platform": platform,
            "oauth_url": oauth_url,
            "mock_mode": False
        }
    elif platform == 'youtube':
        # Real OAuth for YouTube
        # Generate and store state
        state = secrets.token_urlsafe(32)
        
        await db.oauth_state.insert_one({
            "user_id": user_id,
            "platform": "youtube",
            "state": state,
            "created_at": datetime.now(timezone.utc).isoformat()
        })
        
        params = {
            'client_id': os.environ.get('YOUTUBE_CLIENT_ID'),
            'redirect_uri': f"{os.environ.get('OAUTH_REDIRECT_BASE_URL')}/api/social/callback/youtube",
            'response_type': 'code',
            'scope': 'https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly',
            'access_type': 'offline',
            'state': state,
            'prompt': 'consent'
        }
        
        oauth_url = f"https://accounts.google.com/o/oauth2/v2/auth?{urlencode(params)}"
        return {
            "platform": platform,
            "oauth_url": oauth_url,
            "mock_mode": False
        }
    elif platform == 'tiktok':
        # Real OAuth for TikTok
        # Generate and store state (using csrf_state as per TikTok docs)
        csrf_state = secrets.token_urlsafe(32)
        
        await db.oauth_state.insert_one({
            "user_id": user_id,
            "platform": "tiktok",
            "state": csrf_state,
            "created_at": datetime.now(timezone.utc).isoformat()
        })
        
        params = {
            'client_key': os.environ.get('TIKTOK_CLIENT_KEY'),
            'redirect_uri': f"{os.environ.get('OAUTH_REDIRECT_BASE_URL')}/api/social/callback/tiktok",
            'response_type': 'code',
            'scope': 'user.info.basic,video.upload',
            'state': csrf_state
        }
        
        oauth_url = f"https://www.tiktok.com/v2/auth/authorize/?{urlencode(params)}"
        return {
            "platform": platform,
            "oauth_url": oauth_url,
            "mock_mode": False
        }
    elif platform == 'whatsapp':
        # WhatsApp uses token-based auth (from Meta Business Suite)
        # No OAuth flow needed - directly connect with token
        return {
            "platform": platform,
            "oauth_url": "#",
            "instructions": "WhatsApp uses token-based authentication. Connect directly.",
            "mock_mode": False,
            "direct_connect": True
        }
    else:
        # Mock mode for other platforms
        oauth_urls = {
            "linkedin": "https://www.linkedin.com/oauth/v2/authorization"
        }
        
        return {
            "platform": platform,
            "oauth_url": oauth_urls.get(platform, "#"),
            "instructions": f"Connect your {platform.title()} account. OAuth not yet configured.",
            "mock_mode": True
        }

@api_router.post("/social/connect")
async def connect_platform(user_id: str = Body(...), platform: str = Body(...)):
    """
    Connect platform - for token-based platforms like WhatsApp
    """
    try:
        # Handle WhatsApp specially (token-based, not OAuth)
        if platform == 'whatsapp':
            import requests
            
            # Get WhatsApp Business Account info using the token
            access_token = os.environ.get('WHATSAPP_ACCESS_TOKEN')
            phone_number_id = os.environ.get('WHATSAPP_PHONE_NUMBER_ID', 'not_configured')
            
            # Verify token by making a test API call
            verify_url = f"https://graph.facebook.com/v18.0/{phone_number_id}"
            headers = {'Authorization': f'Bearer {access_token}'}
            
            try:
                response = requests.get(verify_url, headers=headers)
                if response.status_code == 200:
                    wa_data = response.json()
                    display_name = wa_data.get('display_phone_number', 'WhatsApp Business')
                    verified_name = wa_data.get('verified_name', 'WhatsApp')
                else:
                    # Token valid but can't get details, use defaults
                    display_name = 'WhatsApp Business'
                    verified_name = 'WhatsApp'
            except:
                display_name = 'WhatsApp Business'
                verified_name = 'WhatsApp'
            
            # Check if already connected
            existing = await db.social_accounts.find_one({
                "user_id": user_id,
                "platform": "whatsapp"
            })
            
            if existing:
                # Update existing
                await db.social_accounts.update_one(
                    {"user_id": user_id, "platform": "whatsapp"},
                    {"$set": {
                        "account_name": verified_name,
                        "account_handle": display_name,
                        "is_connected": True,
                        "access_token": access_token,
                        "platform_user_id": phone_number_id
                    }}
                )
            else:
                # Create new
                account = SocialAccount(
                    user_id=user_id,
                    platform='whatsapp',
                    account_name=verified_name,
                    account_handle=display_name,
                    profile_pic_url='https://upload.wikimedia.org/wikipedia/commons/6/6b/WhatsApp.svg',
                    is_connected=True,
                    access_token=access_token,
                    platform_user_id=phone_number_id
                )
                
                doc = account.model_dump()
                doc['created_at'] = doc['created_at'].isoformat()
                if doc.get('token_expires_at'):
                    doc['token_expires_at'] = doc['token_expires_at'].isoformat()
                
                await db.social_accounts.insert_one(doc)
            
            return {
                "message": "WhatsApp connected successfully",
                "account": {
                    "platform": "whatsapp",
                    "account_name": verified_name,
                    "account_handle": display_name
                }
            }
        
        # Check if already connected (for other platforms)
        existing = await db.social_accounts.find_one({
            "user_id": user_id,
            "platform": platform
        }, {"_id": 0})
        
        if existing:
            return {
                "message": f"{platform} already connected",
                "account": existing
            }
        
        # Mock account data (in production, fetch from platform API)
        mock_handles = {
            "instagram": "@yourhandle",
            "facebook": "Your Name",
            "x": "@yourhandle",
            "linkedin": "Your Name",
            "youtube": "Your Channel",
            "tiktok": "@yourhandle",
            "whatsapp": "+1234567890"
        }
        
        account = SocialAccount(
            user_id=user_id,
            platform=platform,
            account_name=mock_handles.get(platform, f"{platform}_account"),
            account_handle=mock_handles.get(platform),
            profile_pic_url=f"https://ui-avatars.com/api/?name={platform}&background=6365F1&color=fff",
            is_connected=True
        )
        
        doc = account.model_dump()
        doc['created_at'] = doc['created_at'].isoformat()
        if doc.get('token_expires_at'):
            doc['token_expires_at'] = doc['token_expires_at'].isoformat()
        
        await db.social_accounts.insert_one(doc)
        
        return {
            "message": f"{platform} connected successfully",
            "account": account.model_dump()
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@api_router.delete("/social/disconnect/{account_id}")
async def disconnect_platform(account_id: str):
    """Disconnect a social account"""
    try:
        result = await db.social_accounts.delete_one({"id": account_id})
        if result.deleted_count == 0:
            raise HTTPException(status_code=404, detail="Account not found")
        return {"message": "Account disconnected successfully"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ==================== WEBHOOKS ====================

@api_router.get("/social/webhook/whatsapp")
async def whatsapp_webhook_verify(
    hub_mode: str = Query(alias="hub.mode"),
    hub_challenge: str = Query(alias="hub.challenge"),
    hub_verify_token: str = Query(alias="hub.verify_token")
):
    """
    WhatsApp webhook verification endpoint (GET request)
    Meta will call this to verify the webhook during setup
    """
    verify_token = os.environ.get('META_WEBHOOK_VERIFY_TOKEN')
    
    # Check if the mode is subscribe and the verify token matches
    if hub_mode == "subscribe" and hub_verify_token == verify_token:
        logging.info("WhatsApp webhook verified successfully")
        # Respond with the challenge token to verify the webhook
        return int(hub_challenge)
    else:
        logging.error(f"WhatsApp webhook verification failed. Mode: {hub_mode}, Token match: {hub_verify_token == verify_token}")
        raise HTTPException(status_code=403, detail="Verification failed")

@api_router.post("/social/webhook/whatsapp")
async def whatsapp_webhook_events(request: Request):
    """
    WhatsApp webhook events endpoint (POST request)
    Receives messages, status updates, and other events from WhatsApp Business API
    """
    try:
        body = await request.json()
        logging.info(f"WhatsApp webhook event received: {json.dumps(body)}")
        
        # Process webhook events
        if body.get("object") == "whatsapp_business_account":
            entries = body.get("entry", [])
            
            for entry in entries:
                changes = entry.get("changes", [])
                
                for change in changes:
                    value = change.get("value", {})
                    
                    # Handle different event types
                    if "messages" in value:
                        messages = value.get("messages", [])
                        for message in messages:
                            # Store incoming message in database for tracking
                            await db.whatsapp_messages.insert_one({
                                "message_id": message.get("id"),
                                "from": message.get("from"),
                                "timestamp": message.get("timestamp"),
                                "type": message.get("type"),
                                "text": message.get("text", {}).get("body"),
                                "received_at": datetime.now(timezone.utc).isoformat()
                            })
                            logging.info(f"Stored incoming WhatsApp message from {message.get('from')}")
                    
                    if "statuses" in value:
                        statuses = value.get("statuses", [])
                        for status in statuses:
                            # Update post status based on delivery status
                            message_id = status.get("id")
                            status_type = status.get("status")  # sent, delivered, read, failed
                            
                            # Update any posts that match this message_id
                            await db.posts.update_many(
                                {"platform_message_id": message_id},
                                {"$set": {
                                    "delivery_status": status_type,
                                    "status_updated_at": datetime.now(timezone.utc).isoformat()
                                }}
                            )
                            logging.info(f"Updated WhatsApp message {message_id} status to {status_type}")
        
        # Return 200 OK to acknowledge receipt
        return {"status": "success"}
        
    except Exception as e:
        logging.error(f"WhatsApp webhook error: {str(e)}")
        # Still return 200 to avoid Meta retrying
        return {"status": "error", "message": str(e)}

# ==================== OAUTH CALLBACKS ====================

@api_router.get("/social/callback/instagram")
async def instagram_oauth_callback(code: str, state: str):
    """Handle Instagram OAuth callback"""
    from urllib.parse import urlencode
    from fastapi.responses import RedirectResponse
    import requests
    
    user_id = state
    
    try:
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
            logging.error(f"Failed to get access token: {data}")
            html_content = """
            <!DOCTYPE html>
            <html>
            <head><title>Error</title></head>
            <body>
                <script>
                    if (window.opener) {
                        window.opener.postMessage({type: 'oauth-error', platform: 'instagram', error: 'auth_failed'}, '*');
                        setTimeout(() => window.close(), 1500);
                    }
                </script>
                <p>Authentication failed. This window will close...</p>
            </body>
            </html>
            """
            return HTMLResponse(content=html_content)
        
        access_token = data['access_token']
        
        # Get user's Facebook pages
        pages_response = requests.get(
            "https://graph.facebook.com/v18.0/me/accounts",
            params={'access_token': access_token}
        )
        pages = pages_response.json().get('data', [])
        
        if not pages:
            html_content = """
            <!DOCTYPE html>
            <html>
            <head><title>Error</title></head>
            <body>
                <script>
                    if (window.opener) {
                        window.opener.postMessage({type: 'oauth-error', platform: 'instagram', error: 'no_pages'}, '*');
                        setTimeout(() => window.close(), 2000);
                    }
                </script>
                <p style="text-align: center; font-family: Arial;">No Facebook Page found. Please create a Page first.<br>This window will close...</p>
            </body>
            </html>
            """
            return HTMLResponse(content=html_content)
        
        # Get first page (or you can let user select later)
        page = pages[0]
        page_id = page['id']
        page_token = page['access_token']
        
        # Get Instagram Business Account linked to this page
        ig_response = requests.get(
            f"https://graph.facebook.com/v18.0/{page_id}",
            params={
                'fields': 'instagram_business_account',
                'access_token': page_token
            }
        )
        ig_data = ig_response.json()
        
        if 'instagram_business_account' not in ig_data:
            html_content = """
            <!DOCTYPE html>
            <html>
            <head><title>Error</title></head>
            <body>
                <script>
                    if (window.opener) {
                        window.opener.postMessage({type: 'oauth-error', platform: 'instagram', error: 'no_instagram'}, '*');
                        setTimeout(() => window.close(), 2000);
                    }
                </script>
                <p style="text-align: center; font-family: Arial;">No Instagram Business Account linked to your Page.<br>This window will close...</p>
            </body>
            </html>
            """
            return HTMLResponse(content=html_content)
        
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
        
        # Check if account already exists
        existing = await db.social_accounts.find_one({
            "user_id": user_id,
            "platform": "instagram"
        })
        
        if existing:
            # Update existing
            await db.social_accounts.update_one(
                {"user_id": user_id, "platform": "instagram"},
                {"$set": {
                    "account_name": profile.get('username'),
                    "account_handle": f"@{profile.get('username')}",
                    "profile_pic_url": profile.get('profile_picture_url'),
                    "is_connected": True,
                    "access_token": page_token,
                    "token_expires_at": (datetime.now(timezone.utc) + timedelta(days=60)).isoformat()
                }}
            )
        else:
            # Create new account
            account = SocialAccount(
                user_id=user_id,
                platform='instagram',
                account_name=profile.get('username'),
                account_handle=f"@{profile.get('username')}",
                profile_pic_url=profile.get('profile_picture_url'),
                is_connected=True,
                access_token=page_token,
                token_expires_at=datetime.now(timezone.utc) + timedelta(days=60)
            )
            
            doc = account.model_dump()
            doc['created_at'] = doc['created_at'].isoformat()
            doc['token_expires_at'] = doc['token_expires_at'].isoformat()
            
            await db.social_accounts.insert_one(doc)
        
        # Return HTML that closes popup and notifies parent
        html_content = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <title>Instagram Connected</title>
            <style>
                body {{
                    font-family: 'Inter', sans-serif;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    height: 100vh;
                    margin: 0;
                    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                    color: white;
                }}
                .container {{
                    text-align: center;
                    padding: 40px;
                    background: rgba(255, 255, 255, 0.1);
                    backdrop-filter: blur(10px);
                    border-radius: 20px;
                    border: 1px solid rgba(255, 255, 255, 0.2);
                }}
                .success-icon {{
                    font-size: 60px;
                    margin-bottom: 20px;
                }}
                h1 {{
                    font-size: 24px;
                    margin-bottom: 10px;
                }}
                p {{
                    font-size: 14px;
                    opacity: 0.9;
                }}
            </style>
        </head>
        <body>
            <div class="container">
                <div class="success-icon">✅</div>
                <h1>Instagram Connected!</h1>
                <p>This window will close automatically...</p>
            </div>
            <script>
                // Send message to parent window
                if (window.opener) {{
                    window.opener.postMessage({{
                        type: 'oauth-success',
                        platform: 'instagram',
                        username: '{profile.get('username')}'
                    }}, '*');
                    setTimeout(() => window.close(), 1500);
                }}
            </script>
        </body>
        </html>
        """
        return HTMLResponse(content=html_content)
        
    except Exception as e:
        logging.error(f"Instagram OAuth error: {str(e)}")
        html_content = f"""
        <!DOCTYPE html>
        <html>
        <head><title>Error</title></head>
        <body>
            <script>
                if (window.opener) {{
                    window.opener.postMessage({{type: 'oauth-error', platform: 'instagram', error: 'oauth_failed'}}, '*');
                    setTimeout(() => window.close(), 2000);
                }}
            </script>
            <p style="text-align: center; font-family: Arial;">Connection failed: {str(e)}<br>This window will close...</p>
        </body>
        </html>
        """
        return HTMLResponse(content=html_content)

@api_router.get("/social/callback/facebook")
async def facebook_oauth_callback(code: str, state: str):
    """Handle Facebook OAuth callback"""
    from urllib.parse import urlencode
    from fastapi.responses import RedirectResponse
    import requests
    
    user_id = state
    
    try:
        # Exchange code for token
        token_url = "https://graph.facebook.com/v18.0/oauth/access_token"
        params = {
            'client_id': os.environ.get('FACEBOOK_APP_ID'),
            'client_secret': os.environ.get('FACEBOOK_APP_SECRET'),
            'redirect_uri': f"{os.environ.get('OAUTH_REDIRECT_BASE_URL')}/api/social/callback/facebook",
            'code': code
        }
        
        response = requests.get(token_url, params=params)
        data = response.json()
        
        if 'access_token' not in data:
            html_content = """
            <!DOCTYPE html>
            <html>
            <head><title>Error</title></head>
            <body>
                <script>
                    if (window.opener) {
                        window.opener.postMessage({type: 'oauth-error', platform: 'facebook', error: 'auth_failed'}, '*');
                        setTimeout(() => window.close(), 1500);
                    }
                </script>
                <p style="text-align: center; font-family: Arial;">Authentication failed.<br>This window will close...</p>
            </body>
            </html>
            """
            return HTMLResponse(content=html_content)
        
        access_token = data['access_token']
        
        # Get user's pages
        pages_response = requests.get(
            "https://graph.facebook.com/v18.0/me/accounts",
            params={'access_token': access_token}
        )
        pages = pages_response.json().get('data', [])
        
        if not pages:
            html_content = """
            <!DOCTYPE html>
            <html>
            <head><title>Error</title></head>
            <body>
                <script>
                    if (window.opener) {
                        window.opener.postMessage({type: 'oauth-error', platform: 'facebook', error: 'no_pages'}, '*');
                        setTimeout(() => window.close(), 2000);
                    }
                </script>
                <p style="text-align: center; font-family: Arial;">No Facebook Page found. Please create a Page first.<br>This window will close...</p>
            </body>
            </html>
            """
            return HTMLResponse(content=html_content)
        
        page = pages[0]
        
        # Check if account already exists
        existing = await db.social_accounts.find_one({
            "user_id": user_id,
            "platform": "facebook"
        })
        
        if existing:
            # Update existing
            await db.social_accounts.update_one(
                {"user_id": user_id, "platform": "facebook"},
                {"$set": {
                    "account_name": page['name'],
                    "account_handle": page['name'],
                    "profile_pic_url": f"https://graph.facebook.com/{page['id']}/picture",
                    "is_connected": True,
                    "access_token": page['access_token'],
                    "token_expires_at": (datetime.now(timezone.utc) + timedelta(days=60)).isoformat()
                }}
            )
        else:
            # Create new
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
        
        # Return HTML that closes popup and notifies parent
        html_content = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <title>Facebook Connected</title>
            <style>
                body {{
                    font-family: 'Inter', sans-serif;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    height: 100vh;
                    margin: 0;
                    background: linear-gradient(135deg, #1877F2 0%, #0A66C2 100%);
                    color: white;
                }}
                .container {{
                    text-align: center;
                    padding: 40px;
                    background: rgba(255, 255, 255, 0.1);
                    backdrop-filter: blur(10px);
                    border-radius: 20px;
                    border: 1px solid rgba(255, 255, 255, 0.2);
                }}
                .success-icon {{
                    font-size: 60px;
                    margin-bottom: 20px;
                }}
                h1 {{
                    font-size: 24px;
                    margin-bottom: 10px;
                }}
                p {{
                    font-size: 14px;
                    opacity: 0.9;
                }}
            </style>
        </head>
        <body>
            <div class="container">
                <div class="success-icon">✅</div>
                <h1>Facebook Connected!</h1>
                <p>This window will close automatically...</p>
            </div>
            <script>
                // Send message to parent window
                if (window.opener) {{
                    window.opener.postMessage({{
                        type: 'oauth-success',
                        platform: 'facebook',
                        pageName: '{page['name']}'
                    }}, '*');
                    setTimeout(() => window.close(), 1500);
                }}
            </script>
        </body>
        </html>
        """
        return HTMLResponse(content=html_content)
        
    except Exception as e:
        logging.error(f"Facebook OAuth error: {str(e)}")
        html_content = f"""
        <!DOCTYPE html>
        <html>
        <head><title>Error</title></head>
        <body>
            <script>
                if (window.opener) {{
                    window.opener.postMessage({{type: 'oauth-error', platform: 'facebook', error: 'oauth_failed'}}, '*');
                    setTimeout(() => window.close(), 2000);
                }}
            </script>
            <p style="text-align: center; font-family: Arial;">Connection failed: {str(e)}<br>This window will close...</p>
        </body>
        </html>
        """
        return HTMLResponse(content=html_content)

@api_router.get("/social/callback/x")
async def x_oauth_callback(code: str, state: str):
    """Handle X (Twitter) OAuth callback"""
    import requests
    import base64
    from fastapi.responses import RedirectResponse
    
    user_id = state
    
    try:
        # Get code_verifier
        oauth_state = await db.oauth_state.find_one({
            "user_id": user_id,
            "platform": "x"
        })
        
        if not oauth_state:
            html_content = """
            <!DOCTYPE html>
            <html>
            <head><title>Error</title></head>
            <body>
                <script>
                    if (window.opener) {
                        window.opener.postMessage({type: 'oauth-error', platform: 'x', error: 'oauth_state_not_found'}, '*');
                        setTimeout(() => window.close(), 2000);
                    }
                </script>
                <p style="text-align: center; font-family: Arial;">OAuth state not found.<br>This window will close...</p>
            </body>
            </html>
            """
            return HTMLResponse(content=html_content)
        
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
            logging.error(f"Failed to get X access token: {token_data}")
            html_content = """
            <!DOCTYPE html>
            <html>
            <head><title>Error</title></head>
            <body>
                <script>
                    if (window.opener) {
                        window.opener.postMessage({type: 'oauth-error', platform: 'x', error: 'auth_failed'}, '*');
                        setTimeout(() => window.close(), 1500);
                    }
                </script>
                <p style="text-align: center; font-family: Arial;">Authentication failed.<br>This window will close...</p>
            </body>
            </html>
            """
            return HTMLResponse(content=html_content)
        
        access_token = token_data['access_token']
        refresh_token = token_data.get('refresh_token')
        
        # Get user info
        me_response = requests.get(
            "https://api.twitter.com/2/users/me",
            headers={'Authorization': f'Bearer {access_token}'},
            params={'user.fields': 'profile_image_url,username'}
        )
        user_data = me_response.json()['data']
        
        # Check if account already exists
        existing = await db.social_accounts.find_one({
            "user_id": user_id,
            "platform": "x"
        })
        
        if existing:
            # Update existing
            await db.social_accounts.update_one(
                {"user_id": user_id, "platform": "x"},
                {"$set": {
                    "account_name": user_data['username'],
                    "account_handle": f"@{user_data['username']}",
                    "profile_pic_url": user_data.get('profile_image_url'),
                    "is_connected": True,
                    "access_token": access_token,
                    "refresh_token": refresh_token,
                    "token_expires_at": (datetime.now(timezone.utc) + timedelta(hours=2)).isoformat()
                }}
            )
        else:
            # Create new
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
        
        # Return HTML that closes popup and notifies parent
        html_content = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <title>X Connected</title>
            <style>
                body {{
                    font-family: 'Inter', sans-serif;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    height: 100vh;
                    margin: 0;
                    background: linear-gradient(135deg, #000000 0%, #14171A 100%);
                    color: white;
                }}
                .container {{
                    text-align: center;
                    padding: 40px;
                    background: rgba(255, 255, 255, 0.1);
                    backdrop-filter: blur(10px);
                    border-radius: 20px;
                    border: 1px solid rgba(255, 255, 255, 0.2);
                }}
                .success-icon {{
                    font-size: 60px;
                    margin-bottom: 20px;
                }}
                h1 {{
                    font-size: 24px;
                    margin-bottom: 10px;
                }}
                p {{
                    font-size: 14px;
                    opacity: 0.9;
                }}
            </style>
        </head>
        <body>
            <div class="container">
                <div class="success-icon">✅</div>
                <h1>X Connected!</h1>
                <p>This window will close automatically...</p>
            </div>
            <script>
                // Send message to parent window
                if (window.opener) {{
                    window.opener.postMessage({{
                        type: 'oauth-success',
                        platform: 'x',
                        username: '{user_data['username']}'
                    }}, '*');
                    setTimeout(() => window.close(), 1500);
                }}
            </script>
        </body>
        </html>
        """
        return HTMLResponse(content=html_content)
        
    except Exception as e:
        logging.error(f"X OAuth error: {str(e)}")
        html_content = f"""
        <!DOCTYPE html>
        <html>
        <head><title>Error</title></head>
        <body>
            <script>
                if (window.opener) {{
                    window.opener.postMessage({{type: 'oauth-error', platform: 'x', error: 'oauth_failed'}}, '*');
                    setTimeout(() => window.close(), 2000);
                }}
            </script>
            <p style="text-align: center; font-family: Arial;">Connection failed: {str(e)}<br>This window will close...</p>
        </body>
        </html>
        """
        return HTMLResponse(content=html_content)


@api_router.get("/social/callback/youtube")
async def youtube_oauth_callback(code: str, state: str):
    """Handle YouTube OAuth callback"""
    import requests
    
    try:
        # Verify state
        oauth_state = await db.oauth_state.find_one({
            "state": state,
            "platform": "youtube"
        })
        
        if not oauth_state:
            html_content = """
            <!DOCTYPE html>
            <html>
            <head><title>Error</title></head>
            <body>
                <script>
                    if (window.opener) {
                        window.opener.postMessage({type: 'oauth-error', platform: 'youtube', error: 'invalid_state'}, '*');
                        setTimeout(() => window.close(), 2000);
                    }
                </script>
                <p style="text-align: center; font-family: Arial;">Invalid state. This window will close...</p>
            </body>
            </html>
            """
            return HTMLResponse(content=html_content)
        
        user_id = oauth_state['user_id']
        
        # Exchange code for tokens
        token_url = "https://oauth2.googleapis.com/token"
        
        data = {
            'code': code,
            'client_id': os.environ.get('YOUTUBE_CLIENT_ID'),
            'client_secret': os.environ.get('YOUTUBE_CLIENT_SECRET'),
            'redirect_uri': f"{os.environ.get('OAUTH_REDIRECT_BASE_URL')}/api/social/callback/youtube",
            'grant_type': 'authorization_code'
        }
        
        response = requests.post(token_url, data=data)
        token_data = response.json()
        
        if 'access_token' not in token_data:
            logging.error(f"Failed to get YouTube access token: {token_data}")
            html_content = """
            <!DOCTYPE html>
            <html>
            <head><title>Error</title></head>
            <body>
                <script>
                    if (window.opener) {
                        window.opener.postMessage({type: 'oauth-error', platform: 'youtube', error: 'auth_failed'}, '*');
                        setTimeout(() => window.close(), 1500);
                    }
                </script>
                <p style="text-align: center; font-family: Arial;">Authentication failed.<br>This window will close...</p>
            </body>
            </html>
            """
            return HTMLResponse(content=html_content)
        
        access_token = token_data['access_token']
        refresh_token = token_data.get('refresh_token')
        expires_in = token_data.get('expires_in', 3600)
        
        # Get channel info using YouTube Data API
        from googleapiclient.discovery import build
        from google.oauth2.credentials import Credentials
        
        credentials = Credentials(token=access_token)
        youtube = build('youtube', 'v3', credentials=credentials)
        
        # Get channel info
        channels_response = youtube.channels().list(
            part='snippet,contentDetails,statistics',
            mine=True
        ).execute()
        
        if not channels_response.get('items'):
            html_content = """
            <!DOCTYPE html>
            <html>
            <head><title>Error</title></head>
            <body>
                <script>
                    if (window.opener) {
                        window.opener.postMessage({type: 'oauth-error', platform: 'youtube', error: 'no_channel'}, '*');
                        setTimeout(() => window.close(), 2000);
                    }
                </script>
                <p style="text-align: center; font-family: Arial;">No YouTube channel found.<br>This window will close...</p>
            </body>
            </html>
            """
            return HTMLResponse(content=html_content)
        
        channel = channels_response['items'][0]
        channel_id = channel['id']
        channel_title = channel['snippet']['title']
        channel_thumbnail = channel['snippet']['thumbnails']['default']['url']
        
        # Check if account already exists
        existing = await db.social_accounts.find_one({
            "user_id": user_id,
            "platform": "youtube"
        })
        
        if existing:
            # Update existing
            await db.social_accounts.update_one(
                {"user_id": user_id, "platform": "youtube"},
                {"$set": {
                    "account_name": channel_title,
                    "account_handle": f"@{channel['snippet'].get('customUrl', channel_id)}",
                    "profile_pic_url": channel_thumbnail,
                    "is_connected": True,
                    "access_token": access_token,
                    "refresh_token": refresh_token,
                    "token_expires_at": (datetime.now(timezone.utc) + timedelta(seconds=expires_in)).isoformat(),
                    "platform_user_id": channel_id
                }}
            )
        else:
            # Create new
            account = SocialAccount(
                user_id=user_id,
                platform='youtube',
                account_name=channel_title,
                account_handle=f"@{channel['snippet'].get('customUrl', channel_id)}",
                profile_pic_url=channel_thumbnail,
                is_connected=True,
                access_token=access_token,
                refresh_token=refresh_token,
                token_expires_at=datetime.now(timezone.utc) + timedelta(seconds=expires_in),
                platform_user_id=channel_id
            )
            
            doc = account.model_dump()
            doc['created_at'] = doc['created_at'].isoformat()
            doc['token_expires_at'] = doc['token_expires_at'].isoformat()
            
            await db.social_accounts.insert_one(doc)
        
        # Clean up oauth_state
        await db.oauth_state.delete_one({"state": state, "platform": "youtube"})
        
        # Return HTML that closes popup and notifies parent
        html_content = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <title>YouTube Connected</title>
            <style>
                body {{
                    font-family: 'Inter', sans-serif;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    height: 100vh;
                    margin: 0;
                    background: linear-gradient(135deg, #FF0000 0%, #CC0000 100%);
                    color: white;
                }}
                .container {{
                    text-align: center;
                    padding: 40px;
                    background: rgba(255, 255, 255, 0.1);
                    backdrop-filter: blur(10px);
                    border-radius: 20px;
                    border: 1px solid rgba(255, 255, 255, 0.2);
                }}
                .success-icon {{
                    font-size: 60px;
                    margin-bottom: 20px;
                }}
                h1 {{
                    font-size: 24px;
                    margin-bottom: 10px;
                }}
                p {{
                    font-size: 14px;
                    opacity: 0.9;
                }}
            </style>
        </head>
        <body>
            <div class="container">
                <div class="success-icon">✅</div>
                <h1>YouTube Connected!</h1>
                <p>Channel: {channel_title}</p>
                <p>This window will close automatically...</p>
            </div>
            <script>
                // Send message to parent window
                if (window.opener) {{
                    window.opener.postMessage({{
                        type: 'oauth-success',
                        platform: 'youtube',
                        channel: '{channel_title}'
                    }}, '*');
                    setTimeout(() => window.close(), 1500);
                }}
            </script>
        </body>
        </html>
        """
        return HTMLResponse(content=html_content)
        
    except Exception as e:
        logging.error(f"YouTube OAuth error: {str(e)}")
        html_content = f"""
        <!DOCTYPE html>
        <html>
        <head><title>Error</title></head>
        <body>
            <script>
                if (window.opener) {{
                    window.opener.postMessage({{type: 'oauth-error', platform: 'youtube', error: 'oauth_failed'}}, '*');
                    setTimeout(() => window.close(), 2000);
                }}
            </script>
            <p style="text-align: center; font-family: Arial;">Connection failed: {str(e)}<br>This window will close...</p>
        </body>
        </html>
        """
        return HTMLResponse(content=html_content)


@api_router.get("/social/callback/tiktok")
async def tiktok_oauth_callback(code: str, state: str):
    """Handle TikTok OAuth callback"""
    import requests
    
    try:
        # Verify state
        oauth_state = await db.oauth_state.find_one({
            "state": state,
            "platform": "tiktok"
        })
        
        if not oauth_state:
            html_content = """
            <!DOCTYPE html>
            <html>
            <head><title>Error</title></head>
            <body>
                <script>
                    if (window.opener) {
                        window.opener.postMessage({type: 'oauth-error', platform: 'tiktok', error: 'invalid_state'}, '*');
                        setTimeout(() => window.close(), 2000);
                    }
                </script>
                <p style="text-align: center; font-family: Arial;">Invalid state. This window will close...</p>
            </body>
            </html>
            """
            return HTMLResponse(content=html_content)
        
        user_id = oauth_state['user_id']
        
        # Exchange code for tokens
        token_url = "https://open.tiktokapis.com/v2/oauth/token/"
        
        headers = {
            'Content-Type': 'application/x-www-form-urlencoded',
            'Cache-Control': 'no-cache'
        }
        
        data = {
            'client_key': os.environ.get('TIKTOK_CLIENT_KEY'),
            'client_secret': os.environ.get('TIKTOK_CLIENT_SECRET'),
            'code': code,
            'grant_type': 'authorization_code',
            'redirect_uri': f"{os.environ.get('OAUTH_REDIRECT_BASE_URL')}/api/social/callback/tiktok"
        }
        
        response = requests.post(token_url, headers=headers, data=data)
        token_data = response.json()
        
        if 'access_token' not in token_data:
            logging.error(f"Failed to get TikTok access token: {token_data}")
            html_content = """
            <!DOCTYPE html>
            <html>
            <head><title>Error</title></head>
            <body>
                <script>
                    if (window.opener) {
                        window.opener.postMessage({type: 'oauth-error', platform: 'tiktok', error: 'auth_failed'}, '*');
                        setTimeout(() => window.close(), 1500);
                    }
                </script>
                <p style="text-align: center; font-family: Arial;">Authentication failed.<br>This window will close...</p>
            </body>
            </html>
            """
            return HTMLResponse(content=html_content)
        
        access_token = token_data['access_token']
        refresh_token = token_data.get('refresh_token')
        expires_in = token_data.get('expires_in', 86400)  # TikTok tokens typically expire in 24 hours
        open_id = token_data.get('open_id')
        
        # Get user info using TikTok API
        user_info_url = "https://open.tiktokapis.com/v2/user/info/"
        user_info_headers = {
            'Authorization': f'Bearer {access_token}',
            'Content-Type': 'application/json'
        }
        user_info_data = {
            'fields': 'open_id,union_id,avatar_url,display_name,username'
        }
        
        user_response = requests.post(user_info_url, headers=user_info_headers, json=user_info_data)
        user_info = user_response.json()
        
        if user_response.status_code != 200 or 'data' not in user_info:
            logging.error(f"Failed to get TikTok user info: {user_info}")
            # Continue with basic info from token
            display_name = "TikTok User"
            username = open_id
            avatar_url = None
        else:
            user_data = user_info['data']['user']
            display_name = user_data.get('display_name', 'TikTok User')
            username = user_data.get('username', open_id)
            avatar_url = user_data.get('avatar_url')
        
        # Check if account already exists
        existing = await db.social_accounts.find_one({
            "user_id": user_id,
            "platform": "tiktok"
        })
        
        if existing:
            # Update existing
            await db.social_accounts.update_one(
                {"user_id": user_id, "platform": "tiktok"},
                {"$set": {
                    "account_name": display_name,
                    "account_handle": f"@{username}",
                    "profile_pic_url": avatar_url,
                    "is_connected": True,
                    "access_token": access_token,
                    "refresh_token": refresh_token,
                    "token_expires_at": (datetime.now(timezone.utc) + timedelta(seconds=expires_in)).isoformat(),
                    "platform_user_id": open_id
                }}
            )
        else:
            # Create new
            account = SocialAccount(
                user_id=user_id,
                platform='tiktok',
                account_name=display_name,
                account_handle=f"@{username}",
                profile_pic_url=avatar_url,
                is_connected=True,
                access_token=access_token,
                refresh_token=refresh_token,
                token_expires_at=datetime.now(timezone.utc) + timedelta(seconds=expires_in),
                platform_user_id=open_id
            )
            
            doc = account.model_dump()
            doc['created_at'] = doc['created_at'].isoformat()
            doc['token_expires_at'] = doc['token_expires_at'].isoformat()
            
            await db.social_accounts.insert_one(doc)
        
        # Clean up oauth_state
        await db.oauth_state.delete_one({"state": state, "platform": "tiktok"})
        
        # Return HTML that closes popup and notifies parent
        html_content = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <title>TikTok Connected</title>
            <style>
                body {{
                    font-family: 'Inter', sans-serif;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    height: 100vh;
                    margin: 0;
                    background: linear-gradient(135deg, #000000 0%, #fe2c55 100%);
                    color: white;
                }}
                .container {{
                    text-align: center;
                    padding: 40px;
                    background: rgba(255, 255, 255, 0.1);
                    backdrop-filter: blur(10px);
                    border-radius: 20px;
                    border: 1px solid rgba(255, 255, 255, 0.2);
                }}
                .success-icon {{
                    font-size: 60px;
                    margin-bottom: 20px;
                }}
                h1 {{
                    font-size: 24px;
                    margin-bottom: 10px;
                }}
                p {{
                    font-size: 14px;
                    opacity: 0.9;
                }}
            </style>
        </head>
        <body>
            <div class="container">
                <div class="success-icon">✅</div>
                <h1>TikTok Connected!</h1>
                <p>Account: {display_name}</p>
                <p>This window will close automatically...</p>
            </div>
            <script>
                // Send message to parent window
                if (window.opener) {{
                    window.opener.postMessage({{
                        type: 'oauth-success',
                        platform: 'tiktok',
                        username: '{username}'
                    }}, '*');
                    setTimeout(() => window.close(), 1500);
                }}
            </script>
        </body>
        </html>
        """
        return HTMLResponse(content=html_content)
        
    except Exception as e:
        logging.error(f"TikTok OAuth error: {str(e)}")
        html_content = f"""
        <!DOCTYPE html>
        <html>
        <head><title>Error</title></head>
        <body>
            <script>
                if (window.opener) {{
                    window.opener.postMessage({{type: 'oauth-error', platform: 'tiktok', error: 'oauth_failed'}}, '*');
                    setTimeout(() => window.close(), 2000);
                }}
            </script>
            <p style="text-align: center; font-family: Arial;">Connection failed: {str(e)}<br>This window will close...</p>
        </body>
        </html>
        """
        return HTMLResponse(content=html_content)

# ==================== TEAM ====================

@api_router.post("/team/invite")
async def invite_team_member(user_id: str = Body(...), member_email: EmailStr = Body(...), role: str = Body("editor")):
    try:
        member = TeamMember(user_id=user_id, member_email=member_email, role=role)
        doc = member.model_dump()
        doc['invited_at'] = doc['invited_at'].isoformat()
        
        await db.team_members.insert_one(doc)
        return {"message": "Team member invited", "member": member.model_dump()}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/team/{user_id}")
async def get_team_members(user_id: str):
    try:
        members = await db.team_members.find({"user_id": user_id}, {"_id": 0}).to_list(50)
        return {"members": members}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# Include the router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()