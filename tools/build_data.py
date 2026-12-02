"""Build JSON data for the SPA from the project's docx/xlsx/csv files.
usage: python -I build_data.py <project_root> <txt_dir> <out_dir>
"""
import sys, os, re, json, glob, csv, datetime
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from xlsx import read_xlsx

ROOT, TXT, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
os.makedirs(os.path.join(OUT, 'datasets'), exist_ok=True)

_real_dump = json.dump
def _js_dump(obj, fh, **kw):
    """Write JSON and a sibling .js file that registers the object on window.FCE_DATA."""
    path = fh.name
    _real_dump(obj, fh, **kw)
    fh.close()
    key = os.path.splitext(os.path.basename(path))[0]
    with open(os.path.splitext(path)[0] + '.js', 'w', encoding='utf8') as js:
        js.write('window.FCE_DATA=window.FCE_DATA||{};window.FCE_DATA[' + json.dumps(key) + ']=')
        _real_dump(obj, js, ensure_ascii=False, separators=(',', ':'))
        js.write(';\n')
json.dump = _js_dump

LIBS = [
    # id, num, file prefix, short, entity, scope, txt name fragment, color
    ('dane-pib', '01', '01_dane1', 'PIB departamental', 'DANE', 'Nacional', 'Libreria_DAX_01_DANE'),
    ('dane-omc', '02', '02_dane2', 'Exportaciones OMC', 'DANE', 'Nacional', 'Libreria_DAX_02_DANE'),
    ('banrep-remesas', '03', '03_banrep', 'Remesas de trabajadores', 'Banco de la República', 'Nacional', 'Libreria_DAX_03_Banrep'),
    ('secop', '04', '04_datosgov', 'Contratos SECOP II', 'datos.gov.co', 'Nacional', 'Libreria_DAX_04_datosgov'),
    ('terridata', '05', '05_terridata', 'Finanzas departamentales', 'DNP – TerriData', 'Nacional', 'Libreria_DAX_05_DNP'),
    ('sfc', '06', '06_sfc', 'Desembolsos y tasas de interés', 'Superintendencia Financiera', 'Nacional', 'Libreria_DAX_06_SFC'),
    ('dian', '07', '07_dian', 'Recaudo por tipo de impuesto', 'DIAN', 'Nacional', 'Libreria_DAX_07_DIAN'),
    ('bm', '08', '08_bm', 'Exportaciones de bienes y servicios', 'Banco Mundial', 'Internacional', 'Libreria_DAX_08_BancoMundial'),
    ('fmi', '09', '09_fmi', 'Saldo de la cuenta corriente', 'FMI – WEO', 'Internacional', 'Libreria_DAX_09_FMI'),
    ('cepal', '10', '10_cepal', 'Inversión extranjera directa neta', 'CEPALSTAT', 'Internacional', 'Libreria_DAX_10_CEPALSTAT'),
    ('ocde', '11', '11_ocde', 'PIB trimestral por componentes', 'OCDE', 'Internacional', 'Libreria_DAX_11_OCDE'),
    ('minhacienda', '12', '12_minhacienda', 'Deuda bruta del Gobierno General', 'Ministerio de Hacienda', 'Nacional', 'Libreria_DAX_12_MinHacienda'),
    ('mincit', '13', None, 'Exportaciones totales, NME y servicios', 'MinCIT · datos.gov.co', 'Nacional', 'Libreria_DAX_13_datos'),
]
LABS = [('lab1', 'sfc', 'Laboratorio_1'), ('lab2', 'dane-pib', 'Laboratorio_2'), ('lab3', 'bm', 'Laboratorio_3')]

def lines_of(fragment):
    p = [f for f in glob.glob(os.path.join(TXT, '*.txt')) if os.path.basename(f).startswith(fragment)][0]
    raw = open(p, encoding='utf8').read().split('\n')
    return [l.strip() for l in raw if l.strip()]

HEAD = re.compile(r'^(\d{1,2})\. (.+)$')
TOCSET = set()

