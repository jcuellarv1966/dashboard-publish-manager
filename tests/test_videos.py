"""Pruebas unitarias de los endpoints de videos (Sprint 2, T-2.4/T-2.5)."""
from __future__ import annotations

import io
import pytest
from fastapi.testclient import TestClient

from server import video_api
from server.main import app

client = TestClient(app)


@pytest.fixture(autouse=True)
def _limpiar_videos():
    """Limpia el almacenamiento de videos antes y después de cada prueba."""
    video_api._videos.clear()
    yield
    video_api._videos.clear()


def _crear_mp4_valido(nombre: str = "video.mp4") -> tuple[str, io.BytesIO]:
    """Crea un archivo MP4 mínimo válido (ftyp box + avc1)."""
    # ftyp box: size(4) + 'ftyp'(4) + brand(4) + version(4) + compatible brands
    ftyp = (
        b"\x00\x00\x00\x14"  # size = 20
        b"ftyp"  # brand
        b"isom"  # compatible brand
        b"\x00\x00\x00\x00"  # version
        b"isom"  # compatible brand 1
        b"avc1"  # compatible brand 2 (H.264)
    )
    return nombre, io.BytesIO(ftyp)


def _crear_archivo_invalido(nombre: str = "documento.txt") -> tuple[str, io.BytesIO]:
    return nombre, io.BytesIO(b"esto no es un video")


def test_listar_videos_vacio():
    """Sin videos subidos, la lista debe estar vacía."""
    response = client.get("/api/videos")
    assert response.status_code == 200
    assert response.json()["videos"] == []


def test_subir_video_valido():
    """Subir un MP4 válido debe retornar 201 y el video debe aparecer en la lista."""
    nombre, contenido = _crear_mp4_valido()
    response = client.post(
        "/api/videos",
        files={"file": (nombre, contenido, "video/mp4")},
    )
    assert response.status_code == 201
    data = response.json()
    assert data["id"]
    assert data["name"] == nombre
    assert data["size"] > 0
    assert data["message"] == "Video subido correctamente"

    # Verificar que aparece en el listado
    response = client.get("/api/videos")
    assert response.status_code == 200
    videos = response.json()["videos"]
    assert len(videos) == 1
    assert videos[0]["id"] == data["id"]


def test_rechazar_archivo_no_mp4():
    """Subir un archivo que no es MP4 debe devolver 400."""
    nombre, contenido = _crear_archivo_invalido()
    response = client.post(
        "/api/videos",
        files={"file": (nombre, contenido, "text/plain")},
    )
    assert response.status_code == 400


def test_eliminar_video_existente():
    """Eliminar un video existente debe devolver 200 y sacarlo de la lista."""
    nombre, contenido = _crear_mp4_valido()
    response = client.post(
        "/api/videos",
        files={"file": (nombre, contenido, "video/mp4")},
    )
    video_id = response.json()["id"]

    response = client.delete(f"/api/videos/{video_id}")
    assert response.status_code == 200
    assert response.json()["id"] == video_id

    # Verificar que ya no aparece
    response = client.get("/api/videos")
    assert response.status_code == 200
    assert response.json()["videos"] == []


def test_eliminar_video_inexistente_devuelve_404():
    """Eliminar un video que no existe debe devolver 404."""
    response = client.delete("/api/videos/id-que-no-existe")
    assert response.status_code == 404
