"""Esquemas Pydantic para validación de request/response (Sprint 1 y 2)."""
from __future__ import annotations

from typing import List, Optional

from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    status: str = Field(default="ok", description="Estado del servicio")


class AuthUrlResponse(BaseModel):
    url: str = Field(..., description="URL de autorización de TikTok")
    state: str = Field(..., description="State de CSRF/PKCE")


class AuthStatusResponse(BaseModel):
    valid: bool = Field(..., description="¿El token es válido y no expirado?")
    open_id: Optional[str] = Field(default=None, description="ID de usuario de TikTok")
    scopes: List[str] = Field(default_factory=list, description="Scopes concedidos")
    scope_ok: bool = Field(default=False, description="¿Tiene el scope requerido?")
    expires_at: Optional[float] = Field(default=None, description="Timestamp de expiración")
    seconds_remaining: int = Field(default=0, ge=0, description="Segundos hasta expiración")


class LogoutResponse(BaseModel):
    status: str = Field(default="ok", description="Resultado del logout")


class OAuthErrorDetail(BaseModel):
    detail: str = Field(..., description="Mensaje de error")


# ---------- Sprint 2: Creator Info ----------

class CreatorInfoResponse(BaseModel):
    creator_username: str = Field(..., description="Nombre de usuario de TikTok")
    avatar_url: Optional[str] = Field(default=None, description="URL del avatar")
    privacy_level_options: List[str] = Field(default_factory=list, description="Opciones de privacidad disponibles")
    comment_disabled: bool = Field(default=False, description="¿Comentarios deshabilitados?")
    duet_disabled: bool = Field(default=False, description="¿Duet deshabilitado?")
    stitch_disabled: bool = Field(default=False, description="¿Stitch deshabilitado?")
    max_video_post_duration_sec: int = Field(default=60, description="Duración máxima de video en segundos")


# ---------- Sprint 2: Videos ----------

class VideoItem(BaseModel):
    id: str = Field(..., description="ID local del video")
    name: str = Field(..., description="Nombre del archivo")
    size: int = Field(..., description="Tamaño en bytes")
    type: str = Field(..., description="MIME type")


class VideoListResponse(BaseModel):
    videos: List[VideoItem] = Field(default_factory=list, description="Lista de videos subidos")


class VideoUploadResponse(BaseModel):
    id: str = Field(..., description="ID asignado al video")
    name: str = Field(..., description="Nombre del archivo")
    size: int = Field(..., description="Tamaño en bytes")
    message: str = Field(default="Video subido correctamente")


class VideoDeleteResponse(BaseModel):
    id: str = Field(..., description="ID del video eliminado")
    status: str = Field(default="ok")

