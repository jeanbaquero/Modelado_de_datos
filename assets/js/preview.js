window.FCE = window.FCE || {};
/* Vista previa de archivos descargables (Word, Excel/CSV, Power BI y texto).
   Los datos de cada vista previa se generan con tools/build_previews.ps1 en data/previews/. */
(function () {
  'use strict';
  const BASE = 'data/previews/';
  let indexP = null;
  const loaded = {};
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const href = (p) => p.split('/').map(encodeURIComponent).join('/');
  const ver = () => { const s = document.querySelector('script[src*="preview.js"]'); const m = s && s.src.match(/\?v=([^&]+)/); return m ? '?v=' + m[1] : ''; };

  function load(src) {
    if (loaded[src]) return loaded[src];
    return (loaded[src] = new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = src + ver(); s.onload = res; s.onerror = () => { delete loaded[src]; rej(new Error('No se pudo cargar ' + src)); };
      document.head.appendChild(s);
    }));
  }
  const index = () => indexP || (indexP = load(BASE + 'index.js').then(() => window.FCE_PREVIEWS || {}));

  const KIND = {
    doc: { label: 'Documento de Word', ico: 'W', cls: 'doc' },
    sheet: { label: 'Hoja de cálculo', ico: 'X', cls: 'sheet' },
    pbix: { label: 'Informe de Power BI', ico: 'BI', cls: 'pbix' },
    text: { label: 'Archivo de texto', ico: '</>', cls: 'text' }
  };
  const extKind = (p) => /\.docx?$/i.test(p) ? 'doc' : /\.(xlsx?|csv)$/i.test(p) ? 'sheet' : /\.pbix$/i.test(p) ? 'pbix' : 'text';

  // ---------- Ventana ----------
  let box, lastFocus;
  function shell(path, kind) {
    const name = path.split('/').pop(), k = KIND[kind];
    close(true);
    lastFocus = document.activeElement;
    box = document.createElement('div');
    box.className = 'pv';
    box.innerHTML = `<div class="pv__backdrop" data-close></div>
      <div class="pv__panel" role="dialog" aria-modal="true" aria-label="Vista previa de ${esc(name)}">
        <header class="pv__head">
          <span class="pv__badge pv__badge--${k.cls}">${k.ico}</span>
          <div class="pv__title"><b title="${esc(name)}">${esc(name)}</b><small id="pvSub">Vista previa · ${k.label}</small></div>
          <a class="btn btn--primary btn--sm" href="${href(path) + ver()}" download>${FCE.ui.icon('download')}Descargar</a>
          <button class="pv__x" type="button" data-close aria-label="Cerrar vista previa">×</button>
        </header>
        <div class="pv__body" id="pvBody"><div class="pv__loading"><span class="spin"></span>Cargando vista previa…</div></div>
      </div>`;
    document.body.appendChild(box);
    document.body.classList.add('pv-open');
    box.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) close(); });
    box.querySelector('.pv__x').focus();
    return box.querySelector('#pvBody');
  }
  function close(silent) {
    if (!box) return;
    box.remove(); box = null;
    document.body.classList.remove('pv-open');
    if (!silent && lastFocus && lastFocus.focus) lastFocus.focus();
  }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && box) close(); });

  async function open(path) {
    const kind = extKind(path);
    const body = shell(path, kind);
    const sub = box.querySelector('#pvSub');
    try {
      const idx = await index();
      const it = idx[path];
      if (!it) throw new Error('Este archivo aún no tiene vista previa.');
      if (it.type === 'doc') return doc(body, sub, it);
      await load(BASE + it.id + '.js');
      const data = (window.FCE_PREV || {})[it.id];
      if (it.type === 'sheet') return sheet(body, sub, data, path);
      if (it.type === 'pbix') return pbix(body, sub, data);
      return text(body, sub, data, it);
    } catch (err) {
      body.innerHTML = '<div class="pv__empty">' + esc(err.message) + '<br><span class="small muted">Puedes descargarlo con el botón «Descargar».</span></div>';
    }
  }

  // ---------- Word: primera página ----------
  function doc(body, sub, it) {
    const imgs = it.imgs && it.imgs.length ? it.imgs : [it.img];
    sub.textContent = 'Vista previa · ' + (imgs.length > 1 ? 'Páginas 1 y 2' : 'Página 1') + (it.pages ? ' de ' + it.pages : '');
    body.innerHTML = `<div class="pv-doc">${imgs.map((src, i) =>
      `<img class="pv-doc__page" src="${BASE + src + ver()}" width="${it.w}" height="${it.h}" alt="Página ${i + 1} del documento">`).join('')}</div>`;
  }

  // ---------- Excel / CSV: hoja ----------
  function sheet(body, sub, data, path) {
    const csv = /\.csv$/i.test(path);
    let cur = 0;
    function paint() {
      const s = data.sheets[cur];
      const ptToPx = (w) => Math.max(48, Math.min(360, Math.round(w * 1.333)));
      const widths = s.cols.map((_, i) => s.widths && s.widths[i] ? ptToPx(s.widths[i]) : (csv ? 140 : 90));
      const head = '<tr><th class="pv-x__corner"></th>' + s.cols.map((c, i) => `<th style="width:${widths[i]}px;min-width:${widths[i]}px">${c}</th>`).join('') + '</tr>';
      const rows = s.rows.map((r, ri) => '<tr><th>' + (ri + 1) + '</th>' + r.map((c) => {
        if (c.mh) return '';
        const st = (c.f ? 'background:' + c.f + ';' : '') + (c.c ? 'color:' + c.c + ';' : '') + (c.b ? 'font-weight:700;' : '');
        return `<td${c.ms > 1 ? ' colspan="' + c.ms + '"' : ''}${c.n ? ' class="n"' : ''}${st ? ' style="' + st + '"' : ''} title="${esc(c.t)}">${esc(c.t)}</td>`;
      }).join('') + '</tr>').join('');
      const tabs = data.names.map((n, i) => `<button type="button" class="pv-x__tab${i === cur ? ' on' : ''}" data-s="${i}"${i < data.sheets.length ? '' : ' disabled title="Vista previa no incluida"'}>${esc(n)}</button>`).join('');
      body.innerHTML = `<div class="pv-x">
          <div class="pv-x__bar"><span class="pv-x__ref">A1</span><span class="pv-x__fx">fx</span><span class="pv-x__val" id="pvVal">${esc((s.rows[0] && s.rows[0][0] && s.rows[0][0].t) || '')}</span></div>
          <div class="pv-x__grid"><table>${head}${rows}</table></div>
          <div class="pv-x__tabs">${tabs}</div>
        </div>`;
      const more = s.totalRows > s.rows.length || s.totalCols > s.cols.length;
      sub.textContent = 'Vista previa · ' + (csv ? 'CSV' : 'Excel') + ' · ' + (data.names.length > 1 ? data.names.length + ' hojas · ' : '') +
        (more ? 'primeras ' + s.rows.length + ' de ' + s.totalRows.toLocaleString('es-CO') + ' filas y ' + s.cols.length + ' de ' + s.totalCols + ' columnas' : s.totalRows + ' filas');
      body.querySelector('.pv-x__tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-s]'); if (b && !b.disabled) { cur = +b.dataset.s; paint(); } });
      const grid = body.querySelector('.pv-x__grid');
      grid.addEventListener('click', (e) => {
        const td = e.target.closest('td'); if (!td) return;
        grid.querySelectorAll('td.sel').forEach((x) => x.classList.remove('sel')); td.classList.add('sel');
        const tr = td.parentElement, r = [...tr.parentElement.children].indexOf(tr), col = s.cols[[...tr.children].indexOf(td) - 1] || '';
        body.querySelector('.pv-x__ref').textContent = col + r; body.querySelector('#pvVal').textContent = td.title;
      });
    }
    paint();
  }

  // ---------- Power BI: lienzo y modelo ----------
  const VIS = { card: 'Tarjeta', cardVisual: 'Tarjeta', multiRowCard: 'Tarjeta de varias filas', tableEx: 'Tabla', pivotTable: 'Matriz', lineChart: 'Gráfico de líneas', clusteredColumnChart: 'Columnas agrupadas', columnChart: 'Columnas', clusteredBarChart: 'Barras agrupadas', barChart: 'Barras', pieChart: 'Circular', donutChart: 'Anillo', slicer: 'Segmentación', map: 'Mapa', filledMap: 'Mapa coroplético', textbox: 'Cuadro de texto', areaChart: 'Áreas', lineClusteredColumnComboChart: 'Líneas y columnas', scatterChart: 'Dispersión', kpi: 'KPI', gauge: 'Medidor', waterfallChart: 'Cascada', treemap: 'Mapa de árbol' };
  function pbix(body, sub, data) {
    const pages = data.pages && data.pages.length ? data.pages : [{ name: 'Página 1', w: 1280, h: 720, visuals: [] }];
    const tables = (data.tables || []).slice().sort((a, b) => (a.name === 'Medidas') - (b.name === 'Medidas') || a.name.localeCompare(b.name));
    let view = 'report', cur = 0;
    const tIco = (n) => n === 'Medidas' ? '<svg viewBox="0 0 16 16"><rect x="2" y="2" width="12" height="12" rx="2"/><path d="M5 6h6M5 10h6"/></svg>' : '<svg viewBox="0 0 16 16"><rect x="2" y="3" width="12" height="10" rx="1.5"/><path d="M2 7h12M6 7v6"/></svg>';
    function canvas() {
      const p = pages[cur];
      if (p.img) return `<div class="pv-bi__stage"><div class="pv-bi__page pv-bi__page--img" style="aspect-ratio:${p.w}/${p.h}"><img src="${BASE + p.img}?v=${p.v || ''}" alt="Lienzo del informe: ${esc(p.name)}"></div></div>
        <div class="pv-bi__pages">${pages.map((pg, i) => `<button type="button" class="${i === cur ? 'on' : ''}" data-p="${i}">${esc(pg.name)}</button>`).join('')}<span class="pv-bi__plus">+</span></div>`;
      const vis =(p.visuals || []).map((v) => `<div class="pv-bi__vis" style="left:${v.x / p.w * 100}%;top:${v.y / p.h * 100}%;width:${v.w / p.w * 100}%;height:${v.h / p.h * 100}%"><span>${esc(VIS[v.type] || v.type || 'Objeto visual')}</span></div>`).join('');
      return `<div class="pv-bi__stage"><div class="pv-bi__page" style="aspect-ratio:${p.w}/${p.h}">${vis || `<div class="pv-bi__blank"><svg viewBox="0 0 48 48"><rect x="6" y="10" width="36" height="28" rx="3"/><path d="M14 32V24M22 32V18M30 32v-6M38 32V21"/></svg><b>Lienzo en blanco</b><span>El informe trae el modelo de datos listo; los objetos visuales se construyen durante el laboratorio.</span></div>`}</div></div>
        <div class="pv-bi__pages">${pages.map((pg, i) => `<button type="button" class="${i === cur ? 'on' : ''}" data-p="${i}">${esc(pg.name)}</button>`).join('')}<span class="pv-bi__plus">+</span></div>`;
    }
    function model() {
      if (!tables.length) return '<div class="pv__empty">El archivo no incluye el diagrama del modelo.</div>';
      const minX = Math.min(...tables.map((t) => t.x)), minY = Math.min(...tables.map((t) => t.y));
      const W = Math.max(...tables.map((t) => t.x - minX + t.w)) + 40, H = Math.max(...tables.map((t) => t.y - minY + t.h)) + 40;
      return `<div class="pv-bi__stage pv-bi__stage--model"><div class="pv-bi__model" style="aspect-ratio:${W}/${H}">${tables.map((t) => `<div class="pv-bi__node${t.name === 'Medidas' ? ' m' : /^fact/i.test(t.name) ? ' f' : ''}" style="left:${(t.x - minX + 20) / W * 100}%;top:${(t.y - minY + 20) / H * 100}%;width:${t.w / W * 100}%;height:${t.h / H * 100}%"><b>${tIco(t.name)}${esc(t.name)}</b></div>`).join('')}</div></div>`;
    }
    function paint() {
      body.innerHTML = `<div class="pv-bi">
        <div class="pv-bi__ribbon"><span class="pv-bi__logo">Power BI</span><span>Inicio</span><span>Insertar</span><span>Modelado</span><span>Ver</span></div>
        <div class="pv-bi__main">
          <nav class="pv-bi__rail" aria-label="Vistas">
            <button type="button" class="${view === 'report' ? 'on' : ''}" data-v="report" title="Vista de informe"><svg viewBox="0 0 20 20"><path d="M4 16V9M9 16V4M14 16v-5"/></svg></button>
            <button type="button" class="${view === 'model' ? 'on' : ''}" data-v="model" title="Vista de modelo"><svg viewBox="0 0 20 20"><rect x="2" y="3" width="6" height="5" rx="1"/><rect x="12" y="3" width="6" height="5" rx="1"/><rect x="7" y="12" width="6" height="5" rx="1"/><path d="M5 8v2h10V8M10 10v2"/></svg></button>
          </nav>
          <div class="pv-bi__center">${view === 'report' ? canvas() : model()}</div>
          <aside class="pv-bi__data"><h4>Datos</h4>${tables.map((t) => `<div class="pv-bi__t">${tIco(t.name)}<span>${esc(t.name)}</span></div>`).join('') || '<p class="small muted">Sin tablas</p>'}</aside>
        </div></div>`;
      const nv = (pages[cur].visuals || []).length;
      sub.textContent = 'Vista previa · Power BI · ' + (view === 'report' ? pages[cur].name + ' · ' + (nv ? nv + ' objetos visuales' : 'lienzo en blanco') : 'Vista de modelo · ' + tables.length + ' tablas');
      body.querySelector('.pv-bi').addEventListener('click', (e) => {
        const v = e.target.closest('[data-v]'), p = e.target.closest('[data-p]');
        if (v) { view = v.dataset.v; paint(); } else if (p) { cur = +p.dataset.p; paint(); }
      });
    }
    paint();
  }

  // ---------- Texto / código ----------
  function text(body, sub, data, it) {
    const lines = data.text.split('\n');
    sub.textContent = 'Vista previa · ' + (data.total > lines.length ? 'primeras ' + lines.length + ' de ' + data.total + ' líneas' : data.total + ' líneas');
    body.innerHTML = '<div class="pv-txt"><pre>' + lines.map((l, i) => '<span class="ln">' + (i + 1) + '</span>' + esc(l)).join('\n') + '</pre></div>';
  }

  // ---------- Tarjeta de archivo reutilizable ----------
  function card(f, ico) {
    const name = f.path.split('/').pop();
    return `<div class="card file-card">
      <button type="button" class="file-card__main" data-preview="${esc(f.path)}" title="Ver vista previa">
        <span class="pv__badge pv__badge--${KIND[extKind(f.path)].cls}">${KIND[extKind(f.path)].ico}</span>
        <span class="file-card__txt"><b>${esc(name)}</b><small>${esc(f.kind || '')}${f.size ? ' · ' + esc(f.size) : ''}</small></span>
      </button>
      <div class="file-card__act">
        <button type="button" class="btn btn--soft btn--sm" data-preview="${esc(f.path)}">${eye}Vista previa</button>
        <a class="btn btn--outline btn--sm" href="${href(f.path) + ver()}" download>${FCE.ui.icon('download')}Descargar</a>
      </div></div>`;
  }
  const eye = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';

  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-preview]');
    if (!t || (box && box.contains(t))) return;
    e.preventDefault();
    open(t.dataset.preview);
  });

  FCE.preview = { open, close, card, eye };
})();
