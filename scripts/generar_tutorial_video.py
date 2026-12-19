#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Genera un tutorial MP4 con títulos y voz en off femenina en español.

El guion está basado en docs/plan/PLAN_TRABAJO_TIKTOK_API.md y
docs/sprints/SPRINTS_TIKTOK_API.md (versión 2.1).

Requisitos: ffmpeg/ffprobe, `say` (macOS) y Pillow.
Uso: python3 scripts/generar_tutorial_video.py
"""
from __future__ import annotations

import subprocess
import tempfile
import textwrap
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ANCHO, ALTO = 1280, 720
VOZ = "Flo (Español (España))"  # Voz femenina, español de España
RITMO = 175
SALIDA = Path("docs/recursos/tutorial_uso_app.mp4")

FUENTE_REG = "/System/Library/Fonts/Supplemental/Arial Unicode.ttf"
FUENTE_BOLD = "/System/Library/Fonts/Supplemental/Arial Bold.ttf"

ESCENAS = [
    {
        "titulo": "TikTok Publisher",
        "subtitulo": "Tutorial de uso · versión 2.1",
        "viñetas": [
            "Sube videos, selecciónalos y asígnalos a fechas y horas",
            "Publica directamente desde la Content Posting API",
        ],
        "numero": "★",
        "voz": (
            "Bienvenido a TikTok Publisher. Esta aplicación te permite subir videos, "
            "seleccionarlos y programarlos en un calendario para publicarlos en TikTok. "
            "En este tutorial recorreremos los pasos, desde conectar tu cuenta hasta revisar "
            "las publicaciones."
        ),
    },
    {
        "titulo": "1. Conecta tu cuenta",
        "subtitulo": "Login Kit · scope video.publish",
        "viñetas": [
            "Clic en «Conectar a TikTok» en el encabezado",
            "Autoriza el permiso video.publish",
            "Client Key, Client Secret y redirect URI en .env y en el portal",
            "Hasta la auditoría, las publicaciones son privadas",
        ],
        "numero": "1",
        "voz": (
            "El primer paso es conectar tu cuenta. En el encabezado, haz clic en Conectar a "
            "TikTok y autoriza el permiso video.publish. Antes, asegúrate de tener el Client "
            "Key, el Client Secret y la URL de redirección bien configurados en el archivo "
            ".env y en el portal de desarrolladores. Hasta que la app pase la auditoría, "
            "todas las publicaciones serán privadas."
        ),
    },
    {
        "titulo": "2. Sube tus videos",
        "subtitulo": "Sección INSUMOS · Sprint 2",
        "viñetas": [
            "Arrastra los archivos a la zona punteada",
            "O usa el botón de carpeta para elegir varios",
            "Máximo 100 MB por video",
            "La cola «Lista para subir» pasa a «Videos disponibles»",
        ],
        "numero": "2",
        "voz": (
            "En la sección Insumos, arrastra tus videos a la zona punteada o haz clic en el "
            "botón de la carpeta para elegir varios archivos a la vez. El límite es cien "
            "megabytes por video. Los archivos quedan en la cola Lista para subir: puedes "
            "subirlos todos con el botón Subir videos o hacer clic en uno para pasarlo de "
            "inmediato a Videos disponibles."
        ),
    },
    {
        "titulo": "3. Selecciona los videos",
        "subtitulo": "Casillas y «Seleccionar todos»",
        "viñetas": [
            "Marca una casilla por video",
            "«Seleccionar todos» marca la biblioteca completa",
            "El contador muestra cuántos videos quedaron marcados",
            "Clic en la fila: selecciona solo ese video",
        ],
        "numero": "3",
        "voz": (
            "En Videos disponibles, marca la casilla de cada video o usa Seleccionar todos "
            "para marcar la biblioteca completa. Verás el contador de videos seleccionados. "
            "Si prefieres trabajar con uno solo, haz clic en la fila: eso deja marcado "
            "únicamente ese video. La selección se conserva incluso si recargas la página."
        ),
    },
    {
        "titulo": "4. Elige fecha y hora",
        "subtitulo": "Calendario Mes · Semana · Hoy",
        "viñetas": [
            "Alterna entre Mes, Semana y Hoy con el selector de vistas",
            "Pasa el cursor por un día para desplegar sus horas",
            "Arrastra un video a un slot día-hora",
            "O haz clic en la hora si ya hay videos marcados",
        ],
        "numero": "4",
        "voz": (
            "A la derecha está el calendario. Puedes alternar entre las vistas Mes, Semana y "
            "Hoy. Pasa el cursor sobre un día para desplegar sus franjas horarias, o usa la "
            "grilla semanal. Arrastra un video desde la lista hasta la hora deseada, o "
            "simplemente haz clic en la hora si ya tienes videos marcados."
        ),
    },
    {
        "titulo": "5. Programa todos en el mismo slot",
        "subtitulo": "Selección múltiple · Sprint 3",
        "viñetas": [
            "Un ScheduledPost por cada video marcado",
            "Todos comparten la misma fecha y hora",
            "El día muestra el contador y el slot sus chips",
            "Si arrastras un video sin marcar, se programa solo ese",
        ],
        "numero": "5",
        "voz": (
            "Cuando tienes varios videos seleccionados, al soltarlos o hacer clic en una hora "
            "se crea una publicación por cada video, todas con la misma fecha y hora. El "
            "calendario muestra el contador de publicaciones en el día y los chips dentro del "
            "slot. Si arrastras un video que no estaba marcado, se programa solamente ese."
        ),
    },
    {
        "titulo": "6. Importa fechas con CSV",
        "subtitulo": "CSV como insumo",
        "viñetas": [
            "Tarjeta «CSV como insumo» en la columna izquierda",
            "Columnas: fecha y hora (YYYY-MM-DD, HH:mm)",
            "Se asignan al video activo",
            "Ideal para cargar un cronograma completo",
        ],
        "numero": "6",
        "voz": (
            "Si ya tienes un cronograma, usa la tarjeta CSV como insumo. Selecciona un archivo "
            "con columnas de fecha y hora, en formato año, mes y día, más la hora de veinticuatro "
            "horas. La app creará las publicaciones para el video activo. Es ideal para cargar "
            "muchas fechas de una sola vez."
        ),
    },
    {
        "titulo": "7. Revisa y publica",
        "subtitulo": "Asignación · Revisión · Slots ocupados",
        "viñetas": [
            "Asignar detalles: caption, privacidad, duet, comment y stitch",
            "Revisar envíos: botón «Programar en TikTok»",
            "Estado: pendiente → publicado",
            "Slots ocupados: cambiar estado o eliminar",
        ],
        "numero": "7",
        "voz": (
            "En la pestaña Asignar detalles ajustas el caption, el nivel de privacidad y las "
            "opciones de dueto, comentario y stitch. Luego, en Revisar envíos, confirma y "
            "programa en TikTok. El estado de cada publicación pasa de pendiente a publicado. "
            "En Slots ocupados puedes ver todos los horarios asignados, cambiar su estado o "
            "eliminarlos."
        ),
    },
    {
        "titulo": "¡Listo para programar!",
        "subtitulo": "Resumen",
        "viñetas": [
            "Programadas: historial con filtros por estado",
            "Visualización privada hasta aprobar la auditoría",
            "Consulta el plan y los sprints en docs/",
        ],
        "numero": "✓",
        "voz": (
            "Y eso es todo. En Publicaciones programadas puedes filtrar y revisar el historial. "
            "Recuerda que, hasta aprobar la auditoría de TikTok, todo el contenido se publica "
            "en visualización privada. ¡Listo para programar tu contenido!"
        ),
    },
]


def fuente(ruta: str, tam: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(ruta, tam)


def ajustar(draw: ImageDraw.ImageDraw, texto: str, font, ancho_max: int) -> list[str]:
    lineas: list[str] = []
    for parrafo in texto.split("\n"):
        linea = ""
        for palabra in parrafo.split():
            candidata = f"{linea} {palabra}".strip()
            if draw.textlength(candidata, font=font) <= ancho_max:
                linea = candidata
            else:
                if linea:
                    lineas.append(linea)
                linea = palabra
        if linea:
            lineas.append(linea)
    return lineas


def generar_diapositiva(escena: dict, indice: int, ruta: Path) -> None:
    img = Image.new("RGB", (ANCHO, ALTO), "#0B1733")
    d = ImageDraw.Draw(img)
    for y in range(ALTO):
        t = y / ALTO
        color = (int(11 + 8 * t), int(23 + 18 * t), int(51 + 34 * t))
        d.line([(0, y), (ANCHO, y)], fill=color)

    # Cabecera
    d.rectangle([0, 0, ANCHO, 86], fill="#1E3A8A")
    f_header = fuente(FUENTE_BOLD, 26)
    d.text((54, 27), "TIKTOK PUBLISHER  ·  TUTORIAL DE USO", font=f_header, fill="white")
    d.text((ANCHO - 150, 29), f"{indice:02d}/09", font=f_header, fill="#BFDBFE")

    # Insignia del paso
    d.ellipse([70, 170, 170, 270], fill="#2563EB")
    f_num = fuente(FUENTE_BOLD, 46 if escena["numero"] == "★" else 52)
    caja = d.textbbox((0, 0), escena["numero"], font=f_num)
    ancho_num = caja[2] - caja[0]
    d.text((120 - ancho_num / 2, 190), escena["numero"], font=f_num, fill="white")

    # Título y subtítulo
    f_tit = fuente(FUENTE_BOLD, 48)
    d.text((210, 176), escena["titulo"], font=f_tit, fill="white")
    f_sub = fuente(FUENTE_REG, 28)
    d.text((212, 240), escena["subtitulo"], font=f_sub, fill="#93C5FD")

    # Viñetas
    f_vin = fuente(FUENTE_REG, 30)
    y = 330
    for viñeta in escena["viñetas"]:
        for i, linea in enumerate(ajustar(d, viñeta, f_vin, ANCHO - 330)):
            d.ellipse([212, y + 12, 226, y + 26], fill="#60A5FA")
            d.text((248, y), linea, font=f_vin, fill="#E2E8F0")
            y += 46
        y += 16

    # Pie
    d.line([(54, 664), (ANCHO - 54, 664)], fill="#1E40AF", width=2)
    f_pie = fuente(FUENTE_REG, 20)
    d.text((54, 682), "Basado en docs/plan y docs/sprints · v2.1", font=f_pie, fill="#94A3B8")

    img.save(ruta)


def ejecutar(cmd: list[str]) -> None:
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def duracion(ruta: Path) -> float:
    salida = subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration",
         "-of", "csv=p=0", str(ruta)], text=True
    )
    return float(salida.strip())


def main() -> None:
    SALIDA.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="tutorial_tiktok_") as tmp:
        temporal = Path(tmp)
        segmentos: list[Path] = []
        for i, escena in enumerate(ESCENAS, start=1):
            imagen = temporal / f"diapositiva_{i:02d}.png"
            aiff = temporal / f"voz_{i:02d}.aiff"
            audio = temporal / f"voz_{i:02d}.m4a"
            video = temporal / f"segmento_{i:02d}.mp4"

            generar_diapositiva(escena, i, imagen)
            ejecutar(["say", "-v", VOZ, "-r", str(RITMO), "-o", str(aiff), escena["voz"]])
            ejecutar([
                "ffmpeg", "-y", "-i", str(aiff),
                "-af", "apad=pad_dur=0.7", "-ac", "2", "-ar", "44100",
                "-c:a", "aac", "-b:a", "160k", str(audio),
            ])
            ejecutar([
                "ffmpeg", "-y", "-loop", "1", "-i", str(imagen), "-i", str(audio),
                "-c:v", "libx264", "-tune", "stillimage", "-preset", "veryfast",
                "-crf", "20", "-pix_fmt", "yuv420p", "-r", "30",
                "-c:a", "aac", "-b:a", "160k", "-shortest", str(video),
            ])
            segmentos.append(video)
            print(f"Escena {i:02d}: {duracion(audio):.1f}s — {escena['titulo']}")

        lista = temporal / "segmentos.txt"
        lista.write_text(
            "".join(f"file '{s}'\n" for s in segmentos), encoding="utf-8"
        )
        ejecutar([
            "ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(lista),
            "-c", "copy", "-movflags", "+faststart", str(SALIDA),
        ])

    print(f"Video generado: {SALIDA} ({duracion(SALIDA):.1f}s)")


if __name__ == "__main__":
    main()
