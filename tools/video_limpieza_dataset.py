"""Genera el video «Limpiar un dataset» (1920x1080, 30 fps, MP4).

Caso real: PIB por departamento del DANE (anex-PIBDep-TotalDep-2025pr.xlsx).
Pasos: renombrar a snake_case, despivotar la tabla ancha, llevar las fechas al
último día del período y tipar columnas. Reutiliza el motor de
video_consulta_fuente.py.

Uso:  python tools/video_limpieza_dataset.py [--preview]
"""
import os

from video_consulta_fuente import (
    ACCENT, ACCENT_INK, ACCENT_SOFT, BAD, BG, BG2, BORDER, BORDER2, CODE_BG, CODE_TEXT,
    INFO, INFO_SOFT, OK, OK_SOFT, PRIMARY, PRIMARY2, PRIMARY_SOFT, ROOT, SURFACE, TEXT,
    TEXT2, TEXT3, W, H, LOGOS, check, cursor_on, ease, font, paragraph, paste_logo, prog,
    render_video, rgba, rrect, shadow, text, tw, typed,
)

OUT = os.path.join(ROOT, "Videos", "Limpieza_dataset.mp4")
BAD_SOFT = (251, 231, 227)
STEPS = ["snake_case", "Despivotar", "Fin de período", "Tipar"]
STEP_COLORS = [PRIMARY2, OK, ACCENT_INK, INFO]

# Datos reales del archivo crudo (hoja «Cuadro 1»), miles de millones de pesos
RAW_HEAD = ["Código Departamento (DIVIPOLA)", "DEPARTAMENTOS", "2015", "2016", "…", "2023", "2024p", "2025pr"]
RAW_W = [400, 230, 150, 150, 70, 150, 150, 230]
RAW_ROWS = [
    ["", "COLOMBIA", "804692", "863782", "…", "1587200", "1713316", "1852670.034431695"],
    ["05", "Antioquia", "115446.3", "126021.6", "…", "231404.9", "252869.1", "277082.3"],
    ["08", "Atlántico", "35716.3", "38575.3", "…", "70838.5", "76601.4", "82325.9"],
    ["11", "Bogotá D.C.", "206478.4", "221455.6", "…", "395601.8", "429842", "471209.1"],
    ["13", "Bolívar", "28105.2", "30917.9", "…", "56717.1", "61690.6", "66546.9"],
]


def es_num(s):
    """115446.3 -> 115.446,3 (formato es-CO)."""
    ent, _, dec = s.partition(".")
    ent = f"{int(ent):,}".replace(",", ".")
    return ent + ("," + dec if dec else "")


# ------------------------------------------------------------------ piezas
def top_bar(d, active):
    rrect(d, (0, 0, W, 86), 0, fill=SURFACE)
    d.line((0, 86, W, 86), fill=BORDER, width=2)
    text(d, (70, 43), "Limpiar un dataset", font("b", 26), PRIMARY, anchor="lm")
    text(d, (70 + tw("Limpiar un dataset", font("b", 26)) + 16, 44),
         "·  PIB por departamento (DANE)", font("r", 22), TEXT3, anchor="lm")
    x = W - 70
    for i in range(3, -1, -1):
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


def code_panel(d, box, lines, p, a=1.0, title="Power Query (M)", size=24):
    x0, y0, x1, y1 = box
    rrect(d, box, 16, fill=CODE_BG, a=a)
    text(d, (x0 + 26, y0 + 18), title, font("sb", 20), (120, 140, 170), a)
    f = font("m", size)
    total = sum(len(s) for s in lines)
    left = int(total * p)
    y = y0 + 58
    for s in lines:
        if left <= 0:
            break
        part = s[:left]
        left -= len(s)
        text(d, (x0 + 26, y), part, f, CODE_TEXT, a)
        y += size * 1.45


def cell(d, x, y, w, h, s, f, color, a=1.0, align="l", pad=18):
    if align == "r":
        text(d, (x + w - pad, y + h / 2), s, f, color, a, anchor="rm")
    elif align == "c":
        text(d, (x + w / 2, y + h / 2), s, f, color, a, anchor="mm")
    else:
        text(d, (x + pad, y + h / 2), s, f, color, a, anchor="lm")


