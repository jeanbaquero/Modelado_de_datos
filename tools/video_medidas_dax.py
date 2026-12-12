"""Genera el video «Medidas DAX básicas» (1920x1080, 30 fps, MP4).

Escribe las medidas de la sección C de la Guía de modelado de datos y DAX
(SUM, CALCULATE, combinación de medidas, DIVIDE con REMOVEFILTERS y VAR) y
muestra el resultado esperado de cada una, tomado de la guía y de
«Guía de modelado de datos y DAX/valores_control.txt».

Uso:  python tools/video_medidas_dax.py [--preview]
"""
import os
import re

from video_consulta_fuente import (
    ACCENT, ACCENT_INK, ACCENT_SOFT, BAD, BG, BG2, BORDER, BORDER2, CODE_BG, CODE_TEXT,
    INFO, INFO_SOFT, OK, OK_SOFT, PRIMARY, PRIMARY2, PRIMARY_SOFT, ROOT, SURFACE, TEXT,
    TEXT2, TEXT3, W, H, LOGOS, check, cursor_on, ease, font, paragraph, paste_logo, prog,
    render_video, rgba, rrect, shadow, text, tw,
)

OUT = os.path.join(ROOT, "Videos", "Medidas_DAX_basicas.mp4")
STEPS = ["SUM", "CALCULATE", "Combinar", "DIVIDE", "VAR"]
STEP_COLORS = [PRIMARY2, OK, INFO, ACCENT_INK, (122, 76, 170)]
BAD_SOFT = (251, 231, 227)

# Colores de sintaxis del editor
C_FUNC = (244, 185, 66)
C_KEY = (255, 140, 170)
C_COL = (140, 210, 255)
C_MEAS = (196, 170, 255)
C_STR = (150, 224, 160)
C_NAME = (255, 255, 255)


def clamp01(x):
    return max(0.0, min(1.0, x))


def fmt(n, dec=0):
    s = f"{n:,.{dec}f}"
    return s.replace(",", "_").replace(".", ",").replace("_", ".")


# ------------------------------------------------------------------ piezas
def gradient(d):
    for y in range(H):
        k = y / H
        d.line((0, y, W, y), fill=tuple(int(PRIMARY[i] * (1 - k) + (10, 34, 62)[i] * k) for i in range(3)))


def top_bar(d, active):
    rrect(d, (0, 0, W, 86), 0, fill=SURFACE)
    d.line((0, 86, W, 86), fill=BORDER, width=2)
    text(d, (70, 43), "Medidas DAX básicas", font("b", 26), PRIMARY, anchor="lm")
    text(d, (70 + tw("Medidas DAX básicas", font("b", 26)) + 16, 44),
         "·  Guía de modelado", font("r", 22), TEXT3, anchor="lm")
    x = W - 70
    for i in range(len(STEPS) - 1, -1, -1):
        label = f"{i + 1}  {STEPS[i]}"
        f = font("sb", 20)
        wpill = tw(label, f) + 40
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
        x = x0 - 10


def header(d, t, badge, title, sub, color):
    a = prog(t, 0.1)
    f = font("b", 22)
    rrect(d, (100, 128, 100 + tw(badge, f) + 36, 170), 21, fill=color, a=a)
    text(d, (118, 149), badge, f, SURFACE, a, anchor="lm")
    text(d, (100, 188), title, font("b", 54), TEXT, prog(t, 0.3))
    text(d, (100, 262), sub, font("r", 28), TEXT2, prog(t, 0.6))


TOKEN = re.compile(r'"[^"]*"|\b(?:VAR|RETURN)\b|\b[A-Z][A-Z0-9_.]+(?=\s*\()|[A-Za-z_][\w]*\[[^\]]*\]|\[[^\]]*\]|.',
                   re.S)


