#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Genera PDFs con todo el contenido dentro de tablas HTML,
estilo elegante y minimalista, flujo continuo entre páginas,
sin espacios vacíos grandes al pie de página.
"""
import re
import sys
import markdown
from xhtml2pdf import pisa

CSS = """
<style>
body {
    font-family: 'Helvetica';
    font-size: 9pt;
    color: #2B2B2B;
    line-height: 1.35;
    margin: 0;
    padding: 0;
}

/* TODAS las tablas del documento fluyen entre páginas */
table {
    border-collapse: collapse;
    width: 100%;
    margin-bottom: 6px;
    page-break-inside: auto;
}
th {
    background: #4A6244;
    color: white;
    font-size: 7pt;
    padding: 3px 5px;
    border: 0.5px solid #D8D5CC;
    text-align: left;
    page-break-inside: avoid;
    vertical-align: bottom;
}
td {
    font-size: 7pt;
    padding: 2px 5px;
    border: 0.5px solid #D8D5CC;
    text-align: left;
    vertical-align: top;
    page-break-inside: avoid;
}
tr {
    page-break-inside: avoid;
    page-break-after: auto;
}
tr:nth-child(even) td {
    background: #F7F6F2;
}

/* Títulos de sección */
h1 {
    font-size: 12.5pt;
    color: #4A6244;
    margin: 12px 0 5px 0;
    border-bottom: 1px solid #6B8E5E;
    padding-bottom: 3px;
    page-break-after: avoid;
}
h2 {
    font-size: 10.5pt;
    color: #6B8E5E;
    margin: 10px 0 4px 0;
    page-break-after: avoid;
}
h3 {
    font-size: 9.5pt;
    color: #2B2B2B;
    margin: 8px 0 3px 0;
    page-break-after: avoid;
}
p {
    margin-bottom: 5px;
    text-align: justify;
}
ul, ol {
    margin-bottom: 5px;
    padding-left: 20px;
}
li {
    margin-bottom: 1px;
}
pre {
    background: #F2F0EA;
    border-left: 3px solid #6B8E5E;
    padding: 5px 9px;
    font-family: 'Courier';
    font-size: 7pt;
    margin-bottom: 5px;
    white-space: pre-wrap;
    page-break-inside: avoid;
}
hr {
    border: none;
    border-top: 0.7px solid #D8D5CC;
    margin: 6px 0;
}
blockquote {
    font-size: 8.5pt;
    color: #5A5A5A;
    margin: 4px 14px;
    padding-left: 12px;
    border-left: 3px solid #6B8E5E;
    page-break-inside: avoid;
}

/* Portada */
.portada {
    width: 100%;
    border-collapse: collapse;
    margin-bottom: 15mm;
}
.portada td {
    padding: 5px 0;
    vertical-align: top;
}
.titulo-portada {
    font-size: 19pt;
    font-weight: bold;
    color: #4A6244;
}
.subtitulo-portada {
    font-size: 10pt;
    color: #5A5A5A;
}
.meta-portada {
    font-size: 8pt;
    color: #5A5A5A;
}

/* TOC */
.toc-tabla {
    width: 100%;
    border-collapse: collapse;
}
.toc-titulo {
    font-size: 12.5pt;
    font-weight: bold;
    color: white !important;
    background: #4A6244;
    padding: 4px 8px;
}
.toc-item-l1 {
    font-size: 9.5pt;
    font-weight: bold;
    color: #4A6244;
    padding: 2px 8px;
    border-bottom: 0.5px solid #D8D5CC;
}
.toc-item-l2 {
    font-size: 8.5pt;
    color: #2B2B2B;
    padding: 1px 8px 1px 26px;
    border-bottom: 0.5px solid #D8D5CC;
}

/* Forzar que el contenido fluya y no deje grandes espacios */
div, section {
    page-break-inside: auto;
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

    html_body = markdown.markdown(md)

    # Generar TOC
    lineas = md.split("\n")
    toc_html = ""
    for linea in lineas:
        if linea.startswith("# "):
            texto = linea[2:].strip()
            toc_html += f'<tr><td class="toc-item-l1">{texto}</td></tr>\n'
        elif linea.startswith("## "):
            texto = linea[3:].strip()
            toc_html += f'<tr><td class="toc-item-l2">{texto}</td></tr>\n'

    html_completo = f"""<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
{CSS}
</head>
<body>

<!-- PORTADA -->
<table class="portada">
<tr><td style="height: 30mm;"></td></tr>
<tr><td class="titulo-portada">{doc_title}</td></tr>
<tr><td class="subtitulo-portada">{primera_linea}</td></tr>
<tr><td style="height: 8mm;"></td></tr>
<tr><td class="meta-portada">Tec Data · Stack React + Vite + Tailwind CSS · Backend FastAPI</td></tr>
<tr><td class="meta-portada">Versión 2.0 · 17 de diciembre de 2026</td></tr>
</table>

<div style="page-break-before: always; height: 0;"></div>

<!-- TABLA DE CONTENIDO -->
<table class="toc-tabla">
<tr><td class="toc-titulo">Contenido</td></tr>
{toc_html}
<tr><td style="height: 6mm;"></td></tr>
<tr><td style="font-size: 7pt; color: #8C877A;">Índice para facilitar la trazabilidad y localización de los contenidos.</td></tr>
</table>

<div style="page-break-before: always; height: 0;"></div>

<!-- CUERPO: todo el contenido con tablas que fluyen entre páginas -->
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
        archivos = ["PLAN_TRABAJO_TIKTOK_API.md", "SPRINTS_TIKTOK_API.md"]

    for archivo in archivos:
        try:
            generar_pdf(archivo, archivo.replace(".md", ".pdf"))
        except FileNotFoundError:
            print(f"Archivo no encontrado: {archivo}", file=sys.stderr)

if __name__ == "__main__":
    main()
