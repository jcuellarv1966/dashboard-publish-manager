#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Genera un PDF minimalista, elegante y orgánico a partir de SPRINTS.md.
Estilo: espacio en blanco abundante, paleta tierra/orgánica, tipografía legible,
tabla de contenido, numeración de secciones, headers/footers con numeración de página.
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
    Table, TableStyle, HRFlowable, KeepTogether, PageBreak,
    ListFlowable, ListItem
)
from reportlab.pdfgen import canvas as pdfcanvas

# ---------------------------------------------------------------------------
# Paleta orgánica / minimalista
# ---------------------------------------------------------------------------
INK         = HexColor("#2B2B2B")
INK_SOFT    = HexColor("#5A5A5A")
ACCENT      = HexColor("#6B8E5E")
ACCENT_DARK = HexColor("#4A6244")
BACKGROUND  = HexColor("#FAF9F6")
CODE_BG     = HexColor("#F2F0EA")
BORDER      = HexColor("#D8D5CC")
MUTED       = HexColor("#8C877A")

# ---------------------------------------------------------------------------
# Estilos de párrafo
# ---------------------------------------------------------------------------
def st(name, **kw):
    base = dict(
        fontName="Helvetica",
        fontSize=10,
        leading=15,
        textColor=INK,
        alignment=TA_JUSTIFY,
        spaceAfter=6,
        spaceBefore=0,
    )
    base.update(kw)
    return ParagraphStyle(name, **base)

S_TITLE      = st("title",  fontName="Helvetica-Bold", fontSize=22, leading=28,
                  textColor=ACCENT_DARK, alignment=TA_LEFT, spaceAfter=4)
S_SUBTITLE   = st("subtitle", fontSize=11, leading=16, textColor=INK_SOFT,
                  alignment=TA_LEFT, spaceAfter=2)
S_META       = st("meta", fontSize=8.5, leading=12, textColor=INK_SOFT,
                  alignment=TA_LEFT, spaceAfter=10)
S_H1         = st("h1", fontName="Helvetica-Bold", fontSize=14, leading=18,
                  textColor=ACCENT_DARK, spaceBefore=14, spaceAfter=6,
                  alignment=TA_LEFT)
S_H2         = st("h2", fontName="Helvetica-Bold", fontSize=11.5, leading=15,
                  textColor=ACCENT, spaceBefore=10, spaceAfter=4, alignment=TA_LEFT)
S_H3         = st("h3", fontName="Helvetica-Bold", fontSize=10, leading=13,
                  textColor=INK, spaceBefore=8, spaceAfter=3, alignment=TA_LEFT)
S_BODY       = st("body")
S_BODY_LEFT  = st("bodyLeft", alignment=TA_LEFT)
S_BULLET     = st("bullet", leftIndent=14, bulletIndent=4, spaceAfter=2,
                  alignment=TA_LEFT)
S_NUM        = st("num", leftIndent=14, bulletIndent=4, spaceAfter=2,
                  alignment=TA_LEFT)
S_CODE       = st("code", fontName="Courier", fontSize=8, leading=11,
                  textColor=HexColor("#3A3A3A"), alignment=TA_LEFT,
                  spaceAfter=5, spaceBefore=3)
S_CODE_LINE  = st("codeLine", fontName="Courier", fontSize=8, leading=11,
                  textColor=HexColor("#3A3A3A"), alignment=TA_LEFT,
                  spaceAfter=0, spaceBefore=0)
S_BLOCKQUOTE = st("blockquote", fontSize=9, leading=13, textColor=INK_SOFT,
                  leftIndent=16, rightIndent=16, spaceAfter=6, spaceBefore=3,
                  alignment=TA_LEFT)
S_TOC_L1     = st("toc1", fontName="Helvetica-Bold", fontSize=10, leading=15,
                  textColor=ACCENT_DARK, alignment=TA_LEFT, spaceAfter=2)
S_TOC_L2     = st("toc2", fontSize=9, leading=13, textColor=INK,
                  leftIndent=16, alignment=TA_LEFT, spaceAfter=1)
S_FOOTER     = st("footer", fontSize=7.5, leading=10, textColor=MUTED,
                  alignment=TA_CENTER, spaceAfter=0)

