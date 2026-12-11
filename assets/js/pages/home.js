window.FCE = window.FCE || {}; FCE.pages = FCE.pages || {};
(function () {
  'use strict';
  const { esc, $, $$, icon, makeChart, countUp, animateBars } = FCE.ui;

  // Carga única de la API IFrame de YouTube.
  let ytPromise = null;
  function ytApi() {
    if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
    if (ytPromise) return ytPromise;
    ytPromise = new Promise((resolve, reject) => {
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => { if (prev) prev(); resolve(window.YT); };
      const s = document.createElement('script');
      s.src = 'https://www.youtube.com/iframe_api';
      s.onerror = () => { ytPromise = null; reject(new Error('YouTube API')); };
      document.head.appendChild(s);
      setTimeout(() => reject(new Error('timeout')), 15000);
    });
    return ytPromise;
  }

  function heroCanvas(cv) {
    const ctx = cv.getContext('2d'); let w, h, pts, raf;
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function size() {
      const r = cv.getBoundingClientRect(); const d = Math.min(2, window.devicePixelRatio || 1);
      w = r.width; h = r.height; cv.width = w * d; cv.height = h * d; ctx.setTransform(d, 0, 0, d, 0, 0);
      const n = Math.round(Math.min(70, w * h / 16000));
      pts = Array.from({ length: n }, () => ({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - .5) * .35, vy: (Math.random() - .5) * .35, r: 1 + Math.random() * 2 }));
    }
    function frame() {
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i]; p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > w) p.vx *= -1; if (p.y < 0 || p.y > h) p.vy *= -1;
        for (let j = i + 1; j < pts.length; j++) {
          const q = pts[j], dx = p.x - q.x, dy = p.y - q.y, d = dx * dx + dy * dy;
          if (d < 14000) { ctx.strokeStyle = 'rgba(160,200,255,' + (0.18 * (1 - d / 14000)) + ')'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); }
        }
        ctx.fillStyle = i % 7 === 0 ? 'rgba(244,185,66,.9)' : 'rgba(190,215,255,.7)'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
      }
      if (!reduce && document.body.contains(cv)) raf = requestAnimationFrame(frame);
    }
    size(); frame();
    window.addEventListener('resize', size, { passive: true });
  }

  function ring(pct) {
    const r = 54, c = 2 * Math.PI * r;
    return '<svg class="ring" viewBox="0 0 132 132"><circle class="bg" cx="66" cy="66" r="' + r + '"/><circle class="fg" cx="66" cy="66" r="' + r + '" stroke-dasharray="' + c + '" stroke-dashoffset="' + c + '" data-off="' + (c * (1 - pct / 100)) + '"/><text x="66" y="66">' + pct + '%</text></svg>';
  }
  const barClass = (p) => p >= 100 ? 'bar--ok' : p >= 50 ? '' : p > 0 ? 'bar--warn' : 'bar--bad';
  const stBadge = (s) => s === 'Cumplido' || s === 'Finalizada' ? 'badge--ok' : s === 'En curso' || s === 'En proceso' ? 'badge--warn' : 'badge--bad';

  /* ---------- Carrusel de dashboards del hero (cambia cada 7 s) ---------- */
  const HERO_DASH = [
    { id: 'dane-pib', t: 'PIB nacional a precios corrientes', src: 'DANE', logo: 'dane', type: 'area' },
    { id: 'dian', t: 'Recaudo bruto por tipo de impuesto', src: 'DIAN', logo: 'dian', type: 'stack' },
    { id: 'bm', t: 'Exportaciones: Colombia y pares', src: 'Banco Mundial', logo: 'bm', type: 'multi' },
    { id: 'banrep-remesas', t: 'Remesas de trabajadores recibidas', src: 'Banco de la República', logo: 'banrep', type: 'bar' },
    { id: 'minhacienda', t: 'Deuda bruta del Gobierno General', src: 'Ministerio de Hacienda', logo: 'minhacienda', type: 'area' }
  ];
  const DASH_MS = 7000;
  const axisFmt = (x) => {
    const a = Math.abs(x), N = FCE.engine.NF0, N1 = FCE.engine.NF1;
    if (a >= 1e6) return N1.format(x / 1e6) + ' M';
    if (a >= 1e4) return N.format(x / 1e3) + ' k';
    return N.format(x);
  };
  const HC = ['#ffd27a', '#7cc4ff', '#8be0b4', '#ff9f7a', '#c8a6ff', '#f5f7fb'];

  function heroDash(box) {
    if (!box || !window.echarts) return;
    const E = FCE.engine;
    let i = 0, chart = null, timer = null, paused = false, t0 = 0, left = DASH_MS;
    const bar = $('#hdBar', box), dots = $$('#hdDots button', box);
    const alive = () => document.body.contains(box);
    const axis = { axisLine: { lineStyle: { color: 'rgba(255,255,255,.35)' } }, axisLabel: { color: 'rgba(255,255,255,.75)', fontSize: 10 }, splitLine: { lineStyle: { color: 'rgba(255,255,255,.1)' } }, axisTick: { show: false } };
    const tip = { backgroundColor: 'rgba(10,24,48,.92)', borderColor: 'rgba(255,255,255,.2)', textStyle: { color: '#fff', fontSize: 12 } };

    async function show(k) {
      const s = HERO_DASH[k];
      let ds;
      try { ds = await E.loadDataset(s.id); } catch (e) { return; }
      if (!alive() || k !== i) return;
      const v = ds.cfg.values[0];
      const ts = E.timeSeries(ds, { value: v, grain: 'A' });
      const keep = ts.periods.map((p, j) => !ds.partial[+p] ? j : -1).filter(j => j >= 0);
      const years = keep.map(j => ts.periods[j]);
      const total = keep.map(j => ts.total[j]);
      const last = total[total.length - 1], prev = total[total.length - 2];
      const yoy = prev ? (last - prev) / prev : null;
      const first = total.find(x => x != null);
      $('#hdLogo', box).innerHTML = '<img src="assets/img/logos/' + s.logo + '.png" alt="Logo ' + esc(s.src) + '">';
      $('#hdSrc', box).textContent = s.src;
      $('#hdTitle', box).textContent = s.t;
      $('#hdLink', box).href = '#/banco/' + s.id + '/dashboard';
      $('#hdKpis', box).innerHTML = `
        <div><b>${E.fmtNum(last)}</b><span>${esc(v.unit)} · ${years[years.length - 1]}</span></div>
        <div><b class="${yoy == null ? '' : yoy >= 0 ? 'up' : 'down'}">${yoy == null ? '—' : (yoy >= 0 ? '▲ ' : '▼ ') + E.NF1.format(Math.abs(yoy) * 100) + ' %'}</b><span>variación anual</span></div>
        <div><b>${years[0]}–${years[years.length - 1]}</b><span>${first && last ? '×' + E.NF1.format(last / first) + ' en el período' : 'años completos'}</span></div>`;
      dots.forEach((d, j) => d.classList.toggle('on', j === k));
      let series;
      if (s.type === 'multi' || s.type === 'stack') {
        const top = ts.series.map(se => ({ se, tot: keep.reduce((a, j) => a + (se.data[j] || 0), 0) })).sort((a, b) => b.tot - a.tot).slice(0, 6);
        series = top.map(({ se }, n) => ({
          name: se.label, type: s.type === 'stack' ? 'bar' : 'line', stack: s.type === 'stack' ? 't' : undefined,
          data: keep.map(j => se.data[j]), smooth: true, showSymbol: false, barMaxWidth: 26,
          lineStyle: { width: se.key === 'COL' ? 3.5 : 1.8 }, itemStyle: { color: HC[n % HC.length] },
          emphasis: { focus: 'series' }
        }));
      } else {
        series = [{
          name: v.label, type: s.type === 'bar' ? 'bar' : 'line', data: total, smooth: true, showSymbol: false, barMaxWidth: 22,
          itemStyle: { color: '#ffd27a', borderRadius: [4, 4, 0, 0] }, lineStyle: { width: 3, color: '#ffd27a' },
          areaStyle: s.type === 'area' ? { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: 'rgba(255,210,122,.45)' }, { offset: 1, color: 'rgba(255,210,122,0)' }]) } : undefined
        }];
      }
      if (chart) chart.dispose();
      chart = echarts.init($('#hdChart', box), null, { renderer: 'canvas' });
      chart.setOption({
        animationDuration: 900, backgroundColor: 'transparent',
        grid: { left: 8, right: 18, top: series.length > 1 ? 30 : 10, bottom: 4, containLabel: true },
        legend: series.length > 1 ? { top: 0, type: 'scroll', textStyle: { color: 'rgba(255,255,255,.8)', fontSize: 10 }, itemWidth: 10, itemHeight: 8, pageIconColor: '#fff', pageTextStyle: { color: '#fff' } } : { show: false },
        tooltip: Object.assign({ trigger: 'axis', valueFormatter: (x) => E.fmtNum(x) + ' ' + v.unit }, tip),
        xAxis: Object.assign({ type: 'category', data: years, boundaryGap: s.type === 'bar' || s.type === 'stack' }, axis, { splitLine: { show: false } }),
        yAxis: Object.assign({ type: 'value', splitNumber: 4, axisLabel: Object.assign({}, axis.axisLabel, { formatter: axisFmt }) }, { axisLine: { show: false }, splitLine: axis.splitLine }),
        series
      });
    }
    function tick() {
      if (!alive()) { stop(); return; }
      i = (i + 1) % HERO_DASH.length; show(i); restartBar(DASH_MS);
      timer = setTimeout(tick, DASH_MS);
    }
    function restartBar(ms) {
      left = ms; t0 = Date.now();
      bar.style.transition = 'none'; bar.style.width = (100 * (1 - ms / DASH_MS)) + '%';
      void bar.offsetWidth; bar.style.transition = 'width ' + ms + 'ms linear'; bar.style.width = '100%';
    }
    function stop() { clearTimeout(timer); if (chart) { chart.dispose(); chart = null; } window.removeEventListener('resize', onResize); }
    const onResize = () => { if (chart) chart.resize(); };
    window.addEventListener('resize', onResize);
    // Pausa mientras el cursor está encima, para poder leer el tooltip.
    box.addEventListener('mouseenter', () => { if (paused) return; paused = true; clearTimeout(timer); left = Math.max(0, left - (Date.now() - t0)); const w = getComputedStyle(bar).width; bar.style.transition = 'none'; bar.style.width = w; });
    box.addEventListener('mouseleave', () => { if (!paused) return; paused = false; restartBar(left); timer = setTimeout(tick, left); });
    // Cambio manual: flechas, puntos y teclado (← →). Reinicia el temporizador.
    function go(k) {
      i = (k + HERO_DASH.length) % HERO_DASH.length; show(i); clearTimeout(timer);
      if (paused) { left = DASH_MS; bar.style.transition = 'none'; bar.style.width = '0%'; }
      else { restartBar(DASH_MS); timer = setTimeout(tick, DASH_MS); }
    }
    $('#hdPrev', box).addEventListener('click', () => go(i - 1));
    $('#hdNext', box).addEventListener('click', () => go(i + 1));
    $$('#hdDots button', box).forEach((b, k) => b.addEventListener('click', () => go(k)));
    box.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') { e.preventDefault(); go(i - 1); } else if (e.key === 'ArrowRight') { e.preventDefault(); go(i + 1); } });
    show(0); restartBar(DASH_MS); timer = setTimeout(tick, DASH_MS);
  }

  FCE.pages.inicio = {
    title: 'Inicio',
    render(app) {
      const C = FCE.content, P = C.proyecto;
      const cat = FCE_DATA.catalog.catalog, labs = FCE_DATA.catalog.labs;
      const nMed = cat.reduce((a, c) => a + c.nfichas, 0), nRows = cat.reduce((a, c) => a + c.rows, 0);
      app.innerHTML = `
      <div class="home">
      <canvas id="heroCv" class="home__cv" aria-hidden="true"></canvas>
      <section class="hero">
        <div class="hero__inner">
          <div>
            <h1>Modelado de datos con el <em>banco de datos abiertos</em> de Colombia</h1>
            <p class="lead">${esc(P.descripcion)}</p>
            <div class="chips">${P.herramientas.map(t => '<span class="chip">' + esc(t) + '</span>').join('')}</div>
            <div class="hero__cta">
              <a class="btn btn--primary" href="#/banco">${icon('db')}Explorar el banco de datos</a>
              <a class="btn btn--ghost" href="#/dax-lab">${icon('code')}Ir al DAX Lab</a>
            </div>
          </div>
          <div class="glass hdash" id="heroDash" aria-live="polite">
            <div class="hdash__head">
              <div class="hdash__who"><span class="hdash__logo" id="hdLogo"></span><div><span class="hdash__src" id="hdSrc"></span><h3 class="hdash__title" id="hdTitle">Cargando dashboards…</h3></div></div>
              <a class="hdash__link" id="hdLink" href="#/banco">Ver dashboard →</a>
            </div>
            <div class="hdash__kpis" id="hdKpis"></div>
            <div class="hdash__chart" id="hdChart"></div>
            <div class="hdash__foot"><button class="hdash__nav" id="hdPrev" type="button" aria-label="Gráfico anterior">‹</button><span class="hdash__dots" id="hdDots">${HERO_DASH.map((d, k) => '<button type="button" aria-label="Ver ' + esc(d.t) + '"><i></i></button>').join('')}</span><button class="hdash__nav" id="hdNext" type="button" aria-label="Gráfico siguiente">›</button><span class="hdash__bar"><i id="hdBar"></i></span></div>
          </div>
        </div>
      </section>

      <section class="section">
        <div class="wrap">
          <div class="eyebrow">Público objetivo</div>
          <h2>¿Para quién es este banco de datos?</h2>
          <p class="lead">Recursos reproducibles para llevar datos abiertos reales al aula de la Facultad de Ciencias Económicas.</p>
          <div class="grid g-3" style="margin-top:22px">
            ${P.publico.map(p => `<div class="card aud reveal">${p.img ? `<div class="aud__img"><img src="${p.img}" alt="${esc(p.alt || '')}" width="960" height="640" loading="lazy" /></div>` : ''}<div class="aud__body"><div class="ico">${icon(p.icon)}</div><h3 style="margin-top:12px">${esc(p.t)}</h3><p class="muted" style="margin:0">${esc(p.d)}</p></div></div>`).join('')}
          </div>
        </div>
      </section>

      <section class="section section--alt">
        <div class="wrap">
          <div class="eyebrow">Objetivos</div>
          <h2>Qué buscamos lograr</h2>
          <div class="callout" style="margin:18px 0 22px"><strong>Objetivo general.</strong> ${esc(P.objetivoGeneral)}</div>
          <div class="grid g-4">
            ${P.objetivos.map((o, i) => `<a class="card card--hover reveal" href="${o.link}" style="color:inherit;text-decoration:none">
              <div class="num-badge">0${i + 1}</div><h3 style="margin-top:6px">${esc(o.t)}</h3><p class="muted small">${esc(o.d)}</p>
              <span class="small" style="font-weight:700;color:var(--primary-2)">${esc(o.cta)} →</span></a>`).join('')}
          </div>
        </div>
      </section>

      <section class="section">
        <div class="wrap">
          <div class="eyebrow">Metodología</div>
          <h2>De la fuente oficial al aula, en cinco pasos</h2>
          <p class="lead">Haz clic en cada paso para ver qué se hace, con qué herramientas y qué produce.</p>
          <div class="pipeline" id="pipe" style="margin-top:20px">
            ${C.pipeline.map((s, i) => `<button class="step${i ? '' : ' on'}" data-i="${i}"><div class="step__n">${i + 1}</div><b>${esc(s.t)}</b></button>`).join('')}
          </div>
          <div class="card detail" id="pipeDetail" style="margin-top:14px"></div>
        </div>
      </section>
      </div>`;

      heroCanvas($('#heroCv'));
      heroDash($('#heroDash'));
      countUp(app);
      animateBars(app);

      // Pipeline
      const pipeD = $('#pipeDetail');
      const showPipe = (i, userClick) => {
        const s = C.pipeline[i];
        $$('#pipe .step').forEach(b => b.classList.toggle('on', +b.dataset.i === i));
        const vids = s.videos || [];
        pipeD.innerHTML = `<div class="pipe-detail">
          <div>
            <div class="row between"><h3 style="margin:0">${i + 1}. ${esc(s.t)}</h3><span class="badge badge--accent">Produce: ${esc(s.out)}</span></div>
            <p style="margin:10px 0">${esc(s.d)}</p><div class="chips">${s.tools.map(t => '<span class="fn">' + esc(t) + '</span>').join('')}</div>
          </div>
          ${vids.length ? `<div class="video"><div class="video__frame"><div id="pipePlayer"></div></div>
            <div class="video__meta"><span class="small" id="pipeClip"></span><span class="video__dots">${vids.map(() => '<i></i>').join('')}</span></div></div>` : ''}
        </div>`;
        pipeD.classList.remove('detail'); void pipeD.offsetWidth; pipeD.classList.add('detail');
        if (vids.length) playClips(vids, !!userClick);
      };

      // Reproduce un fragmento de cada video del paso, uno tras otro y en bucle.
      let player = null, watchdog = null, seq = 0;
      const stopClips = () => { clearTimeout(watchdog); seq++; if (player) { try { player.destroy(); } catch (e) { } player = null; } };
      const playClips = (vids, withSound) => {
        stopClips();
        const my = seq; let k = 0;
        const label = () => {
          const v = vids[k];
          const cap = $('#pipeClip');
          if (cap) cap.innerHTML = `<b>${esc(v.t)}</b> · ${esc(v.c)} · <a href="https://www.youtube.com/watch?v=${v.id}&t=${v.s}s" target="_blank" rel="noopener">YouTube ↗</a>`;
          $$('.video__dots i', pipeD).forEach((d, j) => d.classList.toggle('on', j === k));
        };
        // Temporizador de respaldo: avanza aunque YouTube no avise el final del fragmento.
        const arm = (extra) => { clearTimeout(watchdog); watchdog = setTimeout(next, (vids[k].e - vids[k].s + (extra || 4)) * 1000); };
        let ready = false, loadedAt = Date.now();
        const create = (YT) => {
          const v = vids[k];
          const holder = $('#pipePlayer'); if (!holder) return;
          ready = false;
          player = new YT.Player(holder, {
            host: 'https://www.youtube-nocookie.com', videoId: v.id,
            playerVars: { start: v.s, end: v.e, autoplay: 1, mute: withSound ? 0 : 1, controls: 0, disablekb: 1, rel: 0, modestbranding: 1, playsinline: 1, iv_load_policy: 3, fs: 0 },
            events: {
              onReady: (e) => {
                ready = true; e.target.playVideo(); arm();
                // Si el navegador bloquea el audio, se continúa en silencio.
                setTimeout(() => { if (my === seq && player && ready && player.getPlayerState() !== 1) { player.mute(); player.playVideo(); } }, 2500);
              },
              onStateChange: (e) => {
                // Al cambiar de video YouTube emite un «fin» del anterior: se ignora.
                if (e.data !== 0 || Date.now() - loadedAt < 2000) return;
                const cur = e.target.getVideoData && e.target.getVideoData().video_id;
                if (cur && cur !== vids[k].id) return;
                next();
              },
              onError: () => next()
            }
          });
          arm(12);
        };
        function next() {
          if (my !== seq) return;
          if (!document.body.contains(pipeD)) { stopClips(); return; }
          k = (k + 1) % vids.length; label();
          loadedAt = Date.now();
          if (player && ready) { player.loadVideoById({ videoId: vids[k].id, startSeconds: vids[k].s, endSeconds: vids[k].e }); arm(); }
          else {
            if (player) { try { player.destroy(); } catch (e) { } player = null; }
            const fr = $('.video__frame', pipeD); if (fr) fr.innerHTML = '<div id="pipePlayer"></div>';
            ytApi().then(create);
          }
        }
        label();
        ytApi().then((YT) => { if (my === seq) create(YT); }).catch(() => {
          const box = $('#pipePlayer'); if (box) box.outerHTML = '<p class="video__err small">No se pudo cargar el reproductor de YouTube.</p>';
        });
      };
      // Pausa los fragmentos cuando la sección no está a la vista.
      if ('IntersectionObserver' in window) {
        new IntersectionObserver((ents) => ents.forEach((en) => {
          if (!player || !player.getPlayerState) return;
          if (en.isIntersecting) player.playVideo(); else player.pauseVideo();
        }), { threshold: 0.25 }).observe(pipeD);
      }
      $('#pipe').addEventListener('click', (e) => { const b = e.target.closest('.step'); if (b) showPipe(+b.dataset.i, true); });
      showPipe(0);
    }
  };
})();
