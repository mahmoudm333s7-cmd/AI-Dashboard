from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import field_validator, model_validator
from typing import List

# Placeholders that must never sign a real token.
INSECURE_SECRET_KEYS = {"", "change-me", "changeme", "supersecretkey", "secret"}

class Settings(BaseSettings):
    PROJECT_NAME: str = "Mahmoud Khalaf-Allah Dashboard"
    API_V1_STR: str = "/api/v1"

    # =========================
    # SECURITY
    # =========================
    SECRET_KEY: str = ""
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7
    COOKIE_SECURE: bool = False
    COOKIE_SAMESITE: str = "lax"

    # =========================
    # DATABASE
    # =========================
    DATABASE_URL: str = "sqlite+aiosqlite:///./sql_app.db"

    # =========================
    # REDIS
    # =========================
    REDIS_URL: str = "redis://localhost:6379"
    YOUTUBE_SYNC_INTERVAL_HOURS: int = 6
    YOUTUBE_SYNC_INITIAL_LOOKBACK_DAYS: int = 30
    YOUTUBE_SYNC_MAX_WINDOW_DAYS: int = 365
    APP_ENV: str = "development"
    AUTO_CREATE_DB_SCHEMA: bool = True
    RATE_LIMIT_ENABLED: bool = True
    RATE_LIMIT_FAIL_CLOSED: bool = False
    TRUSTED_PROXY_IPS: str = ""

    # =========================
    # AI PROVIDERS
    # =========================
    OPENAI_API_KEY: str = ""
    OPENAI_MODEL: str = "gpt-4.1-mini"
    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = "gemini-2.5-flash"
    CLAUDE_API_KEY: str = ""

    # =========================
    # YOUTUBE DATA API
    # =========================
    # Server-side only. Never expose this as a NEXT_PUBLIC variable.
    YOUTUBE_API_KEY: str = ""
    YOUTUBE_CACHE_TTL_SECONDS: int = 600

    # =========================
    # YOUTUBE OWNER OAUTH
    # =========================
    GOOGLE_OAUTH_CLIENT_ID: str = ""
    GOOGLE_OAUTH_CLIENT_SECRET: str = ""
    GOOGLE_OAUTH_REDIRECT_URI: str = "http://localhost:8000/api/v1/oauth/youtube/callback"
    OAUTH_TOKEN_ENCRYPTION_KEY: str = ""
    FRONTEND_BASE_URL: str = "http://localhost:3000"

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
            return [i.strip() for i in v.split(",") if i.strip()]
        return v

    @model_validator(mode="after")
    def check_secret_key(self):
        if self.SECRET_KEY.strip().lower() in INSECURE_SECRET_KEYS:
            raise ValueError(
                "SECRET_KEY is missing or still a placeholder. Copy .env.example to "
                "backend/.env and set a random value: "
                'python -c "import secrets; print(secrets.token_urlsafe(48))"'
            )
        return self

    model_config = SettingsConfigDict(
        env_file=".env",
        case_sensitive=True,
        extra="ignore",
    )

settings = Settings()
