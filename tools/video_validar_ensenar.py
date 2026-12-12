"""Genera el video «5. Validar y enseñar» (1920x1080, 30 fps, MP4).

Etapa 5 del flujo de trabajo: los resultados esperados de cada medida se
recalculan de forma independiente con pandas y con SQLite, se comparan y se
llevan a los laboratorios y a la guía. Cifras tomadas de los laboratorios
(Laboratorios DAX/*.docx), de data/datasets/*.js y de la guía de modelado.

Uso:  python tools/video_validar_ensenar.py [--preview]
"""
import os
import re

from video_consulta_fuente import (
    ACCENT, ACCENT_INK, ACCENT_SOFT, BAD, BG, BG2, BORDER, BORDER2, CODE_BG, CODE_TEXT,
    INFO, INFO_SOFT, OK, OK_SOFT, PRIMARY, PRIMARY2, PRIMARY_SOFT, ROOT, SURFACE, TEXT,
    TEXT2, TEXT3, W, H, LOGOS, check, cursor_on, ease, font, load_logo, paragraph, paste_logo,
    prog, render_video, rgba, rrect, shadow, text, tw,
)

OUT = os.path.join(ROOT, "Videos", "Validar_y_ensenar.mp4")
LOGOS["sfc"] = load_logo("assets/img/logos/sfc.png", 150, 56)
LOGOS["dane_s"] = load_logo("assets/img/logos/dane.png", 150, 50)
LOGOS["bm_s"] = load_logo("assets/img/logos/bm.png", 120, 56)
PANDAS = (19, 4, 88)
PANDAS_C = (150, 120, 230)
SQLITE_C = (64, 160, 220)
PURPLE = (122, 76, 170)
STEPS = ["Recalcular", "Comparar", "Documentar", "Enseñar"]


def clamp01(x):
    return max(0.0, min(1.0, x))


def gradient(d):
    for y in range(H):
        k = y / H
        d.line((0, y, W, y), fill=tuple(int(PRIMARY[i] * (1 - k) + (10, 34, 62)[i] * k) for i in range(3)))


def top_bar(d, active):
    rrect(d, (0, 0, W, 86), 0, fill=SURFACE)
    d.line((0, 86, W, 86), fill=BORDER, width=2)
    text(d, (70, 43), "5. Validar y enseñar", font("b", 26), PRIMARY, anchor="lm")
    text(d, (70 + tw("5. Validar y enseñar", font("b", 26)) + 16, 44),
         "·  Laboratorio 2: PIB departamental (DANE)", font("r", 22), TEXT3, anchor="lm")
    x = W - 70
    for i in range(len(STEPS) - 1, -1, -1):
        label = f"{i + 1}  {STEPS[i]}"
        f = font("sb", 20)
        wpill = tw(label, f) + 44
        x0 = x - wpill
        if i < active:
            rrect(d, (x0, 24, x, 62), 19, fill=OK_SOFT)
            text(d, ((x0 + x) / 2, 43), label, f, OK, anchor="mm")
        elif i == active:
            rrect(d, (x0, 24, x, 62), 19, fill=PRIMARY)
            text(d, ((x0 + x) / 2, 43), label, f, SURFACE, anchor="mm")
        else:
            rrect(d, (x0, 24, x, 62), 19, outline=BORDER2, width=2)
            text(d, ((x0 + x) / 2, 43), label, f, TEXT3, anchor="mm")
        x = x0 - 12


def header(d, t, badge, title, sub, color):
    a = prog(t, 0.1)
    f = font("b", 22)
    rrect(d, (100, 128, 100 + tw(badge, f) + 36, 170), 21, fill=color, a=a)
    text(d, (118, 149), badge, f, SURFACE, a, anchor="lm")
    text(d, (100, 188), title, font("b", 54), TEXT, prog(t, 0.3))
    text(d, (100, 262), sub, font("r", 28), TEXT2, prog(t, 0.6))


KW = re.compile(r'"[^"]*"|\'[^\']*\'|\b(?:import|as|AS|WITH|SELECT|FROM|JOIN|ON|WHERE|GROUP|BY|CAST|INTEGER|SUM|'
                r'strftime)\b|\d+(?:\.\d+)?|.', re.S)


