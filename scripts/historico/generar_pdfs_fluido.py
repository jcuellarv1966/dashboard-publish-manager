#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Genera PDFs con flujo continuo, evitando espacios vacíos grandes al pie de página.
Permite que las tablas se dividan entre páginas con encabezados repetidos.
"""
import re
import sys
from html import unescape

from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.lib.colors import HexColor, white
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.enums import TA_LEFT, TA_CENTER, TA_JUSTIFY
from reportlab.platypus import (
    BaseDocTemplate, PageTemplate, Frame, Paragraph, Spacer,
    Table, TableStyle, HRFlowable, PageBreak, KeepTogether, ListFlowable, ListItem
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
ROW_ALT     = HexColor("#F5F4EF")

# ---------------------------------------------------------------------------
# Estilos de párrafo (más compactos para mejor flujo)
# ---------------------------------------------------------------------------
def st(name, **kw):
    base = dict(
        fontName="Helvetica",
        fontSize=9.5,
        leading=13,
        textColor=INK,
        alignment=TA_JUSTIFY,
        spaceAfter=4,
        spaceBefore=0,
    )
    base.update(kw)
    return ParagraphStyle(name, **base)

S_TITLE      = st("title",  fontName="Helvetica-Bold", fontSize=20, leading=24,
                  textColor=ACCENT_DARK, alignment=TA_LEFT, spaceAfter=3)
S_SUBTITLE   = st("subtitle", fontSize=10.5, leading=14, textColor=INK_SOFT,
                  alignment=TA_LEFT, spaceAfter=1)
S_META       = st("meta", fontSize=8.5, leading=11, textColor=INK_SOFT,
                  alignment=TA_LEFT, spaceAfter=8)
S_H1         = st("h1", fontName="Helvetica-Bold", fontSize=13, leading=16,
                  textColor=ACCENT_DARK, spaceBefore=12, spaceAfter=5,
                  alignment=TA_LEFT)
S_H2         = st("h2", fontName="Helvetica-Bold", fontSize=11, leading=14,
                  textColor=ACCENT, spaceBefore=9, spaceAfter=3, alignment=TA_LEFT)
S_H3         = st("h3", fontName="Helvetica-Bold", fontSize=10, leading=13,
                  textColor=INK, spaceBefore=7, spaceAfter=2, alignment=TA_LEFT)
S_BODY       = st("body")
S_BULLET     = st("bullet", leftIndent=14, bulletIndent=3, spaceAfter=2,
                  alignment=TA_LEFT)
S_NUM        = st("num", leftIndent=14, bulletIndent=3, spaceAfter=2,
                  alignment=TA_LEFT)
S_CODE_LINE  = st("codeLine", fontName="Courier", fontSize=7.5, leading=10,
                  textColor=HexColor("#3A3A3A"), alignment=TA_LEFT,
                  spaceAfter=0, spaceBefore=0)
S_BLOCKQUOTE = st("blockquote", fontSize=9, leading=12, textColor=INK_SOFT,
                  leftIndent=14, rightIndent=14, spaceAfter=4, spaceBefore=2,
                  alignment=TA_LEFT)
S_TOC_L1     = st("toc1", fontName="Helvetica-Bold", fontSize=10, leading=14,
                  textColor=ACCENT_DARK, alignment=TA_LEFT, spaceAfter=1)
S_TOC_L2     = st("toc2", fontSize=9, leading=12, textColor=INK,
                  leftIndent=16, alignment=TA_LEFT, spaceAfter=0)
S_FOOTER     = st("footer", fontSize=7.5, leading=10, textColor=MUTED,
                  alignment=TA_CENTER, spaceAfter=0)
S_TABLE_HEADER = st("tableHeader", fontName="Helvetica-Bold", fontSize=8, leading=10,
                    textColor=white, alignment=TA_LEFT, spaceAfter=0)
S_TABLE_CELL   = st("tableCell", fontSize=8, leading=10,
                    textColor=INK, alignment=TA_LEFT, spaceAfter=0)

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
        self.line(18*mm, h-17*mm, w-18*mm, h-17*mm)
        self.setFont("Helvetica", 7.5)
        self.setFillColor(MUTED)
        self.drawString(18*mm, h-13.5*mm, self.doc_title)
        self.drawRightString(w-18*mm, h-13.5*mm, "Minimalista · Orgánico · Legible")
        self.line(18*mm, 15*mm, w-18*mm, 15*mm)
        self.setFont("Helvetica", 7.5)
        self.drawCentredString(w/2, 10.5*mm, f"Página {self._pageNumber} de {total_paginas}")
        self.drawString(18*mm, 10.5*mm, "dashboard-publish-tiktok · 17 de diciembre de 2026")

# ---------------------------------------------------------------------------
# Parseo de markdown
# ---------------------------------------------------------------------------
def leer_md(path):
    with open(path, "r", encoding="utf-8") as f:
        return f.read()

def limpiar_texto(t):
    t = t.replace("**", "")
    t = re.sub(r"`([^`]+)`", r"<font face='Courier' size='7'>\1</font>", t)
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

def tabla_desde_lineas(filas):
    datos = []
    for f in filas:
        celdas = [c.strip() for c in f.strip().strip("|").split("|")]
        celdas = [limpiar_texto(c) for c in celdas]
        datos.append(celdas)
    return datos

# ---------------------------------------------------------------------------
# Construcción del documento con flujo continuo
# ---------------------------------------------------------------------------
def construir_story(md, doc_title):
    bloques = parse_lineas(md)
    story = []

    # Portada
    story.append(Spacer(1, 25*mm))
    primera_linea = md.strip().split("\n")[0] if md.strip() else doc_title
    story.append(Paragraph(doc_title, S_TITLE))
    story.append(Paragraph(primera_linea.replace("# ", ""), S_SUBTITLE))
    story.append(Spacer(1, 5*mm))
    story.append(HRFlowable(width="50%", thickness=1, color=ACCENT,
                            spaceBefore=1, spaceAfter=8, hAlign="LEFT"))
    story.append(Paragraph("Tec Data · Stack React + Vite + Tailwind CSS · Backend FastAPI", S_META))
    story.append(Paragraph("Versión 2.0 · 17 de diciembre de 2026", S_META))
    story.append(PageBreak())

    # Tabla de contenido
    story.append(Paragraph("Contenido", S_H1))
    story.append(HRFlowable(width="100%", thickness=0.8, color=BORDER,
                            spaceBefore=1, spaceAfter=6))
    for tipo, texto in bloques:
        if tipo == "h1":
            story.append(Paragraph(texto, S_TOC_L1))
        elif tipo == "h2":
            story.append(Paragraph(texto, S_TOC_L2))
    story.append(Spacer(1, 5*mm))
    story.append(Paragraph("<font size='7.5' color='#8C877A'>Índice para facilitar la trazabilidad y localización de los contenidos.</font>", S_BODY))
    story.append(PageBreak())

    # Cuerpo con flujo continuo (sin KeepTogether en tablas grandes)
    for tipo, contenido in bloques:
        if tipo == "h1":
            story.append(Paragraph(contenido, S_H1))
            story.append(HRFlowable(width="100%", thickness=0.8, color=ACCENT,
                                    spaceBefore=1, spaceAfter=5))
        elif tipo == "h2":
            story.append(Paragraph(contenido, S_H2))
        elif tipo == "h3":
            story.append(Paragraph(contenido, S_H3))
        elif tipo == "p":
            story.append(Paragraph(contenido, S_BODY))
        elif tipo == "spacer":
            story.append(Spacer(1, 2))
        elif tipo == "hr":
            story.append(HRFlowable(width="100%", thickness=0.7, color=BORDER,
                                    spaceBefore=3, spaceAfter=6))
        elif tipo == "bullet":
            items = [ListItem(Paragraph(t, S_BULLET), leftIndent=9) for t in contenido]
            story.append(ListFlowable(items, bulletType='bullet',
                                      start='circle', bulletFontSize=6,
                                      bulletColor=ACCENT, leftIndent=12,
                                      spaceAfter=3))
        elif tipo == "num":
            items = [ListItem(Paragraph(t, S_NUM), leftIndent=9) for t in contenido]
            story.append(ListFlowable(items, bulletType='1',
                                      bulletFontSize=8, bulletColor=ACCENT_DARK,
                                      leftIndent=12, spaceAfter=3))
        elif tipo == "code":
            # Código: bloque pequeño, permitir que fluya pero evitar corte en medio de línea
            lineas_codigo = contenido.split("\n")
            paras = [Paragraph(ln if ln else "&nbsp;", S_CODE_LINE) for ln in lineas_codigo]
            tbl = Table([[paras]], colWidths=[172*mm])
            tbl.setStyle(TableStyle([
                ("BACKGROUND", (0,0), (-1,-1), CODE_BG),
                ("BOX", (0,0), (-1,-1), 0.6, BORDER),
                ("LINEBEFORE", (0,0), (0,-1), 2.5, ACCENT),
                ("LEFTPADDING", (0,0), (-1,-1), 8),
                ("RIGHTPADDING", (0,0), (-1,-1), 8),
                ("TOPPADDING", (0,0), (-1,-1), 4),
                ("BOTTOMPADDING", (0,0), (-1,-1), 4),
            ]))
            story.append(KeepTogether([Spacer(1,1), tbl]))
        elif tipo == "tabla":
            datos = tabla_desde_lineas(contenido)
            if not datos:
                continue
            celdas_estilo = []
            for r_idx, fila in enumerate(datos):
                fila_est = []
                for c_idx, celda in enumerate(fila):
                    if r_idx == 0:
                        fila_est.append(Paragraph(f"<b>{celda}</b>", S_TABLE_HEADER))
                    else:
                        fila_est.append(Paragraph(celda, S_TABLE_CELL))
                celdas_estilo.append(fila_est)
            # Tabla que se puede dividir entre páginas, con encabezado repetido
            tbl = Table(celdas_estilo, repeatRows=1)
            estilo = [
                ("BACKGROUND", (0,0), (-1,0), ACCENT_DARK),
                ("ROWBACKGROUNDS", (0,1), (-1,-1), [white, ROW_ALT]),
                ("GRID", (0,0), (-1,-1), 0.4, BORDER),
                ("BOX", (0,0), (-1,-1), 0.7, ACCENT),
                ("VALIGN", (0,0), (-1,-1), "TOP"),
                ("LEFTPADDING", (0,0), (-1,-1), 5),
                ("RIGHTPADDING", (0,0), (-1,-1), 5),
                ("TOPPADDING", (0,0), (-1,-1), 3),
                ("BOTTOMPADDING", (0,0), (-1,-1), 3),
            ]
            tbl.setStyle(TableStyle(estilo))
            story.append(tbl)
            story.append(Spacer(1, 5))
        elif tipo == "blockquote":
            story.append(Paragraph(f"<i>{contenido}</i>", S_BLOCKQUOTE))

    return story

def generar_pdf(md_path, out_path):
    md = leer_md(md_path)
    m = re.search(r"^# (.+)", md, re.MULTILINE)
    doc_title = m.group(1) if m else md_path
    story = construir_story(md, doc_title)

    doc = BaseDocTemplate(out_path, pagesize=A4,
                          leftMargin=18*mm, rightMargin=18*mm,
                          topMargin=20*mm, bottomMargin=18*mm,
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
