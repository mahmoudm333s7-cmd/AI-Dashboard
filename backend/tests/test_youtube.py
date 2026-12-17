import pytest
from fastapi import HTTPException

from app.services.youtube_service import normalize_channel, normalize_video, validate_channel_identifier


def test_validate_channel_handle_and_id():
    assert validate_channel_identifier("@GoogleDevelopers") == ("forHandle", "GoogleDevelopers")
    assert validate_channel_identifier("https://www.youtube.com/@GoogleDevelopers") == ("forHandle", "GoogleDevelopers")
    assert validate_channel_identifier("https://www.youtube.com/channel/UCK8sQmJBp8GCxrOtXWBpyEA") == ("id", "UCK8sQmJBp8GCxrOtXWBpyEA")
    assert validate_channel_identifier("UCK8sQmJBp8GCxrOtXWBpyEA") == ("id", "UCK8sQmJBp8GCxrOtXWBpyEA")


def test_reject_invalid_channel_identifier():
    with pytest.raises(HTTPException) as error:
        validate_channel_identifier("not a channel!")
    assert error.value.status_code == 422


def test_normalize_channel_preserves_hidden_counters_as_none():
    result = normalize_channel({
        "id": "UC123",
        "snippet": {"title": "Example", "thumbnails": {}},
        "statistics": {"viewCount": "120"},
        "contentDetails": {"relatedPlaylists": {"uploads": "UU123"}},
    })
    assert result["title"] == "Example"
    assert result["view_count"] == 120
    assert result["subscriber_count"] is None
    assert result["uploads_playlist_id"] == "UU123"


def test_normalize_video_preserves_missing_counters():
    result = normalize_video({"id": "abc", "snippet": {"title": "Video"}})
    assert result["title"] == "Video"
    assert result["view_count"] is None
    assert result["like_count"] is None