def code(d, box, title, lines, p, t, a=1.0, accent=ACCENT, size=22, result=None, ra=0.0):
    x0, y0, x1, y1 = box
    shadow(d, box, 16, a)
    rrect(d, box, 16, fill=CODE_BG, a=a)
    rrect(d, (x0, y0, x1, y0 + 54), 16, fill=(24, 36, 56), a=a)
    d.rectangle((x0, y0 + 30, x1, y0 + 54), fill=rgba((24, 36, 56), a))
    d.ellipse((x0 + 22, y0 + 17, x0 + 42, y0 + 37), fill=rgba(accent, a))
    text(d, (x0 + 56, y0 + 27), title, font("sb", 22), (190, 205, 228), a, anchor="lm")
    f = font("m", size)
    left = int(sum(len(s) for s in lines) * clamp01(p))
    y = y0 + 78
    cur = None
    for line in lines:
        x = x0 + 26
        for m in KW.finditer(line):
            if left <= 0:
                break
            s = m.group(0)
            if s[0] in "\"'":
                c = (150, 224, 160)
            elif re.match(r"\d", s):
                c = (247, 160, 120)
            elif len(s) > 1 and re.match(r"[A-Za-z]", s):
                c = accent
            else:
                c = CODE_TEXT
            part = s[:left]
            text(d, (x, y), part, f, c, a)
            x += tw(part, f)
            left -= len(s)
            cur = (x, y)
        y += size * 1.55
    if p < 1 and cur and cursor_on(t):
        d.rectangle((cur[0] + 2, cur[1] + 2, cur[0] + 5, cur[1] + size + 4), fill=rgba(accent, a))
    if result and ra > 0:
        ry = y1 - 70
        d.line((x0 + 20, ry - 14, x1 - 20, ry - 14), fill=rgba((50, 66, 92), ra), width=2)
        text(d, (x0 + 26, ry + 18), "Resultado", font("sb", 22), (150, 170, 200), ra, anchor="lm")
        text(d, (x1 - 30, ry + 18), result, font("mb", 34), (150, 224, 160), ra, anchor="rm")


def typing(t, start, lines, cps=30):
    n = sum(len(s) for s in lines)
    return clamp01((t - start) / max(0.1, n / cps))


# ------------------------------------------------------------------ escenas
def scene_intro(img, d, t):
    gradient(d)
    a = prog(t, 0.2, 0.8)
    text(d, (140, 300 - (1 - a) * 30), "ETAPA 5 DE 5 · FLUJO DE TRABAJO", font("sb", 26), ACCENT, a)
    a = prog(t, 0.5, 0.8)
    text(d, (136, 350 - (1 - a) * 30), "Validar", font("b", 96), SURFACE, a)
    text(d, (136, 460 - (1 - a) * 30), "y enseñar", font("b", 96), SURFACE, a)
    d.rectangle((140, 600, 140 + 220 * prog(t, 1.2, 0.8), 608), fill=ACCENT)
    x = 140
    for i, it in enumerate(["pandas", "SQLite", "Power BI"]):
        ai = prog(t, 1.6 + i * 0.35)
        f = font("sb", 28)
        wpill = tw(it, f) + 50
        rrect(d, (x, 650, x + wpill, 702), 26, outline=(120, 160, 205), width=2, a=ai)
        text(d, (x + wpill / 2, 676), it, f, SURFACE, ai, anchor="mm")
        x += wpill + 16
    a = prog(t, 2.6, 0.8)
    text(d, (140, 760), "Produce", font("sb", 26), ACCENT, a)
    text(d, (140, 800), "Laboratorios y material de clase con resultados verificados", font("r", 34),
         (200, 218, 240), a)
    au = prog(t, 0.8, 1.0)
    paste_logo(img, "uifcito", 1400 + (1 - au) * 120, 330, au)


PIPE = [("Consultar", "Ficha verificada de la fuente"), ("Limpiar", "Archivo _1_crudo y _2_normalizado"),
        ("Modelar", "Modelo estrella + diccionario"), ("Medir", "Librería DAX con resultados esperados"),
        ("Validar y enseñar", "Laboratorios y material de clase")]


