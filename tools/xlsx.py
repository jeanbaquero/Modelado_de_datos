import zipfile, re, html

def col_idx(ref):
    letters = re.match(r'[A-Z]+', ref).group(0)
    n = 0
    for ch in letters:
        n = n * 26 + (ord(ch) - 64)
    return n - 1

def read_xlsx(path):
    """Return {sheet_name: [rows as lists]}"""
    z = zipfile.ZipFile(path)
    names = z.namelist()
    ss = []
    if 'xl/sharedStrings.xml' in names:
        x = z.read('xl/sharedStrings.xml').decode('utf8')
        for si in re.findall(r'<si>(.*?)</si>', x, re.S):
            ss.append(html.unescape(''.join(re.findall(r'<t[^>]*>(.*?)</t>', si, re.S))))
    wb = z.read('xl/workbook.xml').decode('utf8')
    rels = z.read('xl/_rels/workbook.xml.rels').decode('utf8')
    relmap = {}
    for m in re.finditer(r'<Relationship [^>]*>', rels):
        tag = m.group(0)
        rid = re.search(r'Id="([^"]+)"', tag).group(1)
        tgt = re.search(r'Target="([^"]+)"', tag).group(1)
        relmap[rid] = tgt
    out = {}
    for m in re.finditer(r'<sheet [^>]*>', wb):
        tag = m.group(0)
        name = html.unescape(re.search(r'name="([^"]+)"', tag).group(1))
        rid = re.search(r'r:id="([^"]+)"', tag).group(1)
        tgt = relmap[rid].lstrip('/')
        if not tgt.startswith('xl/'):
            tgt = 'xl/' + tgt
        x = z.read(tgt).decode('utf8')
        rows = []
        for rm in re.finditer(r'<row[^>]*>(.*?)</row>', x, re.S):
            row = []
            for cm in re.finditer(r'<c ([^>]*?)(?:/>|>(.*?)</c>)', rm.group(1), re.S):
                attrs, inner = cm.group(1), cm.group(2) or ''
                ref = re.search(r'r="([A-Z]+\d+)"', attrs)
                ci = col_idx(ref.group(1)) if ref else len(row)
                t = re.search(r't="([^"]+)"', attrs)
                t = t.group(1) if t else 'n'
                v = re.search(r'<v>(.*?)</v>', inner, re.S)
                val = None
                if t == 's' and v:
                    val = ss[int(v.group(1))]
                elif t == 'inlineStr':
                    val = html.unescape(''.join(re.findall(r'<t[^>]*>(.*?)</t>', inner, re.S)))
                elif v:
                    s = html.unescape(v.group(1))
                    if t in ('str', 'e'):
                        val = s
                    elif t == 'b':
                        val = s == '1'
                    else:
                        try:
                            f = float(s)
                            val = int(f) if f.is_integer() else f
                        except ValueError:
                            val = s
                while len(row) < ci:
                    row.append(None)
                row.append(val)
            rows.append(row)
        out[name] = rows
    return out