def body_and_toc(L):
    # TOC entries end with tab+page number; body headings don't
    toc = []
    for l in L:
        m = re.match(r'^(?:.*?")?(\d{1,2}\. .+?)\s*(?:PAGEREF \S+ \\h )?\s*\d+$', l.replace('\t', ' '))
        if m and HEAD.match(m.group(1).strip()):
            toc.append(m.group(1).strip())
    titles = [t for t in toc]
    # body begins at the doc title line which is repeated after the TOC: find first body line == "1. Ficha verificada de la fuente"
    start = None
    for i, l in enumerate(L):
        if l.startswith('1. Ficha verificada de la fuente') and not re.search(r'\d+$', l.replace('fuente', '')):
            start = i
            break
    return titles, start

def split_sections(L, start):
    secs, cur = [], None
    # intro: lines before start back to doc title
    intro = []
    j = start - 1
    while j >= 0 and not re.search(r'\t\d+$|\\h \d+$|\s\d+$', L[j]) and not L[j].startswith('Librería DAX FCE con datos reales') and not L[j].upper().startswith('LIBRERÍA DAX FCE') and not L[j].upper().startswith('LABORATORIO'):
        intro.insert(0, L[j]); j -= 1
    title = L[j] if j >= 0 else ''
    for l in L[start:]:
        m = HEAD.match(l)
        if m and (cur is None or int(m.group(1)) == cur['n'] + 1) and len(l) < 140 and (not TOCSET or l in TOCSET):
            cur = {'n': int(m.group(1)), 'title': m.group(2).strip(), 'lines': []}
            secs.append(cur)
        elif cur is not None:
            cur['lines'].append(l)
    return title, intro, secs

def take_pairs(lines, start, stop_pred):
    out, i = [], start
    while i + 1 < len(lines) and not stop_pred(lines[i]):
        out.append([lines[i], lines[i + 1]]); i += 2
    return out, i

def parse_fuente(sec):
    L = sec['lines']
    res = {'intro': [], 'attrs': [], 'campos': [], 'notes': []}
    try:
        a = next(i for i, l in enumerate(L) if l == 'Atributo')
    except StopIteration:
        res['intro'] = L; return res
    res['intro'] = L[:a]
    pairs, i = take_pairs(L, a + 2, lambda l: l.endswith(':'))
    res['attrs'] = pairs
    # campos table: header of 3 after the ':' line
    if i < len(L):
        i += 1
        if i + 2 < len(L) and L[i].startswith('Campo en la fuente'):
            i += 3
            while i + 2 < len(L) and len(L[i]) < 60 and not L[i].endswith('.'):
                res['campos'].append(L[i:i + 3]); i += 3
        res['notes'] = L[i:]
    return res

def parse_calidad(sec):
    L = sec['lines']
    res = {'intro': [], 'controles': [], 'limitaciones': []}
    try:
        r = next(i for i, l in enumerate(L) if l == 'Resultado')
    except StopIteration:
        res['intro'] = L; return res
    res['intro'] = L[:r - 2]
    i = r + 1
    while i + 2 < len(L) and not L[i].lower().startswith('limitaciones'):
        res['controles'].append(L[i:i + 3]); i += 3
    for l in L[i + 1:]:
        m = re.match(r'^([^.:]{3,70})[.:] (.+)$', l)
        res['limitaciones'].append({'t': m.group(1), 'd': m.group(2)} if m else {'t': '', 'd': l})
    return res

def parse_modelo(sec):
    L = sec['lines']
    res = {'intro': [], 'tablas': [], 'decisiones': [], 'pasos': ''}
    try:
        c = next(i for i, l in enumerate(L) if l == 'Columnas')
    except StopIteration:
        res['intro'] = L; return res
    res['intro'] = [l for l in L[:c - 4] if not l.startswith('Figura')]
    i = c + 1
    while i + 4 < len(L) and not L[i].startswith('Decisiones'):
        res['tablas'].append(L[i:i + 5]); i += 5
    for l in L[i + 1:]:
        if l.startswith('Pasos comunes') or l.startswith('Cómo preparar'):
            res['pasos'] += l + ' '
            continue
        m = re.match(r'^([^.:]{3,80})[.:] (.+)$', l)
        res['decisiones'].append({'t': m.group(1), 'd': m.group(2)} if m else {'t': '', 'd': l})
    return res

