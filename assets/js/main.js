/* Enrutador SPA (hash), tema, menú y buscador global. */
(function () {
  'use strict';
  const { $, $$, esc, disposeCharts, toast } = FCE.ui;
  const app = $('#app');
  const ALIASES = { '': 'inicio', entidades: 'banco', 'dax': 'dax-lab' };

  function parse() {
    const h = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
    const parts = h.split('/').filter(Boolean);
    let route = parts[0] || 'inicio';
    route = ALIASES[route] || route;
    return { route, params: parts.slice(1) };
  }

  let current = null;
  async function render() {
    const { route, params } = parse();
    const page = FCE.pages[route];
    const key = route + '/' + params.join('/');
    // Navegación dentro de la misma página (p. ej. cambiar de medida) sin recargar si la página lo soporta
    if (current && current.route === route && page && page.update && page.update(params) === true) { current.key = key; setActive(route); return; }
    disposeCharts();
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
    app.innerHTML = '<div class="loading"><span></span><span></span><span></span></div>';
    setActive(route);
    $('#nav').classList.remove('open'); $('#menuBtn').setAttribute('aria-expanded', 'false');
    if (!page) { app.innerHTML = '<div class="wrap section empty"><h2>Página no encontrada</h2><p><a href="#/inicio">Volver al inicio</a></p></div>'; return; }
    try {
      await page.render(app, params);
      app.classList.remove('page-enter'); void app.offsetWidth; app.classList.add('page-enter');
      FCE.ui.reveal(app);
      document.title = (page.title ? page.title + ' · ' : '') + 'Banco de Datos Abiertos FCE';
      current = { route, key };
    } catch (err) {
      console.error(err);
      app.innerHTML = '<div class="wrap section"><div class="callout callout--warn"><strong>No se pudo cargar esta sección.</strong><br>' + esc(err.message) + '</div></div>';
    }
  }
  function setActive(route) {
    $$('#nav a').forEach(a => a.classList.toggle('active', a.dataset.route === route));
  }
  window.addEventListener('hashchange', render);

  // ---------- Tema ----------
  $('#themeBtn').addEventListener('click', () => {
    const next = FCE.ui.isDark() ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try { localStorage.setItem('fce-theme', next); } catch (e) {}
    current = null; render();
  });

  // ---------- Menú móvil ----------
  $('#menuBtn').addEventListener('click', () => {
    const n = $('#nav'); const open = !n.classList.contains('open');
    n.classList.toggle('open', open); $('#menuBtn').setAttribute('aria-expanded', String(open));
  });

  // ---------- Progreso de scroll ----------
  window.addEventListener('scroll', () => {
    const h = document.documentElement; const p = h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight);
    $('#scrollProgress').style.width = (p * 100).toFixed(2) + '%';
  }, { passive: true });

  // ---------- Buscador ----------
  function buildIndex() {
    const idx = [];
    const pages = [['Inicio', '#/inicio', 'Proyecto, objetivos y metodología'], ['Mapeo de fuentes', '#/fuentes', '11 fuentes evaluadas en calidad y vigencia'], ['Banco de datos', '#/banco', '13 datasets reales normalizados'], ['DAX Lab', '#/dax-lab', 'Medidas DAX con simulador'], ['Guía de modelado y DAX', '#/guia', 'Fundamentos, contexto, inteligencia de tiempo'], ['Laboratorios', '#/laboratorios', '3 laboratorios con datos reales'], ['Sugerencias', '#/microtaller', 'Sugiere un dataset o fuente de datos abiertos']];
    pages.forEach(p => idx.push({ t: p[0], s: p[2], h: p[1], k: 'Sección' }));
    FCE.content.fuentes.forEach(f => idx.push({ t: f.nombre, s: f.largo, h: '#/fuentes/' + f.id, k: 'Fuente' }));
    const cat = (window.FCE_DATA && FCE_DATA.catalog && FCE_DATA.catalog.catalog) || [];
    cat.forEach(c => {
      idx.push({ t: c.short, s: c.entity + ' · ' + c.rows + ' filas', h: '#/banco/' + c.id, k: 'Dataset' });
      c.medidas.forEach(m => idx.push({ t: m[1], s: m[0] + ' · ' + c.entity, h: '#/dax-lab/' + c.id + '/' + m[0], k: 'Medida DAX' }));
    });
    return idx;
  }
  let INDEX = null, sel = 0, results = [];
  const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  function openSearch() {
    INDEX = INDEX || buildIndex();
    $('#search').hidden = false; const i = $('#searchInput'); i.value = ''; doSearch(''); setTimeout(() => i.focus(), 10);
  }
  function closeSearch() { $('#search').hidden = true; }
  function doSearch(q) {
    const n = norm(q.trim());
    results = (n ? INDEX.filter(x => norm(x.t + ' ' + x.s + ' ' + x.k).includes(n)) : INDEX.filter(x => x.k === 'Sección')).slice(0, 40);
    sel = 0; paint();
  }
  function paint() {
    $('#searchResults').innerHTML = results.map((r, i) => '<li><a href="' + r.h + '" class="' + (i === sel ? 'on' : '') + '"><span class="badge badge--primary">' + esc(r.k) + '</span><span><b>' + esc(r.t) + '</b><small>' + esc(r.s) + '</small></span></a></li>').join('') || '<li class="empty">Sin resultados</li>';
  }
  $('#searchBtn').addEventListener('click', openSearch);
  $('#search').addEventListener('click', (e) => { if (e.target.hasAttribute('data-close') || e.target.closest('a')) closeSearch(); });
  $('#searchInput').addEventListener('input', (e) => doSearch(e.target.value));
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openSearch(); return; }
    if ($('#search').hidden) return;
    if (e.key === 'Escape') closeSearch();
    else if (e.key === 'ArrowDown') { sel = Math.min(results.length - 1, sel + 1); paint(); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { sel = Math.max(0, sel - 1); paint(); e.preventDefault(); }
    else if (e.key === 'Enter' && results[sel]) { location.hash = results[sel].h; closeSearch(); }
  });

  render();
})();
