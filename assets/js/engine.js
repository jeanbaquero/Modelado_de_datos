/* Motor de datos: configuración por dataset, agregación temporal y simulación de medidas DAX.
   Replica en JavaScript la semántica de las fichas (BLANK, SAMEPERIODLASTYEAR, TOTALYTD,
   LASTNONBLANKVALUE, RANKX, TCAC) sobre los archivos normalizados del banco. */
window.FCE = window.FCE || {};
(function () {
  'use strict';

  // ---------- Configuración de cada dataset ----------
  const CFG = {
    'dane-pib': { fact: 'fact_pib_departamental', grain: 'A', color: '#2f6fd6',
      dims: [{ key: 'cod_departamento', table: 'dim_departamento', name: 'Departamento' }],
      values: [{ col: 'pib_corriente', label: 'PIB corriente', unit: 'miles de millones COP' }],
      topN: 8 },
    'dane-omc': { fact: 'fact_exportaciones_omc', grain: 'M', color: '#1fa37a',
      dims: [{ key: 'cod_grupo', table: 'dim_grupo_omc', name: 'Grupo OMC' }],
      values: [{ col: 'valor_fob_miles_usd', label: 'Exportaciones FOB', unit: 'millones USD FOB', scale: 1e-3 }] },
    'banrep-remesas': { fact: 'fact_remesas', grain: 'Q', color: '#e05a47', dims: [],
      values: [{ col: 'ingresos_musd', label: 'Remesas recibidas', unit: 'millones USD' }] },
    'secop': { fact: 'fact_contratos_secop', grain: 'M', color: '#7b5cd6',
      dims: [{ key: 'cod_tipo', table: 'dim_tipo_contrato', name: 'Tipo de contrato' }],
      values: [{ col: 'num_contratos', label: 'Contratos firmados', unit: 'contratos', int: true }] },
    'terridata': { fact: 'fact_finanzas_departamentales', grain: 'A', color: '#13a3c2',
      dims: [{ key: 'cod_departamento', table: 'dim_departamento', name: 'Departamento' }],
      values: [{ col: 'ingresos_totales', label: 'Ingresos totales', unit: 'miles de millones COP', scale: 1e-3 },
        { col: 'gastos_totales', label: 'Gastos totales', unit: 'miles de millones COP', scale: 1e-3 }],
      topN: 8 },
    'sfc': { fact: 'fact_desembolsos', grain: 'M', color: '#c2549a',
      dims: [{ key: 'cod_tipo', table: 'dim_tipo_credito', name: 'Modalidad de crédito' }],
      values: [{ col: 'monto_desembolsado(Expresado_en_millones)', label: 'Desembolsos', unit: 'miles de millones COP' },
        { col: 'num_creditos', label: 'Número de créditos', unit: 'créditos', int: true },
        { ratio: ['tm(Expresado_en_millones)', 'monto_desembolsado(Expresado_en_millones)'], label: 'Tasa efectiva ponderada', unit: '% E.A.', pct: true }] },
    'dian': { fact: 'fact_recaudo', grain: 'M', color: '#f2a93b',
      dims: [{ key: 'cod_impuesto', table: 'dim_impuesto', name: 'Impuesto' }],
      values: [{ col: 'recaudo_millones', label: 'Recaudo bruto', unit: 'miles de millones COP', scale: 1e-3 }] },
    'bm': { fact: 'fact_exportaciones_pais', grain: 'A', color: '#2f6fd6', simScale: 1e-9,
      dims: [{ key: 'cod_pais', table: 'dim_pais', name: 'País' }],
      values: [{ col: 'exportaciones_usd', label: 'Exportaciones de bienes y servicios', unit: 'miles de millones USD', scale: 1e-9 }] },
    'fmi': { fact: 'fact_cuenta_corriente', grain: 'A', color: '#8a9a2b', flag: 'es_proyeccion',
      dims: [{ key: 'cod_pais', table: 'dim_pais', name: 'País' }],
      values: [{ col: 'saldo_mmusd', label: 'Saldo de la cuenta corriente', unit: 'miles de millones USD' }] },
    'cepal': { fact: 'fact_ied', grain: 'A', color: '#1fa37a',
      dims: [{ key: 'cod_pais', table: 'dim_pais', name: 'País' }],
      values: [{ col: 'ied_neta_musd', label: 'IED neta', unit: 'millones USD' }] },
    'ocde': { fact: 'fact_cuentas_trimestrales', grain: 'Q', color: '#7b5cd6', noTotal: true,
      dims: [{ key: 'cod_componente', table: 'dim_componente', name: 'Componente', defaults: ['B1GQ', 'P3', 'P51G', 'P6', 'P7'] }],
      values: [{ col: 'valor_millones_cop', label: 'Valor', unit: 'billones COP', scale: 1e-6 }] },
    'minhacienda': { fact: 'fact_deuda_gg', grain: 'Q', color: '#e05a47', stock: true,
      dims: [{ key: 'cod_subsector', table: 'dim_subsector', name: 'Subsector' }, { key: 'cod_tipo', table: 'dim_tipo_deuda', name: 'Tipo de deuda' }],
      values: [{ col: 'saldo_millones', label: 'Saldo de la deuda bruta', unit: 'billones COP', scale: 1e-6 }] },
    'mincit': { fact: 'fact_exportaciones', grain: 'Q', color: '#13a3c2', dims: [], multiValue: true,
      values: [{ col: 'valor_total', label: 'Total (bienes + servicios)', unit: 'valor del campo' },
        { col: 'valor_bienes', label: 'Bienes', unit: 'valor del campo' },
        { col: 'valor_bienes_nme', label: 'Bienes no minero-energéticos', unit: 'valor del campo' },
        { col: 'valor_servicios', label: 'Servicios', unit: 'valor del campo' },
        { col: 'valor_nme_con_servicios', label: 'NME + servicios', unit: 'valor del campo' }] }
  };
  const PALETTE = ['#2f6fd6', '#f2a93b', '#1fa37a', '#e05a47', '#7b5cd6', '#13a3c2', '#c2549a', '#8a9a2b', '#5b6b82', '#d4762c', '#3d9970', '#a05195'];
  const GRAIN_NAME = { A: 'Anual', Q: 'Trimestral', M: 'Mensual' };
  const PER_YEAR = { A: 1, Q: 4, M: 12 };

  // ---------- Carga perezosa de datos ----------
  const cache = {};
  function loadScript(src) {
    return new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = src; s.onload = res; s.onerror = () => rej(new Error('No se pudo cargar ' + src));
      document.head.appendChild(s);
    });
  }
  async function loadDataset(id) {
    if (cache[id]) return cache[id];
    if (!(window.FCE_DATA && window.FCE_DATA[id])) await loadScript('data/datasets/' + id + '.js');
    const raw = window.FCE_DATA[id];
    cache[id] = prepare(id, raw);
    return cache[id];
  }
  async function loadGuia() {
    if (!(window.FCE_DATA && window.FCE_DATA.guia_modelo)) await loadScript('data/guia_modelo.js');
    return window.FCE_DATA.guia_modelo;
  }

  // ---------- Preparación ----------
  function prepare(id, raw) {
    const cfg = CFG[id];
    const T = raw.dataset.tables;
    const fact = T[cfg.fact];
    const ci = {}; fact.cols.forEach((c, i) => { ci[c] = i; });
    const dims = cfg.dims.map(d => {
      const t = T[d.table];
      const labels = {}; const extra = {};
      t.data.forEach(r => { labels[String(r[0])] = r[1]; extra[String(r[0])] = r; });
      return Object.assign({}, d, { labels, extra, cols: t.cols, idx: ci[d.key], order: t.data.map(r => String(r[0])) });
    });
    const rows = fact.data.map(r => {
      const f = String(r[0]);
      const y = +f.slice(0, 4), m = +f.slice(5, 7);
      return { r, f, y, m, q: Math.ceil(m / 3), k: dims.map(d => String(r[d.idx])) };
    });
    rows.sort((a, b) => a.f < b.f ? -1 : a.f > b.f ? 1 : 0);
    const years = [...new Set(rows.map(x => x.y))].sort((a, b) => a - b);
    const cal = T.dim_calendario || {};
    const calStart = cal.first ? +String(cal.first).slice(0, 4) : years[0];
    const lastDate = rows.length ? rows[rows.length - 1].f : null;
    // periodos por año con dato (para detectar años parciales)
    const perYear = {};
    rows.forEach(x => { (perYear[x.y] = perYear[x.y] || new Set()).add(x.f); });
    const partial = {};
    years.forEach(y => { partial[y] = perYear[y].size < PER_YEAR[cfg.grain]; });
    const ds = { id, cfg, raw, doc: raw.doc, dataset: raw.dataset, rows, ci, dims, years, calStart, lastDate, partial };
    ds.getVal = (row, v) => valueOf(ds, row, v);
    return ds;
  }

  function colVal(ds, row, col) { const x = row.r[ds.ci[col]]; return typeof x === 'number' ? x : (x == null || x === '' ? null : +x); }
  function valueOf(ds, row, v) { return colVal(ds, row, v.col); }

  // ---------- Agregación ----------
  function periodKey(x, grain) {
    if (grain === 'A') return String(x.y);
    if (grain === 'Q') return x.y + '-T' + x.q;
    return x.y + '-' + String(x.m).padStart(2, '0');
  }
  function filterRows(ds, f) {
    return ds.rows.filter(x => {
      if (f.from != null && x.y < f.from) return false;
      if (f.to != null && x.y > f.to) return false;
      if (f.dimFilters) {
        for (let i = 0; i < f.dimFilters.length; i++) {
          const set = f.dimFilters[i];
          if (set && !set.has(x.k[i])) return false;
        }
      }
      if (f.noFlag && ds.cfg.flag) { const fl = x.r[ds.ci[ds.cfg.flag]]; if (fl === true || fl === 'True' || fl === 1) return false; }
      return true;
    });
  }
  // Agrega un conjunto de filas en un valor (respeta stock = último saldo y razones ponderadas)
  function aggregate(ds, rows, v) {
    if (!rows.length) return null;
    if (v.ratio) {
      let n = 0, d = 0;
      rows.forEach(x => { n += colVal(ds, x, v.ratio[0]) || 0; d += colVal(ds, x, v.ratio[1]) || 0; });
      return d ? n / d : null;
    }
    if (ds.cfg.stock) {
      const last = rows.reduce((m, x) => x.f > m ? x.f : m, rows[0].f);
      let s = 0; rows.forEach(x => { if (x.f === last) s += colVal(ds, x, v.col) || 0; });
      return s;
    }
    let s = 0, any = false;
    rows.forEach(x => { const val = colVal(ds, x, v.col); if (val != null && !isNaN(val)) { s += val; any = true; } });
    return any ? s : null;
  }
  /* Serie temporal: { periods, series:[{key,label,data}], total } */
  function timeSeries(ds, opt) {
    const v = opt.value, grain = opt.grain || ds.cfg.grain;
    const dimI = opt.dimIndex == null ? 0 : opt.dimIndex;
    const dim = ds.dims[dimI];
    const rows = filterRows(ds, opt);
    const periods = [...new Set(rows.map(x => periodKey(x, grain)))].sort();
    const pidx = {}; periods.forEach((p, i) => { pidx[p] = i; });
    const buckets = {};
    const totalB = periods.map(() => []);
    rows.forEach(x => {
      const p = pidx[periodKey(x, grain)];
      totalB[p].push(x);
      if (dim) { const k = x.k[dimI]; (buckets[k] = buckets[k] || periods.map(() => []))[p].push(x); }
    });
    const series = dim ? (opt.members || dim.order).filter(k => buckets[k]).map(k => ({
      key: k, label: dim.labels[k] || k, data: buckets[k].map(b => scale(v, aggregate(ds, b, v)))
    })) : [];
    const total = totalB.map(b => scale(v, aggregate(ds, b, v)));
    return { periods, series, total, grain };
  }
  function scale(v, x) { return x == null ? null : (v.scale && !v.pct ? x * v.scale : x); }

  // ---------- Simulación de medidas DAX ----------
  function classify(name, idx) {
    const n = name.toLowerCase();
    if (n.includes('variación anual') && n.includes('(%)')) return 'yoy_pct';
    if (n.includes('balance fiscal')) return 'balance';
    if (n.includes('ranking de años')) return 'rank_years';
    if (n.includes('variación en lo corrido')) return 'ytd_change';
    if (n.includes('variación anual')) return 'yoy';
    if (n.includes('acumulado del año') || n.includes('ytd')) return 'ytd';
    if (n.includes('acumulado histórico')) return 'cum';
    if (n.includes('participación de la deuda externa')) return 'ext_share';
    if (n.includes('participación')) return 'share';
    if (n.includes('ranking')) return 'rank';
    if (n.includes('promedio móvil')) return 'ma3';
    if (n.includes('últimos 12 meses')) return 'l12m';
    if (n.includes('tcac') || n.includes('crecimiento anual compuesto')) return 'cagr';
    if (n.includes('último valor')) return 'last';
    if (n.includes('observado')) return 'obs';
    if (n.includes('años con déficit')) return 'deficit';
    if (n.includes('tasa efectiva')) return 'rate';
    if (n.includes('% del pib')) return 'pct_pib';
    if (n.includes('promedio')) return 'avg';
    return idx === 0 ? 'total' : 'total';
  }
  const KIND_INFO = {
    total: { pct: false, desc: 'Suma la columna de valor de las filas que sobreviven al contexto de filtro.' },
    avg: { pct: false, desc: 'AVERAGEX recorre los períodos visibles y promedia la medida base; omite los períodos en BLANK.' },
    yoy: { pct: false, desc: 'Valor del contexto menos el mismo período del año anterior (SAMEPERIODLASTYEAR); BLANK si no hay año previo.' },
    yoy_pct: { pct: true, desc: 'Variación absoluta dividida (DIVIDE) entre el valor del año anterior.' },
    ytd: { pct: false, desc: 'TOTALYTD acumula desde el 1 de enero hasta la última fecha visible del contexto.' },
    cum: { pct: false, desc: 'Suma todas las fechas menores o iguales a la última fecha visible, quitando el filtro de calendario.' },
    share: { pct: true, desc: 'Medida del miembro dividida entre la misma medida sin filtro de la dimensión (REMOVEFILTERS).' },
    rank: { pct: false, int: true, desc: 'RANKX sobre todos los miembros de la dimensión, descendente; BLANK si no hay un único miembro.' },
    ma3: { pct: false, desc: 'Promedio de los totales anuales de una ventana de 3 años que termina en el año del contexto.' },
    l12m: { pct: false, desc: 'Suma de la ventana de 12 meses que termina en la última fecha visible (DATESINPERIOD).' },
    cagr: { pct: true, desc: '(valor final / valor inicial)^(1/n) − 1 entre el primer y el último año con dato del contexto.' },
    last: { pct: false, desc: 'LASTNONBLANKVALUE: valor del período más reciente con dato dentro del contexto.' },
    obs: { pct: false, desc: 'Suma excluyendo las filas marcadas como proyección (KEEPFILTERS es_proyeccion = FALSE).' },
    deficit: { pct: false, int: true, desc: 'Cuenta los años del contexto cuyo saldo es negativo (COUNTROWS + FILTER).' },
    rate: { pct: true, desc: 'Σ(tasa × monto) / Σ(monto): tasa promedio ponderada por monto desembolsado.' },
    pct_pib: { pct: true, desc: 'Razón entre la medida base y el PIB del mismo contexto.' },
    ext_share: { pct: true, desc: 'Deuda externa dividida entre la deuda total del contexto (REMOVEFILTERS sobre tipo de deuda).' },
    ytd_change: { pct: false, desc: 'Saldo del contexto menos el saldo de cierre del año anterior.' },
    balance: { pct: false, desc: 'Ingresos totales menos gastos totales del contexto; BLANK si no hay ingresos.' },
    rank_years: { pct: false, int: true, desc: 'RANKX sobre todos los años del calendario; requiere un único año en el contexto (HASONEVALUE).' }
  };

  /* ctx: { from, to, member (clave del primer dim o null) } — devuelve { value, note } */
  function simulate(ds, kind, ctx) {
    const res = simulateRaw(ds, kind, ctx);
    const info = KIND_INFO[kind] || {};
    if (ds.cfg.simScale && res && res.value != null && !info.pct && !info.int) res.value *= ds.cfg.simScale;
    return res;
  }
  function simulateRaw(ds, kind, ctx) {
    const v = ds.cfg.values[0];
    const base = (f) => aggregate(ds, filterRows(ds, f), v);
    const mf = ctx.member != null ? [new Set([ctx.member])] : null;
    const C = (extra) => Object.assign({ from: ctx.from, to: ctx.to, dimFilters: mf }, extra || {});
    const yearsWithData = (f) => {
      const out = [];
      for (let y = f.from; y <= f.to; y++) { const val = base(Object.assign({}, f, { from: y, to: y })); if (val != null) out.push([y, val]); }
      return out;
    };
    const cur = base(C());
    switch (kind) {
      case 'total': return { value: cur };
      case 'avg': {
        const name = (ctx.measureName || '').toLowerCase();
        const g = name.includes('por año') ? 'A' : name.includes('trimestr') ? 'Q' : name.includes('por mes') ? 'M' : ds.cfg.grain;
        const rows = filterRows(ds, C());
        const groups = {}; rows.forEach(x => { (groups[periodKey(x, g)] = groups[periodKey(x, g)] || []).push(x); });
        const vals = Object.values(groups).map(b => aggregate(ds, b, v)).filter(x => x != null);
        return { value: vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null, note: vals.length + ' períodos con dato' };
      }
      case 'yoy': case 'yoy_pct': {
        const prev = base(C({ from: ctx.from - 1, to: ctx.to - 1 }));
        if (prev == null) return { value: null, note: 'No existe período anterior en el modelo' };
        const c = cur == null ? 0 : cur;
        return kind === 'yoy' ? { value: c - prev, note: fmtPlain(c) + ' − ' + fmtPlain(prev) } : { value: prev ? (c - prev) / prev : null, note: '(' + fmtPlain(c) + ' − ' + fmtPlain(prev) + ') ÷ ' + fmtPlain(prev) };
      }
      case 'ytd': return { value: base(C({ from: ctx.to, to: ctx.to })), note: 'Acumulado del 1 de enero de ' + ctx.to + ' a la última fecha visible' };
      case 'l12m': {
        if (ctx.to < ds.calStart) return { value: null };
        return { value: base(C({ from: ctx.to, to: ctx.to })), note: 'Ventana de 12 meses que termina el 31-dic-' + ctx.to };
      }
      case 'cum': return { value: base(C({ from: ds.years[0], to: ctx.to })), note: 'Desde el inicio de la serie hasta ' + ctx.to };
      case 'share': {
        if (ctx.member == null) return { value: cur == null ? null : 1, note: 'Sin miembro seleccionado: 100 %' };
        const all = base({ from: ctx.from, to: ctx.to });
        return { value: cur != null && all ? cur / all : null, note: fmtPlain(cur) + ' ÷ ' + fmtPlain(all) };
      }
      case 'rank': {
        if (ctx.member == null || cur == null) return { value: null, note: 'RANKX requiere un único miembro (HASONEVALUE)' };
        const d = ds.dims[0];
        const vals = d.order.map(k => base({ from: ctx.from, to: ctx.to, dimFilters: [new Set([k])] })).filter(x => x != null);
        const r = vals.filter(x => x > cur).length + 1;
        return { value: r, note: 'Entre ' + vals.length + ' miembros con dato' };
      }
      case 'ma3': {
        const y = ctx.to;
        if (y - 2 < ds.calStart) return { value: null, note: 'La ventana de 3 años empieza antes del calendario' };
        const vals = [y - 2, y - 1, y].map(k => base(C({ from: k, to: k }))).filter(x => x != null);
        return { value: vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null, note: 'Promedio ' + (y - 2) + '–' + y };
      }
      case 'cagr': {
        const yd = yearsWithData(C());
        if (yd.length < 2) return { value: null, note: 'Se necesitan al menos dos años con dato' };
        const [y0, v0] = yd[0], [y1, v1] = yd[yd.length - 1];
        const n = y1 - y0;
        if (!(n > 0 && v0 > 0 && v1 > 0)) return { value: null, note: 'Valores no positivos' };
        return { value: Math.pow(v1 / v0, 1 / n) - 1, note: '(' + fmtPlain(v1) + ' / ' + fmtPlain(v0) + ')^(1/' + n + ') − 1' };
      }
      case 'last': {
        const rows = filterRows(ds, C());
        if (!rows.length) return { value: null };
        const lastF = rows[rows.length - 1].f;
        return { value: aggregate(ds, rows.filter(x => x.f === lastF), v), note: 'Fecha ' + lastF };
      }
      case 'obs': return { value: base(C({ noFlag: true })), note: 'Sin filas de proyección' };
      case 'deficit': {
        let c = 0; for (let y = ctx.from; y <= ctx.to; y++) { const val = base(C({ from: y, to: y })); if (val != null && val < 0) c++; }
        return { value: c, note: 'Años ' + ctx.from + '–' + ctx.to };
      }
      case 'rate': { const r = aggregate(ds, filterRows(ds, C()), ds.cfg.values[2]); return { value: r == null ? null : r / 100, note: 'Σ(tasa × monto) ÷ Σ(monto)' }; }
      case 'pct_pib': {
        if (ds.id === 'ocde') {
          if (ctx.member == null) return { value: null, note: 'Requiere un único componente (HASONEVALUE)' };
          const pib = base({ from: ctx.from, to: ctx.to, dimFilters: [new Set(['B1GQ'])] });
          return { value: cur != null && pib ? cur / pib : null, note: fmtPlain(cur) + ' ÷ PIB ' + fmtPlain(pib) };
        }
        if (ds.id === 'minhacienda') {
          const t = ds.dataset.tables.fact_pib_12m;
          const pr = t.data.filter(r => +String(r[0]).slice(0, 4) >= ctx.from && +String(r[0]).slice(0, 4) <= ctx.to).sort((a, b) => a[0] < b[0] ? -1 : 1);
          if (!pr.length || cur == null) return { value: null };
          const pib = pr[pr.length - 1][1];
          return { value: cur / pib, note: fmtPlain(cur) + ' ÷ PIB 12 meses ' + fmtPlain(pib) };
        }
        return { value: null };
      }
      case 'ext_share': {
        const ext = aggregate(ds, filterRows(ds, { from: ctx.from, to: ctx.to, dimFilters: [mf ? mf[0] : null, new Set(['EXT'])] }), v);
        return { value: ext != null && cur ? ext / cur : null, note: fmtPlain(ext) + ' ÷ ' + fmtPlain(cur) };
      }
      case 'balance': {
        const g = aggregate(ds, filterRows(ds, C()), ds.cfg.values[1]);
        return cur == null ? { value: null } : { value: cur - (g || 0), note: fmtPlain(cur) + ' − ' + fmtPlain(g) };
      }
      case 'rank_years': {
        if (ctx.from !== ctx.to || cur == null) return { value: null, note: 'Requiere un único año (HASONEVALUE)' };
        const vals = ds.years.map(y => base(C({ from: y, to: y }))).filter(x => x != null);
        return { value: vals.filter(x => x > cur).length + 1, note: 'Entre ' + vals.length + ' años con dato' };
      }
      case 'ytd_change': {
        const prev = base(C({ from: ctx.to - 1, to: ctx.to - 1 }));
        if (prev == null) return { value: null, note: 'Sin saldo de cierre del año anterior' };
        return { value: (cur || 0) - prev, note: fmtPlain(cur || 0) + ' − cierre ' + (ctx.to - 1) + ' ' + fmtPlain(prev) };
      }
    }
    return { value: null };
  }

  // ---------- Utilidades de formato ----------
  const nf = (d) => new Intl.NumberFormat('es-CO', { maximumFractionDigits: d, minimumFractionDigits: 0 });
  const NF0 = nf(0), NF1 = nf(1), NF2 = nf(2);
  function fmtPlain(x) { if (x == null || isNaN(x)) return 'BLANK'; return Math.abs(x) >= 100 ? NF0.format(x) : NF2.format(x); }
  function fmtNum(x, opts) {
    opts = opts || {};
    if (x == null || isNaN(x)) return '—';
    if (opts.pct) return NF2.format(x * 100) + ' %';
    if (opts.int) return NF0.format(Math.round(x));
    const a = Math.abs(x);
    if (opts.compact && a >= 1e6) return NF1.format(x / 1e6) + ' M';
    if (a >= 1000) return NF0.format(x);
    if (a >= 10) return NF1.format(x);
    return NF2.format(x);
  }
  function fmtAxis(x) {
    const a = Math.abs(x);
    if (a >= 1e9) return NF1.format(x / 1e9) + ' mil M';
    if (a >= 1e6) return NF1.format(x / 1e6) + ' M';
    if (a >= 1e3) return NF0.format(x / 1e3) + ' k';
    return NF1.format(x);
  }

  FCE.engine = { CFG, PALETTE, GRAIN_NAME, PER_YEAR, loadDataset, loadGuia, timeSeries, filterRows, aggregate, classify, KIND_INFO, simulate, fmtNum, fmtPlain, fmtAxis, periodKey, NF0, NF1, NF2 };
})();
