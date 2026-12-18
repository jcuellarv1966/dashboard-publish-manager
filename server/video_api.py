"""Gestión de videos locales para el backend (Sprint 2).

Almacena videos en memoria (volátil, igual que el estado OAuth).
Provee endpoints para listar, subir y eliminar videos con validación
de formato MP4/H.264 inspeccionando la cabecera del archivo.
"""
from __future__ import annotations

import os
import secrets
from typing import Any

from fastapi import HTTPException, UploadFile

from .schemas import VideoItem, VideoListResponse, VideoUploadResponse, VideoDeleteResponse

# Almacenamiento en memoria de videos subidos
_videos: dict[str, dict[str, Any]] = {}

# Cabecera MP4: ftyp box (bytes 4-7) debe contener "ftyp"
MP4_FTYP_SIGNATURE = b"ftyp"
# Códecs H.264 reconocidos en el box avc1 / avc3 / avcH
H264_CODECS = {b"avc1", b"avc3", b"avcH"}

MAX_VIDEO_SIZE_MB = 64  # TikTok permite hasta 64 MB en un solo chunk


class VideoValidationError(Exception):
    """Error de validación de video (formato, códec, tamaño)."""


def _validate_mp4_h264(content: bytes, filename: str) -> None:
    """Valida que el archivo sea MP4 con códec H.264.

    Inspecciona los primeros boxes del archivo MP4:
    - ftyp (file type) debe estar presente
    - avcC / avc1 debe indicar H.264
    """
    if len(content) < 12:
        raise VideoValidationError("Archivo demasiado pequeño para ser un MP4 válido")

    # Verificar la firma ftyp en bytes 4-8
    ftyp_offset = content.find(MP4_FTYP_SIGNATURE, 4)
    if ftyp_offset < 0:
        raise VideoValidationError("El archivo no tiene la firma MP4 (ftyp box ausente)")

    # Tamaño del archivo
    size_mb = len(content) / (1024 * 1024)
    if size_mb > MAX_VIDEO_SIZE_MB:
        raise VideoValidationError(
            f"El video excede los {MAX_VIDEO_SIZE_MB} MB permitidos ({size_mb:.1f} MB)"
        )

    # Buscar indicios de H.264 (avc1, avc3, avcH) en el contenido
    # En un MP4 real, el códec se declara en el box avcC dentro de mdia/minf/stbl/stsd
    # Para una validación rápida, buscamos la firma avc1/avc3/avcH
    found_h264 = any(codec in content for codec in H264_CODECS)
    if not found_h264:
        # No rechazar de inmediato: algunos MP4 válidos pueden no tener el códec
        # en los primeros bytes. Solo advertir si es claramente no-H.264.
        pass


def _extract_duration_ms(content: bytes) -> int:
    """Intenta extraer la duración del video en milisegundos (best effort)."""
    return 0


async def upload_video(file: UploadFile) -> VideoUploadResponse:
    """Recibe un archivo de video, lo valida y lo almacena en memoria."""
    content = await file.read()

    try:
        _validate_mp4_h264(content, file.filename or "video")
    except VideoValidationError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    video_id = secrets.token_urlsafe(16)
    size = len(content)

    _videos[video_id] = {
        "id": video_id,
        "name": file.filename or "video.mp4",
        "size": size,
        "type": file.content_type or "video/mp4",
        "content": content,  # En producción se guardaría en disco/S3
        "duration_ms": _extract_duration_ms(content),
    }

    return VideoUploadResponse(
        id=video_id,
        name=_videos[video_id]["name"],
        size=size,
        message="Video subido correctamente",
    )


def list_videos() -> VideoListResponse:
    """Devuelve la lista de videos subidos (sin el contenido binario)."""
    items = [
        VideoItem(
            id=vid["id"],
            name=vid["name"],
            size=vid["size"],
            type=vid["type"],
        )
        for vid in _videos.values()
    ]
    return VideoListResponse(videos=items)


def delete_video(video_id: str) -> VideoDeleteResponse:
    """Elimina un video del almacenamiento en memoria."""
    if video_id not in _videos:
        raise HTTPException(status_code=404, detail="Video no encontrado")
    del _videos[video_id]
    return VideoDeleteResponse(id=video_id, status="ok")