# Estilos para celdas de tabla
def cell_style(bold=False, white_text=False, align=TA_LEFT, size=8):
    return ParagraphStyle(
        "cell",
        fontName="Helvetica-Bold" if bold else "Helvetica",
        fontSize=size,
        leading=size + 3,
        textColor=white if white_text else INK,
        alignment=align,
    )

# ---------------------------------------------------------------------------
# Lectura y parseo del markdown
# ---------------------------------------------------------------------------
def leer_md(path):
    with open(path, "r", encoding="utf-8") as f:
        return f.read()

def limpiar_texto(t):
    t = t.replace("**", "")
    t = re.sub(r"`([^`]+)`", r"<font face='Courier' size='7.5'>\1</font>", t)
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
# Canvas con header/footer
# ---------------------------------------------------------------------------
class PDFcanvas(pdfcanvas.Canvas):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self._saved = []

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
        self.line(20*mm, h-18*mm, w-20*mm, h-18*mm)
        self.setFont("Helvetica", 7.5)
        self.setFillColor(MUTED)
        self.drawString(20*mm, h-14*mm, "Ciclo de Sprints — TikTok Publisher (MVP Local)")
        self.drawRightString(w-20*mm, h-14*mm, "Minimalista · Orgánico · Legible")
        self.line(20*mm, 16*mm, w-20*mm, 16*mm)
        self.setFont("Helvetica", 7.5)
        self.drawCentredString(w/2, 11*mm, f"Página {self._pageNumber} de {total_paginas}")
        self.drawString(20*mm, 11*mm, "dashboard-publish-tiktok · 17 de diciembre de 2026")

