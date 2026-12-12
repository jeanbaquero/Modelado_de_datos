"""Genera el video «Consulta a una fuente oficial» (1920x1080, 30 fps, MP4).

Recorre los cuatro pasos de una consulta con el caso real de SECOP II
(datos.gov.co): ubicar la fuente oficial, verificar la licencia, registrar la
fecha de consulta e identificar el canal (API SODA, SDMX, REST o descarga).

Uso:  python tools/video_consulta_fuente.py [--preview]
Requiere Pillow e imageio-ffmpeg (pip install pillow imageio-ffmpeg).
"""
import math
import os
import subprocess
import sys

from PIL import Image, ImageDraw, ImageFont

import imageio_ffmpeg

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT, "Videos")
OUT = os.path.join(OUT_DIR, "Consulta_fuente_oficial.mp4")
W, H, FPS = 1920, 1080, 30

# Paleta del sitio (assets/css/styles.css)
BG = (245, 247, 251)
BG2 = (238, 242, 248)
SURFACE = (255, 255, 255)
BORDER = (225, 231, 240)
BORDER2 = (205, 214, 228)
TEXT = (15, 27, 45)
TEXT2 = (74, 89, 112)
TEXT3 = (122, 135, 155)
PRIMARY = (18, 60, 105)
PRIMARY2 = (29, 90, 156)
PRIMARY_SOFT = (230, 238, 248)
ACCENT = (244, 185, 66)
ACCENT_INK = (107, 74, 0)
ACCENT_SOFT = (253, 243, 220)
OK = (19, 138, 94)
OK_SOFT = (225, 245, 236)
INFO = (31, 122, 168)
INFO_SOFT = (226, 241, 249)
BAD = (194, 65, 45)
CODE_BG = (14, 23, 38)
CODE_TEXT = (219, 229, 243)
STEP_COLORS = [PRIMARY2, OK, ACCENT_INK, INFO]

FONT_DIR = r"C:\Windows\Fonts"
_fonts = {}


def font(kind, size):
    files = {"r": "segoeui.ttf", "b": "segoeuib.ttf", "sb": "seguisb.ttf",
             "l": "segoeuil.ttf", "m": "consola.ttf", "mb": "consolab.ttf"}
    key = (kind, size)
    if key not in _fonts:
        path = os.path.join(FONT_DIR, files[kind])
        if not os.path.exists(path):
            path = os.path.join(FONT_DIR, files["b" if kind == "sb" else "r"])
        _fonts[key] = ImageFont.truetype(path, size)
    return _fonts[key]


def load_logo(rel, max_w, max_h):
    im = Image.open(os.path.join(ROOT, rel)).convert("RGBA")
    s = min(max_w / im.width, max_h / im.height)
    return im.resize((max(1, int(im.width * s)), max(1, int(im.height * s))), Image.LANCZOS)


LOGOS = {
    "datosgov": load_logo("assets/img/logos/datosgov.png", 300, 44),
    "ocde": load_logo("assets/img/logos/ocde.png", 120, 60),
    "bm": load_logo("assets/img/logos/bm.png", 130, 60),
    "dane": load_logo("assets/img/logos/dane.png", 150, 50),
    "uifcito": load_logo("assets/img/uifcito.png", 420, 400),
    "uifce": load_logo("UIFCE/Logo UIFCE.png", 330, 150),
}


# ------------------------------------------------------------------ utilidades
def clamp(x, a=0.0, b=1.0):
    return max(a, min(b, x))


def ease(x):
    x = clamp(x)
    return 4 * x ** 3 if x < 0.5 else 1 - (-2 * x + 2) ** 3 / 2


def ease_out(x):
    x = clamp(x)
    return 1 - (1 - x) ** 3


def prog(t, start, dur=0.6):
    return ease_out((t - start) / dur)


def rgba(c, a):
    return (c[0], c[1], c[2], int(255 * clamp(a)))


def text(d, xy, s, f, fill, a=1.0, anchor="la"):
    if a <= 0:
        return
    d.text(xy, s, font=f, fill=rgba(fill, a), anchor=anchor)


def tw(s, f):
    return f.getlength(s)


def wrap(s, f, max_w):
    words, lines, cur = s.split(" "), [], ""
    for w_ in words:
        cand = (cur + " " + w_).strip()
        if tw(cand, f) <= max_w:
            cur = cand
        else:
            lines.append(cur)
            cur = w_
    if cur:
        lines.append(cur)
    return lines


def paragraph(d, x, y, s, f, fill, max_w, a=1.0, lh=1.32):
    for i, line in enumerate(wrap(s, f, max_w)):
        text(d, (x, y + i * f.size * lh), line, f, fill, a)
    return y + len(wrap(s, f, max_w)) * f.size * lh


def rrect(d, box, r, fill=None, outline=None, width=1, a=1.0):
    d.rounded_rectangle(box, r, fill=rgba(fill, a) if fill else None,
                        outline=rgba(outline, a) if outline else None, width=width)


