window.FCE = window.FCE || {}; FCE.pages = FCE.pages || {};
(function () {
  'use strict';
  const { esc, $, $$, icon, fileHref, makeChart } = FCE.ui;
  const EN = () => FCE.engine;
  const STEPS = ['Normalizar el archivo crudo', 'Cargar tablas en Power BI', 'Crear relaciones 1:*', 'Marcar tabla de fechas', 'Ejecutar 10 medidas DAX', 'Validar con pandas y SQLite'];
  // Formulario de Google para sugerir datasets o fuentes de datos abiertos
  const SUG_FORM = 'https://docs.google.com/forms/d/e/1FAIpQLSe6xWbwt8x1kzculcrSqIv14HBArdoY3L8Q_oMGpLyeELae4Q/viewform';

  const labTitle = (t) => t.replace(/^Laboratorio \d+:\s*/i, '').replace(/^Librería DAX FCE con datos reales\.\s*/i, '');

  FCE.pages.laboratorios = {
    title: 'Laboratorios',
    render(app, params) {
      const labs = FCE_DATA.catalog.labs, cat = FCE_DATA.catalog.catalog;
      const sel = labs.find(l => l.id === params[0]) || labs[0];
      app.innerHTML = `
      <div class="wrap page-head">
        <div class="eyebrow">Laboratorios prácticos</div>
        <h1>Laboratorios DAX con datos reales</h1>
        <p class="lead">Cada laboratorio toma una librería del banco, normaliza el archivo de origen, lo carga en Power BI Desktop, crea el modelo estrella y ejecuta las 10 medidas DAX. Los resultados se contrastan con implementaciones independientes en pandas y SQLite.</p>
      </div>
      <div class="wrap section--tight">
        <div class="grid g-3" id="labCards">${labs.map((l, i) => {
          const c = cat.find(x => x.id === l.lib);
          const ok = (l.ejecucion && l.ejecucion.rows || []).filter(r => /sin errores/i.test(r[2])).length;
          return `<a class="card card--hover${l.id === sel.id ? '' : ''}" href="#/laboratorios/${l.id}" style="color:inherit;text-decoration:none;${l.id === sel.id ? 'border-color:var(--accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--accent) 30%,transparent)' : ''}">
            <div class="row between"><span class="num-badge">Laboratorio ${i + 1}</span><span class="badge badge--ok"><span class="dot"></span>${ok}/${(l.ejecucion && l.ejecucion.rows || []).length} sin errores</span></div>
            <h3 style="margin-top:8px">${esc(c.short)}</h3><p class="muted small" style="margin:0">${esc(c.entity)} · ${l.nfichas} medidas</p></a>`;
        }).join('')}</div>
      </div>
      <div class="wrap section--tight" id="labDetail"></div>`;
      this.detail(sel);
    },
    detail(l) {
      const cat = FCE_DATA.catalog.catalog, c = cat.find(x => x.id === l.lib);
      const files = (FCE_DATA.catalog.files || {})[l.id] || [];
      const rows = (l.ejecucion && l.ejecucion.rows) || [];
      const adj = rows.filter(r => !/sin ajustes/i.test(r[3])).length;
      $('#labDetail').innerHTML = `
        <div class="card">
          <div class="eyebrow">${esc(l.title.split(':')[0])}</div>
          <h2>${esc(labTitle(l.title))}</h2>
          <div class="pipeline pipeline--6" style="margin-top:14px" id="labSteps">${STEPS.map((s, i) => `<div class="step on" style="cursor:default"><div class="step__n" style="background:var(--ok)">✓</div><b class="small">${esc(s)}</b></div>`).join('')}</div>
        </div>
        <div class="grid g-4" style="margin-top:18px">
          <div class="kpi" style="--kc:#1fa37a"><div class="kpi__label">Medidas ejecutadas</div><div class="kpi__value">${rows.length}</div><div class="kpi__sub">en Power BI Desktop</div></div>
          <div class="kpi" style="--kc:#2f6fd6"><div class="kpi__label">Sin errores</div><div class="kpi__value">${rows.filter(r => /sin errores/i.test(r[2])).length}</div><div class="kpi__sub">resultado final</div></div>
          <div class="kpi" style="--kc:#f2a93b"><div class="kpi__label">Ajustes de nombres</div><div class="kpi__value">${adj}</div><div class="kpi__sub">columnas renombradas</div></div>
          <div class="kpi" style="--kc:#e05a47"><div class="kpi__label">Hallazgos</div><div class="kpi__value">${l.hallazgos.length}</div><div class="kpi__sub">con datos reales</div></div>
        </div>
        <div class="grid g-2" style="margin-top:18px">
          <div>
            <h3>Datos de origen y normalización</h3>
            ${l.normalizacion.slice(0, 6).map(p => '<p class="muted">' + esc(p) + '</p>').join('')}
          </div>
          <div>
            <h3>Ejecución de las medidas</h3>
            <div class="table-wrap"><table class="t"><thead><tr><th>ID</th><th>Medida</th><th>Resultado</th><th>Observación</th></tr></thead><tbody>
              ${rows.map(r => `<tr><td class="mono"><a href="#/dax-lab/${l.lib}/${esc(r[0])}">${esc(r[0])}</a></td><td>${esc(r[1])}</td><td><span class="badge badge--ok">${esc(r[2])}</span></td><td class="small">${esc(r[3])}</td></tr>`).join('')}</tbody></table></div>
          </div>
        </div>
        <div class="grid g-2" style="margin-top:18px">
          <div><h3>Hallazgos de la prueba con datos reales</h3><ul class="ticks warn">${l.hallazgos.map(x => '<li><span>' + (x.t ? '<b>' + esc(x.t) + '.</b> ' : '') + esc(x.d) + '</span></li>').join('')}</ul></div>
          <div><h3>Conclusiones del laboratorio</h3><ul class="ticks">${l.conclusiones.map(x => '<li><span>' + (x.t ? '<b>' + esc(x.t) + '.</b> ' : '') + esc(x.d) + '</span></li>').join('')}</ul></div>
        </div>
        <h3 style="margin-top:22px">Archivos del laboratorio</h3>
        <div class="grid g-2">${files.map(f => FCE.preview.card(f)).join('')}</div>
        <div class="row" style="margin-top:18px"><a class="btn btn--soft" href="#/banco/${l.lib}">${icon('chart')}Dashboard del dataset</a><a class="btn btn--outline" href="#/dax-lab/${l.lib}">${icon('code')}Medidas en el DAX Lab</a></div>`;
    }
  };

  // ======================= Microtaller =======================
  FCE.pages.microtaller = {
    title: 'Microtaller',
    render(app) {
      const T = FCE.content.taller;
      app.innerHTML = `
      <div class="wrap page-head">
        <div class="eyebrow">Microtaller y comunidad</div>
        <h1>${esc(T.titulo)}</h1>
        <div class="row"><span class="badge badge--warn"><span class="dot"></span>${esc(T.estado)}</span><span class="badge">Público: monitores, profesores y estudiantes</span></div>
      </div>
      <div class="wrap section--tight">
        <div class="card sug-cta">
          <h2>Sugiere un dataset o fuente de datos abiertos</h2>
          <a class="btn btn--primary" href="${SUG_FORM}" target="_blank" rel="noopener">Aquí puedes realizar tu sugerencia ${icon('arrow')}</a>
        </div>
      </div>
      <div class="wrap section--tight">
        <div class="grid g-2">
          <div class="card"><h3>Dificultades identificadas</h3><ul class="ticks warn">${T.dificultades.map(x => '<li><span>' + esc(x) + '</span></li>').join('')}</ul></div>
          <div class="card"><h3>Recomendaciones</h3><ul class="ticks">${T.recomendaciones.map(x => '<li><span>' + esc(x) + '</span></li>').join('')}</ul></div>
        </div>
      </div>`;
    }
  };
})();
