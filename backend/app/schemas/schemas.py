from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List, Any, Dict
from datetime import datetime

# User Schemas
class UserBase(BaseModel):
    email: EmailStr
    full_name: Optional[str] = None

class UserCreate(UserBase):
    password: str = Field(..., min_length=6)

class UserOut(UserBase):
    id: int
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True

# Token Schemas
class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    user_id: Optional[str] = None

# Social Connection Schemas
class SocialConnectionCreate(BaseModel):
    platform: str
    access_token: str
    refresh_token: Optional[str] = None
    expires_at: Optional[datetime] = None

class SocialConnectionOut(BaseModel):
    id: int
    platform: str
    account_name: Optional[str] = None
    account_avatar: Optional[str] = None
    connected_at: datetime

    class Config:
        from_attributes = True

# Post Metric Schemas
class PostMetricOut(BaseModel):
    id: int
    platform: str
    post_id: str
    title: Optional[str] = None
    content_snippet: Optional[str] = None
    views: int
    likes: int
    comments: int
    shares: int
    sentiment: str
    published_at: Optional[datetime] = None
    synced_at: datetime

    class Config:
        from_attributes = True

# AI Memory Schemas
class AIMemoryUpdate(BaseModel):
    key: str
    value: str

class AIMemoryOut(BaseModel):
    id: int
    key: str
    value: str
    updated_at: datetime

    class Config:
        from_attributes = True

# AI Service Request/Response Schemas
class ContentGenerationRequest(BaseModel):
    platform: str
    topic: str
    tone: Optional[str] = "professional"
    keywords: Optional[List[str]] = []
    additional_guidelines: Optional[str] = None

class ContentGenerationResponse(BaseModel):
    generated_text: str
    key_ideas: List[str]
    hashtags: List[str]

class AnalyticsInsightResponse(BaseModel):
    why_successful: str
    why_failed: str
    what_to_publish_next: str
    suggested_hashtags: List[str]
    optimal_posting_time: str