def shadow(d, box, r, a=1.0):
    x0, y0, x1, y1 = box
    for i, al in enumerate((0.05, 0.04, 0.03)):
        o = (i + 1) * 4
        rrect(d, (x0 - o + 2, y0 - o + 8, x1 + o - 2, y1 + o + 8), r + o, fill=(15, 27, 45), a=al * a)


def check(d, cx, cy, r, color, a=1.0, p=1.0):
    """Círculo con visto; p anima el trazo."""
    d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=rgba(color, a))
    pts = [(cx - r * 0.45, cy + r * 0.02), (cx - r * 0.12, cy + r * 0.34), (cx + r * 0.48, cy - r * 0.32)]
    p = clamp(p)
    if p <= 0:
        return
    w = max(3, int(r * 0.22))
    if p < 0.4:
        q = p / 0.4
        e = (pts[0][0] + (pts[1][0] - pts[0][0]) * q, pts[0][1] + (pts[1][1] - pts[0][1]) * q)
        d.line([pts[0], e], fill=rgba(SURFACE, a), width=w)
    else:
        q = (p - 0.4) / 0.6
        e = (pts[1][0] + (pts[2][0] - pts[1][0]) * q, pts[1][1] + (pts[2][1] - pts[1][1]) * q)
        d.line([pts[0], pts[1], e], fill=rgba(SURFACE, a), width=w, joint="curve")


def paste_logo(img, key, x, y, a=1.0):
    lg = LOGOS[key]
    if a < 1:
        lg = lg.copy()
        alpha = lg.getchannel("A").point(lambda v: int(v * clamp(a)))
        lg.putalpha(alpha)
    img.paste(lg, (int(x), int(y)), lg)


def typed(s, p):
    n = int(round(len(s) * clamp(p)))
    return s[:n]


def cursor_on(t):
    return int(t * 2) % 2 == 0


# ------------------------------------------------------------- piezas comunes
STEPS = ["Fuente oficial", "Licencia", "Fecha de consulta", "Canal de acceso"]


def top_bar(d, active, t):
    rrect(d, (0, 0, W, 86), 0, fill=SURFACE)
    d.line((0, 86, W, 86), fill=BORDER, width=2)
    text(d, (70, 43), "Consulta a una fuente oficial", font("b", 26), PRIMARY, anchor="lm")
    text(d, (70 + tw("Consulta a una fuente oficial", font("b", 26)) + 16, 44),
         "·  Librería DAX FCE", font("r", 22), TEXT3, anchor="lm")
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


def step_intro(d, t, n, title, bullets, color):
    """Columna izquierda de cada paso: insignia, título y viñetas."""
    a = prog(t, 0.1)
    dy = (1 - a) * 30
    f = font("b", 22)
    lab = f"PASO {n} DE 4"
    rrect(d, (100, 170 + dy, 100 + tw(lab, f) + 36, 212 + dy), 21, fill=color, a=a)
    text(d, (118, 191 + dy), lab, f, SURFACE, a, anchor="lm")
    a2 = prog(t, 0.3)
    y = paragraph(d, 100, 240 + (1 - a2) * 30, title, font("b", 60), TEXT, 640, a2, lh=1.12)
    y += 30
    for i, b in enumerate(bullets):
        ab = prog(t, 1.0 + i * 0.9)
        if ab <= 0:
            continue
        x = 100 + (1 - ab) * -30
        d.ellipse((x, y + 12, x + 14, y + 26), fill=rgba(color, ab))
        y = paragraph(d, x + 34, y, b, font("r", 30), TEXT2, 600, ab, lh=1.3) + 22


def browser(d, box, url, a=1.0):
    x0, y0, x1, y1 = box
    shadow(d, box, 18, a)
    rrect(d, box, 18, fill=SURFACE, outline=BORDER, width=2, a=a)
    rrect(d, (x0, y0, x1, y0 + 64), 18, fill=BG2, a=a)
    d.rectangle((x0 + 2, y0 + 40, x1 - 2, y0 + 64), fill=rgba(BG2, a))
    d.line((x0, y0 + 64, x1, y0 + 64), fill=rgba(BORDER, a), width=2)
    for i, c in enumerate(((236, 106, 94), (244, 191, 79), (97, 197, 84))):
        d.ellipse((x0 + 24 + i * 26, y0 + 24, x0 + 40 + i * 26, y0 + 40), fill=rgba(c, a))
    rrect(d, (x0 + 120, y0 + 14, x1 - 24, y0 + 50), 18, fill=SURFACE, outline=BORDER, a=a)
    text(d, (x0 + 144, y0 + 32), url, font("m", 22), TEXT2, a, anchor="lm")
    return x0 + 144


