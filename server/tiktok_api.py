"""Cliente para la TikTok Content Posting API v2 (Sprint 2).

Implementa:
- Query Creator Info: obtiene opciones de privacidad, duet, comment, stitch y
  duración máxima de video para la cuenta autorizada.
"""
from __future__ import annotations

from typing import Any

import requests

from . import oauth

CREATOR_INFO_URL = "https://open.tiktokapis.com/v2/post/publish/creator_info/query/"
TIMEOUT = int(oauth.TIMEOUT)  # reusa el timeout configurado


class TikTokAPIError(Exception):
    """Error devuelto por la TikTok Content Posting API."""


def _auth_headers() -> dict[str, str]:
    token = oauth.get_current_token()
    if not token or not token.get("access_token"):
        raise TikTokAPIError("No hay access token disponible. Conéctese a TikTok primero.")
    return {"Authorization": f"Bearer {token['access_token']}"}


def query_creator_info() -> dict[str, Any]:
    """Llama a creator_info/query de TikTok y devuelve las opciones de la cuenta.

    Retorna un dict con:
      creator_username, avatar_url, privacy_level_options,
      comment_disabled, duet_disabled, stitch_disabled,
      max_video_post_duration_sec
    """
    headers = _auth_headers()
    headers["Content-Type"] = "application/json"

    response = requests.post(
        CREATOR_INFO_URL,
        headers=headers,
        json={},
        timeout=TIMEOUT,
    )

    if response.status_code >= 400:
        detail = response.text
        try:
            payload = response.json()
            error = payload.get("error", {})
            if isinstance(error, dict):
                detail = error.get("message") or error.get("code") or detail
            else:
                detail = str(payload)
        except Exception:
            pass
        raise TikTokAPIError(f"TikTok API error ({response.status_code}): {detail}")

    payload = response.json()
    data = payload.get("data", payload)

    # Normalizar campos según la respuesta de TikTok
    return {
        "creator_username": data.get("creator_username", ""),
        "avatar_url": data.get("avatar_url", ""),
        "privacy_level_options": data.get("privacy_level_options", ["PUBLIC_TO_EVERYONE"]),
        "comment_disabled": bool(data.get("comment_disabled", False)),
        "duet_disabled": bool(data.get("duet_disabled", False)),
        "stitch_disabled": bool(data.get("stitch_disabled", False)),
        "max_video_post_duration_sec": int(data.get("max_video_post_duration_sec", 60)),
    }
