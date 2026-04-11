import pytest

from app import create_app
from app.extensions import db


@pytest.fixture
def app():
    application = create_app("testing")
    with application.app_context():
        db.drop_all()
        db.create_all()
    yield application


@pytest.fixture
def client(app):
    return app.test_client()


def auth_headers(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def user_a(client):
    r = client.post(
        "/api/auth/register",
        json={
            "username": "alice",
            "email": "alice@example.com",
            "password": "password1234",
        },
    )
    assert r.status_code == 201
    r = client.post(
        "/api/auth/login",
        json={"email": "alice@example.com", "password": "password1234"},
    )
    assert r.status_code == 200
    data = r.get_json()
    token = data["access_token"]
    return {"token": token, "headers": auth_headers(token)}


@pytest.fixture
def user_b(client):
    r = client.post(
        "/api/auth/register",
        json={
            "username": "bob",
            "email": "bob@example.com",
            "password": "password1234",
        },
    )
    assert r.status_code == 201
    r = client.post(
        "/api/auth/login",
        json={"email": "bob@example.com", "password": "password1234"},
    )
    assert r.status_code == 200
    token = r.get_json()["access_token"]
    return {"token": token, "headers": auth_headers(token)}
