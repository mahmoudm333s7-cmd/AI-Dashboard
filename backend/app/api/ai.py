from fastapi import APIRouter, Depends, HTTPException, File, UploadFile
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from typing import List, Dict, Any
from app.core.database import get_db
from app.api.auth import get_current_user
from app.models.models import User, AIMemory, PostMetric
from app.schemas.schemas import (
    ContentGenerationRequest, 
    ContentGenerationResponse, 
    AnalyticsInsightResponse, 
    AIMemoryOut, 
    AIMemoryUpdate
)
from app.services.ai_service import AIService, VoiceAIService
from app.core.provider_limits import enforce_gemini_budget

router = APIRouter(prefix="/ai", tags=["AI Copilot & Services"])

async def get_user_memories(user_id: int, db: AsyncSession) -> Dict[str, str]:
    result = await db.execute(select(AIMemory).filter(AIMemory.user_id == user_id))
    mems = result.scalars().all()
    return {m.key: m.value for m in mems}

@router.post("/generate", response_model=ContentGenerationResponse)
async def generate_social_content(req: ContentGenerationRequest, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    await enforce_gemini_budget(current_user.id)
    memories = await get_user_memories(current_user.id, db)
    return await AIService.generate_content(req, memories)

@router.get("/insights", response_model=AnalyticsInsightResponse)
async def get_dashboard_insights(platform: str, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    # Retrieve user metrics for analysis
    metrics_result = await db.execute(
        select(PostMetric).filter(
            PostMetric.user_id == current_user.id, 
            PostMetric.platform == platform.lower()
        )
    )
    metrics_list = []
    for m in metrics_result.scalars().all():
        metrics_list.append({
            "title": m.title,
            "views": m.views,
            "likes": m.likes,
            "comments": m.comments,
            "shares": m.shares,
            "sentiment": m.sentiment
        })
        
    if not metrics_list:
        raise HTTPException(
            status_code=404, 
            detail=f"Please connect your {platform} account first to harvest historical posts for analytics!"
        )
        
    return await AIService.get_analytics_insights(platform, metrics_list)

@router.post("/chat")
async def chat_with_assistant(payload: Dict[str, Any], current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    query = payload.get("query", "")
    if not query:
        raise HTTPException(status_code=400, detail="Query cannot be empty.")
        
    await enforce_gemini_budget(current_user.id)
    memories = await get_user_memories(current_user.id, db)
    chat_history = payload.get("history", []) # List of messages: [{"role": "user", "content": "..."}]
    
    reply = await AIService.get_ai_chat_response(query, chat_history, memories)
    return {"reply": reply}

@router.post("/voice")
async def voice_assistant(file: UploadFile = File(...), current_user: User = Depends(get_current_user)):
    audio_bytes = await file.read()
    if not audio_bytes:
         raise HTTPException(status_code=400, detail="Empty audio file provided.")
    return await VoiceAIService.process_voice_stream(audio_bytes)

# Memory endpoints (setting style, guidelines, target audience)
@router.get("/memory", response_model=List[AIMemoryOut])
async def list_ai_memories(current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(AIMemory).filter(AIMemory.user_id == current_user.id))
    return result.scalars().all()

@router.post("/memory", response_model=AIMemoryOut)
async def update_ai_memory(update: AIMemoryUpdate, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(AIMemory).filter(
            AIMemory.user_id == current_user.id,
            AIMemory.key == update.key
        )
    )
    mem = result.scalars().first()
    
    if mem:
        mem.value = update.value
    else:
        mem = AIMemory(
            user_id=current_user.id,
            key=update.key,
            value=update.value
        )
        db.add(mem)
        
    await db.flush()
    return mem
