"""Flujo OAuth de TikTok Login Kit (T-1.3).

El access token nunca sale del backend: solo se expone un estado público
sin secretos mediante ``get_token_status``.
"""
from __future__ import annotations

import base64
import hashlib
import os
import secrets
import time
from typing import Any
from urllib.parse import urlencode

import requests

AUTHORIZE_URL = "https://www.tiktok.com/v2/auth/authorize/"
TOKEN_URL = "https://open.tiktokapis.com/v2/oauth/token/"
DEFAULT_SCOPE = "video.publish"
TIMEOUT = int(os.getenv("TIKTOK_REQUEST_TIMEOUT", "10"))

# Estado del flujo y tokens en memoria (sin base de datos, según el plan).
_pending_states: set[str] = set()
_code_verifiers: dict[str, str] = {}
_tokens: dict[str, dict[str, Any]] = {}
_current_open_id: str | None = None

# --- Persistencia opcional ------------------------------------------------
_STORAGE_TYPE = os.getenv("OAUTH_STORAGE_TYPE", "memory")
_STORAGE_PATH = os.getenv("OAUTH_STORAGE_PATH", ".oauth_storage.json")
_storage: Any = None

if _STORAGE_TYPE == "json":
    from server.storage import JsonStorage

    _storage = JsonStorage(_STORAGE_PATH)
    # Cargar estado persistido al iniciar (si existe).
    _loaded = _storage.load()
    _pending_states = set(_loaded.get("states", []))
    _code_verifiers = _loaded.get("verifiers", {})
    _tokens = _loaded.get("tokens", {})
    _current_open_id = _loaded.get("current_open_id")


def _persist() -> None:
    """Guarda el estado en memoria al almacenamiento persistente (si está activo)."""
    if _storage is None:
        return
    _storage.save_tokens(_tokens)
    _storage.save_states(_pending_states)
    _storage.save_verifiers(_code_verifiers)
    _storage.save_current_open_id(_current_open_id)


class OAuthError(Exception):
    """Error devuelto por TikTok durante el intercambio OAuth."""


def client_key() -> str:
    return os.getenv("TIKTOK_CLIENT_KEY", "")


def client_secret() -> str:
    return os.getenv("TIKTOK_CLIENT_SECRET", "")


def redirect_uri() -> str:
    return os.getenv(
        "TIKTOK_REDIRECT_URI", "http://localhost:8001/api/auth/callback"
    )


def scope() -> str:
    return os.getenv("TIKTOK_SCOPE", DEFAULT_SCOPE)


def _b64url(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def _pkce_pair() -> tuple[str, str]:
    """Genera (code_verifier, code_challenge) con PKCE S256."""
    verifier = _b64url(secrets.token_bytes(32))
    challenge = _b64url(hashlib.sha256(verifier.encode("ascii")).digest())
    return verifier, challenge


def build_authorization_url() -> tuple[str, str]:
    """Devuelve (url de autorización, state) y registra el state y su verifier."""
    state = secrets.token_urlsafe(24)
    verifier, challenge = _pkce_pair()
    _pending_states.add(state)
    _code_verifiers[state] = verifier
    _persist()
    params = {
        "client_key": client_key(),
        "scope": scope(),
        "response_type": "code",
        "redirect_uri": redirect_uri(),
        "state": state,
        "code_challenge": challenge,
        "code_challenge_method": "S256",
    }
    return f"{AUTHORIZE_URL}?{urlencode(params)}", state


def validate_state(state: str) -> bool:
    """Consume un state; solo puede usarse una vez."""
    if state not in _pending_states:
        return False
    _pending_states.discard(state)
    _persist()
    return True


def consume_code_verifier(state: str) -> str:
    """Devuelve y elimina el code_verifier asociado al state."""
    return _code_verifiers.pop(state, "")


def _unwrap(payload: dict[str, Any]) -> dict[str, Any]:
    """TikTok devuelve {'data': {...}} o directamente el objeto de token."""
    data = payload.get("data")
    if isinstance(data, dict):
        return data
    return payload


def _check_error(payload: dict[str, Any]) -> None:
    error = payload.get("error")
    if error:
        if isinstance(error, dict):
            raise OAuthError(str(error.get("message") or error))
        detail = payload.get("error_description") or error
        raise OAuthError(str(detail))


def exchange_code_for_token(code: str, code_verifier: str = "") -> dict[str, Any]:
    """Intercambia el ``code`` del callback por un token de usuario (PKCE)."""
    body = {
        "client_key": client_key(),
        "client_secret": client_secret(),
        "code": code,
        "grant_type": "authorization_code",
        "redirect_uri": redirect_uri(),
    }
    if code_verifier:
        body["code_verifier"] = code_verifier
    response = requests.post(
        TOKEN_URL,
        data=body,
        headers={"Content-Type": "application/x-www-form-urlencoded"},
        timeout=TIMEOUT,
    )
    response.raise_for_status()
    payload = response.json()
    _check_error(payload)
    token = _unwrap(payload)
    if not token.get("access_token"):
        raise OAuthError("TikTok no devolvió access_token")
    return _normalize(token)


def refresh_access_token(refresh_token: str) -> dict[str, Any]:
    """Renueva un token vencido mediante Login Kit."""
    body = {
        "client_key": client_key(),
        "client_secret": client_secret(),
        "grant_type": "refresh_token",
        "refresh_token": refresh_token,
    }
    response = requests.post(
        TOKEN_URL,
        data=body,
        headers={"Content-Type": "application/x-www-form-urlencoded"},
        timeout=TIMEOUT,
    )
    response.raise_for_status()
    payload = response.json()
    _check_error(payload)
    return _normalize(_unwrap(payload))


def _normalize(token: dict[str, Any]) -> dict[str, Any]:
    scopes = token.get("scope", "")
    if isinstance(scopes, str):
        scopes_list = [s.strip() for s in scopes.split(",") if s.strip()]
    else:
        scopes_list = list(scopes or [])
    expires_in = int(token.get("expires_in", 0) or 0)
    return {
        "access_token": token["access_token"],
        "refresh_token": token.get("refresh_token", ""),
        "open_id": token.get("open_id", ""),
        "scopes": scopes_list,
        "expires_at": time.time() + expires_in if expires_in else None,
    }


def save_token(token: dict[str, Any]) -> None:
    open_id = token.get("open_id") or "default"
    _tokens[open_id] = token
    global _current_open_id
    _current_open_id = open_id
    _persist()


def get_current_token() -> dict[str, Any] | None:
    if _current_open_id is None:
        return None
    return _tokens.get(_current_open_id)


def clear_token() -> None:
    global _current_open_id
    if _current_open_id is not None:
        _tokens.pop(_current_open_id, None)
    _current_open_id = None
    _persist()


def get_token_status() -> dict[str, Any]:
    """Estado público del token: jamás incluye el access token."""
    token = get_current_token()
    if token is None:
        return {
            "valid": False,
            "open_id": None,
            "scopes": [],
            "scope_ok": False,
            "expires_at": None,
            "seconds_remaining": 0,
        }

    expires_at = token.get("expires_at")
    seconds = max(0, int(expires_at - time.time())) if expires_at else 0
    scopes = token.get("scopes", [])
    scope_ok = scope() in scopes
    return {
        "valid": seconds > 0 and scope_ok,
        "open_id": token.get("open_id"),
        "scopes": scopes,
        "scope_ok": scope_ok,
        "expires_at": expires_at,
        "seconds_remaining": seconds,
    }
