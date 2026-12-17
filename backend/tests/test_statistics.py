from datetime import datetime, timedelta, timezone
import pytest
from app.services.statistics_service import describe, public_engagement_rate, rate_per_day


def test_describe_includes_zero_and_ignores_missing_values():
    result = describe([0, 10, None, 20])
    assert result["sample_size"] == 3
    assert result["average"] == 10
    assert result["median"] == 10
    assert result["standard_deviation"] == 10
    assert result["variance"] == 100


def test_single_observation_has_no_sample_sd():
    result = describe([8])
    assert result["average"] == 8
    assert result["standard_deviation"] is None
    assert result["variance"] is None


def test_empty_data_returns_null_statistics():
    result = describe([None, None])
    assert result["sample_size"] == 0 and result["average"] is None


def test_outlier_detection_and_trimmed_average():
    result = describe([10, 11, 12, 13, 1000], trim_fraction=0.2)
    assert result["outliers"] == [1000]
    assert result["trimmed_average"] == 12


def test_invalid_values_are_rejected():
    with pytest.raises(ValueError):
        describe([1, -1])
    with pytest.raises(ValueError):
        describe([1, 2], trim_fraction=0.5)


def test_public_engagement_rate_handles_zero_and_missing_views():
    assert public_engagement_rate(views=100, likes=5, comments=2) == pytest.approx(7.0)
    assert public_engagement_rate(views=0, likes=5, comments=2) is None
    assert public_engagement_rate(views=None, likes=5, comments=2) is None


def test_rate_per_day_is_lifetime_average_not_daily_history():
    now = datetime.now(timezone.utc)
    assert rate_per_day(total=200, published_at=now-timedelta(days=10), observed_at=now) == 20
    assert rate_per_day(total=200, published_at=now, observed_at=now) is None
