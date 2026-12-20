"""Server-side YouTube OAuth helpers.

Secrets and bearer tokens are never returned to the browser or written to logs.
"""
from __future__ import annotations

from typing import Any
import base64
import hashlib
import secrets
import httpx
from cryptography.fernet import Fernet, InvalidToken

from app.core.config import settings
from app.services.youtube_service import consume_youtube_data_api_quota

GOOGLE_AUTHORIZATION_ENDPOINT = "https://accounts.google.com/o/oauth2/v2/auth"
GOOGLE_TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token"
GOOGLE_REVOCATION_ENDPOINT = "https://oauth2.googleapis.com/revoke"
YOUTUBE_CHANNELS_ENDPOINT = "https://www.googleapis.com/youtube/v3/channels"

YOUTUBE_OAUTH_SCOPES = (
    "https://www.googleapis.com/auth/youtube.readonly",
    "https://www.googleapis.com/auth/yt-analytics.readonly",
)


class OAuthProviderError(Exception):
    """A safe, non-sensitive provider integration failure."""


class OAuthReauthorizationRequired(OAuthProviderError):
    """Google has rejected a refresh credential and user consent is required again."""


def oauth_is_configured() -> bool:
    if not all((
        settings.GOOGLE_OAUTH_CLIENT_ID,
        settings.GOOGLE_OAUTH_CLIENT_SECRET,
        settings.GOOGLE_OAUTH_REDIRECT_URI,
        settings.OAUTH_TOKEN_ENCRYPTION_KEY,
    )):
        return False
    try:
        _fernet()
    except RuntimeError:
        return False
    return True


def _fernet() -> Fernet:
    key = settings.OAUTH_TOKEN_ENCRYPTION_KEY
    if not key:
        raise RuntimeError("OAuth token encryption is not configured.")
    try:
        return Fernet(key.encode("ascii"))
    except (ValueError, UnicodeEncodeError) as exc:
        raise RuntimeError("OAuth token encryption key is invalid.") from exc


def encrypt_token(value: str) -> str:
    if not value:
        raise ValueError("Cannot encrypt an empty OAuth token.")
    return _fernet().encrypt(value.encode("utf-8")).decode("ascii")


def decrypt_token(value: str) -> str:
    try:
        return _fernet().decrypt(value.encode("ascii")).decode("utf-8")
    except (InvalidToken, ValueError, UnicodeEncodeError) as exc:
        raise ValueError("Stored OAuth credential could not be decrypted.") from exc


def create_pkce_pair() -> tuple[str, str]:
    verifier = secrets.token_urlsafe(64)
    digest = hashlib.sha256(verifier.encode("ascii")).digest()
    challenge = base64.urlsafe_b64encode(digest).rstrip(b"=").decode("ascii")
    return verifier, challenge


def build_authorization_url(state: str, code_challenge: str) -> str:
    from urllib.parse import urlencode

    params = {
        "client_id": settings.GOOGLE_OAUTH_CLIENT_ID,
        "redirect_uri": settings.GOOGLE_OAUTH_REDIRECT_URI,
        "response_type": "code",
        "scope": " ".join(YOUTUBE_OAUTH_SCOPES),
        "access_type": "offline",
        "include_granted_scopes": "true",
        "prompt": "select_account",
        "state": state,
        "code_challenge": code_challenge,
        "code_challenge_method": "S256",
    }
    return f"{GOOGLE_AUTHORIZATION_ENDPOINT}?{urlencode(params)}"


async def exchange_authorization_code(code: str, code_verifier: str) -> dict[str, Any]:
    data = {
        "code": code,
        "client_id": settings.GOOGLE_OAUTH_CLIENT_ID,
        "client_secret": settings.GOOGLE_OAUTH_CLIENT_SECRET,
        "redirect_uri": settings.GOOGLE_OAUTH_REDIRECT_URI,
        "grant_type": "authorization_code",
        "code_verifier": code_verifier,
    }
    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            response = await client.post(GOOGLE_TOKEN_ENDPOINT, data=data)
        if response.status_code != 200:
            raise OAuthProviderError("Google token exchange was rejected.")
        payload = response.json()
    except (httpx.HTTPError, ValueError) as exc:
        raise OAuthProviderError("Google token exchange is temporarily unavailable.") from exc
    if not isinstance(payload, dict) or not payload.get("access_token"):
        raise OAuthProviderError("Google did not return an access token.")
    return payload


async def fetch_owned_channels(access_token: str) -> list[dict[str, Any]]:
    await consume_youtube_data_api_quota("channels")
    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            response = await client.get(
                YOUTUBE_CHANNELS_ENDPOINT,
                params={"part": "id,snippet", "mine": "true", "maxResults": 50},
                headers={"Authorization": f"Bearer {access_token}"},
            )
        if response.status_code == 401:
            raise OAuthReauthorizationRequired("The Google authorization must be renewed.")
        if response.status_code != 200:
            raise OAuthProviderError("YouTube could not confirm the authorized channel.")
        payload = response.json()
    except (httpx.HTTPError, ValueError) as exc:
        raise OAuthProviderError("YouTube channel lookup is temporarily unavailable.") from exc
    if not isinstance(payload, dict):
        raise OAuthProviderError("YouTube returned an unexpected channel response.")
    items = payload.get("items", [])
    if not isinstance(items, list):
        raise OAuthProviderError("YouTube returned an unexpected channel response.")
    return [
        item for item in items
        if isinstance(item, dict) and item.get("id") and isinstance(item.get("snippet"), dict)
    ]


async def revoke_google_token(token: str) -> bool:
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.post(GOOGLE_REVOCATION_ENDPOINT, data={"token": token})
        return response.status_code == 200
    except httpx.HTTPError:
        return False


async def refresh_access_token(refresh_token: str) -> dict[str, Any]:
    """Exchange a stored refresh token for a short-lived access token."""
    data = {
        "client_id": settings.GOOGLE_OAUTH_CLIENT_ID,
        "client_secret": settings.GOOGLE_OAUTH_CLIENT_SECRET,
        "refresh_token": refresh_token,
        "grant_type": "refresh_token",
    }
    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            response = await client.post(GOOGLE_TOKEN_ENDPOINT, data=data)
        if response.status_code == 400:
            try:
                error_code = response.json().get("error")
            except (ValueError, AttributeError):
                error_code = None
            if error_code == "invalid_grant":
                raise OAuthReauthorizationRequired("The Google authorization must be renewed.")
        if response.status_code != 200:
            raise OAuthProviderError("Google rejected the refresh token.")
        payload = response.json()
    except (httpx.HTTPError, ValueError) as exc:
        raise OAuthProviderError("Google token refresh is temporarily unavailable.") from exc
    if not isinstance(payload, dict) or not payload.get("access_token"):
        raise OAuthProviderError("Google did not return a refreshed access token.")
    return payload
