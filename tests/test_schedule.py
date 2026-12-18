"""Pruebas unitarias de programación y publicación (Sprint 4, T-4.2/T-4.4/T-4.8)."""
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
    if hasattr(oauth, "_scheduled_posts"):
        oauth._scheduled_posts.clear()
    yield
    oauth.clear_token()
    if hasattr(oauth, "_scheduled_posts"):
        oauth._scheduled_posts.clear()


class FakeResponse:
    def __init__(self, payload: Any, status_code: int = 200):
        self.payload = payload
        self.status_code = status_code
        self.text = str(payload)

    def raise_for_status(self) -> None:
        if self.status_code >= 400:
            raise Exception(f"HTTP {self.status_code}")

    def json(self) -> Any:
        return self.payload


def test_schedule_post_valido(monkeypatch: pytest.MonkeyPatch):
    """Programar un post con video válido debe retornar 201 y publish_id."""
    # Guardar token válido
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
            "publish_id": "publish_abc123",
            "upload_url": "https://upload.tiktok.com/upload/abc",
            "upload_ticket": "ticket_xyz",
        }
    }

    monkeypatch.setattr(
        tiktok_api.requests, "post", lambda *a, **k: FakeResponse(payload)
    )

    response = client.post(
        "/api/schedule",
        json={
            "video_id": "video-1",
            "publish_at": "2026-12-20T10:00:00",
            "caption": "Mi video de prueba",
            "privacy_level": "SELF_ONLY",
            "disable_duet": False,
            "disable_comment": False,
            "disable_stitch": False,
            "video_cover_timestamp_ms": 0,
        },
    )
    assert response.status_code == 201
    data = response.json()
    assert data["post_id"] == "video-1"
    assert data["publish_id"] == "publish_abc123"
    assert data["upload_url"] == "https://upload.tiktok.com/upload/abc"
    assert data["status"] == "pending"


def test_schedule_post_sin_token_devuelve_400():
    """Sin token válido, /api/schedule debe devolver 400."""
    response = client.post(
        "/api/schedule",
        json={
            "video_id": "video-1",
            "publish_at": "2026-12-20T10:00:00",
            "caption": "Test",
        },
    )
    assert response.status_code == 400


def test_listar_programados_vacio():
    """Sin posts programados, la lista debe estar vacía."""
    response = client.get("/api/schedule")
    assert response.status_code == 200
    assert response.json()["posts"] == []


def test_listar_programados_despues_de_agendar(monkeypatch: pytest.MonkeyPatch):
    """Después de agendar, el post debe aparecer en la lista."""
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
            "publish_id": "publish_def456",
            "upload_url": "https://upload.tiktok.com/upload/def",
        }
    }
    monkeypatch.setattr(
        tiktok_api.requests, "post", lambda *a, **k: FakeResponse(payload)
    )

    client.post(
        "/api/schedule",
        json={
            "video_id": "video-2",
            "publish_at": "2026-12-21T14:00:00",
            "caption": "Segundo video",
        },
    )

    response = client.get("/api/schedule")
    assert response.status_code == 200
    posts = response.json()["posts"]
    assert len(posts) == 1
    assert posts[0]["publish_id"] == "publish_def456"


def test_fetch_status_devuelve_lista(monkeypatch: pytest.MonkeyPatch):
    """POST /api/schedule/status debe devolver lista de estados."""
    oauth.save_token(
        {
            "access_token": "fake-access-token",
            "refresh_token": "fake-refresh",
            "open_id": "open-123",
            "scopes": ["video.publish"],
            "expires_at": 9_999_999_999,
        }
    )

    # Agendar un post primero
    payload_init = {
        "data": {
            "publish_id": "publish_status_1",
            "upload_url": "https://upload.tiktok.com/upload/status1",
        }
    }
    monkeypatch.setattr(
        tiktok_api.requests, "post", lambda *a, **k: FakeResponse(payload_init)
    )
    client.post(
        "/api/schedule",
        json={
            "video_id": "video-3",
            "publish_at": "2026-12-22T09:00:00",
            "caption": "Tercero",
        },
    )

    # Ahora simular respuesta de status/fetch
    payload_status = {
        "data": {
            "publish_status_1": {
                "status": "processing",
            }
        }
    }
    monkeypatch.setattr(
        tiktok_api.requests, "post", lambda *a, **k: FakeResponse(payload_status)
    )

    response = client.post("/api/schedule/status")
    assert response.status_code == 200
    data = response.json()
    assert len(data) == 1
    assert data[0]["publish_id"] == "publish_status_1"
    assert data[0]["status"] == "processing"


def test_fetch_status_sin_publicaciones():
    """Sin publicaciones, status debe devolver lista vacía."""
    response = client.post("/api/schedule/status")
    assert response.status_code == 200
    assert response.json() == []


def test_upload_chunk_sin_publish_id_devuelve_404():
    """Subir chunk a publish_id inexistente debe devolver 404."""
    response = client.put(
        "/api/upload/publish_id_inexistente",
        json={
            "publish_id": "publish_id_inexistente",
            "chunk_data": "dGVzdA==",
            "chunk_index": 0,
            "total_chunks": 1,
        },
    )
    assert response.status_code == 404