def parse_resumen(sec):
    L = sec['lines']
    try:
        p = next(i for i, l in enumerate(L) if l.startswith('Pregunta'))
    except StopIteration:
        return {'rows': [], 'nota': ' '.join(L)}
    rows, i = [], p + 1
    while i + 3 < len(L) + 1 and i < len(L) and L[i].startswith('DAX-'):
        rows.append(L[i:i + 4]); i += 4
    return {'rows': rows, 'nota': ' '.join(L[i:])}

FIELD = re.compile(r'^(1[0-6]|[1-9])\. (Identificador|Nombre|Objetivo analítico|Pregunta de negocio|Fórmula.*|Tabla donde crearla|Dependencias|Requisitos del modelo|Descripción línea por línea|Contextos relevantes|Ejemplo de visualización|Resultado esperado|Validación independiente|Errores frecuentes|Rendimiento|Compatibilidad)$')

def parse_ficha(sec):
    L = sec['lines']
    m = re.match(r'^Ficha (\S+) · (.+)$', sec['title'])
    fid, name = (m.group(1), m.group(2)) if m else ('', sec['title'])
    try:
        c = next(i for i, l in enumerate(L) if l == 'Campo')
    except StopIteration:
        c = len(L)
    pre = L[:c]
    formula, lead = [], []
    in_f = False
    for l in pre:
        if l.startswith('Fórmula DAX completa'):
            in_f = True; continue
        if not in_f and re.match(r'^.{2,80} =\s*$', l):
            in_f = True
        if in_f:
            formula.append(l)
        else:
            lead.append(l)
    # restore indentation for formula (docx lost leading spaces after strip) -> re-indent by parens
    fields = {}
    key = None
    for l in L[c + 2:]:
        fm = FIELD.match(l)
        if fm:
            key = fm.group(2); fields[key] = ''
        elif key:
            fields[key] = (fields[key] + ' ' + l).strip()
    return {'id': fid, 'name': name, 'formula': reindent(formula), 'lead': lead, 'fields': fields}

def reindent(lines):
    out, depth = [], 0
    for i, l in enumerate(lines):
        s = l.strip()
        d = depth
        if s.startswith(')'):
            d = max(0, depth - 1)
        if i == 0:
            d = 0
        elif d == 0 and not re.match(r'^(VAR|RETURN|\w.* =$)', s):
            d = 1
        if s.startswith('RETURN') or s.startswith('VAR'):
            d = 0
        out.append('    ' * d + s)
        depth += s.count('(') - s.count(')')
        if depth < 0: depth = 0
    return '\n'.join(out)

def parse_table(L, header_last, ncols):
    try:
        h = next(i for i, l in enumerate(L) if l == header_last)
    except StopIteration:
        return [], L
    rows, i = [], h + 1
    while i + ncols - 1 < len(L):
        chunk = L[i:i + ncols]
        if ncols >= 4 and not (chunk[0].isdigit() or chunk[0].startswith('DAX-')):
            break
        rows.append(chunk); i += ncols
    return rows, L[:max(0, h - ncols + 1)] + L[i:]

def paragraphs(sec):
    out = []
    for l in sec['lines']:
        m = re.match(r'^([^.:]{3,70})[.:] (.+)$', l)
        out.append({'t': m.group(1), 'd': m.group(2)} if m else {'t': '', 'd': l})
    return out

def parse_doc(fragment):
    L = lines_of(fragment)
    toc, start = body_and_toc(L)
    global TOCSET
    TOCSET = set(toc)
    title, intro, secs = split_sections(L, start)
    doc = {'title': title, 'intro': intro, 'fuente': None, 'calidad': None, 'modelo': None, 'resumen': None,
           'fichas': [], 'hallazgos': [], 'conclusiones': [], 'ejecucion': None, 'normalizacion': [], 'banco': [], 'referencias': []}
    for s in secs:
        t = s['title']
        if t.startswith('Ficha verificada'): doc['fuente'] = parse_fuente(s)
        elif t.startswith('Calidad y vigencia'): doc['calidad'] = parse_calidad(s)
        elif t.startswith('Modelo de datos'): doc['modelo'] = parse_modelo(s)
        elif t.startswith('Resumen de la librería'): doc['resumen'] = parse_resumen(s)
        elif t.startswith('Ficha '): doc['fichas'].append(parse_ficha(s))
        elif t.startswith('Hallazgos'): doc['hallazgos'] = paragraphs(s)
        elif t.startswith('Conclusiones'): doc['conclusiones'] = paragraphs(s)
        elif t.startswith('Datos de origen'): doc['normalizacion'] = s['lines']
        elif t.startswith('Ejecución'):
            rows, rest = parse_table(s['lines'], 'Observación', 4)
            doc['ejecucion'] = {'rows': rows, 'texto': rest}
        elif t.startswith('Banco de datasets'):
            n = 7 if 'Variables' in s['lines'] else 6
            rows, rest = parse_table(s['lines'], 'Uso académico', n)
            if n == 6:
                rows = [r[:4] + [''] + r[4:] for r in rows]
            doc['banco'] = rows
        elif t.startswith('Referencias'):
            doc['referencias'] = s['lines']
    return doc

