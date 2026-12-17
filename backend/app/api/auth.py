from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
import secrets
import hmac

from ..core.database import get_db
from ..core.security import verify_password, get_password_hash, create_access_token, decode_access_token
from app.core.config import settings
from app.models.models import User
from app.schemas.schemas import UserCreate, UserOut

router = APIRouter(prefix="/auth", tags=["Authentication"])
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


async def get_current_user(
    request: Request,
    token: str | None = Depends(oauth2_scheme),
    db: AsyncSession = Depends(get_db),
) -> User:
    # Bearer auth remains supported for non-browser clients. Browser sessions
    # use an HttpOnly cookie and a double-submit CSRF token on unsafe methods.
    if token is None:
        token = request.cookies.get(ACCESS_COOKIE)
        if token and request.method.upper() not in SAFE_METHODS:
            csrf_cookie = request.cookies.get(CSRF_COOKIE, "")
            csrf_header = request.headers.get("X-CSRF-Token", "")
            if not csrf_cookie or not csrf_header or not hmac.compare_digest(csrf_cookie, csrf_header):
                raise HTTPException(status_code=403, detail="CSRF validation failed.")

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
    return user


@router.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
async def register(user_in: UserCreate, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).filter(User.email == user_in.email))
    existing_user = result.scalars().first()
    if existing_user:
        raise HTTPException(status_code=400, detail="The user with this email already exists in the system.")
    db_user = User(
        email=user_in.email,
        hashed_password=get_password_hash(user_in.password),
        full_name=user_in.full_name,
    )
    db.add(db_user)
    await db.flush()
    await db.commit()
    return db_user


@router.post("/login")
async def login(
    response: Response,
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(User).filter(User.email == form_data.username))
    user = result.scalars().first()
    if not user or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Incorrect email or password")
    if not getattr(user, "is_active", True):
        raise HTTPException(status_code=401, detail="Inactive user")
    csrf_token = _set_session_cookies(response, create_access_token(subject=user.id))
    return {"authenticated": True, "token_type": "cookie", "csrf_token": csrf_token}



@router.get("/csrf")
async def get_csrf_token(request: Request):
    # CSRF tokens are not authentication credentials. Returning this value
    # allows a separately hosted frontend to set the required request header.
    return {"csrf_token": request.cookies.get(CSRF_COOKIE)}


@router.post("/logout")
async def logout(response: Response, current_user: User = Depends(get_current_user)):
    _clear_session_cookies(response)
    return {"authenticated": False, "message": "Signed out."}


@router.get("/me", response_model=UserOut)
async def read_users_me(current_user: User = Depends(get_current_user)):
    return current_user
