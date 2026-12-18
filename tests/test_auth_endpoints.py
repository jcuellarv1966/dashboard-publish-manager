"""Pruebas de los endpoints de autenticación (T-1.9)."""
from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from server import oauth
from server.main import app

client = TestClient(app)


@pytest.fixture(autouse=True)
def _entorno(monkeypatch: pytest.MonkeyPatch):
    monkeypatch.setenv("TIKTOK_CLIENT_KEY", "test-key")
    monkeypatch.setenv("TIKTOK_CLIENT_SECRET", "test-secret")
    monkeypatch.setenv("TIKTOK_REDIRECT_URI", "http://localhost:8000/api/auth/callback")
    monkeypatch.setenv("FRONTEND_URL", "http://localhost:5174")
    oauth.clear_token()
    oauth._pending_states.clear()
    oauth._code_verifiers.clear()
    yield
    oauth.clear_token()


def test_health():
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_endpoint_url_devuelve_url_y_state():
    response = client.get("/api/auth/url")
    assert response.status_code == 200
    data = response.json()
    assert "state" in data and "url" in data
    assert "video.publish" in data["url"]


def test_status_sin_token():
    response = client.get("/api/auth/status")
    assert response.status_code == 200
    data = response.json()
    assert data["valid"] is False
    assert "access_token" not in data


def test_callback_rechaza_state_invalido():
    response = client.get("/api/auth/callback", params={"code": "abc", "state": "malo"})
    assert response.status_code == 400


def test_callback_guarda_token_y_redirige(monkeypatch):
    monkeypatch.setattr(
        oauth,
        "exchange_code_for_token",
        lambda code, code_verifier='': {
            "access_token": "secreto",
            "refresh_token": "r",
            "open_id": "open-1",
            "scopes": ["video.publish"],
            "expires_at": 9_999_999_999,
        },
    )
    _, state = oauth.build_authorization_url()
    response = client.get(
        "/api/auth/callback",
        params={"code": "abc", "state": state},
        follow_redirects=False,
    )
    assert response.status_code == 303
    assert "auth=success" in response.headers["location"]

    status = client.get("/api/auth/status").json()
    assert status["valid"] is True
    assert "access_token" not in status


def test_logout_limpia_el_token():
    oauth.save_token(
        {
            "access_token": "t",
            "open_id": "o",
            "scopes": ["video.publish"],
            "expires_at": 9_999_999_999,
        }
    )
    assert client.get("/api/auth/status").json()["valid"] is True
    response = client.post("/api/auth/logout")
    assert response.status_code == 200
    assert client.get("/api/auth/status").json()["valid"] is False
