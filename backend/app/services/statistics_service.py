"""Dependency-free descriptive statistics for social metrics."""
from __future__ import annotations
from math import sqrt
from statistics import mean, median, quantiles
from typing import Iterable


def _clean(values: Iterable[float | int | None]) -> list[float]:
    cleaned = []
    for value in values:
        if value is None:
            continue
        number = float(value)
        if number < 0:
            raise ValueError("Metric observations cannot be negative.")
        cleaned.append(number)
    return cleaned


def describe(values: Iterable[float | int | None], *, trim_fraction: float = 0.1) -> dict:
    """Return descriptive stats; SD/variance are sample estimates (n-1)."""
    data = sorted(_clean(values))
    n = len(data)
    if not 0 <= trim_fraction < 0.5:
        raise ValueError("trim_fraction must be in [0, 0.5).")
    if not n:
        return {"sample_size": 0, "average": None, "median": None,
                "standard_deviation": None, "variance": None, "q1": None,
                "q3": None, "iqr": None, "coefficient_of_variation": None,
                "trimmed_average": None, "outliers": []}
    avg, med = mean(data), median(data)
    if n >= 2:
        q1, _, q3 = quantiles(data, n=4, method="inclusive")
        variance = sum((x - avg) ** 2 for x in data) / (n - 1)
        sd = sqrt(variance)
    else:
        q1 = q3 = data[0]
        variance = sd = None
    iqr = q3 - q1
    lower, upper = q1 - 1.5 * iqr, q3 + 1.5 * iqr
    trim = int(n * trim_fraction)
    trimmed = data[trim:n-trim] if trim else data
    return {
        "sample_size": n, "average": avg, "median": med,
        "standard_deviation": sd, "variance": variance,
        "q1": q1, "q3": q3, "iqr": iqr,
        "coefficient_of_variation": sd / avg * 100 if sd is not None and avg else None,
        "trimmed_average": mean(trimmed),
        "outliers": [x for x in data if x < lower or x > upper],
    }


def public_engagement_rate(*, views: int | None, likes: int | None, comments: int | None) -> float | None:
    """(likes + comments) / views * 100; not YouTube Studio's official rate."""
    if views is None or likes is None or comments is None or views <= 0:
        return None
    if min(views, likes, comments) < 0:
        raise ValueError("Metric observations cannot be negative.")
    return (likes + comments) / views * 100


def rate_per_day(*, total: int | None, published_at, observed_at) -> float | None:
    """Lifetime total divided by elapsed days, not daily historical data."""
    if total is None:
        return None
    if total < 0:
        raise ValueError("Metric observations cannot be negative.")
    days = (observed_at - published_at).total_seconds() / 86400
    return total / days if days > 0 else None
