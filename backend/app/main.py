from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import auth, ai, social, career
from app.core.database import Base, engine
from app.models.models import User, SocialConnection, PostMetric, AIMemory, SocialToken, AIChatLog

app = FastAPI(title="AI Dashboard API", version="0.1.0")

# CORS configuration (allow all for development)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
async def on_startup():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

# Include routers
app.include_router(auth.router, prefix="/api/v1")
app.include_router(ai.router, prefix="/api/v1")
app.include_router(social.router, prefix="/api/v1")
app.include_router(career.router, prefix="/api/v1")

# Root endpoint
@app.get("/")
async def root():
    return {"message": "AI Dashboard API is running"}
