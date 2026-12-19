"""Redis-backed per-user and project-wide Gemini usage budgets."""
from __future__ import annotations

import time

from fastapi import HTTPException
from redis.asyncio import Redis
from redis.exceptions import RedisError

from app.core.config import settings


async def enforce_gemini_budget(user_id: int) -> None:
    """Reserve one Gemini request within per-user and project safety budgets."""
    if not settings.GEMINI_API_KEY:
        raise HTTPException(status_code=503, detail="AI features are not configured on this deployment.")
    now = int(time.time())
    minute_bucket = now // 60
    day_bucket = now // 86400
    user_minute_key = f"nexttake:gemini:user:{user_id}:minute:{minute_bucket}"
    user_day_key = f"nexttake:gemini:user:{user_id}:day:{day_bucket}"
    project_day_key = f"nexttake:gemini:project:day:{day_bucket}"
    script = """
    local user_minute = tonumber(redis.call('GET', KEYS[1]) or '0')
    local user_day = tonumber(redis.call('GET', KEYS[2]) or '0')
    local project_day = tonumber(redis.call('GET', KEYS[3]) or '0')
    if user_minute >= tonumber(ARGV[1]) then return 1 end
    if user_day >= tonumber(ARGV[2]) then return 2 end
    if project_day >= tonumber(ARGV[3]) then return 3 end
    for i = 1, 3 do
      redis.call('INCR', KEYS[i])
      if redis.call('TTL', KEYS[i]) < 0 then
        if i == 1 then redis.call('EXPIRE', KEYS[i], 120)
        else redis.call('EXPIRE', KEYS[i], 172800) end
      end
    end
    return 0
    """
    client = Redis.from_url(settings.REDIS_URL, decode_responses=True, socket_timeout=1, socket_connect_timeout=1)
    try:
        result = await client.eval(
            script,
            3,
            user_minute_key,
            user_day_key,
            project_day_key,
            max(1, settings.GEMINI_USER_PER_MINUTE_LIMIT),
            max(1, settings.GEMINI_USER_DAILY_LIMIT),
            max(1, settings.GEMINI_PROJECT_DAILY_LIMIT),
        )
    except RedisError as exc:
        raise HTTPException(status_code=503, detail="AI usage protection is temporarily unavailable. Please retry shortly.") from exc
    finally:
        await client.aclose()

    if result == 1:
        raise HTTPException(status_code=429, detail="AI request limit reached. Please wait a minute before trying again.")
    if result == 2:
        raise HTTPException(status_code=429, detail="Your daily AI request allowance has been reached.")
    if result == 3:
        raise HTTPException(status_code=429, detail="NextTake has reached its daily AI safety budget. Please retry after the budget window resets.")
