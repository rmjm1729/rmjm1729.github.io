(function () {
  var d = document, root = d.documentElement;

  // links from the old single-page version, like /#music
  var old = { music: '/music/', wiki: '/wiki/', projects: '/projects/' };
  if (location.pathname === '/' && old[location.hash.slice(1)]) {
    location.replace(old[location.hash.slice(1)]);
    return;
  }

  // opened by double-clicking the file: folders have no default page there
  if (location.protocol === 'file:') {
    d.querySelectorAll('a[href]').forEach(function (a) {
      var h = a.getAttribute('href');
      if (/^[a-z][a-z0-9+.-]*:/i.test(h) || h.charAt(0) === '#') return;
      var parts = h.split('#');
      if (parts[0] === '' || parts[0].slice(-1) === '/') a.setAttribute('href', parts[0] + 'index.html' + (parts[1] ? '#' + parts[1] : ''));
    });
  }

  // light and dark
  var btn = d.getElementById('theme');
  if (btn) btn.addEventListener('click', function () {
    var next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch (e) {}
    if (bgState) bgState.rgb = bgColor();
  });

  // background: a torus of coupled circle maps
  //   theta -> theta + Omega - (K / 2 pi) sin(2 pi theta)   (mod 1),   Omega = 17/29,
  // each site also pulled towards its four neighbours. The screen is the lattice and
  // brightness follows cos(2 pi theta). It starts from random phases, so the first
  // moments are the interesting ones. One iteration of the map takes STEP ms;
  // in between, the phase is moved forward smoothly along the lift of the map.
  var STEP = 1000;
  var bgState = null, bgStop = null;
  function bgColor() {
    var v = getComputedStyle(root).getPropertyValue('--dot').trim().split(',');
    return [parseInt(v[0], 10), parseInt(v[1], 10), parseInt(v[2], 10)];
  }
  function lattice() {
    var c = d.getElementById('bg');
    if (!c) return;
    if (bgStop) bgStop();
    var cell = 5, cols = Math.ceil(innerWidth / cell), rows = Math.ceil(innerHeight / cell), N = cols * rows;
    c.width = cols; c.height = rows;
    var g = c.getContext('2d'), img = g.createImageData(cols, rows), px = img.data;
    var th = new Float32Array(N), dl = new Float32Array(N), lf = new Float32Array(N);
    var omega = 17 / 29, K = 1, eps = .25, tau = 2 * Math.PI, stepMs = STEP;
    var j, s = 0, t0 = performance.now(), lastDraw = 0, raf = 0, hits = [];
    bgState = { rgb: bgColor() };
    for (j = 0; j < N; j++) th[j] = Math.random();
    function wrap(u) { return u - Math.floor(u + .5); }
    function plan() {   // dl = how far each phase moves during the coming iteration
      var x, y, i, up, dn, lt, rt, m;
      for (j = 0; j < N; j++) lf[j] = th[j] + omega - K / tau * Math.sin(tau * th[j]);
      for (y = 0; y < rows; y++) for (x = 0; x < cols; x++) {
        i = y * cols + x;
        up = ((y + rows - 1) % rows) * cols + x; dn = ((y + 1) % rows) * cols + x;
        lt = y * cols + (x + cols - 1) % cols;  rt = y * cols + (x + 1) % cols;
        m = wrap(lf[up] - lf[i]) + wrap(lf[dn] - lf[i]) + wrap(lf[lt] - lf[i]) + wrap(lf[rt] - lf[i]);
        dl[i] = lf[i] - th[i] + eps * .25 * m;
      }
    }
    // entropy S = ln W, no k_B. Coarse grain the phases into BINS bins: the macrostate is how many
    // sites sit in each bin, and W = N! / prod(n_k!) counts the ways of assigning sites to bins
    // that give the same histogram (exact, from a table of ln n!). Uniformly random phases give
    // the maximum, a synchronised lattice gives 0.
    var BINS = 64, lfact = new Float64Array(N + 1), counts = new Int32Array(BINS), entEl = d.getElementById('ent');
    for (j = 1; j <= N; j++) lfact[j] = lfact[j - 1] + Math.log(j);
    var qn = Math.floor(N / BINS), rn = N % BINS;
    var smax = lfact[N] - (BINS - rn) * lfact[qn] - rn * lfact[qn + 1];
    function entropy() {
      var q, k, lw = lfact[N];
      if (!entEl) return;
      counts.fill(0);
      for (q = 0; q < N; q++) { k = Math.floor(th[q] * BINS); counts[k >= BINS ? BINS - 1 : k]++; }
      for (k = 0; k < BINS; k++) lw -= lfact[counts[k]];
      entEl.textContent = lw.toFixed(0) + ' (maximum ' + smax.toFixed(0) + ')';
    }
    function advance() {
      for (j = 0; j < N; j++) { var u = th[j] + dl[j]; th[j] = u - Math.floor(u); }
      plan();
    }
    function draw() {
      var rgb = bgState.rgb, v, f;
      entropy();
      for (j = 0; j < N; j++) {
        v = .5 + .5 * Math.cos(tau * (th[j] + s * dl[j]));
        px[4 * j] = rgb[0]; px[4 * j + 1] = rgb[1]; px[4 * j + 2] = rgb[2];
        px[4 * j + 3] = v * v * 230;
      }
      g.putImageData(img, 0, 0);
    }
    plan();
    draw();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    function frame(now) {
      raf = requestAnimationFrame(frame);
      if (now - lastDraw < 100) return;
      lastDraw = now;
      s = (now - t0) / stepMs;
      while (s >= 1) { advance(); t0 += stepMs; s = (now - t0) / stepMs; }
      draw();
    }
    // the mouse puts random phases on the sites under it
    function move(e) {
      var cx = Math.floor(e.clientX / cell), cy = Math.floor(e.clientY / cell), x, y, i, f;
      for (y = -2; y <= 2; y++) for (x = -2; x <= 2; x++) {
        if (x * x + y * y > 5) continue;
        i = ((cy + y + rows) % rows) * cols + (cx + x + cols) % cols;
        f = Math.random() - s * dl[i];
        th[i] = f - Math.floor(f);
      }
    }
    // scrolling heats the lattice: every pixel scrolled re-randomises each site with
    // probability HEAT / innerHeight, so a screenful of scrolling randomises most of it
    var HEAT = 1, lastWheel = 0, lastY = scrollY;
    function heat(px) {
      var pr = Math.min(1, HEAT * px / innerHeight), i, f;
      for (i = 0; i < N; i++) {
        if (Math.random() < pr) { f = Math.random() - s * dl[i]; th[i] = f - Math.floor(f); }
      }
    }
    function wheel(e) {
      lastWheel = performance.now();
      heat(Math.abs(e.deltaY) * (e.deltaMode === 1 ? 16 : 1));
    }
    function scrolled() {   // touch and keyboard scrolling, where there is no wheel event
      var y = scrollY, dy = Math.abs(y - lastY);
      lastY = y;
      if (performance.now() - lastWheel > 200) heat(dy);
    }
    addEventListener('pointermove', move);
    addEventListener('wheel', wheel, { passive: true });
    addEventListener('scroll', scrolled, { passive: true });
    raf = requestAnimationFrame(frame);
    bgStop = function () {
      cancelAnimationFrame(raf);
      removeEventListener('pointermove', move);
      removeEventListener('wheel', wheel);
      removeEventListener('scroll', scrolled);
    };
  }

  var t;
  window.addEventListener('resize', function () {
    clearTimeout(t);
    t = setTimeout(function () { placeSides(); lattice(); }, 200);
  });
  lattice();

  // footnotes -> margin notes (the stylesheet only shows them on wide screens)
  var prose = d.querySelector('.prose');
  if (prose && prose.querySelector('.footnotes')) {
    prose.classList.add('has-side');
    prose.querySelectorAll('a.footnote').forEach(function (a) {
      var li = d.getElementById(a.getAttribute('href').slice(1));
      if (!li) return;
      var s = d.createElement('aside');
      s.className = 'side';
      s.setAttribute('data-ref', a.parentNode.id);
      s.innerHTML = '<span class="n">' + a.textContent + '</span>' + li.innerHTML;
      var back = s.querySelector('a.reversefootnote');
      if (back) back.remove();
      prose.appendChild(s);
    });
  }
  function placeSides() {
    if (!prose) return;
    var base = prose.getBoundingClientRect().top, y = 0;
    prose.querySelectorAll('.side').forEach(function (s) {
      if (getComputedStyle(s).display === 'none') return;
      var ref = d.getElementById(s.getAttribute('data-ref'));
      if (!ref) return;
      var top = Math.max(ref.getBoundingClientRect().top - base, y);
      s.style.top = top + 'px';
      y = top + s.offsetHeight + 10;
    });
  }

  // maths
  if (window.renderMathInElement) {
    renderMathInElement(d.body, {
      delimiters: [
        { left: '$$', right: '$$', display: true },
        { left: '\\[', right: '\\]', display: true },
        { left: '\\(', right: '\\)', display: false }
      ],
      throwOnError: false
    });
  }
  placeSides();
  window.addEventListener('load', placeSides);
})();