def tokens(line, first):
    """Devuelve [(texto, color)] con resaltado de sintaxis DAX."""
    if first and "=" in line and not line.strip().startswith(("VAR", "RETURN")):
        name, _, rest = line.partition("=")
        out = [(name + "=", C_NAME)]
        line = rest
    else:
        out = []
    for m in TOKEN.finditer(line):
        s = m.group(0)
        if s.startswith('"'):
            c = C_STR
        elif s in ("VAR", "RETURN"):
            c = C_KEY
        elif re.match(r"[A-Z][A-Z0-9_.]+$", s) and len(s) > 1:
            c = C_FUNC
        elif "[" in s and not s.startswith("["):
            c = C_COL
        elif s.startswith("["):
            c = C_MEAS
        else:
            c = CODE_TEXT
        out.append((s, c))
    return out


def editor(d, box, lines, p, a=1.0, title="Nueva medida", size=26, t=0.0, hl=None):
    """Panel tipo barra de fórmulas que escribe `lines` hasta la proporción p."""
    x0, y0, x1, y1 = box
    shadow(d, box, 16, a)
    rrect(d, box, 16, fill=CODE_BG, a=a)
    rrect(d, (x0, y0, x1, y0 + 54), 16, fill=(24, 36, 56), a=a)
    d.rectangle((x0, y0 + 30, x1, y0 + 54), fill=rgba((24, 36, 56), a))
    text(d, (x0 + 24, y0 + 27), "fx", font("b", 24), C_FUNC, a, anchor="lm")
    text(d, (x0 + 66, y0 + 27), title, font("sb", 21), (150, 170, 200), a, anchor="lm")
    check(d, x1 - 36, y0 + 27, 13, OK if p >= 1 else (70, 88, 115), a, 1.0)
    f = font("m", size)
    total = sum(len(s) for s in lines)
    left = int(total * clamp01(p))
    lh = size * 1.6
    y = y0 + 84
    cur = None
    for i, line in enumerate(lines):
        text(d, (x0 + 40, y + size / 2), str(i + 1), font("m", 20), (80, 96, 122), a, anchor="rm")
        if hl and i in hl and hl[i] > 0:
            rrect(d, (x0 + 56, y - 8, x1 - 20, y + size + 8), 8, fill=(244, 185, 66), a=0.16 * hl[i] * a)
        x = x0 + 62
        for s, c in tokens(line, i == 0):
            if left <= 0:
                break
            part = s[:left]
            text(d, (x, y), part, f, c, a)
            x += tw(part, f)
            left -= len(s)
            cur = (x, y)
        y += lh
        if left <= 0 and cur is not None:
            pass
    if p < 1 and cur and cursor_on(t):
        d.rectangle((cur[0] + 2, cur[1] + 2, cur[0] + 5, cur[1] + size + 4), fill=rgba(C_FUNC, a))


def card(d, box, title, value, a=1.0, color=TEXT, sub=None):
    x0, y0, x1, y1 = box
    shadow(d, box, 16, a)
    rrect(d, box, 16, fill=SURFACE, outline=BORDER, width=2, a=a)
    text(d, (x0 + 32, y0 + 28), title, font("sb", 24), TEXT2, a)
    text(d, (x0 + 32, y0 + 70), value, font("b", 72), color, a)
    if sub:
        text(d, (x0 + 32, y1 - 44), sub, font("r", 22), TEXT3, a)


def chip(d, x, y, s, a, fill=ACCENT, ink=PRIMARY):
    f = font("sb", 22)
    rrect(d, (x, y, x + tw(s, f) + 48, y + 40), 20, fill=fill, a=a)
    d.polygon([(x + 14, y + 12), (x + 32, y + 12), (x + 25, y + 21), (x + 25, y + 30), (x + 21, y + 28),
               (x + 21, y + 21)], fill=rgba(ink, a))
    text(d, (x + 40, y + 20), s, f, ink, a, anchor="lm")


def note(d, x, y, items, t, start, color, w=1700):
    for i, s in enumerate(items):
        a = prog(t, start + i * 0.7, 0.5)
        if a <= 0:
            continue
        d.ellipse((x, y + 11, x + 13, y + 24), fill=rgba(color, a))
        y = paragraph(d, x + 28, y, s, font("r", 27), TEXT2, w, a, lh=1.25) + 12


def typing(t, start, chars, cps=26):
    return clamp01((t - start) / max(0.1, chars / cps))


