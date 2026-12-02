import zipfile, re, sys, os, html
root = sys.argv[1]; out = sys.argv[2]
os.makedirs(out, exist_ok=True)
def text_of(xml):
    xml = re.sub(r'</w:p>|</a:p>', '\n', xml)
    xml = re.sub(r'<w:tab/>', '\t', xml)
    xml = re.sub(r'<[^>]+>', '', xml)
    return html.unescape(xml)
for dp, dn, fn in os.walk(root):
    for f in fn:
        p = os.path.join(dp, f)
        if f.endswith('.docx'):
            z = zipfile.ZipFile(p)
            t = text_of(z.read('word/document.xml').decode('utf8'))
        elif f.endswith('.pptx'):
            z = zipfile.ZipFile(p)
            slides = sorted([n for n in z.namelist() if re.match(r'ppt/slides/slide\d+\.xml$', n)], key=lambda s: int(re.findall(r'\d+', s)[0]))
            t = '\n'.join(f'=== {s}\n' + text_of(z.read(s).decode('utf8')) for s in slides)
        else:
            continue
        t = re.sub(r'\n\s*\n+', '\n', t)
        name = re.sub(r'[^\w.-]+', '_', f) + '.txt'
        open(os.path.join(out, name), 'w', encoding='utf8').write(t)
        print(len(t), name)