def xl_date(v):
    if isinstance(v, (int, float)):
        return (datetime.date(1899, 12, 30) + datetime.timedelta(days=int(v))).isoformat()
    return v

def load_dataset(prefix):
    p = glob.glob(os.path.join(ROOT, 'Librería DAX FCE', '**', prefix + '_2_normalizado_modelo.xlsx'), recursive=True)[0]
    wb = read_xlsx(p)
    tables, leeme, dic = {}, [], []
    for name, rows in wb.items():
        rows = [r for r in rows if any(c is not None for c in r)]
        if name == 'LEEME':
            leeme = [[str(c) if c is not None else '' for c in r[:2]] for r in rows[1:]]
        elif name == 'diccionario':
            dic = [[c if c is not None else '' for c in r[:4]] for r in rows[1:]]
        elif name == 'dim_calendario':
            tables[name] = {'rows': len(rows) - 1, 'cols': rows[0], 'first': xl_date(rows[1][0]), 'last': xl_date(rows[-1][0])}
        else:
            cols = rows[0]
            data = []
            for r in rows[1:]:
                r = list(r) + [None] * (len(cols) - len(r))
                r = r[:len(cols)]
                if cols[0] == 'fecha':
                    r[0] = xl_date(r[0])
                data.append(r)
            tables[name] = {'cols': cols, 'data': data}
    return {'leeme': leeme, 'diccionario': dic, 'tables': tables, 'file': os.path.relpath(p, ROOT).replace('\\', '/')}

def load_mincit():
    p = os.path.join(ROOT, 'Librería DAX FCE', 'Libreria DAX - (MinCIT, datos.gov.co)', 'exportaciones_nme_normalizada.csv')
    with open(p, encoding='utf8') as f:
        rows = list(csv.reader(f))
    ren = {'valor_exportaciones_totales_bienes': 'valor_bienes', 'valor_exportaciones_nme': 'valor_bienes_nme',
           'exportaciones_servicios': 'valor_servicios', 'valor_exportaciones_nme_mas_servicios': 'valor_nme_con_servicios',
           'valor_exportaciones_totales_mas_servicios': 'valor_total', 'porcentaje_nme_mas_servicios_sobre_total': 'participacion_nme_pct'}
    cols = [ren.get(c, c) for c in rows[0]]
    data = []
    for r in rows[1:]:
        data.append([r[0], r[1]] + [float(x) if '.' in x else int(x) for x in r[2:]])
    return {'leeme': [['Dataset', 'Exportaciones No Minero Energéticas – NME (MinCIT, datos.gov.co, vwqt-xc3z)'],
                      ['Modelo', 'Una tabla de hechos trimestral + dim_calendario']],
            'diccionario': [], 'tables': {'fact_exportaciones': {'cols': cols, 'data': data},
                                          'dim_calendario': {'rows': 9862, 'cols': ['fecha', 'anio', 'trimestre', 'anio_trimestre', 'mes', 'anio_mes', 'es_fin_trimestre'], 'first': '2000-01-01', 'last': '2026-12-31'}},
            'file': os.path.relpath(p, ROOT).replace('\\', '/')}

