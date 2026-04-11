"""
Redis-backed JSON caching for post listings, post detail, and search.

Falls back to no-op if Redis is unavailable (connection error) or disabled.
"""

from __future__ import annotations

import hashlib
import json
import logging
from typing import Any

from flask import Flask
from redis import Redis
from redis.exceptions import RedisError

logger = logging.getLogger(__name__)

KEY_PREFIX = "blog:v1"
LIST_PREFIX = f"{KEY_PREFIX}:posts:list"
DETAIL_PREFIX = f"{KEY_PREFIX}:post:detail"
SEARCH_PREFIX = f"{KEY_PREFIX}:posts:search"
MINE_PREFIX = f"{KEY_PREFIX}:posts:mine"

_redis: Redis | None = None
_disabled: bool = False


def init_redis(app: Flask) -> Redis | None:
    """Attach a Redis client to the app (or FakeRedis in tests)."""
    global _redis, _disabled
    _disabled = bool(app.config.get("CACHE_DISABLED"))

    if _disabled:
        app.extensions["redis"] = None
        _redis = None
        return None

    if app.config.get("USE_FAKEREDIS"):
        import fakeredis

        r = fakeredis.FakeRedis(decode_responses=True)
        app.extensions["redis"] = r
        _redis = r
        return r

    url = app.config.get("REDIS_URL", "redis://127.0.0.1:6379/0")
    try:
        r = Redis.from_url(url, decode_responses=True)
        r.ping()
        app.extensions["redis"] = r
        _redis = r
        return r
    except RedisError as e:
        logger.warning("Redis unavailable, caching disabled: %s", e)
        app.extensions["redis"] = None
        _redis = None
        return None


def get_redis() -> Redis | None:
    return _redis


def _ttl(app: Flask | None) -> int:
    if app is None:
        return 300
    return int(app.config.get("CACHE_TTL_SECONDS", 300))


def _json_default(obj: Any) -> str:
    if hasattr(obj, "isoformat"):
        return obj.isoformat()
    raise TypeError


def cache_get_json(key: str) -> dict[str, Any] | list[Any] | None:
    r = get_redis()
    if not r:
        return None
    try:
        raw = r.get(key)
        if raw is None:
            return None
        return json.loads(raw)
    except (RedisError, json.JSONDecodeError) as e:
        logger.debug("cache get miss/error: %s", e)
        return None


def cache_set_json(key: str, value: dict[str, Any] | list[Any], ttl: int) -> None:
    r = get_redis()
    if not r:
        return
    try:
        r.setex(key, ttl, json.dumps(value, default=_json_default))
    except RedisError as e:
        logger.debug("cache set error: %s", e)


def make_list_key(page: int, per_page: int, category_id: int | None, author_id: int | None) -> str:
    c = category_id if category_id is not None else "none"
    a = author_id if author_id is not None else "none"
    return f"{LIST_PREFIX}:{page}:{per_page}:{c}:{a}"


def make_detail_key(post_id: int, viewer: str) -> str:
    """viewer is 'anon' or user id string."""
    return f"{DETAIL_PREFIX}:{post_id}:{viewer}"


def make_search_key(q: str, category_id: int | None, page: int, per_page: int) -> str:
    c = category_id if category_id is not None else "none"
    payload = f"{q}|{c}|{page}|{per_page}"
    h = hashlib.sha256(payload.encode()).hexdigest()[:40]
    return f"{SEARCH_PREFIX}:{h}"


def make_mine_key(user_id: int, page: int, per_page: int) -> str:
    return f"{MINE_PREFIX}:{user_id}:{page}:{per_page}"


def invalidate_post_lists_and_search() -> None:
    """Invalidate all paginated list and search caches."""
    r = get_redis()
    if not r:
        return
    try:
        for pattern in (f"{LIST_PREFIX}:*", f"{SEARCH_PREFIX}:*", f"{MINE_PREFIX}:*"):
            for key in r.scan_iter(match=pattern):
                r.delete(key)
    except RedisError as e:
        logger.debug("invalidate lists: %s", e)


def invalidate_post_detail(post_id: int) -> None:
    """Invalidate cached GET /posts/<id> for all viewers."""
    r = get_redis()
    if not r:
        return
    try:
        pattern = f"{DETAIL_PREFIX}:{post_id}:*"
        for key in r.scan_iter(match=pattern):
            r.delete(key)
    except RedisError as e:
        logger.debug("invalidate detail: %s", e)


def invalidate_all_post_related(post_id: int | None = None) -> None:
    """Call after any post mutation or category/comment change affecting feeds."""
    invalidate_post_lists_and_search()
    if post_id is not None:
        invalidate_post_detail(post_id)
