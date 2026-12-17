from datetime import datetime, timedelta, timezone
from types import SimpleNamespace

import pytest

from app.services.youtube_analytics_service import (
    ReauthorizationRequired,
    _as_utc,
    _metric_int,
    get_valid_access_token,
)


class FakeAsyncSession:
    async def flush(self):
        return None


def test_metric_int_preserves_missing_and_normalizes_numeric_values():
    assert _metric_int(None) is None
    assert _metric_int("123") == 123
    assert _metric_int(12.0) == 12
    assert _metric_int("not-a-number") is None


def test_as_utc_normalizes_naive_and_aware_datetimes():
    naive = datetime(2026, 1, 1, 12, 0, 0)
    aware = datetime(2026, 1, 1, 12, 0, 0, tzinfo=timezone.utc)
    assert _as_utc(naive).tzinfo == timezone.utc
    assert _as_utc(aware) == aware
    assert _as_utc(None) is None


@pytest.mark.asyncio
async def test_expired_access_token_without_refresh_requires_reauthorization():
    connection = SimpleNamespace(
        token_expires_at=datetime.now(timezone.utc) - timedelta(minutes=5),
        refresh_token_encrypted=None,
        access_token_encrypted="encrypted-access-token",
        status="active",
    )
    with pytest.raises(ReauthorizationRequired):
        await get_valid_access_token(FakeAsyncSession(), connection)
    assert connection.status == "reauthorization_required"