def scene_pipeline(img, d, t):
    d.rectangle((0, 0, W, H), fill=BG)
    text(d, (W / 2, 150), "Las cinco etapas del flujo de trabajo", font("b", 58), TEXT, prog(t, 0.1), anchor="mm")
    text(d, (W / 2, 220), "Cada etapa entrega algo concreto; la última comprueba todo lo anterior y lo vuelve material "
         "de clase.", font("r", 28), TEXT2, prog(t, 0.4), anchor="mm")
    cw, gap = 320, 30
    x0 = (W - (5 * cw + 4 * gap)) / 2
    for i, (n, out) in enumerate(PIPE):
        a = prog(t, 0.9 + i * 0.5, 0.6)
        if a <= 0:
            continue
        last = i == 4
        x = x0 + i * (cw + gap)
        y = 340 + (1 - a) * 40
        if last:
            pulse = 0.5 + 0.5 * abs(((t * 1.2) % 2) - 1)
            rrect(d, (x - 8, y - 8, x + cw + 8, y + 428), 26, outline=ACCENT, width=4,
                  a=a * prog(t, 3.6, 0.6) * (0.6 + 0.4 * pulse))
        shadow(d, (x, y, x + cw, y + 420), 20, a)
        rrect(d, (x, y, x + cw, y + 420), 20, fill=PRIMARY if last else SURFACE, outline=BORDER, width=2, a=a)
        col = SURFACE if last else TEXT
        d.ellipse((x + 30, y + 34, x + 100, y + 104), fill=rgba(ACCENT if last else OK_SOFT, a))
        if last:
            text(d, (x + 65, y + 69), "5", font("b", 36), PRIMARY, a, anchor="mm")
        else:
            check(d, x + 65, y + 69, 35, OK, a, prog(t, 1.2 + i * 0.5, 0.5))
        paragraph(d, x + 30, y + 140, n, font("b", 36), col, cw - 60, a, lh=1.1)
        text(d, (x + 30, y + 262), "PRODUCE", font("sb", 19), ACCENT if last else TEXT3, a)
        paragraph(d, x + 30, y + 294, out, font("r", 25), (200, 218, 240) if last else TEXT2, cw - 60, a)
        if i < 4:
            ax = x + cw + 4
            d.polygon([(ax, y + 200), (ax + 20, y + 210), (ax, y + 220)], fill=rgba(BORDER2, a))
    text(d, (W / 2, 860), "Las etapas 1 a 4 tienen su propio video. Este cierra el ciclo.", font("sb", 30), PRIMARY,
         prog(t, 4.4, 0.6), anchor="mm")


def node(d, box, title, sub, fill, ink, a, sub_ink=None):
    x0, y0, x1, y1 = box
    shadow(d, box, 18, a)
    rrect(d, box, 18, fill=fill, outline=BORDER, width=2, a=a)
    text(d, ((x0 + x1) / 2, y0 + 48), title, font("b", 32), ink, a, anchor="mm")
    paragraph(d, x0 + 26, y0 + 86, sub, font("r", 23), sub_ink or TEXT2, x1 - x0 - 52, a)


def arrow(d, p0, p1, p, a, col=BORDER2):
    if p <= 0:
        return
    x0, y0 = p0
    x1, y1 = p1
    xe, ye = x0 + (x1 - x0) * p, y0 + (y1 - y0) * p
    d.line((x0, y0, xe, ye), fill=rgba(col, a), width=5)
    if p >= 1:
        dx, dy = x1 - x0, y1 - y0
        n = (dx * dx + dy * dy) ** 0.5
        ux, uy = dx / n, dy / n
        d.polygon([(x1, y1), (x1 - ux * 22 - uy * 12, y1 - uy * 22 + ux * 12),
                   (x1 - ux * 22 + uy * 12, y1 - uy * 22 - ux * 12)], fill=rgba(col, a))


