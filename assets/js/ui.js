/* Utilidades de interfaz: plantillas, gráficos, código DAX, tablas y diagramas. */
window.FCE = window.FCE || {};
(function () {
  'use strict';
  const E = () => FCE.engine;

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const cssVar = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const isDark = () => {
    const t = document.documentElement.getAttribute('data-theme');
    if (t) return t === 'dark';
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  };
  // Ruta relativa a un archivo del repositorio (con espacios / tildes)
  const fileHref = (p) => p.split('/').map(encodeURIComponent).join('/');

  // ---------- Iconos ----------
  const ICONS = {
    teach: '<path d="M3 7l9-4 9 4-9 4-9-4z"/><path d="M7 9v5c0 1.7 2.2 3 5 3s5-1.3 5-3V9"/>',
    student: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
    monitor: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
    db: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    code: '<path d="M8 6l-6 6 6 6M16 6l6 6-6 6"/>',
    flask: '<path d="M9 3h6M10 3v6L4 19a2 2 0 0 0 1.7 3h12.6a2 2 0 0 0 1.7-3L14 9V3"/>',
    book: '<path d="M4 4h10a4 4 0 0 1 4 4v12H8a4 4 0 0 1-4-4z"/><path d="M4 16a4 4 0 0 1 4-4h10"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/>',
    flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    back: '<path d="M19 12H5M11 18l-6-6 6-6"/>',
    download: '<path d="M12 3v12M6 11l6 6 6-6M4 21h16"/>',
    copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
    check: '<path d="M5 12l5 5 9-10"/>',
    table: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 4v16"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-3.5 3-5.5 7-5.5s7 2 7 5.5"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M22 20c0-2.6-1.6-4.4-4-5.1"/>',
    link: '<path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/>'
  };
  const icon = (n) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[n] || '') + '</svg>';

  // ---------- Toast / copiar ----------
  let toastT;
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2200);
  }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); toast('Copiado al portapapeles'); }
    catch (e) {
      const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); toast('Copiado al portapapeles'); } catch (_) { toast('No se pudo copiar'); }
      ta.remove();
    }
  }

  // ---------- DAX ----------
  const DAX_FN = 'CALCULATE|SUM|SUMX|AVERAGEX|AVERAGE|VALUES|DIVIDE|IF|ISBLANK|NOT|SAMEPERIODLASTYEAR|TOTALYTD|REMOVEFILTERS|ALL|HASONEVALUE|RANKX|DATESINPERIOD|EOMONTH|MAX|MAXX|MIN|MINX|FILTER|LASTNONBLANKVALUE|COUNTROWS|KEEPFILTERS|FALSE|TRUE|DATE|YEAR|DATEADD|PARALLELPERIOD|DISTINCTCOUNT|RELATED|SWITCH|SELECTEDVALUE|USERELATIONSHIP|LASTDATE|BLANK|ABS|ROUND';
  function highlightDAX(code) {
    const re = new RegExp('(//[^\\n]*)|("[^"]*")|(\\b(?:VAR|RETURN|DESC|ASC|SKIP|DENSE|QUARTER|MONTH|YEAR|DAY)\\b(?!\\s*\\())|(\\b(?:' + DAX_FN + ')\\b(?=\\s*\\())|(\\[[^\\]]+\\])|(\\b[a-z_][\\w]*(?=\\[))|(\\b\\d+(?:\\.\\d+)?\\b)', 'g');
    let out = '', last = 0, m;
    while ((m = re.exec(code))) {
      out += esc(code.slice(last, m.index));
      const t = esc(m[0]);
      if (m[1]) out += '<span class="c">' + t + '</span>';
      else if (m[2]) out += '<span class="s">' + t + '</span>';
      else if (m[3]) out += '<span class="k">' + t + '</span>';
      else if (m[4]) out += '<span class="f">' + t + '</span>';
      else if (m[5]) out += '<span class="m">' + t + '</span>';
      else if (m[6]) out += '<span class="tc">' + t + '</span>';
      else if (m[7]) out += '<span class="n">' + t + '</span>';
      last = re.lastIndex;
    }
    out += esc(code.slice(last));
    // nombre de la medida (primera línea antes de =)
    return out.replace(/^([^\n=<]+?)(\s*=)/, '<span class="k">$1</span>$2');
  }
  function codeBlock(code) {
    const id = 'c' + Math.random().toString(36).slice(2, 8);
    return '<div class="code"><button class="copy" data-copy="' + id + '">Copiar</button><pre id="' + id + '">' + highlightDAX(code) + '</pre></div>';
  }
  function daxFunctions(code) {
    const re = new RegExp('\\b(' + DAX_FN + ')\\b(?=\\s*\\()', 'g');
    return [...new Set((code.match(re) || []))];
  }

  // ---------- ECharts ----------
  const charts = new Set();
  function chartTheme() {
    const dark = isDark();
    return {
      text: dark ? '#a9b7cc' : '#4a5970', grid: dark ? '#22314b' : '#e9eef5', axis: dark ? '#2e4061' : '#cdd6e4',
      tooltipBg: dark ? '#16223a' : '#ffffff', tooltipBorder: dark ? '#2e4061' : '#e1e7f0', title: dark ? '#e8eef8' : '#0f1b2d'
    };
  }
  function makeChart(el, option) {
    if (!window.echarts) { el.innerHTML = '<div class="empty">No se pudo cargar la librería de gráficos (requiere conexión a internet).</div>'; return null; }
    const old = echarts.getInstanceByDom(el); if (old) old.dispose();
    const c = echarts.init(el, null, { renderer: 'canvas' });
    c.setOption(baseOption(option));
    charts.add(c);
    return c;
  }
  function baseOption(o) {
    const th = chartTheme();
    const ax = (a) => a && Object.assign({
      axisLine: { lineStyle: { color: th.axis } }, axisTick: { show: false },
      axisLabel: { color: th.text, fontFamily: 'Inter', fontSize: 11 },
      splitLine: { lineStyle: { color: th.grid } }, nameTextStyle: { color: th.text }
    }, a);
    const fixAx = (a) => Array.isArray(a) ? a.map(ax) : ax(a);
    const noLegend = o.legend === false;
    const out = Object.assign({ color: E().PALETTE, backgroundColor: 'transparent', animationDuration: 700, textStyle: { fontFamily: 'Inter', color: th.text } }, o);
    if (o.xAxis) out.xAxis = fixAx(o.xAxis);
    if (o.yAxis) out.yAxis = fixAx(o.yAxis);
    out.tooltip = Object.assign({ trigger: 'axis', backgroundColor: th.tooltipBg, borderColor: th.tooltipBorder, textStyle: { color: th.title, fontSize: 12 }, confine: true }, o.tooltip || {});
    out.legend = noLegend ? { show: false } : Object.assign({ type: 'scroll', bottom: 0, textStyle: { color: th.text, fontSize: 11 }, icon: 'roundRect', itemWidth: 12, itemHeight: 8, pageIconColor: th.text, pageTextStyle: { color: th.text } }, o.legend || {});
    out.grid = Object.assign({ left: 8, right: 16, top: 24, bottom: noLegend ? 8 : 40, containLabel: true }, o.grid || {});
    return out;
  }
  function disposeCharts() { charts.forEach(c => { try { c.dispose(); } catch (e) {} }); charts.clear(); }
  window.addEventListener('resize', () => charts.forEach(c => { try { c.resize(); } catch (e) {} }));

  // Sparkline SVG liviano (sin ECharts)
  function sparkline(vals, color) {
    const v = vals.filter(x => x != null);
    if (v.length < 2) return '';
    const w = 220, h = 46, min = Math.min(...v), max = Math.max(...v), r = max - min || 1;
    const pts = vals.map((x, i) => x == null ? null : [i / (vals.length - 1) * w, h - 4 - (x - min) / r * (h - 8)]).filter(Boolean);
    const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
    const id = 'g' + Math.random().toString(36).slice(2, 7);
    return '<svg class="spark" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none"><defs><linearGradient id="' + id + '" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="' + color + '" stop-opacity=".28"/><stop offset="1" stop-color="' + color + '" stop-opacity="0"/></linearGradient></defs>' +
      '<path d="' + d + ' L' + w + ' ' + h + ' L0 ' + h + ' Z" fill="url(#' + id + ')"/><path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>';
  }

  // ---------- Tabla ordenable y paginada ----------
  function dataTable(container, cols, rows, opts) {
    opts = opts || {};
    const st = { sort: null, dir: 1, page: 0, q: '', size: opts.pageSize || 25 };
    container.innerHTML = '<div class="row between" style="margin-bottom:10px">' +
      '<input class="input" type="search" placeholder="Filtrar filas…" style="max-width:280px" data-q>' +
      '<div class="row">' + (opts.download ? '<button class="btn btn--outline btn--sm" data-dl>' + icon('download') + 'CSV</button>' : '') + '</div></div>' +
      '<div class="table-wrap" style="max-height:' + (opts.maxHeight || 520) + 'px"><table class="t"><thead></thead><tbody></tbody></table></div><div class="pager"></div>';
    const thead = $('thead', container), tbody = $('tbody', container), pager = $('.pager', container);
    const isNum = cols.map((c, i) => rows.length && rows.every(r => r[i] == null || r[i] === '' || typeof r[i] === 'number'));
    function filtered() {
      let r = rows;
      if (st.q) { const q = st.q.toLowerCase(); r = r.filter(x => x.some(c => String(c == null ? '' : c).toLowerCase().includes(q))); }
      if (st.sort != null) { const i = st.sort; r = r.slice().sort((a, b) => (a[i] > b[i] ? 1 : a[i] < b[i] ? -1 : 0) * st.dir); }
      return r;
    }
    function render() {
      thead.innerHTML = '<tr>' + cols.map((c, i) => '<th class="sortable' + (isNum[i] ? ' num' : '') + '" data-i="' + i + '">' + esc(c) + (st.sort === i ? (st.dir > 0 ? ' ▲' : ' ▼') : '') + '</th>').join('') + '</tr>';
      const f = filtered(), pages = Math.max(1, Math.ceil(f.length / st.size));
      st.page = Math.min(st.page, pages - 1);
      const slice = f.slice(st.page * st.size, (st.page + 1) * st.size);
      tbody.innerHTML = slice.map(r => '<tr>' + r.map((c, i) => '<td class="' + (isNum[i] ? 'num' : '') + (opts.mono && opts.mono.includes(i) ? ' mono' : '') + '">' + (isNum[i] && c != null && c !== '' ? E().fmtNum(c) : esc(c == null ? '' : c)) + '</td>').join('') + '</tr>').join('') || '<tr><td colspan="' + cols.length + '" class="empty">Sin resultados</td></tr>';
      pager.innerHTML = '<span>' + E().NF0.format(f.length) + ' filas · página ' + (st.page + 1) + ' de ' + pages + '</span><span class="row"><button class="btn btn--outline btn--sm" data-p="-1"' + (st.page ? '' : ' disabled') + '>Anterior</button><button class="btn btn--outline btn--sm" data-p="1"' + (st.page < pages - 1 ? '' : ' disabled') + '>Siguiente</button></span>';
    }
    container.addEventListener('click', (e) => {
      const th = e.target.closest('th[data-i]');
      if (th) { const i = +th.dataset.i; st.dir = st.sort === i ? -st.dir : 1; st.sort = i; render(); }
      const p = e.target.closest('[data-p]'); if (p) { st.page += +p.dataset.p; render(); }
      if (e.target.closest('[data-dl]')) downloadCSV(opts.filename || 'datos.csv', cols, filtered());
    });
    $('[data-q]', container).addEventListener('input', (e) => { st.q = e.target.value; st.page = 0; render(); });
    render();
  }
  function downloadCSV(name, cols, rows) {
    const q = (v) => { const s = String(v == null ? '' : v); return /[",;\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    const csv = '﻿' + [cols.map(q).join(',')].concat(rows.map(r => r.map(q).join(','))).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast('Descargando ' + name);
  }

  // ---------- Diagrama estrella (SVG) ----------
  function starSchema(tables) {
    // tables: [{name, cols:[], keys:[], fact:bool}] — el primer hecho va al centro
    const facts = tables.filter(t => t.fact), dims = tables.filter(t => !t.fact);
    const W = 760, rowH = 18, tw = 220;
    const boxH = (t) => 30 + Math.min(t.cols.length, 9) * rowH + 10;
    const H = Math.max(420, facts.length > 1 ? 560 : 460);
    const cx = W / 2, cy = H / 2;
    const pos = {};
    if (facts.length === 1) pos[facts[0].name] = [cx - tw / 2, cy - boxH(facts[0]) / 2];
    else facts.forEach((f, i) => { pos[f.name] = [cx - tw / 2 + (i ? 1 : -1) * 0, (i ? cy + 40 : cy - boxH(f) - 40)]; });
    const slots = [[30, 30], [W - tw - 30, 30], [30, H - 30], [W - tw - 30, H - 30], [30, H / 2], [W - tw - 30, H / 2]];
    dims.forEach((d, i) => {
      const s = slots[i % slots.length]; const h = boxH(d);
      let y = s[1];
      if (s[1] === H - 30) y = H - 30 - h; else if (s[1] === H / 2) y = H / 2 - h / 2;
      pos[d.name] = [s[0], y];
    });
    // si hay 2 o menos dims, usar posiciones laterales centradas
    if (dims.length <= 2) dims.forEach((d, i) => { pos[d.name] = [i ? W - tw - 30 : 30, cy - boxH(d) / 2]; });
    let rels = '';
    const center = (n) => { const t = tables.find(x => x.name === n); return [pos[n][0] + tw / 2, pos[n][1] + boxH(t) / 2]; };
    tables.filter(t => !t.fact).forEach(d => {
      facts.forEach(f => {
        if (!d.links || d.links.includes(f.name)) {
          const a = center(d.name), b = center(f.name);
          const mx = (a[0] + b[0]) / 2;
          rels += '<path class="rel" data-a="' + esc(d.name) + '" data-b="' + esc(f.name) + '" d="M' + a[0] + ' ' + a[1] + ' C' + mx + ' ' + a[1] + ' ' + mx + ' ' + b[1] + ' ' + b[0] + ' ' + b[1] + '"/>';
          const toward = a[0] < b[0] ? 1 : -1;
          rels += '<text class="card-lbl" x="' + (a[0] + toward * (tw / 2 + 8) - (toward < 0 ? 10 : 0)) + '" y="' + (a[1] - 6) + '">1</text>';
          rels += '<text class="card-lbl" x="' + (b[0] - toward * (tw / 2 + 14)) + '" y="' + (b[1] - 6) + '">*</text>';
        }
      });
    });
    const boxes = tables.map(t => {
      const [x, y] = pos[t.name], h = boxH(t);
      const shown = t.cols.slice(0, 9);
      return '<g class="tbl' + (t.fact ? ' fact' : '') + '" data-t="' + esc(t.name) + '" transform="translate(' + x + ',' + y + ')">' +
        '<rect class="box" width="' + tw + '" height="' + h + '" rx="10"/>' +
        '<rect class="hd" width="' + tw + '" height="28" rx="10"/><rect class="hd" y="18" width="' + tw + '" height="10"/>' +
        '<text class="title" x="12" y="19">' + esc(t.name) + (t.rows != null ? ' · ' + E().NF0.format(t.rows) : '') + '</text>' +
        shown.map((c, i) => '<text class="' + (t.keys.includes(c) ? 'key' : '') + '" x="12" y="' + (46 + i * rowH) + '">' + (t.keys.includes(c) ? '🔑 ' : '') + esc(c.length > 28 ? c.slice(0, 27) + '…' : c) + '</text>').join('') +
        (t.cols.length > 9 ? '<text x="12" y="' + (46 + 9 * rowH) + '">+' + (t.cols.length - 9) + ' columnas</text>' : '') +
        '</g>';
    }).join('');
    return '<svg class="star" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Diagrama del modelo estrella">' + rels + boxes + '</svg>';
  }
  function bindStar(root) {
    const svg = $('svg.star', root); if (!svg) return;
    $$('.tbl', svg).forEach(g => {
      g.addEventListener('mouseenter', () => {
        const n = g.dataset.t; svg.classList.add('focus'); g.classList.add('hl');
        $$('.rel', svg).forEach(r => { if (r.dataset.a === n || r.dataset.b === n) { r.classList.add('hl'); $$('.tbl', svg).forEach(o => { if (o.dataset.t === r.dataset.a || o.dataset.t === r.dataset.b) o.classList.add('hl'); }); } });
      });
      g.addEventListener('mouseleave', () => { svg.classList.remove('focus'); $$('.hl', svg).forEach(x => x.classList.remove('hl')); });
    });
  }

  // ---------- Animaciones ----------
  let observer;
  function reveal(root) {
    if (!('IntersectionObserver' in window)) { $$('.reveal', root).forEach(x => x.classList.add('in')); return; }
    observer = observer || new IntersectionObserver((ents) => ents.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); observer.unobserve(e.target); } }), { threshold: .12 });
    $$('.reveal', root).forEach(x => observer.observe(x));
  }
  function countUp(root) {
    $$('[data-count]', root).forEach(el => {
      const target = +el.dataset.count, dur = 1200, t0 = performance.now(), suf = el.dataset.suffix || '';
      const step = (t) => { const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3); el.textContent = E().NF0.format(Math.round(target * e)) + suf; if (p < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });
  }
  function animateBars(root) { requestAnimationFrame(() => $$('.bar > i[data-w]', root).forEach(i => { i.style.width = i.dataset.w + '%'; })); }

  // Delegación global para botones copiar
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-copy]');
    if (b) { const pre = document.getElementById(b.dataset.copy); if (pre) copy(pre.textContent); }
  });

  FCE.ui = { esc, $, $$, cssVar, isDark, icon, toast, copy, highlightDAX, codeBlock, daxFunctions, makeChart, disposeCharts, sparkline, dataTable, downloadCSV, starSchema, bindStar, reveal, countUp, animateBars, fileHref, charts };
})();
