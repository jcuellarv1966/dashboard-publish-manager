#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Genera PDFs donde TODO el contenido está dentro de tablas HTML.
Estilo elegante y minimalista (paleta orgánica verde salvia).
Las tablas fluyen entre páginas sin espacios vacíos grandes.
Incluye mapas conceptuales jerárquicos (tablas con niveles de indentación).
"""
import re
import sys
import markdown
from xhtml2pdf import pisa

# ---------------------------------------------------------------------------
# Paleta orgánica / minimalista
# ---------------------------------------------------------------------------
CSS = """
<style>
* { box-sizing: border-box; }

body {
    font-family: 'Helvetica', 'Arial', sans-serif;
    font-size: 8.5pt;
    color: #2B2B2B;
    line-height: 1.3;
    margin: 0;
    padding: 0;
}

/* ---------- PORTADA ---------- */
.portada {
    width: 100%;
    border-collapse: collapse;
    margin-bottom: 20px;
}
.portada td {
    padding: 5px 0;
    vertical-align: middle;
}
.titulo-portada {
    font-size: 20pt;
    font-weight: bold;
    color: #4A6244;
}
.subtitulo-portada {
    font-size: 11pt;
    color: #5A5A5A;
}
.meta-portada {
    font-size: 8pt;
    color: #5A5A5A;
}

/* ---------- TABLA MAESTRA: todo el contenido ---------- */
.tabla-maestra {
    width: 100%;
    border-collapse: collapse;
    page-break-inside: auto;
}
.tabla-maestra > tbody > tr > td {
    padding: 4px 6px;
    vertical-align: top;
    border-bottom: 0.25px solid #E8E6DF;
}

/* ---------- TÍTULOS DE SECCIÓN ---------- */
h1 {
    font-size: 12pt;
    color: #4A6244;
    margin: 11px 0 5px 0;
    border-bottom: 1.5px solid #6B8E5E;
    padding-bottom: 3px;
    page-break-after: avoid;
    background: #F7F6F2;
    padding: 5px 8px;
    border-left: 4px solid #6B8E5E;
}
h2 {
    font-size: 10.5pt;
    color: #6B8E5E;
    margin: 9px 0 4px 0;
    page-break-after: avoid;
    border-left: 3px solid #6B8E5E;
    padding-left: 7px;
}
h3 {
    font-size: 9.5pt;
    color: #2B2B2B;
    margin: 7px 0 3px 0;
    page-break-after: avoid;
}

/* ---------- PÁRRAFOS Y LISTAS ---------- */
p {
    margin-bottom: 4px;
    text-align: justify;
}
ul, ol {
    margin-bottom: 4px;
    padding-left: 20px;
}
li {
    margin-bottom: 1.5px;
}

/* ---------- TABLAS DE CONTENIDO (fluyen entre páginas) ---------- */
table.data {
    border-collapse: collapse;
    width: 100%;
    margin-bottom: 6px;
    page-break-inside: auto;
}
table.data th {
    background: #4A6244;
    color: white;
    font-size: 7pt;
    padding: 3px 5px;
    border: 0.5px solid #D8D5CC;
    text-align: left;
    vertical-align: bottom;
    page-break-inside: avoid;
}
table.data td {
    font-size: 7pt;
    padding: 2px 5px;
    border: 0.5px solid #D8D5CC;
    text-align: left;
    vertical-align: top;
}
table.data tr {
    page-break-inside: avoid;
}
table.data tr:nth-child(even) td {
    background: #F7F6F2;
}

/* ---------- MAPA CONCEPTUAL JERÁRQUICO ---------- */
.mapa-conceptual {
    width: 100%;
    border-collapse: collapse;
    margin-bottom: 8px;
    page-break-inside: avoid;
}
.mapa-conceptual td {
    padding: 4px 8px;
    vertical-align: middle;
    border: 0.5px solid #D8D5CC;
    text-align: center;
}
.mapa-nivel-0 {
    background: #4A6244;
    color: white;
    font-weight: bold;
    font-size: 9.5pt;
}
.mapa-nivel-1 {
    background: #6B8E5E;
    color: white;
    font-weight: bold;
    font-size: 9pt;
}
.mapa-nivel-2 {
    background: #9FB38E;
    color: #2B2B2B;
    font-weight: bold;
    font-size: 8.5pt;
}
.mapa-nivel-3 {
    background: #D8E4CD;
    color: #2B2B2B;
    font-size: 8pt;
}
.mapa-nivel-4 {
    background: #EAF2E3;
    color: #2B2B2B;
    font-size: 7.5pt;
}
.mapa-flecha {
    text-align: center;
    font-size: 11pt;
    color: #4A6244;
    font-weight: bold;
    padding: 3px 0;
    border: none;
}

/* ---------- CÓDIGO ---------- */
pre {
    background: #F2F0EA;
    border-left: 3px solid #6B8E5E;
    padding: 5px 9px;
    font-family: 'Courier', monospace;
    font-size: 7pt;
    margin-bottom: 5px;
    white-space: pre-wrap;
    page-break-inside: avoid;
}