def scene_why(img, d, t):
    d.rectangle((0, 0, W, H), fill=BG)
    top_bar(d, 0)
    header(d, t, "IDEA CLAVE", "Un resultado no se valida a sí mismo",
           "El mismo cálculo se hace dos veces, con herramientas que no comparten código. Si coinciden, se publica.",
           PRIMARY2)
    a0 = prog(t, 0.8, 0.6)
    node(d, (100, 520, 470, 700), "Archivo normalizado", "fact_pib_departamental: 363 filas", SURFACE, TEXT, a0)
    a1 = prog(t, 1.8, 0.6)
    a2 = prog(t, 2.4, 0.6)
    node(d, (620, 360, 1000, 540), "pandas", "DataFrames en Python: groupby, merge, sumas", PANDAS, SURFACE, a1,
         (200, 190, 240))
    node(d, (620, 680, 1000, 860), "SQLite", "Base SQL en memoria: SELECT, JOIN, GROUP BY", (14, 70, 110), SURFACE,
         a2, (190, 220, 240))
    arrow(d, (470, 590), (614, 470), ease(clamp01((t - 1.6) / 0.5)), 1)
    arrow(d, (470, 630), (614, 760), ease(clamp01((t - 2.2) / 0.5)), 1)
    a3 = prog(t, 3.4, 0.6)
    if a3 > 0:
        cx, cy = 1210, 610
        d.ellipse((cx - 90, cy - 90, cx + 90, cy + 90), fill=rgba(SURFACE, a3), outline=rgba(ACCENT, a3), width=5)
        text(d, (cx, cy - 12), "¿=?", font("b", 52), ACCENT_INK, a3, anchor="mm")
        text(d, (cx, cy + 44), "comparar", font("sb", 22), TEXT2, a3, anchor="mm")
    arrow(d, (1000, 450), (1124, 570), ease(clamp01((t - 3.2) / 0.5)), 1)
    arrow(d, (1000, 770), (1124, 650), ease(clamp01((t - 3.2) / 0.5)), 1)
    a4 = prog(t, 4.6, 0.6)
    node(d, (1420, 360, 1820, 540), "Resultado esperado", "Se escribe en la ficha de la medida", OK_SOFT, OK, a4)
    arrow(d, (1300, 580), (1414, 470), ease(clamp01((t - 4.4) / 0.5)), 1, OK)
    a5 = prog(t, 6.0, 0.6)
    node(d, (1420, 680, 1820, 860), "Power BI", "El laboratorio ejecuta la medida y la compara", ACCENT_SOFT, ACCENT_INK,
         a5)
    arrow(d, (1620, 540), (1620, 674), ease(clamp01((t - 5.8) / 0.5)), 1, OK)
    text(d, (100, 940), "Si las dos implementaciones difieren, el valor no se publica: se revisa el cálculo o los datos.",
         font("sb", 28), BAD, prog(t, 7.2, 0.6))


PD_LINES = [
    "import pandas as pd",
    "df = pd.read_excel(\"01_dane1_2_normalizado_modelo.xlsx\",",
    "                   sheet_name=\"fact_pib_departamental\")",
    "pib = df.groupby(df[\"fecha\"].dt.year)[\"pib_corriente\"].sum()",
    "(pib[2025] - pib[2024]) / pib[2024]",
]
SQL_LINES = [
    "WITH t AS (",
    "  SELECT CAST(strftime('%Y', fecha) AS INTEGER) AS anio,",
    "         SUM(pib_corriente) AS pib",
    "  FROM fact_pib_departamental GROUP BY anio)",
    "SELECT (a.pib - b.pib) / b.pib",
    "FROM t a JOIN t b ON b.anio = a.anio - 1",
    "WHERE a.anio = 2025;",
]