# ------------------------------------------------------------------ escenas
def scene_intro(img, d, t):
    gradient(d)
    a = prog(t, 0.2, 0.8)
    text(d, (140, 330 - (1 - a) * 30), "MODELADO DE DATOS · DAX", font("sb", 26), ACCENT, a)
    a = prog(t, 0.5, 0.8)
    text(d, (136, 380 - (1 - a) * 30), "Medidas DAX", font("b", 96), SURFACE, a)
    text(d, (136, 490 - (1 - a) * 30), "básicas", font("b", 96), SURFACE, a)
    d.rectangle((140, 630, 140 + 220 * prog(t, 1.2, 0.8), 638), fill=ACCENT)
    x = 140
    for i, it in enumerate(["SUM", "CALCULATE", "Combinar medidas", "DIVIDE", "VAR"]):
        ai = prog(t, 1.6 + i * 0.3)
        f = font("sb", 28)
        wpill = tw(it, f) + 76
        rrect(d, (x, 680, x + wpill, 732), 26, outline=(120, 160, 205), width=2, a=ai)
        d.ellipse((x + 12, 688, x + 48, 724), fill=rgba(ACCENT, ai))
        text(d, (x + 30, 706), str(i + 1), font("b", 22), PRIMARY, ai, anchor="mm")
        text(d, (x + 60, 706), it, f, SURFACE, ai, anchor="lm")
        x += wpill + 16
    text(d, (140, 800), "Caso: Guía de modelado · finanzas públicas de 3 departamentos, 2023–2025",
         font("r", 30), (190, 210, 235), prog(t, 2.6, 0.8))
    au = prog(t, 0.8, 1.0)
    paste_logo(img, "uifcito", 1400 + (1 - au) * 120, 330, au)


def scene_concept(img, d, t):
    d.rectangle((0, 0, W, H), fill=BG)
    text(d, (W / 2, 140), "¿Qué es una medida?", font("b", 60), TEXT, prog(t, 0.1), anchor="mm")
    text(d, (W / 2, 212), "Una fórmula que se calcula al consultar, con los filtros que tenga el visual en ese momento.",
         font("r", 30), TEXT2, prog(t, 0.4), anchor="mm")
    # Misma medida, tres contextos
    a = prog(t, 1.0, 0.6)
    editor(d, (160, 280, 1760, 430), ["Ingresos = CALCULATE ( SUM ( ... ), dim_rubro[tipo_rubro] = \"Ingreso\" )"],
           1, a, size=26, title="Una sola fórmula")
    ctx = [("Sin filtros", "1.004.267", "2023–2025, 3 departamentos"),
           ("anio = 2025", "362.958", "todo 2025"),
           ("anio = 2025 · Antioquia", "106.752", "un departamento")]
    for i, (f_, v, s) in enumerate(ctx):
        ac = prog(t, 2.2 + i * 0.9, 0.6)
        if ac <= 0:
            continue
        x = 160 + i * 540
        y = 470 + (1 - ac) * 30
        d.line((x + 240, 432, x + 240, y), fill=rgba(BORDER2, ac), width=3)
        rrect(d, (x, y, x + 500, y + 300), 18, fill=SURFACE, outline=BORDER, width=2, a=ac)
        chip(d, x + 28, y + 26, f_, ac)
        text(d, (x + 28, y + 110), v, font("b", 70), OK, ac)
        text(d, (x + 28, y + 210), s, font("r", 26), TEXT3, ac)
    text(d, (W / 2, 860), "El contexto de filtro decide el resultado: la fórmula no cambia.", font("sb", 32), PRIMARY,
         prog(t, 5.2, 0.6), anchor="mm")
    text(d, (W / 2, 920), "Cifras en millones de pesos · valores de control de la guía", font("r", 24), TEXT3,
         prog(t, 5.6, 0.6), anchor="mm")


SUM_LINES = ["Total valor =", "SUM ( fact_finanzas_publicas[valor_millones_cop] )"]


