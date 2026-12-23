(function () {
  'use strict';
  var C = window.IX27 || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  window.IXU = { $: $, $$: $$ };
  /* Arabic edition: /ar/ pages load i18n-ar.js first. Option values stay English so the admin and ranking read one language. */
  var TR = window.IX_AR || null, ISAR = !!TR;
  function t(s) { return (TR && TR[s] !== undefined) ? TR[s] : s; }

  /* ---------- light / dark mode ---------- */
  var root = document.documentElement;
  function isLight() { return root.getAttribute('data-theme') === 'light'; }
  function paintMeta() { var m = $('meta[name="theme-color"]'); if (m) m.setAttribute('content', isLight() ? '#f6f3ec' : '#0b1326'); }
  paintMeta();
  $$('.theme-btn').forEach(function (b) {
    b.setAttribute('aria-pressed', isLight() ? 'true' : 'false');
    b.addEventListener('click', function () {
      var next = isLight() ? 'dark' : 'light';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('ix27_theme', next); } catch (e) {}
      $$('.theme-btn').forEach(function (x) { x.setAttribute('aria-pressed', next === 'light' ? 'true' : 'false'); });
      paintMeta(); document.dispatchEvent(new CustomEvent('ix:look'));
    });
  });
  /* reduced motion: no rotating word, no globe movement, no confetti, tilt or magnetic buttons (the marquee stops in style.css) */
  var motionQ = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)'), reduceMotion = !!(motionQ && motionQ.matches);
  if (motionQ && motionQ.addEventListener) motionQ.addEventListener('change', function () { reduceMotion = motionQ.matches; document.dispatchEvent(new CustomEvent('ix:look')); });
  /* Preview copies carry <meta name="ix-preview" content="1"> (added by tools/deploy_preview.sh): there, forms never
     submit and nothing calls the live database. */
  var PREVIEW = window.IX_PREVIEW === true || !!document.querySelector('meta[name="ix-preview"][content="1"]');
  var needCfg = document.querySelector('[data-live-count], [data-form="attendee"]');
  var cfg = needCfg && C.SUPABASE_URL && !PREVIEW ? fetch(C.SUPABASE_URL + '/rest/v1/rpc/ix27_public_config', {
    method: 'POST', headers: { 'Content-Type': 'application/json', apikey: C.SUPABASE_ANON_KEY, Authorization: 'Bearer ' + C.SUPABASE_ANON_KEY }, body: '{}'
  }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }) : Promise.resolve(null);

  /* ---------- nav ---------- */
  var nav = $('#nav'), burger = $('#burger'), links = $('#links');
  function onScroll() { nav.classList.toggle('scrolled', window.scrollY > 20); }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  burger.addEventListener('click', function () {
    var open = links.classList.toggle('open');
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  /* dropdowns: state announced through aria-expanded; Escape, a click outside or tabbing away closes them */
  function closeDd(dd) { dd.classList.remove('open'); var b = $('.dd-btn', dd); if (b) b.setAttribute('aria-expanded', 'false'); }
  $$('.dd-btn').forEach(function (b) {
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      var dd = b.parentNode, was = dd.classList.contains('open');
      $$('.dd.open').forEach(closeDd);
      if (!was) { dd.classList.add('open'); b.setAttribute('aria-expanded', 'true'); }
    });
    b.parentNode.addEventListener('focusout', function (e) {
      if (!b.parentNode.contains(e.relatedTarget)) closeDd(b.parentNode);
    });
  });
  document.addEventListener('click', function () { $$('.dd.open').forEach(closeDd); });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    $$('.dd.open').forEach(function (dd) { closeDd(dd); var b = $('.dd-btn', dd); if (b && dd.contains(document.activeElement)) b.focus(); });
  });

  /* ---------- phone tab bar (markup from build.py): Program, Partner and More open a bottom sheet ---------- */
  $$('.mobile-tabbar [data-sheet]').forEach(function (b) {
    var d = document.getElementById(b.getAttribute('data-sheet'));
    if (!d) return;
    function close() { if (d.open) { if (d.close) d.close(); else { d.removeAttribute('open'); b.setAttribute('aria-expanded', 'false'); b.focus(); } } }
    b.addEventListener('click', function () {
      if (d.open) { close(); return; }
      $$('dialog.sheet[open]').forEach(function (x) { if (x.close) x.close(); else x.removeAttribute('open'); });
      if (d.showModal) d.showModal(); else d.setAttribute('open', '');
      b.setAttribute('aria-expanded', 'true');
    });
    d.addEventListener('close', function () { b.setAttribute('aria-expanded', 'false'); });
    d.addEventListener('click', function (e) {
      var r = d.getBoundingClientRect(), outside = e.target === d && (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right);
      if (outside || e.target.closest('.sheet-x') || e.target.closest('a')) close(); // backdrop, close button or a link
    });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !d.close) close(); });
  });

  /* ---------- rotating word: the word and its period change together, in a box as wide as the longest word ---------- */
  var rot = $('#rot');
  if (rot) (function () {
    var box = rot.parentNode, words = ['builders', 'researchers', 'students', 'founders', 'ideas', 'impact'].map(t), wi = 0;
    function reserve() { // in em, so it stays right at any font size; style.css uses it only where the sentence is on one line
      var now = rot.textContent, fs = parseFloat(getComputedStyle(rot).fontSize) || 16, max = 0;
      words.forEach(function (w) { rot.textContent = w; max = Math.max(max, rot.getBoundingClientRect().width); });
      rot.textContent = now; box.style.setProperty('--rw', (max / fs + .4).toFixed(2) + 'em');
    }
    reserve();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(reserve);
    setInterval(function () {
      if (reduceMotion || document.hidden) return;
      box.classList.add('out');
      setTimeout(function () { wi = (wi + 1) % words.length; rot.textContent = words[wi]; box.classList.remove('out'); }, 350);
    }, 2200);
  })();

  /* ---------- reveal on scroll ---------- */
  var rv = $$('.sec .wrap > *');
  rv.forEach(function (el) { el.classList.add('reveal'); });
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.08 });
    rv.forEach(function (el) { io.observe(el); });
  } else rv.forEach(function (el) { el.classList.add('in'); });

  /* ---------- hero globe: dotted Earth, Africa in gold, arcs from Cairo to Indaba host cities ---------- */
  (function globe() {
    var cv = $('#globe'); if (!cv || !cv.getContext) return;
    var ctx = cv.getContext('2d'), D2R = Math.PI / 180, dpr = Math.min(window.devicePixelRatio || 1, 2), W, R, pts = [];
    var AF = [[-10,35.8],[-2,35.2],[10,37.3],[11,33],[20,32],[25,31.6],[32,31.3],[34.2,29.5],[35,24],[38,18],[43.3,12.5],[51.2,11.8],[48,5],[42,-1],[40,-10],[40.5,-15.5],[35.5,-24],[32.6,-29],[27,-33.8],[20,-34.8],[18,-32],[15,-27],[12,-18],[13.5,-11],[9,-1],[9.5,4],[6,4.3],[-3,5],[-8,4.4],[-13,8],[-17,14.7],[-17,21],[-13,27.7]];
    function inAfrica(lo, la) {
      var c = false; for (var i = 0, j = AF.length - 1; i < AF.length; j = i++) {
        var a = AF[i], b = AF[j];
        if (((a[1] > la) !== (b[1] > la)) && (lo < (b[0] - a[0]) * (la - a[1]) / (b[1] - a[1]) + a[0])) c = !c;
      } return c;
    }
    function vec(lo, la) { lo *= D2R; la *= D2R; return [Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo)]; }
    var CAIRO = [31.2, 30.0];
    var CITIES = [[30.1, -1.9], [36.8, -1.3], [3.4, 6.5], [-0.2, 5.6], [18.4, -33.9], [-17.4, 14.7], [10.2, 36.8], [38.7, 9.0], [32.6, 0.3], [-7.6, 33.6], [28.0, -26.2], [39.3, -6.8]];
    var arcs = CITIES.map(function (c, k) { return { a: vec(CAIRO[0], CAIRO[1]), b: vec(c[0], c[1]), off: k * 0.37 }; });
    function build() {
      var mobile = innerWidth < 760, n = mobile ? 6000 : 11000, ga = Math.PI * (3 - Math.sqrt(5));
      pts = [];
      for (var i = 0; i < n; i++) {
        var y = 1 - (i / (n - 1)) * 2, r = Math.sqrt(1 - y * y), th = ga * i;
        var x = Math.cos(th) * r, z = Math.sin(th) * r, la = Math.asin(y) / D2R, lo = Math.atan2(x, z) / D2R;
        var af = inAfrica(lo, la);
        if (af || i % 4 === 0) pts.push([x, y, z, af]);
      }
      px = new Float32Array(pts.length); py = new Float32Array(pts.length); next = new Int32Array(pts.length);
    }
    var wrap = cv.parentNode, hero = wrap.parentNode, px, py, next, top = new Int32Array(24);
    function size() {
      W = wrap.offsetWidth; cv.width = W * dpr; cv.height = W * dpr; cv.style.height = W + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); R = W * 0.42;
    }
    /* The hero's text sits over the globe, so fade the globe behind every block of it: nothing glows or moves under words
       being read. It is one small mask image, redrawn only when the hero's layout changes. */
    function quiet() {
      var hb = hero.getBoundingClientRect(), w = wrap.offsetWidth, h = wrap.offsetHeight;
      if (!w || !h) return;
      var k = .25, m = document.createElement('canvas'), x = m.getContext('2d'), L = hb.left + hb.width / 2 - w / 2, T = hb.top + wrap.offsetTop, OFF = 5000;
      m.width = Math.ceil(w * k); m.height = Math.ceil(h * k);
      var g = x.createLinearGradient(0, 0, 0, m.height); // same fade to nothing at the bottom as the CSS mask
      g.addColorStop(0, '#000'); g.addColorStop(.58, '#000'); g.addColorStop(.92, 'rgba(0,0,0,0)');
      x.fillStyle = g; x.fillRect(0, 0, m.width, m.height);
      x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000';
      x.shadowColor = 'rgba(0,0,0,.88)'; x.shadowBlur = 9; x.shadowOffsetX = OFF; // draw off-canvas, keep only the soft shadow
      $$('.kicker, .rotator, .lead, .btn, .live-count, .facts li', hero).forEach(function (el) {
        var r;
        if (el.matches('.rotator, .lead')) { var rg = document.createRange(); rg.selectNodeContents(el); r = rg.getBoundingClientRect(); } else r = el.getBoundingClientRect();
        if (r.width) x.fillRect((r.left - L - 10) * k - OFF, (r.top - T - 6) * k, (r.width + 20) * k, (r.height + 12) * k);
      });
      var url = 'url(' + m.toDataURL() + ')';
      wrap.style.webkitMaskImage = url; wrap.style.maskImage = url; wrap.style.webkitMaskSize = '100% 100%'; wrap.style.maskSize = '100% 100%';
    }
    function slerp(a, b, t) {
      var d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2], om = Math.acos(Math.min(1, Math.max(-1, d))), so = Math.sin(om) || 1;
      var k1 = Math.sin((1 - t) * om) / so, k2 = Math.sin(t * om) / so, lift = 1 + 0.18 * Math.sin(Math.PI * t) * om;
      return [(a[0] * k1 + b[0] * k2) * lift, (a[1] * k1 + b[1] * k2) * lift, (a[2] * k1 + b[2] * k2) * lift];
    }
    var tilt = 0.12, ct = Math.cos(tilt), st = Math.sin(tilt), ry, cr, sr;
    function proj(v) {
      var x = v[0] * cr - v[2] * sr, z = v[0] * sr + v[2] * cr, y = v[1];
      var y2 = y * ct - z * st, z2 = y * st + z * ct;
      return [W / 2 + x * R, W / 2 - y2 * R, z2];
    }
    function frame(t) {
      ry = (20 + 26 * Math.sin(t * 0.00009)) * D2R; cr = Math.cos(ry); sr = Math.sin(ry);
      ctx.clearRect(0, 0, W, W);
      var body = ctx.createRadialGradient(W / 2 - R * .3, W / 2 - R * .4, R * .1, W / 2, W / 2, R);
      var LT = isLight();
      if (LT) { body.addColorStop(0, 'rgba(255,255,255,.96)'); body.addColorStop(1, 'rgba(214,224,242,.96)'); }
      else { body.addColorStop(0, 'rgba(18,30,66,.94)'); body.addColorStop(1, 'rgba(5,9,22,.97)'); }
      ctx.fillStyle = body; ctx.beginPath(); ctx.arc(W / 2, W / 2, R, 0, 6.283); ctx.fill();
      var rim = ctx.createRadialGradient(W / 2, W / 2, R * .985, W / 2, W / 2, R * 1.12);
      rim.addColorStop(0, 'rgba(120,160,255,.32)'); rim.addColorStop(.3, 'rgba(227,176,75,.10)'); rim.addColorStop(1, 'rgba(227,176,75,0)');
      ctx.fillStyle = rim; ctx.beginPath(); ctx.arc(W / 2, W / 2, R * 1.12, 0, 6.2832); ctx.moveTo(W / 2 + R * .985, W / 2); ctx.arc(W / 2, W / 2, R * .985, 0, 6.2832); ctx.fill('evenodd');
      ctx.strokeStyle = 'rgba(150,180,255,.35)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(W / 2, W / 2, R, 0, 6.283); ctx.stroke();
      // dots, grouped into 12 brightness steps per color so the fill style changes 24 times a frame instead of once per dot
      top.fill(-1);
      for (var i = 0; i < pts.length; i++) {
        var p = pts[i], z = p[0] * sr + p[2] * cr, z2 = p[1] * st + z * ct; if (z2 < -0.05) continue;
        px[i] = W / 2 + (p[0] * cr - p[2] * sr) * R; py[i] = W / 2 - (p[1] * ct - z * st) * R;
        var b = Math.round(Math.max(0, z2) * 11) + (p[3] ? 12 : 0);
        next[i] = top[b]; top[b] = i;
      }
      for (b = 0; b < 24; b++) {
        var gold = b > 11, a = (b % 12) / 11, o = gold ? 1 : .8;
        ctx.fillStyle = gold ? (LT ? 'rgba(200,120,20,' : 'rgba(240,190,90,') + (0.3 + 0.7 * a) + ')' : (LT ? 'rgba(60,85,140,' : 'rgba(150,170,215,') + (0.06 + 0.32 * a) + ')';
        for (var j = top[b]; j >= 0; j = next[j]) ctx.fillRect(px[j] - o, py[j] - o, 2 * o, 2 * o);
      }
      ctx.lineCap = 'round';
      for (var k = 0; k < arcs.length; k++) {
        var A = arcs[k], prog = ((t * 0.00018 + A.off) % 1.6) / 1.2, head = Math.min(1, prog), tail = Math.max(0, prog - 0.45);
        if (tail >= 1) continue;
        var prev = null;
        for (var s = 0; s <= 28; s++) {
          var f = tail + (head - tail) * s / 28, q = proj(slerp(A.a, A.b, f));
          if (prev && q[2] > -0.1 && prev[2] > -0.1) {
            ctx.strokeStyle = 'rgba(255,160,110,' + (0.85 * s / 28) + ')'; ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.moveTo(prev[0], prev[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
          }
          prev = q;
        }
        var e = proj(A.b); if (e[2] > 0) { ctx.fillStyle = 'rgba(79,209,197,.9)'; ctx.beginPath(); ctx.arc(e[0], e[1], 2.4, 0, 6.283); ctx.fill(); }
      }
      var c = proj(vec(CAIRO[0], CAIRO[1]));
      if (c[2] > 0) {
        var pulse = (t * 0.001) % 1;
        ctx.strokeStyle = 'rgba(217,105,63,' + (1 - pulse) + ')'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(c[0], c[1], 4 + pulse * 16, 0, 6.283); ctx.stroke();
        ctx.fillStyle = '#ffb27a'; ctx.beginPath(); ctx.arc(c[0], c[1], 3.6, 0, 6.283); ctx.fill();
      }
    }
    /* moves at 30 frames a second at most; phones and reduced motion get one still frame */
    var running = false, raf, visible = true, last = 0, small = matchMedia('(max-width:760px)');
    function still() { return reduceMotion || small.matches; }
    function loop(t) { if (t - last >= 33) { last = t; frame(t); } if (running) raf = requestAnimationFrame(loop); }
    function setRun() {
      var on = visible && !document.hidden && !still();
      if (on && !running) { running = true; raf = requestAnimationFrame(loop); }
      else if (!on && running) { running = false; cancelAnimationFrame(raf); }
    }
    function repaint() { if (wrap.offsetWidth !== W) size(); frame(still() ? 0 : last); setRun(); }
    build(); size(); frame(0); quiet();
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; setRun(); }).observe(cv);
    document.addEventListener('visibilitychange', setRun); setRun();
    document.addEventListener('ix:look', repaint);
    var tm; window.addEventListener('resize', function () { clearTimeout(tm); tm = setTimeout(function () { repaint(); quiet(); }, 200); });
    if ('ResizeObserver' in window) new ResizeObserver(quiet).observe($('.wrap', hero)); // fonts loading, live counter appearing
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(quiet);
  })();

  /* ---------- forms ---------- */
  var AREAS = ['Computer Vision', 'NLP & Arabic NLP', 'Generative AI & LLMs', 'Healthcare AI', 'Robotics', 'ML Systems & MLOps',
    'AI for Agriculture & Climate', 'Responsible AI & Policy', 'Data Science', 'Education & AI literacy', 'Other'];
  var NAME = ['full_name', 'Full name', 'text', 1], EMAIL = ['email', 'Email', 'email', 1], PHONE = ['phone', 'Phone / WhatsApp', 'tel', 0];
  var AFF = ['affiliation', 'Current title & affiliation', 'text', 1], LINK = ['linkedin', 'LinkedIn or personal website', 'url', 0];
  var AREA = ['area', 'Topic area', 'select', 1, AREAS];
  var ORGT = ['Multinational / large company', 'Egyptian company', 'Startup / SME', 'University / research institute', 'Government / public body', 'NGO / foundation', 'Other'];
  var TIMEL = ['Ready to confirm this month', 'Within 1 - 3 months', 'Exploring for now'];
  var COMMIT = ['Confirmed: we can commit now', 'Likely: needs internal approval', 'Exploring'];
  var ORG = ['organization', 'Organization', 'text', 1], ROLE = ['role', 'Your role', 'text', 0], WEB = ['website', 'Organization website', 'url', 0];
  /* a titled group of questions inside a long form ("Step 1 of 3") */
  function SEC(title) { return ['', title, 'section']; }
  /* Country dropdown: English names are what gets stored (ranking and the admin read English); /ar/ shows Arabic labels */
  var COUNTRIES = ['Afghanistan', 'Albania', 'Algeria', 'American Samoa', 'Andorra', 'Angola', 'Anguilla', 'Antarctica', 'Antigua and Barbuda', 'Argentina', 'Armenia', 'Aruba', 'Australia', 'Austria', 'Azerbaijan', 'Bahamas', 'Bahrain', 'Bangladesh', 'Barbados', 'Belarus', 'Belgium', 'Belize', 'Benin', 'Bermuda', 'Bhutan', 'Bolivia', 'Bosnia and Herzegovina', 'Botswana', 'Bouvet Island', 'Brazil', 'British Indian Ocean Territory', 'British Virgin Islands', 'Brunei', 'Bulgaria', 'Burkina Faso', 'Burundi', 'Cambodia', 'Cameroon', 'Canada', 'Cape Verde', 'Caribbean Netherlands', 'Cayman Islands', 'Central African Republic', 'Chad', 'Chile', 'China', 'Christmas Island', 'Cocos (Keeling) Islands', 'Colombia', 'Comoros', 'Congo (DRC)', 'Congo (Republic)', 'Cook Islands', 'Costa Rica', 'Croatia', 'Cuba', 'Curaçao', 'Cyprus', 'Czechia', "Côte d'Ivoire", 'Denmark', 'Djibouti', 'Dominica', 'Dominican Republic', 'Ecuador', 'Egypt', 'El Salvador', 'Equatorial Guinea', 'Eritrea', 'Estonia', 'Eswatini', 'Ethiopia', 'Falkland Islands', 'Faroe Islands', 'Fiji', 'Finland', 'France', 'French Guiana', 'French Polynesia', 'French Southern Territories', 'Gabon', 'Gambia', 'Georgia', 'Germany', 'Ghana', 'Gibraltar', 'Greece', 'Greenland', 'Grenada', 'Guadeloupe', 'Guam', 'Guatemala', 'Guernsey', 'Guinea', 'Guinea-Bissau', 'Guyana', 'Haiti', 'Heard and McDonald Islands', 'Honduras', 'Hong Kong', 'Hungary', 'Iceland', 'India', 'Indonesia', 'Iran', 'Iraq', 'Ireland', 'Isle of Man', 'Israel', 'Italy', 'Jamaica', 'Japan', 'Jersey', 'Jordan', 'Kazakhstan', 'Kenya', 'Kiribati', 'Kosovo', 'Kuwait', 'Kyrgyzstan', 'Laos', 'Latvia', 'Lebanon', 'Lesotho', 'Liberia', 'Libya', 'Liechtenstein', 'Lithuania', 'Luxembourg', 'Macao', 'Madagascar', 'Malawi', 'Malaysia', 'Maldives', 'Mali', 'Malta', 'Marshall Islands', 'Martinique', 'Mauritania', 'Mauritius', 'Mayotte', 'Mexico', 'Micronesia', 'Moldova', 'Monaco', 'Mongolia', 'Montenegro', 'Montserrat', 'Morocco', 'Mozambique', 'Myanmar', 'Namibia', 'Nauru', 'Nepal', 'Netherlands', 'New Caledonia', 'New Zealand', 'Nicaragua', 'Niger', 'Nigeria', 'Niue', 'Norfolk Island', 'North Korea', 'North Macedonia', 'Northern Mariana Islands', 'Norway', 'Oman', 'Pakistan', 'Palau', 'Palestine', 'Panama', 'Papua New Guinea', 'Paraguay', 'Peru', 'Philippines', 'Pitcairn Islands', 'Poland', 'Portugal', 'Puerto Rico', 'Qatar', 'Romania', 'Russia', 'Rwanda', 'Réunion', 'Saint Barthélemy', 'Saint Helena', 'Saint Kitts and Nevis', 'Saint Lucia', 'Saint Martin', 'Saint Pierre and Miquelon', 'Saint Vincent and Grenadines', 'Samoa', 'San Marino', 'Saudi Arabia', 'Senegal', 'Serbia', 'Seychelles', 'Sierra Leone', 'Singapore', 'Sint Maarten', 'Slovakia', 'Slovenia', 'Solomon Islands', 'Somalia', 'South Africa', 'South Georgia and South Sandwich Islands', 'South Korea', 'South Sudan', 'Spain', 'Sri Lanka', 'Sudan', 'Suriname', 'Svalbard and Jan Mayen', 'Sweden', 'Switzerland', 'Syria', 'São Tomé and Príncipe', 'Taiwan', 'Tajikistan', 'Tanzania', 'Thailand', 'Timor-Leste', 'Togo', 'Tokelau', 'Tonga', 'Trinidad and Tobago', 'Tunisia', 'Turkmenistan', 'Turks and Caicos Islands', 'Tuvalu', 'Türkiye', 'U.S. Outlying Islands', 'U.S. Virgin Islands', 'Uganda', 'Ukraine', 'United Arab Emirates', 'United Kingdom', 'United States', 'Uruguay', 'Uzbekistan', 'Vanuatu', 'Vatican City', 'Venezuela', 'Vietnam', 'Wallis and Futuna', 'Western Sahara', 'Yemen', 'Zambia', 'Zimbabwe', 'Åland Islands'];
  var FORMS = {
    speaker: [NAME, EMAIL, PHONE, AFF, LINK,
      ['talk_title', 'Talk title', 'text', 1],
      ['format', 'Format', 'select', 1, ['Keynote (30-40 min)', 'Research talk (20 min)', 'Lightning talk (10 min)', 'Panel']],
      AREA, ['abstract', 'Abstract (what will the audience learn?)', 'textarea', 1],
      ['bio', 'Short bio', 'textarea', 0],
      ['attendance', 'Attendance', 'select', 1, ['In person', 'Remote', 'Either']],
      ['travel', 'Do you need travel support?', 'select', 0, ['No', 'Yes', 'Maybe']]],
    workshop: [NAME, EMAIL, PHONE, AFF, LINK,
      ['workshop_title', 'Workshop title', 'text', 1], AREA,
      ['duration', 'Duration', 'select', 1, ['60 min', '90 min', '2 hours', 'Half day (3-4 hours)']],
      ['level', 'Level', 'select', 1, ['Beginner', 'Intermediate', 'Advanced']],
      ['capacity', 'Ideal number of attendees', 'select', 0, ['Up to 30', '30-60', '60-100', '100+']],
      ['description', 'Description and learning outcomes', 'textarea', 1],
      ['requirements', 'Prerequisites and setup (laptops, GPUs, datasets)', 'textarea', 0],
      ['cofacilitators', 'Co-facilitators (names and emails)', 'textarea', 0]],
    session: [NAME, EMAIL, PHONE, AFF,
      ['session_title', 'Session title', 'text', 1],
      ['session_type', 'Session type', 'select', 1, ['Panel', 'Roundtable', 'Birds of a feather / meetup', 'Live demo', 'Community session', 'Other']],
      AREA, ['duration', 'Duration', 'select', 1, ['30 min', '45 min', '60 min', '90 min']],
      ['description', 'What happens in the session?', 'textarea', 1],
      ['participants', 'Proposed participants (names, roles, confirmed or not)', 'textarea', 0]],
    paper: [NAME, EMAIL, PHONE, AFF,
      ['paper_title', 'Paper title', 'text', 1],
      ['authors', 'All authors and affiliations', 'textarea', 1],
      ['paper_type', 'Submission type', 'select', 1, ['Full paper', 'Extended abstract', 'Poster only', 'Work in progress']],
      AREA, ['abstract', 'Abstract', 'textarea', 1],
      ['pdf_link', 'Link to the PDF (Drive, arXiv, OpenReview)', 'url', 1],
      ['presentation', 'Preferred presentation', 'select', 1, ['Talk', 'Poster', 'Either']],
      ['student', 'Is the presenting author a student?', 'select', 0, ['Yes', 'No']]],
    project: [NAME, EMAIL, PHONE,
      ['affiliation', 'University / company', 'text', 1],
      ['project_name', 'Project name', 'text', 1],
      ['category', 'Category', 'select', 1, ['AI application', 'Robotics', 'Graduation project', 'Startup / product', 'Social impact']],
      ['team', 'Team members (names and roles)', 'textarea', 1],
      ['description', 'What does it do and why does it matter?', 'textarea', 1],
      ['stage', 'Stage', 'select', 1, ['Idea', 'Prototype', 'Working demo', 'Deployed / users']],
      ['demo_link', 'Demo, video or GitHub link', 'url', 0]],
    sponsorship: [ORG, ['full_name', 'Contact person', 'text', 1], ['role', 'Your title', 'text', 1], ['email', 'Work email', 'email', 1], PHONE,
      ['website', 'Website or LinkedIn page', 'url', 1],
      ['org_type', 'Organization type', 'select', 1, ORGT],
      ['level', 'Interest level', 'select', 1, ['Headline sponsor', 'Gold', 'Silver', 'Community', 'Custom package', 'Not sure yet']],
      ['budget', 'Indicative budget', 'select', 1, ['Under $1,000', '$1,000 - $3,000', '$3,000 - $8,000', '$8,000 - $20,000', 'Over $20,000', 'To be discussed']],
      ['types', 'What type of partnership interests you?', 'checks', 1, ['Exhibition booth', 'Hiring / talent access', 'Technical session by our team', 'Awards & scholarships', 'Strategic partnership', 'In-kind contribution (venue, catering, cloud, travel)', 'Banner / brand placement only', 'Not sure yet: advise us']],
      ['goals', 'Tell us about your goals (talent, brand, product, impact)', 'textarea', 1],
      ['timeline', 'When could you confirm?', 'select', 1, TIMEL],
      ['next', 'Next step', 'select', 1, ['Book a 15-minute call', 'Email me first', 'Send me the sponsorship deck']],
      ['message', 'Anything else we should know?', 'textarea', 0]],
    inkind: [ORG, ['full_name', 'Contact person', 'text', 1], ['role', 'Your title', 'text', 1], ['email', 'Work email', 'email', 1], PHONE,
      ['website', 'Website or LinkedIn page', 'url', 1],
      ['org_type', 'Organization type', 'select', 1, ORGT],
      ['offer', 'What can you offer?', 'checks', 1, ['Venue', 'Catering', 'Cloud / GPU credits', 'Travel & accommodation', 'Equipment / AV', 'Transport', 'Media coverage', 'Expertise / mentors', 'Printing', 'Swag & prizes', 'Other']],
      ['value', 'Estimated value of the contribution', 'select', 1, ['Under $500', '$500 - $2,000', '$2,000 - $5,000', '$5,000 - $15,000', 'Over $15,000', 'Not sure']],
      ['details', 'What exactly, how much, and when?', 'textarea', 1],
      ['commitment', 'How firm is the offer?', 'select', 1, COMMIT],
      ['asks', 'What do you expect in return?', 'select', 1, ['Nothing: community support', 'Logo & acknowledgement only', 'Booth or demo space', 'Speaking or workshop slot', 'Exclusivity in our category']],
      ['conditions', 'Any conditions we should know about?', 'textarea', 0]],
    partnership: [ORG, ['full_name', 'Contact person', 'text', 1], ['role', 'Your title', 'text', 1], EMAIL, PHONE,
      ['website', 'Website or social page', 'url', 1],
      ['ptype', 'Partner type', 'select', 1, ['University / academic partner', 'Student club / community', 'Media partner', 'Government / public body', 'NGO / foundation', 'Tech community / meetup', 'Other']],
      ['reach', 'Audience you can reach', 'select', 1, ['Under 1,000', '1,000 - 10,000', '10,000 - 50,000', 'Over 50,000']],
      ['offer', 'What can you bring?', 'checks', 1, ['Promotion to your audience', 'Students / attendees', 'Speakers or mentors', 'Venue or facilities', 'Media coverage', 'Official endorsement', 'Co-organizing a track or session']],
      ['asks', 'What would you like from us?', 'checks', 0, ['Logo on the website & materials', 'Tickets for your members', 'Booth / table', 'Speaking slot', 'Co-branded content']],
      ['proposal', 'Your proposal in a few lines', 'textarea', 1],
      ['commitment', 'How firm is the offer?', 'select', 1, COMMIT]],
    organizer: [NAME, EMAIL, ['phone', 'Phone / WhatsApp', 'tel', 1], ['city', 'City you live in', 'text', 1],
      ['status', 'Current status', 'select', 1, ['Undergraduate: year 1 or 2', 'Undergraduate: year 3 or above', 'Graduating in summer 2027', "Master's or PhD student", 'Working professional', 'Other']],
      ['affiliation', 'University / workplace', 'text', 1], LINK,
      ['roles', 'Which role(s) do you want? Pick up to 3', 'checks', 1, ['Speaker liaison', 'Sponsorship & partnerships', 'Campus ambassador', 'Communications & media', 'Program & papers', 'Logistics & venue', 'Registration & tech', 'Design']],
      ['strength', 'Your strongest skill', 'select', 1, ['Written English', 'Arabic content & social media', 'Spreadsheets & tools', 'Logistics & people', 'Design', 'Web & tech']],
      ['hours', 'Hours per week you can commit', 'select', 1, ['2-4', '5-8', '9+']],
      ['period', 'Can you stay with us until the event?', 'select', 1, ['Yes, from now until after the event', 'Yes, but I am busy during exams', 'Only the last two months before the event']],
      ['other_teams', 'How many other organizing teams are you in right now?', 'select', 1, ['None', '1', '2', '3 or more']],
      ['community', 'Student community or chapter you lead or belong to (optional)', 'text', 0],
      ['finished', 'Something you organized and saw through to the end: what it was, your role, and the result', 'textarea', 1],
      ['sample', 'Write a 3-line email inviting a company to sponsor IndabaX Egypt', 'textarea', 1],
      ['goal', 'What do you want to gain from this?', 'textarea', 1],
      ['trial', 'I understand that every role starts with a one-month trial and a short first task.', 'consent', 1]],
    volunteer: [NAME, EMAIL, PHONE, ['affiliation', 'University / workplace', 'text', 1], ['city', 'City', 'text', 1],
      ['teams', 'Where would you like to help?', 'checks', 1, ['Logistics', 'Registration & check-in', 'Media & photography', 'Social media & design', 'Tech & AV', 'Speaker care', 'Anywhere needed']],
      ['availability', 'Availability', 'select', 1, ['Before the event (planning)', 'Event days only', 'Both']],
      ['motivation', 'Why do you want to volunteer?', 'textarea', 1]],
    /* attendee: every question kept, grouped in three titled steps; LinkedIn and the social evening are optional */
    attendee: [SEC('About you'),
      NAME, EMAIL, ['phone', 'Phone / WhatsApp', 'tel', 1],
      ['country', 'Country', 'country', 1],
      ['city', 'City', 'text', 1],
      ['linkedin', 'LinkedIn profile URL (optional)', 'url', 0],
      ['github', 'GitHub (optional)', 'url', 0],
      SEC('Your background'),
      ['position', 'Current role / position', 'select', 1, ['Student', 'Researcher / Academic', 'ML / AI Engineer / Practitioner', 'Founder / Startup', 'Industry / Business', 'Other']],
      ['affiliation', 'Institution / organization', 'text', 1],
      ['qualification', 'Highest academic qualification', 'select', 1, ['High school', "Bachelor's (in progress)", "Bachelor's", "Master's", 'PhD', 'Other']],
      ['field', 'Field of study / specialization', 'text', 1],
      ['interest', 'Current research or work interest (if applicable)', 'text', 0],
      ['tracks', 'Which tracks interest you most?', 'checks', 1, ['Generative AI, LLMs & RAG', 'Arabic NLP & Speech', 'AI for Healthcare', 'AI for Finance & Industry', 'Responsible AI & Safety', 'Research-to-Startups']],
      ['motivation', 'What do you hope to get from IndabaX? (helps us curate the room)', 'textarea', 0],
      SEC('Attending'),
      ['attend', 'Can you attend in person on the event days?', 'select', 1, ['Yes, all three days', 'Yes, some days', 'Depends on logistics']],
      ['travel', 'Would you need travel support to attend? (optional)', 'select', 0, ['No', 'Yes, I live outside Greater Cairo', 'Yes, I am travelling from outside Egypt']],
      ['social', 'One evening ends with an optional community celebration (17:00 - 22:00). Interested in joining?', 'select', 0, ['Yes, count me in', "No, I'll leave after the awards", 'Not sure yet']],
      ['needs', 'Accessibility needs (optional)', 'text', 0],
      ['cv_consent', 'I consent to sharing my CV/profile with event sponsors for recruitment purposes (opt-in only; you can still attend if you select No)', 'select', 1, ['Yes, I consent', 'No']],
      ['heard', 'How did you hear about us?', 'select', 0, ['Facebook', 'LinkedIn', 'Friend / colleague', 'University', 'Previous IndabaX', 'Other']],
      ['gender', 'Gender (optional, for diversity reporting only)', 'select', 0, ['Female', 'Male', 'Prefer not to say']],
      ['consent', 'I agree to receive emails about IndabaX Egypt 2027, to the code of conduct, and that my registration is reviewed by the organizing team.', 'consent', 1]],
    subscribe: [NAME, EMAIL,
      ['interests', 'I am interested in', 'checks', 0, ['Attending', 'Speaking', 'Workshops', 'Papers', 'Projects', 'Sponsoring', 'Volunteering']]]
  };
  var BTN = { attendee: 'Register', speaker: 'Submit talk', workshop: 'Submit workshop', session: 'Submit session', paper: 'Submit paper', project: 'Submit project',
    sponsorship: 'Send sponsorship request', inkind: 'Send in-kind offer', partnership: 'Send partnership request', organizer: 'Apply to the committee', volunteer: 'Apply to volunteer', subscribe: 'Notify me' };

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  window.IXU.esc = esc;

  /* preview copies: same page on the live site */
  var PAGE = location.pathname.split('/').pop() || 'index.html';
  var LIVE = 'https://indabax-egypt.com/' + (ISAR ? 'ar/' : '') + (PAGE === 'index.html' ? '' : PAGE);
  function previewMsg() {
    return esc(t('This is a preview copy, so forms are switched off here.')) + ' <a href="' + LIVE + '">' + esc(t('Use the live site at indabax-egypt.com')) + '</a>';
  }
  function previewNote(form) { form.insertAdjacentHTML('afterbegin', '<p class="preview-note">' + previewMsg() + '</p>'); }

  function countryOptions() {
    var list = COUNTRIES.filter(function (c) { return c !== 'Egypt'; }).map(function (c) { return [c, t(c)]; });
    if (ISAR) list.sort(function (a, b) { return a[1].localeCompare(b[1], 'ar'); });
    return '<option value="Egypt" selected>' + esc(t('Egypt')) + '</option>' +
      list.map(function (x) { return '<option value="' + esc(x[0]) + '">' + esc(x[1]) + '</option>'; }).join('');
  }

  function fieldHtml(f, uid) {
    var name = f[0], label = esc(t(f[1])), type = f[2], req = f[3], opts = f[4] || [];
    var star = req ? ' <i aria-hidden="true">*</i>' : '', id = uid + '_' + name, rq = req ? ' required' : '', h;
    if (type === 'select') {
      h = '<select id="' + id + '" name="' + name + '"' + rq + '><option value="">' + t('Choose…') + '</option>' +
        opts.map(function (o) { return '<option value="' + esc(o) + '">' + esc(t(o)) + '</option>'; }).join('') + '</select>';
    } else if (type === 'country') {
      h = '<select id="' + id + '" name="' + name + '" autocomplete="country-name"' + rq + '>' + countryOptions() + '</select>';
    } else if (type === 'textarea') {
      h = '<textarea id="' + id + '" name="' + name + '" maxlength="4000"' + rq + '></textarea>';
    } else if (type === 'consent') {
      return '<div class="f consent" data-name="' + name + '"><label><input type="checkbox" id="' + id + '" name="' + name + '" value="yes"' + rq + '> <span>' + label + star + '</span></label></div>';
    } else if (type === 'checks') {
      h = '<div class="checks">' + opts.map(function (o, i) {
        return '<label><input type="checkbox" id="' + id + '_' + i + '" name="' + name + '" value="' + esc(o) + '">' + esc(t(o)) + '</label>';
      }).join('') + '</div>';
      return '<fieldset class="f" data-name="' + name + '"><legend class="f-legend">' + label + star + '</legend>' + h + '</fieldset>';
    } else {
      h = '<input id="' + id + '" name="' + name + '" type="' + (type === 'url' ? 'text' : type) + '" maxlength="400"' + rq +
        (type === 'url' ? ' inputmode="url" placeholder="https://"' : '') +
        (type === 'email' ? ' autocomplete="email"' : name === 'full_name' ? ' autocomplete="name"' : type === 'tel' ? ' autocomplete="tel"' : '') + '>';
    }
    return '<div class="f" data-name="' + name + '"><label for="' + id + '">' + label + star + '</label>' + h + '</div>';
  }

  /* ---------- errors: a message under each field (aria-invalid + aria-describedby) and a summary at the top ---------- */
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  function ctrlsOf(w) { return $$('input:not(.hp), select, textarea', w); }
  function errEl(w) {
    var e = $('.f-err', w);
    if (!e) {
      var c = ctrlsOf(w)[0];
      e = document.createElement('p'); e.className = 'f-err'; e.hidden = true;
      e.id = (c && c.id ? c.id : 'fld' + Math.floor(Math.random() * 1e9)) + '-err';
      w.appendChild(e);
    }
    return e;
  }
  function markField(w, msg) {
    if (!w) return;
    var e = errEl(w);
    w.classList.toggle('bad', !!msg);
    e.textContent = msg || ''; e.hidden = !msg;
    ctrlsOf(w).forEach(function (c) {
      var ids = (c.getAttribute('aria-describedby') || '').split(' ').filter(function (x) { return x && x !== e.id; });
      if (msg) { c.setAttribute('aria-invalid', 'true'); ids.push(e.id); } else c.removeAttribute('aria-invalid');
      if (ids.length) c.setAttribute('aria-describedby', ids.join(' ')); else c.removeAttribute('aria-describedby');
    });
  }
  function labelOf(w) {
    if (w.classList.contains('consent')) return t('Consent');
    var l = $('legend, label', w); // without the asterisk, a closing "(note)" and the question mark
    return l ? l.textContent.replace(/\s*\*\s*$/, '').replace(/\s*\([^()]*\)\s*$/, '').replace(/[?؟:.]\s*$/, '').trim() : '';
  }
  /* bad = [{w: field wrapper, msg}]; returns true when there are errors (summary shown and focused) */
  function showSummary(form, bad, focus) {
    var s = $('.err-sum', form);
    if (!s) {
      s = document.createElement('div'); s.className = 'err-sum'; s.tabIndex = -1; s.hidden = true;
      s.setAttribute('role', 'group'); s.setAttribute('aria-labelledby', (form.id || 'form') + '-errh');
      var pn = $('.preview-note', form);
      form.insertBefore(s, pn ? pn.nextSibling : form.firstChild);
    }
    if (!bad.length) { s.hidden = true; s.innerHTML = ''; return false; }
    s.innerHTML = '<h3 id="' + (form.id || 'form') + '-errh">' + esc(t('Please fix the following')) + ' (' + bad.length + ')</h3><ul>' +
      bad.map(function (x) {
        var c = ctrlsOf(x.w)[0], lb = labelOf(x.w);
        return '<li><a href="#' + (c ? c.id : '') + '">' + esc(lb ? lb + ': ' + x.msg : x.msg) + '</a></li>';
      }).join('') + '</ul>';
    s.hidden = false;
    if (focus !== false) { // on phones the list is taller than the screen: land on its heading, not its last line
      s.focus({ preventScroll: true });
      s.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    }
    return true;
  }
  function refreshSummary(form) {
    var s = $('.err-sum', form);
    if (!s || s.hidden) return;
    showSummary(form, $$('.f.bad', form).map(function (w) { return { w: w, msg: $('.f-err', w).textContent }; }), false);
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('.err-sum a');
    if (!a) return;
    var c = document.getElementById(a.getAttribute('href').slice(1));
    if (!c) return;
    e.preventDefault(); c.focus(); c.scrollIntoView({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' });
  });
  /* one field: returns [value to send, error message or ''] */
  function check(f, form) {
    var name = f[0], type = f[2], req = f[3], v, msg = '';
    if (type === 'checks') {
      v = $$('input[name="' + name + '"]:checked', form).map(function (i) { return i.value; });
      if (req && !v.length) msg = t('Choose at least one option.');
    } else if (type === 'consent') {
      v = form.elements[name].checked;
      if (req && !v) msg = t('Tick this box to continue.');
    } else {
      v = (form.elements[name].value || '').trim();
      if (!v) { if (req) msg = t(type === 'select' || type === 'country' ? 'Choose an option.' : type === 'email' ? 'Enter your email address.' : 'This field is required.'); }
      else if (type === 'email' && !EMAIL_RE.test(v)) msg = t('Enter an email like name@example.com');
      else if (type === 'url') {
        if (!/^https?:\/\//i.test(v)) v = 'https://' + v;
        if (!/^https?:\/\/[^\s\/?#]+\.[^\s\/?#]{2,}([\/?#]\S*)?$/i.test(v)) msg = t('Enter a link like https://example.com');
      }
    }
    return [v, msg];
  }

  function mount(host, idx) {
    var kind = host.getAttribute('data-form'), fields = FORMS[kind]; if (!fields) return;
    var uid = 'f' + idx, byName = {}, nsec = fields.filter(function (f) { return f[2] === 'section'; }).length, sec = 0, open = false, body = '';
    fields.forEach(function (f) {
      if (f[2] !== 'section') { byName[f[0]] = f; body += fieldHtml(f, uid); return; }
      if (open) body += '</fieldset>';
      sec++; open = true;
      body += '<fieldset class="fs"><legend><span class="fs-step">' + esc(t('Step {n} of {total}').replace('{n}', sec).replace('{total}', nsec)) +
        '</span><span class="fs-title">' + esc(t(f[1])) + '</span></legend>';
    });
    if (open) body += '</fieldset>';
    host.innerHTML = '<form novalidate id="' + uid + '"><p class="req-note muted">' + esc(t('Fields marked * are required.')) + '</p>' + body +
      '<input type="text" name="website_hp" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true">' +
      '<p class="err" role="alert"></p><button type="submit" class="btn primary wide">' + esc(t(BTN[kind] || 'Submit')) + '</button>' +
      '<p class="muted small">' + t('Used only to organize IndabaX Egypt 2027. We reply by email.') + ' <a href="privacy.html">' + t('Privacy policy') + '</a> · <a href="conduct.html">' + t('Code of conduct') + '</a></p></form>' +
      '<div class="done" hidden tabindex="-1"><div class="check" aria-hidden="true">✓</div><h3>' + t(kind === 'attendee' ? 'Registration received' : 'Received, thank you!') + '</h3>' +
      '<div class="refbox" hidden><span>' + t('Your reference code') + '</span><b class="ref"></b><button type="button" class="btn ghost sm copy">' + t('Copy') + '</button></div>' +
      '<p class="done-msg">' + t('Your submission is saved. The team will get back to you by email soon.') + '</p><p class="mail-note muted"></p>' +
      '<button type="button" class="btn ghost again">' + t(kind === 'attendee' ? 'Register someone else' : 'Submit another') + '</button></div>';
    var form = $('form', host), err = $('.err', host), btn = $('button[type=submit]', host), done = $('.done', host);
    if (PREVIEW) previewNote(form);
    $('.again', host).addEventListener('click', function () {
      form.reset(); form.classList.remove('tried');
      $$('.f', form).forEach(function (w) { markField(w, ''); }); showSummary(form, []);
      form.hidden = false; done.hidden = true;
    });
    $('.copy', host).addEventListener('click', function () {
      var v = $('.ref', host).textContent, b = this;
      (navigator.clipboard ? navigator.clipboard.writeText(v) : Promise.reject()).then(function () { b.textContent = t('Copied ✓'); }, function () { b.textContent = t('Select & copy'); });
    });
    if (kind === 'attendee') cfg.then(function (c) {
      if (c && c.registration_open === false) {
        host.innerHTML = '<div class="done"><div class="check" aria-hidden="true">⏸</div><h3>' + t('Registration is paused') + '</h3><p>' + esc(c.registration_note || t('We reached capacity for now. Follow our pages for updates.')) + '</p>' +
          '<a class="btn ghost" href="agenda.html#notify">' + t('Notify me when it reopens') + '</a></div>';
      }
    });
    /* after a first attempt, fixing a field clears its message (new errors only appear on submit) */
    function recheck(e) {
      var w = e.target.closest && e.target.closest('.f');
      if (!w || !w.classList.contains('bad')) return;
      var f = byName[w.getAttribute('data-name')]; if (!f) return;
      markField(w, check(f, form)[1]); refreshSummary(form);
    }
    form.addEventListener('input', recheck); form.addEventListener('change', recheck);

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (form.elements.website_hp.value) { form.hidden = true; done.hidden = false; return; }
      form.classList.add('tried'); err.textContent = '';
      var data = {}, bad = [];
      fields.forEach(function (f) {
        if (f[2] === 'section') return;
        var r = check(f, form), w = $('.f[data-name="' + f[0] + '"]', form);
        data[f[0]] = r[0]; markField(w, r[1]);
        if (r[1] && w) bad.push({ w: w, msg: r[1] });
      });
      if (showSummary(form, bad)) return;
      if (PREVIEW) { err.innerHTML = previewMsg(); return; }
      btn.disabled = true; var label = btn.textContent; btn.textContent = t('Sending…');
      var details = { page: PAGE, lang: ISAR ? 'ar' : 'en' };
      Object.keys(data).forEach(function (k) { if (['full_name', 'email', 'phone', 'affiliation', 'organization'].indexOf(k) < 0) details[k] = data[k]; });
      if (data.organization && data.affiliation === undefined) details.organization = data.organization;
      fetch(C.SUPABASE_URL + '/rest/v1/rpc/ix27_submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: C.SUPABASE_ANON_KEY, Authorization: 'Bearer ' + C.SUPABASE_ANON_KEY },
        body: JSON.stringify({ p_kind: kind, p_full_name: data.full_name, p_email: data.email, p_phone: data.phone || null,
          p_affiliation: data.affiliation || data.organization || null, p_details: details })
      }).then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (j) {
          if (!res.ok) throw new Error(j.message || ('HTTP ' + res.status));
          return j;
        });
      }).then(function (j) {
        form.hidden = true; done.hidden = false; btn.disabled = false; btn.textContent = label;
        var msg = $('.done-msg', done), note = $('.mail-note', done), box = $('.refbox', done);
        if (j.duplicate) {
          box.hidden = true;
          msg.textContent = t(kind === 'subscribe' ? 'This email is already on the list. We email you when news goes live.' :
            'This email is already registered. Use the reference code from your first registration to check your status, or contact us if you lost it.');
          note.textContent = '';
        } else {
          box.hidden = !j.ref; $('.ref', done).textContent = j.ref || '';
          msg.textContent = t(kind === 'attendee' ? 'The organizing team reviews every registration. Keep this code: it is how you check your status and, if accepted, get your ticket.' :
            kind === 'subscribe' ? 'You are on the list. We email you when news goes live.' : 'Your submission is saved. The team reviews it and replies by email.');
          note.textContent = t('Sending your confirmation email…');
          /* only promise an email the mail function confirms it sent; otherwise point to the reference code */
          autoreply(j.id, j.ref).then(function (ok) {
            if (ok) note.textContent = t('Confirmation email sent to') + ' ' + data.email + '. ' + t('Check spam if you do not see it.');
            else if (kind === 'subscribe' || !j.ref) note.textContent = '';
            else note.innerHTML = esc(t('Save your reference code: you can check your status anytime.')) + ' <a href="register.html#status">' + esc(t('Check my status')) + '</a>';
          });
          confetti(host);
          if (kind === 'attendee') bumpCount();
        }
        done.focus({ preventScroll: true });
        host.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
      }).catch(function (ex) {
        btn.disabled = false; btn.textContent = label;
        var m = String(ex.message || '');
        err.innerHTML = t(/too many/i.test(m) ? 'You already sent this recently.' : /closed/i.test(m) ? 'Registration is currently closed.' : 'Something went wrong, please try again.') + ' ' +
          t('If it keeps failing, email') + ' <a href="mailto:' + (C.CONTACT_TO || C.CONTACT_EMAIL) + '">' + C.CONTACT_EMAIL + '</a>.';
      });
    });
  }
  $$('[data-form]').forEach(mount);

  /* resolves true only when the mail function reports the confirmation email as sent: {ok:true}, or {ok:true, already:true}
     when it went out on an earlier call. {ok:false, reason: 'mail not configured' | 'limited' | 'no template' | 'send failed'}
     and any error mean no email went out, so the page points to the reference code instead. */
  function autoreply(id, ref) {
    if (!id || !ref) return Promise.resolve(false);
    return fetch(C.SUPABASE_URL + '/functions/v1/ix27-mail', {
      method: 'POST', headers: { 'Content-Type': 'application/json', apikey: C.SUPABASE_ANON_KEY, Authorization: 'Bearer ' + C.SUPABASE_ANON_KEY },
      body: JSON.stringify({ action: 'autoreply', id: id, ref: ref })
    }).then(function (r) { return r.json(); }).then(function (j) { return !!(j && j.ok === true && !j.reason); }).catch(function () { return false; });
  }

  /* ---------- status lookup ---------- */
  var lk = $('#lookup');
  if (lk) {
    if (PREVIEW) previewNote(lk);
    if (/^#status/.test(location.hash)) setTimeout(function () { lk.elements.ref.focus(); }, 400);
    lk.addEventListener('submit', function (e) {
      e.preventDefault();
      var ref = lk.elements.ref.value.trim().toUpperCase(), em = lk.elements.email.value.trim(), out = $('.lk-result', lk), er = $('.err', lk), b = $('button[type=submit]', lk);
      er.textContent = ''; out.hidden = true;
      var wr = lk.elements.ref.closest('.f'), we = lk.elements.email.closest('.f');
      var mr = !ref ? t('Enter your reference code.') : !/^IX27-[A-Z0-9]{8}$/.test(ref) ? t('The code looks like IX27-AB12CD34.') : '';
      var me = !em ? t('Enter the email you registered with.') : !EMAIL_RE.test(em) ? t('Enter an email like name@example.com') : '';
      markField(wr, mr); markField(we, me);
      if (showSummary(lk, [{ w: wr, msg: mr }, { w: we, msg: me }].filter(function (x) { return x.msg; }))) return;
      if (PREVIEW) { er.innerHTML = previewMsg(); return; }
      b.disabled = true; b.textContent = t('Checking…');
      rpc('ix27_lookup', { p_ref: ref, p_email: em }).then(function (j) {
        out.hidden = false;
        if (!j || !j.found) { out.className = 'lk-result no'; out.innerHTML = '<b>' + t('No match.') + '</b> ' + t('Check the code and the email address.'); return; }
        var cls = { 'Accepted': 'ok', 'Waitlist': 'wait', 'Not selected': 'no' }[j.status] || 'rev';
        out.className = 'lk-result ' + cls;
        var extra = j.status === 'Accepted' ? t('Your reference code is your ticket. See you there!') : j.status === 'Under review' ? t('We email you as soon as it changes.') : '';
        out.innerHTML = '<span class="lk-pill">' + esc(t(j.status)) + '</span><p>' + (ISAR
          ? 'مرحبًا ' + esc(j.first_name) + '، حالة ' + (j.kind === 'attendee' ? 'تسجيلك' : 'طلبك') + ' بتاريخ ' + esc(j.submitted) + ': <b>' + esc(t(j.status)) + '</b>. ' + extra
          : 'Hi ' + esc(j.first_name) + ', your ' + (j.kind === 'attendee' ? 'registration' : 'submission') + ' from ' + esc(j.submitted) + ' is <b>' + esc(j.status.toLowerCase()) + '</b>. ' + extra) + '</p>';
      }).catch(function () { er.textContent = t('Could not check right now. Please try again.'); })
        .then(function () { b.disabled = false; b.textContent = t('Check status'); });
    });
  }

  function rpc(name, body) {
    return fetch(C.SUPABASE_URL + '/rest/v1/rpc/' + name, {
      method: 'POST', headers: { 'Content-Type': 'application/json', apikey: C.SUPABASE_ANON_KEY, Authorization: 'Bearer ' + C.SUPABASE_ANON_KEY },
      body: JSON.stringify(body || {})
    }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  }

  /* ---------- anonymous code-of-conduct report ---------- */
  var cr = $('#cr');
  if (cr) {
    if (PREVIEW) previewNote(cr);
    if (/^#report$/.test(location.hash)) setTimeout(function () { cr.elements.what.focus(); }, 400);
    cr.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = cr.elements, er = $('.err', cr), b = $('button[type=submit]', cr);
      er.textContent = '';
      if (f.website_hp.value) return;
      var ww = f.what.closest('.f'), mw = f.what.value.trim().length < 10 ? t('Please describe what happened (at least a sentence).') : '';
      markField(ww, mw);
      if (showSummary(cr, mw ? [{ w: ww, msg: mw }] : [])) return;
      if (PREVIEW) { er.innerHTML = previewMsg(); return; }
      b.disabled = true; b.textContent = t('Sending…');
      fetch(C.SUPABASE_URL + '/rest/v1/rpc/ix27_report', {
        method: 'POST', headers: { 'Content-Type': 'application/json', apikey: C.SUPABASE_ANON_KEY, Authorization: 'Bearer ' + C.SUPABASE_ANON_KEY },
        body: JSON.stringify({ p_what: f.what.value, p_when: f.when.value || null, p_where: f.where.value || null, p_who: f.who.value || null,
          p_context: f.context.value || null, p_contact: f.contact.value || null })
      }).then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || !j.ref) throw new Error(j.message || ''); return j; });
      }).then(function (j) {
        $$('.f, .row2, .err, .req-note, button[type=submit]', cr).forEach(function (x) { x.hidden = true; });
        var d = $('.cr-done', cr); d.hidden = false; $('.ref', d).textContent = j.ref;
        d.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
      }).catch(function (ex) {
        b.disabled = false; b.textContent = t('Send report');
        er.textContent = /too many/i.test(ex.message) ? t('Too many reports right now. Please try again in a few minutes.') : t('Could not send right now. Please try again, or tell any organizer in person.');
      });
    });
    $('.cr-done .copy', cr).addEventListener('click', function () {
      var v = $('.cr-done .ref', cr).textContent, b = this;
      (navigator.clipboard ? navigator.clipboard.writeText(v) : Promise.reject()).then(function () { b.textContent = t('Copied ✓'); }, function () { b.textContent = t('Select & copy'); });
    });
  }
  var crs = $('#crs');
  if (crs) {
    if (PREVIEW) previewNote(crs);
    crs.addEventListener('submit', function (e) {
      e.preventDefault();
      var ref = crs.elements.ref.value.trim().toUpperCase(), out = $('.lk-result', crs), er = $('.err', crs), b = $('button[type=submit]', crs);
      er.textContent = ''; out.hidden = true;
      var wr = crs.elements.ref.closest('.f'), mr = /^CR-[A-F0-9]{12}$/.test(ref) ? '' : t('The code looks like CR-1A2B3C4D5E6F.');
      markField(wr, mr);
      if (showSummary(crs, mr ? [{ w: wr, msg: mr }] : [])) return;
      if (PREVIEW) { er.innerHTML = previewMsg(); return; }
      b.disabled = true; b.textContent = t('Checking…');
      rpc('ix27_report_status', { p_ref: ref }).then(function (j) {
        out.hidden = false;
        if (!j || !j.found) { out.className = 'lk-result no'; out.innerHTML = '<b>' + t('No report with this code.') + '</b>'; return; }
        out.className = 'lk-result ' + ({ 'Resolved': 'ok', 'Closed': 'ok', 'In review': 'wait' }[j.status] || 'rev');
        out.innerHTML = '<span class="lk-pill">' + esc(t(j.status)) + '</span><p>' + t('Received on') + ' ' + esc(j.submitted) + ' · ' + t('last update') + ' ' + esc(j.updated) + '</p>' +
          (j.reply ? '<p><b>' + t('Reply from the team:') + '</b> ' + esc(j.reply) + '</p>' : '<p>' + t('No reply yet. Check back with the same code.') + '</p>');
      }).catch(function () { er.textContent = t('Could not check right now. Please try again.'); })
        .then(function () { b.disabled = false; b.textContent = t('Check report'); });
    });
  }

  /* ---------- live registered counter ---------- */
  var countEls = $$('[data-live-count]');
  function showCount(n) {
    if (n < 100) return; // an empty-looking counter hurts more than no counter
    countEls.forEach(function (el) { el.hidden = false; countUp($('[data-count]', el), n); });
  }
  function bumpCount() { var el = $('[data-count]'); if (el && countEls[0] && !countEls[0].hidden) countEls.forEach(function (c) { var b = $('[data-count]', c); b.textContent = (+b.dataset.n || 0) + 1; b.dataset.n = (+b.dataset.n || 0) + 1; }); }
  cfg.then(function (c) { if (c && countEls.length) showCount(c.registered || 0); });

  /* ---------- register hero: state follows the admin switch (Settings > Registration) ---------- */
  var regState = $('[data-reg-state]'), regCta = $('[data-reg-cta]');
  if (regState) cfg.then(function (c) {
    var shut = !!(c && c.registration_open === false);
    regState.textContent = t(shut ? 'Registration · paused' : 'Registration · open now');
    if (shut && regCta) { regCta.textContent = t('Notify me when it reopens'); regCta.setAttribute('href', 'agenda.html#notify'); }
  });

  /* ---------- count-up numbers ---------- */
  function countUp(el, to) {
    if (!el) return; el.dataset.n = to;
    if (reduceMotion) { el.textContent = to; return; }
    var from = to > 1000 ? to - 40 : 0, t0 = performance.now(), d = 1100;
    (function step(t) {
      var k = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - k, 3);
      el.textContent = Math.round(from + (to - from) * e);
      if (k < 1) requestAnimationFrame(step);
    })(t0);
  }
  var ups = $$('[data-up]');
  if (ups.length && 'IntersectionObserver' in window) {
    var uo = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { countUp(e.target, +e.target.getAttribute('data-up')); uo.unobserve(e.target); } });
    }, { threshold: .6 });
    ups.forEach(function (u) { uo.observe(u); });
  }

  /* ---------- scroll progress ---------- */
  var prog = $('#progress');
  if (prog) {
    var ticking = false;
    window.addEventListener('scroll', function () {
      if (ticking) return; ticking = true;
      requestAnimationFrame(function () {
        var h = document.documentElement.scrollHeight - innerHeight;
        prog.style.transform = 'scaleX(' + (h > 0 ? scrollY / h : 0) + ')'; ticking = false;
      });
    }, { passive: true });
  }

  /* ---------- pointer effects (desktop only): card spotlight, tilt, magnetic buttons ---------- */
  if (!reduceMotion && matchMedia('(hover:hover) and (pointer:fine)').matches) {
    $$('.call, .lk, .soon, .edition, .member, .step').forEach(function (c) {
      c.addEventListener('pointermove', function (e) {
        var r = c.getBoundingClientRect();
        c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });
    $$('.tilt').forEach(function (c) {
      c.addEventListener('pointermove', function (e) {
        var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        c.style.transform = 'perspective(900px) rotateY(' + (x * 6) + 'deg) rotateX(' + (-y * 6) + 'deg)';
      });
      c.addEventListener('pointerleave', function () { c.style.transform = ''; });
    });
    $$('.magnet').forEach(function (b) {
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect();
        b.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * .18) + 'px,' + ((e.clientY - r.top - r.height / 2) * .3) + 'px)';
      });
      b.addEventListener('pointerleave', function () { b.style.transform = ''; });
    });
  }

  /* ---------- awards carousel: gentle auto-advance, pauses on touch/hover/off-screen ---------- */
  var aw = $('.awards');
  if (aw && !reduceMotion) {
    var paused = false, vis = false;
    ['pointerenter', 'touchstart', 'focusin'].forEach(function (ev) { aw.addEventListener(ev, function () { paused = true; }, { passive: true }); });
    aw.addEventListener('pointerleave', function () { paused = false; });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { vis = es[0].isIntersecting; }).observe(aw);
    setInterval(function () {
      if (paused || !vis || document.hidden) return;
      var card = aw.firstElementChild; if (!card) return;
      var step = card.getBoundingClientRect().width + 16;
      aw.scrollTo({ left: aw.scrollLeft + step >= aw.scrollWidth - aw.clientWidth - 4 ? 0 : aw.scrollLeft + step, behavior: 'smooth' });
    }, 3200);
  }

  /* ---------- confetti (tiny, no library) ---------- */
  function confetti(anchor) {
    if (reduceMotion) return;
    var cv = document.createElement('canvas'); cv.className = 'confetti'; document.body.appendChild(cv);
    var ctx = cv.getContext('2d'), W = cv.width = innerWidth, H = cv.height = innerHeight, r = anchor.getBoundingClientRect();
    var cols = ['#e3b04b', '#d9693f', '#4fd1c5', '#c2457a', '#eef2fb'], ps = [];
    for (var i = 0; i < 140; i++) ps.push({ x: r.left + r.width / 2, y: Math.min(H * .6, r.top + 80), vx: (Math.random() - .5) * 14, vy: -Math.random() * 14 - 4,
      s: 4 + Math.random() * 5, c: cols[i % cols.length], a: Math.random() * 6, va: (Math.random() - .5) * .3 });
    var t0 = performance.now();
    (function f(t) {
      ctx.clearRect(0, 0, W, H);
      ps.forEach(function (p) { p.vy += .38; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.a += p.va;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); ctx.restore(); });
      if (t - t0 < 2600) requestAnimationFrame(f); else cv.remove();
    })(t0);
  }

  /* old deep links from the first version: /#apply-speaker → speakers.html#apply */
  var m = location.hash.match(/^#apply-(speaker|workshop|partnership|volunteer)$/);
  if (m) location.replace({ speaker: 'speakers.html', workshop: 'workshops.html', partnership: 'partnerships.html', volunteer: 'join.html#volunteer' }[m[1]] + (m[1] === 'volunteer' ? '' : '#apply'));
})();
