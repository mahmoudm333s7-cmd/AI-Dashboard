from pydantic import BaseModel, EmailStr
from datetime import datetime
from typing import List, Dict, Any, Optional

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    full_name: str | None = None
    accept_privacy_policy: bool = False
    accept_terms: bool = False

class UserOut(BaseModel):
    id: int
    email: EmailStr
    full_name: str | None = None
    is_active: bool = True
    privacy_policy_accepted_at: datetime | None = None
    privacy_policy_version: str | None = None
    terms_accepted_at: datetime | None = None
    terms_version: str | None = None
    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str

class ContentGenerationRequest(BaseModel):
    platform: str
    topic: str
    tone: Optional[str] = None
    keywords: List[str] = []
    additional_guidelines: Optional[str] = None

class ContentGenerationResponse(BaseModel):
    generated_text: str
    key_ideas: List[str] = []
    hashtags: List[str] = []

class AnalyticsInsightResponse(BaseModel):
    why_successful: str
    why_failed: str
    what_to_publish_next: str
    suggested_hashtags: List[str] = []
    optimal_posting_time: str

class AIMemoryOut(BaseModel):
    id: int
    user_id: int
    key: str
    value: str
    updated_at: datetime
    class Config:
        from_attributes = True

class AIMemoryUpdate(BaseModel):
    key: str
    value: str

class SocialConnectionOut(BaseModel):
    id: int
    user_id: int
    platform: str
    account_name: Optional[str] = None
    account_avatar: Optional[str] = None
    connected_at: datetime
    class Config:
        from_attributes = True

class PostMetricOut(BaseModel):
    id: int
    user_id: int
    platform: str
    post_id: str
    title: Optional[str] = None
    content_snippet: Optional[str] = None
    views: int = 0
    likes: int = 0
    comments: int = 0
    shares: int = 0
    sentiment: str = "neutral"
    published_at: Optional[datetime] = None
    synced_at: datetime
    class Config:
        from_attributes = True