def scene_sum(img, d, t):
    d.rectangle((0, 0, W, H), fill=BG)
    top_bar(d, 0)
    header(d, t, "MEDIDA 1 DE 5", "SUM: sumar una columna",
           "Suma la columna en el contexto de filtro actual. Es la primera medida para comprobar la carga.",
           STEP_COLORS[0])
    p = typing(t, 1.0, sum(map(len, SUM_LINES)))
    editor(d, (100, 340, 1080, 560), SUM_LINES, p, prog(t, 0.6, 0.5), t=t)
    ac = prog(t, 3.4, 0.6)
    if ac > 0:
        n = 1921568 * ease(clamp01((t - 3.6) / 1.4))
        card(d, (1140, 340, 1820, 560), "Total valor (sin filtros)", fmt(n), ac, PRIMARY2, "millones de pesos")
    # Anatomía de la fórmula
    parts = [("Total valor", "Nombre de la medida: sin tabla delante.", C_NAME),
             ("SUM ( … )", "Función de agregación.", C_FUNC),
             ("fact_finanzas_publicas[valor_millones_cop]", "Columna con su tabla: tabla[columna].", C_COL)]
    for i, (code, desc, col) in enumerate(parts):
        ap = prog(t, 5.0 + i * 0.7, 0.5)
        if ap <= 0:
            continue
        y = 620 + i * 74
        rrect(d, (100, y, 760, y + 54), 12, fill=CODE_BG, a=ap)
        text(d, (124, y + 27), code, font("m", 23), col, ap, anchor="lm")
        text(d, (790, y + 27), desc, font("r", 27), TEXT2, ap, anchor="lm")
    aw = prog(t, 7.4, 0.6)
    if aw > 0:
        rrect(d, (100, 870, 1820, 960), 16, fill=ACCENT_SOFT, outline=ACCENT, width=2, a=aw)
        text(d, (130, 915), "Ojo: 1.921.568 mezcla ingresos y gastos. Sirve para probar la carga, no para analizar.",
             font("sb", 28), ACCENT_INK, aw, anchor="lm")


CALC_LINES = ["Ingresos =", "CALCULATE (", "    SUM ( fact_finanzas_publicas[valor_millones_cop] ),",
              '    dim_rubro[tipo_rubro] = "Ingreso"', ")"]


def scene_calculate(img, d, t):
    d.rectangle((0, 0, W, H), fill=BG)
    top_bar(d, 1)
    header(d, t, "MEDIDA 2 DE 5", "CALCULATE: cambiar el filtro",
           "Evalúa una expresión en un contexto de filtro modificado. Es la función más importante de DAX.",
           STEP_COLORS[1])
    n = sum(map(len, CALC_LINES))
    p = typing(t, 1.0, n, 30)
    hl = {3: prog(t, 5.6, 0.4) * (1 - prog(t, 8.5, 0.6))}
    editor(d, (100, 340, 1080, 700), CALC_LINES, p, prog(t, 0.6, 0.5), t=t, hl=hl)
    chip(d, 1140, 340, "anio = 2025  (segmentación)", prog(t, 1.4, 0.5))
    a1 = prog(t, 4.0, 0.6)
    if a1 > 0:
        card(d, (1140, 400, 1820, 600), "Ingresos", fmt(362958 * ease(clamp01((t - 4.2) / 1.2))), a1, OK)
    a2 = prog(t, 6.2, 0.6)
    if a2 > 0:
        card(d, (1140, 620, 1820, 820), "Gastos  ·  misma fórmula con \"Gasto\"",
             fmt(344688 * ease(clamp01((t - 6.4) / 1.2))), a2, BAD)
    note(d, 100, 740, [
        "El filtro tipo_rubro = \"Ingreso\" se suma al del visual (anio = 2025).",
        "Si el visual ya filtra tipo_rubro, CALCULATE lo reemplaza por el suyo.",
    ], t, 6.0, STEP_COLORS[1], w=980)
    text(d, (1140, 860), "2025 · millones de pesos", font("r", 24), TEXT3, prog(t, 6.8, 0.5))


YEARS = [("2023", 306554, 273753, 32801), ("2024", 334755, 298860, 35895), ("2025", 362958, 344688, 18270)]


