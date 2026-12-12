"""Genera el video «Construir el modelo estrella» (1920x1080, 30 fps, MP4).

Caso: modelo de la Guía de modelado de datos y DAX (finanzas públicas
departamentales). fact_finanzas_publicas (432 filas) se relaciona 1:* con
dim_calendario, dim_departamento y dim_rubro. Las cifras del filtro salen de
«Guía de modelado de datos y DAX/valores_control.txt».

Uso:  python tools/video_modelo_estrella.py [--preview]
"""
import os

from video_consulta_fuente import (
    ACCENT, ACCENT_INK, ACCENT_SOFT, BAD, BG, BG2, BORDER, BORDER2, CODE_BG, CODE_TEXT,
    INFO, INFO_SOFT, OK, OK_SOFT, PRIMARY, PRIMARY2, PRIMARY_SOFT, ROOT, SURFACE, TEXT,
    TEXT2, TEXT3, W, H, LOGOS, check, ease, font, paragraph, paste_logo, prog,
    render_video, rgba, rrect, shadow, text, tw,
)

OUT = os.path.join(ROOT, "Videos", "Modelo_estrella.mp4")
BAD_SOFT = (251, 231, 227)
DIM = OK
FACT = PRIMARY
STEPS = ["Hechos", "Dimensiones", "Relaciones", "Filtro"]


def clamp01(x):
    return max(0.0, min(1.0, x))


def lerp(a, b, p):
    return a + (b - a) * p


# ------------------------------------------------------------------ piezas
def gradient(d):
    for y in range(H):
        k = y / H
        d.line((0, y, W, y), fill=tuple(int(PRIMARY[i] * (1 - k) + (10, 34, 62)[i] * k) for i in range(3)))


def top_bar(d, active):
    rrect(d, (0, 0, W, 86), 0, fill=SURFACE)
    d.line((0, 86, W, 86), fill=BORDER, width=2)
    text(d, (70, 43), "Modelo estrella", font("b", 26), PRIMARY, anchor="lm")
    text(d, (70 + tw("Modelo estrella", font("b", 26)) + 16, 44),
         "·  Finanzas públicas departamentales", font("r", 22), TEXT3, anchor="lm")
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


def side_panel(d, t, badge, title, bullets, color, x=1360, w=470, y=130, bstart=1.0):
    a = prog(t, 0.1)
    f = font("b", 22)
    rrect(d, (x, y, x + tw(badge, f) + 36, y + 42), 21, fill=color, a=a)
    text(d, (x + 18, y + 21), badge, f, SURFACE, a, anchor="lm")
    yy = paragraph(d, x, y + 66, title, font("b", 46), TEXT, w, prog(t, 0.3), lh=1.12) + 22
    for i, b in enumerate(bullets):
        ab = prog(t, bstart + i * 0.8)
        if ab <= 0:
            continue
        d.ellipse((x, yy + 11, x + 13, yy + 24), fill=rgba(color, ab))
        yy = paragraph(d, x + 28, yy, b, font("r", 27), TEXT2, w - 28, ab, lh=1.28) + 18
    return yy


def tag(d, x, y, s, col, soft, a):
    f = font("mb", 16)
    wv = tw(s, f) + 14
    rrect(d, (x, y, x + wv, y + 24), 6, fill=soft, outline=col, width=1, a=a)
    text(d, (x + wv / 2, y + 12), s, f, col, a, anchor="mm")
    return wv


TAG_STYLE = {"PK": (ACCENT_INK, ACCENT_SOFT), "FK": (PRIMARY2, PRIMARY_SOFT), "Σ": (INFO, INFO_SOFT)}
HEAD_H, ROW_H = 56, 44


