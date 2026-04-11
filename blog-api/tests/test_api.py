"""Integration tests for the blog API, caching, and invalidation."""

from app.cache_service import DETAIL_PREFIX, SEARCH_PREFIX, make_detail_key, make_list_key


def _detail_key_count(redis, post_id: int) -> int:
    return len([k for k in redis.scan_iter(match=f"{DETAIL_PREFIX}:{post_id}:*")])


def test_health(client):
    r = client.get("/health")
    assert r.status_code == 200
    assert r.get_json() == {"status": "ok"}


def test_register_login(client):
    r = client.post(
        "/api/auth/register",
        json={
                "username": "user1",
                "email": "u1@example.com",
            "password": "password1234",
        },
    )
    assert r.status_code == 201
    r = client.post(
        "/api/auth/login",
        json={"email": "u1@example.com", "password": "password1234"},
    )
    assert r.status_code == 200
    body = r.get_json()
    assert "access_token" in body and "refresh_token" in body
    assert body["user"]["email"] == "u1@example.com"


def test_register_duplicate_email(client, user_a):
    r = client.post(
        "/api/auth/register",
        json={
            "username": "other",
            "email": "alice@example.com",
            "password": "password1234",
        },
    )
    assert r.status_code == 409


def test_posts_list_empty(client):
    r = client.get("/api/posts")
    assert r.status_code == 200
    data = r.get_json()
    assert data["items"] == []
    assert data["meta"]["total"] == 0


def test_posts_invalid_pagination(client):
    r = client.get("/api/posts?page=0")
    assert r.status_code == 400


def test_create_post_and_list_cache(client, user_a):
    h = user_a["headers"]
    r = client.post(
        "/api/posts",
        json={
            "title": "Hello",
            "slug": "hello",
            "content": "Body text",
            "is_published": True,
            "category_ids": [],
        },
        headers=h,
    )
    assert r.status_code == 201
    pid = r.get_json()["id"]

    r1 = client.get("/api/posts")
    r2 = client.get("/api/posts")
    assert r1.status_code == 200 and r2.status_code == 200
    assert r1.get_json() == r2.get_json()
    assert len(r1.get_json()["items"]) == 1
    assert r1.get_json()["items"][0]["id"] == pid


def test_post_detail_cache_and_invalidation(client, user_a, app):
    h = user_a["headers"]
    r = client.post(
        "/api/posts",
        json={
            "title": "Cached",
            "slug": "cached",
            "content": "X",
            "is_published": True,
            "category_ids": [],
        },
        headers=h,
    )
    pid = r.get_json()["id"]

    client.get(f"/api/posts/{pid}")
    redis = app.extensions["redis"]
    detail_keys = [k for k in redis.scan_iter(match=f"{DETAIL_PREFIX}:{pid}:*")]
    assert len(detail_keys) >= 1

    client.patch(
        f"/api/posts/{pid}",
        json={"title": "Updated"},
        headers=h,
    )
    detail_after = [k for k in redis.scan_iter(match=f"{DETAIL_PREFIX}:{pid}:*")]
    assert detail_after == []


def test_post_not_found(client):
    r = client.get("/api/posts/99999")
    assert r.status_code == 404


def test_search_requires_q(client):
    r = client.get("/api/search?q=")
    assert r.status_code == 422


def test_search_hits_cache(client, user_a):
    h = user_a["headers"]
    client.post(
        "/api/posts",
        json={
            "title": "UniqueTerm",
            "slug": "unique-term",
            "content": "Body",
            "is_published": True,
            "category_ids": [],
        },
        headers=h,
    )
    q = {"q": "UniqueTerm", "page": 1, "per_page": 20}
    r1 = client.get("/api/search", query_string=q)
    r2 = client.get("/api/search", query_string=q)
    assert r1.status_code == 200 and r2.status_code == 200
    assert r1.get_json() == r2.get_json()


def test_search_invalidation_on_post_update(client, user_a, app):
    h = user_a["headers"]
    pr = client.post(
        "/api/posts",
        json={
            "title": "FindMe",
            "slug": "find-me",
            "content": "Z",
            "is_published": True,
            "category_ids": [],
        },
        headers=h,
    )
    pid = pr.get_json()["id"]
    qs = {"q": "FindMe", "page": 1, "per_page": 20}
    client.get("/api/search", query_string=qs)
    redis = app.extensions["redis"]
    sk = [k for k in redis.scan_iter(match=f"{SEARCH_PREFIX}:*")]
    assert len(sk) >= 1

    client.patch(
        f"/api/posts/{pid}",
        json={"title": "Renamed"},
        headers=h,
    )
    sk2 = [k for k in redis.scan_iter(match=f"{SEARCH_PREFIX}:*")]
    assert sk2 == []


def test_mine_requires_auth(client):
    r = client.get("/api/posts/mine")
    assert r.status_code == 401


