/* home-core.js — the home page's chrome, and nothing else.
   ---------------------------------------------------------------------------
   This file replaced two scripts that existed to mount tools *inside* the home
   page (home-app.js, 195 KB, and home-features.js, 42 KB, loaded on demand).
   Between them they built a virtualised grid of 1,205 live tools: warming,
   parking, memory budgets, scroll-anchor holding, a mount window and a
   standalone modal. It worked, and it was the source of every "the card is
   half-drawn", "nothing happened when I clicked" and "this page eats my
   phone's memory" report the site had.

   The decision (2026-09-21): the home page does not run tools. It lists them,
   and a tool opens on its own page with its own document. That made ~235 KB of
   script, a background catalogue fetch and the whole live-window apparatus
   unnecessary.

   What is left is genuinely page chrome:
     - theme + accent colours, remembered between visits
     - the sticky command bar showing on scroll
     - the search box handing its query to the list engine (explore.js)
     - the contributions panel's close button and its sponsor details toggle
     - popover accessibility sync + a fallback for browsers without popovers
     - deep links (?card=, #card=) forwarded to the tool's own page, so every
       link ever shared still lands somewhere real
     - the manifest's installed-app entries (?toolbox=open, ?action=search,
       the share target) doing what they promised
     - service worker registration (offline first-visit caching)
   The list itself — filtering, sorting, facets, rows, the toolbox — lives in
   explore.js and toolbox.js, which every list page shares.
*/
(function () {
  'use strict';

  // The page's asset version. scripts/check-critical-css.py compares this with
  // index.html's ?v= and sw.js's CACHE_VERSION: a page must never run against
  // another deploy's script, and the service worker's precache list carries the
  // same number.
  const APP_VERSION = 53;

  // Three blacks, no hue: the page is black, gold and #555555, and a background
  // theme only decides how far toward grey the canvas is allowed to drift.
  // Saved names from before 2026-10-20 fall back to midnight (THEMES[name] ||
  // THEMES['default'], below), so an old localStorage value is harmless.
  var THEMES = {
    'default': { bg1: '#04070a', bg2: '#0b1219' },
    'midnight': { bg1: '#04070a', bg2: '#0b1219' },
    'graphite': { bg1: '#0a0a0a', bg2: '#2a2a2a' },
    'void': { bg1: '#000000', bg2: '#0c0c0c' }
  };

  function notify(msg) {
    if (window.mpToolbox && window.mpToolbox.toast) window.mpToolbox.toast(msg);
  }

  // The chips and the search box are two faces of the same query. Whichever
  // one changed last owns the pressed state: a chip press highlights that one
  // chip, and typing anything that is not exactly a chip's query clears them
  // all, so the highlight never claims the list shows something it does not.
  function updateChipStates(value) {
    document.querySelectorAll('.popular-chip').forEach(function (chip) {
      var on = !!value && chip.getAttribute('data-query') === value;
      chip.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  /* ------------------------------------------------- themes and accent ---- */
  function withTransition(fn) {
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (document.startViewTransition && !reduced) {
      try { document.startViewTransition(fn); return; } catch (e) {}
    }
    fn();
  }

  function applyTheme(name) {
    var theme = THEMES[name] || THEMES['default'];
    document.body.style.background = 'linear-gradient(135deg, ' + theme.bg1 + ', ' + theme.bg2 + ')';
    try { localStorage.setItem('theme', name); } catch (e) {}
  }

  function hueOf(hex) {
    try {
      var r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
      var max = Math.max(r, g, b), min = Math.min(r, g, b), h = 0;
      if (max !== min) {
        var d = max - min;
        if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
        else if (max === g) h = (b - r) / d + 2;
        else h = (r - g) / d + 4;
        h *= 60;
      }
      return h;
    } catch (e) { return 51; }
  }

  function setupTheme() {
    var savedAccent = '#ffd700';
    var savedTheme = 'default';
    try {
      savedAccent = localStorage.getItem('accent') || savedAccent;
      savedTheme = localStorage.getItem('theme') || savedTheme;
    } catch (e) {}
    // localStorage is user-writable: a tampered value must fall back to the
    // default, not break the accent site-wide (or feed hueOf() a NaN).
    if (!/^#[0-9a-fA-F]{6}$/.test(savedAccent)) savedAccent = '#ffd700';
    document.documentElement.style.setProperty('--accent', savedAccent);
    document.documentElement.style.setProperty('--accent-hue', String(hueOf(savedAccent)));
    applyTheme(savedTheme);

    document.querySelectorAll('.palette-color').forEach(function (btn) {
      var isActive = btn.dataset.accent === savedAccent;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-pressed', String(isActive));
      btn.addEventListener('click', function () {
        var color = btn.dataset.accent;
        withTransition(function () {
          document.querySelectorAll('.palette-color').forEach(function (b) { b.classList.remove('active'); b.setAttribute('aria-pressed', 'false'); });
          btn.classList.add('active');
          btn.setAttribute('aria-pressed', 'true');
          document.documentElement.style.setProperty('--accent', color);
          document.documentElement.style.setProperty('--accent-hue', String(hueOf(color)));
          try { localStorage.setItem('accent', color); } catch (e) {}
        });
        notify('Accent colour changed');
      });
    });

    document.querySelectorAll('.theme-btn').forEach(function (btn) {
      var isActive = btn.dataset.theme === savedTheme;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-pressed', String(isActive));
      btn.addEventListener('click', function () {
        var name = btn.dataset.theme;
        withTransition(function () {
          document.querySelectorAll('.theme-btn').forEach(function (b) { b.classList.remove('active'); b.setAttribute('aria-pressed', 'false'); });
          btn.classList.add('active');
          btn.setAttribute('aria-pressed', 'true');
          applyTheme(name);
        });
        notify('Theme: ' + name.replace('deep-', '').replace('-', ' '));
      });
    });
  }

  /* ------------------------------------------------------ sticky command bar */
  // The bar used to appear after a hard 220 px, which was wrong the moment the
  // hero grew or shrank. It now appears when the hero search itself has left
  // the viewport, and it publishes its real height so the list toolbar does
  // not sit underneath it. The search position is measured on load and resize
  // only — never on the scroll path.
  function setupStickyBar() {
    var bar = document.getElementById('stickyCommandBar');
    if (!bar) return;
    var limit = 220;
    var shown = null;
    // The bar is always laid out (it hides with opacity/visibility, not
    // display), so its height is measured with the search position — on load
    // and resize — and never read on the scroll path, where reading
    // offsetHeight straight after toggling a class forced a synchronous layout.
    var barH = 0;
    var published = '';
    function measureLimit() {
      var search = document.getElementById('tool-search');
      if (!search) return;
      var r = search.getBoundingClientRect();
      if (r.height < 8) return;
      limit = Math.max(0, Math.round(window.scrollY + r.bottom - 8));
    }
    /* The bar's height is a fact about the viewport, not about the scroll
       position: it is published once per change (load, resize, fonts) as
       `--xp-bar-h`, and the stylesheet decides whether to park the list
       toolbar under it from a class on <html>. The old code wrote two custom
       properties on <html> on every show/hide. Custom properties inherit, so
       one write invalidated style for the whole document — measured at ~40 ms
       per toggle on a throttled phone, i.e. a dropped frame every time the
       visitor scrolled past the hero. A class toggle is a selector-invalidation
       change: only the toolbar that matches `html.xp-bar-shown .xp-bar` is
       restyled. */
    function publishOffset() {
      var next = Math.round(barH || 56) + 'px';
      if (next === published) return;
      published = next;
      document.documentElement.style.setProperty('--xp-bar-h', next);
    }
    function onScroll() {
      var show = window.scrollY > limit;
      if (show === shown) return;
      shown = show;
      bar.classList.toggle('visible', show);
      bar.setAttribute('aria-hidden', String(!show));
      document.documentElement.classList.toggle('xp-bar-shown', show);
    }
    function relayout() {
      barH = bar.offsetHeight || barH;
      measureLimit();
      publishOffset();
      shown = null;
      onScroll();
    }
    // In-page jumps happen before the bar is visible, so the browser's own
    // scroll-margin (which reads --xp-sticky-h, still 0) lands the heading
    // under the bar that then appears. Offset by the bar's real height.
    function jumpTo(id, smooth) {
      var target = document.getElementById(id);
      if (!target) return;
      var reserve = barH || bar.offsetHeight || 64;
      var top = target.getBoundingClientRect().top + window.scrollY - reserve - 10;
      var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: Math.max(0, top), behavior: (smooth && !reduced) ? 'smooth' : 'auto' });
    }
    document.addEventListener('click', function (e) {
      // Someone else already handled it (toolbox.js opens the panel for
      // a[href="#toolbox"]), or the visitor wants a new tab/window.
      if (e.defaultPrevented || e.button > 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a) return;
      var id = (a.getAttribute('href') || '').slice(1);
      try { id = decodeURIComponent(id); } catch (err0) {}
      var target = id && document.getElementById(id);
      // Popovers live in the top layer: there is nothing to scroll to, and
      // "jumping" to one scrolled the page under the open panel.
      if (!id || !target || target.hasAttribute('popover')) return;
      e.preventDefault();
      jumpTo(id, true);
      try { history.pushState(null, '', '#' + id); } catch (err) {}
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      try { target.focus({ preventScroll: true }); } catch (err2) { try { target.focus(); } catch (err3) {} }
    });
    // First measurement in the next frame, not mid-script: reading the
    // search box's rect during the deferred-script pass forced a full layout
    // of the page before first paint (~160 ms on a throttled phone profile).
    // Coalesce resize/load/font notifications into one frame.
    var relayoutQueued = false;
    function queueRelayout() {
      if (relayoutQueued) return;
      relayoutQueued = true;
      requestAnimationFrame(function () {
        relayoutQueued = false;
        relayout();
      });
    }
    // limit starts at 220, so a visitor who scrolls in that frame still gets
    // sensible behaviour; load and fonts.ready re-measure below.
    queueRelayout();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', queueRelayout, { passive: true });
    window.addEventListener('load', queueRelayout);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(queueRelayout);
    // The first onScroll() rides inside relayout()'s frame. Calling it here,
    // synchronously in the deferred-script pass, made the first class toggle
    // land before the browser had styled anything: the recalc it forced then
    // included the whole document (measured at 190 ms in a throttled load
    // profile, attributed to this function). One frame later is before the
    // first paint and costs a fraction of that.
    if (location.hash.length > 1) {
      window.addEventListener('load', function () { jumpTo(location.hash.slice(1), false); });
    }
  }

  /* ---------------------------------------------------------------- search */
  // The hero box and the sticky box are the same search. explore.js owns the
  // results; this hands over the keystrokes and, on a page without the engine,
  // forwards to the full index rather than appearing to filter nothing.
  function setupSearch() {
    var boxes = ['tool-search', 'stickySearchInput'].map(function (id) { return document.getElementById(id); }).filter(Boolean);
    var clearBtn = document.getElementById('mainSearchClear');
    if (!boxes.length) return;

    // Typing filters quietly: scrolling the page to the list on every keystroke
    // yanks the hero box out from under the visitor mid-word. Only an explicit
    // Enter (or a prefilled/shared query) scrolls to the results.
    var status = document.getElementById('heroSearchStatus');
    function listReady() {
      return !!(window.mpExplore && (typeof window.mpExplore.ready !== 'function' || window.mpExplore.ready()));
    }
    function directory(value) {
      location.href = 'tools.html' + (value ? '?q=' + encodeURIComponent(value) : '');
    }
    function report(value) {
      if (!status) return;
      if (!value) { status.textContent = ''; return; }
      if (!window.mpExplore) return;
      // A query that parses ("20% of 340", "180cm 75kg") becomes a link to the
      // tool with the visitor's numbers in it — see the SOLVE MATCHER block
      // below. It wins the status line because it is strictly more useful than
      // a match count: same catalogue, the values already in place.
      var hit = solveFor(value);
      if (hit) { solveShow(hit); return; }
      // Only report failure when the catalogue actually failed: solveLoad()
      // (intents.json) settles well before the full catalogue on a cold or
      // throttled visit, and calling report() then used to flash "The list
      // could not load here" while the list was merely still arriving.
      if (!listReady()) {
        if (window.mpExplore.failed && window.mpExplore.failed()) {
          status.textContent = 'The list could not load here — press Enter to search the full directory';
        } else {
          if (typeof window.mpExplore.warm === 'function') window.mpExplore.warm();
          status.textContent = 'Loading the tool list…';
        }
        return;
      }
      var n = window.mpExplore.rows().length;
      status.textContent = n
        ? (n === 1 ? '1 match — Enter to open it' : n + ' matches — Enter to see them')
        : 'No matches — try a shorter word';
    }
    /* ===== SOLVE MATCHER ===== */
    // Pure: a query and the generated intents (intents.json) in, a tool.html
    // URL or null out. Deliberately free of DOM so scripts/tests/intents.test.js
    // can slice this block out and drive it directly, the way tool-shell.test.js
    // drives tool.html's functions. Every field id and every `run` in the data
    // is validated against its card by scripts/build-intents.js at build time.
    var solve = { intents: null, loading: false, failed: false };
    var SOLVE_QUERY_MAX = 120;
    var SOLVE_URL_MAX = 1800;

    function solveFieldValue(raw, map, group) {
      if (raw === undefined) return undefined;      // an optional part of the sentence
      var value = String(raw);
      if (map && map[group]) {
        var mapped = map[group][value.toLowerCase()];
        if (mapped === undefined) return null;      // a keyword this tool does not accept
        return mapped;
      }
      return value;
    }

    function solveFor(query) {
      if (!solve.intents || !solve.intents.length) return null;
      var q = String(query == null ? '' : query).trim();
      if (!q || q.length > SOLVE_QUERY_MAX) return null;
      for (var i = 0; i < solve.intents.length; i += 1) {
        var intent = solve.intents[i];
        var m;
        try { m = new RegExp(intent.pattern, 'i').exec(q); } catch (e) { continue; }
        if (!m) continue;
        var pairs = [];
        var broken = false;
        var fills = intent.fills || {};
        for (var id in fills) {
          if (!Object.prototype.hasOwnProperty.call(fills, id)) continue;
          var spec = String(fills[id]);
          var optional = spec.charAt(spec.length - 1) === '?';
          if (optional) spec = spec.slice(0, -1);
          var parts = spec.split(/\$(\d)/);          // literal, group, literal, …
          var value = '';
          var unresolved = false;
          for (var p = 0; p < parts.length; p += 1) {
            if (p % 2 === 0) { value += parts[p]; continue; }
            var resolved = solveFieldValue(m[Number(parts[p])], intent.map, parts[p]);
            if (resolved === undefined) { unresolved = true; break; }
            if (resolved === null) { broken = true; break; }
            value += resolved;
          }
          if (broken) break;
          if (unresolved) { if (optional) continue; broken = true; break; }
          pairs.push(encodeURIComponent(id) + '=' + encodeURIComponent(value));
        }
        if (broken || !pairs.length) continue;
        var url = 'tool.html?card=' + encodeURIComponent(intent.card) + '&' + pairs.join('&');
        if (intent.run) url += '&run=1';
        if (url.length > SOLVE_URL_MAX || pairs.length > 40) return null;
        return { url: url, title: intent.title || intent.card };
      }
      return null;
    }
    /* ===== /SOLVE MATCHER ===== */

    function solveLoad() {
      if (solve.intents || solve.loading || solve.failed || typeof fetch !== 'function') return;
      solve.loading = true;
      fetch('intents.json', { credentials: 'same-origin' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (data) {
          // Array.isArray, not instanceof: a Response parsed by another realm (a
          // service worker, a polyfill, a test harness) makes arrays that fail
          // an instanceof check while being perfectly good arrays.
          solve.intents = data && Array.isArray(data.intents) ? data.intents : [];
        })
        .catch(function () { solve.failed = true; })
        .then(function () {
          solve.loading = false;
          // Typed while this was in flight? Say what the box says now.
          if (status && boxes[0] && boxes[0].value.trim()) report(boxes[0].value);
        });
    }

    function solveShow(hit) {
      status.textContent = '';
      var lead = document.createElement('span');
      lead.textContent = 'Solved — open ';
      var link = document.createElement('a');
      link.href = hit.url;
      link.textContent = hit.title;
      var tail = document.createElement('span');
      tail.textContent = ' with your numbers (Enter)';
      status.appendChild(lead);
      status.appendChild(link);
      status.appendChild(tail);
    }

    var timerOwner = boxes[0];
    function isCurrent(value) {
      var q = String(value == null ? '' : value).trim();
      return boxes.some(function (box) { return box.value.trim() === q; });
    }
    function cancelApply() {
      boxes.forEach(function (box) {
        clearTimeout(box._mpTimer);
        box._mpTimer = null;
      });
    }
    var apply = function (value, scroll) {
      if (!isCurrent(value)) return;
      if (window.mpExplore) {
        var pending = window.mpExplore.filter(value, { quiet: !scroll });
        if (pending && typeof pending.then === 'function') pending.then(function () { if (isCurrent(value)) report(value); });
        else if (isCurrent(value)) report(value);
      } else {
        // Without the engine, stay put while typing; Enter is the explicit
        // request to use the plain directory.
        if (status) status.textContent = value ? 'Press Enter to search the full directory' : '';
        if (scroll && value) directory(value);
      }
      if (clearBtn) clearBtn.style.display = value ? 'block' : 'none';
    };

    document.addEventListener('mp:explore-ready', function () {
      if (boxes[0] && boxes[0].value.trim()) report(boxes[0].value);
    });

    boxes.forEach(function (box) {
      box.addEventListener('input', function () {
        var value = box.value;
        boxes.forEach(function (other) { if (other !== box && other.value !== value) other.value = value; });
        if (clearBtn) clearBtn.style.display = value ? 'block' : 'none';
        updateChipStates(value.trim());
        solveLoad();
        // Share one timer across both fields to avoid stale queries.
        cancelApply();
        // 80 ms, the list's own filter delay: filtering is a lookup into a
        // pre-sorted, memoised list now, so the wait only has to absorb a
        // burst of keystrokes, not pay for a sort.
        timerOwner._mpTimer = setTimeout(function () {
          timerOwner._mpTimer = null;
          apply(value, false);
        }, 80);
      });
      box.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        var value = box.value.trim();
        if (!value) return;
        // Enter on a single unambiguous match goes straight to the tool; that is
        // the whole point of a launcher. Filter first: rows() reflects the
        // last debounced keystroke, not what was just typed.
        cancelApply();
        // A parsed query is a better answer than a filtered list: same tool,
        // and the numbers are already in it. intents.json loads on the first
        // keystroke, so this is set long before Enter on any typed query.
        var solved = solveFor(value);
        if (solved) { location.href = solved.url; return; }
        if (window.mpExplore) {
          var pending = window.mpExplore.filter(value);
          var openMatch = function () {
            // The catalogue failed to load: the static directory has every
            // tool in its HTML and honours ?q=, so Enter still finds it.
            if (!listReady()) { directory(value); return; }
            var rows = window.mpExplore.rows();
            if (rows.length === 1) { location.href = rows[0].url; return; }
            // j/k navigation only works outside a text box, so with matches on
            // screen, hand focus over instead of telling the visitor to press a
            // key that would just type into this box. With no matches, stay put
            // so they can keep typing.
            if (rows.length > 1) {
              box.blur();
              if (rows.length <= 8) notify(rows.length + ' matches below — j/k to move, Enter to open');
            }
          };
          var finish = function () {
            if (!isCurrent(value)) return;
            report(value);
            openMatch();
          };
          if (pending && typeof pending.then === 'function') pending.then(finish);
          else finish();
          return;
        }
        apply(value, true);
      });
    });

    if (clearBtn) clearBtn.addEventListener('click', function () {
      cancelApply();
      boxes.forEach(function (b) { b.value = ''; });
      if (window.mpExplore) window.mpExplore.clear();
      if (status) status.textContent = '';
      clearBtn.style.display = 'none';
      updateChipStates('');
      boxes[0].focus();
    });

    // The slash hint is useful only if it works everywhere on the landing
    // page, not just while the list has focus. Keep the shortcut out of form
    // controls so it never interrupts someone typing into a tool or panel.
    document.addEventListener('keydown', function (e) {
      if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || e.repeat) return;
      var target = e.target;
      var typing = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' || target.isContentEditable);
      if (e.key === '/' && !typing) {
        e.preventDefault();
        var visible = document.getElementById('stickyCommandBar');
        var sticky = document.getElementById('stickySearchInput');
        var hero = document.getElementById('tool-search');
        var box = visible && visible.classList.contains('visible') && sticky ? sticky : hero;
        if (box) box.focus();
        return;
      }
      // Escape is a fast way out of a search dead-end. Do not clear a field
      // owned by another component, and leave an empty search alone so Escape
      // can continue to close a native popover.
      if (e.key === 'Escape' && boxes.some(function (b) { return b.value; })) {
        var activeSearch = boxes.some(function (b) { return b === document.activeElement; });
        if (!activeSearch) return;
        e.preventDefault();
        if (clearBtn) clearBtn.click();
      }
    });
  }

  /* ------------------------------------------------------ popular chips */
  // The hero's \"Popular: BMI, Loan, ...\" shortcuts look like buttons and are
  // buttons — but until now they had no handler at all, so clicking one did
  // nothing. A chip sets the search filter exactly as if the visitor had
  // typed that word and pressed Enter; the list engine (explore.js) still owns
  // the results, so this delegates there and only updates the two search boxes
  // that already exist on the page.
  function setupPopularChips() {
    var chips = document.querySelectorAll('.popular-chip');
    if (!chips.length) return;
    var boxes = ['tool-search', 'stickySearchInput'].map(function (id) { return document.getElementById(id); }).filter(Boolean);
    var clearBtn = document.getElementById('mainSearchClear');
    chips.forEach(function (chip) {
      if (chip.id === 'heroSurpriseBtn') return;
      chip.addEventListener('click', function (e) {
        var q = chip.getAttribute('data-query') || chip.textContent.trim();
        if (!q) return;
        e.preventDefault();
        boxes.forEach(function (b) {
          clearTimeout(b._mpTimer);
          b._mpTimer = null;
          b.value = q;
        });
        if (clearBtn) clearBtn.style.display = q ? 'block' : 'none';
        updateChipStates(q);
        if (window.mpExplore) {
          // Quiet-filter, then scroll once after the catalogue is ready.
          var scrollToResults = function () {
            // Ignore a slower result if the query has changed.
            if (boxes.some(function (b) { return b.value.trim() !== q; })) return;
            var section = document.getElementById('all-tools-section');
            if (section && typeof section.scrollIntoView === 'function') {
              var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
              try { section.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' }); } catch (e) { try { section.scrollIntoView(); } catch (e2) {} }
            }
          };
          var pending = window.mpExplore.filter(q, { quiet: true });
          if (pending && typeof pending.then === 'function') pending.then(scrollToResults);
          else scrollToResults();
          if (typeof window.gtag === 'function') window.gtag('event', 'popular_chip', { query: q });
        } else {
          // No engine (script blocked or still loading): the honest answer is
          // the full index, pre-filtered by the query, rather than a filter
          // that silently does nothing.
          location.href = 'tools.html?q=' + encodeURIComponent(q);
        }
      });
    });
  }

  /* Continue: the last few tools this visitor actually opened. Empty until
     they have used something — then it is the shortest path back. Built with
     DOM APIs so a stored title cannot inject markup. */
  function setupRecents() {
    var host = document.getElementById('recent-chips');
    if (!host) return;
    host.hidden = true;
    var rec = [];
    try { rec = JSON.parse(localStorage.getItem('__mp_recent') || '[]'); } catch (e) { rec = []; }
    if (!Array.isArray(rec)) rec = [];
    rec = rec.filter(function (x) {
      return x && typeof x.slug === 'string' && /^[a-z0-9][a-z0-9-]{0,80}$/.test(x.slug);
    }).slice(0, 6);
    if (!rec.length) return;
    host.textContent = '';
    var label = document.createElement('span');
    label.className = 'popular-label';
    label.textContent = 'Continue:';
    host.appendChild(label);
    rec.forEach(function (x) {
      var a = document.createElement('a');
      a.className = 'popular-chip recent-chip';
      // The tool's own page (tool/<slug>.html) — the browse destination since
      // the full-page split. tool.html?card= is only for stateful URLs.
      a.href = 'tool/' + encodeURIComponent(x.slug) + '.html';
      a.textContent = String(x.title || x.slug).slice(0, 32);
      host.appendChild(a);
    });
    host.hidden = false;
  }

  /* --------------------------------------------------- surprise / random tool */
  var VIRAL_TOOLS = [
    'acoustic-levitation-standing-wave', 'reaction-time', 'cellular-automata-lab',
    'wifi-qr-generator', 'audio-tone-frequency-generator', 'bmi', 'compoundinterest',
    'mortgage', 'loan', 'percentages', 'bmr', 'age-calculator', 'youtube-dj',
    'metronome', 'pomodoro-timer', 'color-contrast-checker', 'lines-planes-3d-calculator',
    'adhd-time-task-lab', 'latex-table-maths-studio', 'morse-code-audio-trainer',
    'stellar-evolution-hr-diagram', 'subatomic-decay-chain-simulator', 'fluid-dynamics-navier-stokes',
    'quantum-tunneling-wave-packet-sim', 'dna-to-protein-translation-lab',
    'neural-network-from-scratch', 'conways-game-of-life-advanced', 'fractal-mandelbrot-explorer',
    'secret-message-encoder', 'speed-typing-test', 'world-clock-meeting-planner',
    'dog-human-age-epigenetic-calc', 'lucid-dreaming-reality-tester',
    'breathing-box-relaxation-guide', 'unit-converter', 'currency', 'salary', 'tax',
    'qrtool', 'jwt-decoder', 'markdown-live-editor'
  ];

  function lastRecentSlug() {
    try {
      var rec = JSON.parse(localStorage.getItem('__mp_recent') || '[]');
      if (Array.isArray(rec) && rec[0] && rec[0].slug) return rec[0].slug;
    } catch (e) {}
    return '';
  }

  function pickRandomTool() {
    var pool = VIRAL_TOOLS;
    var last = lastRecentSlug();
    if (last && pool.length > 1) pool = pool.filter(function (s) { return s !== last; });
    var slug = pool[Math.floor(Math.random() * pool.length)];
    if (typeof window.gtag === 'function') {
      window.gtag('event', 'surprise_me_click', { tool: slug });
    }
    location.href = 'tool/' + encodeURIComponent(slug) + '.html';
  }

  function setupSurpriseButtons() {
    /* The home page's own band (00 / Random) joins the hero chip and the
       sticky bar: one picker, three buttons, so they cannot disagree. */
    ['heroSurpriseBtn', 'stickySurpriseBtn', 'randomToolBtn'].forEach(function (id) {
      var btn = document.getElementById(id);
      if (btn) btn.addEventListener('click', function (e) {
        e.preventDefault();
        pickRandomTool();
      });
    });
    document.addEventListener('keydown', function (e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      var t = e.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
      if (e.repeat) return;
      if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        pickRandomTool();
      }
    });
  }

  /* ------------------------------------------- popovers: a11y sync + fallback */
  // A native popover never touches aria-hidden itself: without this listener,
  // a screen reader is told every panel is hidden even while it is open.
  function syncPopoverA11y() {
    var ids = ['toolbox', 'palettePanel', 'contributionsPanel'];
    function isOpen(panel) {
      try { return panel.matches(':popover-open') || panel.classList.contains('open'); }
      catch (e) { return panel.classList.contains('open'); }
    }
    function closePanel(panel) {
      // Do not restore focus to the previous panel's opener.
      if (panel.id === 'toolbox' && window.mpToolbox && typeof window.mpToolbox.close === 'function') {
        window.mpToolbox.close(false);
      } else if (typeof panel.hidePopover === 'function' && panel.hasAttribute('popover')) {
        try { panel.hidePopover(); } catch (e) {}
      } else {
        panel.classList.remove('open');
        panel.setAttribute('aria-hidden', 'true');
      }
    }
    ids.forEach(function (id) {
      var panel = document.getElementById(id);
      if (!panel || typeof panel.showPopover !== 'function' || !panel.hasAttribute('popover')) return;
      panel.addEventListener('toggle', function () {
        var open = false;
        try { open = panel.matches(':popover-open'); } catch (e) { open = false; }
        panel.setAttribute('aria-hidden', String(!open));
        if (!open) return;
        // Native popovers do not close sibling panels.
        ids.forEach(function (otherId) {
          if (otherId === id) return;
          var other = document.getElementById(otherId);
          if (other && isOpen(other)) closePanel(other);
        });
      });
    });
  }

  // Browsers without the Popover API (pre-2024) ignore popover/popoverTarget
  // entirely, which would leave the toolbox, palette and support panels with
  // no way to open at all. The fallback replays the .open-class mechanism the
  // stylesheets kept for exactly this (see home.css's note).
  function popoverFallback() {
    var supported = typeof HTMLElement !== 'undefined' && HTMLElement.prototype &&
      typeof HTMLElement.prototype.showPopover === 'function';
    if (supported) return;
    var panels = document.querySelectorAll('[data-popover-fallback]');
    panels.forEach(function (panel) {
      panel.removeAttribute('popover');
      panel.classList.remove('open');
      panel.setAttribute('aria-hidden', 'true');
    });
    var closeAll = function (except) {
      panels.forEach(function (panel) {
        if (panel === except || !panel.classList.contains('open')) return;
        if (panel.id === 'toolbox' && window.mpToolbox && typeof window.mpToolbox.close === 'function') {
          // The new fallback panel owns focus.
          window.mpToolbox.close(false);
        } else {
          panel.classList.remove('open');
          panel.setAttribute('aria-hidden', 'true');
        }
        if (panel.id === 'toolbox') {
          document.querySelectorAll('[popovertarget="toolbox"], [data-toolbox-toggle], [data-xp-toolbox]').forEach(function (opener) {
            opener.setAttribute('aria-expanded', 'false');
            opener.classList.remove('xp-open');
          });
        }
      });
    };
    document.querySelectorAll('[popovertarget]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var panel = document.getElementById(btn.getAttribute('popovertarget'));
        if (!panel) return;
        var willOpen = !panel.classList.contains('open');
        closeAll(panel);
        // Route fallback toolbox toggles through its open/close API.
        if (panel.id === 'toolbox' && window.mpToolbox) {
          if (willOpen) window.mpToolbox.open();
          else window.mpToolbox.close();
          return;
        }
        panel.classList.toggle('open', willOpen);
        panel.setAttribute('aria-hidden', String(!willOpen));
      });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeAll(null);
    });
  }

  /* --------------------------------------------------------------- panels */
  function setupPanels() {
    var close = document.getElementById('contributionsClose');
    if (close) close.addEventListener('click', function () {
      var panel = document.getElementById('contributionsPanel');
      if (panel && typeof panel.hidePopover === 'function' && panel.hasAttribute('popover')) { try { panel.hidePopover(); } catch (e) {} }
      else if (panel) { panel.classList.remove('open'); panel.setAttribute('aria-hidden', 'true'); }
    });

    // The £1,000 sponsor-a-tool card expands in place; it is one of the two
    // real revenue paths the site has, so it must never be a dead click.
    var premium = document.getElementById('premiumSponsorship');
    var details = document.getElementById('premiumDetails');
    if (premium && details) {
      premium.addEventListener('click', function (e) {
        if (e.target.closest('a')) return;
        var open = details.style.display !== 'block';
        details.style.display = open ? 'block' : 'none';
        premium.setAttribute('aria-expanded', String(open));
        if (open && typeof window.gtag === 'function') window.gtag('event', 'sponsor_card_open', {});
      });
      premium.setAttribute('role', 'button');
      premium.setAttribute('tabindex', '0');
      premium.setAttribute('aria-expanded', 'false');
      premium.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); premium.click(); }
      });
    }

    // A gift opener on a page nobody donates from is decoration; counting the
    // clicks is how the donate copy gets better instead of being rewritten on
    // instinct.
    document.querySelectorAll('a[href*="donate.html"], a[href*="paypal.me"]').forEach(function (a) {
      a.addEventListener('click', function () {
        if (typeof window.gtag === 'function') window.gtag('event', 'donate_click', { from: location.pathname });
      });
    });
    document.querySelectorAll('a[href*="sponsor.html"]').forEach(function (a) {
      a.addEventListener('click', function () {
        if (typeof window.gtag === 'function') window.gtag('event', 'sponsor_click', { from: location.pathname });
      });
    });
  }

  /* ----------------------------------------------------------- deep links */
  // Every share link ever posted points at the home page's old live view:
  // ?card=slug, ?t=slug, ?tool=slug (the PWA protocol handler) or #card=slug.
  // They still have to work, so the slug alone is forwarded to the tool's own
  // page (tool/<slug>.html since the full-page split); anything else in the
  // URL belongs to this page, not the tool.
  function forwardDeepLinks() {
    var params = new URLSearchParams(location.search);
    var raw = params.get('card') || params.get('t') || params.get('tool') ||
      (/^#card=/.test(location.hash) ? location.hash.slice(6) : '');
    if (!raw) return false;
    // A protocol-handler value is a whole URL (web+useful:slug); a plain slug
    // has no separators, so taking the last segment is a no-op for it.
    var slug = decodeURIComponent(String(raw)).split(/[:/?#]/).pop().replace(/[^a-z0-9-]/gi, '');
    if (!slug) return false;
    location.replace('tool/' + encodeURIComponent(slug) + '.html');
    return true;
  }

  /* ------------------------------------------------------- installed-app entry */
  // The manifest lands three shortcuts and a share target here. Each must do
  // what it promised: open the toolbox, focus the search, or prefill it with
  // the shared text — never a landing that silently ignores why it was opened.
  function handleAppEntry() {
    var params;
    try { params = new URLSearchParams(location.search); } catch (e) { return; }
    if (params.get('toolbox') === 'open') {
      if (window.mpToolbox) window.mpToolbox.open();
      return;
    }
    if (params.get('action') === 'search') {
      var box = document.getElementById('tool-search');
      if (box) box.focus();
    }
    var shared = params.get('text') || params.get('title') || params.get('url');
    if (shared) {
      var hero = document.getElementById('tool-search');
      var sticky = document.getElementById('stickySearchInput');
      if (hero) hero.value = shared;
      if (sticky) sticky.value = shared;
      var clear = document.getElementById('mainSearchClear');
      if (clear) clear.style.display = 'block';
      updateChipStates(shared);
      if (window.mpExplore) window.mpExplore.filter(shared);
    }
  }

  /* ------------------------------------------------- scroll reveal ------- */
  // Sections rise into view as the visitor reaches them. Everything hangs off
  // the .js class set here: no JavaScript (or an error before this runs)
  // means no hiding, and the stylesheet only ever un-hides what this observer
  // has seen. Reduced motion skips the transition entirely (home.css).
  function setupReveal() {
    var els = Array.prototype.slice.call(document.querySelectorAll('.js-reveal'));
    if (!els.length) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        io.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.01 });
    els.forEach(function (el) { io.observe(el); });
    // Armed only once every section is observed: the class is what hides
    // them, so arming first and then throwing would leave sections invisible.
    document.documentElement.classList.add('js-reveal-armed');
  }

  /* ------------------------------------------------------- service worker */
  function registerServiceWorker() {
    if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
    var doRegister = function () {
      navigator.serviceWorker.register('sw.js', { type: 'module' }).catch(function () {
        navigator.serviceWorker.register('sw.js').catch(function () {});
      });
    };
    if ('requestIdleCallback' in window) requestIdleCallback(doRegister, { timeout: 4000 });
    else window.addEventListener('load', function () { setTimeout(doRegister, 1500); });
  }

  /* ------------------------------------------------ cross-page transitions */
  // home.css opts every navigation in to a cross-document view transition, but
  // only the home page and tool.html opt back in; the 1,389 tool/*.html pages
  // do not. Chromium still snapshots the home page for each of those clicks,
  // then aborts the transition on arrival and throws an uncaught
  // "InvalidStateError: ViewTransition opt-in disabled" on the tool page — one
  // per click, measured on the live site. Skip the transition up front when the
  // destination cannot take part, and settle its promises either way.
  /* -------------------------------------------------- the seasonal band ---- */
  // index.html's head script already decided whether the band shows and adds
  // `data-season` before the first paint, so nothing here can cause a flash.
  // The one thing that script cannot do is answer a click: dismissal is stored
  // for the calendar year, and hiding the band must not drop the keyboard on
  // the floor — focus moves to the next heading the visitor can actually use.
  function setupSeasonBand() {
    var band = document.querySelector('[data-season-band]');
    if (!band) return;
    var close = band.querySelector('[data-season-dismiss]');
    if (!close) return;
    close.addEventListener('click', function () {
      var root = document.documentElement;
      var year = String(new Date().getFullYear());
      root.setAttribute('data-season', 'off');
      try { localStorage.setItem('halloween-band-dismissed', year); } catch (e) {}
      var status = band.querySelector('.season-band-status');
      if (status) status.textContent = 'Halloween band hidden until next year.';
      var next = document.getElementById('featured-heading');
      if (next) {
        next.setAttribute('tabindex', '-1');
        try { next.focus({ preventScroll: true }); } catch (e) { next.focus(); }
      }
    });
  }

  function setupPageSwap() {
    window.addEventListener('pageswap', function (e) {
      var vt = e.viewTransition;
      if (!vt) return;
      var quiet = function () {};
      try { vt.ready.catch(quiet); vt.finished.catch(quiet); vt.updateCallbackDone.catch(quiet); } catch (err) {}
      var to = '', base = '/';
      try {
        base = new URL('./', location.href).pathname;
        to = new URL(e.activation.entry.url, location.href).pathname;
      } catch (err) {}
      if (to !== base && to !== base + 'index.html' && to !== base + 'tool.html') {
        try { vt.skipTransition(); } catch (err) {}
      }
    });
  }

  // Each feature is isolated: one that throws (a browser quirk, an extension
  // rewriting the DOM, a missing element) must not take the search box, the
  // panels or offline support down with it. The first versions of this file
  // ran them in one straight line, so an exception in the theme code left the
  // whole page inert.
  function safely(name, fn) {
    try { return fn(); }
    catch (e) { try { if (window.console) console.warn('[home-core] ' + name + ' failed:', e); } catch (e2) {} }
  }

  function init() {
    if (safely('deep links', forwardDeepLinks)) return;
    safely('theme', setupTheme);
    safely('sticky bar', setupStickyBar);
    safely('search', setupSearch);
    safely('popular chips', setupPopularChips);
    safely('recents', setupRecents);
    window.addEventListener('pageshow', function (e) {
      if (e.persisted) safely('restored recents', setupRecents);
    });
    safely('surprise', setupSurpriseButtons);
    safely('panels', setupPanels);
    safely('popover a11y', syncPopoverA11y);
    safely('popover fallback', popoverFallback);
    safely('reveal', setupReveal);
    safely('seasonal band', setupSeasonBand);
    safely('app entry', handleAppEntry);
    safely('page swap', setupPageSwap);
    safely('service worker', registerServiceWorker);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
