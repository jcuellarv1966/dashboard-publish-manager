#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Genera PDFs donde TODO el contenido está contenido dentro de una tabla maestra
(con una columna) que fluye entre páginas. Evita espacios vacíos grandes al
pie de página. No usa tablas anidadas: todo el contenido va como texto en celdas.
"""
import re
import sys

from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.lib.colors import HexColor, white
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.enums import TA_LEFT, TA_CENTER, TA_JUSTIFY
from reportlab.platypus import (
    BaseDocTemplate, PageTemplate, Frame, Paragraph, Spacer,
    Table, TableStyle, HRFlowable, PageBreak
)
from reportlab.pdfgen import canvas as pdfcanvas

# ---------------------------------------------------------------------------
# Paleta orgánica / minimalista
# ---------------------------------------------------------------------------
INK         = HexColor("#2B2B2B")
INK_SOFT    = HexColor("#5A5A5A")
ACCENT      = HexColor("#6B8E5E")
ACCENT_DARK = HexColor("#4A6244")
CODE_BG     = HexColor("#F2F0EA")
BORDER      = HexColor("#D8D5CC")
MUTED       = HexColor("#8C877A")
ROW_ALT     = HexColor("#F7F6F2")
SEP_LINE    = HexColor("#E8E6DF")

# ---------------------------------------------------------------------------
# Estilos de párrafo (dentro de celdas de tabla)
# ---------------------------------------------------------------------------
def st(name, **kw):
    base = dict(
        fontName="Helvetica",
        fontSize=9,
        leading=12.5,
        textColor=INK,
        alignment=TA_JUSTIFY,
        spaceAfter=0,
        spaceBefore=0,
    )
    base.update(kw)
    return ParagraphStyle(name, **base)

S_TITLE      = st("title",  fontName="Helvetica-Bold", fontSize=19, leading=23,
                  textColor=ACCENT_DARK, alignment=TA_LEFT, spaceAfter=2)
S_SUBTITLE   = st("subtitle", fontSize=10, leading=13, textColor=INK_SOFT,
                  alignment=TA_LEFT, spaceAfter=0)
S_META       = st("meta", fontSize=8, leading=10.5, textColor=INK_SOFT,
                  alignment=TA_LEFT, spaceAfter=0)
S_H1         = st("h1", fontName="Helvetica-Bold", fontSize=12.5, leading=15,
                  textColor=ACCENT_DARK, spaceBefore=0, spaceAfter=3,
                  alignment=TA_LEFT)
S_H2         = st("h2", fontName="Helvetica-Bold", fontSize=10.5, leading=13.5,
                  textColor=ACCENT, spaceBefore=0, spaceAfter=2,
                  alignment=TA_LEFT)
S_H3         = st("h3", fontName="Helvetica-Bold", fontSize=9.5, leading=12,
                  textColor=INK, spaceBefore=0, spaceAfter=2,
                  alignment=TA_LEFT)
S_BODY       = st("body", spaceAfter=4)
S_BULLET     = st("bullet", leftIndent=16, bulletIndent=4, spaceAfter=2,
                  alignment=TA_LEFT)
S_NUM        = st("num", leftIndent=16, bulletIndent=4, spaceAfter=2,
                  alignment=TA_LEFT)
S_CODE_LINE  = st("codeLine", fontName="Courier", fontSize=7.5, leading=10,
                  textColor=HexColor("#3A3A3A"), alignment=TA_LEFT,
                  spaceAfter=0, spaceBefore=0)
S_BLOCKQUOTE = st("blockquote", fontSize=8.5, leading=11.5, textColor=INK_SOFT,
                  leftIndent=14, rightIndent=14, spaceAfter=3, spaceBefore=2,
                  alignment=TA_LEFT)
S_TABLE_HEADER = st("tableHeader", fontName="Helvetica-Bold", fontSize=7.5, leading=9.5,
                    textColor=white, alignment=TA_LEFT, spaceAfter=0)
S_TABLE_CELL   = st("tableCell", fontSize=7.5, leading=9.5,
                    textColor=INK, alignment=TA_LEFT, spaceAfter=0)
S_TOC_L1     = st("toc1", fontName="Helvetica-Bold", fontSize=9.5, leading=12.5,
                  textColor=ACCENT_DARK, alignment=TA_LEFT, spaceAfter=1)
S_TOC_L2     = st("toc2", fontSize=8.5, leading=11.5, textColor=INK,
                  leftIndent=18, alignment=TA_LEFT, spaceAfter=0)

# ---------------------------------------------------------------------------
# Canvas con header/footer
# ---------------------------------------------------------------------------
class PDFcanvas(pdfcanvas.Canvas):
    def __init__(self, *args, doc_title="", **kwargs):
        super().__init__(*args, **kwargs)
        self._saved = []
        self.doc_title = doc_title

    def showPage(self):
        self._saved.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        total = len(self._saved)
        for estado in self._saved:
            self.__dict__.update(estado)
            self.dibujar_decoracion(total)
            super().showPage()
        super().save()

    def dibujar_decoracion(self, total_paginas):
        w, h = A4
        self.setStrokeColor(BORDER)
        self.setLineWidth(0.5)
        self.line(16*mm, h-16*mm, w-16*mm, h-16*mm)
        self.setFont("Helvetica", 7.5)
        self.setFillColor(MUTED)
        self.drawString(16*mm, h-12.5*mm, self.doc_title)
        self.drawRightString(w-16*mm, h-12.5*mm, "Minimalista · Orgánico · Legible")
        self.line(16*mm, 14*mm, w-16*mm, 14*mm)
        self.setFont("Helvetica", 7.5)
        self.drawCentredString(w/2, 9.5*mm, f"Página {self._pageNumber} de {total_paginas}")
        self.drawString(16*mm, 9.5*mm, "dashboard-publish-tiktok · 17 de diciembre de 2026")

# ---------------------------------------------------------------------------
# Parseo de markdown
# ---------------------------------------------------------------------------
def leer_md(path):
    with open(path, "r", encoding="utf-8") as f:
        return f.read()

def limpiar_texto(t):
    t = t.replace("**", "")
    t = re.sub(r"`([^`]+)`", r"<font face='Courier' size='6.5'>\1</font>", t)
    t = t.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
    return t

def parse_lineas(md):
    bloques = []
    lineas = md.split("\n")
    i = 0
    n = len(lineas)
    while i < n:
        linea = lineas[i]
        if linea.startswith("# "):
            bloques.append(("h1", limpiar_texto(linea[2:])))
        elif linea.startswith("## "):
            bloques.append(("h2", limpiar_texto(linea[3:])))
        elif linea.startswith("### "):
            bloques.append(("h3", limpiar_texto(linea[4:])))
        elif linea.strip() == "---":
            bloques.append(("hr", None))
        elif linea.startswith("```"):
            i += 1
            codigo = []
            while i < n and not lineas[i].startswith("```"):
                codigo.append(lineas[i])
                i += 1
            bloques.append(("code", "\n".join(codigo)))
        elif "|" in linea and linea.strip().startswith("|"):
            tabla = []
            while i < n and "|" in lineas[i] and lineas[i].strip().startswith("|"):
                tabla.append(lineas[i])
                i += 1
            bloques.append(("tabla", tabla))
            continue
        elif linea.strip().startswith("- "):
            items = []
            while i < n and lineas[i].strip().startswith("- "):
                items.append(limpiar_texto(lineas[i].strip()[2:]))
                i += 1
            bloques.append(("bullet", items))
            continue
        elif re.match(r"^\d+\.\s+", linea.strip()):
            items = []
            while i < n and re.match(r"^\d+\.\s+", lineas[i].strip()):
                items.append(limpiar_texto(re.sub(r"^\d+\.\s+", "", lineas[i].strip())))
                i += 1
            bloques.append(("num", items))
            continue
        elif linea.strip() == "":
            bloques.append(("spacer", None))
        else:
            par = []
            while i < n and lineas[i].strip() != "" and not lineas[i].startswith("#") \
                  and lineas[i].strip() != "---" and not lineas[i].startswith("```") \
                  and "|" not in lineas[i] and not lineas[i].strip().startswith("- ") \
                  and not re.match(r"^\d+\.\s+", lineas[i].strip()):
                par.append(lineas[i])
                i += 1
            bloques.append(("p", " ".join(par)))
            continue
        i += 1
    return bloques

def tabla_a_texto(filas):
    """Convierte una tabla markdown a texto plano con separadores, para poner en una celda."""
    datos = tabla_desde_lineas(filas)
    if not datos:
        return ""
    # Calcular anchos máximos por columna
    anchos = [0] * len(datos[0])
    for fila in datos:
        for c_idx, celda in enumerate(fila):
            anchos[c_idx] = max(anchos[c_idx], len(celda))
    lineas_texto = []
    for r_idx, fila in enumerate(datos):
        celdas_formateadas = []
        for c_idx, celda in enumerate(fila):
            celdas_formateadas.append(celda.ljust(anchos[c_idx]))
        linea = "  ".join(celdas_formateadas).rstrip()
        lineas_texto.append(linea)
        if r_idx == 0:
            lineas_texto.append("-" * len(linea))
    return "<br/>".join(lineas_texto)

def tabla_desde_lineas(filas):
    datos = []
    for f in filas:
        celdas = [c.strip() for c in f.strip().strip("|").split("|")]
        celdas = [limpiar_texto(c) for c in celdas]
        datos.append(celdas)
    return datos

# ---------------------------------------------------------------------------
# Construcción: TODO dentro de una tabla maestra que fluye entre páginas
# ---------------------------------------------------------------------------
def construir_story(md, doc_title):
    bloques = parse_lineas(md)
    story = []

    # ---------- PORTADA ----------
    portada_filas = [
        [Paragraph("", st("sp", fontSize=3, leading=3))],
        [Paragraph(doc_title, S_TITLE)],
        [Paragraph(md.strip().split("\n")[0].replace("# ", ""), S_SUBTITLE)],
        [Paragraph("", st("sp2", fontSize=3, leading=3))],
        [Paragraph("Tec Data · Stack React + Vite + Tailwind CSS · Backend FastAPI", S_META)],
        [Paragraph("Versión 2.0 · 17 de diciembre de 2026", S_META)],
    ]
    portada = Table(portada_filas, colWidths=[176*mm])
    portada.setStyle(TableStyle([
        ("LEFTPADDING", (0,0), (-1,-1), 0),
        ("RIGHTPADDING", (0,0), (-1,-1), 0),
        ("TOPPADDING", (0,0), (-1,-1), 2),
        ("BOTTOMPADDING", (0,0), (-1,-1), 2),
        ("LINEBELOW", (0,1), (-1,1), 1.5, ACCENT),
        ("LINEBELOW", (0,2), (-1,2), 0.5, BORDER),
    ]))
    story.append(portada)
    story.append(PageBreak())

    # ---------- TABLA DE CONTENIDO ----------
    toc_filas = [[Paragraph("Contenido", S_H1)]]
    for tipo, texto in bloques:
        if tipo == "h1":
            toc_filas.append([Paragraph(texto, S_TOC_L1)])
        elif tipo == "h2":
            toc_filas.append([Paragraph(texto, S_TOC_L2)])
    toc_filas.append([Paragraph("", st("sp", fontSize=4, leading=4))])
    toc_filas.append([Paragraph("<font size='7.5' color='#8C877A'>Índice para facilitar la trazabilidad y localización de los contenidos.</font>", S_BODY)])

    toc_tabla = Table(toc_filas, colWidths=[176*mm])
    toc_tabla.setStyle(TableStyle([
        ("BACKGROUND", (0,0), (0,0), ACCENT_DARK),
        ("LEFTPADDING", (0,0), (-1,-1), 8),
        ("RIGHTPADDING", (0,0), (-1,-1), 8),
        ("TOPPADDING", (0,0), (-1,-1), 3),
        ("BOTTOMPADDING", (0,0), (-1,-1), 3),
        ("LINEBELOW", (0,1), (-1,-1), 0.5, BORDER),
    ]))
    story.append(toc_tabla)
    story.append(PageBreak())

    # ---------- CUERPO: tabla maestra ----------
    cuerpo_filas = []

    for tipo, contenido in bloques:
        if tipo == "h1":
            cuerpo_filas.append([Paragraph(contenido, S_H1)])
            cuerpo_filas.append([HRFlowable(width="100%", thickness=0.8, color=ACCENT,
                                            spaceBefore=1, spaceAfter=5)])
        elif tipo == "h2":
            cuerpo_filas.append([Paragraph(contenido, S_H2)])
        elif tipo == "h3":
            cuerpo_filas.append([Paragraph(contenido, S_H3)])
        elif tipo == "p":
            cuerpo_filas.append([Paragraph(contenido, S_BODY)])
        elif tipo == "spacer":
            cuerpo_filas.append([Spacer(1, 2)])
        elif tipo == "hr":
            cuerpo_filas.append([HRFlowable(width="100%", thickness=0.7, color=BORDER,
                                            spaceBefore=3, spaceAfter=6)])
        elif tipo == "bullet":
            for t in contenido:
                cuerpo_filas.append([Paragraph(f"&bull;&nbsp;&nbsp;{t}", S_BULLET)])
        elif tipo == "num":
            for idx, t in enumerate(contenido, 1):
                cuerpo_filas.append([Paragraph(f"{idx}.&nbsp;&nbsp;{t}", S_NUM)])
        elif tipo == "code":
            lineas_codigo = contenido.split("\n")
            codigo_html = "<br/>".join(ln if ln else "&nbsp;" for ln in lineas_codigo)
            # Fila con fondo de código: usamos una tabla interna de 1 fila 1 columna con BACKGROUND
            codigo_para = Paragraph(codigo_html, S_CODE_LINE)
            codigo_tabla = Table([[codigo_para]], colWidths=[176*mm])
            codigo_tabla.setStyle(TableStyle([
                ("BACKGROUND", (0,0), (-1,-1), CODE_BG),
                ("BOX", (0,0), (-1,-1), 0.6, BORDER),
                ("LINEBEFORE", (0,0), (0,-1), 2.5, ACCENT),
                ("LEFTPADDING", (0,0), (-1,-1), 10),
                ("RIGHTPADDING", (0,0), (-1,-1), 10),
                ("TOPPADDING", (0,0), (-1,-1), 5),
                ("BOTTOMPADDING", (0,0), (-1,-1), 5),
            ]))
            cuerpo_filas.append([codigo_tabla])
            cuerpo_filas.append([Spacer(1, 4)])
        elif tipo == "tabla":
            texto_tabla = tabla_a_texto(contenido)
            if texto_tabla:
                cuerpo_filas.append([Paragraph(texto_tabla, S_TABLE_CELL)])
                cuerpo_filas.append([Spacer(1, 5)])
        elif tipo == "blockquote":
            cuerpo_filas.append([Paragraph(f"<i>{contenido}</i>", S_BLOCKQUOTE)])

    # Tabla maestra: una columna, todas las filas de contenido
    # Permite dividirse entre páginas (splitByRow por defecto en ReportLab)
    tabla_maestra = Table(cuerpo_filas, colWidths=[176*mm], repeatRows=0)
    estilo_maestro = [
        ("LEFTPADDING", (0,0), (-1,-1), 6),
        ("RIGHTPADDING", (0,0), (-1,-1), 6),
        ("TOPPADDING", (0,0), (-1,-1), 2),
        ("BOTTOMPADDING", (0,0), (-1,-1), 2),
        ("VALIGN", (0,0), (-1,-1), "TOP"),
        ("LINEBELOW", (0,0), (-1,-1), 0.25, SEP_LINE),
    ]
    tabla_maestra.setStyle(TableStyle(estilo_maestro))
    story.append(tabla_maestra)

    return story

def generar_pdf(md_path, out_path):
    md = leer_md(md_path)
    m = re.search(r"^# (.+)", md, re.MULTILINE)
    doc_title = m.group(1) if m else md_path
    story = construir_story(md, doc_title)

    doc = BaseDocTemplate(out_path, pagesize=A4,
                          leftMargin=14*mm, rightMargin=14*mm,
                          topMargin=18*mm, bottomMargin=16*mm,
                          title=doc_title,
                          author="dashboard-publish-tiktok",
                          subject=f"Documento del proyecto dashboard-publish-tiktok: {doc_title}")
    frame = Frame(doc.leftMargin, doc.bottomMargin, doc.width, doc.height, id="main")
    template = PageTemplate(id="page", frames=[frame])
    doc.addPageTemplates([template])

    doc.build(story, canvasmaker=lambda *a, **k: PDFcanvas(*a, doc_title=doc_title, **k))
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
