"""Pruebas unitarias del endpoint /api/creator-info (Sprint 2, T-2.1/T-2.2)."""
from __future__ import annotations

from typing import Any

import pytest
from fastapi.testclient import TestClient

from server import oauth, tiktok_api
from server.main import app

client = TestClient(app)


@pytest.fixture(autouse=True)
def _entorno(monkeypatch: pytest.MonkeyPatch):
    monkeypatch.setenv("TIKTOK_CLIENT_KEY", "test-key")
    monkeypatch.setenv("TIKTOK_CLIENT_SECRET", "test-secret")
    monkeypatch.setenv("TIKTOK_REDIRECT_URI", "http://localhost:8000/api/auth/callback")
    monkeypatch.setenv("FRONTEND_URL", "http://localhost:5174")
    monkeypatch.setenv("TIKTOK_SCOPE", "video.publish")
    oauth.clear_token()
    oauth._pending_states.clear()
    oauth._code_verifiers.clear()
    yield
    oauth.clear_token()


class FakeResponse:
    def __init__(self, payload: dict, status_code: int = 200):
        self.payload = payload
        self.status_code = status_code
        self.text = str(payload)

    def raise_for_status(self) -> None:
        if self.status_code >= 400:
            raise Exception(f"HTTP {self.status_code}")

    def json(self) -> dict:
        return self.payload


def test_creator_info_sin_token_devuelve_400():
    """Sin token válido, el endpoint debe devolver 400."""
    response = client.get("/api/creator-info")
    assert response.status_code == 400


def test_creator_info_con_token_valido(monkeypatch: pytest.MonkeyPatch):
    """Con token válido y mocked de TikTok API, devuelve la info del creador."""
    # Guardar un token falso válido
    oauth.save_token(
        {
            "access_token": "fake-access-token",
            "refresh_token": "fake-refresh",
            "open_id": "open-123",
            "scopes": ["video.publish"],
            "expires_at": 9_999_999_999,
        }
    )

    payload = {
        "data": {
            "creator_username": "usuario_prueba",
            "avatar_url": "https://ejemplo.com/avatar.jpg",
            "privacy_level_options": ["PUBLIC_TO_EVERYONE", "SELF_ONLY"],
            "comment_disabled": False,
            "duet_disabled": True,
            "stitch_disabled": False,
            "max_video_post_duration_sec": 60,
        }
    }

    monkeypatch.setattr(
        tiktok_api.requests, "post", lambda *a, **k: FakeResponse(payload)
    )

    response = client.get("/api/creator-info")
    assert response.status_code == 200
    data = response.json()
    assert data["creator_username"] == "usuario_prueba"
    assert data["avatar_url"] == "https://ejemplo.com/avatar.jpg"
    assert "PUBLIC_TO_EVERYONE" in data["privacy_level_options"]
    assert data["duet_disabled"] is True
    assert data["comment_disabled"] is False
    assert data["stitch_disabled"] is False
    assert data["max_video_post_duration_sec"] == 60


def test_creator_info_tiktok_error_devuelve_400(monkeypatch: pytest.MonkeyPatch):
    """Si TikTok API devuelve error, el endpoint debe devolver 400."""
    oauth.save_token(
        {
            "access_token": "fake-access-token",
            "refresh_token": "fake-refresh",
            "open_id": "open-123",
            "scopes": ["video.publish"],
            "expires_at": 9_999_999_999,
        }
    )

    monkeypatch.setattr(
        tiktok_api.requests,
        "post",
        lambda *a, **k: FakeResponse({"error": {"message": "Token inválido"}}, 401),
    )

    response = client.get("/api/creator-info")
    assert response.status_code == 400