def scene_combine(img, d, t):
    d.rectangle((0, 0, W, H), fill=BG)
    top_bar(d, 2)
    header(d, t, "MEDIDA 3 DE 5", "Combinar medidas",
           "Una medida puede usar otras: se escriben entre corchetes y sin nombre de tabla.", STEP_COLORS[2])
    line = ["Balance fiscal = [Ingresos] - [Gastos]"]
    editor(d, (100, 340, 1820, 460), line, typing(t, 1.0, len(line[0]), 22), prog(t, 0.6, 0.5), t=t)
    # Matriz por año
    am = prog(t, 3.0, 0.6)
    x0, y0 = 100, 520
    w = [220, 300, 300, 320]
    hdr = ["anio", "Ingresos", "Gastos", "Balance fiscal"]
    hh, rh = 60, 62
    tot = (1004267, 917301, 86966)
    rows = YEARS + [("Total",) + tot]
    if am > 0:
        wt = sum(w)
        shadow(d, (x0, y0, x0 + wt, y0 + hh + len(rows) * rh), 14, am)
        rrect(d, (x0, y0, x0 + wt, y0 + hh + len(rows) * rh), 14, fill=SURFACE, outline=BORDER, width=2, a=am)
        rrect(d, (x0, y0, x0 + wt, y0 + hh), 14, fill=PRIMARY, a=am)
        d.rectangle((x0, y0 + hh - 14, x0 + wt, y0 + hh), fill=rgba(PRIMARY, am))
        xs = [x0 + sum(w[:i]) for i in range(4)]
        for j, h_ in enumerate(hdr):
            if j == 0:
                text(d, (xs[j] + 22, y0 + hh / 2), h_, font("sb", 24), SURFACE, am, anchor="lm")
            else:
                text(d, (xs[j] + w[j] - 22, y0 + hh / 2), h_, font("sb", 24), SURFACE, am, anchor="rm")
        for r, row in enumerate(rows):
            ar = prog(t, 3.6 + r * 0.6, 0.5)
            y = y0 + hh + r * rh
            last = r == len(rows) - 1
            if last:
                d.rectangle((x0 + 2, y, x0 + wt - 2, y + rh - 2), fill=rgba(BG2, ar))
            fb = font("b" if last else "r", 27)
            text(d, (xs[0] + 22, y + rh / 2), row[0], fb, TEXT, ar, anchor="lm")
            for j in range(1, 4):
                col = TEXT if j < 3 else (OK if row[j] > 0 else BAD)
                text(d, (xs[j] + w[j] - 22, y + rh / 2), fmt(row[j]), font("b" if (last or j == 3) else "m", 26),
                     col, ar, anchor="rm")
        # Resalta 2025 en la columna balance
        hl = prog(t, 6.6, 0.4)
        if hl > 0:
            y = y0 + hh + 2 * rh
            rrect(d, (xs[3] + 4, y + 4, xs[3] + w[3] - 4, y + rh - 4), 10, outline=ACCENT, width=4, a=hl)
    note(d, 1300, 540, [
        "Cada fila es un contexto distinto: la misma medida da un valor por año.",
        "El total no suma balances: recalcula [Ingresos] - [Gastos] sin filtro de año.",
        "Si cambia la definición de [Ingresos], el balance se actualiza solo.",
    ], t, 5.0, STEP_COLORS[2], w=500)
    text(d, (100, 880), "Ingresos + Gastos de los tres años = 1.921.568, el «Total valor» del paso 1.", font("r", 24),
         TEXT3, prog(t, 8.6, 0.5))


PART_LINES = ["Participación en ingresos =", "DIVIDE (", "    [Ingresos],",
              "    CALCULATE ( [Ingresos], REMOVEFILTERS ( dim_departamento ) )", ")"]
DEPTS = [("Antioquia", 106752, 29.41), ("Bogotá D.C.", 170804, 47.06), ("Valle del Cauca", 85402, 23.53)]


