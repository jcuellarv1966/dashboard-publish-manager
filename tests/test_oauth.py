"""Pruebas unitarias del flujo OAuth (T-1.9)."""
from __future__ import annotations

from urllib.parse import parse_qs, urlparse

import pytest

from server import oauth


class FakeResponse:
    def __init__(self, payload: dict):
        self.payload = payload

    def raise_for_status(self) -> None:
        return None

    def json(self) -> dict:
        return self.payload


@pytest.fixture(autouse=True)
def _entorno(monkeypatch: pytest.MonkeyPatch):
    monkeypatch.setenv("TIKTOK_CLIENT_KEY", "test-key")
    monkeypatch.setenv("TIKTOK_CLIENT_SECRET", "test-secret")
    monkeypatch.setenv("TIKTOK_REDIRECT_URI", "http://localhost:8000/api/auth/callback")
    monkeypatch.setenv("TIKTOK_SCOPE", "video.publish")
    oauth.clear_token()
    oauth._pending_states.clear()
    oauth._code_verifiers.clear()
    yield
    oauth.clear_token()


def test_url_de_autorizacion_incluye_scope_y_state():
    url, state = oauth.build_authorization_url()
    params = parse_qs(urlparse(url).query)
    assert url.startswith(oauth.AUTHORIZE_URL)
    assert params["client_key"] == ["test-key"]
    assert params["scope"] == ["video.publish"]
    assert params["response_type"] == ["code"]
    assert params["state"] == [state]
    assert params["code_challenge_method"] == ["S256"]
    assert params["code_challenge"]
    assert state in oauth._code_verifiers


def test_code_verifier_se_consume_una_solavez():
    _, state = oauth.build_authorization_url()
    verifier = oauth.consume_code_verifier(state)
    assert verifier
    assert oauth.consume_code_verifier(state) == ""


def test_intercambio_envia_code_verifier(monkeypatch):
    capturado = {}

    def falso_post(url, data, timeout, headers=None):
        capturado.update(data)
        return FakeResponse({"data": {"access_token": "t", "open_id": "o"}})

    monkeypatch.setattr(oauth.requests, "post", falso_post)
    oauth.exchange_code_for_token("code", "verifier-123")
    assert capturado["code_verifier"] == "verifier-123"


def test_state_solo_se_puede_usar_una_vez():
    _, state = oauth.build_authorization_url()
    assert oauth.validate_state(state) is True
    assert oauth.validate_state(state) is False
    assert oauth.validate_state("invalido") is False


def test_intercambio_de_code_y_estado_sin_secretos(monkeypatch):
    payload = {
        "data": {
            "access_token": "token-secreto",
            "refresh_token": "refresh",
            "open_id": "open-123",
            "scope": "video.publish",
            "expires_in": 3600,
        }
    }
    monkeypatch.setattr(oauth.requests, "post", lambda *a, **k: FakeResponse(payload))

    token = oauth.exchange_code_for_token("code-abc")
    assert token["access_token"] == "token-secreto"
    oauth.save_token(token)

    status = oauth.get_token_status()
    assert status["valid"] is True
    assert status["scope_ok"] is True
    assert status["open_id"] == "open-123"
    assert "access_token" not in status
    assert "refresh_token" not in status


def test_token_vencido_no_es_valido(monkeypatch):
    payload = {
        "data": {
            "access_token": "t",
            "open_id": "o",
            "scope": "video.publish",
            "expires_in": -10,
        }
    }
    monkeypatch.setattr(oauth.requests, "post", lambda *a, **k: FakeResponse(payload))
    oauth.save_token(oauth.exchange_code_for_token("code"))
    assert oauth.get_token_status()["valid"] is False


def test_refresh_de_token(monkeypatch):
    payload = {
        "data": {
            "access_token": "nuevo-token",
            "open_id": "o",
            "scope": "video.publish",
            "expires_in": 3600,
        }
    }
    monkeypatch.setattr(oauth.requests, "post", lambda *a, **k: FakeResponse(payload))
    token = oauth.refresh_access_token("refresh")
    assert token["access_token"] == "nuevo-token"
