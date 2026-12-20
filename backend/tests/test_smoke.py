"""Smoke tests for the API surface that survives Phase 1.

Runs against a throwaway SQLite file, so it needs no external services.
"""
import os
import tempfile

import pytest

# Configure the app before importing it.
_tmpdir = tempfile.mkdtemp()
os.environ.setdefault("SECRET_KEY", "test-only-secret-key-for-ci-32-bytes")
os.environ["DATABASE_URL"] = f"sqlite+aiosqlite:///{_tmpdir}/test.db"
os.environ["RATE_LIMIT_ENABLED"] = "false"

from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture(scope="module")
def auth_headers(client):
    email = "smoke@example.com"
    password = "test-password-123"
    client.post(
        "/api/v1/auth/register",
        json={"email": email, "password": password, "full_name": "Smoke Test", "accept_privacy_policy": True, "accept_terms": True},
    )
    csrf_response = client.get("/api/v1/auth/csrf")
    csrf = csrf_response.json()["csrf_token"]
    response = client.post(
        "/api/v1/auth/login",
        data={"username": email, "password": password},
        headers={"Origin": "http://localhost:3000", "X-CSRF-Token": csrf},
    )
    assert response.status_code == 200, response.text
    token = response.cookies.get("access_token")
    assert token
    client.cookies.clear()
    return {"Authorization": f"Bearer {token}"}


def test_health(client):
    response = client.get("/")
    assert response.status_code == 200
    assert "running" in response.json()["message"]




def test_registration_requires_privacy_policy_acceptance(client):
    response = client.post(
        "/api/v1/auth/register",
        json={"email": "no-consent@example.com", "password": "test-password-123"},
    )
    assert response.status_code == 400


def test_me_reports_accepted_privacy_policy(client, auth_headers):
    response = client.get("/api/v1/auth/me", headers=auth_headers)
    assert response.status_code == 200
    assert response.json()["privacy_policy_version"] == "2026-12-20-v2"
    assert response.json()["privacy_policy_accepted_at"] is not None
    assert response.json()["terms_version"] == "2026-12-20-v2"
    assert response.json()["terms_accepted_at"] is not None


def test_metrics_are_empty_for_a_new_user(client, auth_headers):
    response = client.get("/api/v1/social/metrics", headers=auth_headers)
    assert response.status_code == 200
    assert response.json() == []


def test_connections_are_empty_for_a_new_user(client, auth_headers):
    response = client.get("/api/v1/social/connections", headers=auth_headers)
    assert response.status_code == 200
    assert response.json() == []


def test_mock_connect_endpoint_is_gone(client, auth_headers):
    """The fake connect flow (mock-oauth-token + random posts) must not exist."""
    response = client.post("/api/v1/social/connect/youtube", headers=auth_headers)
    assert response.status_code in (404, 405)


def test_career_endpoints_are_gone(client, auth_headers):
    response = client.post("/api/v1/career/analyze", headers=auth_headers)
    assert response.status_code == 404


def test_metrics_require_auth(client):
    assert client.get("/api/v1/social/metrics").status_code == 401


