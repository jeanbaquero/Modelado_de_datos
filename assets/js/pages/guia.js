window.FCE = window.FCE || {}; FCE.pages = FCE.pages || {};
(function () {
  'use strict';
  const { esc, $, $$, icon, makeChart, fileHref, isDark } = FCE.ui;
  const EN = () => FCE.engine;
  const MES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

  function schemaSVG(kind) {
    const box = (x, y, t, fact) => `<g><rect x="${x}" y="${y}" width="120" height="40" rx="9" fill="${fact ? 'var(--accent-soft)' : 'var(--surface)'}" stroke="${fact ? 'var(--accent)' : 'var(--border-strong)'}" stroke-width="${fact ? 2 : 1.4}"/><text x="${x + 60}" y="${y + 25}" text-anchor="middle" font-family="JetBrains Mono" font-size="11.5" fill="var(--text)">${t}</text></g>`;
    const line = (x1, y1, x2, y2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="var(--text-3)" stroke-width="1.5" stroke-dasharray="4 4"/>`;
    if (kind === 'star') return `<svg viewBox="0 0 520 240" style="width:100%;max-height:260px">${line(260, 120, 90, 40)}${line(260, 120, 430, 40)}${line(260, 120, 90, 200)}${line(260, 120, 430, 200)}
      ${box(200, 100, 'fact_finanzas', true)}${box(30, 20, 'dim_calendario')}${box(370, 20, 'dim_rubro')}${box(30, 180, 'dim_departamento')}${box(370, 180, 'dim_región*')}</svg>`;
    return `<svg viewBox="0 0 520 240" style="width:100%;max-height:260px">${line(260, 120, 90, 40)}${line(260, 120, 360, 60)}${line(420, 80, 460, 170)}${line(260, 120, 90, 200)}${line(90, 200, 90, 200)}
      ${box(200, 100, 'fact_finanzas', true)}${box(30, 20, 'dim_calendario')}${box(320, 40, 'dim_rubro')}${box(390, 170, 'dim_tipo_rubro')}${box(30, 180, 'dim_departamento')}</svg>`;
  }

  FCE.pages.guia = {
    title: 'Guía de modelado y DAX',
    async render(app) {
      const C = FCE.content;
      const G = await EN().loadGuia();
      app.innerHTML = `
      <div class="wrap page-head">
        <div class="eyebrow">Entregable 2 · Guía metodológica</div>
        <h1>Guía de modelado de datos y DAX en Power BI</h1>
        <p class="lead">Guía autocontenida para construir y validar un modelo estrella en Power BI Desktop, con medidas DAX cuyas cifras esperadas se calculan de forma independiente en Python. Pensada para un monitor nuevo, sin conocimientos avanzados previos.</p>
        <div class="row" style="margin-top:14px">
          <span class="btn-pair"><a class="btn btn--soft" href="${fileHref('Guía de modelado de datos y DAX/Guía de modelado de datos y DAX.docx')}" download>${icon('download')}Guía completa (.docx)</a><button type="button" class="btn btn--soft btn-eye" data-preview="Guía de modelado de datos y DAX/Guía de modelado de datos y DAX.docx" title="Vista previa" aria-label="Vista previa de la guía">${FCE.preview.eye}</button></span>
          <span class="btn-pair"><a class="btn btn--outline" href="${fileHref('Guía de modelado de datos y DAX/generar_datos.py')}" download>${icon('code')}generar_datos.py</a><button type="button" class="btn btn--outline btn-eye" data-preview="Guía de modelado de datos y DAX/generar_datos.py" title="Vista previa" aria-label="Vista previa de generar_datos.py">${FCE.preview.eye}</button></span>
          <span class="btn-pair"><a class="btn btn--outline" href="${fileHref('Guía de modelado de datos y DAX/valores_control.txt')}" download>${icon('check')}valores_control.txt</a><button type="button" class="btn btn--outline btn-eye" data-preview="Guía de modelado de datos y DAX/valores_control.txt" title="Vista previa" aria-label="Vista previa de valores_control.txt">${FCE.preview.eye}</button></span>
          <a class="btn btn--outline" href="#/dax-lab/guia">${icon('flask')}Simular las medidas</a>
        </div>
      </div>

      <div class="wrap section--tight">
        <div class="grid g-2">
          <div class="card">
            <div class="row between"><h3 style="margin:0">Estrella o copo de nieve</h3><div class="seg" id="schSeg"><button class="on" data-k="star">Estrella</button><button data-k="snow">Copo de nieve</button></div></div>
            <div id="schSvg" style="margin-top:10px">${schemaSVG('star')}</div>
            <p class="small muted" id="schTxt"></p>
          </div>
          <div class="card">
            <h3>Medida o columna calculada</h3>
            <div class="table-wrap"><table class="t"><thead><tr><th></th><th>Medida</th><th>Columna calculada</th></tr></thead><tbody>
              <tr><td><b>Cuándo se calcula</b></td><td>Al consultar, en cada celda del visual</td><td>Al cargar o actualizar los datos</td></tr>
              <tr><td><b>Reacciona a segmentaciones</b></td><td>Sí (contexto de filtro)</td><td>No: el valor queda fijo por fila</td></tr>
              <tr><td><b>Dónde se guarda</b></td><td>No ocupa espacio en el modelo</td><td>Ocupa memoria como una columna</td></tr>
              <tr><td><b>Para qué sirve</b></td><td>Totales, razones, variaciones</td><td>Clasificar, etiquetar, extraer texto</td></tr>
            </tbody></table></div>
            <p class="small muted" style="margin-top:10px">Regla práctica: si el resultado debe cambiar al filtrar es una medida; si es un atributo de la fila para agrupar, es una columna calculada.</p>
          </div>
        </div>
      </div>

      <div class="wrap section--tight">
        <h2>Contexto de filtro en acción</h2>
        <p class="lead">Cada celda es la medida <code>[Ingresos]</code> evaluada en un contexto distinto (departamento × año). Haz clic en una celda para ver qué filtros están activos.</p>
        <div class="grid g-2">
          <div class="table-wrap"><table class="t" id="ctxM"></table></div>
          <div class="card" id="ctxD"></div>
        </div>
      </div>

      <div class="wrap section--tight">
        <div class="grid g-2">
          <div class="card">
            <h3>El error de promediar razones</h3>
            <p class="muted small">La tasa de desempleo es una razón de sumas. Promediar las 36 tasas departamento-mes de 2025 trata igual a un departamento pequeño y a uno grande.</p>
            <div class="versus" id="ratioVs"></div>
          </div>
          <div class="card">
            <h3>DATEADD frente a PARALLELPERIOD</h3>
            <p class="muted small">Selección: enero y febrero de 2025. Ambas desplazan un trimestre hacia atrás, pero PARALLELPERIOD completa el trimestre.</p>
            <div class="chart chart--sm" id="ddChart" style="height:230px"></div>
          </div>
        </div>
      </div>

      <div class="wrap section--tight">
        <h2>Contenido de la guía</h2>
        ${C.guia.map((s, i) => `<details class="acc"${i === 0 ? ' open' : ''}><summary><span class="letter">${s.l}</span>${esc(s.t)}</summary><div class="acc__body"><div class="grid g-2">${s.items.map(it => `<div class="card" style="box-shadow:none"><h4>${esc(it[0])}</h4><p class="muted small" style="margin:0">${esc(it[1])}</p></div>`).join('')}</div></div></details>`).join('')}
      </div>

      <div class="wrap section--tight">
        <h2>Errores comunes y cómo se detectan</h2>
        <div class="table-wrap"><table class="t"><thead><tr><th>Síntoma</th><th>Causa probable</th><th>Revisión</th></tr></thead><tbody>
          ${C.erroresComunes.map(r => '<tr><td><b>' + esc(r[0]) + '</b></td><td>' + esc(r[1]) + '</td><td>' + esc(r[2]) + '</td></tr>').join('')}</tbody></table></div>
      </div>

      <div class="wrap section--tight">
        <div class="row between"><h2 style="margin:0">Lista de verificación de aprobación (F.7)</h2><span class="badge badge--primary" id="ckCount"></span></div>
        <p class="muted">Marca cada control a medida que tu modelo lo cumpla. El progreso se guarda en este navegador.</p>
        <div class="bar bar--ok" style="margin-bottom:14px"><i id="ckBar"></i></div>
        <ul class="checklist" id="ck">${C.checklist.map((c, i) => `<li><label><input type="checkbox" data-i="${i}"><span>${esc(c)}</span></label></li>`).join('')}</ul>
        <button class="btn btn--outline btn--sm" id="ckReset" style="margin-top:12px">Reiniciar lista</button>
      </div>

      <div class="wrap section--tight">
        <h2>Archivos del modelo de prueba</h2>
        <div class="grid g-3">${['dim_calendario.csv', 'dim_departamento.csv', 'dim_rubro.csv', 'fact_finanzas_publicas.csv', 'fact_mercado_laboral.csv', 'fact_ipc.csv'].map(f => FCE.preview.card({ path: 'Guía de modelado de datos y DAX/' + f, kind: 'CSV · modelo sintético' })).join('')}</div>
      </div>`;

      // Estrella / copo
      const schTxt = { star: 'Un hecho rodeado de dimensiones planas. Modelo simple, fácil de filtrar. Es el diseño por defecto recomendado por Microsoft para Power BI.', snow: 'Dimensiones normalizadas en tablas encadenadas (rubro → tipo de rubro). Menos texto repetido, pero más relaciones y filtros más largos. Úselo solo con una razón clara.' };
      $('#schTxt').textContent = schTxt.star;
      $('#schSeg').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; $$('#schSeg button').forEach(x => x.classList.toggle('on', x === b)); $('#schSvg').innerHTML = schemaSVG(b.dataset.k); $('#schTxt').textContent = schTxt[b.dataset.k]; });

      // Modelo sintético
      const tipo = {}; G.dim_rubro.data.forEach(r => { tipo[r[0]] = r[2]; });
      const deps = G.dim_departamento.data;
      const fin = G.fact_finanzas_publicas.data;
      const ing = (dep, y) => fin.reduce((a, r) => a + (tipo[r[2]] === 'Ingreso' && (!dep || r[1] === dep) && (!y || +r[0].slice(0, 4) === y) ? +r[3] : 0), 0);
      const years = [2023, 2024, 2025];
      const NF = EN().NF0;
      $('#ctxM').innerHTML = '<thead><tr><th>Departamento</th>' + years.map(y => '<th class="num">' + y + '</th>').join('') + '<th class="num">Total</th></tr></thead><tbody>' +
        deps.map(d => '<tr><td><b>' + esc(d[1]) + '</b></td>' + years.map(y => '<td class="num"><button class="chip" data-d="' + d[0] + '" data-y="' + y + '">' + NF.format(ing(d[0], y)) + '</button></td>').join('') + '<td class="num"><button class="chip" data-d="' + d[0] + '" data-y="">' + NF.format(ing(d[0])) + '</button></td></tr>').join('') +
        '<tr><td><b>Total</b></td>' + years.map(y => '<td class="num"><button class="chip" data-d="" data-y="' + y + '">' + NF.format(ing(null, y)) + '</button></td>').join('') + '<td class="num"><button class="chip on" data-d="" data-y="">' + NF.format(ing()) + '</button></td></tr></tbody>';
      const showCtx = (dep, y) => {
        const dn = dep ? deps.find(d => d[0] === dep)[1] : null;
        const filtros = ['dim_rubro[tipo_rubro] = "Ingreso" <span class="muted">(agregado por CALCULATE)</span>'];
        if (dn) filtros.push('dim_departamento[departamento] = "' + esc(dn) + '"');
        if (y) filtros.push('dim_calendario[anio] = ' + y);
        const nRows = fin.filter(r => tipo[r[2]] === 'Ingreso' && (!dep || r[1] === dep) && (!y || +r[0].slice(0, 4) === y)).length;
        $('#ctxD').innerHTML = `<div class="small muted">Celda seleccionada</div><div class="bigval">${NF.format(ing(dep, y))} <span class="small muted">millones COP</span></div>
          <h4 style="margin-top:14px">Filtros activos en el contexto</h4><ul class="ticks">${filtros.map(f => '<li><span><code>' + f + '</code></span></li>').join('')}</ul>
          <p class="small" style="margin-top:12px">Sobreviven <b>${nRows}</b> filas de <code>fact_finanzas_publicas</code> (de 432). ${!dep && !y ? 'En la celda de total general solo actúa el filtro de CALCULATE.' : 'Los filtros viajan de las dimensiones al hecho por las relaciones 1:*.'}</p>`;
        $$('#ctxM .chip').forEach(c => c.classList.toggle('on', c.dataset.d === (dep || '') && c.dataset.y === String(y || '')));
      };
      $('#ctxM').addEventListener('click', (e) => { const c = e.target.closest('.chip'); if (c) showCtx(c.dataset.d || null, c.dataset.y ? +c.dataset.y : null); });
      showCtx(null, null);

      // Razón de sumas vs promedio de razones
      const lab = G.fact_mercado_laboral.data.filter(r => r[0].startsWith('2025'));
      let d = 0, p = 0; const rates = [];
      lab.forEach(r => { const oc = +r[2], de = +r[3]; d += de; p += oc + de; rates.push(de / (oc + de)); });
      const good = d / p, bad = rates.reduce((a, b) => a + b, 0) / rates.length;
      $('#ratioVs').innerHTML = `<div class="callout callout--ok"><div class="small"><b>Correcto</b> · razón de sumas</div><div class="bigval">${EN().NF2.format(good * 100)} %</div><code class="small">DIVIDE([Desocupados], [PEA])</code></div>
        <div class="callout callout--warn"><div class="small"><b>Incorrecto</b> · promedio de ${rates.length} tasas</div><div class="bigval">${EN().NF2.format(bad * 100)} %</div><code class="small">AVERAGE(tasa)</code></div>`;

      // DATEADD vs PARALLELPERIOD
      const ingM = (y, m) => fin.reduce((a, r) => a + (tipo[r[2]] === 'Ingreso' && +r[0].slice(0, 4) === y && +r[0].slice(5, 7) === m ? +r[3] : 0), 0);
      const months = [[2024, 10], [2024, 11], [2024, 12], [2025, 1], [2025, 2], [2025, 3]];
      const lbl = months.map(m => MES[m[1] - 1] + ' ' + String(m[0]).slice(2));
      const v = months.map(m => ingM(m[0], m[1]));
      const sel = (i) => i >= 3 && i <= 4, dda = (i) => i <= 1, pp = (i) => i <= 2;
      makeChart($('#ddChart'), {
        tooltip: { valueFormatter: (x) => x == null ? '—' : NF.format(x) }, legend: { data: ['Selección (ene–feb 2025)', 'DATEADD', 'PARALLELPERIOD'] },
        xAxis: { type: 'category', data: lbl }, yAxis: { type: 'value', axisLabel: { formatter: (x) => EN().fmtAxis(x) } },
        series: [
          { name: 'Selección (ene–feb 2025)', type: 'bar', stack: 's', data: v.map((x, i) => sel(i) ? x : null), itemStyle: { color: '#f2a93b', borderRadius: 4 }, barWidth: '45%' },
          { name: 'DATEADD', type: 'bar', barGap: '-100%', data: v.map((x, i) => dda(i) ? x : null), itemStyle: { color: '#2f6fd6', borderRadius: 4 }, barWidth: '45%' },
          { name: 'PARALLELPERIOD', type: 'bar', barGap: '-100%', data: v.map((x, i) => pp(i) ? x * 1 : null), itemStyle: { color: 'transparent', borderColor: '#1fa37a', borderWidth: 2, borderType: 'dashed', borderRadius: 4 }, barWidth: '60%',
            markPoint: undefined }
        ],
        graphic: [{ type: 'text', right: 10, top: 4, style: { text: 'DATEADD = ' + NF.format(v[0] + v[1]) + '   PARALLELPERIOD = ' + NF.format(v[0] + v[1] + v[2]), fill: isDark() ? '#a9b7cc' : '#4a5970', font: '600 11px Inter' } }]
      });

      // Checklist
      const KEY = 'fce-checklist';
      let saved = []; try { saved = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) {}
      const boxes = $$('#ck input');
      boxes.forEach(b => { b.checked = saved.includes(+b.dataset.i); });
      const upd = () => {
        const on = boxes.filter(b => b.checked).map(b => +b.dataset.i);
        try { localStorage.setItem(KEY, JSON.stringify(on)); } catch (e) {}
        $('#ckCount').textContent = on.length + ' / ' + boxes.length + ' controles';
        $('#ckBar').style.width = (on.length / boxes.length * 100) + '%';
        if (on.length === boxes.length) FCE.ui.toast('¡Modelo aprobado! Todos los controles cumplidos.');
      };
      $('#ck').addEventListener('change', upd);
      $('#ckReset').addEventListener('click', () => { boxes.forEach(b => { b.checked = false; }); upd(); });
      upd();
    }
  };
})();
