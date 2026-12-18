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
VIDEO_INIT_URL = "https://open.tiktokapis.com/v2/post/publish/video/init/"
STATUS_FETCH_URL = "https://open.tiktokapis.com/v2/post/publish/status/fetch/"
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


# ---------- video/init ----------

def video_init(post_info: dict[str, Any], source_info: dict[str, Any]) -> dict[str, Any]:
    """Inicializa una publicación de video en TikTok.

    Llama a POST /v2/post/publish/video/init/ con post_info y source_info.
    Devuelve publish_id y (si FILE_UPLOAD) upload_url.
    """
    headers = _auth_headers()
    headers["Content-Type"] = "application/json"

    payload = {
        "post_info": post_info,
        "source_info": source_info,
    }

    response = requests.post(
        VIDEO_INIT_URL,
        headers=headers,
        json=payload,
        timeout=TIMEOUT,
    )

    if response.status_code >= 400:
        detail = response.text
        try:
            payload_err = response.json()
            error = payload_err.get("error", {})
            if isinstance(error, dict):
                detail = error.get("message") or error.get("code") or detail
            else:
                detail = str(payload_err)
        except Exception:
            pass
        raise TikTokAPIError(f"TikTok API error ({response.status_code}): {detail}")

    payload = response.json()
    data = payload.get("data", payload)

    return {
        "publish_id": data.get("publish_id", ""),
        "upload_url": data.get("upload_url", ""),
        "upload_ticket": data.get("upload_ticket", ""),
    }


# ---------- send video file (chunks) ----------

def send_video_file(upload_url: str, content: bytes, chunk_size: int, total_chunks: int) -> dict[str, Any]:
    """Envía chunks de video al upload_url de TikTok (FILE_UPLOAD).

    Usa PUT con Content-Range headers.
    """
    headers = {
        "Content-Type": "video/mp4",
        "Content-Range": f"bytes 0-{chunk_size - 1}/{total_chunks}",
    }

    response = requests.put(
        upload_url,
        data=content,
        headers=headers,
        timeout=TIMEOUT,
    )

    if response.status_code >= 400:
        detail = response.text
        raise TikTokAPIError(f"TikTok upload error ({response.status_code}): {detail}")

    return {"status": "uploaded", "bytes_sent": len(content)}


# ---------- status/fetch ----------

def status_fetch(publish_ids: list[str]) -> dict[str, Any]:
    """Consulta el estado de publicación(es) en TikTok.

    Llama a POST /v2/post/publish/status/fetch/ con la lista de publish_ids.
    Devuelve el estado de cada publish_id (pending, uploading, processing, published, etc.)
    """
    headers = _auth_headers()
    headers["Content-Type"] = "application/json"

    payload = {"publish_ids": publish_ids}

    response = requests.post(
        STATUS_FETCH_URL,
        headers=headers,
        json=payload,
        timeout=TIMEOUT,
    )

    if response.status_code >= 400:
        detail = response.text
        try:
            payload_err = response.json()
            error = payload_err.get("error", {})
            if isinstance(error, dict):
                detail = error.get("message") or error.get("code") or detail
            else:
                detail = str(payload_err)
        except Exception:
            pass
        raise TikTokAPIError(f"TikTok API error ({response.status_code}): {detail}")

    payload = response.json()
    data = payload.get("data", payload)

    return data