def test_cors_allows_configured_frontend_origin(client):
    response = client.options(
        "/api/v1/social/metrics",
        headers={
            "Origin": "http://localhost:3000",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == "http://localhost:3000"
    assert response.headers["access-control-allow-credentials"] == "true"


def test_cors_rejects_unconfigured_origin(client):
    response = client.options(
        "/api/v1/social/metrics",
        headers={
            "Origin": "https://untrusted.example",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert response.status_code == 400
    assert "access-control-allow-origin" not in response.headers


def test_ai_generation_does_not_return_mock_content(client, auth_headers):
    response = client.post(
        "/api/v1/ai/generate",
        headers=auth_headers,
        json={"platform": "linkedin", "topic": "test topic"},
    )
    assert response.status_code == 503
    assert "GEMINI_API_KEY" in response.json()["detail"]


def test_ai_chat_does_not_return_mock_content(client, auth_headers):
    response = client.post(
        "/api/v1/ai/chat",
        headers=auth_headers,
        json={"query": "analyze my recent posts", "history": []},
    )
    assert response.status_code == 503
    assert "GEMINI_API_KEY" in response.json()["detail"]


def test_voice_endpoint_is_explicitly_unavailable_until_integrated(client, auth_headers):
    response = client.post(
        "/api/v1/ai/voice",
        headers=auth_headers,
        files={"file": ("voice.wav", b"audio-bytes", "audio/wav")},
    )
    assert response.status_code == 503
    assert "transcription provider" in response.json()["detail"]


def test_oauth2_openapi_login_url_is_versioned(client):
    schema = client.get("/openapi.json").json()
    scheme = schema["components"]["securitySchemes"]["OAuth2PasswordBearer"]
    assert scheme["flows"]["password"]["tokenUrl"] == "/api/v1/auth/login"


def test_youtube_oauth_authorization_requires_auth(client):
    assert client.post("/api/v1/oauth/youtube/authorize").status_code == 401


def test_youtube_oauth_authorization_requires_server_configuration(client, auth_headers):
    response = client.post("/api/v1/oauth/youtube/authorize", headers=auth_headers)
    assert response.status_code == 503
    assert "not configured" in response.json()["detail"]


def test_youtube_oauth_connections_are_user_scoped_and_empty(client, auth_headers):
    response = client.get("/api/v1/oauth/youtube/connections", headers=auth_headers)
    assert response.status_code == 200
    assert response.json() == []


def test_youtube_oauth_token_encryption_round_trip(monkeypatch):
    from cryptography.fernet import Fernet
    from app.core.config import settings
    from app.services.youtube_oauth_service import encrypt_token, decrypt_token

    monkeypatch.setattr(settings, "OAUTH_TOKEN_ENCRYPTION_KEY", Fernet.generate_key().decode())
    token = "provider-access-token-do-not-expose"
    encrypted = encrypt_token(token)
    assert encrypted != token
    assert decrypt_token(encrypted) == token


def test_youtube_oauth_invalid_encryption_key_fails_closed(monkeypatch):
    from app.core.config import settings
    from app.services.youtube_oauth_service import encrypt_token

    monkeypatch.setattr(settings, "OAUTH_TOKEN_ENCRYPTION_KEY", "not-a-fernet-key")
    with pytest.raises(RuntimeError):
        encrypt_token("sensitive-token")


def test_youtube_oauth_pkce_pair_is_s256_compatible():
    import base64
    import hashlib
    from app.services.youtube_oauth_service import create_pkce_pair

    verifier, challenge = create_pkce_pair()
    expected = base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest()).rstrip(b"=").decode()
    assert 43 <= len(verifier) <= 128
    assert challenge == expected


def test_youtube_oauth_authorization_url_uses_minimal_readonly_scopes_and_pkce(
    client, auth_headers, monkeypatch
):
    from cryptography.fernet import Fernet
    from urllib.parse import urlparse, parse_qs
    from app.core.config import settings

    monkeypatch.setattr(settings, "GOOGLE_OAUTH_CLIENT_ID", "test-client-id")
    monkeypatch.setattr(settings, "GOOGLE_OAUTH_CLIENT_SECRET", "test-client-secret")
    monkeypatch.setattr(
        settings, "GOOGLE_OAUTH_REDIRECT_URI",
        "http://localhost:8000/api/v1/oauth/youtube/callback",
    )
    monkeypatch.setattr(
        settings, "OAUTH_TOKEN_ENCRYPTION_KEY", Fernet.generate_key().decode()
    )

    response = client.post("/api/v1/oauth/youtube/authorize", headers=auth_headers)
    assert response.status_code == 200
    authorization_url = response.json()["authorization_url"]
    parsed = urlparse(authorization_url)
    query = parse_qs(parsed.query)
    assert parsed.hostname == "accounts.google.com"
    assert query["response_type"] == ["code"]
    assert query["code_challenge_method"] == ["S256"]
    assert len(query["state"][0]) >= 20
    assert set(query["scope"][0].split()) == {
        "https://www.googleapis.com/auth/youtube.readonly",
        "https://www.googleapis.com/auth/yt-analytics.readonly",
    }


def test_youtube_owner_analytics_endpoints_require_auth(client):
    assert client.post("/api/v1/youtube/analytics/1/sync").status_code == 401
    assert client.get("/api/v1/youtube/analytics/1/growth").status_code == 401
    assert client.get("/api/v1/youtube/analytics/1/statistics?start_date=2026-01-01&end_date=2026-01-31").status_code == 401
    assert client.get("/api/v1/youtube/analytics/1/insights?start_date=2026-01-01&end_date=2026-01-31").status_code == 401
    assert client.post("/api/v1/youtube/analytics/1/insights/generate?start_date=2026-01-01&end_date=2026-01-31").status_code == 401


def test_youtube_owner_analytics_endpoints_scope_connection_to_current_user(client, auth_headers):
    response = client.get("/api/v1/youtube/analytics/999999/growth", headers=auth_headers)
    assert response.status_code == 404
    response = client.post("/api/v1/youtube/analytics/999999/sync", headers=auth_headers)
    assert response.status_code == 404
    response = client.get("/api/v1/youtube/analytics/999999/statistics?start_date=2026-01-01&end_date=2026-01-31", headers=auth_headers)
    assert response.status_code == 404


def test_browser_login_uses_httponly_cookie_and_csrf(client):
    email = "cookie-session@example.com"
    password = "cookie-test-password"
    client.post(
        "/api/v1/auth/register",
        json={"email": email, "password": password, "full_name": "Cookie Test", "accept_privacy_policy": True, "accept_terms": True},
    )
    csrf_response = client.get("/api/v1/auth/csrf")
    csrf = csrf_response.json()["csrf_token"]
    response = client.post(
        "/api/v1/auth/login",
        data={"username": email, "password": password},
        headers={"Origin": "http://localhost:3000", "X-CSRF-Token": csrf},
    )
    assert response.status_code == 200
    assert response.json()["authenticated"] is True
    assert response.json()["token_type"] == "cookie"
    assert response.json()["csrf_token"]
    assert "access_token" not in response.json()
    set_cookie = response.headers.get("set-cookie", "")
    assert "access_token=" in set_cookie
    assert "HttpOnly" in set_cookie
    assert client.get("/api/v1/auth/me").status_code == 200

    # Cookie-authenticated unsafe requests must carry the double-submit token.
    assert client.post("/api/v1/oauth/youtube/authorize", headers={"Origin": "http://localhost:3000"}).status_code == 403
    csrf = client.cookies.get("csrf_token")
    assert csrf
    denied = client.post(
        "/api/v1/oauth/youtube/authorize",
        headers={"Origin": "http://localhost:3000", "X-CSRF-Token": csrf},
    )
    assert denied.status_code == 503  # CSRF passed; provider setup is absent.

    signed_out = client.post(
        "/api/v1/auth/logout",
        headers={"Origin": "http://localhost:3000", "X-CSRF-Token": csrf},
    )
    assert signed_out.status_code == 200
    assert client.get("/api/v1/auth/me").status_code == 401
    client.cookies.clear()