# --------------------------------------------------------------------- escenas
def scene_intro(img, d, t):
    for y in range(H):
        k = y / H
        c = tuple(int(PRIMARY[i] * (1 - k) + (10, 34, 62)[i] * k) for i in range(3))
        d.line((0, y, W, y), fill=c)
    a = prog(t, 0.2, 0.8)
    text(d, (140, 330 - (1 - a) * 30), "DATOS ABIERTOS · BUENAS PRÁCTICAS", font("sb", 26), ACCENT, a)
    a = prog(t, 0.5, 0.8)
    text(d, (136, 380 - (1 - a) * 30), "Consulta a una", font("b", 96), SURFACE, a)
    text(d, (136, 490 - (1 - a) * 30), "fuente oficial", font("b", 96), SURFACE, a)
    a = prog(t, 1.2, 0.8)
    d.rectangle((140, 630, 140 + 220 * a, 638), fill=ACCENT)
    items = ["Ubicar la fuente", "Verificar licencia", "Fecha de consulta", "Canal de acceso"]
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
    a = prog(t, 2.6, 0.8)
    text(d, (140, 800), "Caso real: SECOP II – Contratos Electrónicos en datos.gov.co",
         font("r", 30), (190, 210, 235), a)
    au = prog(t, 0.8, 1.0)
    paste_logo(img, "uifcito", 1400 + (1 - au) * 120, 330, au)


def scene_overview(img, d, t):
    d.rectangle((0, 0, W, H), fill=BG)
    a = prog(t, 0.1)
    text(d, (W / 2, 170 - (1 - a) * 20), "Antes de usar un dato, responde cuatro preguntas",
         font("b", 56), TEXT, a, anchor="mm")
    text(d, (W / 2, 240), "Cada respuesta queda registrada en la ficha de la consulta",
         font("r", 30), TEXT2, prog(t, 0.5), anchor="mm")
    cards = [
        ("¿Quién lo publica?", "Fuente oficial", "La entidad que produce el dato y su portal"),
        ("¿Puedo usarlo?", "Licencia", "Qué permite y qué exige la licencia"),
        ("¿Cuándo lo consulté?", "Fecha de consulta", "Las cifras se revisan: el dato es una fotografía"),
        ("¿Por dónde lo obtengo?", "Canal de acceso", "API SODA, SDMX, REST o descarga"),
    ]
    cw, gap = 390, 30
    x0 = (W - (4 * cw + 3 * gap)) / 2
    for i, (q, k, desc) in enumerate(cards):
        ac = prog(t, 1.0 + i * 0.55, 0.7)
        if ac <= 0:
            continue
        x = x0 + i * (cw + gap)
        y = 330 + (1 - ac) * 60
        col = STEP_COLORS[i]
        shadow(d, (x, y, x + cw, y + 470), 22, ac)
        rrect(d, (x, y, x + cw, y + 470), 22, fill=SURFACE, outline=BORDER, width=2, a=ac)
        d.rounded_rectangle((x, y, x + cw, y + 10), 4, fill=rgba(col, ac))
        d.ellipse((x + 40, y + 50, x + 120, y + 130), fill=rgba(col, ac))
        text(d, (x + 80, y + 90), str(i + 1), font("b", 44), SURFACE, ac, anchor="mm")
        text(d, (x + 40, y + 170), k.upper(), font("sb", 22), col, ac)
        paragraph(d, x + 40, y + 205, q, font("b", 38), TEXT, cw - 80, ac, lh=1.15)
        paragraph(d, x + 40, y + 320, desc, font("r", 26), TEXT2, cw - 80, ac)


