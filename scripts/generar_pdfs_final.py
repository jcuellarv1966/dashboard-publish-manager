#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Genera PDFs con estilo minimalista, elegante y orgánico.
Todo el contenido fluye dentro de tablas HTML que se dividen entre páginas.
Incluye mapas conceptuales jerárquicos como bloques de texto pre-formateado
(<pre>, sin tablas anidadas que causen errores en xhtml2pdf).
Evita espacios vacíos grandes al pie de página.
"""
import re
import sys
import markdown
from xhtml2pdf import pisa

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

/* ---------- TABLAS DE DATOS (fluyen entre páginas) ---------- */
table {
    border-collapse: collapse;
    width: 100%;
    margin-bottom: 6px;
    page-break-inside: auto;
    table-layout: auto;
}
table.tabla-inline {
    table-layout: fixed;
    margin-bottom: 8px;
}
table.tabla-inline th {
    font-size: 7pt;
    background: #EAF2E3;
    color: #2B2B2B;
}
table.tabla-inline td {
    font-size: 7pt;
    background: #F7F6F2;
}
th {
    background: #4A6244;
    color: white;
    font-size: 7pt;
    padding: 4px 6px;
    border: 0.5px solid #D8D5CC;
    text-align: left;
    vertical-align: bottom;
    white-space: normal;
    overflow-wrap: break-word;
    word-wrap: break-word;
    word-break: break-word;
}
td {
    font-size: 7pt;
    padding: 3px 6px;
    border: 0.5px solid #D8D5CC;
    text-align: left;
    vertical-align: top;
    white-space: normal;
    overflow-wrap: break-word;
    word-wrap: break-word;
    word-break: break-word;
}
tr {
    page-break-inside: avoid;
}
tr:nth-child(even) td {
    background: #F7F6F2;
}

/* Anchos por posición de columna para tablas con muchas columnas */
/* Columna 1: más ancha (etiquetas/nombres) */
table td:nth-child(1), table th:nth-child(1) {
    min-width: 20%;
    max-width: 35%;
}
/* Columnas intermedias: estándar */
table td:nth-child(2), table th:nth-child(2),
table td:nth-child(3), table th:nth-child(3),
table td:nth-child(4), table th:nth-child(4) {
    min-width: 10%;
    max-width: 18%;
}
/* Última columna: más ancha */
table td:last-child, table th:last-child {
    min-width: 15%;
    max-width: 30%;
}

/* ---------- TABLA DE FASES: anchos explícitos por columna ---------- */
/* Las reglas genéricas de arriba aplastan las columnas de esta tabla de 4
   columnas con textos largos; aquí se fijan anchos adecuados para cada una. */
table.tabla-fases {
    table-layout: fixed;
}
table.tabla-fases th:nth-child(1), table.tabla-fases td:nth-child(1) {
    width: 17%; min-width: 17%; max-width: 17%;
}
table.tabla-fases th:nth-child(2), table.tabla-fases td:nth-child(2) {
    width: 43%; min-width: 43%; max-width: 43%;
}
table.tabla-fases th:nth-child(3), table.tabla-fases td:nth-child(3) {
    width: 29%; min-width: 29%; max-width: 29%;
}
table.tabla-fases th:nth-child(4), table.tabla-fases td:nth-child(4) {
    width: 11%; min-width: 11%; max-width: 11%;
}

/* ---------- MAPA CONCEPTUAL JERÁRQUICO (texto pre-formateado) ---------- */
.mapa-texto {
    background: #F7F6F2;
    border-left: 4px solid #6B8E5E;
    padding: 6px 10px;
    font-family: 'Courier', monospace;
    font-size: 7.5pt;
    margin-bottom: 6px;
    white-space: pre-wrap;
    page-break-inside: avoid;
}

/* ---------- CÓDIGO ---------- */
pre.codigo {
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

/* Evitar orfanas viudas */
p, h1, h2, h3, li, td, tr {
    orphans: 2;
    widows: 2;
}
div, section, article {
    page-break-inside: auto;
}
</style>
"""

def leer_md(path):
    with open(path, "r", encoding="utf-8") as f:
        return f.read()

