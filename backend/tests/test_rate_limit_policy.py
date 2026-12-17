from app.core.rate_limit import RedisRateLimitMiddleware


def test_sensitive_endpoint_policies_are_defined():
    assert RedisRateLimitMiddleware._policy("POST", "/api/v1/auth/login") == (8, 60)
    assert RedisRateLimitMiddleware._policy("POST", "/api/v1/auth/register") == (5, 3600)
    assert RedisRateLimitMiddleware._policy("POST", "/api/v1/oauth/youtube/authorize") == (10, 3600)
    assert RedisRateLimitMiddleware._policy("POST", "/api/v1/youtube/analytics/12/sync") == (5, 3600)


def test_read_endpoints_are_not_limited_by_sensitive_write_policy():
    assert RedisRateLimitMiddleware._policy("GET", "/api/v1/youtube/analytics/12/growth") is None
    assert RedisRateLimitMiddleware._policy("POST", "/api/v1/social/connections") is None