def scene_step1(img, d, t):
    d.rectangle((0, 0, W, H), fill=BG)
    top_bar(d, 0, t)
    step_intro(d, t, 1, "Ubicar la fuente oficial", [
        "Busca el dato en el portal de la entidad que lo produce, no en una copia.",
        "Comprueba el dominio oficial (.gov.co u organismo internacional).",
        "Identifica la entidad publicadora y el conjunto de datos.",
    ], PRIMARY2)
    a = prog(t, 0.6, 0.8)
    bx = (840 + (1 - a) * 80, 170, 1830 + (1 - a) * 80, 960)
    url = "https://www.datos.gov.co/d/jbjy-vk9h"
    shown = typed(url, (t - 1.4) / 2.2)
    ux = browser(d, bx, shown + ("|" if 1.4 < t < 4.2 and cursor_on(t) else ""), a)
    x0, y0, x1, y1 = bx
    # Resalta el dominio oficial
    hd = prog(t, 4.4, 0.5)
    if hd > 0:
        f = font("m", 22)
        hx0 = ux + tw("https://www.", f) - 6
        hx1 = ux + tw("https://www.datos.gov.co", f) + 6
        rrect(d, (hx0, y0 + 16, hx1, y0 + 48), 8, outline=OK, width=3, a=hd)
    ap = prog(t, 3.8, 0.7)
    if ap > 0:
        cy = y0 + 110 + (1 - ap) * 20
        paste_logo(img, "datosgov", x0 + 50, cy, ap)
        text(d, (x0 + 50, cy + 90), "CONJUNTO DE DATOS", font("sb", 20), TEXT3, ap)
        text(d, (x0 + 50, cy + 120), "SECOP II – Contratos Electrónicos", font("b", 44), TEXT, ap)
        text(d, (x0 + 50, cy + 195), "Publicado por", font("r", 24), TEXT3, ap)
        paragraph(d, x0 + 50, cy + 228, "Agencia Nacional de Contratación Pública – Colombia Compra Eficiente",
                  font("sb", 30), PRIMARY, 820, ap)
        hp = prog(t, 5.6, 0.5)
        if hp > 0:
            rrect(d, (x0 + 36, cy + 186, x1 - 70, cy + 316), 12, outline=OK, width=3, a=hp)
        # Filas de tabla simuladas
        for r in range(4):
            yy = cy + 360 + r * 52
            d.rectangle((x0 + 50, yy, x1 - 50, yy + 34), fill=rgba(BG2 if r % 2 == 0 else BG, ap))
    for i, (lab, st) in enumerate((("Dominio oficial .gov.co", 6.4), ("Entidad publicadora identificada", 7.0))):
        ab = prog(t, st, 0.5)
        if ab <= 0:
            continue
        f = font("sb", 26)
        bw = tw(lab, f) + 90
        bx0 = x1 - bw - 40
        by = y1 - 150 + i * 70
        shadow(d, (bx0, by, bx0 + bw, by + 56), 28, ab)
        rrect(d, (bx0, by, bx0 + bw, by + 56), 28, fill=OK_SOFT, outline=OK, width=2, a=ab)
        check(d, bx0 + 32, by + 28, 18, OK, ab, prog(t, st + 0.2, 0.5))
        text(d, (bx0 + 62, by + 28), lab, f, OK, ab, anchor="lm")


def scene_step2(img, d, t):
    d.rectangle((0, 0, W, H), fill=BG)
    top_bar(d, 1, t)
    step_intro(d, t, 2, "Verificar la licencia", [
        "Búscala en los metadatos del conjunto («Acerca de este conjunto»).",
        "Define qué puedes hacer con el dato: usar, adaptar, redistribuir.",
        "Anota la atribución que exige para citarla en tus productos.",
    ], OK)
    a = prog(t, 0.6, 0.8)
    x0, y0, x1 = 840 + (1 - a) * 80, 170, 1830 + (1 - a) * 80
    shadow(d, (x0, y0, x1, y0 + 470), 18, a)
    rrect(d, (x0, y0, x1, y0 + 470), 18, fill=SURFACE, outline=BORDER, width=2, a=a)
    text(d, (x0 + 40, y0 + 36), "Acerca de este conjunto", font("b", 32), TEXT, a)
    rows = [
        ("Entidad publicadora", "Colombia Compra Eficiente"),
        ("Licencia", "Creative Commons Attribution | Share Alike 4.0"),
        ("Creación del conjunto", "2019-10-01"),
        ("Última actualización", "2026-11-19"),
        ("Frecuencia declarada", "Diaria"),
    ]
    for i, (k, v) in enumerate(rows):
        ar = prog(t, 1.2 + i * 0.25, 0.5) * a
        yy = y0 + 100 + i * 70
        if i == 1:
            hl = prog(t, 3.2, 0.5)
            if hl > 0:
                rrect(d, (x0 + 20, yy - 6, x1 - 20, yy + 56), 10, fill=ACCENT_SOFT, a=hl)
                rrect(d, (x0 + 20, yy - 6, x1 - 20, yy + 56), 10, outline=ACCENT, width=3, a=hl)
        text(d, (x0 + 40, yy + 25), k, font("r", 26), TEXT3, ar, anchor="lm")
        text(d, (x0 + 340, yy + 25), v, font("sb", 26), TEXT, ar, anchor="lm")
        if i < len(rows) - 1:
            d.line((x0 + 40, yy + 62, x1 - 40, yy + 62), fill=rgba(BORDER, ar), width=1)
    # Tarjeta de la licencia
    ac = prog(t, 4.0, 0.7)
    if ac > 0:
        cy = 680 + (1 - ac) * 40
        shadow(d, (x0, cy, x1, cy + 280), 18, ac)
        rrect(d, (x0, cy, x1, cy + 280), 18, fill=SURFACE, outline=BORDER, width=2, a=ac)
        rrect(d, (x0 + 40, cy + 36, x0 + 230, cy + 96), 12, fill=TEXT, a=ac)
        text(d, (x0 + 135, cy + 66), "CC BY-SA 4.0", font("b", 26), SURFACE, ac, anchor="mm")
        text(d, (x0 + 260, cy + 66), "Qué permite y qué exige", font("b", 32), TEXT, ac, anchor="lm")
        chips = [("Usar y adaptar", OK, OK_SOFT), ("Citar la fuente (BY)", PRIMARY2, PRIMARY_SOFT),
                 ("Compartir igual (SA)", ACCENT_INK, ACCENT_SOFT)]
        cx = x0 + 40
        for j, (lab, col, soft) in enumerate(chips):
            aj = prog(t, 4.8 + j * 0.45, 0.5)
            f = font("sb", 25)
            cw = tw(lab, f) + 84
            rrect(d, (cx, cy + 140, cx + cw, cy + 200), 30, fill=soft, outline=col, width=2, a=aj)
            check(d, cx + 32, cy + 170, 17, col, aj, prog(t, 5.0 + j * 0.45, 0.5))
            text(d, (cx + 60, cy + 170), lab, f, col, aj, anchor="lm")
            cx += cw + 18
        text(d, (x0 + 40, cy + 235), "Las obras derivadas deben publicarse con la misma licencia.",
             font("r", 24), TEXT2, prog(t, 6.4, 0.6))


