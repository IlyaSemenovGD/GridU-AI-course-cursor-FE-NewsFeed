"""Tests targeting branches not covered by the main API/cache suite."""

from flask import Flask

from app import create_app
from app.cache_service import cache_get_json, cache_set_json, init_redis, make_list_key
from config import TestingConfig


def test_cache_disabled_skips_redis():
    app = Flask(__name__)
    app.config.from_object(TestingConfig)
    app.config["CACHE_DISABLED"] = True
    init_redis(app)
    assert app.extensions.get("redis") is None


def test_cache_json_roundtrip(app):
    with app.app_context():
        k = make_list_key(1, 10, None, None)
        payload = {"items": [], "meta": {"page": 1, "per_page": 10, "total": 0, "pages": 0}}
        cache_set_json(k, payload, 60)
        assert cache_get_json(k) == payload


def test_comments_crud_and_list(client, user_a, user_b):
    h = user_a["headers"]
    pr = client.post(
        "/api/posts",
        json={
            "title": "Commented",
            "slug": "commented",
            "content": "X",
            "is_published": True,
            "category_ids": [],
        },
        headers=h,
    )
    pid = pr.get_json()["id"]

    r0 = client.get(f"/api/posts/{pid}/comments")
    assert r0.status_code == 200
    assert r0.get_json() == []

    client.post(f"/api/posts/{pid}/comments", json={"body": "First"}, headers=h)
    r1 = client.get(f"/api/posts/{pid}/comments")
    assert r1.status_code == 200
    assert len(r1.get_json()) == 1
    cid = r1.get_json()[0]["id"]

    r_patch = client.patch(
        f"/api/comments/{cid}",
        json={"body": "Updated"},
        headers=h,
    )
    assert r_patch.status_code == 200
    assert r_patch.get_json()["body"] == "Updated"

    r_del = client.delete(f"/api/comments/{cid}", headers=h)
    assert r_del.status_code == 204

    r2 = client.get(f"/api/posts/{pid}/comments")
    assert r2.get_json() == []

    r_forbid = client.patch(
        f"/api/comments/999",
        json={"body": "Nope"},
        headers=user_b["headers"],
    )
    assert r_forbid.status_code == 404


def test_auth_refresh(client, user_a):
    login = client.post(
        "/api/auth/login",
        json={"email": "alice@example.com", "password": "password1234"},
    )
    refresh = login.get_json()["refresh_token"]
    r = client.post(
        "/api/auth/refresh",
        headers={"Authorization": f"Bearer {refresh}"},
    )
    assert r.status_code == 200
    assert "access_token" in r.get_json()


def test_categories_list_and_detail(client, user_a):
    h = user_a["headers"]
    client.post(
        "/api/categories",
        json={"name": "News", "slug": "news", "description": "N"},
        headers=h,
    )
    r = client.get("/api/categories")
    assert r.status_code == 200
    cats = r.get_json()
    assert len(cats) == 1
    r2 = client.get(f"/api/categories/{cats[0]['id']}")
    assert r2.status_code == 200
    assert r2.get_json()["slug"] == "news"


def test_post_unknown_category_ids(client, user_a):
    h = user_a["headers"]
    r = client.post(
        "/api/posts",
        json={
            "title": "Bad",
            "slug": "bad-cat",
            "content": "Z",
            "is_published": True,
            "category_ids": [99999],
        },
        headers=h,
    )
    assert r.status_code == 400
    assert "Unknown category" in r.get_json()["error"]


def test_search_with_category_filter(client, user_a):
    h = user_a["headers"]
    cr = client.post(
        "/api/categories",
        json={"name": "T", "slug": "t", "description": None},
        headers=h,
    )
    cid = cr.get_json()["id"]
    client.post(
        "/api/posts",
        json={
            "title": "CatSearch",
            "slug": "cat-search",
            "content": "CatSearch body",
            "is_published": True,
            "category_ids": [cid],
        },
        headers=h,
    )
    r = client.get(
        "/api/search",
        query_string={"q": "CatSearch", "category_id": cid, "page": 1, "per_page": 20},
    )
    assert r.status_code == 200
    assert len(r.get_json()["items"]) == 1


def test_draft_post_hidden_from_other_user(client, user_a, user_b):
    h = user_a["headers"]
    pr = client.post(
        "/api/posts",
        json={
            "title": "Secret",
            "slug": "secret",
            "content": "S",
            "is_published": False,
            "category_ids": [],
        },
        headers=h,
    )
    pid = pr.get_json()["id"]
    r = client.get(f"/api/posts/{pid}", headers=user_b["headers"])
    assert r.status_code == 404
