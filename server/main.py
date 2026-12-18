"""API FastAPI del Sprint 1 y 2: autenticación TikTok y endpoints de videos."""
from __future__ import annotations

import os

from dotenv import load_dotenv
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
    VideoDeleteResponse,
    VideoListResponse,
    VideoUploadResponse,
)
from .tiktok_api import query_creator_info, TikTokAPIError
from .video_api import delete_video, list_videos, upload_video

load_dotenv()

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