def scene_step3(img, d, t):
    d.rectangle((0, 0, W, H), fill=BG)
    top_bar(d, 2, t)
    step_intro(d, t, 3, "Registrar la fecha de consulta", [
        "Anota el día en que descargaste o consultaste el dato.",
        "Compárala con la última actualización declarada por la fuente.",
        "Las cifras oficiales se revisan: cada resultado es una fotografía.",
    ], ACCENT_INK)
    # Calendario
    a = prog(t, 0.6, 0.8)
    cx0, cy0 = 840 + (1 - a) * 80, 190
    shadow(d, (cx0, cy0, cx0 + 360, cy0 + 380), 22, a)
    rrect(d, (cx0, cy0, cx0 + 360, cy0 + 380), 22, fill=SURFACE, outline=BORDER, width=2, a=a)
    rrect(d, (cx0, cy0, cx0 + 360, cy0 + 90), 22, fill=BAD, a=a)
    d.rectangle((cx0, cy0 + 60, cx0 + 360, cy0 + 90), fill=rgba(BAD, a))
    text(d, (cx0 + 180, cy0 + 47), "NOVIEMBRE 2026", font("b", 30), SURFACE, a, anchor="mm")
    n = int(round(20 * prog(t, 1.2, 1.6))) if t > 1.2 else 0
    text(d, (cx0 + 180, cy0 + 205), str(max(n, 1)), font("b", 150), TEXT, a, anchor="mm")
    text(d, (cx0 + 180, cy0 + 318), "Fecha de consulta", font("sb", 28), TEXT2, a, anchor="mm")
    # Ficha al lado del calendario
    af = prog(t, 2.6, 0.7)
    fx = 1250
    text(d, (fx, 215), "REGISTRO", font("sb", 22), TEXT3, af)
    text(d, (fx, 250), "fecha_consulta", font("m", 32), PRIMARY2, af)
    text(d, (fx, 295), "= 2026-11-20", font("mb", 44), TEXT, af)
    text(d, (fx, 380), "Fuente actualizada el 2026-11-19:", font("r", 26), TEXT2, prog(t, 3.2, 0.6))
    text(d, (fx, 418), "el dato estaba al día al consultarlo.", font("r", 26), TEXT2, prog(t, 3.2, 0.6))
    # Línea de tiempo
    at = prog(t, 3.8, 0.8)
    if at <= 0:
        return
    ly = 790
    lx0, lx1 = 860, 1800
    d.line((lx0, ly, lx0 + (lx1 - lx0) * at, ly), fill=rgba(BORDER2, 1), width=6)
    marks = [
        (0.04, "2019-10-01", "Creación del conjunto", PRIMARY2, 4.2),
        (0.62, "2026-11-19", "Última actualización", OK, 4.8),
        (0.74, "2026-11-20", "Fecha de consulta", ACCENT_INK, 5.4),
    ]
    for i, (px, date, lab, col, st) in enumerate(marks):
        am = prog(t, st, 0.5)
        if am <= 0:
            continue
        x = lx0 + (lx1 - lx0) * px
        r = 16 if i < 2 else 22
        if i == 2:
            pulse = 0.5 + 0.5 * math.sin((t - st) * 4)
            rr = r + 10 + 6 * pulse
            d.ellipse((x - rr, ly - rr, x + rr, ly + rr), fill=rgba(ACCENT, 0.25 * am))
        d.ellipse((x - r, ly - r, x + r, ly + r), fill=rgba(col, am), outline=rgba(SURFACE, am), width=4)
        ty = ly - 95 if i == 1 else ly + 40
        text(d, (x, ty), date, font("mb", 28), col, am, anchor="ma")
        text(d, (x, ty + 38), lab, font("r", 24), TEXT2, am, anchor="ma")
    aq = prog(t, 6.2, 0.6)
    if aq > 0:
        x = lx0 + (lx1 - lx0) * 0.93
        for k in range(0, 60, 14):
            d.line((x - 70 + k, ly, x - 62 + k, ly), fill=rgba(TEXT3, aq), width=6)
        text(d, (x, ly - 95), "¿Revisión?", font("sb", 26), TEXT3, aq, anchor="ma")
        text(d, (x, ly - 57), "Cifras futuras", font("r", 24), TEXT3, aq, anchor="ma")