catalog = []
for lid, num, prefix, short, entity, scope, frag in LIBS:
    doc = parse_doc(frag)
    ds = load_mincit() if lid == 'mincit' else load_dataset(prefix)
    rec = {'id': lid, 'num': num, 'short': short, 'entity': entity, 'scope': scope, 'doc': doc, 'dataset': ds}
    json.dump(rec, open(os.path.join(OUT, 'datasets', lid + '.json'), 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
    fact = [k for k in ds['tables'] if k.startswith('fact_')]
    catalog.append({'id': lid, 'num': num, 'short': short, 'entity': entity, 'scope': scope, 'title': doc['title'],
                    'nfichas': len(doc['fichas']), 'facts': fact,
                    'rows': sum(len(ds['tables'][f]['data']) for f in fact),
                    'range': [min(r[0] for f in fact for r in ds['tables'][f]['data']), max(r[0] for f in fact for r in ds['tables'][f]['data'])],
                    'medidas': [[f['id'], f['name']] for f in doc['fichas']]})
    print(lid, 'fichas', len(doc['fichas']), 'attrs', len((doc['fuente'] or {}).get('attrs', [])),
          'ctrl', len((doc['calidad'] or {}).get('controles', [])), 'tablas', len((doc['modelo'] or {}).get('tablas', [])),
          'hall', len(doc['hallazgos']), 'banco', len(doc['banco']), 'facts', fact)

labs = []
for labid, lib, frag in LABS:
    doc = parse_doc(frag)
    labs.append({'id': labid, 'lib': lib, 'title': doc['title'], 'normalizacion': doc['normalizacion'],
                 'ejecucion': doc['ejecucion'], 'hallazgos': doc['hallazgos'], 'conclusiones': doc['conclusiones'],
                 'calidad': doc['calidad'], 'nfichas': len(doc['fichas'])})
    print(labid, doc['title'][:60], 'ejec', len((doc['ejecucion'] or {}).get('rows', [])), 'concl', len(doc['conclusiones']))

def human(n):
    for u in ['B', 'KB', 'MB', 'GB']:
        if n < 1024 or u == 'GB':
            return (f'{n:.0f} {u}' if u in ('B', 'KB') else f'{n:.1f} {u}').replace('.', ',')
        n /= 1024

def kind_of(name, folder_files):
    n = name.lower()
    if n.endswith('.docx'): return 'Documento de la librería (Word)'
    if n.endswith('.pbix'): return 'Modelo Power BI (.pbix)'
    if '_1_crudo' in n: return 'Datos crudos (formato de origen)'
    if '_2_normalizado' in n or 'normalizada' in n: return 'Datos normalizados para el modelo'
    if n.endswith(('.xlsx', '.xls', '.csv')): return 'Descarga original de la fuente'
    return 'Archivo'

def list_files(folder):
    out = []
    for fn in sorted(os.listdir(folder)):
        p = os.path.join(folder, fn)
        if os.path.isfile(p):
            out.append({'path': os.path.relpath(p, ROOT).replace('\\', '/'), 'kind': kind_of(fn, None), 'size': human(os.path.getsize(p))})
    order = {'Documento de la librería (Word)': 0, 'Modelo Power BI (.pbix)': 1, 'Datos normalizados para el modelo': 2, 'Datos crudos (formato de origen)': 3}
    out.sort(key=lambda f: order.get(f['kind'], 4))
    return out

files = {}
for lid, num, prefix, *_ in LIBS:
    rec = json.load(open(os.path.join(OUT, 'datasets', lid + '.json'), encoding='utf8'))
    files[lid] = list_files(os.path.join(ROOT, os.path.dirname(rec['dataset']['file'])))
for labid, lib, frag in LABS:
    n = labid[-1]
    folder = glob.glob(os.path.join(ROOT, 'Laboratorios DAX', f'Laboratorio_{n}_*'))[0]
    files[labid] = list_files(folder)

json.dump({'catalog': catalog, 'labs': labs, 'files': files},open(os.path.join(OUT, 'catalog.json'), 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))

# synthetic guide model
G = os.path.join(ROOT, 'Guía de modelado de datos y DAX')
def rcsv(n):
    with open(os.path.join(G, n), encoding='utf8') as f:
        rows = list(csv.reader(f))
    return {'cols': rows[0], 'data': rows[1:]}
guia = {k: rcsv(k + '.csv') for k in ['dim_departamento', 'dim_rubro', 'fact_finanzas_publicas', 'fact_ipc', 'fact_mercado_laboral']}
guia['control'] = open(os.path.join(G, 'valores_control.txt'), encoding='utf8').read()
json.dump(guia, open(os.path.join(OUT, 'guia_modelo.json'), 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
print('ok')
