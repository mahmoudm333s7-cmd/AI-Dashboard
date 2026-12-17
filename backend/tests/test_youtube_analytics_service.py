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


@pytest.mark.asyncio
async def test_query_report_paginates_daily_rows(monkeypatch):
    import httpx
    from app.services.youtube_analytics_service import _query_report

    calls = []

    class FakeResponse:
        status_code = 200

        def __init__(self, rows):
            self._rows = rows

        def json(self):
            return {
                "columnHeaders": [
                    {"name": "day"},
                    {"name": "views"},
                ],
                "rows": self._rows,
            }

    class FakeClient:
        def __init__(self, timeout):
            self.timeout = timeout

        async def __aenter__(self):
            return self

        async def __aexit__(self, *args):
            return None

        async def get(self, url, params, headers):
            assert params["ids"] == "channel==channel-test"
            calls.append(params["startIndex"])
            if params["startIndex"] == 1:
                return FakeResponse([["2026-01-01", 10], ["2026-01-02", 20]])
            return FakeResponse([["2026-01-03", 30]])

    monkeypatch.setattr(httpx, "AsyncClient", FakeClient)
    rows = await _query_report("test-token", "channel-test", {
        "startDate": "2026-01-01",
        "endDate": "2026-01-03",
        "metrics": "views",
        "dimensions": "day",
        "maxResults": 2,
    })
    assert calls == [1, 3]
    assert len(rows) == 3
    assert rows[-1]["views"] == 30


@pytest.mark.asyncio
async def test_query_report_can_limit_to_single_top_video_page(monkeypatch):
    import httpx
    from app.services.youtube_analytics_service import _query_report

    calls = []

    class FakeResponse:
        status_code = 200

        def json(self):
            return {
                "columnHeaders": [{"name": "video"}, {"name": "views"}],
                "rows": [["video-a", 100], ["video-b", 90]],
            }

    class FakeClient:
        def __init__(self, timeout):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, *args):
            return None

        async def get(self, url, params, headers):
            calls.append(params["startIndex"])
            return FakeResponse()

    monkeypatch.setattr(httpx, "AsyncClient", FakeClient)
    rows = await _query_report(
        "test-token",
        "channel-test",
        {"startDate": "2026-01-01", "endDate": "2026-01-31", "metrics": "views", "maxResults": 2},
        paginate=False,
    )
    assert len(rows) == 2
    assert calls == [1]


@pytest.mark.asyncio
async def test_sqlite_foreign_key_enforcement_is_enabled():
    from app.core.database import engine

    if engine.dialect.name == "sqlite":
        async with engine.connect() as connection:
            result = await connection.exec_driver_sql("PRAGMA foreign_keys")
            assert result.scalar_one() == 1