def scene_recalc(img, d, t):
    d.rectangle((0, 0, W, H), fill=BG)
    top_bar(d, 0)
    header(d, t, "PASO 1 · RECALCULAR", "La misma pregunta, dos implementaciones",
           "Ficha R04: ¿cuánto creció el PIB a precios corrientes de Colombia en 2025 frente a 2024?", PURPLE)
    ap = prog(t, 0.6, 0.5)
    code(d, (100, 330, 940, 800), "pandas", PD_LINES, typing(t, 1.0, PD_LINES, 42), t, ap, PANDAS_C,
         result="0.081336", ra=prog(t, 5.4, 0.5))
    code(d, (980, 330, 1820, 800), "SQLite", SQL_LINES, typing(t, 2.0, SQL_LINES, 44), t, ap, SQLITE_C,
         result="0.081336", ra=prog(t, 6.6, 0.5))
    am = prog(t, 7.6, 0.6)
    if am > 0:
        rrect(d, (100, 840, 1820, 1010), 18, fill=OK_SOFT, outline=OK, width=2, a=am)
        check(d, 160, 925, 34, OK, am, prog(t, 7.8, 0.5))
        text(d, (220, 885), "Coinciden: 8,13 %", font("b", 40), OK, am)
        text(d, (220, 945), "Comprobación manual de la ficha: 139.354 / 1.713.316,1 = 0,08134", font("r", 27), TEXT2,
             am)


FICHAS = [("R01", "PIB departamental", 7), ("R02", "Promedio por año", 7), ("R03", "Variación anual", 8),
          ("R04", "Variación anual (%)", 8), ("R05", "Acumulado histórico", 5), ("R06", "Participación (%)", 6),
          ("R07", "Ranking", 7), ("R08", "Promedio móvil 3 años", 5), ("R09", "TCAC", 8),
          ("R10", "Último valor disponible", 5)]


def scene_compare(img, d, t):
    d.rectangle((0, 0, W, H), fill=BG)
    top_bar(d, 1)
    header(d, t, "PASO 2 · COMPARAR", "Todos los contextos de las 10 medidas",
           "Cada ficha se prueba en varios contextos (un año, un departamento, todo el rango) y se compara uno a uno.",
           OK)
    x0, y0, rh = 100, 340, 62
    w = [140, 520, 200, 220]
    hdr = ["Ficha", "Medida", "Contextos", "pandas = SQLite"]
    a = prog(t, 0.6, 0.5)
    wt = sum(w)
    rrect(d, (x0, y0, x0 + wt, y0 + 54), 12, fill=PRIMARY, a=a)
    xs = [x0 + sum(w[:i]) for i in range(4)]
    for j, h_ in enumerate(hdr):
        text(d, (xs[j] + 18, y0 + 27), h_, font("sb", 22), SURFACE, a, anchor="lm")
    done = 0
    for r, (fid, name, n) in enumerate(FICHAS):
        st = 1.2 + r * 0.45
        ar = prog(t, st, 0.4)
        if ar <= 0:
            continue
        y = y0 + 54 + r * rh
        rrect(d, (x0, y + 4, x0 + wt, y + rh - 4), 10, fill=SURFACE if r % 2 == 0 else BG2, a=ar)
        text(d, (xs[0] + 18, y + rh / 2), fid, font("mb", 24), PRIMARY2, ar, anchor="lm")
        text(d, (xs[1] + 18, y + rh / 2), name, font("r", 25), TEXT, ar, anchor="lm")
        text(d, (xs[2] + 18, y + rh / 2), str(n), font("b", 26), TEXT, ar, anchor="lm")
        pc = prog(t, st + 0.25, 0.4)
        check(d, xs[3] + 40, y + rh / 2, 17, OK, pc, pc)
        text(d, (xs[3] + 70, y + rh / 2), f"{n} de {n}", font("sb", 24), OK, pc, anchor="lm")
        if t > st + 0.3:
            done += n
    # Contador
    ac = prog(t, 1.2, 0.5)
    if ac > 0:
        bx = 1220
        shadow(d, (bx, 340, 1820, 660), 18, ac)
        rrect(d, (bx, 340, 1820, 660), 18, fill=SURFACE, outline=BORDER, width=2, a=ac)
        text(d, (bx + 40, 372), "CONTEXTOS QUE COINCIDEN", font("sb", 22), TEXT3, ac)
        text(d, (bx + 40, 410), f"{done}", font("b", 120), OK, ac)
        text(d, (bx + 40 + tw(str(done), font("b", 120)) + 20, 480), "de 66", font("sb", 40), TEXT2, ac)
        frac = done / 66
        rrect(d, (bx + 40, 600, 1780, 622), 11, fill=BG2, a=ac)
        if frac > 0:
            rrect(d, (bx + 40, 600, bx + 40 + (1740 - bx) * frac, 622), 11, fill=OK, a=ac)
    a2 = prog(t, 6.4, 0.6)
    if a2 > 0:
        rrect(d, (1220, 690, 1820, 880), 18, fill=PRIMARY_SOFT, outline=PRIMARY2, width=2, a=a2)
        text(d, (1250, 718), "49", font("b", 60), PRIMARY2, a2)
        paragraph(d, 1250, 800, "valores ya publicados en la Librería DAX 01, reproducidos sin diferencias",
                  font("r", 24), TEXT2, 540, a2)
        text(d, (1360, 742), "de 49", font("sb", 30), TEXT2, a2)
    text(d, (1220, 920), "Los contextos de R03, R04 y R09 que faltaban", font("r", 24), TEXT2, prog(t, 7.4, 0.5))
    text(d, (1220, 954), "quedaron completos en las fichas.", font("r", 24), TEXT2, prog(t, 7.4, 0.5))