/* ---------- HR ---------- */
hr {
    border: none;
    border-top: 0.7px solid #D8D5CC;
    margin: 6px 0;
}

/* ---------- BLOQUE DE CITA ---------- */
blockquote {
    font-size: 8.5pt;
    color: #5A5A5A;
    margin: 4px 14px;
    padding-left: 12px;
    border-left: 3px solid #6B8E5E;
    page-break-inside: avoid;
}

/* ---------- TOC ---------- */
.toc-item-l1 {
    font-size: 9pt;
    font-weight: bold;
    color: #4A6244;
    padding: 2px 8px;
    border-bottom: 0.5px solid #D8D5CC;
}
.toc-item-l2 {
    font-size: 8pt;
    color: #2B2B2B;
    padding: 1px 8px 1px 26px;
    border-bottom: 0.5px solid #D8D5CC;
}

/* Evitar orfanas viudas */
p, h1, h2, h3, li, td {
    orphans: 2;
    widows: 2;
}
</style>
"""

def leer_md(path):
    with open(path, "r", encoding="utf-8") as f:
        return f.read()

def generar_pdf(md_path, out_path):
    md = leer_md(md_path)
    m = re.search(r"^# (.+)", md, re.MULTILINE)
    doc_title = m.group(1) if m else md_path
    primera_linea = md.strip().split("\n")[0].replace("# ", "") if md.strip() else doc_title

    # ---------- PORTADA ----------
    portada_html = f"""
    <table class="portada">
    <tr><td style="height: 28mm;"></td></tr>
    <tr><td class="titulo-portada">{doc_title}</td></tr>
    <tr><td class="subtitulo-portada">{primera_linea}</td></tr>
    <tr><td style="height: 8mm;"></td></tr>
    <tr><td class="meta-portada">Tec Data · Stack React + Vite + Tailwind CSS · Backend FastAPI</td></tr>
    <tr><td class="meta-portada">Versión 2.0 · 17 de diciembre de 2026</td></tr>
    </table>
    """

    # ---------- TABLA DE CONTENIDO ----------
    lineas = md.split("\n")
    toc_html = ""
    for linea in lineas:
        if linea.startswith("# "):
            texto = linea[2:].strip()
            toc_html += f'<tr><td class="toc-item-l1">{texto}</td></tr>\n'
        elif linea.startswith("## "):
            texto = linea[3:].strip()
            toc_html += f'<tr><td class="toc-item-l2">{texto}</td></tr>\n'

    toc_html_completo = f"""
    <table class="tabla-maestra">
    <tr><td>
        <table class="toc-tabla">
        <tr><td class="toc-item-l1" style="background:#4A6244; color:white;">Contenido</td></tr>
        {toc_html}
        <tr><td style="height: 6mm;"></td></tr>
        <tr><td style="font-size: 7pt; color: #8C877A;">Índice para facilitar la trazabilidad y localización de los contenidos.</td></tr>
        </table>
    </td></tr>
    </table>
    """

    # ---------- CUERPO: convertir markdown a HTML ----------
    html_body = markdown.markdown(md, extensions=['tables', 'fenced_code'])

    # ---------- INYECTAR MAPAS CONCEPTUALES JERÁRQUICOS ----------
    html_body = inyectar_mapas(html_body, md_path)

    html_completo = f"""<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
{CSS}
</head>
<body>

{portada_html}

<div style="page-break-before: always;"></div>

{toc_html_completo}

<div style="page-break-before: always;"></div>

<!-- CUERPO: TODO DENTRO DE TABLA MAESTRA -->
<table class="tabla-maestra">
<tr><td>
{html_body}
</td></tr>
</table>

