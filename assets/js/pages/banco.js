window.FCE = window.FCE || {}; FCE.pages = FCE.pages || {};
(function () {
  'use strict';
  const { esc, $, $$, icon, makeChart, sparkline, dataTable, starSchema, bindStar, isDark, fileHref } = FCE.ui;
  const EN = () => FCE.engine;
  const catalog = () => FCE_DATA.catalog.catalog;
  // Logo de la fuente oficial de cada dataset (mismos logos del Mapeo de fuentes)
  function srcOf(id) {
    const fs = FCE.content.fuentes.filter(f => f.libs.includes(id));
    return fs.find(f => f.id !== 'datosgov') || fs[0] || null;
  }
  function dsLogo(c, cls) {
    const f = srcOf(c.id);
    return '<span class="src-logo ' + (cls || '') + '">' + (f ? '<img src="assets/img/logos/' + f.id + '.png" alt="Logo de ' + esc(f.nombre) + '" loading="lazy">' : '<span class="src-logo__fb">' + icon('flag') + '</span>') + '</span>';
  }
  const TABS = [['dashboard', 'Dashboard'], ['ficha', 'Ficha técnica'], ['modelo', 'Modelo estrella'], ['calidad', 'Calidad y hallazgos'], ['tabla', 'Inspector de tabla'], ['medidas', 'Medidas DAX'], ['descargas', 'Descargas']];

  // ---------------- Catálogo ----------------
  function renderList(app) {
    const cat = catalog();
    const st = { scope: 'all', grain: 'all', q: '', src: 'all' };
    const srcs = FCE.content.fuentes.map(f => [f, cat.filter(c => f.libs.includes(c.id)).length]).filter(x => x[1]);
    app.innerHTML = `
    <div class="wrap page-head">
      <div class="eyebrow">Banco de datasets · Librerías DAX FCE</div>
      <h1>Entidades y datos</h1>
      <p class="lead">${cat.length} datasets reales descargados de fuentes oficiales, normalizados en esquema estrella y documentados con su ficha verificada, controles de calidad, modelo y librería DAX. Selecciona uno para abrir su dashboard interactivo.</p>
    </div>
    <div class="wrap section--tight">
      <div class="toolbar">
        <div class="field" style="flex:1;min-width:200px"><span class="lbl">Buscar</span><input class="input" id="bq" type="search" placeholder="PIB, remesas, deuda, exportaciones…"></div>
        <div class="field" style="min-width:200px"><span class="lbl">Fuente</span><select class="input" id="bSrc"><option value="all">Todas las fuentes</option>${srcs.map(([f, n]) => '<option value="' + f.id + '">' + esc(f.nombre) + ' (' + n + ')</option>').join('')}</select></div>
        <div class="field"><span class="lbl">Ámbito</span><div class="seg" id="bScope"><button class="on" data-v="all">Todos</button><button data-v="Nacional">Nacional</button><button data-v="Internacional">Internacional</button></div></div>
        <div class="field"><span class="lbl">Frecuencia</span><div class="seg" id="bGrain"><button class="on" data-v="all">Todas</button><button data-v="A">Anual</button><button data-v="Q">Trimestral</button><button data-v="M">Mensual</button></div></div>
      </div>
      <div class="grid g-3" id="bCards"></div>
    </div>`;
    function paint() {
      const q = st.q.toLowerCase();
      const list = cat.filter(c => (st.scope === 'all' || c.scope === st.scope) && (st.grain === 'all' || EN().CFG[c.id].grain === st.grain) &&
        (st.src === 'all' || FCE.content.fuentes.find(f => f.id === st.src).libs.includes(c.id)) &&
        (!q || (c.short + ' ' + c.entity + ' ' + c.title).toLowerCase().includes(q)));
      $('#bCards').innerHTML = list.map(c => {
        const cfg = EN().CFG[c.id];
        return `<a class="card card--hover ds-card" href="#/banco/${c.id}" style="color:inherit;text-decoration:none">
          ${dsLogo(c, 'ds-logo')}
          <div class="ds-tags"><span class="ds-num" style="background:${cfg.color}1f;color:${cfg.color}" title="Dataset ${esc(c.num)}">${esc(c.num)}</span>
            <span class="badge ${c.scope === 'Nacional' ? 'badge--primary' : 'badge--accent'}">${esc(c.scope)}</span>${c.id === 'mincit' ? '<span class="badge badge--ok">Librería de referencia</span>' : ''}</div>
          <div><div class="small muted" style="font-weight:700">${esc(c.entity)}</div><h3 style="margin:2px 0 0">${esc(c.short)}</h3></div>
          <div data-spark="${c.id}" style="height:46px"></div>
          <div class="meta"><div><span>Vigencia</span><b>${c.range[0].slice(0, 4)} – ${c.range[1].slice(0, 4)}</b></div><div><span>Frecuencia</span><b>${EN().GRAIN_NAME[cfg.grain]}</b></div>
          <div><span>Filas de hechos</span><b>${EN().NF0.format(c.rows)}</b></div><div><span>Medidas DAX</span><b>${c.nfichas}</b></div></div></a>`;
      }).join('') || '<div class="empty">Ningún dataset coincide con el filtro.</div>';
      list.forEach(c => EN().loadDataset(c.id).then(ds => {
        const el = $('[data-spark="' + c.id + '"]'); if (!el) return;
        const ts = EN().timeSeries(ds, { value: ds.cfg.values[0], grain: 'A', dimFilters: ds.cfg.noTotal ? [new Set(['B1GQ'])] : null });
        el.innerHTML = sparkline(ts.total.filter((_, i) => !ds.partial[+ts.periods[i]]), ds.cfg.color);
      }).catch(() => {}));
    }
    $('#bq').addEventListener('input', (e) => { st.q = e.target.value; paint(); });
    $('#bSrc').addEventListener('change', (e) => { st.src = e.target.value; paint(); });
    const seg = (id, key) => $(id).addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; st[key] = b.dataset.v; $$(id + ' button').forEach(x => x.classList.toggle('on', x === b)); paint(); });
    seg('#bScope', 'scope'); seg('#bGrain', 'grain');
    paint();
  }

  // ---------------- Detalle ----------------
  async function renderDetail(app, id, tab) {
    const meta = catalog().find(c => c.id === id);
    if (!meta) { app.innerHTML = '<div class="wrap section empty">Dataset no encontrado. <a href="#/banco">Volver</a></div>'; return; }
    const ds = await EN().loadDataset(id);
    FCE.pages.banco.title = meta.short;
    tab = TABS.some(t => t[0] === tab) ? tab : 'dashboard';
    const doc = ds.doc;
    app.innerHTML = `
    <div class="dhead"><div class="wrap">
      <a class="back" href="#/banco">← Todas las entidades</a>
      <div class="dhead__src">${dsLogo(meta, 'src-logo--lg')}<div><h1>${esc(meta.short)}</h1>
      <p>${esc(doc.title)}</p></div></div>
      <div class="row"><span class="badge">${esc(meta.entity)}</span><span class="badge">${EN().GRAIN_NAME[ds.cfg.grain]}</span><span class="badge">${meta.range[0]} → ${meta.range[1]}</span><span class="badge">${EN().NF0.format(meta.rows)} filas</span><span class="badge">${meta.nfichas} medidas DAX</span></div>
    </div></div>
    <div class="wrap" style="padding-top:18px">
      <div class="tabs" role="tablist">${TABS.map(t => `<a class="tab${t[0] === tab ? ' on' : ''}" href="#/banco/${id}/${t[0]}" role="tab">${t[1]}</a>`).join('')}</div>
      <div id="tabBody"></div>
    </div>`;
    const body = $('#tabBody');
    ({ dashboard, ficha, modelo, calidad, tabla, medidas, descargas })[tab](body, ds, meta);
    FCE.ui.reveal(body);
  }

  // ---------- Dashboard ----------
  function dashboard(body, ds, meta) {
    const cfg = ds.cfg, E = EN();
    const yrs = ds.years;
    const st = { v: 0, d: 0, grain: cfg.grain, from: yrs[0], to: yrs[yrs.length - 1], chart: cfg.noTotal || cfg.stock ? 'line' : (ds.dims.length ? 'stack' : 'line'), members: null, mv: new Set([0, 1, 3]) };
    function defaultMembers() {
      const dim = ds.dims[st.d]; if (!dim) return null;
      if (dim.defaults) return new Set(dim.defaults);
      if (cfg.topN) {
        const tot = dim.order.map(k => [k, E.aggregate(ds, E.filterRows(ds, { dimFilters: dimArr(st.d, new Set([k])) }), cfg.values[0]) || 0]).sort((a, b) => b[1] - a[1]);
        return new Set(tot.slice(0, cfg.topN).map(x => x[0]));
      }
      return new Set(dim.order);
    }
    function dimArr(i, set) { const a = ds.dims.map(() => null); a[i] = set; return a; }
    st.members = defaultMembers();
    const grains = ['A', 'Q', 'M'].filter(g => E.PER_YEAR[g] <= E.PER_YEAR[cfg.grain]);
    const partialYears = yrs.filter(y => ds.partial[y]);

    body.innerHTML = `
    <div class="toolbar">
      ${cfg.values.length > 1 && !cfg.multiValue ? `<div class="field"><span class="lbl">Métrica</span><select class="input" id="dV">${cfg.values.map((v, i) => `<option value="${i}">${esc(v.label)}</option>`).join('')}</select></div>` : ''}
      ${ds.dims.length > 1 ? `<div class="field"><span class="lbl">Desagregar por</span><select class="input" id="dD">${ds.dims.map((d, i) => `<option value="${i}">${esc(d.name)}</option>`).join('')}</select></div>` : ''}
      <div class="field"><span class="lbl">Desde</span><select class="input" id="dFrom">${yrs.map(y => `<option${y === st.from ? ' selected' : ''}>${y}</option>`).join('')}</select></div>
      <div class="field"><span class="lbl">Hasta</span><select class="input" id="dTo">${yrs.map(y => `<option${y === st.to ? ' selected' : ''}>${y}</option>`).join('')}</select></div>
      ${grains.length > 1 ? `<div class="field"><span class="lbl">Granularidad</span><div class="seg" id="dG">${grains.map(g => `<button data-g="${g}" class="${g === st.grain ? 'on' : ''}">${E.GRAIN_NAME[g]}</button>`).join('')}</div></div>` : ''}
      <div class="field"><span class="lbl">Gráfico</span><div class="seg" id="dC">
        <button data-c="line">Líneas</button><button data-c="bar">Barras</button>${ds.dims.length && !cfg.noTotal && !cfg.values[0].pct ? '<button data-c="stack">Apiladas</button><button data-c="pct">100 %</button>' : ''}</div></div>
    </div>
    ${ds.dims.length || cfg.multiValue ? `<div class="card" style="padding:14px 16px;margin-bottom:18px"><div class="row between" style="margin-bottom:8px"><span class="lbl" id="memLbl"></span><span class="row"><button class="btn btn--outline btn--sm" id="mAll">Todos</button><button class="btn btn--outline btn--sm" id="mNone">Ninguno</button></span></div><div class="chips" id="dM"></div></div>` : ''}
    <div class="grid g-4" id="kpis"></div>
    <div class="chart-card" style="margin-top:18px"><div class="chart-card__head"><h3 id="mainTitle"></h3><span class="badge" id="unitBadge"></span></div><div class="chart chart--lg" id="mainChart"></div></div>
    <div class="grid g-2" style="margin-top:18px">
      <div class="chart-card"><div class="chart-card__head"><h3 id="c2Title"></h3></div><div class="chart" id="c2"></div></div>
      <div class="chart-card"><div class="chart-card__head"><h3 id="c3Title"></h3></div><div class="chart" id="c3"></div></div>
    </div>
    ${partialYears.length ? `<div class="callout callout--warn" style="margin-top:18px"><b>Años incompletos:</b> ${partialYears.join(', ')}. Las comparaciones anuales que los incluyan muestran caídas ficticias; los indicadores usan el último año completo.</div>` : ''}
    <p class="small muted" style="margin-top:12px">Fuente: ${esc(meta.entity)}. Datos normalizados del archivo <code>${esc(ds.dataset.file)}</code>. Consulta y procesamiento según la ficha de la librería ${esc(meta.num)}.</p>`;

    const V = () => cfg.values[st.v];
    const fmtV = (x) => E.fmtNum(x, { pct: V().pct, int: V().int });

    function paintMembers() {
      const el = $('#dM'); if (!el) return;
      if (cfg.multiValue) {
        $('#memLbl').textContent = 'Series';
        el.innerHTML = cfg.values.map((v, i) => `<button class="chip${st.mv.has(i) ? ' on' : ''}" data-m="${i}"><span class="sw" style="background:${E.PALETTE[i]}"></span>${esc(v.label)}</button>`).join('');
        return;
      }
      const dim = ds.dims[st.d];
      $('#memLbl').textContent = dim.name + ' (' + st.members.size + ' de ' + dim.order.length + ')';
      el.innerHTML = dim.order.map((k, i) => `<button class="chip${st.members.has(k) ? ' on' : ''}" data-m="${esc(k)}"><span class="sw" style="background:${E.PALETTE[i % E.PALETTE.length]}"></span>${esc(dim.labels[k])}</button>`).join('');
    }
    const colorOf = (k) => { const dim = ds.dims[st.d]; return E.PALETTE[dim.order.indexOf(k) % E.PALETTE.length]; };

    function series(extra) {
      const opt = Object.assign({ value: V(), grain: st.grain, from: st.from, to: st.to, dimIndex: st.d }, extra || {});
      if (ds.dims.length) { opt.dimFilters = dimArr(st.d, st.members); opt.members = ds.dims[st.d].order.filter(k => st.members.has(k)); }
      return E.timeSeries(ds, opt);
    }
    function yearTotal(y, set) {
      const f = { from: y, to: y };
      if (ds.dims.length) f.dimFilters = dimArr(st.d, set || st.members);
      return E.aggregate(ds, E.filterRows(ds, f), V());
    }
    function scaled(x) { return x == null ? null : (V().scale && !V().pct ? x * V().scale : x); }

    function paintKPIs() {
      const full = yrs.filter(y => y >= st.from && y <= st.to && !ds.partial[y]);
      const ly = full.length ? full[full.length - 1] : st.to;
      let html = '';
      if (cfg.multiValue) {
        const tot = (col, y) => E.aggregate(ds, E.filterRows(ds, { from: y, to: y }), { col });
        const k = [0, 1, 3, 2].map(i => {
          const v = cfg.values[i], a = tot(v.col, ly), b = tot(v.col, ly - 1);
          return kpi(v.label + ' ' + ly, E.fmtNum(a), b ? deltaTxt((a - b) / b) : '', E.PALETTE[i]);
        });
        $('#kpis').innerHTML = k.join(''); return;
      }
      const cur = scaled(yearTotal(ly)), prev = scaled(yearTotal(ly - 1));
      html += kpi(V().label + ' ' + ly + (cfg.stock ? ' (cierre)' : ''), fmtV(cur), V().unit, cfg.color);
      if (V().pct) html += kpi('Cambio vs. ' + (ly - 1), prev != null && cur != null ? E.NF2.format((cur - prev) * 100) + ' pp' : '—', prev != null ? 'Antes: ' + fmtV(prev) : '', '#f2a93b', cur - prev);
      else html += kpi('Variación anual ' + ly, prev ? E.NF2.format((cur - prev) / Math.abs(prev) * 100) + ' %' : '—', prev != null ? 'vs. ' + fmtV(prev) + ' en ' + (ly - 1) : 'Sin año anterior', '#f2a93b', prev ? cur - prev : null);
      const y0 = full[0], v0 = y0 != null ? scaled(yearTotal(y0)) : null;
      if (!V().pct && v0 > 0 && cur > 0 && ly > y0) html += kpi('TCAC ' + y0 + '–' + ly, E.NF2.format((Math.pow(cur / v0, 1 / (ly - y0)) - 1) * 100) + ' %', 'Crecimiento anual compuesto', '#1fa37a');
      else {
        const ts = series({ grain: 'A' }); const vals = ts.total.filter(x => x != null);
        html += kpi('Promedio anual del rango', vals.length ? fmtV(vals.reduce((a, b) => a + b, 0) / vals.length) : '—', st.from + '–' + st.to, '#1fa37a');
      }
      if (ds.dims.length && !V().pct) {
        const dim = ds.dims[st.d];
        const vals = dim.order.filter(k => st.members.has(k)).map(k => [k, yearTotal(ly, new Set([k]))]).filter(x => x[1] != null).sort((a, b) => b[1] - a[1]);
        const tot = vals.reduce((a, b) => a + b[1], 0);
        html += vals.length ? kpi('Mayor ' + dim.name.toLowerCase() + ' ' + ly, esc(dim.labels[vals[0][0]]), cfg.noTotal ? fmtV(scaled(vals[0][1])) : E.NF1.format(vals[0][1] / tot * 100) + ' % de la selección', '#7b5cd6') : kpi('Mayor', '—', '', '#7b5cd6');
      } else {
        const ts = series({ grain: cfg.grain }); let mi = -1, mv = -Infinity;
        ts.total.forEach((v, i) => { if (v != null && v > mv) { mv = v; mi = i; } });
        html += kpi('Máximo del período', mi >= 0 ? fmtV(mv) : '—', mi >= 0 ? ts.periods[mi] : '', '#7b5cd6');
      }
      $('#kpis').innerHTML = html;
    }
    function deltaTxt(d) { return '<span class="' + (d >= 0 ? 'up' : 'down') + '">' + (d >= 0 ? '▲ ' : '▼ ') + E.NF1.format(Math.abs(d * 100)) + ' % vs. año anterior</span>'; }
    function kpi(label, value, sub, color, delta) {
      const s = delta != null && !isNaN(delta) ? '<span class="' + (delta >= 0 ? 'up' : 'down') + '">' + (delta >= 0 ? '▲ ' : '▼ ') + '</span>' : '';
      return `<div class="kpi" style="--kc:${color}"><div class="kpi__label">${esc(label)}</div><div class="kpi__value">${value}</div><div class="kpi__sub">${s}${sub || ''}</div></div>`;
    }

    function paintMain() {
      let ts, ser;
      if (cfg.multiValue) {
        const rows = E.filterRows(ds, { from: st.from, to: st.to });
        const periods = [...new Set(rows.map(x => E.periodKey(x, st.grain)))].sort();
        ser = cfg.values.map((v, i) => ({ v, i })).filter(o => st.mv.has(o.i)).map(o => ({
          name: o.v.label, color: E.PALETTE[o.i],
          data: periods.map(p => E.aggregate(ds, rows.filter(x => E.periodKey(x, st.grain) === p), o.v))
        }));
        ts = { periods };
      } else {
        ts = series();
        ser = ds.dims.length ? ts.series.map(s => ({ name: s.label, data: s.data, color: colorOf(s.key) })) : [{ name: V().label, data: ts.total, color: cfg.color }];
      }
      if (st.chart === 'pct') {
        const tot = ts.periods.map((_, i) => ser.reduce((a, s) => a + (s.data[i] || 0), 0));
        ser = ser.map(s => Object.assign({}, s, { data: s.data.map((v, i) => v == null || !tot[i] ? null : v / tot[i]) }));
      }
      const pctMode = st.chart === 'pct' || V().pct;
      $('#mainTitle').textContent = (cfg.multiValue ? 'Exportaciones' : V().label) + ' · ' + E.GRAIN_NAME[st.grain].toLowerCase() + (ds.dims.length ? ' por ' + ds.dims[st.d].name.toLowerCase() : '');
      $('#unitBadge').textContent = st.chart === 'pct' ? 'participación %' : (cfg.multiValue ? cfg.values[0].unit : V().unit);
      const type = st.chart === 'line' ? 'line' : 'bar';
      const stack = st.chart === 'stack' || st.chart === 'pct' ? 'a' : undefined;
      makeChart($('#mainChart'), {
        tooltip: { valueFormatter: (v) => v == null ? '—' : pctMode ? E.NF1.format(v * 100) + ' %' : E.fmtNum(v, { int: V().int }) },
        legend: { top: 0, bottom: 'auto' }, grid: { top: 44, bottom: 54 },
        dataZoom: ts.periods.length > 30 ? [{ type: 'inside' }, { type: 'slider', height: 18, bottom: 8, borderColor: 'transparent' }] : undefined,
        xAxis: { type: 'category', data: ts.periods, boundaryGap: type === 'bar' },
        yAxis: { type: 'value', max: st.chart === 'pct' ? 1 : null, axisLabel: { formatter: (v) => pctMode ? E.NF0.format(v * 100) + '%' : E.fmtAxis(v) } },
        series: ser.map(s => ({ name: s.name, type, stack, data: s.data, smooth: type === 'line' ? .25 : false, showSymbol: ts.periods.length < 30, symbolSize: 5, itemStyle: { color: s.color }, lineStyle: { width: 2.2 },
          areaStyle: type === 'line' && ser.length === 1 ? { opacity: .12 } : undefined, emphasis: { focus: 'series' }, barMaxWidth: 28, connectNulls: false }))
      });
    }

    function paintSecondary() {
      const full = yrs.filter(y => y >= st.from && y <= st.to && !ds.partial[y]);
      const ly = full.length ? full[full.length - 1] : st.to;
      if (ds.dims.length) {
        const dim = ds.dims[st.d];
        const vals = dim.order.filter(k => st.members.has(k)).map(k => [k, scaled(yearTotal(ly, new Set([k])))]).filter(x => x[1] != null).sort((a, b) => a[1] - b[1]);
        $('#c2Title').textContent = 'Ranking ' + ly + ' · ' + V().label.toLowerCase();
        makeChart($('#c2'), {
          legend: false, grid: { left: 138, right: 58, top: 8, bottom: 8, containLabel: false },
          tooltip: { trigger: 'item', formatter: (p) => esc(p.name) + ': <b>' + fmtV(p.value) + '</b>' },
          xAxis: { type: 'value', show: false },
          yAxis: { type: 'category', data: vals.map(v => dim.labels[v[0]]), axisLabel: { width: 128, overflow: 'truncate' } },
          series: [{ type: 'bar', data: vals.map(v => ({ value: v[1], itemStyle: { color: colorOf(v[0]), borderRadius: [0, 5, 5, 0] } })), barMaxWidth: 18,
            label: { show: vals.length <= 14, position: 'right', formatter: (p) => V().pct ? E.NF1.format(p.value * 100) + '%' : E.fmtAxis(p.value), color: isDark() ? '#a9b7cc' : '#4a5970', fontSize: 10 } }]
        });
        // Heatmap de variación anual
        const ys = yrs.filter(y => y >= st.from && y <= st.to);
        const mem = dim.order.filter(k => st.members.has(k));
        const data = []; let mx = 0;
        mem.forEach((k, i) => ys.forEach((y, j) => {
          const a = yearTotal(y, new Set([k])), b = yearTotal(y - 1, new Set([k]));
          if (a != null && b) { const d = V().pct ? (a - b) * 100 : (a - b) / Math.abs(b) * 100; mx = Math.max(mx, Math.min(60, Math.abs(d))); data.push([j, i, +d.toFixed(2)]); }
        }));
        $('#c3Title').textContent = V().pct ? 'Cambio anual (pp) por ' + dim.name.toLowerCase() : 'Variación anual (%) por ' + dim.name.toLowerCase();
        makeChart($('#c3'), {
          legend: false, grid: { left: 8, right: 12, top: 8, bottom: 56 },
          tooltip: { trigger: 'item', formatter: (p) => esc(dim.labels[mem[p.data[1]]]) + ' · ' + ys[p.data[0]] + ': <b>' + E.NF1.format(p.data[2]) + (V().pct ? ' pp' : ' %') + '</b>' + (ds.partial[ys[p.data[0]]] ? '<br><i>año incompleto</i>' : '') },
          xAxis: { type: 'category', data: ys, splitArea: { show: false } },
          yAxis: { type: 'category', data: mem.map(k => dim.labels[k]), axisLabel: { width: 110, overflow: 'truncate' } },
          visualMap: { min: -mx || -10, max: mx || 10, calculable: true, orient: 'horizontal', left: 'center', bottom: 0, itemHeight: 140, itemWidth: 10, inRange: { color: ['#c2412d', '#f4d6cf', isDark() ? '#1d2a40' : '#f7f7f7', '#cde8db', '#138a5e'] }, textStyle: { color: isDark() ? '#a9b7cc' : '#4a5970', fontSize: 10 } },
          series: [{ type: 'heatmap', data, itemStyle: { borderColor: isDark() ? '#121c2e' : '#fff', borderWidth: 1 } }]
        });
      } else {
        // Sin dimensiones: variación anual y estacionalidad
        const col = cfg.multiValue ? { col: 'valor_total' } : V();
        const ys = yrs.filter(y => y >= st.from && y <= st.to);
        const tot = (y) => E.aggregate(ds, E.filterRows(ds, { from: y, to: y }), col);
        const yoy = ys.map(y => { const a = tot(y), b = tot(y - 1); return a != null && b ? +((a - b) / Math.abs(b) * 100).toFixed(2) : null; });
        $('#c2Title').textContent = 'Variación anual (%)' + (cfg.multiValue ? ' · total' : '');
        makeChart($('#c2'), {
          legend: false, tooltip: { valueFormatter: (v) => v == null ? '—' : E.NF1.format(v) + ' %' },
          xAxis: { type: 'category', data: ys }, yAxis: { type: 'value', axisLabel: { formatter: '{value}%' } },
          series: [{ type: 'bar', data: yoy.map((v, i) => ({ value: v, itemStyle: { color: ds.partial[ys[i]] ? '#9aa6b8' : v >= 0 ? '#1fa37a' : '#e05a47', borderRadius: 3 } })), barMaxWidth: 22 }]
        });
        const q = cfg.grain === 'Q' ? [1, 2, 3, 4] : null;
        $('#c3Title').textContent = q ? 'Estacionalidad: promedio por trimestre' : 'Distribución';
        const rows = E.filterRows(ds, { from: st.from, to: st.to });
        if (q) {
          const avgQ = q.map(t => { const r = rows.filter(x => x.q === t).map(x => ds.getVal(x, col)).filter(v => v != null); return r.length ? r.reduce((a, b) => a + b, 0) / r.length : null; });
          makeChart($('#c3'), { legend: false, tooltip: { valueFormatter: (v) => E.fmtNum(v) }, xAxis: { type: 'category', data: ['T1', 'T2', 'T3', 'T4'] }, yAxis: { type: 'value', axisLabel: { formatter: (v) => E.fmtAxis(v) } },
            series: [{ type: 'bar', data: avgQ, itemStyle: { color: cfg.color, borderRadius: 6 }, barWidth: '45%' }] });
        }
      }
    }
    function paintAll() { paintMembers(); paintKPIs(); paintMain(); paintSecondary(); $$('#dC button').forEach(b => b.classList.toggle('on', b.dataset.c === st.chart)); }

    const on = (sel, ev, fn) => { const el = $(sel, body); if (el) el.addEventListener(ev, fn); };
    on('#dV', 'change', (e) => { st.v = +e.target.value; if (V().pct && (st.chart === 'stack' || st.chart === 'pct')) st.chart = 'line'; paintAll(); });
    on('#dD', 'change', (e) => { st.d = +e.target.value; st.members = defaultMembers(); paintAll(); });
    on('#dFrom', 'change', (e) => { st.from = +e.target.value; if (st.from > st.to) { st.to = st.from; $('#dTo').value = st.to; } paintAll(); });
    on('#dTo', 'change', (e) => { st.to = +e.target.value; if (st.to < st.from) { st.from = st.to; $('#dFrom').value = st.from; } paintAll(); });
    on('#dG', 'click', (e) => { const b = e.target.closest('button'); if (!b) return; st.grain = b.dataset.g; $$('#dG button').forEach(x => x.classList.toggle('on', x === b)); paintMain(); });
    on('#dC', 'click', (e) => { const b = e.target.closest('button'); if (!b) return; st.chart = b.dataset.c; paintAll(); });
    on('#dM', 'click', (e) => {
      const b = e.target.closest('.chip'); if (!b) return;
      if (cfg.multiValue) { const i = +b.dataset.m; st.mv.has(i) ? st.mv.delete(i) : st.mv.add(i); if (!st.mv.size) st.mv.add(0); }
      else { const k = b.dataset.m; st.members.has(k) ? st.members.delete(k) : st.members.add(k); if (!st.members.size) st.members.add(k); }
      paintAll();
    });
    on('#mAll', 'click', () => { if (cfg.multiValue) st.mv = new Set(cfg.values.map((_, i) => i)); else st.members = new Set(ds.dims[st.d].order); paintAll(); });
    on('#mNone', 'click', () => { if (cfg.multiValue) st.mv = new Set([0]); else st.members = new Set([ds.dims[st.d].order[0]]); paintAll(); });
    paintAll();
  }

  // ---------- Ficha técnica ----------
  function ficha(body, ds) {
    const d = ds.doc, f = d.fuente || {};
    const isUrl = (s) => /https?:\/\//.test(s);
    const linkify = (s) => esc(s).replace(/(https?:\/\/[^\s,;)]+)/g, (u) => '<a href="' + u + '" target="_blank" rel="noopener">' + (u.length > 70 ? u.slice(0, 68) + '…' : u) + '</a>');
    body.innerHTML = `
      <div class="grid g-2">
        <div class="stack">
          ${d.intro.map(p => '<p>' + esc(p) + '</p>').join('')}
          ${(f.intro || []).map(p => '<p class="muted">' + esc(p) + '</p>').join('')}
        </div>
        <div class="dl">${(f.attrs || []).map(a => '<div>' + esc(a[0]) + '</div><div>' + linkify(a[1]) + '</div>').join('')}</div>
      </div>
      ${f.campos && f.campos.length ? `<h3 style="margin-top:28px">Campos de la fuente y su nombre en el modelo</h3>
      <div class="table-wrap"><table class="t"><thead><tr><th>Campo en la fuente</th><th>Qué contiene</th><th>Nombre en el modelo</th></tr></thead><tbody>
      ${f.campos.map(c => '<tr><td class="mono">' + esc(c[0]) + '</td><td>' + esc(c[1]) + '</td><td class="mono">' + esc(c[2]) + '</td></tr>').join('')}</tbody></table></div>` : ''}
      ${(f.notes || []).length ? '<div class="callout" style="margin-top:14px">' + f.notes.map(esc).join('<br>') + '</div>' : ''}
      ${ds.dataset.leeme.length ? `<h3 style="margin-top:28px">Hoja LEEME del archivo normalizado</h3><div class="dl">${ds.dataset.leeme.map(r => '<div>' + esc(r[0]) + '</div><div>' + esc(r[1]) + '</div>').join('')}</div>` : ''}`;
  }

  // ---------- Modelo ----------
  function modelo(body, ds) {
    const T = ds.dataset.tables, m = ds.doc.modelo || {};
    const dic = ds.dataset.diccionario;
    const tables = Object.keys(T).map(n => {
      const t = T[n];
      const keys = n.startsWith('fact_') ? ['fecha'].concat(ds.dims.map(d => d.key)) : [t.cols[0]];
      return { name: n, cols: t.cols, keys, fact: n.startsWith('fact_'), rows: t.data ? t.data.length : t.rows,
        links: n === 'dim_calendario' ? null : (n.startsWith('dim_') ? Object.keys(T).filter(x => x.startsWith('fact_') && T[x].cols.some(c => c.toLowerCase() === t.cols[0].toLowerCase())) : null) };
    });
    body.innerHTML = `
      <div class="grid g-wide">
        <div class="card" style="padding:12px">${starSchema(tables)}<p class="small muted" style="margin:6px 8px 0">Pasa el cursor sobre una tabla para resaltar sus relaciones. Relaciones uno a muchos (1 → *), filtro en una sola dirección.</p></div>
        <div class="stack">
          ${(m.intro || []).map(p => '<p>' + esc(p) + '</p>').join('')}
          <h3>Decisiones de diseño</h3>
          <ul class="ticks">${(m.decisiones || []).map(x => '<li><span>' + (x.t ? '<b>' + esc(x.t) + '.</b> ' : '') + esc(x.d) + '</span></li>').join('')}</ul>
          ${m.pasos ? '<div class="callout small">' + esc(m.pasos) + '</div>' : ''}
        </div>
      </div>
      ${(m.tablas || []).length ? `<h3 style="margin-top:26px">Tablas del modelo</h3><div class="table-wrap"><table class="t"><thead><tr><th>Tabla</th><th>Grano</th><th class="num">Filas</th><th>Clave</th><th>Columnas</th></tr></thead><tbody>
        ${m.tablas.map(r => '<tr><td class="mono"><b>' + esc(r[0]) + '</b></td><td>' + esc(r[1]) + '</td><td class="num">' + esc(r[2]) + '</td><td class="mono">' + esc(r[3]) + '</td><td class="mono">' + esc(r[4]) + '</td></tr>').join('')}</tbody></table></div>` : ''}
      ${dic.length ? `<h3 style="margin-top:26px">Diccionario de datos</h3><div id="dicT"></div>` : ''}`;
    bindStar(body);
    if (dic.length) dataTable($('#dicT', body), ['Tabla', 'Columna', 'Tipo', 'Descripción'], dic, { pageSize: 30, mono: [0, 1] });
  }

  // ---------- Calidad ----------
  function calidad(body, ds) {
    const c = ds.doc.calidad || {}, d = ds.doc;
    const ok = (c.controles || []).filter(x => /cumple/i.test(x[2])).length;
    body.innerHTML = `
      <div class="grid g-4">
        <div class="kpi" style="--kc:#1fa37a"><div class="kpi__label">Controles superados</div><div class="kpi__value">${ok} / ${(c.controles || []).length}</div><div class="kpi__sub">sobre el archivo descargado</div></div>
        <div class="kpi" style="--kc:#f2a93b"><div class="kpi__label">Limitaciones documentadas</div><div class="kpi__value">${(c.limitaciones || []).length}</div><div class="kpi__sub">de vigencia e interpretación</div></div>
        <div class="kpi" style="--kc:#e05a47"><div class="kpi__label">Hallazgos con datos reales</div><div class="kpi__value">${d.hallazgos.length}</div><div class="kpi__sub">al ejecutar las medidas</div></div>
        <div class="kpi" style="--kc:#2f6fd6"><div class="kpi__label">Datasets relacionados</div><div class="kpi__value">${Math.max(0, d.banco.length - 1)}</div><div class="kpi__sub">banco ampliado de la fuente</div></div>
      </div>
      ${(c.intro || []).map(p => '<p class="muted" style="margin-top:18px">' + esc(p) + '</p>').join('')}
      <div class="table-wrap" style="margin-top:14px"><table class="t"><thead><tr><th>Control</th><th>Criterio y evidencia</th><th>Resultado</th></tr></thead><tbody>
      ${(c.controles || []).map(r => '<tr><td><b>' + esc(r[0]) + '</b></td><td>' + esc(r[1]) + '</td><td><span class="badge ' + (/cumple/i.test(r[2]) ? 'badge--ok' : 'badge--warn') + '">' + esc(r[2]) + '</span></td></tr>').join('')}</tbody></table></div>
      <div class="grid g-2" style="margin-top:24px">
        <div><h3>Limitaciones de vigencia e interpretación</h3><ul class="ticks warn">${(c.limitaciones || []).map(x => '<li><span>' + (x.t ? '<b>' + esc(x.t) + '.</b> ' : '') + esc(x.d) + '</span></li>').join('')}</ul></div>
        <div><h3>Hallazgos de la prueba con datos reales</h3>${d.hallazgos.length ? '<ul class="ticks warn">' + d.hallazgos.map(x => '<li><span>' + (x.t ? '<b>' + esc(x.t) + '.</b> ' : '') + esc(x.d) + '</span></li>').join('') + '</ul>' : '<p class="muted">La librería de referencia no reporta hallazgos adicionales.</p>'}</div>
      </div>
      ${d.banco.length ? `<h3 style="margin-top:24px">Banco de datasets ampliado de la fuente</h3><div class="table-wrap"><table class="t"><thead><tr><th>#</th><th>Dataset</th><th>Identificador</th><th>Categoría</th><th>Variables</th><th>Frecuencia</th><th>Uso académico</th></tr></thead><tbody>
        ${d.banco.map(r => '<tr>' + r.map((x, i) => '<td' + (i === 2 ? ' class="mono"' : '') + '>' + esc(x) + '</td>').join('') + '</tr>').join('')}</tbody></table></div>` : ''}`;
  }

  // ---------- Inspector ----------
  function tabla(body, ds) {
    const T = ds.dataset.tables;
    const names = Object.keys(T).filter(n => T[n].data);
    body.innerHTML = `<div class="row" style="margin-bottom:14px"><span class="lbl">Tabla</span><div class="seg" id="tSel">${names.map((n, i) => `<button class="${i ? '' : 'on'}" data-t="${n}">${esc(n)}</button>`).join('')}</div></div><div id="tBody"></div>
      <p class="small muted">Vista de las tablas del archivo normalizado. La tabla <code>dim_calendario</code> se genera en el modelo (${EN().NF0.format(T.dim_calendario ? T.dim_calendario.rows : 0)} filas, ${esc(T.dim_calendario ? T.dim_calendario.first : '')} a ${esc(T.dim_calendario ? T.dim_calendario.last : '')}).</p>`;
    const show = (n) => {
      const t = T[n];
      let cols = t.cols.slice(), rows = t.data;
      // añadir etiqueta de dimensión a los hechos
      if (n.startsWith('fact_')) {
        ds.dims.forEach(d => { const i = t.cols.indexOf(d.key); if (i >= 0) { cols.splice(i + 1, 0, d.table.replace('dim_', '') + ' (dim)'); } });
        rows = t.data.map(r => { const o = []; t.cols.forEach((c, i) => { o.push(r[i]); const d = ds.dims.find(x => x.key === c); if (d) o.push(d.labels[String(r[i])] || ''); }); return o; });
      }
      dataTable($('#tBody'), cols, rows, { download: true, filename: n + '.csv' });
    };
    $('#tSel').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; $$('#tSel button').forEach(x => x.classList.toggle('on', x === b)); show(b.dataset.t); });
    show(names[0]);
  }

  // ---------- Medidas ----------
  function medidas(body, ds, meta) {
    const r = ds.doc.resumen;
    const rows = r && r.rows.length ? r.rows : ds.doc.fichas.map(f => [f.id, f.name, FCE.ui.daxFunctions(f.formula).join(', '), f.fields['Pregunta de negocio'] || '']);
    body.innerHTML = `<p class="lead">La librería aplica ${ds.doc.fichas.length} medidas reutilizables. Abre cualquiera en el DAX Lab para ver la fórmula, su ficha de 16 campos y simular el resultado con los datos reales.</p>
      <div class="table-wrap"><table class="t"><thead><tr><th>ID</th><th>Medida</th><th>Funciones DAX</th><th>Pregunta que responde</th><th></th></tr></thead><tbody>
      ${rows.map(x => `<tr><td class="mono">${esc(x[0])}</td><td><b>${esc(x[1])}</b></td><td>${x[2].split(',').map(s => s.trim()).filter(Boolean).map(s => '<span class="fn">' + esc(s) + '</span>').join(' ')}</td><td>${esc(x[3])}</td><td><a class="btn btn--soft btn--sm" href="#/dax-lab/${meta.id}/${esc(x[0])}">Abrir</a></td></tr>`).join('')}</tbody></table></div>
      ${r && r.nota ? '<p class="small muted" style="margin-top:10px">' + esc(r.nota) + '</p>' : ''}`;
  }

  // ---------- Descargas ----------
  function descargas(body, ds, meta) {
    const folder = ds.dataset.file.split('/').slice(0, -1).join('/');
    const files = (FCE_DATA.catalog.files || {})[meta.id] || [];
    body.innerHTML = `<p class="lead">Archivos originales del proyecto para esta librería. Se descargan directamente desde el repositorio.</p>
      <div class="grid g-2">${files.map(f => `<a class="card card--hover row" style="flex-wrap:nowrap;color:inherit;text-decoration:none" href="${fileHref(f.path)}" download>
        <div class="ico">${icon(f.path.endsWith('.docx') ? 'book' : f.path.endsWith('.pbix') ? 'chart' : 'table')}</div>
        <div style="min-width:0"><b style="overflow-wrap:anywhere">${esc(f.path.split('/').pop())}</b><div class="small muted">${esc(f.kind)} · ${esc(f.size)}</div></div></a>`).join('')}</div>
      <p class="small muted" style="margin-top:14px">Carpeta: <code>${esc(folder)}</code></p>`;
  }

  FCE.pages.banco = {
    title: 'Banco de datos',
    render(app, params) { return params[0] ? renderDetail(app, params[0], params[1]) : renderList(app); }
  };
})();
