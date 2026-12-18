#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Genera PDFs con estilo minimalista, elegante y orgánico.
Todo el contenido fluye continuamente entre páginas,
evitando espacios vacíos grandes al pie de página.
Las tablas HTML del markdown se dividen entre páginas con encabezados repetidos.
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

/* Tablas del documento: fluyen entre páginas, encabezados repetidos */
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
    vertical-align: bottom;
}
td {
    font-size: 7pt;
    padding: 2px 5px;
    border: 0.5px solid #D8D5CC;
    text-align: left;
    vertical-align: top;
}
tr {
    page-break-inside: avoid;
}
tr:nth-child(even) td {
    background: #F7F6F2;
}

/* Títulos */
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

    # TOC
    lineas = md.split("\n")
    toc_html = ""
    for linea in lineas:
        if linea.startswith("# "):
            texto = linea[2:].strip()
            toc_html += f"<p><strong style='color:#4A6244'>{texto}</strong></p>\n"
        elif linea.startswith("## "):
            texto = linea[3:].strip()
            toc_html += f"<p style='margin-left:20px; font-size:8.5pt;'>{texto}</p>\n"

    html_completo = f"""<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
{CSS}
</head>
<body>

<!-- PORTADA -->
<div style="margin-top: 30mm;">
    <div style="font-size:19pt; font-weight:bold; color:#4A6244;">{doc_title}</div>
    <div style="font-size:10pt; color:#5A5A5A; margin-top:3mm;">{primera_linea}</div>
    <div style="margin-top:5mm; font-size:8pt; color:#5A5A5A;">
        Tec Data · Stack React + Vite + Tailwind CSS · Backend FastAPI<br/>
        Versión 2.0 · 17 de diciembre de 2026
    </div>
    <hr style="border:none; border-top:1.5px solid #6B8E5E; margin-top:6mm; width:50%;"/>
</div>

<div style="page-break-before: always;"></div>

<!-- TABLA DE CONTENIDO -->
<div style="font-size:12.5pt; font-weight:bold; color:#4A6244; margin-bottom:5px; border-bottom:1px solid #D8D5CC; padding-bottom:3px;">Contenido</div>
{toc_html}
<p style="font-size:7pt; color:#8C877A; margin-top:5mm;">Índice para facilitar la trazabilidad y localización de los contenidos.</p>

<div style="page-break-before: always;"></div>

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
        archivos = ["PLAN_TRABAJO_TIKTOK_API.md", "SPRINTS_TIKTOK_API.md"]

    for archivo in archivos:
        try:
            generar_pdf(archivo, archivo.replace(".md", ".pdf"))
        except FileNotFoundError:
            print(f"Archivo no encontrado: {archivo}", file=sys.stderr)

if __name__ == "__main__":
    main()