def table_frame(d, x, y, widths, n_rows, hh, rh, a=1.0):
    wt = sum(widths)
    shadow(d, (x, y, x + wt, y + hh + n_rows * rh), 12, a)
    rrect(d, (x, y, x + wt, y + hh + n_rows * rh), 12, fill=SURFACE, outline=BORDER, width=2, a=a)
    rrect(d, (x, y, x + wt, y + hh), 12, fill=PRIMARY, a=a)
    d.rectangle((x, y + hh - 12, x + wt, y + hh), fill=rgba(PRIMARY, a))
    for r in range(n_rows):
        if r % 2 == 1:
            d.rectangle((x + 2, y + hh + r * rh, x + wt - 2, y + hh + (r + 1) * rh), fill=rgba(BG, a))
    return [x + sum(widths[:i]) for i in range(len(widths))]


def type_badge(d, x, y, kind, a=1.0):
    """Insignia de tipo de columna al estilo Power Query."""
    styles = {"ABC": ("ABC", TEXT3, BG2), "Texto": ("ABC", PRIMARY2, PRIMARY_SOFT),
              "Fecha": ("📅", OK, OK_SOFT), "Decimal": ("1.2", INFO, INFO_SOFT)}
    lab, col, soft = styles[kind]
    f = font("mb", 18)
    if kind == "Fecha":
        rrect(d, (x, y, x + 46, y + 28), 7, fill=soft, outline=col, width=2, a=a)
        d.rectangle((x + 13, y + 7, x + 33, y + 22), outline=rgba(col, a), width=2)
        d.line((x + 13, y + 11, x + 33, y + 11), fill=rgba(col, a), width=2)
        return
    rrect(d, (x, y, x + 46, y + 28), 7, fill=soft, outline=col, width=2, a=a)
    text(d, (x + 23, y + 14), lab, f, col, a, anchor="mm")


# ------------------------------------------------------------------ escenas
def gradient(d):
    for y in range(H):
        k = y / H
        d.line((0, y, W, y), fill=tuple(int(PRIMARY[i] * (1 - k) + (10, 34, 62)[i] * k) for i in range(3)))


def scene_intro(img, d, t):
    gradient(d)
    a = prog(t, 0.2, 0.8)
    text(d, (140, 330 - (1 - a) * 30), "MODELADO DE DATOS · POWER QUERY", font("sb", 26), ACCENT, a)
    a = prog(t, 0.5, 0.8)
    text(d, (136, 380 - (1 - a) * 30), "Limpiar un", font("b", 96), SURFACE, a)
    text(d, (136, 490 - (1 - a) * 30), "dataset", font("b", 96), SURFACE, a)
    d.rectangle((140, 630, 140 + 220 * prog(t, 1.2, 0.8), 638), fill=ACCENT)
    items = ["Renombrar a snake_case", "Despivotar", "Fin de período", "Tipar columnas"]
    x = 140
    for i, it in enumerate(items):
        ai = prog(t, 1.6 + i * 0.35)
        f = font("sb", 28)
        wpill = tw(it, f) + 76
        rrect(d, (x, 680, x + wpill, 732), 26, outline=(120, 160, 205), width=2, a=ai)
        d.ellipse((x + 12, 688, x + 48, 724), fill=rgba(ACCENT, ai))
        text(d, (x + 30, 706), str(i + 1), font("b", 22), PRIMARY, ai, anchor="mm")
        text(d, (x + 60, 706), it, f, SURFACE, ai, anchor="lm")
        x += wpill + 16
    text(d, (140, 800), "Caso real: PIB por departamento, DANE (base 2015, precios corrientes)",
         font("r", 30), (190, 210, 235), prog(t, 2.6, 0.8))
    au = prog(t, 0.8, 1.0)
    paste_logo(img, "uifcito", 1400 + (1 - au) * 120, 330, au)