def scene_divide(img, d, t):
    d.rectangle((0, 0, W, H), fill=BG)
    top_bar(d, 3)
    header(d, t, "MEDIDA 4 DE 5", "DIVIDE y REMOVEFILTERS: participaciones",
           "El numerador respeta el filtro del departamento; el denominador lo quita para obtener el total.",
           STEP_COLORS[3])
    n = sum(map(len, PART_LINES))
    hl = {2: prog(t, 5.0, 0.4) * (1 - prog(t, 6.6, 0.4)), 3: prog(t, 6.8, 0.4) * (1 - prog(t, 8.6, 0.4))}
    editor(d, (100, 340, 1180, 700), PART_LINES, typing(t, 1.0, n, 32), prog(t, 0.6, 0.5), t=t, hl=hl, size=24)
    chip(d, 1240, 340, "anio = 2025", prog(t, 1.4, 0.5))
    for i, (dep, v, pct) in enumerate(DEPTS):
        ai = prog(t, 4.4 + i * 0.4, 0.5)
        if ai <= 0:
            continue
        y = 410 + i * 96
        text(d, (1240, y), dep, font("sb", 25), TEXT, ai)
        text(d, (1820, y), fmt(v) + " de 362.958", font("r", 22), TEXT3, ai, anchor="ra")
        bw = 500 * pct / 50 * ease(clamp01((t - 4.6 - i * 0.4) / 1.0))
        rrect(d, (1240, y + 38, 1240 + max(bw, 8), y + 80), 8, fill=STEP_COLORS[3], a=ai)
        text(d, (1240 + max(bw, 8) + 12, y + 59), fmt(pct, 2) + " %", font("b", 26), ACCENT_INK, ai, anchor="lm")
    at = prog(t, 6.4, 0.5)
    text(d, (1240, 712), "Suman 100 %: el denominador es 362.958 en las tres filas.", font("r", 23), TEXT2, at)
    aw = prog(t, 8.8, 0.6)
    if aw > 0:
        rrect(d, (100, 760, 1820, 980), 16, fill=SURFACE, outline=BORDER, width=2, a=aw)
        text(d, (130, 790), "¿Por qué DIVIDE y no «/»?", font("b", 30), TEXT, aw)
        rrect(d, (130, 850, 900, 950), 12, fill=BAD_SOFT, a=aw)
        text(d, (160, 874), "[Ingresos] / 0", font("m", 26), BAD, aw)
        text(d, (160, 912), "→ error o infinito en el visual", font("r", 24), TEXT2, aw)
        rrect(d, (960, 850, 1790, 950), 12, fill=OK_SOFT, a=aw)
        text(d, (990, 874), "DIVIDE ( [Ingresos], 0 )", font("m", 26), OK, aw)
        text(d, (990, 912), "→ vacío (o el valor alternativo indicado)", font("r", 24), TEXT2, aw)


VAR_LINES = ["Balance sobre ingresos =", "VAR ing = [Ingresos]", "VAR bal = [Balance fiscal]", "RETURN",
             "    DIVIDE ( bal, ing )"]


def scene_var(img, d, t):
    d.rectangle((0, 0, W, H), fill=BG)
    top_bar(d, 4)
    header(d, t, "MEDIDA 5 DE 5", "VAR y RETURN: fórmulas legibles",
           "VAR guarda un resultado con nombre; RETURN devuelve la expresión final.", STEP_COLORS[4])
    n = sum(map(len, VAR_LINES))
    hl = {1: prog(t, 4.2, 0.4) * (1 - prog(t, 6.4, 0.4)), 2: prog(t, 4.2, 0.4) * (1 - prog(t, 6.4, 0.4)),
          4: prog(t, 6.6, 0.4)}
    editor(d, (100, 340, 1080, 720), VAR_LINES, typing(t, 1.0, n, 30), prog(t, 0.6, 0.5), t=t, hl=hl)
    chip(d, 1140, 340, "anio = 2025", prog(t, 1.4, 0.5))
    av = prog(t, 4.4, 0.5)
    if av > 0:
        for i, (nm, v) in enumerate([("ing", "362.958"), ("bal", "18.270")]):
            y = 410 + i * 80
            rrect(d, (1140, y, 1820, y + 64), 12, fill=CODE_BG, a=av)
            text(d, (1166, y + 32), nm, font("mb", 28), C_KEY, av, anchor="lm")
            text(d, (1240, y + 32), "=", font("m", 28), CODE_TEXT, av, anchor="lm")
            text(d, (1790, y + 32), v, font("mb", 30), CODE_TEXT, av, anchor="rm")
    ar = prog(t, 6.8, 0.6)
    if ar > 0:
        v = 5.03 * ease(clamp01((t - 7.0) / 1.0))
        card(d, (1140, 590, 1820, 800), "Balance sobre ingresos", fmt(v, 2) + " %", ar, (122, 76, 170),
             "18.270 / 362.958")
    note(d, 100, 770, [
        "Cada variable se calcula una vez y se reutiliza: la fórmula es más corta y más rápida.",
        "Se evalúa en el contexto donde se define, no donde se usa.",
        "Lectura: en 2025 el superávit equivale a cerca del 5 % de los ingresos.",
    ], t, 8.4, STEP_COLORS[4], w=1000)


