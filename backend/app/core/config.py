from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import field_validator
from typing import List

class Settings(BaseSettings):
    PROJECT_NAME: str = "Mahmoud Khalaf-Allah Dashboard"
    API_V1_STR: str = "/api/v1"

    # =========================
    # SECURITY
    # =========================
    SECRET_KEY: str = "supersecretkey"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7

    # =========================
    # DATABASE
    # =========================
    DATABASE_URL: str = "sqlite+aiosqlite:///./sql_app.db"

    # =========================
    # REDIS
    # =========================
    REDIS_URL: str = "redis://localhost:6379"

    # =========================
    # AI PROVIDERS
    # =========================
    OPENAI_API_KEY: str = ""
    OPENAI_MODEL: str = "gpt-4.1-mini"
    GEMINI_API_KEY: str = ""
    CLAUDE_API_KEY: str = ""

    # =========================
    # CORS
    # =========================
    BACKEND_CORS_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ]

    @field_validator("BACKEND_CORS_ORIGINS", mode="before")
    @classmethod
    def assemble_cors(cls, v):
        if isinstance(v, str):
            return [i.strip() for i in v.split(",")]
        return v

    model_config = SettingsConfigDict(
        env_file=".env",
        case_sensitive=True,
        extra="ignore",
    )

settings = Settings()
