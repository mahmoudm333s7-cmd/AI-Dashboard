import pytest

from app.services.ai_service import AIService


@pytest.mark.asyncio
async def test_youtube_ai_insight_overrides_unsupported_hashtags_and_posting_time(monkeypatch):
    async def fake_json(prompt):
        assert "SOURCE FACTS (JSON)" in prompt
        assert "Do not invent statistics" in prompt
        return {
            "why_successful": "The strongest sampled video had the most views.",
            "why_failed": "The lowest sampled video had fewer views.",
            "what_to_publish_next": "Run a follow-up experiment.",
            "suggested_hashtags": ["invented-tag"],
            "optimal_posting_time": "Friday at 7 PM",
        }

    monkeypatch.setattr(AIService, "_gemini_json", staticmethod(fake_json))
    result = await AIService.get_youtube_analytics_insights({"views_total_reported": 500})
    assert result.suggested_hashtags == []
    assert result.optimal_posting_time == (
        "Not available: posting-time performance data was not included in this report."
    )
    assert result.why_successful.startswith("The strongest")


@pytest.mark.asyncio
async def test_youtube_ai_insight_rejects_invalid_provider_schema(monkeypatch):
    from fastapi import HTTPException

    async def fake_json(prompt):
        return {"unexpected": "payload"}

    monkeypatch.setattr(AIService, "_gemini_json", staticmethod(fake_json))
    with pytest.raises(HTTPException) as exc:
        await AIService.get_youtube_analytics_insights({"sample_size": 1})
    assert exc.value.status_code == 502


@pytest.mark.asyncio
async def test_gemini_json_uses_model_from_settings(monkeypatch):
    import json
    from app.core.config import settings

    monkeypatch.setattr(settings, "GEMINI_API_KEY", "test-api-key")
    monkeypatch.setattr(settings, "GEMINI_MODEL", "test-gemini-model")
    captured = {}

    class FakeResponse:
        def raise_for_status(self):
            return None

        def json(self):
            return {
                "candidates": [{
                    "content": {
                        "parts": [{"text": json.dumps({"ok": True})}]
                    }
                }]
            }

    class FakeAsyncClient:
        def __init__(self, timeout):
            assert timeout == 30.0

        async def __aenter__(self):
            return self

        async def __aexit__(self, exc_type, exc, tb):
            return False

        async def post(self, url, *, params, json):
            captured["url"] = url
            captured["params"] = params
            return FakeResponse()

    monkeypatch.setattr("app.services.ai_service.httpx.AsyncClient", FakeAsyncClient)
    result = await AIService._gemini_json("test prompt")

    assert result == {"ok": True}
    assert captured["url"].endswith("/models/test-gemini-model:generateContent")
    assert captured["params"] == {"key": "test-api-key"}
