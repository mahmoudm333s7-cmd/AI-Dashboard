from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from typing import List, Optional
from datetime import datetime, timedelta, timezone
import random
from app.core.database import get_db
from app.api.auth import get_current_user
from app.models.models import User, SocialConnection, PostMetric
from app.schemas.schemas import SocialConnectionOut, PostMetricOut

router = APIRouter(prefix="/social", tags=["Social Accounts & Analytics"])

# Mock Seeder Data to make the dashboard look gorgeous instantly
MOCK_POSTS = {
    "linkedin": [
        {"title": "Building a premium SaaS dashboard with Next.js & FastAPI 🚀", "snippet": "Yesterday, I started rebuilding our core SaaS layout. Here's why visual excellence matters more than you think..."},
        {"title": "Why clean architecture saves you thousands in technical debt", "snippet": "A modular backend allows your team to expand features without breaking the core system. Let's discuss clean structure..."},
        {"title": "The power of micro-interactions in dashboard design ✨", "snippet": "Small hover details, loading transitions, and card glowing borders are what make a product feel highly premium..."},
    ],
    "youtube": [
        {"title": "Next.js 14 + Tailwind CSS: Scaffold a production SaaS in 15 minutes!", "snippet": "Full video tutorial demonstrating how to install and setup Radix components, Framer Motion, and global tokens..."},
        {"title": "Building a real-time AI memory assistant 🧠", "snippet": "Deep dive into using PostgreSQL for relational profiles and Redis for caching conversational memories with Claude & OpenAI..."},
    ],
    "instagram": [
        {"title": "Sleek Dark Mode color harmony 🎨", "snippet": "Using subtle meshes and violet glow borders to create high-contrast, premium dark mode setups. Save this layout for your next UI design!"},
        {"title": "Code structure: Monorepo vs Dual repositories", "snippet": "A visual breakdown of managing frontend and backend side-by-side with Docker Compose and local variables."}
    ],
    "facebook": [
        {"title": "Launching Antigravity AI Dashboard v1.0! 🚀", "snippet": "We are officially live. Our new tool analyzes your social metrics and suggests content topics using specialized AI models."}
    ],
    "gmail": [
        {"title": "Monthly analytics report generated", "snippet": "Your automated report is ready for delivery."}
    ]
}

@router.get("/connections", response_model=List[SocialConnectionOut])
async def get_connections(current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(SocialConnection).filter(SocialConnection.user_id == current_user.id))
    return result.scalars().all()

@router.post("/connect/{platform}", response_model=SocialConnectionOut)
async def connect_social_account(platform: str, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    platform = platform.lower()
    allowed = ["facebook", "instagram", "linkedin", "youtube", "gmail"]
    if platform not in allowed:
        raise HTTPException(status_code=400, detail=f"Platform {platform} is not supported yet.")
    
    # Check if already connected
    result = await db.execute(
        select(SocialConnection).filter(
            SocialConnection.user_id == current_user.id,
            SocialConnection.platform == platform
        )
    )
    conn = result.scalars().first()
    
    # If connection exists, return it, otherwise seed new
    if conn:
        return conn
        
    # Generate premium looking mock avatar and name
    name_opts = {
        "linkedin": f"{current_user.full_name or 'User'} (LinkedIn Professional)",
        "youtube": f"{current_user.full_name or 'User'} Tech Channel",
        "instagram": f"@{current_user.email.split('@')[0]}",
        "facebook": f"{current_user.full_name or 'User'} Tech Page",
        "gmail": current_user.email
    }
    
    avatar_opts = {
        "linkedin": "https://images.unsplash.com/photo-1579546929518-9e396f3cc809?w=150",
        "youtube": "https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?w=150",
        "instagram": "https://images.unsplash.com/photo-1611224885990-ab7363d1f2a9?w=150",
        "facebook": "https://images.unsplash.com/photo-1541872703-74c5e44368f9?w=150",
        "gmail": "https://images.unsplash.com/photo-1557200134-90327ee9fafa?w=150"
    }

    new_conn = SocialConnection(
        user_id=current_user.id,
        platform=platform,
        account_name=name_opts.get(platform, "Active Account"),
        account_avatar=avatar_opts.get(platform, ""),
        access_token="mock-oauth-token-123456",
        expires_at=datetime.now(timezone.utc) + timedelta(days=90)
    )
    db.add(new_conn)
    await db.flush()

    # Seed analytics posts for this platform to light up Recharts immediately!
    posts = MOCK_POSTS.get(platform, [])
    for idx, p in enumerate(posts):
        mock_views = random.randint(1500, 48000)
        mock_likes = int(mock_views * random.uniform(0.04, 0.12))
        mock_comments = int(mock_likes * random.uniform(0.05, 0.18))
        mock_shares = int(mock_likes * random.uniform(0.02, 0.08))
        
        sentiments = ["positive", "neutral"]
        chosen_sentiment = "positive" if mock_likes > 2000 else random.choice(sentiments)

        metric = PostMetric(
            user_id=current_user.id,
            platform=platform,
            post_id=f"post_{platform}_{idx}_{random.randint(100, 999)}",
            title=p["title"],
            content_snippet=p["snippet"],
            views=mock_views,
            likes=mock_likes,
            comments=mock_comments,
            shares=mock_shares,
            sentiment=chosen_sentiment,
            published_at=datetime.now(timezone.utc) - timedelta(days=idx*3 + random.randint(0, 2))
        )
        db.add(metric)
    
    await db.flush()
    return new_conn

@router.delete("/disconnect/{platform}")
async def disconnect_social_account(platform: str, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    platform = platform.lower()
    result = await db.execute(
        select(SocialConnection).filter(
            SocialConnection.user_id == current_user.id,
            SocialConnection.platform == platform
        )
    )
    conn = result.scalars().first()
    if not conn:
        raise HTTPException(status_code=404, detail="Integration not found.")
        
    await db.delete(conn)
    
    # Also delete metrics associated
    metrics_result = await db.execute(
        select(PostMetric).filter(
            PostMetric.user_id == current_user.id,
            PostMetric.platform == platform
        )
    )
    for m in metrics_result.scalars().all():
        await db.delete(m)
        
    return {"status": "success", "message": f"Successfully disconnected {platform}"}

@router.get("/metrics", response_model=List[PostMetricOut])
async def get_post_metrics(platform: Optional[str] = None, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    query = select(PostMetric).filter(PostMetric.user_id == current_user.id)
    if platform:
        query = query.filter(PostMetric.platform == platform.lower())
    
    result = await db.execute(query.order_by(PostMetric.published_at.desc()))
    return result.scalars().all()
