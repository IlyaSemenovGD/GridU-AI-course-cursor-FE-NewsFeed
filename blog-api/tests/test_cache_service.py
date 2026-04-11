"""Unit tests for cache key helpers and invalidation."""

import fakeredis

from app.cache_service import (
    DETAIL_PREFIX,
    LIST_PREFIX,
    MINE_PREFIX,
    SEARCH_PREFIX,
    invalidate_all_post_related,
    invalidate_post_detail,
    invalidate_post_lists_and_search,
    make_detail_key,
    make_list_key,
    make_mine_key,
    make_search_key,
)


def test_make_list_key_stable():
    assert make_list_key(1, 20, None, None) == f"{LIST_PREFIX}:1:20:none:none"
    assert make_list_key(2, 10, 3, None) == f"{LIST_PREFIX}:2:10:3:none"


def test_make_detail_key_viewers():
    assert make_detail_key(42, "anon") == f"{DETAIL_PREFIX}:42:anon"
    assert make_detail_key(42, "7") == f"{DETAIL_PREFIX}:42:7"


def test_make_search_key_deterministic():
    a = make_search_key("hello", None, 1, 20)
    b = make_search_key("hello", None, 1, 20)
    assert a == b
    assert a.startswith(f"{SEARCH_PREFIX}:")


def test_make_mine_key():
    assert make_mine_key(5, 1, 20) == f"{MINE_PREFIX}:5:1:20"


def test_invalidate_post_detail_removes_matching_keys():
    r = fakeredis.FakeRedis(decode_responses=True)
    r.set(f"{DETAIL_PREFIX}:9:anon", "{}")
    r.set(f"{DETAIL_PREFIX}:9:1", "{}")
    r.set(f"{DETAIL_PREFIX}:10:anon", "{}")

    from app import cache_service as cs

    cs._redis = r  # noqa: SLF001
    try:
        invalidate_post_detail(9)
        assert r.get(f"{DETAIL_PREFIX}:9:anon") is None
        assert r.get(f"{DETAIL_PREFIX}:9:1") is None
        assert r.get(f"{DETAIL_PREFIX}:10:anon") is not None
    finally:
        cs._redis = None  # noqa: SLF001


def test_invalidate_post_lists_and_search_clears_prefixes():
    r = fakeredis.FakeRedis(decode_responses=True)
    r.set(f"{LIST_PREFIX}:1:20:none:none", "[]")
    r.set(f"{SEARCH_PREFIX}:abc", "[]")
    r.set(f"{MINE_PREFIX}:1:1:20", "[]")

    from app import cache_service as cs

    cs._redis = r  # noqa: SLF001
    try:
        invalidate_post_lists_and_search()
        assert r.keys() == []
    finally:
        cs._redis = None  # noqa: SLF001


def test_invalidate_all_post_related_lists_and_detail():
    r = fakeredis.FakeRedis(decode_responses=True)
    r.set(f"{LIST_PREFIX}:1:20:none:none", "[]")
    r.set(f"{DETAIL_PREFIX}:3:anon", "{}")

    from app import cache_service as cs

    cs._redis = r  # noqa: SLF001
    try:
        invalidate_all_post_related(3)
        assert r.keys() == []
    finally:
        cs._redis = None  # noqa: SLF001
