"""API FastAPI del Sprint 1 y 2: autenticación TikTok y endpoints de videos."""
from __future__ import annotations

import os
from typing import Any

from dotenv import load_dotenv

# Cargar .env antes de importar oauth: ese módulo lee TIKTOK_REQUEST_TIMEOUT y
# OAUTH_STORAGE_TYPE al importarse, por lo que debían estar disponibles ya.
load_dotenv()

from fastapi import FastAPI, HTTPException, UploadFile, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse

from . import oauth
from .exceptions import register_exception_handlers
from .schemas import (
    AuthStatusResponse,
    AuthUrlResponse,
    CreatorInfoResponse,
    HealthResponse,
    LogoutResponse,
    PublishStatusResponse,
    ScheduleListResponse,
    SchedulePostRequest,
    SchedulePostResponse,
    UploadChunkRequest,
    VideoDeleteResponse,
    VideoListResponse,
    VideoUploadResponse,
)
from .tiktok_api import query_creator_info, status_fetch, video_init, TikTokAPIError
from .video_api import delete_video, list_videos, upload_video

app = FastAPI(title="TikTok Publisher API", version="0.2.0")

register_exception_handlers(app)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:5174",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health", response_model=HealthResponse)
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/api/auth/url", response_model=AuthUrlResponse)
def auth_url() -> dict[str, str]:
    """URL de autorización de Login Kit con el scope video.publish."""
    url, state = oauth.build_authorization_url()
    return {"url": url, "state": state}


@app.get("/api/auth/callback")
@app.get("/api/auth/callback/")
def auth_callback(code: str, state: str) -> RedirectResponse:
    """Callback OAuth: valida state, intercambia code por token y vuelve a la SPA."""
    if not oauth.validate_state(state):
        raise HTTPException(status_code=400, detail="State OAuth inválido o expirado")
    code_verifier = oauth.consume_code_verifier(state)
    try:
        token = oauth.exchange_code_for_token(code, code_verifier)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Error al obtener token: {exc}")
    oauth.save_token(token)

    frontend = os.getenv("FRONTEND_URL", "http://localhost:5174").rstrip("/")
    return RedirectResponse(url=f"{frontend}/?auth=success", status_code=303)


@app.get("/api/auth/status", response_model=AuthStatusResponse)
def auth_status() -> dict[str, object]:
    """Estado del token sin exponer secretos al frontend."""
    return oauth.get_token_status()


@app.post("/api/auth/logout", response_model=LogoutResponse)
def auth_logout() -> dict[str, str]:
    """Cierra la sesión local (borra el token del backend)."""
    oauth.clear_token()
    return {"status": "ok"}


# ---------- Sprint 2: Creator Info ----------

@app.get("/api/creator-info", response_model=CreatorInfoResponse)
def creator_info() -> dict[str, object]:
    """Devuelve la información del creador de TikTok (opciones de privacidad,
    duet, comment, stitch y duración máxima). Requiere token válido."""
    try:
        return query_creator_info()
    except TikTokAPIError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


# ---------- Sprint 2: Videos ----------

@app.get("/api/videos", response_model=VideoListResponse)
def get_videos() -> VideoListResponse:
    """Lista los videos subidos al backend."""
    return list_videos()


@app.post("/api/videos", response_model=VideoUploadResponse, status_code=status.HTTP_201_CREATED)
async def post_video(file: UploadFile) -> VideoUploadResponse:
    """Sube un video al backend. Valida formato MP4/H.264 y tamaño máximo."""
    return await upload_video(file)


@app.delete("/api/videos/{video_id}", response_model=VideoDeleteResponse)
def delete_video_endpoint(video_id: str) -> VideoDeleteResponse:
    """Elimina un video del backend por su ID."""
    return delete_video(video_id)


# ---------- Sprint 4: Programación y publicación ----------

