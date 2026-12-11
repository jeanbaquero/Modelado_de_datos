window.FCE = window.FCE || {}; FCE.pages = FCE.pages || {};
(function () {
  'use strict';
  const { esc, $, $$, icon, makeChart, isDark } = FCE.ui;
  const avg = (s) => { const v = s.filter(x => x != null); return v.reduce((a, b) => a + b, 0) / v.length; };
  function scoreColor(v) {
    if (v == null) return isDark() ? 'background:#22314b;color:#7d8ba3' : 'background:#eef2f8;color:#7a879b';
    const t = (v - 2) / 3; // 2..5
    const dark = isDark();
    const hue = 10 + t * 140; const l = dark ? 30 + t * 6 : 92 - t * 22; const s = dark ? 45 : 70;
    return 'background:hsl(' + hue + ' ' + s + '% ' + l + '%);color:' + (dark ? '#e8eef8' : 'hsl(' + hue + ' 60% 22%)');
  }
  const LOGOS = ['dane', 'banrep', 'minhacienda', 'datosgov', 'dnp', 'sfc', 'dian', 'bm', 'fmi', 'cepal', 'ocde'];
  // Logo de la fuente en una placa blanca (los logos oficiales están pensados para fondo claro)
  function logo(f, cls) {
    return '<span class="src-logo' + (cls ? ' ' + cls : '') + '">' + (LOGOS.includes(f.id)
      ? '<img src="assets/img/logos/' + f.id + '.png" alt="Logo de ' + esc(f.nombre) + '" loading="lazy">'
      : '<span class="src-logo__fb">' + icon(f.ambito === 'Nacional' ? 'flag' : 'globe') + '</span>') + '</span>';
  }
  const libName = (id) => (FCE_DATA.catalog.catalog.find(c => c.id === id) || {}).short || id;
  // Color predominante de cada logo [tema claro, tema oscuro]. Las fuentes con azules parecidos
  // (Hacienda, datos.gov.co, Banco Mundial, FMI, CEPAL, DIAN) usan tonos distintos para diferenciarse.
  const SRC_COLOR = {
    dane: ['#b5174a', '#e0507e'],        // magenta DANE
    banrep: ['#2e2e2e', '#c9c9c9'],      // negro/gris carbón
    minhacienda: ['#0a2a4a', '#5f86b3'], // azul marino oscuro
    datosgov: ['#1a3f8f', '#7d9ff0'],    // azul rey
    dnp: ['#4a5a6a', '#9aabbd'],         // gris pizarra
    sfc: ['#e0b000', '#f5c400'],         // amarillo
    dian: ['#0a9ccc', '#3cc3ef'],        // cian
    bm: ['#5a7fc0', '#a3bdf0'],          // azul claro (pervinca)
    fmi: ['#0a6be0', '#4d97ff'],         // azul intenso
    cepal: ['#2a6f8f', '#62a9c8'],       // azul acero verdoso
    ocde: ['#8a8a8a', '#b5b5b5']         // gris medio
  };
  const srcColor = (id) => (SRC_COLOR[id] || ['#2f6fd6', '#6ea8ff'])[isDark() ? 1 : 0];
  FCE.pages.fuentes = {
    title: 'Mapeo de fuentes',
    render(app, params) {
      if (params[0]) return this.detail(app, params[0]);
      const C = FCE.content;
      const st = { filter: 'all', sel: ['dane', 'banrep', 'bm'], sort: null, focus: null };
      app.innerHTML = `
      <div class="wrap page-head">
        <div class="eyebrow">Mapeo de fuentes</div>
        <h1>Fuentes de datos abiertos evaluadas</h1>
        <p class="lead">${C.fuentes.length} fuentes (7 colombianas y 4 internacionales) con ficha técnica de 16 criterios y una escala propia de calidad y vigencia de 1 (muy bajo) a 5 (muy alto) en ocho dimensiones. La escala es una <b>propuesta metodológica</b>, no una certificación oficial.</p>
      </div>
      <div class="wrap section--tight">
        <div class="toolbar">
          <div class="field"><span class="lbl">Mostrar</span>
            <div class="seg" id="fFilter">
              <button data-f="all" class="on">Todas</button><button data-f="Nacional">Nacionales</button><button data-f="Internacional">Internacionales</button><button data-f="api">Con API</button>
            </div></div>
          <div class="field" style="flex:1"><span class="lbl">Comparar en el radar (máx. 3)</span><div class="chips" id="fSel"></div></div>
        </div>
        <div class="grid g-2">
          <div class="chart-card"><div class="chart-card__head"><h3>Perfil de calidad y vigencia</h3><span class="badge">Escala 1–5</span></div><div class="chart" id="radar"></div></div>
          <div class="chart-card"><div class="chart-card__head"><h3>Integración vs. relevancia para la FCE</h3><span class="badge">Tamaño = promedio</span></div><div class="chart" id="bubble"></div></div>
        </div>
      </div>
      <div class="wrap section--tight">
        <div class="row between"><h2 style="margin:0">Tabla comparativa de calidad y vigencia</h2><span class="muted small">Haz clic en un criterio para ordenar</span></div>
        <div class="table-wrap" style="margin-top:14px"><table class="t" id="heat"></table></div>
        <p class="small muted" style="margin-top:8px">datos.gov.co y TerriData son plataformas agregadoras: su exactitud depende de cada entidad de origen, por lo que se califica con un valor intermedio de 3,5. Los valores intermedios (3–4) se muestran como 3,5.</p>
      </div>
      <div class="wrap section--tight"><h2>Fichas de las fuentes</h2><div class="grid g-3" id="fCards"></div></div>`;

      const visible = () => C.fuentes.filter(f => st.filter === 'all' ? true : st.filter === 'api' ? /^Sí/.test(f.api) : f.ambito === st.filter);

      function paintSel() {
        $('#fSel').innerHTML = C.fuentes.map((f, i) => `<button class="chip${st.sel.includes(f.id) ? ' on' : ''}" data-id="${f.id}"><span class="sw" style="background:${srcColor(f.id)}"></span>${esc(f.nombre)}</button>`).join('');
      }
      // Radar: al hacer clic en un nombre de la leyenda, esa fuente se resalta (sin ocultar ni mostrar series).
      // Un segundo clic sobre el mismo nombre quita el resalte.
      function radarSeries(sel) {
        const ord = sel.slice().sort((a, b) => (a.nombre === st.focus) - (b.nombre === st.focus)); // la resaltada se dibuja encima
        return [{ type: 'radar', data: ord.map(f => {
          const col = srcColor(f.id), on = f.nombre === st.focus, dim = st.focus && !on;
          return { name: f.nombre, value: f.scores.map(x => x == null ? 0 : x), symbolSize: on ? 8 : 5,
            itemStyle: { color: col, opacity: dim ? .35 : 1, borderColor: on ? '#fff' : col, borderWidth: on ? 1.5 : 0 },
            areaStyle: { color: col, opacity: on ? .4 : dim ? .05 : .15 },
            lineStyle: { color: col, width: on ? 4.5 : 2.5, opacity: dim ? .35 : 1, shadowBlur: on ? 12 : 0, shadowColor: col } };
        }) }];
      }
      const radarLegend = (sel) => ({ selectedMode: true, selected: Object.fromEntries(sel.map(f => [f.nombre, true])),
        data: sel.map(f => ({ name: f.nombre, textStyle: f.nombre === st.focus ? { fontWeight: 'bold', fontSize: 12.5 } : {} })) });
      function paintRadar() {
        const sel = C.fuentes.filter(f => st.sel.includes(f.id));
        if (st.focus && !sel.some(f => f.nombre === st.focus)) st.focus = null;
        const ch = makeChart($('#radar'), {
          tooltip: { trigger: 'item' },
          legend: radarLegend(sel),
          radar: { radius: '62%', center: ['50%', '48%'], indicator: C.criterios.map(c => ({ name: c, max: 5, min: 0 })), splitNumber: 5,
            axisName: { color: isDark() ? '#a9b7cc' : '#4a5970', fontSize: 11 }, splitLine: { lineStyle: { color: isDark() ? '#22314b' : '#e1e7f0' } },
            splitArea: { areaStyle: { color: ['transparent'] } }, axisLine: { lineStyle: { color: isDark() ? '#22314b' : '#e1e7f0' } } },
          series: radarSeries(sel)
        });
        if (!ch) return;
        ch.on('legendselectchanged', (e) => {
          st.focus = st.focus === e.name ? null : e.name;
          ch.setOption({ legend: radarLegend(sel), series: radarSeries(sel) });
        });
      }
      function paintBubble() {
        const intMap = { 'Muy alta': 5, 'Alta': 4, 'Media-alta': 3.5, 'Media': 3, 'Media (Power Query web)': 3, 'Baja-media': 2 };
        const data = visible().map(f => [f.scores[6], f.scores[7], avg(f.scores), f.nombre, f.ambito]);
        makeChart($('#bubble'), {
          tooltip: { trigger: 'item', formatter: (p) => '<b>' + esc(p.data[3]) + '</b><br>Integración: ' + p.data[0] + '<br>Relevancia FCE: ' + p.data[1] + '<br>Promedio: ' + FCE.engine.NF2.format(p.data[2]) },
          legend: { data: ['Nacional', 'Internacional'] },
          xAxis: { type: 'value', name: 'Facilidad de integración', nameLocation: 'middle', nameGap: 28, min: 1.5, max: 5.5 },
          yAxis: { type: 'value', name: 'Relevancia FCE', min: 3.5, max: 5.5 },
          series: ['Nacional', 'Internacional'].map((amb, i) => ({
            name: amb, type: 'scatter', data: data.filter(d => d[4] === amb).map((d, i) => [d[0] + (((i * 37) % 7) / 6 - .5) * .14, d[1] + (((i * 53) % 5) / 4 - .5) * .14, d[2], d[3]]),
            symbolSize: (d) => 10 + (d[2] - 3) * 18, itemStyle: { opacity: .8, color: i ? '#f2a93b' : '#2f6fd6' },
            label: { show: true, formatter: (p) => p.data[3], position: 'top', fontSize: 10, color: isDark() ? '#a9b7cc' : '#4a5970' }
          }))
        });
      }
      function paintHeat() {
        let rows = visible().slice();
        if (st.sort != null) rows.sort((a, b) => (st.sort === 8 ? avg(b.scores) - avg(a.scores) : (b.scores[st.sort] || 0) - (a.scores[st.sort] || 0)));
        $('#heat').innerHTML = '<thead><tr><th>Fuente</th><th>Ámbito</th>' + C.criterios.map((c, i) => '<th class="sortable num" data-s="' + i + '">' + esc(c) + (st.sort === i ? ' ▼' : '') + '</th>').join('') + '<th class="sortable num" data-s="8">Promedio' + (st.sort === 8 ? ' ▼' : '') + '</th></tr></thead><tbody>' +
          rows.map(f => '<tr><td><a class="src-name" href="#/fuentes/' + f.id + '">' + logo(f, 'src-logo--xs') + '<b>' + esc(f.nombre) + '</b></a></td><td><span class="badge ' + (f.ambito === 'Nacional' ? 'badge--primary' : 'badge--accent') + '">' + f.ambito + '</span></td>' +
            f.scores.map(s => '<td class="num"><span class="score" style="' + scoreColor(s) + '">' + (s == null ? 'N/E' : String(s).replace('.', ',')) + '</span></td>').join('') +
            '<td class="num"><b>' + FCE.engine.NF2.format(avg(f.scores)) + '</b></td></tr>').join('') + '</tbody>';
      }
      function paintCards() {
        $('#fCards').innerHTML = visible().map(f => `<a class="card card--hover ds-card src-card" href="#/fuentes/${f.id}" style="color:inherit;text-decoration:none">
          ${logo(f)}
          <div class="src-card__badges"><span class="badge ${f.ambito === 'Nacional' ? 'badge--primary' : 'badge--accent'}">${f.ambito}</span><span class="badge ${/^Sí/.test(f.api) ? 'badge--ok' : 'badge--warn'}">API: ${esc(f.api)}</span></div>
          <h3>${esc(f.nombre)}</h3><p class="muted small" style="margin:0">${esc(f.largo)}</p>
          <div class="chips">${f.temas.slice(0, 4).map(t => '<span class="badge">' + esc(t) + '</span>').join('')}</div>
          <div class="meta"><div><span>Frecuencia</span><b>${esc(f.frecuencia)}</b></div><div><span>Librerías</span><b>${f.libs.length}</b></div></div></a>`).join('');
      }
      function all() { paintSel(); paintRadar(); paintBubble(); paintHeat(); paintCards(); }
      $('#fFilter').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; st.filter = b.dataset.f; $$('#fFilter button').forEach(x => x.classList.toggle('on', x === b)); paintBubble(); paintHeat(); paintCards(); });
      $('#fSel').addEventListener('click', (e) => {
        const b = e.target.closest('.chip'); if (!b) return; const id = b.dataset.id;
        if (st.sel.includes(id)) st.sel = st.sel.filter(x => x !== id); else { st.sel.push(id); if (st.sel.length > 3) st.sel.shift(); }
        paintSel(); paintRadar();
      });
      $('#heat').addEventListener('click', (e) => { const th = e.target.closest('th[data-s]'); if (th) { st.sort = +th.dataset.s; paintHeat(); } });
      all();
    },

    detail(app, id) {
      const C = FCE.content, f = C.fuentes.find(x => x.id === id);
      if (!f) { app.innerHTML = '<div class="wrap section empty">Fuente no encontrada. <a href="#/fuentes">Volver</a></div>'; return; }
      this.title = f.nombre;
      app.innerHTML = `
      <div class="dhead"><div class="wrap">
        <a class="back" href="#/fuentes">← Todas las fuentes</a>
        <div class="dhead__src">${logo(f, 'src-logo--lg')}<div><h1>${esc(f.nombre)}</h1><p>${esc(f.largo)}</p></div></div>
        <div class="row"><span class="badge">${esc(f.ambito)}</span><span class="badge">API: ${esc(f.api)}</span><span class="badge">Relevancia FCE: ${esc(f.relevancia)}</span></div>
      </div></div>
      <div class="wrap section--tight">
        <div class="grid g-2">
          <div class="stack">
            <div class="dl">
              <div>Enlace oficial</div><div><a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.url)}</a></div>
              <div>Tipo de información</div><div>${esc(f.tipo)}</div>
              <div>Temas</div><div>${f.temas.map(esc).join(' · ')}</div>
              <div>Formatos</div><div>${esc(f.formatos)}</div>
              <div>Frecuencia</div><div>${esc(f.frecuencia)}</div>
              <div>API pública</div><div>${esc(f.api)}</div>
              <div>Conexión BI / Python</div><div>${esc(f.integracion)}</div>
              <div>Limitaciones</div><div>${esc(f.limitaciones)}</div>
            </div>
          </div>
          <div class="chart-card"><div class="chart-card__head"><h3>Puntuación por criterio</h3><span class="badge">Promedio ${FCE.engine.NF2.format(avg(f.scores))}</span></div><div class="chart" id="fBar"></div></div>
        </div>
        <h2 style="margin-top:32px">Librerías DAX construidas con esta fuente</h2>
        <div class="grid g-3">${f.libs.map(l => `<a class="card card--hover" href="#/banco/${l}" style="color:inherit;text-decoration:none"><div class="num-badge">Librería ${esc((FCE_DATA.catalog.catalog.find(c => c.id === l) || {}).num || '')}</div><h3 style="margin-top:6px">${esc(libName(l))}</h3><span class="small" style="font-weight:700;color:var(--primary-2)">Abrir dataset →</span></a>`).join('')}</div>
      </div>`;
      const vals = f.scores.map(x => x == null ? 0 : x);
      makeChart($('#fBar'), {
        legend: false, grid: { left: 8, right: 30, top: 8, bottom: 8 },
        tooltip: { trigger: 'item', formatter: (p) => esc(p.name) + ': <b>' + (f.scores[p.dataIndex] == null ? 'No evaluable' : f.scores[p.dataIndex]) + '</b>' },
        xAxis: { type: 'value', max: 5 }, yAxis: { type: 'category', data: C.criterios.slice().reverse() },
        series: [{ type: 'bar', barWidth: 14, data: vals.slice().reverse().map(v => ({ value: v, itemStyle: { borderRadius: [0, 6, 6, 0], color: v >= 4.5 ? '#1fa37a' : v >= 3.5 ? '#2f6fd6' : v >= 2.5 ? '#f2a93b' : v === 0 ? '#9aa6b8' : '#e05a47' } })), label: { show: true, position: 'right', formatter: (p) => p.value ? String(p.value).replace('.', ',') : 'N/E', color: isDark() ? '#a9b7cc' : '#4a5970' } }]
      });
    }
  };
})();
