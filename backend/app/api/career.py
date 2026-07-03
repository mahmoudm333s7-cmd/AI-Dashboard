import uuid
import logging
import asyncio
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, BackgroundTasks
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from typing import List, Dict, Any, Optional

from app.core.database import get_db, AsyncSessionLocal
from app.api.auth import get_current_user
from app.models.models import User, CareerAnalysis
from app.schemas.career_schemas import CareerTaskStatusResponse, CareerAnalysisResponse
from app.services.career_agent import CareerAgentService

router = APIRouter(prefix="/career", tags=["Career Architect AI"])

# Global dictionary to track active background tasks
# In production, this can be cached in Redis
tasks_db: Dict[str, Dict[str, Any]] = {}

async def run_agent_analysis_task(task_id: str, cv_text: str, jd_text: Optional[str], user_id: int, filename: str):
    tasks_db[task_id]["status"] = "processing"
    
    async def update_progress(val: int):
        tasks_db[task_id]["progress"] = val

    try:
        # Run agent orchestration
        result: CareerAnalysisResponse = await CareerAgentService.orchestrate(
            cv_text=cv_text,
            jd_text=jd_text,
            progress_callback=update_progress
        )
        
        # Save result to Database
        async with AsyncSessionLocal() as db:
            ats_score = result.ats.ats_score if result.ats else 0
            
            # Serialize analysis response to JSON
            analysis_data = result.dict()
            
            db_analysis = CareerAnalysis(
                user_id=user_id,
                resume_filename=filename,
                jd_title=jd_text[:100] if jd_text else "General Profile Optimization",
                ats_score=ats_score,
                data=analysis_data
            )
            db.add(db_analysis)
            await db.commit()
            
        tasks_db[task_id]["status"] = "completed"
        tasks_db[task_id]["progress"] = 100
        tasks_db[task_id]["result"] = result
        
    except Exception as e:
        logging.exception(f"Error in background task {task_id}")
        tasks_db[task_id]["status"] = "failed"
        tasks_db[task_id]["error"] = str(e)

@router.post("/analyze", response_model=Dict[str, str])
async def start_career_analysis(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    jd: Optional[str] = Form(None),
    current_user: User = Depends(get_current_user)
):
    # Read CV text
    try:
        content_bytes = await file.read()
        cv_text = content_bytes.decode("utf-8", errors="ignore")
    except Exception:
        raise HTTPException(status_code=400, detail="Unable to read text from file. Please upload a valid TXT or decoded resume.")

    if not cv_text.strip():
         raise HTTPException(status_code=400, detail="The uploaded file contains no readable text.")

    # Create task ID
    task_id = str(uuid.uuid4())
    tasks_db[task_id] = {
        "status": "pending",
        "progress": 0,
        "error": None,
        "result": None,
        "timestamp": datetime.now(timezone.utc)
    }

    # Add background task
    background_tasks.add_task(
        run_agent_analysis_task,
        task_id=task_id,
        cv_text=cv_text,
        jd_text=jd,
        user_id=current_user.id,
        filename=file.filename
    )

    return {"task_id": task_id}

@router.get("/task/{task_id}", response_model=CareerTaskStatusResponse)
async def get_task_status(task_id: str, current_user: User = Depends(get_current_user)):
    if task_id not in tasks_db:
        raise HTTPException(status_code=404, detail="Task not found or expired.")
    
    task = tasks_db[task_id]
    return CareerTaskStatusResponse(
        task_id=task_id,
        status=task["status"],
        progress=task["progress"],
        error=task["error"],
        result=task["result"]
    )

@router.get("/history", response_model=List[Dict[str, Any]])
async def get_career_history(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(CareerAnalysis)
        .filter(CareerAnalysis.user_id == current_user.id)
        .order_by(CareerAnalysis.timestamp.desc())
    )
    analyses = result.scalars().all()
    
    return [
        {
            "id": a.id,
            "timestamp": a.timestamp,
            "resume_filename": a.resume_filename,
            "jd_title": a.jd_title,
            "ats_score": a.ats_score,
            "data": a.data
        }
        for a in analyses
    ]