</body>
</html>"""

    with open(out_path, "wb") as f:
        result = pisa.CreatePDF(html_completo, dest=f, encoding='utf-8')

    if result.err:
        print(f"ERROR generando {out_path}: {result.err}")
    else:
        print(f"PDF generado: {out_path}")


def mapa_conceptual(titulo, niveles):
    """
    Genera una tabla HTML de mapa conceptual jerárquico.
    niveles: lista de tuplas (nivel, texto) donde nivel 0 = raíz.
    """
    filas = []
    max_nivel = max((n for n, _ in niveles), default=0)
    num_cols = max_nivel + 1

    # Construir filas por nivel
    for nivel in range(max_nivel + 1):
        items_en_nivel = [t for n, t in niveles if n == nivel]
        if not items_en_nivel:
            continue
        celdas = []
        for i in range(num_cols):
            if i == nivel and items_en_nivel:
                texto = items_en_nivel[0]
                cls = f"mapa-nivel-{nivel}"
                celdas.append(f'<td class="{cls}">{texto}</td>')
                items_en_nivel.pop(0)
            else:
                celdas.append('<td></td>')
        filas.append('<tr>' + ''.join(celdas) + '</tr>')
        # Flecha entre niveles (excepto el último)
        if nivel < max_nivel:
            flecha_celdas = []
            for i in range(num_cols):
                if i == nivel:
                    flecha_celdas.append('<td class="mapa-flecha">↓</td>')
                else:
                    flecha_celdas.append('<td style="border:none;"></td>')
            filas.append('<tr>' + ''.join(flecha_celdas) + '</tr>')

    return f"""
    <table class="mapa-conceptual">
    <caption style="caption-side: top; text-align: left; font-weight: bold; color: #4A6244; font-size: 9pt; margin-bottom: 4px;">{titulo}</caption>
    {''.join(filas)}
    </table>
    """


def inyectar_mapas(html_body, md_path):
    """Inyecta mapas conceptuales en secciones específicas del HTML."""

    # Mapas para PLAN_TRABAJO_TIKTOK_API.md
    if "PLAN_TRABAJO_TIKTOK_API.md" in md_path:
        # Mapa 1: Arquitectura del sistema (después del bloque pre de arquitectura)
        mapa_arquitectura = mapa_conceptual(
            "Mapa Conceptual: Arquitectura del Sistema",
            [
                (0, "Usuario (TikTok)"),
                (1, "SPA React + Vite + Tailwind"),
                (2, "Backend FastAPI"),
                (3, "tiktok_api.py · oauth.py · storage.py"),
                (4, "TikTok Content Posting API v2"),
                (5, "Publicación directa (Direct Post)"),
            ]
        )
        html_body = html_body.replace(
            "TikTok Content Posting API v2</pre>",
            "TikTok Content Posting API v2</pre>" + mapa_arquitectura
        )

        # Mapa 2: Flujo de publicación paso a paso (después de la lista numerada del flujo)
        mapa_flujo = mapa_conceptual(
            "Mapa Conceptual: Flujo de Publicación Paso a Paso",
            [
                (0, "OAuth Login Kit (video.publish)"),
                (1, "Query Creator Info (privacidad, duet, comment, stitch)"),
                (2, "video/init (post_info + source_info)"),
                (3, "FILE_UPLOAD → PUT chunks → upload_url"),
                (3, "PULL_FROM_URL → URL verificada"),
                (4, "publish_id → status/fetch"),
                (5, "PUBLISH_COMPLETE (visualización privada)"),
            ]
        )
        html_body = html_body.replace(
            "</ol><h3>",
            "</ol>" + mapa_flujo + "<h3>"
        )

    # Mapas para SPRINTS_TIKTOK_API.md
    if "SPRINTS_TIKTOK_API.md" in md_path:
        # Mapa 3: Ciclo de Sprints (después del resumen del ciclo)
        mapa_sprints = mapa_conceptual(
            "Mapa Conceptual: Ciclo de Sprints (5 Semanas)",
            [
                (0, "Ciclo de Sprints — App TikTok"),
                (1, "Sprint 1: Autenticación + backend base"),
                (1, "Sprint 2: Creator Info + videos"),
                (1, "Sprint 3: Calendario de publicación"),
                (1, "Sprint 4: Asignación + publicación"),
                (1, "Sprint 5: Calidad + release"),
            ]
        )
        html_body = html_body.replace(
            "<h2>2. Detalle por Sprint</h2>",
            mapa_sprints + "<h2>2. Detalle por Sprint</h2>"
        )

        # Mapa 4: Jerarquía de entregables (después de consideraciones críticas)
        mapa_entregables = mapa_conceptual(
            "Mapa Conceptual: Jerarquía de Entregables",
            [
                (0, "Entregables del Proyecto"),
                (1, "App SPA (React + Vite + Tailwind)"),
                (2, "Header · Calendario · Videos · Programados"),
                (2, "SlotAssignment · ScheduleReview · PublishProgress"),
                (1, "Backend (FastAPI + TikTok API v2)"),
                (2, "OAuth · Creator Info · video/init · status/fetch"),
                (2, "Endpoints /api/* (auth, schedule, videos, upload)"),
                (1, "Calendario (Semana / Mes / Hoy)"),
                (1, "Publicación directa en TikTok"),
                (2, "FILE_UPLOAD · PULL_FROM_URL · status polling"),
                (1, "Tests (Vitest + pytest + Playwright)"),
                (1, "Documentación (README · release checklist · PDF)"),
            ]
        )
        html_body = html_body.replace(
            "<h2>6. Consideraciones críticas de TikTok Content Posting API</h2>",
            mapa_entregables + "<h2>6. Consideraciones críticas de TikTok Content Posting API</h2>"
        )

    return html_body


def main():
    archivos = sys.argv[1:]
    if not archivos:
        archivos = ["PLAN_TRABAJO_TIKTOK_API.md", "SPRINTS_TIKTOK_API.md"]

    for archivo in archivos:
        try:
            generar_pdf(archivo, archivo.replace(".md", ".pdf"))
        except FileNotFoundError:
            print(f"Archivo no encontrado: {archivo}", file=sys.stderr)

if __name__ == "__main__":
    main()