def entity(d, box, name, cols, color, a=1.0, hl=None, sub=None):
    """Tarjeta de tabla. cols = [(columna, etiqueta)]; hl = {índice: alfa} resalta filas."""
    x, y, w = box
    h = HEAD_H + len(cols) * ROW_H
    if a <= 0:
        return h
    shadow(d, (x, y, x + w, y + h), 14, a)
    rrect(d, (x, y, x + w, y + h), 14, fill=SURFACE, outline=BORDER, width=2, a=a)
    rrect(d, (x, y, x + w, y + HEAD_H), 14, fill=color, a=a)
    d.rectangle((x, y + HEAD_H - 14, x + w, y + HEAD_H), fill=rgba(color, a))
    text(d, (x + 20, y + HEAD_H / 2), name, font("mb", 23), SURFACE, a, anchor="lm")
    if sub:
        text(d, (x + w - 18, y + HEAD_H / 2), sub, font("r", 19), (210, 225, 240), a, anchor="rm")
    for i, (c, tg) in enumerate(cols):
        ry = y + HEAD_H + i * ROW_H
        if hl and hl.get(i, 0) > 0:
            d.rectangle((x + 2, ry, x + w - 2, ry + ROW_H), fill=rgba(ACCENT_SOFT, hl[i] * a))
            d.rectangle((x + 2, ry, x + 7, ry + ROW_H), fill=rgba(ACCENT, hl[i] * a))
        if i:
            d.line((x + 14, ry, x + w - 14, ry), fill=rgba(BORDER, a), width=1)
        text(d, (x + 20, ry + ROW_H / 2), c, font("m", 21), TEXT, a, anchor="lm")
        if tg:
            col, soft = TAG_STYLE[tg]
            f = font("mb", 16)
            tag(d, x + w - 20 - (tw(tg, f) + 14), ry + 10, tg, col, soft, a)
    return h


# Geometría del diagrama estrella
CAL_BOX = (470, 112, 420)
FACT_BOX = (470, 500, 420)
DEP_BOX = (40, 800, 400)
RUB_BOX = (900, 800, 400)
CAL_COLS = [("fecha", "PK"), ("anio", ""), ("mes_nombre", ""), ("trimestre", ""), ("dia_semana", "")]
FACT_COLS = [("fecha", "FK"), ("cod_departamento", "FK"), ("cod_rubro", "FK"), ("valor_millones_cop", "Σ")]
DEP_COLS = [("cod_departamento", "PK"), ("departamento", ""), ("region", "")]
RUB_COLS = [("cod_rubro", "PK"), ("rubro", ""), ("tipo_rubro", "")]


def row_y(box, i):
    return box[1] + HEAD_H + i * ROW_H + ROW_H / 2


CAL_BOTTOM = CAL_BOX[1] + HEAD_H + len(CAL_COLS) * ROW_H
LINES = {  # del lado 1 (dimensión) al lado * (hechos)
    "cal": [(680, CAL_BOTTOM), (680, FACT_BOX[1])],
    "dep": [(240, DEP_BOX[1]), (240, row_y(FACT_BOX, 1)), (FACT_BOX[0], row_y(FACT_BOX, 1))],
    "rub": [(1100, RUB_BOX[1]), (1100, row_y(FACT_BOX, 2)), (FACT_BOX[0] + FACT_BOX[2], row_y(FACT_BOX, 2))],
}


def poly_len(pts):
    return sum(((pts[i + 1][0] - pts[i][0]) ** 2 + (pts[i + 1][1] - pts[i][1]) ** 2) ** 0.5
               for i in range(len(pts) - 1))


def point_at(pts, p):
    target = poly_len(pts) * clamp01(p)
    for i in range(len(pts) - 1):
        (x0, y0), (x1, y1) = pts[i], pts[i + 1]
        seg = ((x1 - x0) ** 2 + (y1 - y0) ** 2) ** 0.5
        if target <= seg or i == len(pts) - 2:
            k = target / seg if seg else 0
            return (x0 + (x1 - x0) * k, y0 + (y1 - y0) * k), i
        target -= seg
    return pts[-1], len(pts) - 2