FIELDS = ["Identificador", "Nombre", "Objetivo analítico", "Pregunta de negocio", "Fórmula DAX completa",
          "Tabla donde crearla", "Dependencias", "Requisitos del modelo", "Descripción línea por línea",
          "Contextos relevantes", "Ejemplo de visualización", "Resultado esperado", "Validación independiente",
          "Errores frecuentes", "Rendimiento", "Compatibilidad"]


def scene_document(img, d, t):
    d.rectangle((0, 0, W, H), fill=BG)
    top_bar(d, 2)
    header(d, t, "PASO 3 · DOCUMENTAR", "El resultado entra en la ficha de la medida",
           "Cada medida tiene una ficha de 16 campos; dos de ellos guardan lo que se acaba de validar.", ACCENT_INK)
    x0, y0 = 100, 330
    a = prog(t, 0.6, 0.6)
    shadow(d, (x0, y0, x0 + 620, y0 + 690), 18, a)
    rrect(d, (x0, y0, x0 + 620, y0 + 690), 18, fill=SURFACE, outline=BORDER, width=2, a=a)
    text(d, (x0 + 30, y0 + 24), "Ficha DAX-DANE1-R04", font("b", 28), TEXT, a)
    hl = prog(t, 2.4, 0.5)
    for i, fld in enumerate(FIELDS):
        ai = prog(t, 0.8 + i * 0.07, 0.3)
        y = y0 + 76 + i * 38
        key = i in (11, 12)
        if key and hl > 0:
            rrect(d, (x0 + 14, y - 3, x0 + 606, y + 33), 8, fill=ACCENT_SOFT, a=hl)
            d.rectangle((x0 + 14, y - 3, x0 + 19, y + 33), fill=rgba(ACCENT, hl))
        text(d, (x0 + 34, y + 15), f"{i + 1}.", font("mb", 20), TEXT3, ai, anchor="lm")
        text(d, (x0 + 80, y + 15), fld, font("sb" if key else "r", 23), ACCENT_INK if key and hl > 0 else TEXT, ai,
             anchor="lm")
    # Contenido de los dos campos
    blocks = [
        ("12. Resultado esperado", ["Año 2025: 8,13 %", "Año 2024: 7,95 %", "Año 2020: −5,81 %",
                                    "Año 2015: BLANK (sin año anterior)", "Año 2025 · Bogotá D.C.: 9,62 %"], 3.0),
        ("13. Validación independiente", ["Manual (Año 2025): 139.354 / 1.713.316,1 = 0,08134.",
                                          "pandas y SQLite (implementaciones independientes)",
                                          "coinciden en los 8 contextos de esta ficha."], 4.6),
    ]
    by = 330
    for ttl, lines, st in blocks:
        ab = prog(t, st, 0.6)
        if ab > 0:
            hgt = 70 + len(lines) * 40
            shadow(d, (780, by, 1820, by + hgt), 16, ab)
            rrect(d, (780, by, 1820, by + hgt), 16, fill=SURFACE, outline=ACCENT, width=2, a=ab)
            text(d, (810, by + 22), ttl, font("b", 28), ACCENT_INK, ab)
            for k, s in enumerate(lines):
                ak = prog(t, st + 0.3 + k * 0.25, 0.3)
                text(d, (810, by + 72 + k * 40), s, font("r", 25), TEXT, ak)
        by += 70 + len(lines) * 40 + 24
    ae = prog(t, 6.6, 0.6)
    if ae > 0:
        rrect(d, (780, 890, 1820, 1010), 16, fill=OK_SOFT, outline=OK, width=2, a=ae)
        check(d, 830, 950, 26, OK, ae, prog(t, 6.8, 0.5))
        text(d, (875, 925), "Ejecución en el laboratorio", font("b", 27), OK, ae)
        text(d, (875, 965), "Ejecutada en Power BI Desktop sin errores. Sin ajustes de nombres.", font("r", 24),
             TEXT2, ae)


