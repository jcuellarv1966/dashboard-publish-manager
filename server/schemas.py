"""Esquemas Pydantic para validación de request/response (Sprint 1 y 2)."""
from __future__ import annotations

from typing import Any, List, Optional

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


# ---------- Sprint 4: Programación y publicación ----------

class SchedulePostRequest(BaseModel):
    video_id: str = Field(..., description="ID del video local")
    publish_at: str = Field(..., description="Fecha y hora ISO para publicar")
    caption: str = Field(..., description="Caption/título de la publicación")
    privacy_level: str = Field(default="SELF_ONLY", description="Nivel de privacidad")
    disable_duet: bool = Field(default=False, description="Deshabilitar duet")
    disable_comment: bool = Field(default=False, description="Deshabilitar comentarios")
    disable_stitch: bool = Field(default=False, description="Deshabilitar stitch")
    video_cover_timestamp_ms: int = Field(default=0, description="Timestamp de portada en ms")


class SchedulePostResponse(BaseModel):
    post_id: str = Field(..., description="ID local del post programado")
    publish_id: Optional[str] = Field(default=None, description="publish_id de TikTok (tras video/init)")
    upload_url: Optional[str] = Field(default=None, description="URL de subida (si FILE_UPLOAD)")
    status: str = Field(default="pending", description="Estado actual")
    message: str = Field(default="Post programado correctamente")


class PublishStatusResponse(BaseModel):
    publish_id: str = Field(..., description="publish_id de TikTok")
    status: str = Field(..., description="Estado: pending, uploading, processing, published, failed")
    error: Optional[str] = Field(default=None, description="Mensaje de error si falló")


class ScheduleListResponse(BaseModel):
    posts: list[dict[str, Any]] = Field(default_factory=list, description="Lista de posts programados")


class UploadChunkRequest(BaseModel):
    publish_id: str = Field(..., description="publish_id de TikTok")
    chunk_data: str = Field(..., description="Datos del chunk en base64")
    chunk_index: int = Field(..., description="Índice del chunk")
    total_chunks: int = Field(..., description="Número total de chunks")


# Resolver referencias forward para Pydantic v2
ScheduleListResponse.model_rebuild()