def draw_rel(d, key, p, a=1.0, label_a=0.0, color=TEXT2):
    pts = LINES[key]
    if p <= 0:
        return
    end, idx = point_at(pts, p)
    path = pts[:idx + 1] + [end]
    d.line(path, fill=rgba(color, a), width=4, joint="curve")
    # extremo 1 en la dimensión
    x0, y0 = pts[0]
    d.ellipse((x0 - 7, y0 - 7, x0 + 7, y0 + 7), fill=rgba(color, a))
    if p >= 1:
        # flecha (dirección del filtro) y extremo *
        (xa, ya), (xb, yb) = pts[-2], pts[-1]
        dx, dy = xb - xa, yb - ya
        n = (dx * dx + dy * dy) ** 0.5
        ux, uy = dx / n, dy / n
        tipx, tipy = xb - ux * 4, yb - uy * 4
        d.polygon([(tipx, tipy), (tipx - ux * 22 - uy * 12, tipy - uy * 22 + ux * 12),
                   (tipx - ux * 22 + uy * 12, tipy - uy * 22 - ux * 12)], fill=rgba(color, a))
    if label_a > 0:
        f = font("b", 26)
        # «1» junto a la dimensión, «*» junto a los hechos
        lx, ly = pts[0]
        ex, ey = pts[-1]
        if key == "cal":
            text(d, (lx + 18, ly + 16), "1", f, ACCENT_INK, label_a, anchor="lm")
            text(d, (ex + 18, ey - 20), "*", f, PRIMARY2, label_a, anchor="lm")
        elif key == "dep":
            text(d, (lx + 16, ly - 24), "1", f, ACCENT_INK, label_a, anchor="lm")
            text(d, (ex - 30, ey - 24), "*", f, PRIMARY2, label_a, anchor="lm")
        else:
            text(d, (lx - 30, ly - 24), "1", f, ACCENT_INK, label_a, anchor="lm")
            text(d, (ex + 16, ey - 24), "*", f, PRIMARY2, label_a, anchor="lm")
        mx, my = point_at(pts, 0.5)[0]
        fs = font("mb", 18)
        s = "1:*"
        wv = tw(s, fs) + 20
        rrect(d, (mx - wv / 2, my - 15, mx + wv / 2, my + 15), 15, fill=SURFACE, outline=color, width=2,
              a=label_a)
        text(d, (mx, my), s, fs, color, label_a, anchor="mm")


def draw_star(d, a_fact=1.0, a_cal=1.0, a_dep=1.0, a_rub=1.0, hl=None, off=None):
    hl = hl or {}
    off = off or {}
    def b(box, k):
        dx, dy = off.get(k, (0, 0))
        return (box[0] + dx, box[1] + dy, box[2])
    entity(d, b(CAL_BOX, "cal"), "dim_calendario", CAL_COLS, DIM, a_cal, hl.get("cal"), "1.096 filas")
    entity(d, b(DEP_BOX, "dep"), "dim_departamento", DEP_COLS, DIM, a_dep, hl.get("dep"), "3 filas")
    entity(d, b(RUB_BOX, "rub"), "dim_rubro", RUB_COLS, DIM, a_rub, hl.get("rub"), "4 filas")
    entity(d, b(FACT_BOX, "fact"), "fact_finanzas_publicas", FACT_COLS, FACT, a_fact, hl.get("fact"), "432 filas")


# ------------------------------------------------------------------ escenas
def scene_intro(img, d, t):
    gradient(d)
    a = prog(t, 0.2, 0.8)
    text(d, (140, 330 - (1 - a) * 30), "MODELADO DE DATOS · POWER BI", font("sb", 26), ACCENT, a)
    a = prog(t, 0.5, 0.8)
    text(d, (136, 380 - (1 - a) * 30), "Construir el", font("b", 96), SURFACE, a)
    text(d, (136, 490 - (1 - a) * 30), "modelo estrella", font("b", 96), SURFACE, a)
    d.rectangle((140, 630, 140 + 220 * prog(t, 1.2, 0.8), 638), fill=ACCENT)
    items = ["Tabla de hechos", "Dimensiones", "Relaciones 1:*", "Dirección del filtro"]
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
    text(d, (140, 800), "Caso: Guía de modelado · finanzas públicas de Antioquia, Bogotá D.C. y Valle del Cauca",
         font("r", 30), (190, 210, 235), prog(t, 2.6, 0.8))
    au = prog(t, 0.8, 1.0)
    paste_logo(img, "uifcito", 1400 + (1 - au) * 120, 330, au)


TABLES = [
    ("fact_finanzas_publicas", "432 filas", "Qué pasó y cuánto: un valor por mes, departamento y rubro.", FACT, 0),
    ("dim_calendario", "1.096 filas", "Cuándo: un día por fila, con año, mes y trimestre.", DIM, 1),
    ("dim_departamento", "3 filas", "Dónde: código, nombre y región.", DIM, 1),
    ("dim_rubro", "4 filas", "Qué concepto: rubro y si es ingreso o gasto.", DIM, 1),
]


