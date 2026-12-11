window.FCE = window.FCE || {}; FCE.pages = FCE.pages || {};
(function () {
  'use strict';
  const { esc, $, $$, icon, makeChart, codeBlock, daxFunctions, isDark } = FCE.ui;
  const EN = () => FCE.engine;
  const SHOW_FIELDS = ['Objetivo analítico', 'Tabla donde crearla', 'Dependencias', 'Requisitos del modelo', 'Descripción línea por línea', 'Contextos relevantes', 'Ejemplo de visualización', 'Validación independiente', 'Errores frecuentes', 'Rendimiento', 'Compatibilidad'];
  const FIELD_NUM = { 'Objetivo analítico': 3, 'Pregunta de negocio': 4, 'Tabla donde crearla': 6, 'Dependencias': 7, 'Requisitos del modelo': 8, 'Descripción línea por línea': 9, 'Contextos relevantes': 10, 'Ejemplo de visualización': 11, 'Resultado esperado': 12, 'Validación independiente': 13, 'Errores frecuentes': 14, 'Rendimiento': 15, 'Compatibilidad': 16 };

  let state = null; // { ds, mid, ctx }

  function shell(app, mode) {
    const cat = FCE_DATA.catalog.catalog;
    app.innerHTML = `
    <div class="wrap page-head">
      <div class="eyebrow">Librería DAX & guía metodológica</div>
      <h1>DAX Lab</h1>
      <p class="lead">Explora las ${cat.reduce((a, c) => a + c.nfichas, 0)} medidas reales del proyecto: copia la fórmula, revisa su ficha de 16 campos y simula el resultado al cambiar el contexto de filtro con los datos descargados de cada fuente.</p>
      <div class="legend-kinds" style="margin-top:16px">
        <div class="card" style="padding:14px"><span class="badge badge--ok"><span class="dot"></span>Verificado</span><p class="small muted" style="margin:6px 0 0">Dato tomado de la fuente o comportamiento confirmado en Microsoft Learn.</p></div>
        <div class="card" style="padding:14px"><span class="badge badge--info"><span class="dot"></span>Propuesta metodológica</span><p class="small muted" style="margin:6px 0 0">Convención o decisión de diseño de la guía, no una norma oficial.</p></div>
        <div class="card" style="padding:14px"><span class="badge badge--warn"><span class="dot"></span>Ejemplo ilustrativo</span><p class="small muted" style="margin:6px 0 0">Modelo de prueba sintético: no son cifras oficiales de Colombia.</p></div>
      </div>
    </div>
    <div class="wrap" style="padding-top:22px">
      <div class="tabs"><a class="tab${mode === 'real' ? ' on' : ''}" href="#/dax-lab">Librerías con datos reales</a><a class="tab${mode === 'guia' ? ' on' : ''}" href="#/dax-lab/guia">Modelo de prueba (guía)</a></div>
      <div id="labBody"></div>
    </div>`;
  }

  // ===================== Librerías reales =====================
  async function renderReal(app, dsId, mid) {
    const cat = FCE_DATA.catalog.catalog;
    dsId = cat.some(c => c.id === dsId) ? dsId : 'dane-pib';
    if (!$('#labSide')) {
      shell(app, 'real');
      $('#labBody').innerHTML = `<div class="lab">
        <aside class="lab__side" id="labSide">
          <div class="field"><span class="lbl">Librería</span><select class="input" id="labDs">${cat.map(c => `<option value="${c.id}">${esc(c.num)} · ${esc(c.short)} (${esc(c.entity)})</option>`).join('')}</select></div>
          <input class="input" id="labQ" type="search" placeholder="Filtrar medidas o funciones…">
          <div class="mlist" id="labList"></div>
        </aside>
        <section id="labMain"><div class="loading"><span></span><span></span><span></span></div></section>
      </div>`;
      $('#labDs').addEventListener('change', (e) => { location.hash = '#/dax-lab/' + e.target.value; });
      $('#labQ').addEventListener('input', () => paintList());
    }
    $('#labDs').value = dsId;
    const ds = await EN().loadDataset(dsId);
    const f = ds.doc.fichas.find(x => x.id === mid) || ds.doc.fichas[0];
    const yrs = ds.years;
    if (!state || state.ds !== ds) state = { ds, ctx: { from: yrs[yrs.length - 1] - (ds.partial[yrs[yrs.length - 1]] ? 1 : 0), to: yrs[yrs.length - 1] - (ds.partial[yrs[yrs.length - 1]] ? 1 : 0), member: null } };
    state.mid = f.id;
    paintList();
    paintMeasure();
  }

  function paintList() {
    const { ds, mid } = state; const q = ($('#labQ').value || '').toLowerCase();
    $('#labList').innerHTML = ds.doc.fichas.filter(f => !q || (f.id + ' ' + f.name + ' ' + f.formula).toLowerCase().includes(q))
      .map(f => `<a class="mitem${f.id === mid ? ' on' : ''}" href="#/dax-lab/${ds.id}/${esc(f.id)}" style="color:inherit;text-decoration:none"><small>${esc(f.id)}</small><span>${esc(f.name)}</span></a>`).join('') || '<div class="empty">Sin coincidencias</div>';
  }

  function paintMeasure() {
    const { ds, mid } = state;
    const idx = ds.doc.fichas.findIndex(x => x.id === mid), f = ds.doc.fichas[idx];
    const kind = EN().classify(f.name, idx), info = EN().KIND_INFO[kind];
    const fns = daxFunctions(f.formula);
    const dim = ds.dims[0];
    const yrs = ds.years;
    const ctx = state.ctx;
    $('#labMain').innerHTML = `
      <div class="card">
        <div class="row between"><span class="num-badge">${esc(f.id)}</span><span class="row">${fns.map(x => '<span class="fn">' + esc(x) + '</span>').join('')}</span></div>
        <h2 style="margin:8px 0 6px">${esc(f.name)}</h2>
        <p class="lead" style="margin:0">${esc(f.fields['Pregunta de negocio'] || '')}</p>
        <div style="margin-top:16px">${codeBlock(f.formula)}</div>
        ${f.lead.length ? '<p class="small muted" style="margin-top:10px">' + f.lead.map(esc).join(' ') + '</p>' : ''}
      </div>

      <div class="sim" style="margin-top:16px">
        <div class="row between" style="margin-bottom:12px"><h3 style="margin:0">Simulación del resultado</h3><span class="badge badge--primary">Calculado en tu navegador</span></div>
        <div class="row" style="align-items:flex-end;gap:14px">
          <div class="field"><span class="lbl">Desde</span><select class="input" id="sFrom">${yrs.map(y => `<option${y === ctx.from ? ' selected' : ''}>${y}</option>`).join('')}</select></div>
          <div class="field"><span class="lbl">Hasta</span><select class="input" id="sTo">${yrs.map(y => `<option${y === ctx.to ? ' selected' : ''}>${y}</option>`).join('')}</select></div>
          ${dim ? `<div class="field" style="min-width:200px"><span class="lbl">${esc(dim.name)}</span><select class="input" id="sMem"><option value="">(todos)</option>${dim.order.map(k => `<option value="${esc(k)}"${ctx.member === k ? ' selected' : ''}>${esc(dim.labels[k])}</option>`).join('')}</select></div>` : ''}
        </div>
        <div class="grid g-2" style="margin-top:16px;align-items:center">
          <div>
            <div class="small muted" id="sCtx"></div>
            <div class="sim__result" id="sRes"></div>
            <div class="small" id="sNote" style="margin-top:4px;color:var(--text-2)"></div>
            <p class="small muted" style="margin-top:10px">${esc(info.desc)}</p>
          </div>
          <div class="chart chart--sm" id="sChart" style="height:220px"></div>
        </div>
        ${f.fields['Resultado esperado'] ? `<div class="expected" style="margin-top:12px"><b>Resultado esperado según la ficha (campo 12):</b> ${esc(f.fields['Resultado esperado'])}</div>` : ''}
        <p class="small muted" style="margin:10px 0 0">La simulación replica la lógica de la medida sobre el archivo normalizado. Para contextos por mes o trimestre consulta la ficha; las cifras de la ficha fueron validadas con pandas y SQLite.</p>
      </div>

      <h3 style="margin-top:22px">Ficha de 16 campos</h3>
      <div class="fields">
        ${SHOW_FIELDS.filter(k => f.fields[k]).map((k, i) => `<details class="fld"${i < 2 ? ' open' : ''}><summary><span><span class="num-badge">${FIELD_NUM[k]}.</span> ${esc(k)}</span></summary><div>${esc(f.fields[k])}</div></details>`).join('')}
      </div>
      <div class="row between" style="margin-top:18px">
        ${idx > 0 ? `<a class="btn btn--outline btn--sm" href="#/dax-lab/${ds.id}/${esc(ds.doc.fichas[idx - 1].id)}">← ${esc(ds.doc.fichas[idx - 1].id)}</a>` : '<span></span>'}
        <a class="btn btn--soft btn--sm" href="#/banco/${ds.id}/dashboard">${icon('chart')}Ver dashboard del dataset</a>
        ${idx < ds.doc.fichas.length - 1 ? `<a class="btn btn--outline btn--sm" href="#/dax-lab/${ds.id}/${esc(ds.doc.fichas[idx + 1].id)}">${esc(ds.doc.fichas[idx + 1].id)} →</a>` : '<span></span>'}
      </div>`;

    const run = () => {
      const res = EN().simulate(ds, kind, Object.assign({ measureName: f.name }, state.ctx));
      const v = ds.cfg.values[0];
      const fmt = (x) => x == null ? 'BLANK' : info.pct ? EN().NF2.format(x * 100) + ' %' : info.int ? EN().NF0.format(x) : EN().fmtNum(x);
      const c = state.ctx;
      $('#sCtx').textContent = (c.from === c.to ? 'Año ' + c.from : 'Años ' + c.from + '–' + c.to) + (c.member && dim ? ' · ' + dim.labels[c.member] : '') + (ds.partial[c.to] ? ' · año incompleto' : '');
      $('#sRes').innerHTML = res.value == null ? '<span class="sim__blank">BLANK</span>' : esc(fmt(res.value));
      $('#sNote').textContent = (res.note || '') + (info.pct || info.int ? '' : ' · ' + (ds.cfg.values[0].unit === 'valor del campo' ? 'valor sin unidad declarada' : 'unidad original del archivo'));
      // serie por año (cada año como contexto)
      const ys = ds.years;
      const vals = ys.map(y => EN().simulate(ds, kind, { measureName: f.name, from: kind === 'cagr' || kind === 'deficit' ? ys[0] : y, to: y, member: c.member }).value);
      makeChart($('#sChart'), {
        legend: false, grid: { left: 4, right: 8, top: 10, bottom: 4 },
        tooltip: { valueFormatter: (x) => fmt(x) },
        xAxis: { type: 'category', data: ys, axisLabel: { fontSize: 10 } },
        yAxis: { type: 'value', axisLabel: { formatter: (x) => info.pct ? EN().NF0.format(x * 100) + '%' : EN().fmtAxis(x), fontSize: 10 } },
        series: [{ type: 'bar', data: vals.map((x, i) => ({ value: x, itemStyle: { color: ys[i] >= c.from && ys[i] <= c.to ? '#f2a93b' : (ds.partial[ys[i]] ? '#9aa6b8' : ds.cfg.color), borderRadius: 3 } })), barMaxWidth: 18 }]
      });
    };
    const bind = (id, fn) => { const el = $(id); if (el) el.addEventListener('change', fn); };
    bind('#sFrom', (e) => { state.ctx.from = +e.target.value; if (state.ctx.from > state.ctx.to) { state.ctx.to = state.ctx.from; $('#sTo').value = state.ctx.to; } run(); });
    bind('#sTo', (e) => { state.ctx.to = +e.target.value; if (state.ctx.to < state.ctx.from) { state.ctx.from = state.ctx.to; $('#sFrom').value = state.ctx.from; } run(); });
    bind('#sMem', (e) => { state.ctx.member = e.target.value || null; run(); });
    run();
  }

  // ===================== Modelo de prueba (guía) =====================
  function guiaModel(G) {
    const tipo = {}; G.dim_rubro.data.forEach(r => { tipo[r[0]] = r[2]; });
    const deps = G.dim_departamento.data.map(r => ({ cod: r[0], nombre: r[1] }));
    const fin = G.fact_finanzas_publicas.data.map(r => ({ y: +r[0].slice(0, 4), m: +r[0].slice(5, 7), dep: r[1], rub: r[2], v: +r[3], tipo: tipo[r[2]] }));
    const lab = G.fact_mercado_laboral.data.map(r => ({ y: +r[0].slice(0, 4), m: +r[0].slice(5, 7), dep: r[1], oc: +r[2], de: +r[3] }));
    const ipc = {}; G.fact_ipc.data.forEach(r => { ipc[r[0].slice(0, 7)] = +r[1]; });
    const key = (y, m) => y * 100 + m;
    const inR = (x, c) => key(x.y, x.m) >= c.a && key(x.y, x.m) <= c.b && (!c.dep || x.dep === c.dep);
    const sum = (t, c, rub) => { let s = 0, any = false; fin.forEach(x => { if (x.tipo === t && inR(x, c) && (!rub || x.rub === rub)) { s += x.v; any = true; } }); return any ? s : null; };
    const M = {
      deps,
      ingresos: (c) => sum('Ingreso', c), gastos: (c) => sum('Gasto', c),
      balance: (c) => { const i = sum('Ingreso', c), g = sum('Gasto', c); return i == null && g == null ? null : (i || 0) - (g || 0); },
      total: () => fin.reduce((a, x) => a + x.v, 0),
      months: (c) => { const s = new Set(); fin.forEach(x => { if (inR(x, c)) s.add(key(x.y, x.m)); }); return [...s].sort(); },
      desempleo: (c) => { let d = 0, p = 0; lab.forEach(x => { if (inR(x, c)) { d += x.de; p += x.oc + x.de; } }); return p ? d / p : null; },
      ipc: (y, m) => ipc[y + '-' + String(m).padStart(2, '0')],
      inversion: (c) => sum('Gasto', c, 'R04'),
      ctx: (y, m1, m2, dep) => ({ a: key(y, m1), b: key(y, m2), dep })
    };
    return M;
  }

  async function renderGuia(app) {
    shell(app, 'guia');
    const G = await EN().loadGuia(), M = guiaModel(G);
    const st = { y: 2025, m: 0, dep: '', measure: 'ingresos' };
    const MEAS = [
      { id: 'ingresos', name: 'Ingresos', tag: 'ok', code: 'Ingresos =\nCALCULATE (\n    SUM ( fact_finanzas_publicas[valor_millones_cop] ),\n    dim_rubro[tipo_rubro] = "Ingreso"\n)', desc: 'Suma el valor en millones de COP filtrando únicamente los rubros de tipo "Ingreso". Es la medida base de la que dependen las demás.' },
      { id: 'gastos', name: 'Gastos', tag: 'ok', code: 'Gastos =\nCALCULATE (\n    SUM ( fact_finanzas_publicas[valor_millones_cop] ),\n    dim_rubro[tipo_rubro] = "Gasto"\n)', desc: 'Igual que Ingresos, pero con el filtro de rubros de tipo "Gasto".' },
      { id: 'balance', name: 'Balance fiscal', tag: 'info', code: 'Balance fiscal = [Ingresos] - [Gastos]', desc: 'Reutiliza las medidas base: buena práctica de la guía (C.7).' },
      { id: 'promedio', name: 'Ingreso promedio mensual', tag: 'info', code: 'Ingreso promedio mensual =\nAVERAGEX (\n    VALUES ( dim_calendario[anio_mes] ),\n    [Ingresos]\n)', desc: 'AVERAGEX itera sobre los meses visibles y evalúa [Ingresos] en cada uno (transición de contexto).' },
      { id: 'var', name: 'Variación anual ingresos', tag: 'ok', code: 'Variación anual ingresos =\nVAR ingresosActual = [Ingresos]\nVAR ingresosAnterior =\n    CALCULATE ( [Ingresos], SAMEPERIODLASTYEAR ( dim_calendario[fecha] ) )\nRETURN\n    IF ( NOT ISBLANK ( ingresosAnterior ), ingresosActual - ingresosAnterior )', desc: 'Diferencia contra el mismo período del año anterior; BLANK si no existe año previo (2023).' },
      { id: 'varpct', name: 'Variación anual ingresos (%)', tag: 'ok', pct: true, code: 'Variación anual ingresos (%) =\nVAR ingresosActual = [Ingresos]\nVAR ingresosAnterior =\n    CALCULATE ( [Ingresos], SAMEPERIODLASTYEAR ( dim_calendario[fecha] ) )\nRETURN\n    IF (\n        NOT ISBLANK ( ingresosAnterior ),\n        DIVIDE ( ingresosActual - ingresosAnterior, ingresosAnterior )\n    )', desc: 'DIVIDE evita el error de división por cero; las variables hacen la medida legible y eficiente.' },
      { id: 'ytd', name: 'Ingresos YTD', tag: 'ok', code: 'Ingresos YTD =\nTOTALYTD ( [Ingresos], dim_calendario[fecha] )', desc: 'Acumulado del año hasta la última fecha del contexto. Reinicia cada 1 de enero.' },
      { id: 'part', name: 'Participación en ingresos', tag: 'ok', pct: true, code: 'Participación en ingresos =\nDIVIDE (\n    [Ingresos],\n    CALCULATE ( [Ingresos], REMOVEFILTERS ( dim_departamento ) )\n)', desc: 'El denominador ignora el filtro de departamento (REMOVEFILTERS) y devuelve el total del modelo.' },
      { id: 'desempleo', name: 'Tasa de desempleo', tag: 'ok', pct: true, code: 'Tasa de desempleo =\nDIVIDE ( [Desocupados], [Población económicamente activa] )', desc: 'Razón de sumas, no promedio de tasas: promediar las 36 tasas departamento-mes de 2025 daría 8,41 %, un error conceptual.' },
      { id: 'mesespos', name: 'Meses con balance positivo', tag: 'info', int: true, code: 'Meses con balance positivo =\nCOUNTROWS (\n    FILTER (\n        VALUES ( dim_calendario[anio_mes] ),\n        [Balance fiscal] > 0\n    )\n)', desc: 'FILTER recorre cada mes y evalúa [Balance fiscal] en ese mes por transición de contexto; COUNTROWS cuenta los que pasan.' },
      { id: 'inflacion', name: 'Inflación anual', tag: 'warn', pct: true, code: 'Inflación anual =\nVAR ipcActual = [IPC]\nVAR ipcAnterior =\n    CALCULATE ( [IPC], SAMEPERIODLASTYEAR ( dim_calendario[fecha] ) )\nRETURN\n    DIVIDE ( ipcActual, ipcAnterior ) - 1', desc: 'IPC ficticio (base 2023-01 = 100). En 2023 queda vacío porque no existe IPC de 2022 en el modelo. El IPC no se relaciona con departamento.' }
    ];
    const calc = (id, y, m, dep) => {
      const m1 = m ? (id === 'ytd' ? 1 : m) : 1, m2 = m || 12;
      const c = M.ctx(y, m1, m2, dep), cp = M.ctx(y - 1, m1, m2, dep);
      switch (id) {
        case 'ingresos': return { v: M.ingresos(c) };
        case 'gastos': return { v: M.gastos(c) };
        case 'balance': return { v: M.balance(c), n: EN().NF0.format(M.ingresos(c) || 0) + ' − ' + EN().NF0.format(M.gastos(c) || 0) };
        case 'promedio': { const ms = M.months(c), i = M.ingresos(c); return { v: ms.length ? i / ms.length : null, n: EN().NF0.format(i || 0) + ' ÷ ' + ms.length + ' meses' }; }
        case 'var': { const a = M.ingresos(c), b = M.ingresos(cp); return b == null ? { v: null, n: 'No hay año anterior en el modelo' } : { v: (a || 0) - b, n: EN().NF0.format(a || 0) + ' − ' + EN().NF0.format(b) }; }
        case 'varpct': { const a = M.ingresos(c), b = M.ingresos(cp); return b == null ? { v: null, n: 'No hay año anterior en el modelo' } : { v: ((a || 0) - b) / b, n: '(' + EN().NF0.format(a || 0) + ' − ' + EN().NF0.format(b) + ') ÷ ' + EN().NF0.format(b) }; }
        case 'ytd': return { v: M.ingresos(M.ctx(y, 1, m || 12, dep)), n: 'Acumulado enero–' + (m ? MES[m - 1] : 'diciembre') + ' ' + y };
        case 'part': { if (!dep) return { v: 1, n: 'Sin departamento seleccionado: 100 %' }; const a = M.ingresos(c), t = M.ingresos(M.ctx(y, m1, m2, '')); return { v: a / t, n: EN().NF0.format(a) + ' ÷ ' + EN().NF0.format(t) }; }
        case 'desempleo': return { v: M.desempleo(c) };
        case 'mesespos': { const ms = M.months(c); let n = 0; ms.forEach(k => { const yy = Math.floor(k / 100), mm = k % 100; if (M.balance(M.ctx(yy, mm, mm, dep)) > 0) n++; }); return { v: n, n: 'de ' + ms.length + ' meses' }; }
        case 'inflacion': { const mm = m || 12; const a = M.ipc(y, mm), b = M.ipc(y - 1, mm); return b == null ? { v: null, n: 'No existe IPC del año anterior' } : { v: a / b - 1, n: 'IPC ' + EN().NF2.format(a) + ' ÷ ' + EN().NF2.format(b) + ' − 1' }; }
      }
    };
    const MES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
    const fmt = (x, meas) => x == null ? 'BLANK' : meas.pct ? EN().NF2.format(x * 100) + ' %' : meas.int ? EN().NF0.format(x) : EN().fmtNum(x);

    // Autoverificación contra valores_control.txt
    const checks = [
      ['Total valor sin filtros', M.total(), 1921568],
      ['Ingresos 2025', M.ingresos(M.ctx(2025, 1, 12)), 362958],
      ['Gastos 2025', M.gastos(M.ctx(2025, 1, 12)), 344688],
      ['Balance fiscal 2025', M.balance(M.ctx(2025, 1, 12)), 18270],
      ['Ingresos 2025 · Antioquia', M.ingresos(M.ctx(2025, 1, 12, '05')), 106752],
      ['Ingresos 2025 · Bogotá D.C.', M.ingresos(M.ctx(2025, 1, 12, '11')), 170804],
      ['Ingresos YTD a marzo 2025', M.ingresos(M.ctx(2025, 1, 3)), 85680],
      ['Var. anual ingresos marzo 2025', M.ingresos(M.ctx(2025, 3, 3)) - M.ingresos(M.ctx(2024, 3, 3)), 2284],
      ['Tasa de desempleo 2025', M.desempleo(M.ctx(2025, 1, 12)), 0.08301, true],
      ['Inflación anual dic 2024', M.ipc(2024, 12) / M.ipc(2023, 12) - 1, 0.062714, true],
      ['DATEADD (−1 trimestre) ene–feb 2025', M.ingresos(M.ctx(2024, 10, 11)), 55786],
      ['PARALLELPERIOD (−1 trimestre) ene–feb 2025', M.ingresos(M.ctx(2024, 10, 12)), 83966]
    ];
    const okN = checks.filter(c => c[3] ? Math.abs(c[1] - c[2]) < 5e-5 : Math.round(c[1]) === c[2]).length;

    $('#labBody').innerHTML = `
      <div class="callout callout--warn" style="margin-bottom:18px"><b>Ejemplo ilustrativo.</b> Modelo de prueba sintético de la guía: <code>fact_finanzas_publicas</code> + <code>dim_calendario</code> + <code>dim_rubro</code> + <code>dim_departamento</code> + <code>fact_mercado_laboral</code> + <code>fact_ipc</code>. Las cifras no son datos oficiales.</div>
      <div class="lab">
        <aside class="lab__side"><div class="mlist" id="gList"></div></aside>
        <section>
          <div class="card" id="gMain"></div>
          <div class="sim" style="margin-top:16px">
            <div class="row between" style="margin-bottom:12px"><h3 style="margin:0">Simulación del resultado</h3><span class="badge badge--primary">Contexto de filtro</span></div>
            <div class="row" style="gap:14px;align-items:flex-end">
              <div class="field"><span class="lbl">Año</span><div class="seg" id="gY">${[2023, 2024, 2025].map(y => `<button data-y="${y}" class="${y === st.y ? 'on' : ''}">${y}</button>`).join('')}</div></div>
              <div class="field"><span class="lbl">Departamento</span><select class="input" id="gD"><option value="">(todos)</option>${M.deps.map(d => `<option value="${d.cod}">${esc(d.nombre)}</option>`).join('')}</select></div>
            </div>
            <div class="field" style="margin-top:12px"><span class="lbl">Mes (opcional)</span><div class="month-grid" id="gM"><button data-m="0" class="on" style="grid-column:span 12">Año completo</button>${MES.map((m, i) => `<button data-m="${i + 1}">${m}</button>`).join('')}</div></div>
            <div class="grid g-2" style="margin-top:16px;align-items:center">
              <div><div class="small muted" id="gCtx"></div><div class="sim__result" id="gRes"></div><div class="small" id="gNote" style="color:var(--text-2)"></div></div>
              <div class="chart chart--sm" id="gChart" style="height:220px"></div>
            </div>
          </div>
        </section>
      </div>
      <div class="section--tight">
        <div class="row between"><h2 style="margin:0">Autoverificación contra valores de control</h2><span class="badge ${okN === checks.length ? 'badge--ok' : 'badge--warn'}"><span class="dot"></span>${okN} de ${checks.length} coinciden</span></div>
        <p class="muted">Las medidas se recalculan aquí sobre los mismos CSV de la guía y se comparan con <code>valores_control.txt</code> (generado con pandas por <code>generar_datos.py</code>).</p>
        <div class="table-wrap"><table class="t"><thead><tr><th>Control</th><th class="num">Calculado aquí</th><th class="num">Esperado</th><th>Estado</th></tr></thead><tbody>
          ${checks.map(c => { const ok = c[3] ? Math.abs(c[1] - c[2]) < 5e-5 : Math.round(c[1]) === c[2]; return `<tr><td>${esc(c[0])}</td><td class="num">${c[3] ? EN().NF2.format(c[1] * 100) + ' %' : EN().NF0.format(c[1])}</td><td class="num">${c[3] ? EN().NF2.format(c[2] * 100) + ' %' : EN().NF0.format(c[2])}</td><td><span class="badge ${ok ? 'badge--ok' : 'badge--bad'}">${ok ? '✓ Coincide' : '✗ Difiere'}</span></td></tr>`; }).join('')}
        </tbody></table></div>
      </div>`;

    function paint() {
      const meas = MEAS.find(m => m.id === st.measure);
      $('#gList').innerHTML = MEAS.map(m => `<button class="mitem${m.id === st.measure ? ' on' : ''}" data-id="${m.id}"><small>${m.tag === 'ok' ? 'Verificado en Microsoft Learn' : m.tag === 'info' ? 'Propuesta metodológica' : 'Ejemplo ilustrativo'}</small><span>${esc(m.name)}</span></button>`).join('');
      $('#gMain').innerHTML = `<div class="row between"><h2 style="margin:0">${esc(meas.name)}</h2><span class="badge ${meas.tag === 'ok' ? 'badge--ok' : meas.tag === 'info' ? 'badge--info' : 'badge--warn'}">${meas.tag === 'ok' ? 'Verificado' : meas.tag === 'info' ? 'Propuesta' : 'Ilustrativo'}</span></div><p class="muted" style="margin:8px 0 14px">${esc(meas.desc)}</p>${codeBlock(meas.code)}`;
      const r = calc(meas.id, st.y, st.m, st.dep);
      const depName = st.dep ? M.deps.find(d => d.cod === st.dep).nombre : 'todos los departamentos';
      $('#gCtx').textContent = (st.m ? MES[st.m - 1] + ' ' : '') + st.y + ' · ' + depName;
      $('#gRes').innerHTML = r.v == null ? '<span class="sim__blank">BLANK</span>' : esc(fmt(r.v, meas)) + (meas.pct || meas.int ? '' : ' <span class="small muted" style="font-size:.9rem">millones COP</span>');
      $('#gNote').textContent = r.n || '';
      const months = MES.map((m, i) => calc(meas.id, st.y, i + 1, st.dep).v);
      makeChart($('#gChart'), {
        legend: false, grid: { left: 4, right: 8, top: 10, bottom: 4 }, tooltip: { valueFormatter: (x) => fmt(x, meas) },
        xAxis: { type: 'category', data: MES, axisLabel: { fontSize: 10 } },
        yAxis: { type: 'value', axisLabel: { formatter: (x) => meas.pct ? EN().NF1.format(x * 100) + '%' : EN().fmtAxis(x), fontSize: 10 } },
        series: [{ type: meas.id === 'ytd' ? 'line' : 'bar', data: months.map((v, i) => ({ value: v, itemStyle: { color: st.m === i + 1 ? '#f2a93b' : '#2f6fd6', borderRadius: 3 } })), barMaxWidth: 18, smooth: .2, areaStyle: meas.id === 'ytd' ? { opacity: .12 } : undefined }]
      });
    }
    $('#gList').addEventListener('click', (e) => { const b = e.target.closest('.mitem'); if (b) { st.measure = b.dataset.id; paint(); } });
    $('#gY').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; st.y = +b.dataset.y; $$('#gY button').forEach(x => x.classList.toggle('on', x === b)); paint(); });
    $('#gM').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; st.m = +b.dataset.m; $$('#gM button').forEach(x => x.classList.toggle('on', x === b)); paint(); });
    $('#gD').addEventListener('change', (e) => { st.dep = e.target.value; paint(); });
    paint();
  }

  FCE.pages['dax-lab'] = {
    title: 'DAX Lab',
    render(app, params) {
      state = null;
      if (params[0] === 'guia') return renderGuia(app);
      return renderReal(app, params[0], params[1]);
    },
    update(params) {
      // Navegación entre medidas sin re-renderizar la página completa
      if (params[0] === 'guia' || !$('#labSide')) return false;
      renderReal(document.getElementById('app'), params[0], params[1]).then(() => { const m = $('#labMain'); if (m && window.innerWidth < 960) m.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
      return true;
    }
  };
})();
