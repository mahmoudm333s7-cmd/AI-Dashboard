from pydantic import BaseModel, Field
from typing import List, Dict, Any, Optional
from datetime import datetime

class ProfileArchitectOutput(BaseModel):
    skills: List[str] = Field(..., description="Extract of all professional and technical skills")
    roles: List[str] = Field(..., description="Chronological job roles/titles")
    achievements: List[str] = Field(..., description="Key professional achievements and metrics")
    summary: str = Field(..., description="Professional profile executive summary")

class ATSAnalystOutput(BaseModel):
    ats_score: int = Field(..., ge=0, le=100, description="ATS Score out of 100")
    skills_match: List[str] = Field(..., description="List of matched skills from the JD")
    skills_missing: List[str] = Field(..., description="List of missing skills required by the JD")
    formatting_feedback: List[str] = Field(..., description="Feedback on CV formatting, structure, and readability")
    star_methodology_feedback: List[str] = Field(..., description="Feedback on usage of STAR methodology in accomplishments")
    overall_suggestions: List[str] = Field(..., description="Detailed step-by-step suggestions for CV improvement")

class MicroLearningStep(BaseModel):
    topic: str = Field(..., description="Skill or topic name")
    resource_type: str = Field(..., description="Type of resource (e.g. Course, Article, Project)")
    estimated_time: str = Field(..., description="Estimated time to complete (e.g. 2 hours, 1 week)")
    description: str = Field(..., description="Brief description of the activity")

class SkillGapOutput(BaseModel):
    gap_skills: List[str] = Field(..., description="List of skills that are missing/deficient")
    micro_learning_path: List[MicroLearningStep] = Field(..., description="A step-by-step learning guide to bridge gaps")

class StarStory(BaseModel):
    original: str = Field(..., description="Original CV description line")
    star_version: str = Field(..., description="Revised description rewritten using the STAR (Situation, Task, Action, Result) format")

class BrandingCoachOutput(BaseModel):
    star_achievements: List[StarStory] = Field(..., description="List of original achievements transformed to the STAR method")

class CareerAnalysisResponse(BaseModel):
    profile: Optional[ProfileArchitectOutput] = None
    ats: Optional[ATSAnalystOutput] = None
    skill_gap: Optional[SkillGapOutput] = None
    branding: Optional[BrandingCoachOutput] = None
    has_jd: bool = False
    timestamp: datetime = Field(default_factory=datetime.utcnow)

class CareerTaskStatusResponse(BaseModel):
    task_id: str
    status: str  # pending, processing, completed, failed
    progress: int  # 0 to 100
    error: Optional[str] = None
    result: Optional[CareerAnalysisResponse] = None