def scene_tips(img, d, t):
    d.rectangle((0, 0, W, H), fill=BG)
    text(d, (W / 2, 140), "Buenas prácticas al escribir medidas", font("b", 58), TEXT, prog(t, 0.1), anchor="mm")
    tips = [
        ("Columnas con tabla, medidas sin ella", "fact_ipc[indice_ipc] frente a [Ingresos]: se distingue a simple "
         "vista qué es cada cosa.", PRIMARY2, PRIMARY_SOFT),
        ("Construye sobre medidas", "[Balance fiscal] reutiliza [Ingresos] y [Gastos]: una corrección se propaga "
         "a todas.", INFO, INFO_SOFT),
        ("DIVIDE en lugar de /", "Evita errores por división entre cero o vacío y deja la celda en blanco.",
         ACCENT_INK, ACCENT_SOFT),
        ("Compara con valores de control", "Cada medida tiene un resultado esperado en valores_control.txt: "
         "si no cuadra, revisa el modelo.", OK, OK_SOFT),
    ]
    for i, (ttl, desc, col, soft) in enumerate(tips):
        a = prog(t, 0.8 + i * 0.9, 0.6)
        if a <= 0:
            continue
        x = 150 + (i % 2) * 830
        y = 250 + (i // 2) * 360 + (1 - a) * 40
        shadow(d, (x, y, x + 790, y + 310), 20, a)
        rrect(d, (x, y, x + 790, y + 310), 20, fill=SURFACE, outline=BORDER, width=2, a=a)
        d.ellipse((x + 40, y + 40, x + 110, y + 110), fill=rgba(soft, a), outline=rgba(col, a), width=3)
        text(d, (x + 75, y + 75), str(i + 1), font("b", 34), col, a, anchor="mm")
        paragraph(d, x + 140, y + 48, ttl, font("b", 34), TEXT, 610, a, lh=1.1)
        paragraph(d, x + 40, y + 150, desc, font("r", 28), TEXT2, 710, a)


def scene_close(img, d, t):
    gradient(d)
    words = ["SUM", "CALCULATE", "Combinar", "DIVIDE", "VAR"]
    f = font("b", 76)
    sep = "  ·  "
    total = sum(tw(w_, f) for w_ in words) + tw(sep, f) * 4
    x = (W - total) / 2
    for i, w_ in enumerate(words):
        aw = prog(t, 0.2 + i * 0.25, 0.6)
        text(d, (x, 360 - (1 - aw) * 20), w_, f, SURFACE if i % 2 == 0 else ACCENT, aw)
        x += tw(w_, f)
        if i < 4:
            text(d, (x, 360), sep, f, (120, 160, 205), aw)
            x += tw(sep, f)
    text(d, (W / 2, 540), "Cinco piezas para casi cualquier indicador del informe.", font("r", 38), (200, 218, 240),
         prog(t, 1.6, 0.8), anchor="mm")
    al = prog(t, 2.2, 0.8)
    if al > 0:
        rrect(d, (W / 2 - 220, 680, W / 2 + 220, 860), 20, fill=SURFACE, a=al)
        lg = LOGOS["uifce"]
        paste_logo(img, "uifce", W / 2 - lg.width / 2, 770 - lg.height / 2, al)


SCENES = [
    (scene_intro, 6.0),
    (scene_concept, 9.0),
    (scene_sum, 10.0),
    (scene_calculate, 11.5),
    (scene_combine, 11.0),
    (scene_divide, 12.0),
    (scene_var, 12.0),
    (scene_tips, 10.0),
    (scene_close, 6.0),
]

if __name__ == "__main__":
    render_video(SCENES, OUT)