def draw_raw(d, x0, y0, t, issue_a, strike):
    hh, rh = 64, 56
    a = prog(t, 0.6, 0.6)
    xs = table_frame(d, x0, y0, RAW_W, len(RAW_ROWS), hh, rh, a)
    for j, h_ in enumerate(RAW_HEAD):
        cell(d, xs[j], y0, RAW_W[j], hh, h_, font("sb", 22), SURFACE, a,
             align="l" if j < 2 else ("c" if h_ == "…" else "r"))
    for r, row in enumerate(RAW_ROWS):
        ar = prog(t, 0.9 + r * 0.2, 0.4)
        y = y0 + hh + r * rh
        for j, v in enumerate(row):
            col = TEXT3 if v == "…" else TEXT
            cell(d, xs[j], y, RAW_W[j], rh, v, font("m", 22), col, ar,
                 align="l" if j < 2 else ("c" if v == "…" else "r"))
    # Marcas de los problemas
    wt = sum(RAW_W)
    if issue_a[0] > 0:
        rrect(d, (x0 - 6, y0 - 6, xs[2] + 2, y0 + hh + 6), 12, outline=STEP_COLORS[0], width=4, a=issue_a[0])
    if issue_a[1] > 0:
        rrect(d, (xs[2] - 2, y0 - 6, x0 + wt + 6, y0 + hh + 5 * rh + 6), 12, outline=STEP_COLORS[1], width=4,
              a=issue_a[1])
    if issue_a[2] > 0:
        rrect(d, (xs[6] + 4, y0 + 6, x0 + wt - 4, y0 + hh - 6), 10, outline=ACCENT, width=4, a=issue_a[2])
    if issue_a[3] > 0:
        for j in range(len(RAW_HEAD)):
            if RAW_HEAD[j] != "…":
                type_badge(d, xs[j] + 14, y0 - 40, "ABC", issue_a[3])
    if strike > 0:
        y = y0 + hh + rh / 2
        d.rectangle((x0 + 2, y0 + hh, x0 + wt - 2, y0 + hh + rh), fill=rgba(BAD_SOFT, 0.85 * strike))
        d.line((x0 + 10, y, x0 + 10 + (wt - 20) * strike, y), fill=rgba(BAD, 1), width=4)
    return xs


ISSUES = [
    ("Nombres con espacios, mayúsculas y paréntesis", STEP_COLORS[0]),
    ("Un año por columna: tabla en formato ancho", STEP_COLORS[1]),
    ("Años sin fecha y con sufijos p / pr", ACCENT_INK),
    ("Todo llega como texto (ABC)", INFO),
    ("Fila COLOMBIA: es el total nacional, se excluye", BAD),
]


