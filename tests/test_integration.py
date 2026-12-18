"""Pruebas de integración del backend con requests-mock (Sprint 5, T-5.2)."""
from __future__ import annotations

from typing import Any

import pytest
from fastapi.testclient import TestClient
from requests_mock import Mocker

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
    if hasattr(oauth, "_scheduled_posts"):
        oauth._scheduled_posts.clear()
    yield
    oauth.clear_token()
    if hasattr(oauth, "_scheduled_posts"):
        oauth._scheduled_posts.clear()


def test_health_endpoint():
    """GET /api/health debe devolver status ok."""
    response = client.get("/api/auth/health") if False else client.get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_creator_info_integracion(requests_mock: Mocker):
    """Integración: /api/creator-info llama a TikTok y devuelve datos normalizados."""
    oauth.save_token(
        {
            "access_token": "token-valido",
            "refresh_token": "refresh-valido",
            "open_id": "open-123",
            "scopes": ["video.publish"],
            "expires_at": 9_999_999_999,
        }
    )

    requests_mock.post(
        "https://open.tiktokapis.com/v2/post/publish/creator_info/query/",
        json={
            "data": {
                "creator_username": "usuario_integracion",
                "avatar_url": "https://ejemplo.com/avatar.jpg",
                "privacy_level_options": ["PUBLIC_TO_EVERYONE", "SELF_ONLY"],
                "comment_disabled": False,
                "duet_disabled": True,
                "stitch_disabled": False,
                "max_video_post_duration_sec": 60,
            }
        },
    )

    response = client.get("/api/creator-info")
    assert response.status_code == 200
    data = response.json()
    assert data["creator_username"] == "usuario_integracion"
    assert data["privacy_level_options"] == ["PUBLIC_TO_EVERYONE", "SELF_ONLY"]
    assert data["duet_disabled"] is True
    assert data["max_video_post_duration_sec"] == 60


def test_schedule_post_integracion(requests_mock: Mocker):
    """Integración: POST /api/schedule llama a video/init y guarda el post."""
    oauth.save_token(
        {
            "access_token": "token-valido",
            "refresh_token": "refresh-valido",
            "open_id": "open-123",
            "scopes": ["video.publish"],
            "expires_at": 9_999_999_999,
        }
    )

    requests_mock.post(
        "https://open.tiktokapis.com/v2/post/publish/video/init/",
        json={
            "data": {
                "publish_id": "publish_integracion_123",
                "upload_url": "https://upload.tiktok.com/upload/abc",
            }
        },
    )

    response = client.post(
        "/api/schedule",
        json={
            "video_id": "video-integracion",
            "publish_at": "2026-12-25T10:00:00",
            "caption": "Video de integración",
            "privacy_level": "SELF_ONLY",
        },
    )
    assert response.status_code == 201
    data = response.json()
    assert data["post_id"] == "video-integracion"
    assert data["publish_id"] == "publish_integracion_123"
    assert data["status"] == "pending"


def test_listar_programados_integracion(requests_mock: Mocker):
    """Integración: GET /api/schedule lista los posts programados."""
    oauth.save_token(
        {
            "access_token": "token-valido",
            "refresh_token": "refresh-valido",
            "open_id": "open-123",
            "scopes": ["video.publish"],
            "expires_at": 9_999_999_999,
        }
    )

    requests_mock.post(
        "https://open.tiktokapis.com/v2/post/publish/video/init/",
        json={
            "data": {
                "publish_id": "publish_list_123",
                "upload_url": "https://upload.tiktok.com/upload/list",
            }
        },
    )

    client.post(
        "/api/schedule",
        json={
            "video_id": "video-list",
            "publish_at": "2026-12-26T14:00:00",
            "caption": "Video para listar",
        },
    )

    response = client.get("/api/schedule")
    assert response.status_code == 200
    data = response.json()
    assert len(data["posts"]) == 1
    assert data["posts"][0]["publish_id"] == "publish_list_123"


def test_fetch_status_integracion(requests_mock: Mocker):
    """Integración: POST /api/schedule/status consulta estado de TikTok."""
    oauth.save_token(
        {
            "access_token": "token-valido",
            "refresh_token": "refresh-valido",
            "open_id": "open-123",
            "scopes": ["video.publish"],
            "expires_at": 9_999_999_999,
        }
    )

    # Agendar un post primero
    requests_mock.post(
        "https://open.tiktokapis.com/v2/post/publish/video/init/",
        json={"data": {"publish_id": "publish_status_int", "upload_url": "http://x"}},
    )
    client.post(
        "/api/schedule",
        json={
            "video_id": "video-status",
            "publish_at": "2026-12-27T09:00:00",
            "caption": "Estado",
        },
    )

    # Mock de status/fetch
    requests_mock.post(
        "https://open.tiktokapis.com/v2/post/publish/status/fetch/",
        json={
            "data": {
                "publish_status_int": {"status": "published"},
            }
        },
    )

    response = client.post("/api/schedule/status")
    assert response.status_code == 200
    data = response.json()
    assert len(data) == 1
    assert data[0]["publish_id"] == "publish_status_int"
    assert data[0]["status"] == "published"


def test_creator_info_sin_token_devuelve_400():
    """Sin token, /api/creator-info devuelve 400."""
    response = client.get("/api/creator-info")
    assert response.status_code == 400


def test_schedule_post_sin_token_devuelve_400():
    """Sin token, POST /api/schedule devuelve 400."""
    response = client.post(
        "/api/schedule",
        json={
            "video_id": "video-x",
            "publish_at": "2026-12-28T10:00:00",
            "caption": "Sin token",
        },
    )
    assert response.status_code == 400
