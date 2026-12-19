from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
import secrets
import hmac

from ..core.database import get_db
from ..core.security import verify_password, get_password_hash, create_access_token, decode_access_token
from app.core.config import settings
from app.core.audit import record_security_event
from app.models.models import User
from app.schemas.schemas import UserCreate, UserOut

router = APIRouter(prefix="/auth", tags=["Authentication"])
PRIVACY_POLICY_VERSION = "2026-12-20-v2"
TERMS_VERSION = "2026-12-20-v2"
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login", auto_error=False)
ACCESS_COOKIE = "access_token"
CSRF_COOKIE = "csrf_token"
SAFE_METHODS = {"GET", "HEAD", "OPTIONS"}


def _cookie_secure() -> bool:
    return settings.COOKIE_SECURE or settings.APP_ENV.lower() == "production" or settings.COOKIE_SAMESITE.lower() == "none"


def _set_session_cookies(response: Response, access_token: str) -> str:
    csrf_token = secrets.token_urlsafe(32)
    max_age = settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60
    common = {"max_age": max_age, "secure": _cookie_secure(), "samesite": settings.COOKIE_SAMESITE.lower(), "path": "/"}
    response.set_cookie(ACCESS_COOKIE, access_token, httponly=True, **common)
    response.set_cookie(CSRF_COOKIE, csrf_token, httponly=False, **common)
    return csrf_token


def _clear_session_cookies(response: Response) -> None:
    common = {"secure": _cookie_secure(), "samesite": "lax", "path": "/"}
    response.delete_cookie(ACCESS_COOKIE, httponly=True, **common)
    response.delete_cookie(CSRF_COOKIE, httponly=False, **common)


def _validate_browser_csrf(request: Request) -> None:
    # Non-browser API clients normally omit Origin and may use bearer tokens.
    origin = request.headers.get("Origin")
    if not origin:
        return
    if origin not in settings.BACKEND_CORS_ORIGINS:
        raise HTTPException(status_code=403, detail="Origin is not allowed.")
    csrf_cookie = request.cookies.get(CSRF_COOKIE, "")
    csrf_header = request.headers.get("X-CSRF-Token", "")
    if not csrf_cookie or not csrf_header or not hmac.compare_digest(csrf_cookie, csrf_header):
        raise HTTPException(status_code=403, detail="CSRF validation failed.")


async def get_current_user(
    request: Request,
    token: str | None = Depends(oauth2_scheme),
    db: AsyncSession = Depends(get_db),
) -> User:
    # Browser sessions use an HttpOnly cookie and a double-submit CSRF token.
    if request.method.upper() not in SAFE_METHODS and request.headers.get("Origin"):
        _validate_browser_csrf(request)
    if token is None:
        token = request.cookies.get(ACCESS_COOKIE)

    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    user_id = decode_access_token(token) if token else None
    if user_id is None:
        raise credentials_exception
    result = await db.execute(select(User).filter(User.id == int(user_id)))
    user = result.scalars().first()
    if user is None or not getattr(user, "is_active", True):
        raise credentials_exception
    policy_exempt_paths = {
        "/api/v1/auth/me",
        "/api/v1/auth/accept-policy",
        "/api/v1/auth/logout",
    }
    if request.url.path not in policy_exempt_paths and (
        user.privacy_policy_version != PRIVACY_POLICY_VERSION
        or user.terms_version != TERMS_VERSION
    ):
        raise HTTPException(
            status_code=403,
            detail="Please review and accept the current NextTake Privacy Policy before using the service.",
        )
    return user


@router.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
async def register(request: Request, user_in: UserCreate, db: AsyncSession = Depends(get_db)):
    _validate_browser_csrf(request)
    if not user_in.accept_privacy_policy or not user_in.accept_terms:
        raise HTTPException(status_code=400, detail="You must accept the NextTake Privacy Policy before creating an account.")
    result = await db.execute(select(User).filter(User.email == user_in.email))
    existing_user = result.scalars().first()
    if existing_user:
        raise HTTPException(status_code=400, detail="The user with this email already exists in the system.")
    db_user = User(
        email=user_in.email,
        hashed_password=get_password_hash(user_in.password),
        full_name=user_in.full_name,
        privacy_policy_accepted_at=datetime.now(timezone.utc),
        privacy_policy_version=PRIVACY_POLICY_VERSION,
        terms_accepted_at=datetime.now(timezone.utc),
        terms_version=TERMS_VERSION,
    )
    db.add(db_user)
    await db.flush()
    await record_security_event(db, request, "auth.registered", user_id=db_user.id)
    await db.commit()
    return db_user


@router.post("/login")
async def login(
    request: Request,
    response: Response,
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: AsyncSession = Depends(get_db),
):
    _validate_browser_csrf(request)
    result = await db.execute(select(User).filter(User.email == form_data.username))
    user = result.scalars().first()
    if not user or not verify_password(form_data.password, user.hashed_password):
        await record_security_event(db, request, "auth.login_failed", details={"reason": "invalid_credentials"})
        await db.commit()
        raise HTTPException(status_code=401, detail="Incorrect email or password")
    if not getattr(user, "is_active", True):
        await record_security_event(db, request, "auth.login_failed", user_id=user.id, details={"reason": "inactive_account"})
        await db.commit()
        raise HTTPException(status_code=401, detail="Inactive user")
    csrf_token = _set_session_cookies(response, create_access_token(subject=user.id))
    await record_security_event(db, request, "auth.login_succeeded", user_id=user.id)
    await db.commit()
    return {"authenticated": True, "token_type": "cookie", "csrf_token": csrf_token}



@router.get("/csrf")
async def get_csrf_token(request: Request, response: Response):
    # CSRF tokens are not authentication credentials. Returning this value
    # allows a separately hosted frontend to set the required request header.
    token = request.cookies.get(CSRF_COOKIE)
    if not token:
        token = secrets.token_urlsafe(32)
        response.set_cookie(
            CSRF_COOKIE, token,
            max_age=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
            secure=_cookie_secure(), httponly=False,
            samesite=settings.COOKIE_SAMESITE.lower(), path="/",
        )
    return {"csrf_token": token}


@router.post("/logout")
async def logout(request: Request, response: Response, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    _clear_session_cookies(response)
    await record_security_event(db, request, "auth.logout", user_id=current_user.id)
    await db.commit()
    return {"authenticated": False, "message": "Signed out."}


@router.get("/me", response_model=UserOut)
async def read_users_me(current_user: User = Depends(get_current_user)):
    return current_user


@router.post("/accept-policy")
async def accept_current_privacy_policy(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    current_user.privacy_policy_accepted_at = datetime.now(timezone.utc)
    current_user.privacy_policy_version = PRIVACY_POLICY_VERSION
    current_user.terms_accepted_at = datetime.now(timezone.utc)
    current_user.terms_version = TERMS_VERSION
    await db.commit()
    return {
        "accepted": True,
        "policy_version": PRIVACY_POLICY_VERSION,
        "terms_version": TERMS_VERSION,
        "accepted_at": current_user.privacy_policy_accepted_at,
    }