def scene_diag(img, d, t):
    d.rectangle((0, 0, W, H), fill=BG)
    top_bar(d, -1)
    header(d, t, "DIAGNÓSTICO", "Así llega el archivo crudo",
           "anex-PIBDep-TotalDep-2025pr.xlsx · 34 filas × 13 columnas · miles de millones de pesos", TEXT2)
    starts = [2.4, 3.6, 4.8, 6.0, 7.2]
    ia = [prog(t, s, 0.5) for s in starts]
    draw_raw(d, 195, 400, t, ia[:4], prog(t, 7.4, 0.8))
    for i, (lab, col) in enumerate(ISSUES):
        a = ia[i]
        if a <= 0:
            continue
        x = 195 + (i % 2) * 780 if i < 4 else 195
        y = 790 + (i // 2) * 72
        if i == 4:
            x, y = 975, 790 + 2 * 72
        d.ellipse((x, y, x + 44, y + 44), fill=rgba(col, a))
        text(d, (x + 22, y + 22), str(i + 1) if i < 4 else "×", font("b", 24), SURFACE, a, anchor="mm")
        text(d, (x + 62, y + 22), lab, font("sb", 28), TEXT, a, anchor="lm")


def scene_snake(img, d, t):
    d.rectangle((0, 0, W, H), fill=BG)
    top_bar(d, 0)
    header(d, t, "PASO 1 DE 4", "Renombrar a snake_case",
           "Nombres cortos, en minúsculas y sin caracteres especiales: fáciles de escribir en DAX y en M.",
           STEP_COLORS[0])
    chain = [
        ("Código Departamento (DIVIPOLA)", "Nombre original"),
        ("código departamento", "Minúsculas y sin paréntesis"),
        ("codigo departamento", "Sin tildes ni ñ"),
        ("codigo_departamento", "Espacios → guion bajo"),
        ("cod_departamento", "Prefijo cod_ para códigos"),
    ]
    x0, y0 = 100, 360
    for i, (s, why) in enumerate(chain):
        a = prog(t, 1.0 + i * 1.0, 0.5)
        if a <= 0:
            continue
        y = y0 + i * 104 + (1 - a) * 20
        last = i == len(chain) - 1
        fill = OK_SOFT if last else SURFACE
        out = OK if last else BORDER2
        rrect(d, (x0, y, x0 + 560, y + 70), 14, fill=fill, outline=out, width=3 if last else 2, a=a)
        text(d, (x0 + 24, y + 35), s, font("mb" if last else "m", 27), OK if last else TEXT, a, anchor="lm")
        text(d, (x0 + 590, y + 35), why, font("r", 26), TEXT2, a, anchor="lm")
        if i > 0:
            ax = x0 + 40
            d.line((ax, y - 30, ax, y - 4), fill=rgba(TEXT3, a), width=3)
            d.polygon([(ax - 8, y - 12), (ax + 8, y - 12), (ax, y - 2)], fill=rgba(TEXT3, a))
    # Tabla antes → después
    rx = 1130
    a = prog(t, 6.0, 0.6)
    text(d, (rx, 375), "ANTES", font("sb", 22), TEXT3, a)
    text(d, (rx + 420, 375), "DESPUÉS", font("sb", 22), OK, a)
    pairs = [("Código Departamento (DIVIPOLA)", "cod_departamento"), ("DEPARTAMENTOS", "departamento"),
             ("2015 … 2025pr", "(se despivotan: paso 2)")]
    for i, (o, n) in enumerate(pairs):
        ap = prog(t, 6.3 + i * 0.4, 0.5)
        y = 440 + i * 66
        text(d, (rx, y), o, font("r", 24), TEXT, ap, anchor="lm")
        text(d, (rx + 382, y), "→", font("b", 26), TEXT3, ap, anchor="lm")
        text(d, (rx + 420, y), n, font("mb", 25) if i < 2 else font("r", 23), OK if i < 2 else TEXT3, ap,
             anchor="lm")
    pc = prog(t, 7.6, 0.4)
    if pc > 0:
        code_panel(d, (1110, 640, 1820, 880), [
            "Table.RenameColumns(Origen, {",
            ' {"Código Departamento (DIVIPOLA)",',
            '   "cod_departamento"},',
            ' {"DEPARTAMENTOS", "departamento"}})',
        ], clamp01((t - 7.8) / 2.0), pc, size=23)


def clamp01(x):
    return max(0.0, min(1.0, x))


YEARS = [("2015", "115446.3"), ("2016", "126021.6"), ("2017", "132368.6"), ("2024p", "252869.1"),
         ("2025pr", "277082.3")]


def scene_unpivot(img, d, t):
    d.rectangle((0, 0, W, H), fill=BG)
    top_bar(d, 1)
    header(d, t, "PASO 2 DE 4", "Despivotar la tabla ancha",
           "Los años pasan de ser columnas a ser valores de una columna: una fila por departamento y año.",
           STEP_COLORS[1])
    # Tabla ancha
    ww = [230, 200, 140, 140, 140, 80, 140, 140]
    wh = ["cod_departamento", "departamento", "2015", "2016", "2017", "…", "2024p", "2025pr"]
    x0, y0, hh, rh = 100, 350, 56, 56
    a = prog(t, 0.6, 0.5)
    text(d, (x0, y0 - 40), "ANTES · formato ancho (1 fila por departamento)", font("sb", 22), TEXT3, a)
    xs = table_frame(d, x0, y0, ww, 1, hh, rh, a)
    fly = [1.8 + k * 0.75 for k in range(5)]
    yidx = {"2015": 0, "2016": 1, "2017": 2, "2024p": 3, "2025pr": 4}
    for j, h_ in enumerate(wh):
        k = yidx.get(h_)
        gone = prog(t, fly[k], 0.7) if k is not None else 0
        if k is not None:
            d.rectangle((xs[j] + 2, y0 + 2, xs[j] + ww[j] - 2, y0 + hh), fill=rgba(OK, a * 0.0))
        cell(d, xs[j], y0, ww[j], hh, h_, font("sb", 21), SURFACE, a * (1 - 0.6 * gone),
             align="l" if j < 2 else ("c" if h_ == "…" else "r"))
        v = {0: "05", 1: "Antioquia", 5: "…"}.get(j)
        if v is None:
            v = YEARS[k][1]
        cell(d, xs[j], y0 + hh, ww[j], rh, v, font("m", 22), TEXT3 if v == "…" else TEXT,
             a * (1 - 0.6 * gone), align="l" if j < 2 else ("c" if v == "…" else "r"))
    # Tabla larga
    lw = [230, 200, 140, 200]
    lh = ["cod_departamento", "departamento", "anio", "pib_corriente"]
    lx, ly, lrh = 100, 560, 52
    al = prog(t, 1.2, 0.5)
    text(d, (lx, ly - 40), "DESPUÉS · formato largo (1 fila por departamento y año)", font("sb", 22), OK, al)
    lxs = table_frame(d, lx, ly, lw, 5, hh, lrh, al)
    for j, h_ in enumerate(lh):
        hl = j >= 2
        if hl and al > 0:
            d.rectangle((lxs[j] + 2, ly + 2, lxs[j] + lw[j] - 2, ly + hh), fill=rgba(OK, al))
        cell(d, lxs[j], ly, lw[j], hh, h_, font("sb", 21), SURFACE, al, align="l" if j < 2 else "r")
    f = font("m", 22)
    for k, (yr, val) in enumerate(YEARS):
        p = ease(clamp01((t - fly[k]) / 0.7))
        if p <= 0:
            continue
        ry = ly + hh + k * lrh
        cell(d, lxs[0], ry, lw[0], lrh, "05", f, TEXT, p)
        cell(d, lxs[1], ry, lw[1], lrh, "Antioquia", f, TEXT, p)
        j = wh.index(yr)
        # año: del encabezado a la columna anio
        sx, sy = xs[j] + ww[j] - 18, y0 + hh / 2
        ex, ey = lxs[2] + lw[2] - 18, ry + lrh / 2
        text(d, (sx + (ex - sx) * p, sy + (ey - sy) * p), yr, font("mb", 22), OK if p < 1 else TEXT, 1,
             anchor="rm")
        sx, sy = xs[j] + ww[j] - 18, y0 + hh + rh / 2
        ex, ey = lxs[3] + lw[3] - 18, ry + lrh / 2
        text(d, (sx + (ex - sx) * p, sy + (ey - sy) * p), val, f, TEXT, 1, anchor="rm")
    # Contador y código
    ac = prog(t, 6.0, 0.6)
    if ac > 0:
        cx0 = 1000
        rrect(d, (cx0, 560, 1820, 730), 16, fill=SURFACE, outline=BORDER, width=2, a=ac)
        text(d, (cx0 + 36, 590), "33 departamentos × 11 años", font("sb", 30), TEXT2, ac)
        n = int(363 * prog(t, 6.2, 1.2))
        text(d, (cx0 + 36, 635), f"= {n} filas", font("b", 56), OK, ac)
        text(d, (cx0 + 470, 648), "en fact_pib_departamental", font("r", 24), TEXT3, ac)
    pc = prog(t, 7.4, 0.4)
    if pc > 0:
        code_panel(d, (1000, 750, 1820, 950), [
            "Table.UnpivotOtherColumns(",
            "  Renombradas,",
            '  {"cod_departamento", "departamento"},',
            '  "anio", "pib_corriente")',
        ], clamp01((t - 7.6) / 2.0), pc, size=24)
    an = prog(t, 9.6, 0.6)
    if an > 0:
        paragraph(d, 100, 960, "«Despivotar otras columnas» conserva los identificadores: si el DANE agrega 2026, "
                  "entra sin tocar la consulta. Después, departamento pasa a dim_departamento.",
                  font("r", 25), TEXT2, 1720, an)


ROWS_F = [("2015", "definitiva", "2015-12-31"), ("2016", "definitiva", "2016-12-31"),
          ("2023", "definitiva", "2023-12-31"), ("2024p", "provisional", "2024-12-31"),
          ("2025pr", "preliminar", "2025-12-31")]


def scene_dates(img, d, t):
    d.rectangle((0, 0, W, H), fill=BG)
    top_bar(d, 2)
    header(d, t, "PASO 3 DE 4", "Llevar fechas al último día del período",
           "El sufijo se guarda aparte en estado_cifra y cada año se convierte en su 31 de diciembre.",
           ACCENT_INK)
    w = [190, 230, 240]
    hdr = ["anio (texto)", "estado_cifra", "fecha"]
    x0, y0, hh, rh = 100, 360, 60, 62
    a = prog(t, 0.6, 0.5)
    xs = table_frame(d, x0, y0, w, len(ROWS_F), hh, rh, a)
    for j, h_ in enumerate(hdr):
        aj = a if j == 0 else prog(t, 1.4 + (j - 1) * 2.0, 0.5)
        if j > 0 and aj > 0:
            d.rectangle((xs[j] + 2, y0 + 2, xs[j] + w[j] - 2, y0 + hh), fill=rgba(ACCENT_INK if j == 1 else OK, aj))
        cell(d, xs[j], y0, w[j], hh, h_, font("sb", 22), SURFACE, max(aj, 0.35 * a))
    for r, (yr, est, fe) in enumerate(ROWS_F):
        y = y0 + hh + r * rh
        ar = prog(t, 0.8 + r * 0.15, 0.4)
        f = font("m", 24)
        suf = yr[4:]
        cell(d, xs[0], y, w[0], rh, yr[:4], f, TEXT, ar)
        if suf:
            hs = prog(t, 1.6 + r * 0.2, 0.4)
            sx = xs[0] + 18 + tw(yr[:4], f)
            text(d, (sx, y + rh / 2), suf, font("mb", 24), ACCENT_INK if hs > 0 else TEXT, ar, anchor="lm")
            if hs > 0:
                rrect(d, (sx - 4, y + 14, sx + tw(suf, font("mb", 24)) + 4, y + rh - 14), 6, outline=ACCENT, width=2,
                      a=hs)
        ae = prog(t, 1.8 + r * 0.3, 0.4)
        col = {"definitiva": TEXT2, "provisional": ACCENT_INK, "preliminar": BAD}[est]
        cell(d, xs[1], y, w[1], rh, est, font("sb", 24), col, ae)
        af = prog(t, 3.6 + r * 0.3, 0.4)
        cell(d, xs[2], y, w[2], rh, fe, font("mb", 24), OK, af)
    # Regla por frecuencia
    ac = prog(t, 5.6, 0.6)
    if ac > 0:
        cx0, cy0 = 860, 360
        rrect(d, (cx0, cy0, 1820, cy0 + 400), 16, fill=SURFACE, outline=BORDER, width=2, a=ac)
        text(d, (cx0 + 36, cy0 + 30), "Una sola regla para cualquier frecuencia", font("b", 30), TEXT, ac)
        rules = [("Anual", "2024", "2024-12-31", "Date.EndOfYear"),
                 ("Trimestral", "2026-T2", "2026-06-30", "Date.EndOfQuarter"),
                 ("Mensual", "2026-09", "2026-09-30", "Date.EndOfMonth")]
        for i, (fr, src, dst, fn) in enumerate(rules):
            ar = prog(t, 6.0 + i * 0.5, 0.5)
            y = cy0 + 100 + i * 82
            text(d, (cx0 + 36, y + 20), fr, font("sb", 27), TEXT2, ar, anchor="lm")
            text(d, (cx0 + 220, y + 20), src, font("m", 27), TEXT, ar, anchor="lm")
            text(d, (cx0 + 370, y + 20), "→", font("b", 28), TEXT3, ar, anchor="lm")
            rrect(d, (cx0 + 415, y - 2, cx0 + 600, y + 42), 10, fill=OK_SOFT, a=ar)
            text(d, (cx0 + 507, y + 20), dst, font("mb", 25), OK, ar, anchor="mm")
            text(d, (cx0 + 630, y + 20), fn, font("m", 22), TEXT3, ar, anchor="lm")
        paragraph(d, cx0 + 36, cy0 + 345,
                  "Así la tabla de hechos se relaciona sin huecos con dim_calendario.", font("r", 24), TEXT2, 880,
                  prog(t, 7.6, 0.6))
    pc = prog(t, 8.2, 0.4)
    if pc > 0:
        code_panel(d, (100, 800, 1820, 1010), [
            'estado_cifra = if Text.EndsWith([anio], "pr") then "preliminar"',
            '               else if Text.EndsWith([anio], "p") then "provisional" else "definitiva"',
            'fecha = Date.EndOfYear(#date(Number.From(Text.Start([anio], 4)), 1, 1))',
        ], clamp01((t - 8.4) / 2.4), pc, title="Columnas personalizadas (M)", size=25)


FINAL = [("2015-12-31", "05", "115446.3", "definitiva"), ("2016-12-31", "05", "126021.6", "definitiva"),
         ("2024-12-31", "05", "252869.1", "provisional"), ("2025-12-31", "05", "277082.3", "preliminar")]


def scene_types(img, d, t):
    d.rectangle((0, 0, W, H), fill=BG)
    top_bar(d, 3)
    header(d, t, "PASO 4 DE 4", "Tipar columnas",
           "Cada columna recibe su tipo: así DAX suma números, filtra fechas y relaciona códigos.", INFO)
    w = [250, 270, 260, 240]
    hdr = ["fecha", "cod_departamento", "pib_corriente", "estado_cifra"]
    kinds = ["Fecha", "Texto", "Decimal", "Texto"]
    x0, y0, hh, rh = 100, 370, 66, 62
    a = prog(t, 0.6, 0.5)
    xs = table_frame(d, x0, y0, w, len(FINAL), hh, rh, a)
    tstart = [1.6, 2.6, 3.6, 4.6]
    for j, h_ in enumerate(hdr):
        p = prog(t, tstart[j], 0.4)
        type_badge(d, xs[j] + 14, y0 + 19, kinds[j] if p > 0.5 else "ABC", a)
        cell(d, xs[j] + 58, y0, w[j] - 58, hh, h_, font("sb", 22), SURFACE, a, pad=10)
        for r, row in enumerate(FINAL):
            y = y0 + hh + r * rh
            v = row[j]
            f = font("m", 24)
            if j == 0 and p > 0.5:
                v = v[8:10] + "/" + v[5:7] + "/" + v[:4]
            if j == 2 and p > 0.5:
                cell(d, xs[j], y, w[j], rh, es_num(v), f, INFO, a, align="r")
                continue
            col = TEXT if p <= 0.5 else (OK if j == 0 else TEXT)
            cell(d, xs[j], y, w[j], rh, v, f, col, a)
        if 0 < p < 1:
            rrect(d, (xs[j] + 3, y0 + 3, xs[j] + w[j] - 3, y0 + hh + len(FINAL) * rh - 3), 8,
                  outline=ACCENT, width=4, a=1 - abs(p - 0.5) * 2)
    # Aviso sobre el código con cero a la izquierda
    aw = prog(t, 5.8, 0.6)
    if aw > 0:
        bx0, by0 = 1180, 370
        rrect(d, (bx0, by0, 1820, by0 + 250), 16, fill=BAD_SOFT, outline=BAD, width=2, a=aw)
        text(d, (bx0 + 30, by0 + 28), "¡Cuidado con los códigos!", font("b", 30), BAD, aw)
        text(d, (bx0 + 30, by0 + 90), "05", font("mb", 44), TEXT, aw)
        text(d, (bx0 + 110, by0 + 92), "→", font("b", 40), TEXT3, aw)
        text(d, (bx0 + 170, by0 + 90), "5", font("mb", 44), BAD, aw)
        d.line((bx0 + 160, by0 + 150, bx0 + 210, by0 + 100), fill=rgba(BAD, aw), width=4)
        paragraph(d, bx0 + 250, by0 + 88, "Como número pierde el cero y rompe la relación con dim_departamento.",
                  font("r", 23), TEXT, 360, aw)
        text(d, (bx0 + 30, by0 + 196), "Los códigos DIVIPOLA se tipan como Texto.", font("sb", 24), TEXT, aw)
    pc = prog(t, 6.8, 0.4)
    if pc > 0:
        code_panel(d, (100, 740, 1820, 950), [
            "Table.TransformColumnTypes(ConFecha, {",
            '  {"fecha", type date}, {"cod_departamento", type text},',
            '  {"pib_corriente", type number}, {"estado_cifra", type text}}, "en-US")',
        ], clamp01((t - 7.0) / 2.2), pc, size=25)
    an = prog(t, 9.4, 0.5)
    text(d, (100, 980), "«en-US» lee el punto decimal del archivo; Power BI lo muestra luego con la "
         "configuración regional del informe.", font("r", 22), TEXT2, an)


def scene_result(img, d, t):
    d.rectangle((0, 0, W, H), fill=BG)
    text(d, (W / 2, 120), "Resultado: una tabla de hechos lista para DAX", font("b", 56), TEXT, prog(t, 0.1),
         anchor="mm")
    cards = [
        ("ARCHIVO CRUDO", "34 × 13", "filas × columnas",
         ["Formato ancho: un año por columna", "Nombres largos con espacios", "Sufijos p / pr en los años",
          "Todo como texto"], TEXT3, BAD_SOFT),
        ("fact_pib_departamental", "363 × 4", "filas × columnas",
         ["Formato largo: departamento y año", "Columnas en snake_case", "Fecha al 31 de diciembre + estado_cifra",
          "Tipos: Fecha, Texto y Decimal"], OK, OK_SOFT),
    ]
    for i, (ttl, big, small, items, col, soft) in enumerate(cards):
        a = prog(t, 0.6 + i * 1.6, 0.7)
        x0 = 150 + i * 900
        y0 = 220 + (1 - a) * 30
        shadow(d, (x0, y0, x0 + 720, y0 + 640), 22, a)
        rrect(d, (x0, y0, x0 + 720, y0 + 640), 22, fill=SURFACE, outline=BORDER, width=2, a=a)
        rrect(d, (x0, y0, x0 + 720, y0 + 12), 6, fill=col, a=a)
        text(d, (x0 + 50, y0 + 50), ttl, font("mb" if i else "sb", 28), col if i else TEXT2, a)
        text(d, (x0 + 50, y0 + 100), big, font("b", 96), TEXT, a)
        text(d, (x0 + 50, y0 + 225), small, font("r", 26), TEXT3, a)
        for k, it in enumerate(items):
            ak = prog(t, 1.2 + i * 1.6 + k * 0.3, 0.4)
            y = y0 + 300 + k * 78
            if i:
                check(d, x0 + 72, y + 24, 22, OK, ak, prog(t, 1.4 + i * 1.6 + k * 0.3, 0.4))
            else:
                d.ellipse((x0 + 50, y + 2, x0 + 94, y + 46), fill=rgba(BAD_SOFT, ak), outline=rgba(BAD, ak), width=2)
                text(d, (x0 + 72, y + 24), "×", font("b", 30), BAD, ak, anchor="mm")
            text(d, (x0 + 116, y + 24), it, font("sb", 28), TEXT, ak, anchor="lm")
    aa = prog(t, 2.0, 0.6)
    if aa > 0:
        cx = W / 2
        d.ellipse((cx - 50, 490, cx + 50, 590), fill=rgba(PRIMARY, aa))
        d.line((cx - 22, 540, cx + 18, 540), fill=rgba(SURFACE, aa), width=8)
        d.polygon([(cx + 8, 520), (cx + 30, 540), (cx + 8, 560)], fill=rgba(SURFACE, aa))
    text(d, (W / 2, 950), "Renombrar · Despivotar · Fin de período · Tipar",
         font("sb", 34), PRIMARY, prog(t, 6.0, 0.6), anchor="mm")


def scene_close(img, d, t):
    gradient(d)
    text(d, (W / 2, 400), "Un dataset limpio se modela una vez", font("b", 72), SURFACE, prog(t, 0.2, 0.8),
         anchor="mm")
    text(d, (W / 2, 490), "y se reutiliza en cada informe.", font("b", 72), ACCENT, prog(t, 0.6, 0.8),
         anchor="mm")
    text(d, (W / 2, 590), "Cada paso queda registrado en Power Query: se repite con un clic al actualizar.",
         font("r", 34), (200, 218, 240), prog(t, 1.4, 0.8), anchor="mm")
    al = prog(t, 2.2, 0.8)
    if al > 0:
        rrect(d, (W / 2 - 220, 700, W / 2 + 220, 880), 20, fill=SURFACE, a=al)
        lg = LOGOS["uifce"]
        paste_logo(img, "uifce", W / 2 - lg.width / 2, 790 - lg.height / 2, al)


SCENES = [
    (scene_intro, 6.0),
    (scene_diag, 10.5),
    (scene_snake, 11.5),
    (scene_unpivot, 13.0),
    (scene_dates, 12.5),
    (scene_types, 12.0),
    (scene_result, 8.5),
    (scene_close, 6.0),
]

if __name__ == "__main__":
    render_video(SCENES, OUT)