CHANNELS = [
    ("API SODA", "Portales Socrata como datos.gov.co. Consultas SoQL: filtrar y agrupar en el servidor.",
     "datos.gov.co/resource/jbjy-vk9h.json", "datosgov", PRIMARY2, "SECOP II"),
    ("SDMX", "Estándar de organismos estadísticos (OCDE, FMI). Series por códigos de dimensión.",
     "sdmx.oecd.org/public/rest/data/…DF_QNA", "ocde", OK, "PIB trimestral"),
    ("REST", "API web propia de la entidad que responde JSON o XML.",
     "api.worldbank.org/v2/country/COL/indicator/…", "bm", INFO, "Exportaciones"),
    ("Descarga", "Archivo publicado en el portal (xlsx, csv) que se descarga tal cual.",
     "dane.gov.co/files/…/anex-PIBDep-TotalDep-2025pr.xlsx", "dane", ACCENT_INK, "PIB departamental"),
]


def scene_step4(img, d, t):
    d.rectangle((0, 0, W, H), fill=BG)
    top_bar(d, 3, t)
    a = prog(t, 0.1)
    f = font("b", 22)
    lab = "PASO 4 DE 4"
    rrect(d, (100, 140, 100 + tw(lab, f) + 36, 182), 21, fill=INFO, a=a)
    text(d, (118, 161), lab, f, SURFACE, a, anchor="lm")
    text(d, (100, 205), "Identificar el canal de acceso", font("b", 56), TEXT, prog(t, 0.3))
    text(d, (100, 285), "El canal define cómo se repite la consulta y cómo se conecta Power Query.",
         font("r", 30), TEXT2, prog(t, 0.6))
    cw, ch, gx, gy = 845, 270, 30, 30
    focus = prog(t, 6.6, 0.6)
    for i, (name, desc, url, logo, col, ex) in enumerate(CHANNELS):
        ac = prog(t, 1.2 + i * 0.6, 0.6)
        if ac <= 0:
            continue
        dim = 1 - 0.6 * focus if i > 0 else 1
        x = 100 + (i % 2) * (cw + gx)
        y = 360 + (i // 2) * (ch + gy) + (1 - ac) * 40
        aa = ac * dim
        shadow(d, (x, y, x + cw, y + ch), 18, aa)
        rrect(d, (x, y, x + cw, y + ch), 18, fill=SURFACE, outline=BORDER, width=2, a=aa)
        if i == 0 and focus > 0:
            rrect(d, (x - 3, y - 3, x + cw + 3, y + ch + 3), 20, outline=col, width=5, a=focus)
        d.rounded_rectangle((x, y, x + 10, y + ch), 4, fill=rgba(col, aa))
        text(d, (x + 44, y + 36), name, font("b", 40), col, aa)
        text(d, (x + 44 + tw(name, font("b", 40)) + 20, y + 52), "Ej.: " + ex, font("r", 22), TEXT3, aa)
        paragraph(d, x + 44, y + 100, desc, font("r", 26), TEXT2, cw - 250, aa)
        rrect(d, (x + 44, y + 192, x + cw - 40, y + 240), 10, fill=CODE_BG, a=aa)
        text(d, (x + 64, y + 216), url, font("m", 22), CODE_TEXT, aa, anchor="lm")
        lg = LOGOS[logo]
        paste_logo(img, logo, x + cw - 40 - lg.width, y + 40, aa)
    if focus > 0:
        f = font("sb", 24)
        s = "Canal de este ejemplo"
        bw = tw(s, f) + 40
        x = 100 + cw - bw - 30
        y = 360 - 22
        rrect(d, (x, y, x + bw, y + 44), 22, fill=PRIMARY2, a=focus)
        text(d, (x + bw / 2, y + 22), s, f, SURFACE, focus, anchor="mm")


QUERY = [
    ("GET ", "https://www.datos.gov.co/resource/jbjy-vk9h.json"),
    ("  ?$select=", "date_trunc_ym(fecha_de_firma) AS mes, tipo_de_contrato, count(*) AS n"),
    ("  &$where=", "fecha_de_firma between '2023-01-01' and '2026-10-31'"),
    ("  &$group=", "mes, tipo_de_contrato"),
    ("  &$order=", "mes"),
]
RESP = [
    "[",
    '  { "mes": "2023-01-01T00:00:00.000",',
    '    "tipo_de_contrato": "Prestación de servicios", "n": "117354" },',
    '  { "mes": "2023-01-01T00:00:00.000",',
    '    "tipo_de_contrato": "Decreto 092 de 2017", "n": "4597" },',
    '  { "mes": "2023-01-01T00:00:00.000",',
    '    "tipo_de_contrato": "Otro", "n": "1748" },',
    "  …",
    "]",
]


def scene_soda(img, d, t):
    d.rectangle((0, 0, W, H), fill=BG)
    top_bar(d, 3, t)
    text(d, (100, 135), "API SODA en la práctica", font("b", 52), TEXT, prog(t, 0.1))
    text(d, (100, 205), "Una sola URL describe la consulta: se puede repetir, auditar y conectar a Power Query.",
         font("r", 28), TEXT2, prog(t, 0.4))
    a = prog(t, 0.6, 0.7)
    x0, y0, x1, y1 = 100, 270 + (1 - a) * 30, 1820, 560 + (1 - a) * 30
    rrect(d, (x0, y0, x1, y1), 18, fill=CODE_BG, a=a)
    text(d, (x0 + 30, y0 + 28), "Consulta SoQL", font("sb", 22), (120, 140, 170), a)
    total = sum(len(k) + len(v) for k, v in QUERY)
    pchars = int(total * clamp((t - 1.2) / 5.0))
    yy = y0 + 80
    fq = font("m", 30)
    last = None
    for k, v in QUERY:
        if pchars <= 0:
            break
        ks = k[:pchars]
        pchars -= len(k)
        vs = v[:max(0, pchars)]
        pchars -= len(v)
        text(d, (x0 + 30, yy), ks, fq, ACCENT, a)
        text(d, (x0 + 30 + tw(k, fq), yy), vs, fq, CODE_TEXT if k.startswith("GET") else (140, 210, 255), a)
        last = (vs, x0 + 30 + tw(k, fq) + tw(vs, fq), yy)
        yy += 42
    if last and 1.2 < t < 6.4 and cursor_on(t) and pchars <= 0:
        d.rectangle((last[1] + 2, last[2] + 4, last[1] + 18, last[2] + 34), fill=rgba(ACCENT, a))
    # Respuesta
    ar = prog(t, 6.8, 0.6)
    if ar <= 0:
        return
    rx0, ry0, rx1, ry1 = 100, 600, 1180, 1030
    rrect(d, (rx0, ry0, rx1, ry1), 18, fill=SURFACE, outline=BORDER, width=2, a=ar)
    rrect(d, (rx0 + 30, ry0 + 24, rx0 + 150, ry0 + 64), 20, fill=OK_SOFT, a=ar)
    text(d, (rx0 + 90, ry0 + 44), "200 OK", font("b", 22), OK, ar, anchor="mm")
    text(d, (rx0 + 170, ry0 + 44), "Respuesta JSON", font("sb", 24), TEXT2, ar, anchor="lm")
    fr = font("m", 24)
    for i, line in enumerate(RESP):
        al = prog(t, 7.1 + i * 0.18, 0.3)
        text(d, (rx0 + 30, ry0 + 90 + i * 36), line, fr, TEXT, al)
    # Resumen
    stats = [("889", "grupos mes-tipo"), ("3.685.049", "contratos resumidos"),
             ("En el servidor", "se agrupa por mes y tipo: la tabla llega lista")]
    for i, (big, small) in enumerate(stats):
        ast = prog(t, 8.8 + i * 0.5, 0.5)
        if ast <= 0:
            continue
        sx0, sy0 = 1220, 600 + i * 148
        rrect(d, (sx0, sy0, 1820, sy0 + 128), 16, fill=SURFACE, outline=BORDER, width=2, a=ast)
        d.rounded_rectangle((sx0, sy0, sx0 + 8, sy0 + 128), 4, fill=rgba(PRIMARY2, ast))
        text(d, (sx0 + 36, sy0 + 20), big, font("b", 44), PRIMARY, ast)
        paragraph(d, sx0 + 36, sy0 + 78, small, font("r", 22), TEXT2, 540, ast)


def scene_ficha(img, d, t):
    d.rectangle((0, 0, W, H), fill=BG)
    text(d, (W / 2, 120), "Ficha de la consulta", font("b", 60), TEXT, prog(t, 0.1), anchor="mm")
    text(d, (W / 2, 185), "Guárdala junto al archivo crudo: así cualquiera puede verificar y repetir el dato.",
         font("r", 30), TEXT2, prog(t, 0.4), anchor="mm")
    a = prog(t, 0.6, 0.7)
    x0, y0, x1 = 260, 250 + (1 - a) * 30, 1660
    shadow(d, (x0, y0, x1, y0 + 720), 22, a)
    rrect(d, (x0, y0, x1, y0 + 720), 22, fill=SURFACE, outline=BORDER, width=2, a=a)
    rows = [
        ("Fuente oficial", "Colombia Compra Eficiente (ANCP), publicado en datos.gov.co", PRIMARY2),
        ("Conjunto", "SECOP II – Contratos Electrónicos (jbjy-vk9h)", PRIMARY2),
        ("Licencia", "Creative Commons BY-SA 4.0 (citar la fuente y compartir igual)", OK),
        ("Fecha de consulta", "2026-11-20 · fuente actualizada el 2026-11-19", ACCENT_INK),
        ("Canal", "API SODA · consulta SoQL agregada por mes y tipo de contrato", INFO),
    ]
    for i, (k, v, col) in enumerate(rows):
        ar = prog(t, 1.2 + i * 0.6, 0.5)
        yy = y0 + 50 + i * 134
        text(d, (x0 + 150, yy + 10), k.upper(), font("sb", 22), TEXT3, ar)
        paragraph(d, x0 + 150, yy + 42, v, font("sb", 32), TEXT, x1 - x0 - 220, ar, lh=1.2)
        check(d, x0 + 80, yy + 45, 30, col if ar > 0 else BORDER, ar, prog(t, 1.5 + i * 0.6, 0.5))
        if i < len(rows) - 1:
            d.line((x0 + 150, yy + 122, x1 - 60, yy + 122), fill=rgba(BORDER, ar), width=2)


def scene_close(img, d, t):
    for y in range(H):
        k = y / H
        c = tuple(int(PRIMARY[i] * (1 - k) + (10, 34, 62)[i] * k) for i in range(3))
        d.line((0, y, W, y), fill=c)
    a = prog(t, 0.2, 0.8)
    words = ["Fuente", "Licencia", "Fecha", "Canal"]
    f = font("b", 84)
    sep = "  ·  "
    total = sum(tw(w_, f) for w_ in words) + tw(sep, f) * 3
    x = (W - total) / 2
    for i, w_ in enumerate(words):
        aw = prog(t, 0.2 + i * 0.3, 0.6)
        text(d, (x, 380 - (1 - aw) * 20), w_, f, SURFACE if i % 2 == 0 else ACCENT, aw)
        x += tw(w_, f)
        if i < 3:
            text(d, (x, 380), sep, f, (120, 160, 205), aw)
            x += tw(sep, f)
    text(d, (W / 2, 560), "Documentar la consulta hace que el dato sea verificable y reproducible.",
         font("r", 36), (200, 218, 240), prog(t, 1.6, 0.8), anchor="mm")
    al = prog(t, 2.2, 0.8)
    if al > 0:
        rrect(d, (W / 2 - 220, 700, W / 2 + 220, 880), 20, fill=SURFACE, a=al)
        lg = LOGOS["uifce"]
        paste_logo(img, "uifce", W / 2 - lg.width / 2, 790 - lg.height / 2, al)


SCENES = [
    (scene_intro, 6.0),
    (scene_overview, 7.5),
    (scene_step1, 10.0),
    (scene_step2, 9.5),
    (scene_step3, 9.0),
    (scene_step4, 9.5),
    (scene_soda, 12.5),
    (scene_ficha, 8.5),
    (scene_close, 6.0),
]
XF = 0.5  # fundido entre escenas (s)


def render_scene(fn, t):
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img, "RGBA")
    fn(img, d, t)
    return img