def preprocesar_md(md):
    """
    Escapa pipes '|' que están dentro de código inline (backticks simples)
    para que el parser de markdown no los interprete como separadores de tabla.
    También protege bloques de código con triples backticks.
    """
    import re as _re

    # Proteger bloques de código con triples backticks primero
    bloques_codigo = _re.findall(r'```[\s\S]*?```', md)
    md_protegio = md
    for i, bloque in enumerate(bloques_codigo):
        md_protegio = md_protegio.replace(bloque, f'__BLOQUE_CODIGO_{i}__')

    # Convertir líneas tipo "tabla `col1 | col2 | col3...`" en tablas HTML reales
    def convertir_tabla_inline(match):
        contenido = match.group(1)
        columnas = [c.strip() for c in contenido.split('|') if c.strip()]
        num_cols = len(columnas)
        if num_cols < 2:
            return match.group(0)  # No es una tabla, dejar como está

        # Construir tabla HTML
        filas_html = '<tr>' + ''.join(f'<th>{c}</th>' for c in columnas) + '</tr>'
        tabla_html = f'<table class="tabla-inline"><tbody>{filas_html}</tbody></table>'
        return tabla_html

    # Patrón: tabla `col1 | col2 | ...`
    md_protegio = _re.sub(r'tabla\s*`([^`]+?)`', convertir_tabla_inline, md_protegio)

    # Escapar pipes restantes dentro de backticks simples (código inline)
    def escapar_pipes_en_backticks(match):
        contenido = match.group(1)
        return '`' + contenido.replace('|', '\\|') + '`'

    md_protegio = _re.sub(r'`([^`]*?)`', escapar_pipes_en_backticks, md_protegio)

    # Restaurar bloques de código
    for i, bloque in enumerate(bloques_codigo):
        md_protegio = md_protegio.replace(f'__BLOQUE_CODIGO_{i}__', bloque)

    return md_protegio


def mapa_conceptual_texto(titulo, niveles):
    """
    Genera un mapa conceptual jerárquico listo para insertar en el HTML.

    niveles: lista de tuplas (nivel, texto) donde nivel 0 = raíz.

    Se usan caracteres ASCII y <br/>/&nbsp; porque xhtml2pdf no respeta
    `white-space: pre-wrap` (los saltos de línea se colapsan dentro de <pre>)
    y las fuentes base-14 no tienen caracteres de caja (═, ├, └) ni bloques
    sombreados: los sustituye por cuadros negros (■).
    """
    lineas = ["=" * 62, f"   {titulo}", "=" * 62, ""]
    marcas = ["*", "o", "-", "."]
    for i, (nivel, texto) in enumerate(niveles):
        es_ultimo = (i == len(niveles) - 1) or (i < len(niveles) - 1 and niveles[i + 1][0] < nivel)
        conector = "`-- " if es_ultimo else "+-- "
        marca = marcas[min(nivel, len(marcas) - 1)]
        lineas.append("   " * nivel + f"{conector}[{marca}] {texto}")
    lineas.append("")

    html_lineas = []
    for linea in lineas:
        n_espacios = len(linea) - len(linea.lstrip(" "))
        texto = (
            linea[n_espacios:]
            .replace("&", "&amp;")
            .replace("<", "&lt;")
            .replace(">", "&gt;")
        )
        html_lineas.append("&nbsp;" * n_espacios + texto)
    return '<div class="mapa-texto">' + "<br/>".join(html_lineas) + "</div>"


