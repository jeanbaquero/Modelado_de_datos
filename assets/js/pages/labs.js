window.FCE = window.FCE || {}; FCE.pages = FCE.pages || {};
(function () {
  'use strict';
  const { esc, $, $$, icon, fileHref, makeChart } = FCE.ui;
  const EN = () => FCE.engine;
  const STEPS = ['Normalizar el archivo crudo', 'Cargar tablas en Power BI', 'Crear relaciones 1:*', 'Marcar tabla de fechas', 'Ejecutar 10 medidas DAX', 'Validar con pandas y SQLite'];
  const labTitle = (t) => t.replace(/^Laboratorio \d+:\s*/i, '').replace(/^Librería DAX FCE con datos reales\.\s*/i, '');

  FCE.pages.laboratorios = {
    title: 'Laboratorios',
    render(app, params) {
      const labs = FCE_DATA.catalog.labs, cat = FCE_DATA.catalog.catalog;
      const sel = labs.find(l => l.id === params[0]) || labs[0];
      app.innerHTML = `
      <div class="wrap page-head">
        <div class="eyebrow">Corte 3 · Laboratorios prácticos</div>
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
        <div class="grid g-2">${files.map(f => `<a class="card card--hover row" style="flex-wrap:nowrap;color:inherit;text-decoration:none" href="${fileHref(f.path)}" download><div class="ico">${icon(f.path.endsWith('.pbix') ? 'chart' : 'book')}</div><div style="min-width:0"><b style="overflow-wrap:anywhere">${esc(f.path.split('/').pop())}</b><div class="small muted">${esc(f.kind)} · ${esc(f.size)}</div></div></a>`).join('')}</div>
        <div class="row" style="margin-top:18px"><a class="btn btn--soft" href="#/banco/${l.lib}">${icon('chart')}Dashboard del dataset</a><a class="btn btn--outline" href="#/dax-lab/${l.lib}">${icon('code')}Medidas en el DAX Lab</a></div>`;
    }
  };

  // ======================= Microtaller =======================
  FCE.pages.microtaller = {
    title: 'Microtaller',
    render(app) {
      const T = FCE.content.taller;
      const total = T.agenda.reduce((a, x) => a + x.min, 0);
      app.innerHTML = `
      <div class="wrap page-head">
        <div class="eyebrow">Microtaller y comunidad · Corte 4</div>
        <h1>${esc(T.titulo)}</h1>
        <div class="row"><span class="badge badge--warn"><span class="dot"></span>${esc(T.estado)}</span><span class="badge">Duración propuesta: ${total} min</span><span class="badge">Público: monitores, profesores y estudiantes</span></div>
      </div>
      <div class="wrap section--tight">
        <div class="grid g-wide">
          <div class="agenda">${T.agenda.map((a, i) => `<div class="card reveal"><div class="n">${i + 1}</div><div style="flex:1"><div class="row between"><h3 style="margin:0">${esc(a.t)}</h3><span class="badge">${a.min} min</span></div><p class="muted" style="margin:6px 0 0">${esc(a.d)}</p></div></div>`).join('')}</div>
          <div class="chart-card"><div class="chart-card__head"><h3>Distribución del tiempo</h3></div><div class="chart" id="agChart"></div></div>
        </div>
      </div>
      <div class="wrap section--tight">
        <div class="grid g-2">
          <div class="card"><h3>Dificultades identificadas</h3><ul class="ticks warn">${T.dificultades.map(x => '<li><span>' + esc(x) + '</span></li>').join('')}</ul></div>
          <div class="card"><h3>Recomendaciones</h3><ul class="ticks">${T.recomendaciones.map(x => '<li><span>' + esc(x) + '</span></li>').join('')}</ul></div>
        </div>
        <div class="card" style="margin-top:18px"><h3>Conclusión</h3><p class="quote" style="margin:0">${esc(T.conclusion)}</p></div>
      </div>
      <div class="wrap section--tight">
        <div class="grid g-2">
          <div class="card">
            <h3>Sugiere una fuente de datos abiertos</h3>
            <p class="small muted">Las sugerencias se guardan solo en este navegador. Puedes exportarlas a CSV o enviarlas por correo a la unidad.</p>
            <form id="sugF" class="stack" autocomplete="off">
              <div class="grid g-2"><div class="field"><label for="sN">Nombre</label><input class="input" id="sN" required maxlength="80"></div>
              <div class="field"><label for="sR">Rol</label><select class="input" id="sR"><option>Estudiante</option><option>Profesor</option><option>Monitor</option></select></div></div>
              <div class="field"><label for="sF">Fuente o dataset sugerido</label><input class="input" id="sF" required maxlength="140" placeholder="Ej.: Encuesta de Micronegocios (DANE)"></div>
              <div class="field"><label for="sL">Enlace (opcional)</label><input class="input" id="sL" type="url" placeholder="https://"></div>
              <div class="field"><label for="sC">¿Para qué curso o tema sería útil?</label><textarea class="input" id="sC" maxlength="400"></textarea></div>
              <button class="btn btn--primary" type="submit">Guardar sugerencia</button>
            </form>
          </div>
          <div class="card">
            <div class="row between"><h3 style="margin:0">Sugerencias guardadas</h3><span class="row"><button class="btn btn--outline btn--sm" id="sExp">${icon('download')}CSV</button><a class="btn btn--soft btn--sm" id="sMail" href="#">Enviar por correo</a></span></div>
            <div id="sList" class="stack" style="margin-top:14px"></div>
          </div>
        </div>
      </div>`;

      makeChart($('#agChart'), {
        tooltip: { trigger: 'item', formatter: (p) => esc(p.name) + ': <b>' + p.value + ' min</b> (' + p.percent + ' %)' },
        legend: { bottom: 0 },
        series: [{ type: 'pie', radius: ['45%', '72%'], center: ['50%', '45%'], itemStyle: { borderRadius: 6, borderColor: FCE.ui.isDark() ? '#121c2e' : '#fff', borderWidth: 2 },
          label: { formatter: '{c} min', color: FCE.ui.isDark() ? '#a9b7cc' : '#4a5970' }, data: T.agenda.map(a => ({ name: a.t, value: a.min })) }]
      });

      const KEY = 'fce-sugerencias';
      const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; } };
      const save = (l) => { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch (e) {} };
      const paint = () => {
        const l = load();
        $('#sList').innerHTML = l.length ? l.slice().reverse().map((s, i) => `<div class="card" style="box-shadow:none;padding:14px"><div class="row between"><b>${esc(s.f)}</b><button class="btn btn--outline btn--sm" data-del="${l.length - 1 - i}">Quitar</button></div>
          <div class="small muted">${esc(s.n)} · ${esc(s.r)} · ${esc(s.d)}</div>${s.c ? '<p class="small" style="margin:6px 0 0">' + esc(s.c) + '</p>' : ''}${s.l ? '<a class="small" href="' + esc(s.l) + '" target="_blank" rel="noopener">' + esc(s.l) + '</a>' : ''}</div>`).join('') : '<div class="empty">Aún no hay sugerencias.</div>';
        const body = l.map(s => '- ' + s.f + (s.l ? ' (' + s.l + ')' : '') + ' — ' + s.n + ', ' + s.r + (s.c ? ': ' + s.c : '')).join('\n');
        $('#sMail').href = 'mailto:' + FCE.content.proyecto.contacto.correo + '?subject=' + encodeURIComponent('Sugerencias de fuentes – Banco de datos abiertos FCE') + '&body=' + encodeURIComponent(body || 'Sugerencia:');
      };
      $('#sugF').addEventListener('submit', (e) => {
        e.preventDefault();
        const l = load();
        l.push({ n: $('#sN').value.trim(), r: $('#sR').value, f: $('#sF').value.trim(), l: $('#sL').value.trim(), c: $('#sC').value.trim(), d: new Date().toISOString().slice(0, 10) });
        save(l); e.target.reset(); paint(); FCE.ui.toast('Sugerencia guardada en este navegador');
      });
      $('#sList').addEventListener('click', (e) => { const b = e.target.closest('[data-del]'); if (!b) return; const l = load(); l.splice(+b.dataset.del, 1); save(l); paint(); });
      $('#sExp').addEventListener('click', () => { const l = load(); FCE.ui.downloadCSV('sugerencias_fuentes.csv', ['Fecha', 'Nombre', 'Rol', 'Fuente', 'Enlace', 'Curso o tema'], l.map(s => [s.d, s.n, s.r, s.f, s.l, s.c])); });
      paint();
    }
  };
})();