# ---------------------------------------------------------------------------
# Construcción del documento
# ---------------------------------------------------------------------------
def construir_story(md):
    bloques = parse_lineas(md)
    story = []

    # Portada
    story.append(Spacer(1, 35*mm))
    story.append(Paragraph("Ciclo de Sprints", S_TITLE))
    story.append(Paragraph("TikTok Publisher — MVP Local", S_SUBTITLE))
    story.append(Spacer(1, 6*mm))
    story.append(HRFlowable(width="60%", thickness=1, color=ACCENT,
                            spaceBefore=2, spaceAfter=10, hAlign="LEFT"))
    story.append(Paragraph("Metodología Scrum adaptada · Equipo de 1 persona · 5 sprints (5 semanas)", S_META))
    story.append(Paragraph("Basado en: PLAN_DE_TRABAJO.md &nbsp;|&nbsp; Stack: React + Vite + Tailwind CSS", S_META))
    story.append(PageBreak())

    # Tabla de contenido (trazabilidad)
    story.append(Paragraph("Contenido", S_H1))
    story.append(HRFlowable(width="100%", thickness=0.8, color=BORDER,
                            spaceBefore=2, spaceAfter=8))
    for tipo, texto in bloques:
        if tipo == "h1":
            story.append(Paragraph(texto, S_TOC_L1))
        elif tipo == "h2":
            story.append(Paragraph(texto, S_TOC_L2))
    story.append(Spacer(1, 6*mm))
    story.append(Paragraph("<font size='8' color='#8C877A'>Cada sprint incluye requerimientos, tareas, KPIs y pruebas unitarias. Utilice el índice para localizar rápidamente cualquier sección.</font>", S_BODY))
    story.append(PageBreak())

    # Cuerpo
    for tipo, contenido in bloques:
        if tipo == "h1":
            story.append(Paragraph(contenido, S_H1))
            story.append(HRFlowable(width="100%", thickness=0.8, color=ACCENT,
                                    spaceBefore=1, spaceAfter=6))
        elif tipo == "h2":
            story.append(Paragraph(contenido, S_H2))
        elif tipo == "h3":
            story.append(Paragraph(contenido, S_H3))
        elif tipo == "p":
            story.append(Paragraph(contenido, S_BODY))
        elif tipo == "spacer":
            story.append(Spacer(1, 3))
        elif tipo == "hr":
            story.append(HRFlowable(width="100%", thickness=0.7, color=BORDER,
                                    spaceBefore=4, spaceAfter=8))
        elif tipo == "bullet":
            items = [ListItem(Paragraph(t, S_BULLET), leftIndent=10) for t in contenido]
            story.append(ListFlowable(items, bulletType='bullet',
                                      start='circle', bulletFontSize=6.5,
                                      bulletColor=ACCENT, leftIndent=14,
                                      spaceAfter=5))
        elif tipo == "num":
            items = [ListItem(Paragraph(t, S_NUM), leftIndent=10) for t in contenido]
            story.append(ListFlowable(items, bulletType='1',
                                      bulletFontSize=8.5, bulletColor=ACCENT_DARK,
                                      leftIndent=16, spaceAfter=5))
        elif tipo == "code":
            lineas_codigo = contenido.split("\n")
            paras = [Paragraph(ln if ln else "&nbsp;", S_CODE_LINE) for ln in lineas_codigo]
            tbl = Table([[paras]], colWidths=[170*mm])
            tbl.setStyle(TableStyle([
                ("BACKGROUND", (0,0), (-1,-1), CODE_BG),
                ("BOX", (0,0), (-1,-1), 0.6, BORDER),
                ("LINEBEFORE", (0,0), (0,-1), 2.5, ACCENT),
                ("LEFTPADDING", (0,0), (-1,-1), 10),
                ("RIGHTPADDING", (0,0), (-1,-1), 10),
                ("TOPPADDING", (0,0), (-1,-1), 6),
                ("BOTTOMPADDING", (0,0), (-1,-1), 6),
            ]))
            story.append(KeepTogether([Spacer(1,2), tbl]))
        elif tipo == "tabla":
            datos = tabla_desde_lineas(contenido)
            if not datos:
                continue
            celdas_estilo = []
            for r_idx, fila in enumerate(datos):
                fila_est = []
                for c_idx, celda in enumerate(fila):
                    if r_idx == 0:
                        fila_est.append(Paragraph(f"<b>{celda}</b>",
                                                  cell_style(bold=True, white_text=True)))
                    else:
                        fila_est.append(Paragraph(celda, cell_style()))
                celdas_estilo.append(fila_est)
            tbl = Table(celdas_estilo, repeatRows=1)
            estilo = [
                ("BACKGROUND", (0,0), (-1,0), ACCENT_DARK),
                ("ROWBACKGROUNDS", (0,1), (-1,-1), [white, HexColor("#F5F4EF")]),
                ("GRID", (0,0), (-1,-1), 0.4, BORDER),
                ("BOX", (0,0), (-1,-1), 0.7, ACCENT),
                ("VALIGN", (0,0), (-1,-1), "TOP"),
                ("LEFTPADDING", (0,0), (-1,-1), 6),
                ("RIGHTPADDING", (0,0), (-1,-1), 6),
                ("TOPPADDING", (0,0), (-1,-1), 4),
                ("BOTTOMPADDING", (0,0), (-1,-1), 4),
            ]
            tbl.setStyle(TableStyle(estilo))
            story.append(KeepTogether([tbl, Spacer(1, 7)]))
        elif tipo == "blockquote":
            story.append(Paragraph(f"<i>{contenido}</i>", S_BLOCKQUOTE))

    return story

def main():
    md_path = "SPRINTS.md"
    out_path = "SPRINTS.pdf"
    md = leer_md(md_path)
    story = construir_story(md)

    doc = BaseDocTemplate(out_path, pagesize=A4,
                          leftMargin=20*mm, rightMargin=20*mm,
                          topMargin=22*mm, bottomMargin=20*mm,
                          title="Ciclo de Sprints — TikTok Publisher (MVP Local)",
                          author="dashboard-publish-tiktok",
                          subject="Ciclo de sprints del proyecto dashboard-publish-tiktok")
    frame = Frame(doc.leftMargin, doc.bottomMargin, doc.width, doc.height, id="main")
    template = PageTemplate(id="page", frames=[frame])
    doc.addPageTemplates([template])

    doc.build(story, canvasmaker=PDFcanvas)
    print(f"PDF generado: {out_path}")

if __name__ == "__main__":
    main()
