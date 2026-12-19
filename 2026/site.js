/* IndabaX Egypt 2026 — public site data layer (no deps)
   The edition is over, so its program and team are a frozen snapshot in data/ (saved 2026-12-17 from the
   2026 project's public read-only data, internal fields left out): the archive no longer calls a database.
   All render targets are optional — each page only has the ones it needs. */
(function () {
  'use strict';
  var C = window.IX_CONFIG || {};

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function getJSON(path) {
    return fetch(path).then(function (r) {
      if (!r.ok) throw new Error(path + ' HTTP ' + r.status);
      return r.json();
    });
  }

  /* ---------- shared program and team data (one request each, cached) ---------- */
  var programPromise = null, teamPromise = null;
  function getProgram() {
    if (!programPromise) programPromise = getJSON('data/program.json');
    return programPromise;
  }
  function getTeam() {
    if (!teamPromise) teamPromise = getJSON('data/team.json').then(function (d) { return (d && d.members) || []; });
    return teamPromise;
  }

  // null-safe rank: unranked speakers sort last, but rank 0 (opening keynote) stays first
  function rankOf(s) { return (s && s.rank != null) ? s.rank : 999; }

  /* speaker tiers: the public grid is grouped under section headings rather than a flat
     ranked list. Each entry maps a speaker id to its tier and its order within that tier.
     Ids not listed here fall into the final tier, ordered by rank. */
  var TIER_ORDER = ['featured', 'distinguished', 'industry', 'researchers'];
  var TIER_LABELS = {
    featured: 'Featured Speaker',
    distinguished: 'Distinguished Speakers',
    industry: 'Industry & AI Leaders',
    researchers: 'Researchers & AI Practitioners'
  };
  var TIERS = {
    'spk-prof-mahmoud-abdel-aty': { tier: 'featured', order: 0 },
    'spk-samhaa-elbeltagy':       { tier: 'distinguished', order: 0 },
    'spk-samy-ghoniemy':          { tier: 'distinguished', order: 1 },
    'spk-dr-nermin-negied':       { tier: 'distinguished', order: 2 },
    'spk-dr-hazem-ali':           { tier: 'distinguished', order: 3 },
    'spk-asmaa-ahmed-e-osman':    { tier: 'industry', order: 0 },
    'spk-enas-mostafa':           { tier: 'industry', order: 1 },
    'spk-marwa-soudi':            { tier: 'industry', order: 2 },
    'spk-rokaya-hussain':         { tier: 'researchers', order: 0 },
    'spk-norhan-abd-el-ghany':    { tier: 'researchers', order: 1 },
    'spk-usama-makhlouf':         { tier: 'researchers', order: 2 },
    'spk-amin-rabea':             { tier: 'researchers', order: 3 },
    'spk-zulfiqar-fouad':         { tier: 'researchers', order: 4 }
  };
  function tierOf(s) { return (s && TIERS[s.id]) ? TIERS[s.id].tier : 'researchers'; }
  function tierOrderOf(s) { return (s && TIERS[s.id]) ? TIERS[s.id].order : 900 + rankOf(s); }

  function slotAssignedSpeakers(data) {
    var ids = {};
    (data.candidates || []).forEach(function (c) { ids[c.speaker_id] = true; });
    return (data.speakers || []).filter(function (s) { return ids[s.id]; });
  }

  /* speaker photos bundled in images/speakers/ (same map as the workspace);
     a photo_url set in the database always takes precedence */
  var SPEAKER_PHOTOS = { 'amr-awadallah': 'amr-awadallah.jpg', 'omar-maher': 'omar-maher.webp', 'mona-diab': 'mona-diab.jpg', 'aboul-ella-hassanien': 'aboul-ella-hassanien.jpg', 'mahmoud-abdel-aty': 'mahmoud-abdel-aty.jpg', 'maggie-mashaly': 'maggie-mashaly.jpg', 'nermin-kamal-negied': 'nermin-kamal-negied.jpg', 'haitham-s-hamza': 'haitham-s-hamza.jpg', 'mona-farouk': 'mona-farouk.jpg', 'laila-hussein-shoukry': 'laila-hussein-shoukry.jpg', 'hazem-ali': 'hazem-ali.jpg', 'mahmoud-khaled-abdelkader': 'mahmoud-khaled-abdelkader.jpg', 'hossam-eldin-mahmoud': 'hossam-eldin-mahmoud.jpg', 'youssef-bastawisy': 'youssef-bastawisy.jpg', 'osama-elzero': 'osama-elzero.jpg', 'asmaa-ahmed-e-osman': 'asmaa-ahmed-e-osman.jpg', 'ali-elshenawy': 'ali-elshenawy.jpg', 'ahmed-abdellatif': 'ahmed-abdellatif.jpg', 'muhammad-gawish': 'muhammad-gawish.jpg', 'mohamed-shawky': 'mohamed-shawky.jpg', 'ramy-ahmed': 'ramy-ahmed.jpg' };
  function spkSlug(name) {
    return String(name || '').toLowerCase().replace(/\b(dr|prof|professor|eng|mr|mrs|ms|miss)\.?\s+/g, '')
      .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  }
  function initialsHtml(name) {
    var initials = String(name || '?').split(/\s+/).map(function (w) { return w[0] || ''; })
      .join('').replace(/[^A-Za-z؀-ۿ]/g, '').slice(0, 2).toUpperCase() || '?';
    return '<div class="spk-initials" aria-hidden="true">' + esc(initials) + '</div>';
  }
  function avatar(s) {
    var src = s.photo_url || '';
    if (!src) { var f = SPEAKER_PHOTOS[spkSlug(s.name)]; if (f) src = 'images/speakers/' + f; }
    if (src) {
      return '<img class="spk-photo" src="' + esc(src) + '" alt="' + esc(s.name) + '" loading="lazy"' +
        ' onerror="if(this.nextElementSibling)this.parentNode.innerHTML=this.nextElementSibling.innerHTML;">' +
        '<template>' + initialsHtml(s.name) + '</template>';
    }
    return initialsHtml(s.name);
  }

  /* dead links to skip (bad data until cleaned in the workspace) */
  var BAD_LINKS = ['cs.cmu.edu/~mtd'];
  /* LinkedIn fallbacks for speakers whose database record lacks one
     (publicly verified profiles; a linkedin_url set in the DB takes precedence) */
  var FALLBACK_LINKEDIN = {
    'aboul-ella-hassanien': 'https://www.linkedin.com/in/aboul-ella-hassanien-48a9528',
    'mahmoud-abdel-aty': 'https://www.linkedin.com/in/m-abdelaty',
    'haitham-s-hamza': 'https://www.linkedin.com/in/hhamza/',
    'ramy-ahmed': 'https://eg.linkedin.com/in/ramyahm'
  };
  /* full social sets for speakers whose DB row lacks link fields (a matching
     platform URL in the DB always takes precedence — deduped by platform below) */
  var FALLBACK_LINKS = {
    'hazem-ali': [
      'https://linkedin.com/in/drhazemali',
      'https://x.com/drhazemx',
      'https://facebook.com/drhazemx',
      'https://github.com/drhazemali',
      'https://mvp.microsoft.com/en-US/MVP/profile/4865c7ae-cb5b-4eb5-b128-608b1f9a6ebc',
      'https://drhazemali.com/'
    ],
    'mahmoud-abdel-aty': [
      'https://www.linkedin.com/in/m-abdelaty',
      'https://scholar.google.com/citations?user=1m5qGCQAAAAJ&hl=en',
      'https://www.researchgate.net/profile/Mahmoud-Abdel-Aty',
      'https://research.com/u/mahmoud-abdel-aty'
    ]
  };
  /* pick the icon from the URL itself — a LinkedIn URL gets the LinkedIn icon
     no matter which field it came from; no generic arrow icon */
  function linkKind(url) {
    if (/linkedin\.com/i.test(url)) return ['linkedin', 'LinkedIn'];
    if (/\bx\.com\//i.test(url) || /twitter\.com/i.test(url)) return ['x', 'X'];
    if (/github\.com/i.test(url)) return ['github', 'GitHub'];
    if (/mvp\.microsoft\.com/i.test(url)) return ['mvp', 'Microsoft MVP'];
    if (/researchgate\.net/i.test(url)) return ['rg', 'ResearchGate'];
    if (/scholar\.google/i.test(url)) return ['scholar', 'Google Scholar'];
    if (/facebook\.com/i.test(url)) return ['facebook', 'Facebook'];
    return ['globe', 'Website'];
  }
  function normUrl(u) { return String(u).toLowerCase().replace(/^https?:\/\/(www\.)?/, '').replace(/\/+$/, ''); }
  // fixed icon order so every speaker's links line up the same way
  var LINK_ORDER = { linkedin: 1, x: 2, facebook: 3, github: 4, scholar: 5, rg: 6, mvp: 7, globe: 8 };
  function speakerLinks(s) {
    var fields = ['linkedin_url', 'website_url', 'scholar_url', 'portfolio_url', 'profile_url'];
    var urls = [];
    fields.forEach(function (f) { if (s[f]) urls.push(s[f]); });            // DB fields first (they win on dedup)
    var slug = spkSlug(s.name);
    (FALLBACK_LINKS[slug] || []).forEach(function (u) { urls.push(u); });    // per-speaker fallback set
    // legacy single-LinkedIn fallback when nothing carries a LinkedIn URL
    if (FALLBACK_LINKEDIN[slug] && !urls.some(function (u) { return /linkedin\.com/i.test(u); })) {
      urls.unshift(FALLBACK_LINKEDIN[slug]);
    }
    var seenUrl = {}, seenKind = {}, items = [];
    urls.forEach(function (url) {
      if (!url) return;
      var n = normUrl(url);
      if (seenUrl[n]) return;
      if (BAD_LINKS.some(function (b) { return n.indexOf(b) !== -1; })) return;
      var k = linkKind(url);
      if (seenKind[k[0]]) return; // one icon per platform (globe included) — keeps cards consistent
      seenUrl[n] = true; seenKind[k[0]] = true;
      items.push({ kind: k[0], html: '<a href="' + esc(url) + '" target="_blank" rel="noopener" title="' + k[1] + '"' +
        ' aria-label="' + k[1] + ' — ' + esc(s.name) + '">' + ICONS[k[0]] + '</a>' });
    });
    items.sort(function (a, b) { return (LINK_ORDER[a.kind] || 99) - (LINK_ORDER[b.kind] || 99); });
    var out = items.map(function (i) { return i.html; }).join('');
    return out ? '<div class="social-links-small spk-links">' + out + '</div>' : '';
  }

  function speakerCard(s, delay) {
    var focus = (s.focus || []).slice(0, 3).map(function (f) {
      return '<span class="focus-pill">' + esc(f) + '</span>';
    }).join('');
    return '<div class="speaker-card glass-panel fade-in" style="animation-delay:' + delay + 's;">' +
      '<div class="speaker-image">' + avatar(s) + '</div>' +
      '<div class="speaker-info"><h3>' + esc(s.name) + '</h3>' +
      '<p class="role">' + esc(s.title || '') + '</p>' +
      '<p class="company">' + esc(s.org || '') + '</p>' +
      (focus ? '<div class="focus-row">' + focus + '</div>' : '') +
      speakerLinks(s) +
      '</div></div>';
  }

  /* ---------- speakers (full grid + homepage preview) ---------- */
  function tbaCard(i) {
    var tracks = ['GenAI & LLMs', 'Arabic NLP', 'AI for Healthcare', 'AI for Finance', 'Responsible AI', 'MLOps & Engineering'];
    return '<div class="speaker-card glass-panel fade-in spk-tba" style="animation-delay:' + (i * 0.08) + 's;">' +
      '<div class="speaker-image"><div class="image-placeholder gradient-' + ((i % 3) + 1) + '"></div></div>' +
      '<div class="speaker-info"><h3>To be announced</h3>' +
      '<p class="role">' + tracks[i % tracks.length] + '</p>' +
      '<p class="company">Speaker reveal coming soon</p></div></div>';
  }
  function renderSpeakers() {
    var grid = document.getElementById('speakersGrid');
    var preview = document.getElementById('speakersPreview');
    if (!grid && !preview) return;
    if (!C.SHOW_SPEAKERS) {
      // hidden until confirmed - teaser cards only, no real names in the DOM
      var i, hdr = document.querySelector('#speakers .section-header p');
      if (hdr) hdr.innerHTML = 'A strong slate of global AI leaders, Egyptian academics and founders is being finalized.<br><em>Speaker announcements are coming soon - follow our LinkedIn for the reveal.</em>';
      if (grid) {
        var cards = '';
        for (i = 0; i < 6; i++) cards += tbaCard(i);
        grid.innerHTML = cards;
        var count = document.getElementById('speakerCount');
        if (count) count.textContent = '20';
      }
      if (preview) {
        var pcards = '';
        for (i = 0; i < 3; i++) pcards += tbaCard(i);
        preview.innerHTML = pcards;
      }
      revealNew();
      return;
    }
    getProgram().then(function (data) {
      // reveal-filtered server-side: public only receives speakers whose reveal_at has passed
      var list = (data.speakers || []).slice();
      list.sort(function (a, b) { return rankOf(a) - rankOf(b); });
      if (grid) {
        // one continuous grid, ordered by tier priority then within-tier order (no visible headers)
        var tierRank = {};
        TIER_ORDER.forEach(function (t, i) { tierRank[t] = i; });
        list.sort(function (a, b) {
          var d = tierRank[tierOf(a)] - tierRank[tierOf(b)];
          return d !== 0 ? d : (tierOrderOf(a) - tierOrderOf(b));
        });
        grid.innerHTML = list.map(function (s, i) { return speakerCard(s, Math.min(i * 0.05, 0.5)); }).join('') ||
          '<p class="text-center">Speakers will be announced soon.</p>';
        var count = document.getElementById('speakerCount');
        if (count) count.textContent = list.length;
      }
      if (preview) {
        preview.innerHTML = list.slice(0, 3).map(function (s, i) { return speakerCard(s, i * 0.1); }).join('');
      }
      revealNew();
    }).catch(function () {
      var msg = '<p class="text-center">Speaker lineup will be announced soon.</p>';
      if (grid) grid.innerHTML = msg;
      if (preview) preview.innerHTML = msg;
    });
  }

  /* ---------- homepage "Confirmed Speakers" reveal (automatic drip) ----------
     Every confirmed speaker is a card here; names drip in as their server-side
     reveal_at date passes (get_program_data only returns already-revealed rows for
     the public view code, so unreleased names never reach the browser). The opening
     keynote sits on top; everyone else fills a centered grid below in reveal order. */
  function renderConfirmed() {
    var wrap = document.getElementById('confirmedDynamic');
    if (!wrap) return;
    getProgram().then(function (data) {
      var list = (data.speakers || []).slice();
      // same tier ordering as the Speakers page: featured first, then distinguished,
      // industry, researchers — within each tier by its defined order.
      var tierRank = {};
      TIER_ORDER.forEach(function (t, i) { tierRank[t] = i; });
      list.sort(function (a, b) {
        var d = tierRank[tierOf(a)] - tierRank[tierOf(b)];
        return d !== 0 ? d : (tierOrderOf(a) - tierOrderOf(b));
      });
      function card(s) {
        var role = (s.rank === 0) ? '<p class="conf-role">Opening Keynote</p>' : '';
        return '<div class="conf-named">' +
          '<div class="avs">' + avatar(s) + '</div>' +
          '<h4>' + esc(s.name) + '</h4>' +
          (s.title ? '<p class="talk">' + esc(s.title) + '</p>' : '') +
          role +
          speakerLinks(s) +
          '</div>';
      }
      // opening keynote (Abdel-Aty) is always on top; everyone else fills a centered
      // grid below it in tier order.
      var opening = list.filter(function (s) { return s.rank === 0; });
      var rest = list.filter(function (s) { return s.rank !== 0; });
      var html = opening.map(card).join('');
      if (rest.length) html += '<div class="conf-grid">' + rest.map(card).join('') + '</div>';
      wrap.innerHTML = html;
      revealNew();
    }).catch(function () { /* on error the static hero alone remains — no crash */ });
  }

  /* ---------- schedule: full three-day agenda ---------- */
  var AGENDA = [
    { day: 'Day 1', date: 'Sunday 16 August 2026', items: [
      ['09:00', 'Doors, registration & welcome coffee', 'Networking · sponsor area · badges ready'],
      ['10:00', 'Opening ceremony — Mahmoud Abdelkader', 'Main stage · plenary'],
      ['10:20', 'Opening Keynote — Prof. Mahmoud Abdel-Aty', 'Main stage · plenary'],
      ['11:00', 'Orientation & coffee break', 'Organizing committee · main stage · plenary'],
      ['11:20', 'Dr. Hazem Ali — Why Models Die in Production', 'Main stage · plenary'],
      ['12:40', 'Coffee break', ''],
      ['13:00', 'Startups: From Idea to First Customer — Eng. Norhan Abd El Ghany', 'Main stage'],
      ['13:30', 'Student & community talks, and student projects showcase', 'Main stage'],
      ['14:30', 'Prayer & lunch break', 'Career Fair — recruiter tables open'],
      ['15:00', 'Eng. Enas Mostafa — AI for Healthcare in Clinical Practice', 'Main stage'],
      ['16:00', 'Dr. Asmaa Osman — Computer Vision Systems in Production', 'Hall C — Eng. Zulfiqar Fouad: AI in the Financial Sector']
    ]},
    { day: 'Day 2', date: 'Monday 17 August 2026', items: [
      ['09:00', 'Doors, registration & welcome coffee', ''],
      ['10:30', 'Opening Keynote — Prof. Samhaa El-Beltagy', 'Main stage · plenary · Founding Dean, Newgiza · CAIO, Nawy'],
      ['11:30', 'Prof. Samy Ghoniemy — AI, Quantum & the National AI Strategy', 'Main stage'],
      ['12:30', 'Student projects showcase & coffee break', 'Talken Hand · A Robot Car Project (Arduino) · ODIN EYE AI'],
      ['13:00', 'Dr. Marwa Soudi — Trustworthy & Responsible AI', 'Main stage · plenary'],
      ['14:00', 'Dr. Nermin Negied — From AI Consumers to AI Creators: Building Africa’s AI Sovereignty', 'Hall A — Applied ML Case Studies (Eng. Rokaya Hussain)'],
      ['15:00', 'Dr. Hazem Ali — Main-stage talk', 'Hall C — Eng. Usama Makhlouf & Eng. Amin Rabea: Neural Networks, Beyond the Black Box'],
      ['16:00', 'Lunch break', ''],
      ['16:30', 'Community & Entertainment evening', 'Networking, music & social']
    ]},
    { day: 'Day 3', date: 'Tuesday 18 August 2026', items: [
      ['10:00', 'Review of the remaining student projects', 'Main stage · plenary'],
      ['12:00', 'Awards ceremony, group photo & closing', 'Main stage · plenary']
    ]}
  ];
  // Each item only carries a start time; its "end" is the next item's start
  // (last item of a day runs an assumed 60 min, since there's nothing after
  // it to bound it). Parsed once per render against the current wall clock,
  // in Cairo time to match how the agenda times are written.
  var MONTH_NAMES = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
  function parseAgendaTimestamp(dateStr, hhmm) {
    // dateStr looks like 'Sunday 16 August 2026'. Pull day/month/year out
    // directly and build the UTC instant by hand — the Date string
    // constructor silently mis-parses this combination of weekday name +
    // explicit offset (it fell back a full day in testing), so it isn't
    // safe to hand it a composed string here.
    var m = dateStr.match(/(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/);
    var day = Number(m[1]);
    var month = MONTH_NAMES.indexOf(m[2].toLowerCase());
    var year = Number(m[3]);
    var parts = hhmm.split(':');
    // Cairo runs UTC+3 year-round (no DST), so the offset is fixed.
    return new Date(Date.UTC(year, month, day, Number(parts[0]) - 3, Number(parts[1]), 0, 0));
  }
  function scheduleStatus(day, itemIndex, now) {
    var start = parseAgendaTimestamp(day.date, day.items[itemIndex][0]);
    var next = day.items[itemIndex + 1];
    var end = next ? parseAgendaTimestamp(day.date, next[0]) : new Date(start.getTime() + 60 * 60000);
    if (now < start) return 'upcoming';
    if (now >= end) return 'past';
    return 'live';
  }
  function renderSchedule() {
    var el = document.getElementById('scheduleTimeline');
    if (!el) return;
    if (!C.SHOW_SCHEDULE) {
      // agenda withheld while the program is being finalized - no session data in the DOM
      var shdr = document.querySelector('#schedule .section-header p');
      if (shdr) shdr.innerHTML = '<strong>16&ndash;18 August 2026</strong> &middot; three days of keynotes, hands-on workshops and research talks.';
      el.innerHTML = '<div class="glass-panel" style="text-align:center;padding:2.4rem 1.4rem;max-width:640px;margin:0 auto">' +
        '<h3 style="margin-bottom:.6rem">Full program coming soon</h3>' +
        '<p style="color:#9aa4b2;margin-bottom:1.2rem">The detailed three-day agenda is being finalized with our confirmed speakers and will be published here before the event.</p>' +
        '<a class="btn btn-primary" href="index.html#register">Register Now</a></div>';
      revealNew();
      return;
    }
    var now = new Date();
    el.innerHTML = AGENDA.map(function (d) {
      return '<div class="timeline-day"><div class="day-header glass-panel">' +
        '<h3>' + d.day + '</h3><span class="date">' + d.date + '</span></div>' +
        '<div class="timeline-items">' +
        d.items.map(function (it, i) {
          var status = scheduleStatus(d, i, now);
          var cls = 'timeline-item glass-panel fade-in' + (status === 'live' ? ' is-live' : status === 'past' ? ' is-past' : '');
          var liveTag = status === 'live' ? ' <span class="live-badge">Live now</span>' : '';
          // Only linked when the speaker has actually given permission to
          // share their slides — no placeholder for everyone else.
          var notesUrl = it[3];
          var notesTag = (status === 'past' && notesUrl)
            ? ' <span class="notes-soon">Notes <a href="' + esc(notesUrl) + '" target="_blank" rel="noopener" title="Download session notes (PDF)">available</a></span>'
            : '';
          return '<div class="' + cls + '">' +
            '<div class="time">' + it[0] + '</div>' +
            '<div class="content"><h4>' + it[1] + liveTag + notesTag + '</h4>' +
            (it[2] ? '<p>' + it[2] + '</p>' : '') + '</div></div>';
        }).join('') +
        '</div></div>';
    }).join('');
    revealNew();
  }

  /* ---------- team (from the snapshot in data/team.json) ---------- */
  function teamCard(m, i) {
    var links = '';
    if (m.linkedin_url) links += '<a href="' + esc(m.linkedin_url) + '" target="_blank" rel="noopener" title="LinkedIn" aria-label="LinkedIn profile of ' + esc(m.name) + '">' + ICONS.linkedin + '</a>';
    if (m.website_url) links += '<a href="' + esc(m.website_url) + '" target="_blank" rel="noopener" title="Website" aria-label="Website of ' + esc(m.name) + '">' + ICONS.globe + '</a>';
    return '<div class="team-card glass-panel fade-in" style="animation-delay:' + Math.min(i * 0.06, 0.6) + 's;">' +
      '<div class="team-image">' +
      (m.photo_url ? '<img src="' + esc(m.photo_url) + '" alt="' + esc(m.name) + '" class="member-photo" loading="lazy">'
        : '<div class="spk-initials">' + esc((m.name || '?')[0]) + '</div>') +
      '</div><div class="team-info"><h3>' + esc(m.name) + '</h3>' +
      '<p class="role">' + esc(m.role || '') + '</p>' +
      '<p class="bio">' + esc(m.bio || '') + '</p>' +
      (links ? '<div class="social-links-small">' + links + '</div>' : '') +
      '</div></div>';
  }
  function renderTeam() {
    var el = document.getElementById('teamGrid');
    if (!el) return;
    getTeam().then(function (list) {
      el.innerHTML = (list || []).map(teamCard).join('') || '<p class="text-center">Team roster coming soon.</p>';
      revealNew();
    }).catch(function () {
      el.innerHTML = '<p class="text-center">Team roster coming soon.</p>';
    });
  }
  /* homepage preview: a fixed handful of core organizers, shown in this order;
     the rest live on team.html behind "Meet the full team" */
  var HOME_TEAM = ['Mahmoud Khaled', 'Kareem Waly', 'Asmaa Moawwad', 'Nourhan', 'Obaida'];
  function renderTeamPreview() {
    var el = document.getElementById('teamPreview');
    if (!el) return;
    getTeam().then(function (list) {
      list = list || [];
      var picked = [];
      HOME_TEAM.forEach(function (key) {
        var m = list.filter(function (x) { return (x.name || '').indexOf(key) !== -1; })[0];
        if (m) picked.push(m);
      });
      if (picked.length) { el.innerHTML = picked.map(teamCard).join(''); revealNew(); }
    }).catch(function () {});
  }

  /* re-observe fade-ins added after initial script.js pass */
  function revealNew() {
    document.querySelectorAll('.fade-in:not(.visible)').forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight) el.classList.add('visible');
    });
    if (window.__ixObserver) {
      document.querySelectorAll('.fade-in').forEach(function (el) { window.__ixObserver.observe(el); });
    }
  }

  /* inline SVG icons (Font Awesome is not loaded on this site) */
  var ICONS = {
    linkedin: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.32 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.79M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z"/></svg>',
    facebook: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M13.5 21.9v-8.4h2.8l.4-3.3h-3.2V8.1c0-1 .3-1.6 1.6-1.6h1.7V3.6c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.4H7.3v3.3h2.8v8.4h3.4z"/></svg>',
    globe: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm7.93 9h-3.02a15.7 15.7 0 0 0-1.1-5.02A8.02 8.02 0 0 1 19.93 11zM12 4.04c.83 1.2 1.64 3.08 1.9 6.96h-3.8c.26-3.88 1.07-5.76 1.9-6.96zM4.07 13h3.02c.14 1.87.5 3.58 1.1 5.02A8.02 8.02 0 0 1 4.07 13zm3.02-2H4.07a8.02 8.02 0 0 1 4.12-5.02A15.7 15.7 0 0 0 7.09 11zM12 19.96c-.83-1.2-1.64-3.08-1.9-6.96h3.8c-.26 3.88-1.07 5.76-1.9 6.96zm3.81-1.94c.6-1.44.96-3.15 1.1-5.02h3.02a8.02 8.02 0 0 1-4.12 5.02z"/></svg>',
    scholar: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M12 3 1 9l4 2.18v6L12 21l7-3.82v-6l2-1.09V17h2V9L12 3zm6.82 6L12 12.72 5.18 9 12 5.28 18.82 9zM17 15.99l-5 2.73-5-2.73v-3.72L12 15l5-2.73v3.72z"/></svg>',
    x: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>',
    github: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M12 .5C5.37.5 0 5.78 0 12.29c0 5.2 3.44 9.6 8.21 11.16.6.11.82-.25.82-.56v-2.2c-3.34.71-4.04-1.58-4.04-1.58-.55-1.36-1.34-1.72-1.34-1.72-1.09-.73.08-.72.08-.72 1.2.08 1.84 1.22 1.84 1.22 1.07 1.8 2.81 1.28 3.5.98.11-.76.42-1.28.76-1.57-2.67-.3-5.47-1.31-5.47-5.83 0-1.29.47-2.34 1.23-3.17-.12-.3-.53-1.52.12-3.16 0 0 1.01-.32 3.3 1.21a11.5 11.5 0 0 1 6 0c2.29-1.53 3.3-1.21 3.3-1.21.65 1.64.24 2.86.12 3.16.77.83 1.23 1.88 1.23 3.17 0 4.53-2.81 5.53-5.49 5.82.43.37.81 1.1.81 2.22v3.29c0 .32.21.68.83.56C20.56 21.88 24 17.48 24 12.29 24 5.78 18.63.5 12 .5z"/></svg>',
    mvp: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M11.4 11.4H3V3h8.4v8.4zM21 11.4h-8.4V3H21v8.4zM11.4 21H3v-8.4h8.4V21zM21 21h-8.4v-8.4H21V21z"/></svg>',
    rg: '<b style="font-size:.72rem;font-weight:800;letter-spacing:.02em">RG</b>'
  };
  // swap any legacy <i class="fab fa-..."> for the SVGs (footer)
  function fixIcons() {
    document.querySelectorAll('i.fab, i.fas').forEach(function (i) {
      var k = /linkedin/.test(i.className) ? 'linkedin' : /facebook/.test(i.className) ? 'facebook' : 'globe';
      var span = document.createElement('span');
      span.innerHTML = ICONS[k];
      i.replaceWith(span.firstChild);
    });
  }

  /* ---------- mobile bottom tab bar (app-like navigation, ported from the workspace) ---------- */
  function buildTabbar() {
    var ic = function (p) {
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg>';
    };
    var tabs = [
      ['index.html', 'Home', ic('<path d="M3 9.5 12 3l9 6.5"/><path d="M5 10v10h14V10"/><path d="M9 20v-6h6v6"/>')],
      ['about.html', 'About', ic('<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>')],
      ['speakers.html', 'Speakers', ic('<path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><path d="M12 19v4"/>')],
      ['schedule.html', 'Schedule', ic('<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>')],
      ['team.html', 'Team', ic('<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>')],
      ['index.html#awards', 'Awards', ic('<circle cx="12" cy="8" r="6"/><path d="M9 14 6 21l6-3 6 3-3-7"/>')]
    ];
    var page = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
    if (page === '' || page === 'indaba-x-egypt') page = 'index.html';
    var html = tabs.map(function (t) {
      var active = t[0].split('#')[0] === page && t[0].indexOf('#') === -1;
      return '<a href="' + t[0] + '"' + (active ? ' class="active" aria-current="page"' : '') +
        ' aria-label="' + t[1] + '">' + t[2] + '<span>' + t[1] + '</span></a>';
    }).join('');
    var nav = document.createElement('nav');
    nav.className = 'mobile-tabbar';
    nav.setAttribute('aria-label', 'Sections');
    nav.innerHTML = html;
    document.body.appendChild(nav);
  }

  /* participate-section form buttons: enabled when the Google Form URL is configured */
  function wireForms() {
    var f = (C.FORMS || {});
    [['formWorkshopBtn', f.workshop], ['formPosterBtn', f.poster], ['formSponsorBtn', f.sponsor]].forEach(function (p) {
      var el = document.getElementById(p[0]);
      if (!el) return;
      if (p[1] && /^https?:\/\//i.test(p[1])) { el.href = p[1]; }
      else {
        el.classList.add('btn-disabled');
        el.removeAttribute('href');
        el.setAttribute('aria-disabled', 'true');
        el.textContent = 'Opening soon';
      }
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    fixIcons();
    buildTabbar();
    wireForms();
    renderConfirmed();
    renderSpeakers();
    renderSchedule();
    if (document.getElementById('scheduleTimeline')) setInterval(renderSchedule, 60000);
    renderTeam();
    renderTeamPreview();
  });
})();