def inyectar_mapas(html_body, md_path):
    """Inyecta mapas conceptuales en secciones específicas del HTML."""

    if "PLAN_TRABAJO_TIKTOK_API.md" in md_path:
        # Mapa 1: Arquitectura del sistema (antes del h3 de Flujo de publicación)
        mapa_arquitectura = mapa_conceptual_texto(
            "MAPA CONCEPTUAL: ARQUITECTURA DEL SISTEMA",
            [
                (0, "Usuario (TikTok)"),
                (1, "SPA React + Vite + Tailwind"),
                (2, "Backend FastAPI"),
                (3, "tiktok_api.py · oauth.py · storage.py"),
                (4, "TikTok Content Posting API v2"),
                (5, "Publicación directa (Direct Post)"),
            ]
        )

        # Mapa 2: Flujo de publicación paso a paso
        mapa_flujo = mapa_conceptual_texto(
            "MAPA CONCEPTUAL: FLUJO DE PUBLICACIÓN PASO A PASO",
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

        # Insertar ambos mapas antes del h3 de "Flujo de publicación por video"
        html_body = html_body.replace(
            "<h3>Flujo de publicación por video</h3>",
            mapa_arquitectura + mapa_flujo + "<h3>Flujo de publicación por video</h3>"
        )

    if "SPRINTS_TIKTOK_API.md" in md_path:
        # Mapa 3: Ciclo de Sprints
        mapa_sprints = mapa_conceptual_texto(
            "MAPA CONCEPTUAL: CICLO DE SPRINTS (5 SEMANAS)",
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

        # Mapa 4: Jerarquía de entregables
        mapa_entregables = mapa_conceptual_texto(
            "MAPA CONCEPTUAL: JERARQUÍA DE ENTREGABLES",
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

        # Mapa 5: Jerarquía de entidades (mismo apartado, página 08)
        mapa_entidades = mapa_conceptual_texto(
            "MAPA CONCEPTUAL: JERARQUÍA DE ENTIDADES",
            [
                (0, "ScheduledPost (1 slot = 1 publicación real)"),
                (1, "publishAt · caption · privacyLevel"),
                (1, "duet/comment/stitch · coverTimestampMs"),
                (1, "videoId --> VideoAsset (id, name, size, previewUrl)"),
                (1, "publishId --> PublishStatus"),
                (2, "pending -> uploading -> processing -> published"),
                (1, "uploadUrl (FILE_UPLOAD)"),
                (0, "TikTokUser (cuenta autorizada)"),
                (1, "open_id · username · nickname · avatar_url"),
                (1, "scopes -> video.publish"),
                (1, "access_token (solo backend)"),
                (0, "CreatorInfo (opciones de la cuenta)"),
                (1, "privacy_level_options"),
                (1, "duet/comment/stitch_disabled"),
                (1, "max_video_post_duration_sec"),
            ]
        )
        html_body = html_body.replace(
            "<h2>4. Definición de Hecho (DoD) global</h2>",
            mapa_entidades + "<h2>4. Definición de Hecho (DoD) global</h2>"
        )

    return html_body


def ajustar_anchos_tablas(html):
    """Fija anchos de columna para todas las tablas de datos del documento.

    xhtml2pdf reparte mal el ancho con las reglas genéricas por posición:
    la columna 1 se come casi todo el espacio y las demás quedan con 1-2
    palabras por línea (caso típico: 'Tarea | Descripción | Horas estimadas',
    donde 'Descripción' se aplastaba y el texto se superponía). Los anchos
    se eligen según los encabezados de cada tabla y se aplican en cada celda
    (width/min-width/max-width inline) para que ninguna regla genérica los
    vuelva a limitar.
    """
    anchos_por_tabla = {
        # Plan de trabajo
        ("Fase", "Tareas", "Entregable", "Días"): [17, 43, 29, 11],
        ("Requisito", "Descripción"): [28, 72],
        ("Método", "Ruta", "Función"): [14, 32, 54],
        ("Riesgo", "Prob.", "Impacto", "Mitigación"): [28, 12, 14, 46],
        ("Nivel", "Herramienta", "Alcance"): [18, 25, 57],
        # Ciclo de sprints
        ("Sprint", "Enfoque principal", "Fases del Plan de Trabajo", "Duración", "Entregable clave"): [10, 23, 22, 11, 34],
        ("ID", "Historia de usuario", "Criterios de aceptación"): [12, 46, 42],
        ("Tarea", "Descripción", "Horas estimadas"): [16, 68, 16],
        ("KPI", "Meta", "Cómo se mide"): [25, 35, 40],
        ("ID", "Qué se prueba", "Caso", "Resultado esperado"): [12, 25, 26, 37],
        ("ID", "Tipo", "Qué se prueba", "Caso", "Resultado esperado"): [10, 13, 24, 24, 29],
        ("Semana", "Sprint", "Entregable principal", "Estado"): [15, 15, 55, 15],
        ("Categoría", "Herramienta", "Uso"): [20, 30, 50],
        ("Punto", "Implicación para el desarrollo"): [25, 75],
    }
    anchos_por_num_columnas = {
        2: [30, 70],
        3: [20, 50, 30],
        4: [15, 25, 25, 35],
        5: [12, 20, 20, 12, 36],
    }

    def limpiar(texto):
        return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", texto)).strip()

    def procesar_tabla(match):
        tabla = match.group(0)
        cabecera = re.search(r"<thead>(.*?)</thead>", tabla, re.DOTALL)
        if not cabecera:
            return tabla
        columnas = tuple(
            limpiar(c) for c in re.findall(r"<th[^>]*>(.*?)</th>", cabecera.group(1), re.DOTALL)
        )
        if not columnas:
            return tabla

        anchos = anchos_por_tabla.get(columnas)
        if anchos is None:
            anchos = anchos_por_num_columnas.get(
                len(columnas), [100 // len(columnas)] * len(columnas)
            )
        total = sum(anchos)
        anchos = [round(100 * a / total) for a in anchos]

        contador = {"i": 0}

        def fijar_celda(celda):
            ancho = anchos[contador["i"] % len(anchos)]
            contador["i"] += 1
            return (
                f'<{celda.group(1)} style="width: {ancho}%; '
                f'min-width: {ancho}%; max-width: {ancho}%;">'
                f'{celda.group(2)}</{celda.group(1)}>'
            )

        tabla = re.sub(r"<(th|td)(?:\s[^>]*)?>(.*?)</\1>", fijar_celda, tabla, flags=re.DOTALL)
        clase = "tabla-fases" if columnas == ("Fase", "Tareas", "Entregable", "Días") else "tabla-ajustada"
        return tabla.replace("<table>", f'<table class="{clase}">', 1)

    return re.sub(r"<table>.*?</table>", procesar_tabla, html, flags=re.DOTALL)


def generar_pdf(md_path, out_path):
    md = leer_md(md_path)
    md = preprocesar_md(md)
    m = re.search(r"^# (.+)", md, re.MULTILINE)
    doc_title = m.group(1) if m else md_path
    primera_linea = md.strip().split("\n")[0].replace("# ", "") if md.strip() else doc_title

    html_body = markdown.markdown(md, extensions=['tables', 'fenced_code'])
    html_body = inyectar_mapas(html_body, md_path)
    html_body = ajustar_anchos_tablas(html_body)

    # TOC como párrafos (NO como tabla, para evitar errores de ancho en xhtml2pdf)
    lineas = md.split("\n")
    toc_html = ""
    for linea in lineas:
        if linea.startswith("# "):
            texto = linea[2:].strip()
            toc_html += f'<p style="font-size:9pt; font-weight:bold; color:#4A6244; margin:3px 0; padding-left:0;">{texto}</p>\n'
        elif linea.startswith("## "):
            texto = linea[3:].strip()
            toc_html += f'<p style="font-size:8pt; color:#2B2B2B; margin:1px 0; padding-left:20px;">{texto}</p>\n'

    html_completo = f"""<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
{CSS}
</head>
<body>

<!-- PORTADA -->
<table class="portada">
<tr><td style="height: 28mm;"></td></tr>
<tr><td class="titulo-portada">{doc_title}</td></tr>
<tr><td class="subtitulo-portada">{primera_linea}</td></tr>
<tr><td style="height: 8mm;"></td></tr>
<tr><td class="meta-portada">Tec Data · Stack React + Vite + Tailwind CSS · Backend FastAPI</td></tr>
<tr><td class="meta-portada">Versión 2.1 · 18 de diciembre de 2026</td></tr>
</table>

<div style="page-break-before: always; height: 0;"></div>

<!-- TABLA DE CONTENIDO (como párrafos, no tabla) -->
<div style="font-size:12pt; font-weight:bold; color:#4A6244; margin-bottom:5px; border-bottom:1px solid #D8D5CC; padding-bottom:3px; background:#F7F6F2; padding:5px 8px; border-left:4px solid #6B8E5E;">Contenido</div>
{toc_html}
<p style="font-size: 7pt; color: #8C877A; margin-top:5mm;">Índice para facilitar la trazabilidad y localización de los contenidos.</p>

<div style="page-break-before: always; height: 0;"></div>

<!-- CUERPO -->
{html_body}

</body>
</html>"""

    with open(out_path, "wb") as f:
        result = pisa.CreatePDF(html_completo, dest=f, encoding='utf-8')

    if result.err:
        print(f"ERROR generando {out_path}: {result.err}")
    else:
        print(f"PDF generado: {out_path}")


def main():
    archivos = sys.argv[1:]
    if not archivos:
        archivos = [
            "docs/plan/PLAN_TRABAJO_TIKTOK_API.md",
            "docs/sprints/SPRINTS_TIKTOK_API.md",
        ]

    for archivo in archivos:
        try:
            generar_pdf(archivo, archivo.replace(".md", ".pdf"))
        except FileNotFoundError:
            print(f"Archivo no encontrado: {archivo}", file=sys.stderr)

if __name__ == "__main__":
    main()