LABS = [("Laboratorio 1", "Desembolsos y tasas de interés", "Superintendencia Financiera", "sfc", 70, 48, "06"),
        ("Laboratorio 2", "PIB departamental", "DANE", "dane_s", 66, 49, "01"),
        ("Laboratorio 3", "Exportaciones de bienes y servicios", "Banco Mundial", "bm_s", 63, 63, "08")]


def scene_teach(img, d, t):
    d.rectangle((0, 0, W, H), fill=BG)
    top_bar(d, 3)
    header(d, t, "PASO 4 · ENSEÑAR", "Del resultado validado al material de clase",
           "Cada laboratorio trae el documento (.docx) y el modelo de Power BI (.pbix) listos para usar.", INFO)
    for i, (lab, tema, ent, logo, ctx, pub, lib) in enumerate(LABS):
        a = prog(t, 0.8 + i * 0.6, 0.6)
        if a <= 0:
            continue
        x = 100 + i * 585
        y = 330 + (1 - a) * 40
        shadow(d, (x, y, x + 555, y + 400), 20, a)
        rrect(d, (x, y, x + 555, y + 400), 20, fill=SURFACE, outline=BORDER, width=2, a=a)
        text(d, (x + 30, y + 28), lab.upper(), font("sb", 22), INFO, a)
        lg = LOGOS[logo]
        paste_logo(img, logo, x + 525 - lg.width, y + 22, a)
        paragraph(d, x + 30, y + 90, tema, font("b", 32), TEXT, 495, a, lh=1.12)
        text(d, (x + 30, y + 182), ent + " · Librería DAX " + lib, font("r", 23), TEXT3, a)
        text(d, (x + 30, y + 236), str(ctx), font("b", 54), OK, a)
        text(d, (x + 40 + tw(str(ctx), font("b", 54)), y + 262), "contextos coinciden", font("r", 24), TEXT2, a)
        text(d, (x + 30, y + 300), f"{pub} valores publicados reproducidos", font("r", 23), TEXT2, a)
        for k, (ext, col) in enumerate([(".docx", PRIMARY2), (".pbix", ACCENT_INK)]):
            rrect(d, (x + 30 + k * 110, y + 346, x + 126 + k * 110, y + 380), 8, fill=BG2, outline=col, width=2, a=a)
            text(d, (x + 78 + k * 110, y + 363), ext, font("mb", 19), col, a, anchor="mm")
    ag = prog(t, 3.2, 0.6)
    if ag > 0:
        rrect(d, (100, 770, 1820, 1010), 20, fill=SURFACE, outline=BORDER, width=2, a=ag)
        text(d, (140, 800), "Y además", font("b", 30), TEXT, ag)
        items = [("Guía de modelado de datos y DAX", "valores_control.txt calculado con pandas en generar_datos.py"),
                 ("Librería DAX FCE", "12 librerías con validación independiente: 820 contextos coinciden")]
        for k, (ttl, desc) in enumerate(items):
            ak = prog(t, 3.6 + k * 0.6, 0.5)
            y = 860 + k * 70
            check(d, 160, y + 18, 18, INFO, ak, prog(t, 3.8 + k * 0.6, 0.4))
            text(d, (196, y + 18), ttl, font("sb", 27), TEXT, ak, anchor="lm")
            text(d, (196 + tw(ttl, font("sb", 27)) + 24, y + 18), desc, font("r", 25), TEXT2, ak, anchor="lm")


