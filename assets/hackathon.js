/* Hackathon page (preview build only): pixel blocks, the stage tabs and the 2026 award deck. No page text lives here. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var RTL = document.documentElement.dir === 'rtl';
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- pixel blocks, after the IndabaX Egypt 2026 award cards: dense at the far edge, thinning toward the text ---------- */
  var COLORS = ['61,107,255', '138,92,255', '76,195,255', '45,74,200'];
  function pixels(cv) {
    var band = cv.getAttribute('data-hk-pixels') === 'band';
    var ctx = cv.getContext('2d'), cells = [], size, gap = 3, w, h, dpr, raf = 0, last = 0, seen = true, born = 0;
    function rnd(seed) { var x = Math.sin(seed * 999.7) * 43758.5453; return x - Math.floor(x); }
    function build() {
      var r = cv.getBoundingClientRect(); dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = r.width; h = r.height; if (!w || !h) return;
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      size = w < 640 ? 14 : (band ? 16 : 22);
      var cols = Math.ceil(w / (size + gap)), rows = Math.ceil(h / (size + gap)); cells = [];
      for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++) {
        var fx = x / cols, fy = y / rows, edge = RTL ? 1 - fx : fx, k = 0;
        if (band) k = Math.max(Math.pow(Math.max(0, (edge - .72) / .28), 1.4), Math.pow(Math.max(0, (.28 - edge) / .28), 1.4)) * .9;
        else k = (y * (size + gap) < 92) ? 0 : Math.pow(Math.max(0, (edge - .55) / .45), 1.6) * (.4 + .5 * fy);  /* clear of the menu bar */
        if (w < 640) k *= .55;
        var s = rnd(x * 131 + y * 17 + (band ? 7 : 0));
        if (s < k) cells.push({ x: x * (size + gap), y: y * (size + gap), c: COLORS[Math.floor(rnd(x * 7 + y * 3) * COLORS.length)],
          a: .18 + rnd(x + y * 57) * .62, t: .18 + rnd(x + y * 57) * .62, d: (RTL ? (1 - edge) : (1 - edge)) * 900 + rnd(x * y + 3) * 500 });
      }
      born = performance.now();
    }
    function draw(now) {
      ctx.clearRect(0, 0, w, h);
      var age = still ? 1e9 : now - born;
      for (var i = 0; i < cells.length; i++) {
        var p = cells[i], k = Math.min(1, Math.max(0, (age - p.d) / 380));
        if (k <= 0) continue;
        ctx.fillStyle = 'rgba(' + p.c + ',' + (p.a * k).toFixed(3) + ')';
        ctx.fillRect(p.x, p.y, size, size);
      }
    }
    function tick(now) {
      raf = 0; if (!seen || document.hidden) return;
      if (now - last > 140) {              /* a few blocks change brightness: a slow shimmer, not movement */
        last = now;
        for (var n = 0; n < 4 && cells.length; n++) { var p = cells[Math.floor(Math.random() * cells.length)]; p.t = .12 + Math.random() * .7; }
      }
      for (var i = 0; i < cells.length; i++) { var q = cells[i]; q.a += (q.t - q.a) * .06; }
      draw(now); raf = requestAnimationFrame(tick);
    }
    function start() { if (!raf && !still) raf = requestAnimationFrame(tick); }
    build(); draw(performance.now()); start();
    var to; window.addEventListener('resize', function () { clearTimeout(to); to = setTimeout(function () { build(); draw(performance.now()); start(); }, 150); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { seen = es[0].isIntersecting; if (seen) start(); }).observe(cv);
    document.addEventListener('visibilitychange', start);
  }
  $$('[data-hk-pixels]').forEach(pixels);

  /* ---------- stage rail: tabs with arrow keys, the line fills up to the chosen stage ---------- */
  var rail = $('.hk-rail');
  if (rail) {
    var tabs = $$('[role=tab]', rail), fill = $('.hk-fill', rail), track = $('.hk-track', rail);
    var place = function () {
      var cur = tabs.filter(function (t) { return t.getAttribute('aria-selected') === 'true'; })[0] || tabs[0];
      var node = $('.hk-node', cur).getBoundingClientRect(), tr = track.getBoundingClientRect();
      var px = RTL ? tr.right - (node.left + node.width / 2) : (node.left + node.width / 2) - tr.left;
      fill.style.setProperty('--fill', Math.max(0, px) + 'px');
    };
    var select = function (t, focus) {
      tabs.forEach(function (x) {
        var on = x === t; x.setAttribute('aria-selected', on ? 'true' : 'false'); x.tabIndex = on ? 0 : -1;
        document.getElementById(x.getAttribute('aria-controls')).hidden = !on;
      });
      if (focus) t.focus(); place();
    };
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(t); });
      t.addEventListener('keydown', function (e) {
        var k = e.key, n = null;
        if (k === 'ArrowRight') n = RTL ? i - 1 : i + 1; else if (k === 'ArrowLeft') n = RTL ? i + 1 : i - 1;
        else if (k === 'Home') n = 0; else if (k === 'End') n = tabs.length - 1;
        if (n === null) return; e.preventDefault(); select(tabs[(n + tabs.length) % tabs.length], true);
      });
    });
    $$('.hk-hours').forEach(function (g) { $$('i', g).forEach(function (c, i) { c.style.setProperty('--i', i); }); });
    window.addEventListener('resize', place); window.addEventListener('load', place); place();
  }

  /* ---------- 2026 award deck: track switch, then bring a card to the front ---------- */
  var seg = $('.hk-seg');
  if (seg) {
    var show = function (track, n) {
      var deck = $('.hk-deck[data-track="' + track + '"]'), picks = $('.hk-picks[data-track="' + track + '"]');
      var cards = $$('.hk-card', deck), total = cards.length;
      cards.forEach(function (c, i) { c.setAttribute('data-pos', String((i - n + total) % total)); });
      $$('button', picks).forEach(function (b, i) { b.setAttribute('aria-pressed', i === n ? 'true' : 'false'); });
    };
    $$('button', seg).forEach(function (b) {
      b.addEventListener('click', function () {
        var track = b.getAttribute('data-track');
        $$('button', seg).forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        $$('.hk-deck, .hk-picks').forEach(function (el) { el.hidden = el.getAttribute('data-track') !== track; });
        show(track, 0);
      });
    });
    $$('.hk-picks').forEach(function (p) {
      var track = p.getAttribute('data-track');
      $$('button', p).forEach(function (b) { b.addEventListener('click', function () { show(track, +b.getAttribute('data-pick')); }); });
    });
    $$('.hk-deck').forEach(function (d) {
      var track = d.getAttribute('data-track');
      $$('.hk-card', d).forEach(function (c, i) { c.addEventListener('click', function () { if (c.getAttribute('data-pos') !== '0') show(track, i); }); });
    });
  }
})();
