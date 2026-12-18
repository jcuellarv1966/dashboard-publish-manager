#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Genera un PDF minimalista, elegante y orgánico a partir de PLAN_DE_TRABAJO.md.
Estilo: espacio en blanco abundante, paleta tierra/orgánica, tipografía legible,
tabla de contenido, numeración de secciones, headers/footers con numeración de página.
"""
import re
import sys
from html import unescape

from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm, cm
from reportlab.lib.colors import HexColor, white
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.enums import TA_LEFT, TA_CENTER, TA_JUSTIFY
from reportlab.platypus import (
    BaseDocTemplate, PageTemplate, Frame, Paragraph, Spacer,
    Table, TableStyle, HRFlowable, KeepTogether, PageBreak,
    ListFlowable, ListItem
)
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.pdfmetrics import registerFontFamily
from reportlab.pdfgen import canvas as pdfcanvas

# ---------------------------------------------------------------------------
# Paleta orgánica / minimalista
# ---------------------------------------------------------------------------
INK         = HexColor("#2B2B2B")   # texto principal (casi negro suave)
INK_SOFT    = HexColor("#5A5A5A")   # texto secundario
ACCENT      = HexColor("#6B8E5E")   # verde salvia orgánico
ACCENT_DARK = HexColor("#4A6244")   # verde oscuro para encabezados
BACKGROUND  = HexColor("#FAF9F6")   # fondo cálido papel
CODE_BG     = HexColor("#F2F0EA")   # fondo de bloques de código
BORDER      = HexColor("#D8D5CC")   # bordes suaves
MUTED       = HexColor("#8C877A")   # notas al pie

# ---------------------------------------------------------------------------
# Estilos de párrafo
# ---------------------------------------------------------------------------
def st(name, **kw):
    base = dict(
        fontName="Helvetica",
        fontSize=10.5,
        leading=16,
        textColor=INK,
        alignment=TA_JUSTIFY,
        spaceAfter=7,
        spaceBefore=0,
    )
    base.update(kw)
    return ParagraphStyle(name, **base)

S_TITLE      = st("title",  fontName="Helvetica-Bold", fontSize=24, leading=30,
                  textColor=ACCENT_DARK, alignment=TA_LEFT, spaceAfter=4)
S_SUBTITLE   = st("subtitle", fontSize=11.5, leading=16, textColor=INK_SOFT,
                  alignment=TA_LEFT, spaceAfter=2)
S_META       = st("meta", fontSize=9, leading=13, textColor=INK_SOFT,
                  alignment=TA_LEFT, spaceAfter=10)
S_H1         = st("h1", fontName="Helvetica-Bold", fontSize=15, leading=20,
                  textColor=ACCENT_DARK, spaceBefore=16, spaceAfter=7,
                  alignment=TA_LEFT)
S_H2         = st("h2", fontName="Helvetica-Bold", fontSize=12, leading=16,
                  textColor=ACCENT, spaceBefore=12, spaceAfter=5, alignment=TA_LEFT)
S_H3         = st("h3", fontName="Helvetica-Bold", fontSize=10.5, leading=14,
                  textColor=INK, spaceBefore=10, spaceAfter=4, alignment=TA_LEFT)
S_BODY       = st("body")
S_BODY_LEFT  = st("bodyLeft", alignment=TA_LEFT)
S_BULLET     = st("bullet", leftIndent=14, bulletIndent=4, spaceAfter=3,
                  alignment=TA_LEFT)
S_NUM        = st("num", leftIndent=14, bulletIndent=4, spaceAfter=3,
                  alignment=TA_LEFT)
S_CODE       = st("code", fontName="Courier", fontSize=8.5, leading=12,
                  textColor=HexColor("#3A3A3A"), alignment=TA_LEFT,
                  spaceAfter=6, spaceBefore=4)
S_CODE_LINE  = st("codeLine", fontName="Courier", fontSize=8.5, leading=12,
                  textColor=HexColor("#3A3A3A"), alignment=TA_LEFT,
                  spaceAfter=0, spaceBefore=0)
S_BLOCKQUOTE = st("blockquote", fontSize=9.5, leading=14, textColor=INK_SOFT,
                  leftIndent=18, rightIndent=18, spaceAfter=7, spaceBefore=4,
                  alignment=TA_LEFT)
S_TOC_L1     = st("toc1", fontName="Helvetica-Bold", fontSize=10.5, leading=16,
                  textColor=ACCENT_DARK, alignment=TA_LEFT, spaceAfter=3)
S_TOC_L2     = st("toc2", fontSize=9.5, leading=14, textColor=INK,
                  leftIndent=16, alignment=TA_LEFT, spaceAfter=2)
S_FOOTER     = st("footer", fontSize=8, leading=11, textColor=MUTED,
                  alignment=TA_CENTER, spaceAfter=0)

# ---------------------------------------------------------------------------
# Lectura y parseo sencillo del markdown
# ---------------------------------------------------------------------------
def leer_md(path):
    with open(path, "r", encoding="utf-8") as f:
        return f.read()

def limpiar_texto(t):
    """Limpia marcas markdown básicas a texto plano para reportlab."""
    t = t.replace("**", "")
    t = re.sub(r"`([^`]+)`", r"<font face='Courier' size='8.5'>\1</font>", t)
    t = t.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
    return t

def parse_lineas(md):
    """Devuelve lista de bloques (tipo, contenido)."""
    bloques = []
    lineas = md.split("\n")
    i = 0
    n = len(lineas)
    while i < n:
        linea = lineas[i]
        # Cabecera H1
        if linea.startswith("# "):
            bloques.append(("h1", limpiar_texto(linea[2:])))
        elif linea.startswith("## "):
            bloques.append(("h2", limpiar_texto(linea[3:])))
        elif linea.startswith("### "):
            bloques.append(("h3", limpiar_texto(linea[4:])))
        # Separador
        elif linea.strip() == "---":
            bloques.append(("hr", None))
        # Bloque de código con fences
        elif linea.startswith("```"):
            i += 1
            codigo = []
            while i < n and not lineas[i].startswith("```"):
                # Restaurar < que escapamos antes? No, aquí leemos raw.
                codigo.append(lineas[i])
                i += 1
            bloques.append(("code", "\n".join(codigo)))
        # Tabla simple (filas con |)
        elif "|" in linea and linea.strip().startswith("|"):
            tabla = []
            while i < n and "|" in lineas[i] and lineas[i].strip().startswith("|"):
                tabla.append(lineas[i])
                i += 1
            bloques.append(("tabla", tabla))
            continue  # el while ya avanzó i
        # Lista con guion
        elif linea.strip().startswith("- "):
            items = []
            while i < n and lineas[i].strip().startswith("- "):
                items.append(limpiar_texto(lineas[i].strip()[2:]))
                i += 1
            bloques.append(("bullet", items))
            continue
        # Lista numerada 1. 2.
        elif re.match(r"^\d+\.\s+", linea.strip()):
            items = []
            while i < n and re.match(r"^\d+\.\s+", lineas[i].strip()):
                items.append(limpiar_texto(re.sub(r"^\d+\.\s+", "", lineas[i].strip())))
                i += 1
            bloques.append(("num", items))
            continue
        # Línea en blanco
        elif linea.strip() == "":
            bloques.append(("spacer", None))
        else:
            # Párrafo acumulativo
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
    """Convierte líneas de tabla markdown a datos para Table."""
    datos = []
    for f in filas:
        celdas = [c.strip() for c in f.strip().strip("|").split("|")]
        # Limpiar celdas de markdown inline sencillo
        celdas = [limpiar_texto(c) for c in celdas]
        datos.append(celdas)
    return datos

# ---------------------------------------------------------------------------
# Canvas con header/footer y número de página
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
        # Línea superior sutil
        self.setStrokeColor(BORDER)
        self.setLineWidth(0.5)
        self.line(20*mm, h-18*mm, w-20*mm, h-18*mm)
        # Título corto en cabecera (solo desde página 2 en adelante opcional)
        self.setFont("Helvetica", 7.5)
        self.setFillColor(MUTED)
        self.drawString(20*mm, h-14*mm, "Plan de Trabajo — TikTok Publisher (MVP Local)")
        self.drawRightString(w-20*mm, h-14*mm, "Minimalista · Orgánico · Legible")
        # Footer con número de página
        self.setStrokeColor(BORDER)
        self.line(20*mm, 16*mm, w-20*mm, 16*mm)
        self.setFont("Helvetica", 8)
        self.setFillColor(MUTED)
        self.drawCentredString(w/2, 11*mm, f"Página {self._pageNumber} de {total_paginas}")
        self.drawString(20*mm, 11*mm, "dashboard-publish-tiktok · 17 de diciembre de 2026")

# ---------------------------------------------------------------------------
# Construcción del documento
# ---------------------------------------------------------------------------
def construir_story(md):
    bloques = parse_lineas(md)
    story = []

    # Portada
    story.append(Spacer(1, 40*mm))
    story.append(Paragraph("Plan de Trabajo", S_TITLE))
    story.append(Paragraph("TikTok Publisher — MVP Local", S_SUBTITLE))
    story.append(Spacer(1, 6*mm))
    story.append(HRFlowable(width="60%", thickness=1, color=ACCENT,
                            spaceBefore=2, spaceAfter=10, hAlign="LEFT"))
    story.append(Paragraph("App SPA para programar publicaciones de video en TikTok", S_META))
    story.append(Paragraph("Stack: React + Vite + Tailwind CSS &nbsp;|&nbsp; Tipo: Single Page Application (SPA)", S_META))
    story.append(Paragraph("Persistencia: Local (memoria del navegador, sin backend)", S_META))
    story.append(PageBreak())

    # Tabla de contenido (trazabilidad)
    story.append(Paragraph("Contenido", S_H1))
    story.append(HRFlowable(width="100%", thickness=0.8, color=BORDER,
                            spaceBefore=2, spaceAfter=8))
    # Extraer encabezados para el TOC
    for tipo, texto in bloques:
        if tipo == "h1":
            story.append(Paragraph(texto, S_TOC_L1))
        elif tipo == "h2":
            story.append(Paragraph(texto, S_TOC_L2))
    story.append(Spacer(1, 6*mm))
    story.append(Paragraph("<font size='8' color='#8C877A'>Este documento está organizado en secciones numeradas. Cada encabezado aparece en el índice de arriba para facilitar la localización y trazabilidad de los contenidos.</font>", S_BODY))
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
                                      start='circle', bulletFontSize=7,
                                      bulletColor=ACCENT, leftIndent=14,
                                      spaceAfter=6))
        elif tipo == "num":
            items = [ListItem(Paragraph(t, S_NUM), leftIndent=10) for t in contenido]
            story.append(ListFlowable(items, bulletType='1',
                                      bulletFontSize=9, bulletColor=ACCENT_DARK,
                                      leftIndent=16, spaceAfter=6))
        elif tipo == "code":
            # Bloque de código con fondo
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
            # Estilo de celdas
            celdas_estilo = []
            for r_idx, fila in enumerate(datos):
                fila_est = []
                for c_idx, celda in enumerate(fila):
                    if r_idx == 0:
                        fila_est.append(Paragraph(f"<b>{celda}</b>",
                                                  st("th", fontSize=8.5, leading=11,
                                                     textColor=white, alignment=TA_LEFT)))
                    else:
                        al = TA_LEFT if c_idx == 0 else TA_LEFT
                        fila_est.append(Paragraph(celda,
                                                  st("td", fontSize=8.5, leading=11.5,
                                                     textColor=INK, alignment=al)))
                celdas_estilo.append(fila_est)
            tbl = Table(celdas_estilo, repeatRows=1)
            estilo = [
                ("BACKGROUND", (0,0), (-1,0), ACCENT_DARK),
                ("ROWBACKGROUNDS", (0,1), (-1,-1), [white, HexColor("#F5F4EF")]),
                ("GRID", (0,0), (-1,-1), 0.4, BORDER),
                ("BOX", (0,0), (-1,-1), 0.7, ACCENT),
                ("VALIGN", (0,0), (-1,-1), "TOP"),
                ("LEFTPADDING", (0,0), (-1,-1), 7),
                ("RIGHTPADDING", (0,0), (-1,-1), 7),
                ("TOPPADDING", (0,0), (-1,-1), 5),
                ("BOTTOMPADDING", (0,0), (-1,-1), 5),
            ]
            tbl.setStyle(TableStyle(estilo))
            story.append(KeepTogether([tbl, Spacer(1, 8)]))
        elif tipo == "blockquote":
            story.append(Paragraph(f"<i>{contenido}</i>", S_BLOCKQUOTE))

    return story

def main():
    md_path = "PLAN_DE_TRABAJO.md"
    out_path = "PLAN_DE_TRABAJO.pdf"
    md = leer_md(md_path)
    story = construir_story(md)

    doc = BaseDocTemplate(out_path, pagesize=A4,
                          leftMargin=20*mm, rightMargin=20*mm,
                          topMargin=22*mm, bottomMargin=20*mm,
                          title="Plan de Trabajo — TikTok Publisher (MVP Local)",
                          author="dashboard-publish-tiktok",
                          subject="Plan de trabajo del proyecto dashboard-publish-tiktok")
    frame = Frame(doc.leftMargin, doc.bottomMargin, doc.width, doc.height, id="main")
    template = PageTemplate(id="page", frames=[frame])
    doc.addPageTemplates([template])

    # Usar canvas personalizado para footer con total de páginas
    doc.build(story, canvasmaker=PDFcanvas)
    print(f"PDF generado: {out_path}")

if __name__ == "__main__":
    main()
