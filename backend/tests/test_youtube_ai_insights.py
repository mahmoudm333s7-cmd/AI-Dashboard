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