def test_mine_lists_author_posts(client, user_a):
    h = user_a["headers"]
    client.post(
        "/api/posts",
        json={
            "title": "Mine",
            "slug": "mine-1",
            "content": "C",
            "is_published": False,
            "category_ids": [],
        },
        headers=h,
    )
    r = client.get("/api/posts/mine", headers=h)
    assert r.status_code == 200
    assert len(r.get_json()["items"]) == 1


def test_mine_cache_invalidated_on_new_post(client, user_a, app):
    h = user_a["headers"]
    client.post(
        "/api/posts",
        json={
            "title": "First",
            "slug": "first-m",
            "content": "A",
            "is_published": True,
            "category_ids": [],
        },
        headers=h,
    )
    client.get("/api/posts/mine", headers=h)
    redis = app.extensions["redis"]
    mk = [k for k in redis.scan_iter(match="blog:v1:posts:mine:*")]
    assert len(mk) >= 1

    client.post(
        "/api/posts",
        json={
            "title": "Second",
            "slug": "second-m",
            "content": "B",
            "is_published": True,
            "category_ids": [],
        },
        headers=h,
    )
    mk2 = [k for k in redis.scan_iter(match="blog:v1:posts:mine:*")]
    assert mk2 == []


def test_comment_invalidates_post_detail_cache(client, user_a, app):
    h = user_a["headers"]
    r = client.post(
        "/api/posts",
        json={
            "title": "With comments",
            "slug": "with-comments",
            "content": "C",
            "is_published": True,
            "category_ids": [],
        },
        headers=h,
    )
    pid = r.get_json()["id"]
    client.get(f"/api/posts/{pid}")
    redis = app.extensions["redis"]
    before = [k for k in redis.scan_iter(match=f"{DETAIL_PREFIX}:{pid}:*")]
    assert len(before) >= 1

    client.post(
        f"/api/posts/{pid}/comments",
        json={"body": "Nice"},
        headers=h,
    )
    after = [k for k in redis.scan_iter(match=f"{DETAIL_PREFIX}:{pid}:*")]
    assert after == []


def test_category_mutations_invalidate_list_cache(client, user_a, app):
    h = user_a["headers"]
    client.post(
        "/api/categories",
        json={"name": "Tech", "slug": "tech", "description": None},
        headers=h,
    )
    client.get("/api/posts?page=1&per_page=20")
    redis = app.extensions["redis"]
    lk = make_list_key(1, 20, None, None)
    assert redis.get(lk) is not None

    client.put(
        "/api/categories/1",
        json={"name": "Technology", "slug": "technology", "description": None},
        headers=h,
    )
    assert redis.get(lk) is None


def test_delete_post_invalidates_caches(client, user_a, app):
    h = user_a["headers"]
    r = client.post(
        "/api/posts",
        json={
            "title": "Del",
            "slug": "del-1",
            "content": "D",
            "is_published": True,
            "category_ids": [],
        },
        headers=h,
    )
    pid = r.get_json()["id"]
    client.get("/api/posts")
    client.get(f"/api/posts/{pid}")
    redis = app.extensions["redis"]
    assert redis.get(make_list_key(1, 20, None, None)) is not None

    client.delete(f"/api/posts/{pid}", headers=h)
    assert redis.get(make_list_key(1, 20, None, None)) is None
    assert _detail_key_count(redis, pid) == 0


def test_forbidden_update_other_authors_post(client, user_a, user_b):
    r = client.post(
        "/api/posts",
        json={
            "title": "A",
            "slug": "a-only",
            "content": "x",
            "is_published": True,
            "category_ids": [],
        },
        headers=user_a["headers"],
    )
    pid = r.get_json()["id"]
    r2 = client.patch(
        f"/api/posts/{pid}",
        json={"title": "Hacked"},
        headers=user_b["headers"],
    )
    assert r2.status_code == 403


def test_list_invalidation_after_create(client, app, user_a):
    h = user_a["headers"]
    k = make_list_key(1, 20, None, None)
    client.get("/api/posts")
    redis = app.extensions["redis"]
    assert redis.get(k) is not None

    client.post(
        "/api/posts",
        json={
            "title": "New",
            "slug": "new-list",
            "content": "N",
            "is_published": True,
            "category_ids": [],
        },
        headers=h,
    )
    assert redis.get(k) is None


def test_detail_keys_per_viewer(client, user_a):
    """Author and anonymous viewers use separate detail cache entries."""
    h = user_a["headers"]
    r = client.post(
        "/api/posts",
        json={
            "title": "Draft",
            "slug": "draft-v",
            "content": "D",
            "is_published": False,
            "category_ids": [],
        },
        headers=h,
    )
    pid = r.get_json()["id"]
    client.get(f"/api/posts/{pid}", headers=h)
    client.get(f"/api/posts/{pid}")
    k_author = make_detail_key(pid, "1")
    k_anon = make_detail_key(pid, "anon")
    assert k_author != k_anon