LOOP = [("Construir", "Carga el archivo normalizado y arma el modelo estrella", PRIMARY2),
        ("Medir", "Escribe la medida de la ficha en Power BI", OK),
        ("Comparar", "Contrasta con el resultado esperado de la ficha", ACCENT_INK),
        ("Corregir", "Si no cuadra: relaciones, tipos o contexto", BAD)]


def scene_loop(img, d, t):
    d.rectangle((0, 0, W, H), fill=BG)
    text(d, (W / 2, 140), "Así aprende el estudiante", font("b", 60), TEXT, prog(t, 0.1), anchor="mm")
    text(d, (W / 2, 210), "El resultado esperado le dice si su modelo y su medida están bien, sin depender del docente.",
         font("r", 29), TEXT2, prog(t, 0.4), anchor="mm")
    cx, cy, r = 760, 610, 270
    import math
    pos = [(cx, cy - r), (cx + r, cy), (cx, cy + r), (cx - r, cy)]
    ring = prog(t, 0.8, 0.8)
    if ring > 0:
        d.arc((cx - r, cy - r, cx + r, cy + r), -90, -90 + 360 * ring, fill=rgba(BORDER2, 1), width=6)
    # marcador que recorre el ciclo
    if t > 4.0:
        ang = math.radians(-90 + ((t - 4.0) * 60) % 360)
        mx, my = cx + r * math.cos(ang), cy + r * math.sin(ang)
        d.ellipse((mx - 14, my - 14, mx + 14, my + 14), fill=rgba(ACCENT, 1), outline=rgba(SURFACE, 1), width=3)
    for i, ((px, py), (n, desc, col)) in enumerate(zip(pos, LOOP)):
        a = prog(t, 1.2 + i * 0.6, 0.5)
        if a <= 0:
            continue
        d.ellipse((px - 78, py - 78, px + 78, py + 78), fill=rgba(col, a), outline=rgba(SURFACE, a), width=6)
        text(d, (px, py - 10), str(i + 1), font("b", 44), SURFACE, a, anchor="mm")
        text(d, (px, py + 36), n, font("sb", 22), SURFACE, a, anchor="mm")
    for i, (n, desc, col) in enumerate(LOOP):
        a = prog(t, 1.4 + i * 0.6, 0.5)
        y = 380 + i * 120
        d.ellipse((1180, y, 1224, y + 44), fill=rgba(col, a))
        text(d, (1202, y + 22), str(i + 1), font("b", 24), SURFACE, a, anchor="mm")
        text(d, (1250, y - 4), n, font("b", 32), TEXT, a)
        text(d, (1250, y + 42), desc, font("r", 25), TEXT2, a)
    text(d, (1180, 880), "Las fichas incluyen «Errores frecuentes» para el paso 4.", font("sb", 26), PRIMARY,
         prog(t, 4.6, 0.6))


def scene_close(img, d, t):
    gradient(d)
    text(d, (W / 2, 360), "Cifras verificables,", font("b", 76), SURFACE, prog(t, 0.2, 0.8), anchor="mm")
    text(d, (W / 2, 460), "material que se puede repetir.", font("b", 76), ACCENT, prog(t, 0.6, 0.8), anchor="mm")
    text(d, (W / 2, 570), "pandas y SQLite calculan, Power BI comprueba y el laboratorio enseña.", font("r", 36),
         (200, 218, 240), prog(t, 1.4, 0.8), anchor="mm")
    al = prog(t, 2.2, 0.8)
    if al > 0:
        rrect(d, (W / 2 - 220, 690, W / 2 + 220, 870), 20, fill=SURFACE, a=al)
        lg = LOGOS["uifce"]
        paste_logo(img, "uifce", W / 2 - lg.width / 2, 780 - lg.height / 2, al)


SCENES = [
    (scene_intro, 6.0),
    (scene_pipeline, 8.5),
    (scene_why, 10.0),
    (scene_recalc, 12.0),
    (scene_compare, 10.5),
    (scene_document, 10.0),
    (scene_teach, 10.0),
    (scene_loop, 10.0),
    (scene_close, 6.0),
]

if __name__ == "__main__":
    render_video(SCENES, OUT)