@app.post(
    "/api/schedule",
    response_model=SchedulePostResponse,
    status_code=status.HTTP_201_CREATED,
)
def schedule_post(request: SchedulePostRequest) -> SchedulePostResponse:
    """Inicializa una publicación en TikTok (video/init) y programa el post localmente.

    Llama a TikTok video/init para obtener publish_id y (si FILE_UPLOAD) upload_url.
    El post se guarda localmente con estado 'pending'.
    """
    try:
        # Construir post_info para TikTok
        post_info = {
            "title": request.caption,
            "privacy_level": request.privacy_level,
            "disable_duet": request.disable_duet,
            "disable_comment": request.disable_comment,
            "disable_stitch": request.disable_stitch,
            "video_cover_timestamp_ms": request.video_cover_timestamp_ms,
        }

        # Determinar source_info (FILE_UPLOAD por defecto)
        source_info = {
            "source": "FILE_UPLOAD",
        }

        result = video_init(post_info, source_info)

        post: dict[str, Any] = {
            "id": request.video_id,  # Usamos video_id como post_id local por simplicidad
            "publish_id": result.get("publish_id", ""),
            "upload_url": result.get("upload_url", ""),
            "status": "pending",
            "publish_at": request.publish_at,
            "caption": request.caption,
            "privacy_level": request.privacy_level,
            "created_at": __import__("time").time(),
        }

        # Guardar en memoria (reusar _tokens como almacenamiento temporal de posts)
        if not hasattr(oauth, "_scheduled_posts"):
            oauth._scheduled_posts: dict[str, dict[str, Any]] = {}
        oauth._scheduled_posts[post["id"]] = post

        return SchedulePostResponse(
            post_id=post["id"],
            publish_id=post["publish_id"] or None,
            upload_url=post["upload_url"] or None,
            status="pending",
            message="Post programado correctamente",
        )
    except TikTokAPIError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@app.get("/api/schedule", response_model=ScheduleListResponse)
def list_scheduled_posts() -> ScheduleListResponse:
    """Lista todos los posts programados (local + estado de TikTok)."""
    posts: dict[str, dict[str, Any]] = getattr(oauth, "_scheduled_posts", {})
    post_list = []
    for post_id, post in posts.items():
        post_list.append({
            "id": post_id,
            "publish_id": post.get("publish_id", ""),
            "status": post.get("status", "pending"),
            "publish_at": post.get("publish_at", ""),
            "caption": post.get("caption", ""),
            "privacy_level": post.get("privacy_level", ""),
        })
    return ScheduleListResponse(posts=post_list)


@app.post("/api/schedule/status", response_model=list[PublishStatusResponse])
def fetch_schedule_status() -> list[PublishStatusResponse]:
    """Consulta el estado de publicación en TikTok para todos los publish_ids pendientes."""
    posts: dict[str, dict[str, Any]] = getattr(oauth, "_scheduled_posts", {})
    publish_ids = [p.get("publish_id", "") for p in posts.values() if p.get("publish_id")]

    if not publish_ids:
        return []

    try:
        data = status_fetch(publish_ids)

        # Normalizar respuesta
        results: list[PublishStatusResponse] = []
        if isinstance(data, dict):
            # TikTok puede devolver {"publish_ids": {"publish_id": {"status": "..."}}}
            for pid in publish_ids:
                pid_data = data.get(pid, {}) if isinstance(data.get(pid), dict) else {}
                status_val = pid_data.get("status", "unknown")
                results.append(PublishStatusResponse(
                    publish_id=pid,
                    status=status_val,
                ))
                # Actualizar estado local
                for post_id, post in posts.items():
                    if post.get("publish_id") == pid:
                        post["status"] = status_val
        elif isinstance(data, list):
            for item in data:
                pid = item.get("publish_id", "")
                status_val = item.get("status", "unknown")
                results.append(PublishStatusResponse(
                    publish_id=pid,
                    status=status_val,
                ))
                for post_id, post in posts.items():
                    if post.get("publish_id") == pid:
                        post["status"] = status_val

        return results
    except TikTokAPIError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@app.put("/api/upload/{publish_id}")
def upload_chunk(publish_id: str, request: UploadChunkRequest) -> dict[str, str]:
    """Sube un chunk de video al upload_url de TikTok (FILE_UPLOAD).

    Recibe el chunk en base64 y lo envía al upload_url obtenido en video/init.
    """
    posts: dict[str, dict[str, Any]] = getattr(oauth, "_scheduled_posts", {})
    upload_url = None

    for post in posts.values():
        if post.get("publish_id") == publish_id:
            upload_url = post.get("upload_url")
            break

    if not upload_url:
        raise HTTPException(status_code=404, detail="Publish ID no encontrado o sin upload_url")

    import base64

    try:
        chunk_data = base64.b64decode(request.chunk_data)
    except Exception:
        raise HTTPException(status_code=400, detail="chunk_data no es base64 válido")

    try:
        from .tiktok_api import send_video_file
        result = send_video_file(
            upload_url=upload_url,
            content=chunk_data,
            chunk_size=len(chunk_data),
            total_chunks=request.total_chunks,
        )
        # Marcar como uploading
        for post in posts.values():
            if post.get("publish_id") == publish_id:
                post["status"] = "uploading"
        return {"status": "uploaded", "publish_id": publish_id}
    except TikTokAPIError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