def scene_concept(img, d, t):
    d.rectangle((0, 0, W, H), fill=BG)
    text(d, (W / 2, 140), "Dos tipos de tabla", font("b", 60), TEXT, prog(t, 0.1), anchor="mm")
    text(d, (W / 2, 210), "Los hechos guardan números; las dimensiones dan el contexto para filtrarlos.",
         font("r", 30), TEXT2, prog(t, 0.4), anchor="mm")
    sort = ease(clamp01((t - 4.2) / 1.2))
    ah = prog(t, 4.8, 0.6)
    # Columnas destino
    for k, (lab, sub, col, x0) in enumerate([("HECHOS", "Números que se suman · muchas filas", FACT, 120),
                                              ("DIMENSIONES", "Contexto: cuándo, dónde, qué · clave única", DIM,
                                               980)]):
        rrect(d, (x0, 280, x0 + 820, 1010), 24, fill=BG2, outline=col, width=3, a=ah * 0.9)
        text(d, (x0 + 40, 316), lab, font("b", 34), col, ah)
        text(d, (x0 + 40, 362), sub, font("r", 26), TEXT2, ah)
    dim_i = 0
    for i, (name, rows, desc, col, kind) in enumerate(TABLES):
        ac = prog(t, 0.9 + i * 0.6, 0.6)
        if ac <= 0:
            continue
        sx, sy = 120 + (i % 2) * 860, 300 + (i // 2) * 330
        if kind == 0:
            tx, ty = 160, 430
        else:
            tx, ty = 1020, 430 + dim_i * 190
            dim_i += 1
        x, y = lerp(sx, tx, sort), lerp(sy, ty, sort) + (1 - ac) * 40
        w_, h_ = 740, 160 if kind else 200
        h_ = lerp(260, h_, sort)
        shadow(d, (x, y, x + w_, y + h_), 18, ac)
        rrect(d, (x, y, x + w_, y + h_), 18, fill=SURFACE, outline=BORDER, width=2, a=ac)
        d.rounded_rectangle((x, y, x + 10, y + h_), 4, fill=rgba(col, ac))
        text(d, (x + 40, y + 30), name, font("mb", 30), col, ac)
        text(d, (x + w_ - 30, y + 36), rows, font("sb", 24), TEXT3, ac, anchor="ra")
        paragraph(d, x + 40, y + 84, desc, font("r", 26), TEXT2, w_ - 80, ac)
    ab = prog(t, 6.2, 0.6)
    if ab > 0:
        items = ["Muchas filas, pocas columnas", "Columnas de clave (FK) y de valor (Σ)", "Crece con cada período"]
        for j, it in enumerate(items):
            aj = prog(t, 6.2 + j * 0.4, 0.5)
            check(d, 192, 700 + j * 72, 18, FACT, aj, prog(t, 6.4 + j * 0.4, 0.4))
            text(d, (226, 700 + j * 72), it, font("sb", 28), TEXT, aj, anchor="lm")


SAMPLE = [("2023-01-01", "05", "R01", "4.000"), ("2023-01-01", "05", "R02", "3.000"),
          ("2023-01-01", "05", "R03", "3.000"), ("2023-01-01", "05", "R04", "2.310"),
          ("2023-01-01", "11", "R01", "6.400"), ("2023-01-01", "11", "R02", "4.800")]


def scene_fact(img, d, t):
    d.rectangle((0, 0, W, H), fill=BG)
    top_bar(d, 0)
    a = prog(t, 0.1)
    f = font("b", 22)
    rrect(d, (100, 128, 100 + tw("PASO 1 DE 4", f) + 36, 170), 21, fill=FACT, a=a)
    text(d, (118, 149), "PASO 1 DE 4", f, SURFACE, a, anchor="lm")
    text(d, (100, 188), "Identificar la tabla de hechos y su grano", font("b", 54), TEXT, prog(t, 0.3))
    text(d, (100, 262), "El grano dice qué representa una fila: aquí, un valor por mes, departamento y rubro.",
         font("r", 28), TEXT2, prog(t, 0.6))
    w = [250, 290, 200, 300]
    hdr = ["fecha", "cod_departamento", "cod_rubro", "valor_millones_cop"]
    tags = ["FK", "FK", "FK", "Σ"]
    x0, y0, hh, rh = 100, 350, 64, 54
    at = prog(t, 0.8, 0.6)
    wt = sum(w)
    shadow(d, (x0, y0, x0 + wt, y0 + hh + len(SAMPLE) * rh), 12, at)
    rrect(d, (x0, y0, x0 + wt, y0 + hh + len(SAMPLE) * rh), 12, fill=SURFACE, outline=BORDER, width=2, a=at)
    rrect(d, (x0, y0, x0 + wt, y0 + hh), 12, fill=FACT, a=at)
    d.rectangle((x0, y0 + hh - 12, x0 + wt, y0 + hh), fill=rgba(FACT, at))
    xs = [x0 + sum(w[:i]) for i in range(4)]
    for j in range(4):
        ag = prog(t, 2.0 + j * 0.5, 0.4)
        right = j == 3
        text(d, (xs[j] + 18, y0 + hh / 2), hdr[j], font("sb", 22), SURFACE, at, anchor="lm")
        if ag > 0:
            col, soft = TAG_STYLE[tags[j]]
            tw_ = tw(tags[j], font("mb", 16)) + 14
            tag(d, xs[j] + w[j] - tw_ - 14, y0 + 20, tags[j], col, soft, ag)
        for r, row in enumerate(SAMPLE):
            ar = prog(t, 1.0 + r * 0.12, 0.4)
            y = y0 + hh + r * rh
            if r % 2:
                d.rectangle((xs[j] + 1, y, xs[j] + w[j] - 1, y + rh), fill=rgba(BG, ar))
            if right:
                text(d, (xs[j] + w[j] - 20, y + rh / 2), row[j], font("m", 23), TEXT, ar, anchor="rm")
            else:
                text(d, (xs[j] + 18, y + rh / 2), row[j], font("m", 23), TEXT, ar, anchor="lm")
    text(d, (x0, y0 + hh + len(SAMPLE) * rh + 30), "… 432 filas en total", font("r", 24), TEXT3, at)
    # Leyenda de columnas
    leg = [("FK", "Clave foránea: apunta a una dimensión"), ("Σ", "Valor numérico que se agrega")]
    for i, (tg, s) in enumerate(leg):
        al = prog(t, 4.2 + i * 0.4, 0.5)
        col, soft = TAG_STYLE[tg]
        y = 830 + i * 50
        tag(d, x0, y, tg, col, soft, al)
        text(d, (x0 + 60, y + 12), s, font("r", 26), TEXT2, al, anchor="lm")
    # Ecuación del grano
    ag = prog(t, 5.4, 0.7)
    if ag > 0:
        bx = 1220
        shadow(d, (bx, 350, 1820, 760), 18, ag)
        rrect(d, (bx, 350, 1820, 760), 18, fill=SURFACE, outline=BORDER, width=2, a=ag)
        text(d, (bx + 40, 385), "GRANO DE LA TABLA", font("sb", 22), TEXT3, ag)
        parts = [("36", "meses"), ("3", "departamentos"), ("4", "rubros")]
        for i, (n, lab) in enumerate(parts):
            ap = prog(t, 5.8 + i * 0.5, 0.5)
            y = 440 + i * 70
            text(d, (bx + 40, y), ("× " if i else "   ") + n, font("b", 46), FACT, ap)
            text(d, (bx + 200, y + 14), lab, font("r", 30), TEXT2, ap)
        ar = prog(t, 7.4, 0.6)
        d.line((bx + 40, 660, bx + 540, 660), fill=rgba(BORDER2, ar), width=3)
        text(d, (bx + 40, 672), "= 432", font("b", 56), OK, ar)
        text(d, (bx + 250, 692), "filas, ni una más", font("r", 30), TEXT2, ar)
    paragraph(d, 1220, 800, "Si al cruzar con una dimensión aparecen más filas, el grano o las claves están mal.",
              font("r", 26), TEXT2, 600, prog(t, 8.4, 0.6))


def scene_dims(img, d, t):
    d.rectangle((0, 0, W, H), fill=BG)
    top_bar(d, 1)
    side_panel(d, t, "PASO 2 DE 4", "Ubicar las dimensiones alrededor", [
        "Cada dimensión describe un eje de análisis: cuándo, dónde y qué.",
        "Su clave primaria (PK) tiene un valor único por fila.",
        "Los atributos (región, tipo de rubro, mes) son los que se usan para filtrar.",
    ], DIM, bstart=3.0)
    af = prog(t, 0.3, 0.6)
    ac = prog(t, 1.0, 0.7)
    ad = prog(t, 1.6, 0.7)
    ar = prog(t, 2.2, 0.7)
    off = {"cal": (0, -(1 - ac) * 80), "dep": (-(1 - ad) * 120, 0), "rub": ((1 - ar) * 120, 0)}
    pk = prog(t, 4.2, 0.5)
    pulse = 0.6 + 0.4 * abs(((t * 1.5) % 2) - 1)
    hl = {"cal": {0: pk * pulse}, "dep": {0: pk * pulse}, "rub": {0: pk * pulse}}
    draw_star(d, af, ac, ad, ar, hl, off)
    # Muestra de valores únicos
    av = prog(t, 6.0, 0.6)
    if av > 0:
        for (x, y, vals) in [(DEP_BOX[0], DEP_BOX[1] - 52, "05 · 11 · 76"), (RUB_BOX[0], RUB_BOX[1] - 52,
                                                                              "R01 · R02 · R03 · R04")]:
            s = "PK únicas: " + vals
            f = font("sb", 21)
            rrect(d, (x, y, x + tw(s, f) + 30, y + 38), 19, fill=ACCENT_SOFT, outline=ACCENT, width=2, a=av)
            text(d, (x + 15, y + 19), s, f, ACCENT_INK, av, anchor="lm")
        s = "PK: un día por fila, 2023–2025"
        f = font("sb", 21)
        x = CAL_BOX[0] + CAL_BOX[2] + 24
        rrect(d, (x, 140, x + tw(s, f) + 30, 178), 19, fill=ACCENT_SOFT, outline=ACCENT, width=2, a=av)
        text(d, (x + 15, 159), s, f, ACCENT_INK, av, anchor="lm")


def scene_rels(img, d, t):
    d.rectangle((0, 0, W, H), fill=BG)
    top_bar(d, 2)
    side_panel(d, t, "PASO 3 DE 4", "Crear las relaciones", [
        "Uno a varios (1:*): un departamento aparece en muchas filas de hechos.",
        "Se arrastra la PK de la dimensión hasta la FK de los hechos.",
        "Dirección del filtro: única, de la dimensión hacia los hechos.",
        "Claves del mismo tipo en ambos lados: «05» texto con «05» texto.",
    ], PRIMARY2, bstart=1.0)
    starts = {"cal": 1.4, "dep": 3.2, "rub": 5.0}
    hl = {}
    for k, s in starts.items():
        h_ = prog(t, s - 0.4, 0.3) * (1 - prog(t, s + 1.4, 0.5))
        hl[k] = {0: h_}
        hl.setdefault("fact", {})[{"cal": 0, "dep": 1, "rub": 2}[k]] = h_
    draw_star(d, hl=hl)
    for k, s in starts.items():
        p = ease(clamp01((t - s) / 1.0))
        draw_rel(d, k, p, 1, prog(t, s + 1.0, 0.5), PRIMARY2)
    am = prog(t, 7.6, 0.6)
    if am > 0:
        s = "Marcar como tabla de fechas"
        f = font("sb", 21)
        x = CAL_BOX[0] + CAL_BOX[2] + 24
        rrect(d, (x, 140, x + tw(s, f) + 64, 182), 21, fill=OK_SOFT, outline=OK, width=2, a=am)
        check(d, x + 24, 161, 13, OK, am, prog(t, 7.8, 0.4))
        text(d, (x + 46, 161), s, f, OK, am, anchor="lm")


def scene_filter(img, d, t):
    d.rectangle((0, 0, W, H), fill=BG)
    top_bar(d, 3)
    x = 1360
    a = prog(t, 0.1)
    f = font("b", 22)
    rrect(d, (x, 130, x + tw("PASO 4 DE 4", f) + 36, 172), 21, fill=ACCENT_INK, a=a)
    text(d, (x + 18, 151), "PASO 4 DE 4", f, SURFACE, a, anchor="lm")
    paragraph(d, x, 196, "El filtro viaja de la dimensión a los hechos", font("b", 40), TEXT, 470, prog(t, 0.3),
              lh=1.12)
    filters = [("dep", "departamento = Antioquia", 1, 1.4, "144"), ("rub", "tipo_rubro = Ingreso", 2, 3.2, "72"),
               ("cal", "anio = 2025", 1, 5.0, "24")]
    hl = {"fact": {}}
    for k, lab, row, s, _ in filters:
        hl[k] = {row: prog(t, s, 0.4)}
    draw_star(d, hl=hl)
    for k in ("cal", "dep", "rub"):
        draw_rel(d, k, 1, 0.5, 0, TEXT3)
    # Partículas de filtro
    for k, lab, row, s, _ in filters:
        if t < s + 0.4:
            continue
        pts = LINES[k]
        for n in range(3):
            p = ((t - s - 0.4) * 0.7 + n / 3) % 1
            (px, py), _ = point_at(pts, p)
            d.ellipse((px - 9, py - 9, px + 9, py + 9), fill=rgba(ACCENT, 1), outline=rgba(SURFACE, 1), width=2)
    # Fichas de filtro junto a cada dimensión
    pos = {"dep": (DEP_BOX[0], DEP_BOX[1] - 52), "rub": (RUB_BOX[0], RUB_BOX[1] - 52),
           "cal": (CAL_BOX[0] + CAL_BOX[2] + 24, 150)}
    for k, lab, row, s, _ in filters:
        ac = prog(t, s, 0.5)
        if ac <= 0:
            continue
        fx, fy = pos[k]
        fs = font("sb", 22)
        rrect(d, (fx, fy, fx + tw(lab, fs) + 50, fy + 40), 20, fill=ACCENT, a=ac)
        d.polygon([(fx + 14, fy + 12), (fx + 32, fy + 12), (fx + 25, fy + 21), (fx + 25, fy + 30),
                   (fx + 21, fy + 28), (fx + 21, fy + 21)], fill=rgba(PRIMARY, ac))
        text(d, (fx + 40, fy + 20), lab, fs, PRIMARY, ac, anchor="lm")
    # Contador de filas visibles en la tabla de hechos
    vis = "432"
    for k, lab, row, s, n in filters:
        if t > s + 0.9:
            vis = n
    fx, fy, fw = FACT_BOX
    fh = HEAD_H + len(FACT_COLS) * ROW_H
    s = f"filas visibles: {vis}"
    fs = font("sb", 22)
    rrect(d, (fx + fw - tw(s, fs) - 30, fy + fh + 12, fx + fw, fy + fh + 50), 19, fill=PRIMARY_SOFT,
          outline=PRIMARY2, width=2, a=prog(t, 1.4, 0.4))
    text(d, (fx + fw - 15, fy + fh + 31), s, fs, PRIMARY2, prog(t, 1.4, 0.4), anchor="rm")
    # Panel derecho: medida y resultado
    ar = prog(t, 6.6, 0.6)
    if ar > 0:
        rrect(d, (x, 330, 1830, 560), 18, fill=SURFACE, outline=BORDER, width=2, a=ar)
        text(d, (x + 30, 356), "Ingresos 2025 · Antioquia", font("sb", 24), TEXT2, ar)
        n = int(106752 * prog(t, 6.8, 1.4))
        text(d, (x + 30, 400), f"{n:,}".replace(",", "."), font("b", 70), OK, ar)
        text(d, (x + 30, 500), "millones de pesos", font("r", 24), TEXT3, ar)
    ab = prog(t, 8.8, 0.6)
    if ab > 0:
        text(d, (x, 590), "Mismo modelo, otro departamento:", font("sb", 25), TEXT, ab)
        bars = [("Antioquia", 106752), ("Bogotá D.C.", 170804), ("Valle del Cauca", 85402)]
        for i, (dep, v) in enumerate(bars):
            ai = prog(t, 9.2 + i * 0.6, 0.6)
            y = 640 + i * 110
            text(d, (x, y), dep, font("r", 24), TEXT2, ai)
            bw = 440 * v / 170804 * ease(clamp01((t - 9.2 - i * 0.6) / 0.9))
            rrect(d, (x, y + 36, x + max(bw, 8), y + 78), 8, fill=OK if i == 0 else PRIMARY2, a=ai)
            text(d, (x + max(bw, 8) - 12, y + 57), f"{v:,}".replace(",", "."), font("b", 22), SURFACE, ai,
                 anchor="rm")
        text(d, (x, 980), "Fuente: valores_control.txt de la guía", font("r", 20), TEXT3, prog(t, 10.6, 0.5))


def scene_tips(img, d, t):
    d.rectangle((0, 0, W, H), fill=BG)
    text(d, (W / 2, 140), "Reglas para que el modelo no falle", font("b", 58), TEXT, prog(t, 0.1), anchor="mm")
    tips = [
        ("Claves únicas en la dimensión", "Si la PK se repite, la relación deja de ser 1:* (pasa a muchos a "
         "muchos) y los resultados dejan de ser confiables.", ACCENT_INK, ACCENT_SOFT),
        ("Filtro en una sola dirección", "El bidireccional abre caminos ambiguos entre tablas; úsalo solo cuando "
         "una medida lo exige.", PRIMARY2, PRIMARY_SOFT),
        ("Mismo tipo en ambos lados", "Una clave texto «05» y otra número 5 no casan: tipa las claves "
         "igual en la dimensión y en los hechos.", INFO, INFO_SOFT),
        ("Un solo calendario", "Una dim_calendario continua, marcada como tabla de fechas, alimenta la "
         "inteligencia de tiempo de DAX.", OK, OK_SOFT),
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
        paragraph(d, x + 140, y + 48, ttl, font("b", 36), TEXT, 610, a, lh=1.1)
        paragraph(d, x + 40, y + 150, desc, font("r", 28), TEXT2, 710, a)


def scene_constellation(img, d, t):
    d.rectangle((0, 0, W, H), fill=BG)
    text(d, (W / 2, 130), "Las dimensiones se comparten", font("b", 58), TEXT, prog(t, 0.1), anchor="mm")
    text(d, (W / 2, 200), "Otras tablas de hechos de la guía reutilizan las mismas dimensiones (modelo en constelación).",
         font("r", 29), TEXT2, prog(t, 0.4), anchor="mm")
    facts = [("fact_finanzas_publicas", "432 filas", 420), ("fact_mercado_laboral", "108 filas", 960),
             ("fact_ipc", "36 filas", 1500)]
    dims = [("dim_calendario", "1.096 filas", 420), ("dim_departamento", "3 filas", 960), ("dim_rubro", "4 filas",
                                                                                           1500)]
    links = [(0, 0), (0, 1), (0, 2), (1, 0), (1, 1), (2, 0)]
    fy, dy = 330, 720
    wbox = 420
    for i, (s, a_) in enumerate(links):
        p = ease(clamp01((t - 2.4 - i * 0.35) / 0.6))
        if p <= 0:
            continue
        x0, y0 = dims[a_][2], dy
        x1, y1 = facts[s][2], fy + 110
        col = TEXT3 if s else PRIMARY2
        d.line((x0, y0, x0 + (x1 - x0) * p, y0 + (y1 - y0) * p), fill=rgba(col, 1), width=4)
        d.ellipse((x0 - 7, y0 - 7, x0 + 7, y0 + 7), fill=rgba(col, 1))
    for i, (n, r, cx) in enumerate(facts):
        a = prog(t, 0.8 + i * 0.4, 0.5)
        rrect(d, (cx - wbox / 2, fy, cx + wbox / 2, fy + 110), 16, fill=FACT if i == 0 else PRIMARY2, a=a)
        text(d, (cx, fy + 40), n, font("mb", 25), SURFACE, a, anchor="mm")
        text(d, (cx, fy + 78), r, font("r", 22), (210, 225, 240), a, anchor="mm")
    for i, (n, r, cx) in enumerate(dims):
        a = prog(t, 1.6 + i * 0.3, 0.5)
        rrect(d, (cx - wbox / 2, dy, cx + wbox / 2, dy + 110), 16, fill=DIM, a=a)
        text(d, (cx, dy + 40), n, font("mb", 25), SURFACE, a, anchor="mm")
        text(d, (cx, dy + 78), r, font("r", 22), (215, 240, 228), a, anchor="mm")
    text(d, (W / 2, 950), "Un filtro de fecha llega a las tres tablas de hechos; uno de departamento, a las dos que lo usan.",
         font("sb", 30), PRIMARY, prog(t, 5.2, 0.6), anchor="mm")


def scene_close(img, d, t):
    gradient(d)
    text(d, (W / 2, 400), "Hechos al centro, dimensiones alrededor", font("b", 68), SURFACE, prog(t, 0.2, 0.8),
         anchor="mm")
    text(d, (W / 2, 490), "y relaciones 1:* que filtran en una sola dirección.", font("b", 52), ACCENT,
         prog(t, 0.6, 0.8), anchor="mm")
    text(d, (W / 2, 590), "Con el modelo bien armado, las medidas DAX quedan cortas y los totales cuadran.",
         font("r", 34), (200, 218, 240), prog(t, 1.4, 0.8), anchor="mm")
    al = prog(t, 2.2, 0.8)
    if al > 0:
        rrect(d, (W / 2 - 220, 700, W / 2 + 220, 880), 20, fill=SURFACE, a=al)
        lg = LOGOS["uifce"]
        paste_logo(img, "uifce", W / 2 - lg.width / 2, 790 - lg.height / 2, al)


SCENES = [
    (scene_intro, 6.0),
    (scene_concept, 10.0),
    (scene_fact, 11.0),
    (scene_dims, 10.5),
    (scene_rels, 11.0),
    (scene_filter, 14.0),
    (scene_tips, 10.0),
    (scene_constellation, 9.0),
    (scene_close, 6.0),
]

if __name__ == "__main__":
    render_video(SCENES, OUT)
