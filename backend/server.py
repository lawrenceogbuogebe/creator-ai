from fastapi import FastAPI, APIRouter, HTTPException, UploadFile, File, Form, Body
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import base64
from io import BytesIO
from PIL import Image
import json

from emergentintegrations.llm.chat import LlmChat, UserMessage
from emergentintegrations.llm.openai.image_generation import OpenAIImageGeneration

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
        
        # Analyze image context if media exists
        image_context = ""
        if post.get('media_url') and post.get('media_type') == 'image':
            # Use GPT-4o Vision for image analysis
            vision_chat = LlmChat(
                api_key=EMERGENT_LLM_KEY,
                session_id=f"vision-{request.post_id}",
                system_message="You are an expert at analyzing images for social media context. Describe what you see in detail: setting, mood, objects, people, colors, and suggest the best content angle (e.g., birthday celebration, wedding, business promo, lifestyle, thirst trap, motivational, product launch, etc.)."
            ).with_model("openai", "gpt-4o")
            
            vision_message = UserMessage(
                text="Analyze this image and describe the context, mood, and best social media angle.",
                image_url=post['media_url']
            )
            
            image_context = await vision_chat.send_message(vision_message)
        
        # Generate captions with image context
        caption_prompt = f"""Generate 5 viral, human-sounding social media captions for platforms: {', '.join(request.platforms)}.

IMAGE CONTEXT: {image_context if image_context else 'No image provided'}
USER CONTEXT: {request.prompt}
TONE: {request.tone}
LENGTH: {request.length}

IMPORTANT RULES:
- Sound natural and human, NOT AI-generated
- Use minimal emojis (max 2-3 per caption, and only when natural)
- Match the vibe of the image context (birthday, wedding, business, lifestyle, thirst trap, etc.)
- Be engaging and viral-worthy
- Include platform-specific best practices
- Vary the style across all 5 captions

Return ONLY valid JSON array with this exact structure:
[
  {{
    "caption_text": "the actual caption text here",
    "hashtags": ["hashtag1", "hashtag2", "hashtag3", "hashtag4", "hashtag5"],
    "style": "description of this variation style",
    "best_for": "which platforms this works best for"
  }}
]"""
        
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"caption-{request.post_id}",
            system_message="You are a viral social media expert. Generate authentic, human-sounding captions."
        ).with_model("openai", "gpt-4o")
        
        user_message = UserMessage(text=caption_prompt)
        response = await chat.send_message(user_message)
        
        # Parse response - try to extract JSON
        try:
            # Try to parse as JSON
            if isinstance(response, str):
                # Remove markdown code blocks if present
                clean_response = response.strip()
                if clean_response.startswith('```'):
                    lines = clean_response.split('\n')
                    clean_response = '\n'.join(lines[1:-1]) if len(lines) > 2 else clean_response
                    clean_response = clean_response.replace('```json', '').replace('```', '').strip()
                
                captions = json.loads(clean_response)
            else:
                captions = response
        except:
            # Fallback: generate simple variations
            captions = [
                {
                    "caption_text": f"Variation {i+1}: {response[:100] if isinstance(response, str) else 'Generated caption'}",
                    "hashtags": ["#viral", "#content", "#socialmedia", "#creative", "#trending"],
                    "emoji_count": 3,
                    "reason": "AI-generated variation"
                }
                for i in range(5)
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

@api_router.get("/social/oauth-url/{platform}")
async def get_oauth_url(platform: str, user_id: str):
    """
    Returns OAuth URL for platform connection
    In production, this would return actual OAuth URLs with client IDs
    """
    oauth_urls = {
        "instagram": "https://api.instagram.com/oauth/authorize",
        "facebook": "https://www.facebook.com/v18.0/dialog/oauth",
        "x": "https://twitter.com/i/oauth2/authorize",
        "linkedin": "https://www.linkedin.com/oauth/v2/authorization",
        "youtube": "https://accounts.google.com/o/oauth2/v2/auth",
        "tiktok": "https://www.tiktok.com/auth/authorize",
        "whatsapp": "https://www.whatsapp.com/oauth/authorize"
    }
    
    # For MVP, return a mock URL with instructions
    return {
        "platform": platform,
        "oauth_url": oauth_urls.get(platform, "#"),
        "instructions": f"Connect your {platform.title()} account. In production, this will redirect to {platform} OAuth.",
        "mock_mode": True
    }

@api_router.post("/social/connect")
async def connect_platform(user_id: str = Body(...), platform: str = Body(...)):
    """
    Simulate OAuth callback - stores connected account
    In production, this receives OAuth code and exchanges for tokens
    """
    try:
        # Check if already connected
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