def frame_at(T, scenes=None):
    scenes = scenes or SCENES
    start = 0.0
    for idx, (fn, dur) in enumerate(scenes):
        if T < start + dur or idx == len(scenes) - 1:
            t = T - start
            img = render_scene(fn, t)
            if idx + 1 < len(scenes) and t > dur - XF:
                nxt = render_scene(scenes[idx + 1][0], t - dur)
                img = Image.blend(img, nxt, ease((t - (dur - XF)) / XF))
            if idx == len(scenes) - 1 and t > dur - 0.6:
                img = Image.blend(img, Image.new("RGB", (W, H), (0, 0, 0)), ease((t - (dur - 0.6)) / 0.6))
            return img
        start += dur


def render_video(scenes, out):
    """Renderiza la lista de escenas a MP4; con --preview guarda un PNG por escena."""
    total = sum(d for _, d in scenes)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    if "--preview" in sys.argv:
        start = 0.0
        for i, (fn, dur) in enumerate(scenes):
            frame_at(start + dur - 0.8, scenes).save(os.path.join(os.path.dirname(out), f"_preview_{i}.png"))
            start += dur
        print("previews listos")
        return
    n = int(total * FPS)
    cmd = [imageio_ffmpeg.get_ffmpeg_exe(), "-y", "-loglevel", "error",
           "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
           "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p",
           "-movflags", "+faststart", out]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for i in range(n):
        proc.stdin.write(frame_at(i / FPS, scenes).tobytes())
        if i % 300 == 0:
            print(f"{i}/{n} cuadros", flush=True)
    proc.stdin.close()
    proc.wait()
    print("listo:", out, f"({total:.1f} s)")


if __name__ == "__main__":
    render_video(SCENES, OUT)
