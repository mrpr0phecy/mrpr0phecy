/* explore.js — the list-view engine.
   ---------------------------------------------------------------------------
   Every list of tools on this site is now this component, so a visitor who
   learns it once has learned it on all 30+ pages that show tools.

   Two modes, one row component:

   1. `data-explore="json"`   — the home page. Renders the rows from
      `tools-index.json`: filter box, category facets, sort, density, "show
      more", keyboard navigation. The catalogue is only in the DOM as far as
      the visitor has asked for it, which is why the homepage now opens in one
      paint instead of mounting 2,786 tools.

   2. `data-explore="static"` — tools.html and the category pages. The rows
      are already real links in the served HTML (crawlers and no-JS visitors
      get everything); this adds the toolbar, the ＋ buttons and the expandable
      description on top. Nothing is fetched and nothing is re-rendered, so the
      enhancement costs nothing on pages that already have their rows. Category
      hubs mark themselves `data-explore-reveal="all"` because a page dedicated
      to one category must not hide part of that category after enhancement; the
      two large directories retain their 60-row progressive reveal.

   What it deliberately does NOT do: run a tool. A list row opens a tool on its
   own page, where it has the whole viewport and a fresh document. That is the
   single change that removed "the tool looks broken / the card is half-drawn /
   nothing happened when I clicked" from the home page for good.

   Public API: window.mpExplore.filter(q) / setCategory(name) / focusInput() /
   clear() / rows() / state
*/
(function () {
  'use strict';

  var PAGE_SIZE = 60;
  // The catalogue fetch is allowed this long for headers AND body: a download
  // that stalls — the headers arrive, the body never follows — must surface
  // the error UI, not "Searching the catalogue…" forever. The worker bounds
  // the headers at UNCACHED_PATIENCE_MS and fails fast; this covers a body
  // that stops arriving after them (and any browser the worker does not
  // control yet). Generous on purpose: the file is ~1 MB and a slow radio
  // link still gets its chance; past it, the list offers a retry.
  var CATALOGUE_TIMEOUT_MS = 12000;
  var SORTS = {
    az: 'A–Z',
    za: 'Z–A',
    popular: 'Most used',
    newest: 'Recently updated',
    category: 'By category'
  };

  var state = {
    q: '',
    cat: '',
    sort: 'az',
    // Set once the visitor picks a sort; until then a search is ranked by relevance.
    sortChosen: false,
    shown: PAGE_SIZE,
    // Category hubs are already complete static pages. They opt out of the
    // 60-row progressive reveal used by the two very large directories, so a
    // page never looks truncated simply because its shared list script ran.
    revealAll: false,
    rows: [],
    current: -1,
    mode: null
  };

  function resetShown() {
    state.shown = state.revealAll ? Infinity : PAGE_SIZE;
  }

  var els = {};          // container, bar, list, facets, more, count
  var categoryCounts = [];
  // JSON pages are not ready until tools-index.json lands. Static pages are.
  var catalogueReady = true;
  var catalogueLoading = false;
  var catalogueFailed = false;
  var queuedQuery = null;
  var ensureCatalogue = function () {};
  var paintKey = '';
  var paintCount = -1;
  var facetStamp = null;
  var keyboardRows = null;
  var currentElement = null;

  /* ------------------------------------------------------------ utilities */
  // en-GB digit grouping without Intl: the first toLocaleString() call loads
  // ICU locale data, measured at ~100 ms of main thread on a throttled phone
  // right as the list mounts. Counts here are small non-negative integers.
  function fmt(n) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
  function norm(s) { return String(s == null ? '' : s).toLowerCase(); }

  function canonicalQuery(q) {
    return norm(q).trim()
      .replace(/\b(?:take[\s-]?home\s+pay|pay\s*checks?|pay\s*slips?|net\s+pay)\b/g, 'salary')
      .replace(/\bbody\s+mass\s+index\b/g, 'bmi')
      .replace(/\bsales\s+tax\b/g, 'vat')
      .replace(/\bwireless\s+password\b/g, 'wi-fi password');
  }

  /* Spotlight-style hits: wrap each query word in the already-escaped title.
     Words shorter than 2 letters are noise and skipped. Escape first so a
     search for `<` cannot inject markup. */
  function highlight(text, words) {
    var out = esc(text);
    if (!words || !words.length) return out;
    for (var i = 0; i < words.length; i++) {
      var w = words[i];
      if (!w || w.length < 2) continue;
      var needle = esc(w).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (!needle) continue;
      try {
        out = out.replace(new RegExp('(' + needle + ')', 'gi'), '<mark class="xp-hit">$1</mark>');
      } catch (e) {}
    }
    return out;
  }
  function queryWords() {
    var q = canonicalQuery(state.q);
    return q ? q.split(/\s+/).filter(function (w) { return w.length > 1; }) : [];
  }

  /* Nearly every tool title starts with a decorative emoji ("⚖️ Axle Weight…",
     "🎂 Exact Age…"). Sorting the raw string puts every emoji before every
     letter, so an A–Z list opened with a block of symbols and looked random.
     The sort key drops the leading decoration — and only the leading one: an
     emoji in the middle of a title is part of the title. */
  function sortTitle(title) {
    var raw = String(title == null ? '' : title);
    // Cached: a comparator calls this ~2n·log n times per sort — about 22,000
    // calls over the 1,338-row catalogue — and it is the same 1,338 strings
    // every time. Clearing at the cap keeps a pathological title from pinning
    // memory for the life of the page.
    var cache = sortTitle.cache || (sortTitle.cache = new Map());
    var hit = cache.get(raw);
    if (hit !== undefined) return hit;
    var stripped = raw.replace(/^[^\p{L}\p{N}]+/u, '') || raw;
    if (cache.size > 4000) cache.clear();
    cache.set(raw, stripped);
    return stripped;
  }
  function byTitle(a, b, dir) {
    // One Collator for the page, not one per comparison: `a.localeCompare(b,
    // 'en', …)` builds a collator, a locale list and an options object on every
    // single call. Measured on the real catalogue, that was 57 ms of the ~1 s
    // the list took to appear on a 4x-throttled phone; a cached Collator is
    // 19 ms and sorts identically. The localeCompare path stays for engines
    // without Intl.Collator.
    var col = byTitle.collator || (byTitle.collator = (typeof Intl !== 'undefined' && Intl.Collator
      ? new Intl.Collator('en', { sensitivity: 'base', numeric: true }) : null));
    var c = col ? col.compare(sortTitle(a), sortTitle(b))
      : sortTitle(a).localeCompare(sortTitle(b), 'en', { sensitivity: 'base', numeric: true });
    return dir === 'za' ? -c : c;
  }
  function isTyping(el) {
    if (!el) return false;
    return el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable === true;
  }
  function debounce(fn, ms) {
    var t;
    return function () {
      var args = arguments, self = this;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(self, args); }, ms);
    };
  }

  /* --------------------------------------------------------- sticky chrome --
     The toolbar parks directly under whatever sticky chrome the host page puts
     above it: the home page's command bar, tools.html's topbar, the category
     pages' topbar. Every host page used to hard-code that offset in its own
     stylesheet (60 px, 52 px, 72 px, 8 px — four numbers, three of them wrong
     at some width, and the category toolbar sat *under* its own topbar on a
     phone). This measures the real thing instead and republishes it as
     `--xp-sticky-h`, which explore.css's `.xp-bar` consumes.

     Recomputed on resize and once on mount, not on every scroll frame: the
     chrome this measures (a topbar, a table of contents) does not move once
     the page has been laid out. The one piece of chrome that DOES change with
     scroll is the home page's command bar, and the home page owns that
     offset itself (home-core.js publishes its height once and toggles a
     class), so this pass deliberately ignores it. */
  var publishedSticky = '';
  function measureStickyOffset() {
    var h = 0;
    // The home page's command bar is deliberately NOT measured here. It is
    // the one piece of chrome that changes as the visitor scrolls, and the
    // home page publishes its height once and toggles a class for the rest
    // (see home.css `html.xp-bar-shown .xp-bar`). Measuring it here as well
    // meant every show/hide rewrote `--xp-sticky-h` on <html> — an inherited
    // custom property, so the write restyled the whole document on the scroll
    // path. On every other page the chrome above the list is static, so this
    // pass runs on load/resize and then finds the same number.
    var candidates = document.querySelectorAll('.topbar, .toc, [data-xp-sticky]');
    for (var i = 0; i < candidates.length; i++) {
      var el = candidates[i];
      if (el.classList.contains('xp-bar')) continue;
      var cs;
      try { cs = window.getComputedStyle(el); } catch (e) { continue; }
      if (cs.position !== 'sticky' && cs.position !== 'fixed') continue;
      if (cs.visibility === 'hidden' || cs.display === 'none') continue;
      var r = el.getBoundingClientRect();
      // Pinned near the top edge, actually painted, and not one of the
      // bottom-anchored floating buttons — those live at the other end.
      if (r.height < 8 || r.bottom <= 2 || r.top > 160) continue;
      if (r.bottom > h) h = r.bottom;
    }
    var next = Math.round(h) + 'px';
    if (next === publishedSticky) return;
    publishedSticky = next;
    document.documentElement.style.setProperty('--xp-sticky-h', next);
  }

  /* ---------------------------------------------------- scroll affordance --
     The facet row is the one control on the site that is wider than the screen
     at every size — 2,786 tools over 45 categories, in a strip that scrolls
     sideways. A row that just ends at the right edge reads as "that is all of
     them". So the row publishes where it is in its own scroll (data-overflow =
     start | middle | end) and the stylesheet fades whichever edge still has
     something behind it. Measured, not guessed: at the far right the fade
     disappears instead of hiding the last chip forever.

     The home page's popular-search chips are the same component in spirit
     (a shortcut row that scrolls on a phone), so they are picked up here too
     rather than duplicating the listener in a second file. */
  function markOverflow(el) {
    var max = el.scrollWidth - el.clientWidth;
    if (max <= 2) { el.removeAttribute('data-overflow'); return; }
    var x = el.scrollLeft;
    el.setAttribute('data-overflow', x <= 2 ? 'start' : (x >= max - 2 ? 'end' : 'middle'));
  }

  var FADE_ROWS = '[data-xp-facets], .xp-facets, .popular-chips, .toc-inner, nav.toc, .hero-jumps, #featured, #trending';

  /* Horizontal shelves add desktop wheel/drag controls and keyboard arrows;
     touch users retain native swipe scrolling. */
  var SHELVES = '#featured, #trending';

  function shelfMax(el) { return Math.max(0, el.scrollWidth - el.clientWidth); }

  function shelfReduced() {
    try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
    catch (e) { return false; }
  }

  /* One card, not one screen: at 960 px wide a row shows four and a half
     cards, and 80% of the row per press put the last card on screen in one
     jump with nothing to show for the other seven. Measured from the served
     rows themselves (the gap between the first two is the real gap whatever
     the stylesheet says), so no magic number here. */
  function shelfStep(el) {
    var first = el.children[0];
    var second = el.children[1];
    if (first && second) {
      var step = second.offsetLeft - first.offsetLeft;
      if (step > 40) return step;
    }
    return Math.max(180, Math.round(el.clientWidth * 0.8));
  }

  function scrollShelfBy(el, delta, smooth) {
    var max = shelfMax(el);
    if (max <= 2) return false;
    var to = Math.max(0, Math.min(max, el.scrollLeft + delta));
    if (Math.round(to) === Math.round(el.scrollLeft)) return false;
    if (smooth && typeof el.scrollBy === 'function') {
      try { el.scrollBy({ left: to - el.scrollLeft, behavior: shelfReduced() ? 'auto' : 'smooth' }); return true; }
      catch (e) { /* older engines: fall through to a jump */ }
    }
    el.scrollLeft = to;
    return true;
  }

  function shelfLabel(el) {
    var sec = el.closest ? el.closest('section') : null;
    var head = sec && sec.querySelector('h1, h2, h3');
    var name = head ? String(head.textContent || '').trim() : '';
    return name || 'the list';
  }

  /* A class on <html> while a pointer-capable device is what is being used, so
     the stylesheet can show the arrows only where a swipe does not already
     exist. (hover: none) is the CSS answer, but it is media-query state that a
     browser only updates at load on some engines — a laptop with a touchscreen
     reports it, a mouse plugged in later does not change it. This is the
     pointer's own answer, and it is one class written on the first real
     pointer move. */
  function watchPointerKind() {
    var root = document.documentElement;
    if (!root || root.__xpPointerKind) return;
    root.__xpPointerKind = true;
    // Nothing is written until a real pointer event arrives: no guess at load.
    var onPointer = function (e) {
      if (!e || !e.pointerType) return;
      root.classList.toggle('xp-pointer-fine', e.pointerType === 'mouse' || e.pointerType === 'pen');
      root.classList.toggle('xp-pointer-touch', e.pointerType === 'touch');
    };
    document.addEventListener('pointerdown', onPointer, true);
    document.addEventListener('pointermove', onPointer, true);
  }

  function makeShelfButton(el, dir, resync) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'xp-shelf-arrow';
    b.setAttribute('data-dir', dir < 0 ? 'prev' : 'next');
    b.setAttribute('aria-controls', el.id || '');
    b.setAttribute('aria-label', (dir < 0 ? 'Scroll ' : 'Scroll ') + shelfLabel(el) + (dir < 0 ? ' back' : ' forward'));
    // A chevron drawn in CSS (explore.css) rather than text: the same glyph at
    // every font size, and nothing for a screen reader to announce twice.
    b.appendChild(document.createElement('span'));
    b.addEventListener('click', function () {
      if (scrollShelfBy(el, dir * shelfStep(el), true)) requestAnimationFrame(resync);
    });
    return b;
  }

  function setupShelf(el) {
    if (el.__xpShelf) return;
    el.__xpShelf = true;

    // The buttons have to sit over the row, not inside it: a child of a
    // scrolling box scrolls away with the cards. So the row gets a positioned
    // parent of its own — created here, which keeps the served HTML and its
    // generator untouched.
    var wrap = document.createElement('div');
    wrap.className = 'xp-shelf';
    if (el.parentNode) el.parentNode.insertBefore(wrap, el);
    wrap.appendChild(el);

    var sync = function () {
      var max = shelfMax(el);
      var noRoom = max <= 2;
      wrap.classList.toggle('xp-shelf-flat', noRoom);
      el.classList.toggle('xp-shelf-draggable', !noRoom);
      prev.disabled = noRoom || el.scrollLeft <= 2;
      next.disabled = noRoom || el.scrollLeft >= max - 2;
      // A disabled button cannot be focused, so hiding the pair entirely on a
      // row that fits keeps the tab order identical to the no-JS page.
      prev.hidden = noRoom;
      next.hidden = noRoom;
    };

    var prev = makeShelfButton(el, -1, sync);
    var next = makeShelfButton(el, 1, sync);
    wrap.appendChild(prev);
    wrap.appendChild(next);

    el.addEventListener('scroll', function () {
      if (el.__xpShelfSync) return;
      el.__xpShelfSync = true;
      requestAnimationFrame(function () { el.__xpShelfSync = false; sync(); });
    }, { passive: true });

    /* The vertical wheel becomes sideways scroll; a trackpad's own deltaX is
       left to the browser. deltaMode is honoured (Firefox reports lines). */
    el.addEventListener('wheel', function (e) {
      if (e.ctrlKey) return;                              // pinch-zoom
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; // already sideways
      var unit = e.deltaMode === 1 ? 16 : (e.deltaMode === 2 ? el.clientWidth : 1);
      var max = shelfMax(el);
      if (max <= 2) return;
      var to = Math.max(0, Math.min(max, el.scrollLeft + e.deltaY * unit));
      if (Math.round(to) === Math.round(el.scrollLeft)) return; // at the end: let the page have it
      e.preventDefault();
      el.scrollLeft = to;
    }, { passive: false });

    /* Drag. Mouse and pen only — a touch drag is already the browser's own
       momentum scroll. No setPointerCapture: capture retargets the *click*, so
       a card under the pointer stops being a link and a plain click opens
       nothing (measured, then fixed). Window listeners for the drag instead. */
    var drag = null;
    var onMove = function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x;
      if (!drag.moved && Math.abs(dx) < 5) return;
      if (!drag.moved) {
        drag.moved = true;
        wrap.classList.add('xp-shelf-dragging');
      }
      e.preventDefault();
      el.scrollLeft = drag.left - dx;
    };
    var endDrag = function (e) {
      if (!drag) return;
      window.removeEventListener('pointermove', onMove, true);
      window.removeEventListener('pointerup', endDrag, true);
      window.removeEventListener('pointercancel', endDrag, true);
      if (drag.moved && (!e || e.pointerId === drag.id)) {
        wrap.classList.remove('xp-shelf-dragging');
        // The browser fires click after pointerup on the element under the
        // pointer. That click is the end of a drag, not a tap: swallow it
        // once, in the capture phase, before a link can follow it.
        var swallow = function (ev) { ev.preventDefault(); ev.stopPropagation(); };
        document.addEventListener('click', swallow, { capture: true, once: true });
        // If no click follows (released over the gutter), drop the listener
        // on the next task so it cannot eat an unrelated one later.
        setTimeout(function () { document.removeEventListener('click', swallow, true); }, 0);
      }
      drag = null;
    };
    el.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'touch' || (e.button !== undefined && e.button !== 0)) return;
      if (shelfMax(el) <= 2) return;
      drag = { id: e.pointerId, x: e.clientX, left: el.scrollLeft, moved: false };
      window.addEventListener('pointermove', onMove, true);
      window.addEventListener('pointerup', endDrag, true);
      window.addEventListener('pointercancel', endDrag, true);
    });
    // A native link drag would take the pointer events away mid-scroll.
    el.addEventListener('dragstart', function (e) { if (drag && drag.moved) e.preventDefault(); });

    /* Keyboard: Left/Right while focus is in the row. Nothing native happens
       there on a focused link, so this adds a way to reach the off-screen
       cards without a Tab per card. */
    el.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (shelfMax(el) <= 2) return;
      if (scrollShelfBy(el, (e.key === 'ArrowRight' ? 1 : -1) * shelfStep(el), false)) e.preventDefault();
    });

    if ('ResizeObserver' in window) {
      var ro = new ResizeObserver(function () { sync(); });
      ro.observe(el);
    }
    sync();
  }

  function watchShelves() {
    watchPointerKind();
    var shelves = document.querySelectorAll(SHELVES);
    for (var i = 0; i < shelves.length; i++) setupShelf(shelves[i]);
  }

  /* The floating toolbox button sits over the end of the page. On a phone it
     lands exactly on the footer's last links once you scroll to the bottom, so
     the page gets clearance under its content — but only the pages that
     actually carry the button, which is why this is a class on the document
     rather than padding in one stylesheet. Cheap to re-check, so it rides
     along with the same "what does the page look like now" pass. */
  function markFloatingClearance() {
    document.documentElement.classList.toggle('xp-has-float', !!document.querySelector('.xp-tb-float'));
  }

  /* Coalesced into one animation frame. Reading scrollWidth straight after a
     toolbar or facet rebuild forced a synchronous layout of the whole list
     mid-task (the largest self-time in a throttled load profile); in rAF the
     read reuses the layout the frame performs anyway. The fade is cosmetic,
     so one frame late is invisible. */
  var fadeQueued = false;
  var fadeResizeObserver = null;
  function scheduleOverflowFades() {
    if (fadeQueued) return;
    fadeQueued = true;
    requestAnimationFrame(function () { fadeQueued = false; syncOverflowFades(); });
  }

  function syncOverflowFades() {
    markFloatingClearance();
    var rows = document.querySelectorAll(FADE_ROWS);
    for (var i = 0; i < rows.length; i++) {
      markOverflow(rows[i]);
      // A hidden recent-search row can become visible after this first pass.
      // Re-measure it when its box appears; scroll/resize listeners then own
      // the normal start/middle/end changes without another observer.
      if (fadeResizeObserver) fadeResizeObserver.observe(rows[i]);
    }
    // The CSS fallback is only for disabled/broken JavaScript. From this pass
    // onward, data-overflow owns the cue and also removes it when a row fits.
    document.documentElement.classList.add('xp-overflow-cues-ready');
  }

  function watchOverflowFades() {
    if ('ResizeObserver' in window) {
      fadeResizeObserver = new ResizeObserver(scheduleOverflowFades);
    }
    scheduleOverflowFades();
    // One capturing listener on the document, not one per row. Scroll events
    // do not bubble, but a capture-phase listener still receives them from
    // every scroller under the document — including the rows that do not exist
    // yet. The first version bound directly to the elements it found at mount,
    // and the list toolbar rebuilds its facet row as soon as the catalogue
    // arrives, so from that moment the fade was frozen at "start" (measured,
    // then fixed).
    document.addEventListener('scroll', function (e) {
      var el = e.target;
      if (!el || el.nodeType !== 1 || !el.matches(FADE_ROWS)) return;
      if (el.__xpFadeQueued) return;
      el.__xpFadeQueued = true;
      requestAnimationFrame(function () { el.__xpFadeQueued = false; markOverflow(el); });
    }, true);
    window.addEventListener('resize', function () {
      if (window.__xpFadeResizeQueued) return;
      window.__xpFadeResizeQueued = true;
      requestAnimationFrame(function () { window.__xpFadeResizeQueued = false; syncOverflowFades(); });
    }, { passive: true });
  }

  function watchStickyOffset() {
    /* Measuring chrome on every scroll frame forced layout for the whole
       scroll. The offset only changes when the command bar shows or hides,
       or when the viewport changes size — so the scroll path is a class
       check, and getBoundingClientRect runs only when that signature moves. */
    var queued = false;
    var sig = '';
    var schedule = function (force) {
      if (queued && !force) return;
      queued = true;
      requestAnimationFrame(function () {
        queued = false;
        var next = window.innerWidth + '|' + window.innerHeight;
        if (!force && next === sig) return;
        sig = next;
        measureStickyOffset();
      });
    };
    window.addEventListener('scroll', function () { schedule(false); }, { passive: true });
    window.addEventListener('resize', function () { schedule(true); }, { passive: true });
    schedule(true);
    watchOverflowFades();
    return schedule;
  }

  /* -------------------------------------------------- instrumentation -----
     Same local, capped buffers the site has always used (docs/
     INSTRUMENTATION.md, `__mp_` keys reserved for exactly this). A search that
     returns nothing is the most valuable signal on the page: it says which
     tool does not exist yet. */
  /* The write is deferred until the query settles. It used to run on every
     debounced keystroke — a synchronous JSON parse + stringify + localStorage
     write on the typing path — and it logged every prefix on the way to the
     real query ("mortg" as a zero-result search). Now only the query the
     visitor stopped on is recorded, and a pending one is flushed if they leave
     the page (Enter on a single match navigates straight away). */
  var pendingLog = null, pendingLogTimer = null;
  function flushSearchLog() {
    clearTimeout(pendingLogTimer);
    pendingLogTimer = null;
    var item = pendingLog;
    pendingLog = null;
    if (item) writeSearchLog(item.q, item.n);
  }
  function logSearch(q, count) {
    if (!q) return;
    pendingLog = { q: q, n: count };
    clearTimeout(pendingLogTimer);
    pendingLogTimer = setTimeout(flushSearchLog, 900);
  }
  if (typeof window.addEventListener === 'function') window.addEventListener('pagehide', flushSearchLog);
  function writeSearchLog(q, count) {
    if (!q) return;
    try {
      var map = JSON.parse(localStorage.getItem('__mp_zero_searches') || '{}');
      if (!count) {
        var key = q.slice(0, 60);
        map[key] = map[key] || { c: 0, last: '' };
        map[key].c++;
        map[key].last = new Date().toISOString().slice(0, 10);
        var keys = Object.keys(map);
        if (keys.length > 200) {
          keys.sort(function (a, b) { return (map[a].c || 0) - (map[b].c || 0); });
          delete map[keys[0]];
        }
        localStorage.setItem('__mp_zero_searches', JSON.stringify(map));
      }
      localStorage.setItem('__mp_searches_last', JSON.stringify({ q: q.slice(0, 60), n: count, at: new Date().toISOString().slice(0, 10) }));
    } catch (e) { /* private mode */ }
  }
  function logToolView(slug, category, title) {
    try {
      var map = JSON.parse(localStorage.getItem('__mp_tool_views') || '{}');
      map[slug] = (map[slug] || 0) + 1;
      var keys = Object.keys(map);
      if (keys.length > 400) {
        keys.sort(function (a, b) { return map[a] - map[b]; });
        delete map[keys[0]];
      }
      localStorage.setItem('__mp_tool_views', JSON.stringify(map));
      var rec = [];
      try { rec = JSON.parse(localStorage.getItem('__mp_recent') || '[]'); } catch (e2) { rec = []; }
      if (!Array.isArray(rec)) rec = [];
      rec = rec.filter(function (x) { return x && x.slug !== slug; });
      rec.unshift({ slug: slug, title: String(title || slug).slice(0, 80) });
      localStorage.setItem('__mp_recent', JSON.stringify(rec.slice(0, 8)));
      if (typeof window.gtag === 'function') window.gtag('event', 'tool_open', { slug: slug, category: category || '' });
    } catch (e) {}
  }

  /* ------------------------------------------------------------ row model */
  function rowFromTool(t) {
    var row = {
      slug: t.slug,
      title: t.title,
      desc: t.description || '',
      cat: t.category || '',
      catName: t.categoryName || t.category || '',
      tags: t.tags || [],
      pop: t.popularity || 0,
      updated: t.updated || '',
      featured: !!t.featured,
      url: t.url || ('tool/' + encodeURIComponent(t.slug) + '.html')
    };
    row._hay = norm(row.title + ' ' + row.desc + ' ' + row.catName + ' ' + row.tags.join(' ') + ' ' + row.slug);
    return row;
  }

  function rowFromElement(el, catName) {
    var a = el.querySelector('a[href]');
    if (!a) return null;
    var slug = el.getAttribute('data-slug') || '';
    if (!slug) {
      var m = /[?&](?:card|t)=([^&#]+)/.exec(a.getAttribute('href') || '');
      if (m) slug = decodeURIComponent(m[1]);
    }
    if (!slug) return null;
    var titleEl = el.querySelector('.ti-title, .xp-title, .tool-card-title');
    var descEl = el.querySelector('.ti-desc, .xp-desc, .tool-card-desc');
    var tags = [];
    el.querySelectorAll('.tag, .xp-tag').forEach(function (tagEl) {
      tags.push(tagEl.textContent.replace(/^#/, '').trim());
    });
    var group = el.closest ? el.closest('[data-xp-group]') : null;
    var row = {
      slug: slug,
      title: (titleEl ? titleEl.textContent : a.textContent).trim(),
      desc: descEl ? descEl.textContent.trim() : '',
      cat: el.getAttribute('data-cat') || '',
      catName: el.getAttribute('data-cat-name') ||
        (group ? group.getAttribute('data-xp-group') : '') || catName || '',
      tags: tags,
      pop: parseInt(el.getAttribute('data-pop') || '0', 10) || 0,
      updated: el.getAttribute('data-updated') || '',
      featured: el.getAttribute('data-featured') === '1',
      url: a.getAttribute('href')
    };
    // The search haystack, built once — not rebuilt for every row on every
    // keystroke (tools.html filters 1,338 served rows).
    row._hay = norm(row.title + ' ' + row.desc + ' ' + row.catName + ' ' + row.tags.join(' ') + ' ' + row.slug);
    return row;
  }

  /* ------------------------------------------------------------ filtering */
  function matches(row, q, words) {
    if (!q) return true;
    // Every word has to appear somewhere: "truck weight" should not return
    // every trucking tool plus every weight tool. _hay is filled once when the
    // catalogue arrives; fixtures and static rows still build it here.
    // `words` is the query already split — visible() splits it once per
    // filter instead of once per row (1,338 splits per keystroke before).
    var hay = row._hay || norm(row.title + ' ' + row.desc + ' ' + row.catName + ' ' + row.tags.join(' ') + ' ' + row.slug);
    if (!words) words = q.split(/\s+/).filter(Boolean);
    for (var i = 0; i < words.length; i++) if (hay.indexOf(words[i]) === -1) return false;
    return true;
  }

  function sorted(list) {
    /* The whole list is sorted once per sort order and remembered; a keystroke
       then only filters that pre-sorted list, which keeps its order. Before,
       every keystroke re-sorted up to 1,338 rows with the collator (and
       visible() ran two or three times per keystroke), so typing paid for a
       full sort each time. Keyed on the array and its length: the catalogue
       arriving, or a fixture growing, is a new key. Callers get a copy, so the
       source list — and the cache — are never mutated. */
    var memo = sorted.memo;
    if (!memo || memo.list !== list || memo.len !== list.length) {
      memo = sorted.memo = { list: list, len: list.length, by: {} };
    }
    var hit = memo.by[state.sort];
    if (hit) return hit.slice();
    var out = list.slice();
    if (state.sort === 'az') out.sort(function (a, b) { return byTitle(a.title, b.title); });
    else if (state.sort === 'za') out.sort(function (a, b) { return byTitle(a.title, b.title, 'za'); });
    else if (state.sort === 'popular') out.sort(function (a, b) { return (b.pop - a.pop) || byTitle(a.title, b.title); });
    else if (state.sort === 'newest') out.sort(function (a, b) { return String(b.updated).localeCompare(String(a.updated)) || byTitle(a.title, b.title); });
    else if (state.sort === 'category') out.sort(function (a, b) { return (a.catName || '').localeCompare(b.catName || '') || byTitle(a.title, b.title); });
    memo.by[state.sort] = out;
    return out.slice();
  }

  /* Search order, used only until a sort is chosen: a whole-phrase title match
     first, then whole words in the name over fragments, then tags. */
  function relevanceScore(row, q, words) {
    var tokens = (norm(row.title) + ' ' + norm(String(row.slug || '').replace(/-/g, ' '))).split(/[^a-z0-9]+/).filter(Boolean);
    var named = ' ' + tokens.join(' ') + ' ', tags = norm((row.tags || []).join(' ')), score = 0, all = true;
    if (named.indexOf(' ' + q.split(/[^a-z0-9]+/).filter(Boolean).join(' ') + ' ') !== -1) score += 300;
    for (var i = 0; i < words.length; i++) {
      var w = words[i];
      if (tokens.indexOf(w) !== -1) score += 20;
      else if (named.indexOf(w) !== -1) score += 8;
      else all = false;
      if (tags.indexOf(w) !== -1) score += 6;
    }
    return all ? score + 150 : score;
  }

  function visible() {
    /* Memoised on everything the answer depends on. One keystroke used to
       compute this three times (the zero-result log, the render, and the hero
       box's match count via rows()); now the second and third are free. */
    var q = norm(state.q).trim();
    var memo = visible.memo;
    if (memo && memo.rows === state.rows && memo.len === state.rows.length &&
        memo.q === q && memo.cat === state.cat && memo.sort === state.sort &&
        memo.extra === state.extra && memo.chosen === state.sortChosen) return memo.out;
    var searchQ = canonicalQuery(q);
    var words = searchQ ? searchQ.split(/\s+/).filter(Boolean) : [];
    var cat = state.cat;
    var out = sorted(state.rows).filter(function (r) {
      if (cat && r.catName !== cat) return false;
      if (state.extra && !state.extra(r)) return false;
      return matches(r, searchQ, words);
    });
    if (searchQ && !state.sortChosen) {
      out = out.map(function (row, idx) {
        return { row: row, idx: idx, score: relevanceScore(row, searchQ, words), len: (row.title || '').length };
      }).sort(function (a, b) { return (b.score - a.score) || (a.len - b.len) || (a.idx - b.idx); })
        .map(function (x) { return x.row; });
    }
    visible.memo = { rows: state.rows, len: state.rows.length, q: q, cat: cat, sort: state.sort,
      extra: state.extra, chosen: state.sortChosen, out: out };
    return out;
  }

  /* -------------------------------------------------------------- toolbar */
  function toolbarHTML() {
    var sorts = state.mode === 'json' ? ['az', 'za', 'popular', 'newest', 'category'] : ['az', 'za'];
    var catOptions = '<option value="">All categories</option>' + categoryCounts.map(function (c) {
      return '<option value="' + esc(c.name) + '">' + esc(c.name) + ' (' + c.count + ')</option>';
    }).join('');
    /* One toolbar, three groups: what you are looking for (search), which slice
       of the catalogue you are looking at (category, sort, density), and what
       the list is telling you (count, toolbox). It used to be a single
       flex-wrap line of nine controls, which on a 320 px phone became 238 px
       of the first screen — five rows before the first tool. */
    return '' +
      '<div class="xp-bar-top">' +
      '<div class="xp-field">' +
      '<input id="xp-input" type="search" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" inputmode="search" placeholder="Filter ' + fmt(state.rows.length) + ' tools…" aria-label="Filter tools" enterkeyhint="search" />' +
      '<button type="button" class="xp-clear" data-xp-clear aria-label="Clear filter">✕</button>' +
      '</div>' +
      '<div class="xp-tools">' +
      (state.mode === 'json'
        ? '<select class="xp-select" id="xp-cat" aria-label="Category">' + catOptions + '</select>'
        : '') +
      '<select class="xp-select" id="xp-sort" aria-label="Sort">' + sorts.map(function (k) {
        return '<option value="' + k + '"' + (state.sort === k ? ' selected' : '') + '>' + SORTS[k] + '</option>';
      }).join('') + '</select>' +
      '<div class="xp-density" role="group" aria-label="Row density">' +
      '<button type="button" class="xp-btn" data-xp-density="comfortable" aria-pressed="false" title="Comfortable rows">Comfortable</button>' +
      '<button type="button" class="xp-btn" data-xp-density="compact" aria-pressed="false" title="Compact rows">Compact</button>' +
      '</div>' +
      '<button type="button" class="xp-btn xp-gold" data-tb-open title="Open your toolbox (t)" aria-label="Open your toolbox">🧰<span class="tb-badge" data-toolbox-count></span></button>' +
      '</div>' +
      '<span class="xp-count" id="xp-count" role="status" aria-live="polite" aria-atomic="true"></span>' +
      '</div>' +
      '<div class="xp-compare-tray" data-xp-compare-tray hidden><p data-xp-compare-status role="status" aria-live="polite"></p><div data-xp-compare-items></div><button type="button" class="xp-btn xp-gold" data-xp-compare-open disabled>Compare tools</button><button type="button" class="xp-btn" data-xp-compare-clear>Clear</button></div>' +
      (state.mode === 'json'
        ? '<div class="xp-facets" role="group" aria-label="Filter by category" data-xp-facets></div>'
        : '') +
      '<p class="xp-hint">Keyboard: <kbd>/</kbd> search · <kbd>j</kbd>/<kbd>k</kbd> move · <kbd>x</kbd> details · <kbd>b</kbd> add to toolbox · <kbd>Enter</kbd> open · <kbd>t</kbd> toolbox</p>';
  }

  /* The category chips live *inside* the sticky bar, so a visitor scrolling
     through 1,206 rows can still narrow them without scrolling back to the
     top. (`[data-xp-facets]` is created by toolbarHTML for the JSON mode; the
     static pages have a category of their own and no chips.) */
  function facetHTML() {
    if (state.mode !== 'json' || categoryCounts.length < 2) return '';
    var html = '<button type="button" class="xp-facet" data-xp-cat="" aria-pressed="' + (!state.cat) + '">All <span class="xp-facet-n">' + state.rows.length + '</span></button>';
    var top = categoryCounts.slice().sort(function (a, b) { return b.count - a.count; });
    top.forEach(function (c) {
      html += '<button type="button" class="xp-facet" data-xp-cat="' + esc(c.name) + '" aria-pressed="' + (state.cat === c.name) + '">' +
        esc(c.name) + ' <span class="xp-facet-n">' + c.count + '</span></button>';
    });
    return html;
  }

  /* ---------------------------------------------------------------- rows */
  function previewButton(title) {
    var expanded = !document.body.classList.contains('xp-compact');
    return '<button type="button" class="xp-icon" data-xp-details aria-expanded="' + expanded + '" title="' + (expanded ? 'Hide preview' : 'Show preview') + '" aria-label="' + (expanded ? 'Hide preview for ' : 'Show preview for ') + esc(title) + '">' + (expanded ? '▾' : '▸') + '</button>';
  }

  function ensurePreviewContext(desc) {
    if (!desc || desc.querySelector('.xp-preview-context')) return;
    var note = document.createElement('span');
    note.className = 'xp-preview-context';
    note.textContent = 'Browser-based. Check how it handles data before sensitive use.';
    desc.insertBefore(note, desc.querySelector('.xp-meta'));
  }

  function compareButton(row) {
    var selected = !!(window.mpCompare && window.mpCompare.has(row.slug));
    var full = !!(window.mpCompare && window.mpCompare.count() >= 3 && !selected);
    return '<button type="button" class="xp-icon" data-xp-compare="' + esc(row.slug) + '" data-xp-title="' + esc(row.title) + '" aria-pressed="' + selected + '"' + (full ? ' disabled' : '') + ' title="' + (selected ? 'Remove from comparison' : 'Compare this tool') + '" aria-label="' + (selected ? 'Remove ' : 'Add ') + esc(row.title) + ' ' + (selected ? 'from' : 'to') + ' comparison">↔</button>';
  }

  var searchAssistPromise = null;
  function loadSearchAssist(query) {
    if (!query) return;
    function render() {
      if (window.mpSearchAssist && !visible().length && state.q) window.mpSearchAssist.render(els.list, state.q, state.rows);
    }
    if (window.mpSearchAssist) { render(); return; }
    if (!searchAssistPromise) {
      var source = document.querySelector('script[src*="explore.js"]');
      var url = new URL('search-assist.js', source ? source.src : location.href);
      if (source) url.search = new URL(source.src).search;
      searchAssistPromise = new Promise(function (resolve) {
        var script = document.createElement('script'); script.src = url.href;
        script.onload = resolve; script.onerror = resolve; document.head.appendChild(script);
      });
    }
    searchAssistPromise.then(render);
  }

  var compareLoadPromise = null;
  function loadCompareTools() {
    if (window.mpCompare) return Promise.resolve(window.mpCompare);
    if (compareLoadPromise) return compareLoadPromise;
    var script = document.querySelector('script[src*="explore.js"]');
    var url = new URL('compare-tools.js', script ? script.src : location.href);
    if (script) url.search = new URL(script.src).search;
    compareLoadPromise = new Promise(function (resolve, reject) {
      var node = document.createElement('script');
      node.src = url.href;
      node.onload = function () { resolve(window.mpCompare || null); };
      node.onerror = function () { compareLoadPromise = null; reject(new Error('Comparison tools could not load')); };
      document.head.appendChild(node);
    });
    return compareLoadPromise;
  }

  function displayTitle(title) {
    return String(title || '').replace(/^[^\w\s]+\s+/u, '');
  }

  function rowHTML(row, i) {
    var inBox = window.mpToolbox ? window.mpToolbox.has(row.slug) : false;
    var words = queryWords();
    var tags = row.tags.slice(0, 4).map(function (t) { return '<span class="xp-tag">#' + esc(t) + '</span>'; }).join(' ');
    return '<li class="xp-row" data-slug="' + esc(row.slug) + '" data-index="' + i + '" data-cat="' + esc(row.catName) + '">' +
      '<a class="xp-open" href="' + esc(row.url) + '" data-xp-open title="' + esc(row.title) + '">' +
      '<span class="xp-title">' + highlight(displayTitle(row.title), words) + '</span>' +
      '<span class="xp-cat">' + esc(row.catName) + '</span>' +
      '</a>' +
      '<div class="xp-actions">' +
      previewButton(row.title) +
      '<button type="button" class="xp-icon' + (inBox ? ' xp-in' : '') + '" data-toolbox-add="' + esc(row.slug) + '" data-toolbox-label="' + esc(row.title) + '" aria-pressed="' + inBox + '" title="' + (inBox ? 'Remove from my toolbox' : 'Save to my toolbox') + '" aria-label="' + (inBox ? 'Remove ' + esc(row.title) + ' from' : 'Save ' + esc(row.title) + ' to') + ' your toolbox">' + (inBox ? '✓' : '＋') + '</button>' +
      compareButton(row) +
      '</div>' +
      '<p class="xp-desc">' + esc(row.desc) +
      '<span class="xp-preview-context">Browser-based. Check how it handles data before sensitive use.</span>' +
      '<span class="xp-meta">' + (row.updated ? '<span>updated ' + esc(row.updated) + '</span>' : '') + tags +
      ' <a href="' + esc(row.url) + '" style="color:var(--xp-accent,#ffd700);">Open ' + esc(row.title) + ' →</a>' +
      '</span></p>' +
      '</li>';
  }

  function render(opts) {
    var list = visible();
    if (state.mode !== 'json' && state.staticRows) return renderStatic(list);
    var shown = Math.min(state.shown, list.length);
    var key = state.sort + '\n' + state.cat + '\n' + norm(state.q).trim();
    var append = !!(opts && opts.append && key === paintKey && shown > paintCount &&
      els.list && els.list.querySelector('.xp-row[data-slug]'));
    if (append) {
      var extra = '';
      for (var j = paintCount; j < shown; j++) extra += rowHTML(list[j], j);
      if (extra) {
        els.list.insertAdjacentHTML('beforeend', extra);
        keyboardRows = null;
      }
    } else if (!(key === paintKey && shown === paintCount && els.list && els.list.children.length)) {
      var html = '';
      for (var i = 0; i < shown; i++) html += rowHTML(list[i], i);
      els.list.innerHTML = html || '<li class="xp-row"><div class="xp-empty">' +
        '<strong>No exact matches.</strong><br>Try a broader phrase, or search for ' +
        '<button type="button" class="xp-btn" data-xp-suggest="calculator">calculator</button> ' +
        '<button type="button" class="xp-btn" data-xp-suggest="converter">converter</button> ' +
        '<button type="button" class="xp-btn" data-xp-suggest="timer">timer</button> ' +
        'or <a href="tools-index.html" style="color:var(--xp-accent,#ffd700);">browse the directory</a>.' +
        '</div></li>';
      resetCurrent();
      if (!list.length && state.q) loadSearchAssist(state.q);
    }
    paintKey = key;
    paintCount = shown;
    if (els.list.getAttribute('data-xp-total') !== String(list.length)) {
      els.list.setAttribute('data-xp-total', String(list.length));
    }

    if (els.count) {
      var countHTML = list.length === state.rows.length
        ? '<strong>' + fmt(state.rows.length) + '</strong> tools'
        : '<strong>' + fmt(list.length) + '</strong> of ' + fmt(state.rows.length) +
          (state.q ? ' for “' + esc(state.q) + '”' : '');
      if (els.countHTML !== countHTML) { els.count.innerHTML = countHTML; els.countHTML = countHTML; }
    }
    if (els.more) {
      var rest = list.length - shown;
      if (els.more.hidden !== (rest <= 0)) els.more.hidden = rest <= 0;
      var moreText = 'Show ' + Math.min(PAGE_SIZE, rest) + ' more' + (rest > PAGE_SIZE ? ' (' + rest + ' left)' : '');
      if (els.more.textContent !== moreText) els.more.textContent = moreText;
    }
    if (els.input && els.input.value !== state.q) els.input.value = state.q;
    if (els.field && els.field.classList.contains('xp-has-value') !== !!state.q) els.field.classList.toggle('xp-has-value', !!state.q);
    if (els.facets && facetStamp !== state.cat) {
      els.facets.innerHTML = facetHTML();
      facetStamp = state.cat;
      scheduleOverflowFades();
    }
    syncCatSelect();
    // New rows carry their saved state in rowHTML; toolbox.js owns changes
    // to existing buttons. Filtering is not a toolbox mutation.
  }

  /* Static lists keep every row in the DOM (they were in the served HTML to
     begin with) and toggle `hidden` on the ones that do not match. Group
     wrappers — tools.html's one section per category — disappear when none of
     their rows survive, so a filtered page never leaves empty headings behind.
     Category hubs opt out of the progressive reveal with
     `data-explore-reveal="all"`; their complete category stays visible after
     the shared enhancer runs. */
  function renderStatic(list) {
    /* Static lists hold every row the generator wrote (1,338 links for
       crawlers, for find-in-page, for a broken script). The two large
       directories lay out only as many as the visitor has asked for;
       `display:none` subtrees skip layout, so those indexes paint at the speed
       of their first screen while still containing the whole catalogue.
       Category hubs are smaller, focused pages, so they deliberately reveal
       all of their rows.

       The reveal is *per group*, not global: tools.html is one section per
       category with a TOC pointing at those headings, so a global "first 60 by
       title" would leave most categories empty and a handful overflowing.
       Within each category the list is A–Z, which is what the sort control
       says it does. */
    if (state.appliedSort !== state.sort) orderStatic();

    var groups = state.staticGroups;
    var revealed = state.staticRevealed;
    // The matching result is memoised. Repeated inputs (including the hero
    // and toolbar forwarding the same query) do not revisit 1,391 DOM rows.
    if (state.staticPaintList !== list || state.staticPaintShown !== state.shown ||
        state.staticPaintSort !== state.sort) {
      var wanted = Object.create(null);
      list.forEach(function (r) { wanted[r.slug] = true; });
      revealed = 0;
      groups.forEach(function (bucket) {
        var n = 0;
        bucket.items.forEach(function (item) {
          var matching = !!wanted[item.row.slug];
          var show = matching && n < state.shown;
          if (show) { n++; revealed++; }
          if (item.el.hidden !== !show) item.el.hidden = !show;
        });
        if (bucket.el.hidden !== (n === 0)) bucket.el.hidden = n === 0;
      });
      state.staticRevealed = revealed;
      state.staticPaintList = list;
      state.staticPaintShown = state.shown;
      state.staticPaintSort = state.sort;
      resetCurrent();
    }

    if (els.more) {
      var rest = list.length - revealed;
      if (els.more.hidden !== (rest <= 0)) els.more.hidden = rest <= 0;
      var moreText = 'Show ' + Math.min(PAGE_SIZE, rest) + ' more' +
        (rest > PAGE_SIZE ? ' (' + rest + ' left)' : '') +
        (groups.length > 1 ? ' in each category' : '');
      if (els.more.textContent !== moreText) els.more.textContent = moreText;
    }
    if (els.empty && els.empty.hidden !== (list.length > 0)) els.empty.hidden = list.length > 0;
    if (els.count) {
      var countHTML = list.length === state.rows.length
        ? '<strong>' + fmt(state.rows.length) + '</strong> tools' +
          (state.shown < state.rows.length ? ' · showing the first ' + state.shown + ' of each category' : '')
        : '<strong>' + fmt(list.length) + '</strong> of ' + fmt(state.rows.length) +
          (state.q ? ' for “' + esc(state.q) + '”' : '');
      if (els.countHTML !== countHTML) { els.count.innerHTML = countHTML; els.countHTML = countHTML; }
    }
    if (els.input && els.input.value !== state.q) els.input.value = state.q;
    if (els.field && els.field.classList.contains('xp-has-value') !== !!state.q) els.field.classList.toggle('xp-has-value', !!state.q);
    syncCatSelect();
  }

  /* Static lists sort by re-appending rows inside their own group: the DOM the
     generator wrote stays the DOM the visitor reads unless they ask for
     something else, and grouped lists (tools.html is one section per category,
     with a TOC pointing at those headings) keep their grouping, so the headings
     a visitor clicked to get here never move out from under them. */
  function orderStatic() {
    var compare = function (a, b) { return byTitle(a.row.title, b.row.title, state.sort); };
    state.staticLists.forEach(function (bucket) {
      bucket.items.sort(compare);
      bucket.items.forEach(function (item) { bucket.list.appendChild(item.el); });
    });
    // Reveal in the same order as the sorted DOM, not the original HTML.
    state.staticGroups.forEach(function (bucket) { bucket.items.sort(compare); });
    state.appliedSort = state.sort;
  }

  function syncToolboxButtons() {
    if (!window.mpToolbox) return;
    els.wrap.querySelectorAll('[data-toolbox-add]').forEach(function (btn) {
      var inBox = window.mpToolbox.has(btn.getAttribute('data-toolbox-add'));
      if (btn.classList.contains('xp-in') !== inBox) btn.classList.toggle('xp-in', inBox);
      if (btn.getAttribute('aria-pressed') !== String(inBox)) btn.setAttribute('aria-pressed', String(inBox));
      var label = btn.getAttribute('data-toolbox-label');
      if (label) {
        btn.setAttribute('aria-label', (inBox ? 'Remove ' + label + ' from' : 'Save ' + label + ' to') + ' your toolbox');
        btn.title = inBox ? 'Remove from my toolbox' : 'Save to my toolbox';
        btn.textContent = inBox ? '✓' : '＋';
      }
    });
  }

  /* -------------------------------------------------------------- url state */
  // Only what the visitor changed goes in the address. The default sort ('az')
  // is always set, so writing it turned every plain visit to / into /?sort=az:
  // reloading that address made wantsNow() true, which fetched and parsed the
  // 1 MB catalogue before first paint instead of at idle, and it was a
  // different navigation URL from / for the worker's cache.
  var DEFAULT_SORT = 'az';
  var pushState = debounce(function () {
    try {
      var params = new URLSearchParams(location.search);
      ['q', 'cat', 'sort'].forEach(function (k) {
        var v = state[k];
        if (k === 'sort' && v === DEFAULT_SORT) v = '';
        if (v) params.set(k, v); else params.delete(k);
      });
      var qs = params.toString();
      var next = location.pathname + (qs ? '?' + qs : '') + location.hash;
      if (next !== location.pathname + location.search + location.hash) history.replaceState(null, '', next);
    } catch (e) {}
  }, 350);

  function applyFromUrl() {
    try {
      var params = new URLSearchParams(location.search);
      if (params.get('q')) state.q = params.get('q');
      if (params.get('cat')) state.cat = resolveCategory(params.get('cat'));
      if (params.get('sort') && SORTS[params.get('sort')]) { state.sort = params.get('sort'); state.sortChosen = true; }
    } catch (e) {}
  }

  /* ------------------------------------------------------------- behaviour */
  function smoothScroll(el, block) {
    if (!el || !el.scrollIntoView) return;
    var reduced = false;
    try { reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) {}
    try { el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: block || 'start' }); }
    catch (e) { try { el.scrollIntoView(); } catch (e2) {} }
  }

  function setQuery(q, opts) {
    state.q = String(q || '');
    resetShown();
    if (state.mode === 'json' && !catalogueReady) {
      queuedQuery = state.q;
      syncOtherInputs(state.q);
      if (els.list) {
        els.list.innerHTML = '<li class="xp-row"><div class="xp-empty xp-pending">Searching the catalogue…</div></li>';
      }
      paintKey = '';
      paintCount = -1;
      var pending = ensureCatalogue();
      if (opts && opts.scroll && pending && pending.then) {
        pending.then(function () { if (els.wrap) smoothScroll(els.wrap, 'start'); });
      }
      return pending;
    }
    if (opts && opts.silent !== true) logSearch(state.q.trim(), visible().length);
    render();
    syncOtherInputs(state.q);
    if (opts && opts.scroll) smoothScroll(els.wrap, 'start');
    pushState();
  }

  // Category links from other pages carry the slug (?cat=home-and-diy) while
  // rows carry the display name ("Home & DIY"); resolve either to the name, so
  // a slug never filters the list down to nothing.
  function resolveCategory(name) {
    if (!name) return '';
    for (var i = 0; i < categoryCounts.length; i++) {
      if (categoryCounts[i].name === name) return name;
    }
    var slug = String(name).toLowerCase();
    for (var j = 0; j < categoryCounts.length; j++) {
      if (categoryCounts[j].slug === slug) return categoryCounts[j].name;
    }
    return name;
  }

  function setCategory(name) {
    state.cat = resolveCategory(name);
    resetShown();
    if (state.mode === 'json' && !catalogueReady) {
      ensureCatalogue();
      return;
    }
    render();
    pushState();
  }

  // The facets re-render from state on every render(); the <select> is built
  // once, so it needs syncing by hand — otherwise a ?cat= URL filters the
  // list while the dropdown claims "All categories".
  function syncCatSelect() {
    if (!els.bar) return;
    var select = els.bar.querySelector('#xp-cat');
    if (!select || select.value === state.cat) return;
    var known = state.cat === '';
    for (var o = 0; o < select.options.length; o++) {
      if (select.options[o].value === state.cat) { known = true; break; }
    }
    if (known) select.value = state.cat;
  }

  // The text the visitor has typed into any search box. It can be ahead of the
  // engine: the box's filter timer (80 ms) queues it only after a pause.
  function liveSearchText() {
    var ids = ['tool-search', 'stickySearchInput', 'mainSearchInput'];
    for (var i = 0; i < ids.length; i++) {
      var el = document.getElementById(ids[i]);
      if (el && el.value && el.value.trim()) return el.value;
    }
    return '';
  }

  function syncOtherInputs(value) {
    ['tool-search', 'stickySearchInput', 'mainSearchInput'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el && el.value !== value) el.value = value;
    });
    var clear = document.getElementById('mainSearchClear');
    if (clear) clear.style.display = value ? 'block' : 'none';
    // The featured list, trending list and category grid stay on the page
    // while you filter. Hiding them made search feel like the whole site had
    // collapsed to one box — the shelves are how people discover the other
    // 2,786 tools they did not type.
  }

  function focusInput() {
    if (els.input) { els.input.focus(); els.input.select(); return; }
    // The list filter does not exist until the catalogue arrives. / still has
    // to land somewhere, and the hero box is that somewhere.
    var hero = document.getElementById('tool-search') || document.getElementById('stickySearchInput');
    if (hero) hero.focus();
  }

  function clear() {
    if (els.bar) clearTimeout(els.bar._qt);
    setQuery('');
    if (state.cat) setCategory('');
  }

  function activateRow(li) {
    if (!li) return;
    var a = li.querySelector('[data-xp-open], a[href]');
    if (!a) return;
    logToolView(li.getAttribute('data-slug'), li.getAttribute('data-cat'));
    if (a.target === '_blank') window.open(a.href, '_blank', 'noopener');
    else location.href = a.href;
  }

  function move(delta) {
    var rows = navigableRows();
    if (!rows.length) return;
    var next = Math.max(0, Math.min(rows.length - 1, state.current + delta));
    var row = rows[next];
    state.current = next;
    if (currentElement !== row) {
      if (currentElement) currentElement.classList.remove('xp-current');
      currentElement = row;
      row.classList.add('xp-current');
    }
    // The gold row is a visual cue, but a screen reader needs to hear the
    // actual link too. Move focus on keyboard navigation instead of leaving
    // it on the filter or on the page body while j/k changes the selection.
    var link = row.querySelector('[data-xp-open], a[href]');
    if (link && typeof link.focus === 'function') {
      try { link.focus({ preventScroll: true }); }
      catch (e) { link.focus(); }
    }
    // Instant. Smooth scrolling on every j/k press queues animations and
    // makes a launcher feel late.
    try { row.scrollIntoView({ block: 'nearest', behavior: 'auto' }); }
    catch (e) { try { row.scrollIntoView(); } catch (e2) {} }
  }

  function navigableRows() {
    if (!keyboardRows) keyboardRows = els.list.querySelectorAll('.xp-row[data-slug]:not([hidden])');
    return keyboardRows;
  }

  function resetCurrent() {
    if (currentElement) currentElement.classList.remove('xp-current');
    currentElement = null;
    keyboardRows = null;
    state.current = -1;
  }

  function currentRow() {
    var rows = navigableRows();
    return state.current >= 0 && state.current < rows.length ? rows[state.current] : null;
  }

  function toggleDetails(row) {
    if (!row) return;
    var desc = row.querySelector('.xp-desc');
    var btn = row.querySelector('[data-xp-details]');
    if (!desc) return;
    // Two densities, one control. In compact density the description is hidden
    // by CSS and `.xp-open-row` reveals it; in comfortable density it is shown
    // and `.xp-collapsed` tucks it away. Either way the button means "show me
    // more about this row" and it works.
    var compact = document.body.classList.contains('xp-compact');
    var expanded = btn ? btn.getAttribute('aria-expanded') !== 'true' :
      (compact ? !row.classList.contains('xp-open-row') : !row.classList.contains('xp-collapsed'));
    row.classList.toggle('xp-open-row', compact && expanded);
    row.classList.toggle('xp-collapsed', !compact && !expanded);
    if (expanded) ensurePreviewContext(desc);
    if (btn) {
      var savedLabel = row.querySelector('[data-toolbox-label]');
      var titleEl = row.querySelector('.xp-title');
      var title = savedLabel ? savedLabel.getAttribute('data-toolbox-label') : (titleEl ? titleEl.textContent.trim() : 'this tool');
      btn.setAttribute('aria-expanded', String(expanded));
      btn.setAttribute('aria-label', (expanded ? 'Hide preview for ' : 'Show preview for ') + title);
      btn.title = expanded ? 'Hide preview' : 'Show preview';
      btn.textContent = expanded ? '▾' : '▸';
    }
  }

  function setDensity(kind) {
    var body = document.body;
    body.classList.toggle('xp-compact', kind === 'compact');
    document.querySelectorAll('[data-xp-density]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', String(btn.getAttribute('data-xp-density') === kind));
    });
    try { localStorage.setItem('density', kind); } catch (e) {}
  }

  // Reading localStorage can itself throw (blocked cookies, private mode in
  // some browsers) — and both call sites run before the first render, so an
  // unguarded read here would kill the whole list.
  function savedDensity() {
    try { return localStorage.getItem('density') === 'compact' ? 'compact' : 'comfortable'; }
    catch (e) { return 'comfortable'; }
  }

  var wired = false;
  function wire() {
    // Once per page. finish() can run again after a failed attempt (a retry
    // that succeeds), and wiring twice would double every keyboard shortcut,
    // facet click and "show more".
    if (wired) return;
    wired = true;
    // Toolbar
    els.bar.addEventListener('input', function (e) {
      if (e.target.id !== 'xp-input') return;
      var value = e.target.value;
      if (els.field) els.field.classList.toggle('xp-has-value', !!value);
      clearTimeout(els.bar._qt);
      els.bar._qt = setTimeout(function () { setQuery(value); }, 80);
    });
    // Safari/iOS: the keyboard Search key and the native field-clear control
    // fire `search`, not always a keydown Enter. Flush the pending debounce so
    // the list matches what is in the box before the visitor looks away.
    els.bar.addEventListener('search', function (e) {
      if (e.target.id !== 'xp-input') return;
      clearTimeout(els.bar._qt);
      setQuery(e.target.value);
    });
    els.bar.addEventListener('change', function (e) {
      if (e.target.id === 'xp-sort') { state.sort = e.target.value; state.sortChosen = true; resetShown(); render(); pushState(); }
      if (e.target.id === 'xp-cat') { setCategory(e.target.value); }
    });
    els.bar.addEventListener('click', function (e) {
      if (e.target.closest('[data-xp-clear]')) { clear(); focusInput(); }
      var dens = e.target.closest('[data-xp-density]');
      if (dens) setDensity(dens.getAttribute('data-xp-density'));
      if (e.target.closest('[data-tb-open]') && window.mpToolbox) window.mpToolbox.open();
    });

    // Facets (re-rendered, so delegate from the wrapper)
    els.wrap.addEventListener('click', function (e) {
      var chip = e.target.closest('[data-xp-cat]');
      if (chip) setCategory(chip.getAttribute('data-xp-cat'));
      var sug = e.target.closest('[data-xp-suggest]');
      if (sug) { setQuery(sug.getAttribute('data-xp-suggest'), { scroll: true }); focusInput(); }
    });

    // Rows
    els.list.addEventListener('click', function (e) {
      var row = e.target.closest('.xp-row');
      if (!row) return;
      if (e.target.closest('[data-toolbox-add]')) return;   // toolbox.js owns that
      var compare = e.target.closest('[data-xp-compare]');
      if (compare) {
        if (!window.mpCompare) {
          e.preventDefault();
          var slug = compare.getAttribute('data-xp-compare');
          var item = state.rows.filter(function (candidate) { return candidate.slug === slug; })[0];
          loadCompareTools().then(function (api) { if (api && item) api.toggle(item); }).catch(function () {
            var tray = document.querySelector('[data-xp-compare-tray]');
            var status = document.querySelector('[data-xp-compare-status]');
            if (tray) tray.hidden = false;
            if (status) status.textContent = 'Comparison could not load. Try selecting the tool again.';
          });
        }
        return;
      }
      if (e.target.closest('[data-xp-details]')) { toggleDetails(row); return; }
      var a = e.target.closest('[data-xp-open]');
      if (a) {
        var titleEl = row.querySelector('.xp-title');
        logToolView(row.getAttribute('data-slug'), row.getAttribute('data-cat'), titleEl ? titleEl.textContent : '');
      }
    });

    if (els.more) els.more.addEventListener('click', function () {
      state.shown += PAGE_SIZE;
      render({ append: true });
    });

    // Keyboard
    document.addEventListener('keydown', function (e) {
      if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
      if (isTyping(e.target)) {
        if (e.target.id === 'xp-input' && (e.key === 'Escape' || e.key === 'Enter')) {
          clearTimeout(els.bar && els.bar._qt);
          if (e.key === 'Escape') { clear(); e.target.blur(); return; }
          e.preventDefault();
          setQuery(e.target.value);
          var hits = visible();
          if (hits.length === 1) { location.href = hits[0].url; return; }
          if (hits.length > 1) { e.target.blur(); move(1); }
        }
        return;
      }
      if (e.key === '/') { e.preventDefault(); focusInput(); return; }
      if (e.key === 'j') { e.preventDefault(); move(1); return; }
      if (e.key === 'k') { e.preventDefault(); move(-1); return; }
      if (e.key === 'x') { e.preventDefault(); toggleDetails(currentRow()); return; }
      if (e.key === 'b') {
        var row = currentRow();
        if (row && window.mpToolbox) {
          e.preventDefault();
          var slug = row.getAttribute('data-slug');
          window.mpToolbox.toggle(slug);
        }
        return;
      }
      if (e.key === 'Enter') {
        var cur = currentRow();
        if (cur) { e.preventDefault(); activateRow(cur); }
      }
    });

    // Escape closes an expanded row before anything else.
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      var open = els.list.querySelector('.xp-row.xp-open-row');
      if (open && !isTyping(e.target)) toggleDetails(open);
    });

    // toolbox.js paints all saved buttons once per mutation, including these.
    // Subscribing here too would scan the whole directory a second time.
  }

  /* ----------------------------------------------------------------- boot */
  function mount(container) {
    state.mode = container.getAttribute('data-explore');
    els.wrap = container.parentNode;
    els.container = container;
    els.more = container.parentNode.querySelector('[data-xp-more]');
    // A category page is a complete, focused catalogue, not a preview of one.
    // Keep the progressive reveal for the two large directory surfaces, but
    // never hide valid category rows just because this shared enhancer ran.
    state.revealAll = state.mode !== 'json' &&
      (container.getAttribute('data-explore-reveal') === 'all' ||
       // Older cached category HTML has the category marker even if it has not
       // received the new explicit attribute yet. Treat it as complete too, so
       // a mixed deploy can never regress to the truncated view.
       container.hasAttribute('data-cat-name'));
    resetShown();

    // The toolbar sits directly above the list it filters.
    var bar = document.createElement('div');
    bar.className = 'xp-bar';
    bar.setAttribute('role', 'search');
    container.parentNode.insertBefore(bar, container);
    els.bar = bar;

    if (state.mode === 'json') {
      // Nothing to keep: the rows are built here a page at a time.
      container.innerHTML = '';
      var list = document.createElement('ul');
      list.className = 'xp-list';
      container.appendChild(list);
      els.list = list;
    } else {
      // The rows are already in the served HTML. The container itself is the
      // list, so filtering decorates and hides rather than rebuilding — which
      // is what keeps a no-JS visitor's page identical to the served file.
      els.list = container;
      var empty = document.createElement('div');
      empty.className = 'xp-empty';
      empty.hidden = true;
      empty.innerHTML = '<strong>No exact matches.</strong><br>Try a shorter or different phrase, or ' +
        '<a href="index.html" style="color:var(--xp-accent,#ffd700);">search the whole catalogue</a>.';
      container.parentNode.insertBefore(empty, container.nextSibling);
      els.empty = empty;
    }

    /* The category chips live *inside* the sticky bar (see toolbarHTML), not
       beside it: they filter the list, so they have to stay reachable while
       the visitor is reading it. `els.facets` is picked up after the bar is
       rendered — for the static pages there are none, and the guards below
       handle that.

       Measuring the chrome the bar must clear does not wait for the catalogue
       to land: what is above the list is in the served HTML. */
    watchStickyOffset();

    // "Show more" is created when the page did not ship one. Static pages have
    // all their rows already, so only the JSON mode needs it.
    if (!els.more) {
      var more = document.createElement('button');
      more.type = 'button';
      more.className = 'xp-more';
      more.setAttribute('data-xp-more', '');
      more.hidden = true;
      container.parentNode.insertBefore(more, container.nextSibling);
      els.more = more;
    }

    if (state.mode === 'json') {
      /* The catalogue is a few hundred kilobytes. It must not compete with
         first paint. Load it when the visitor is about to need it: a deep
         link, a search, the list scrolling into view, or the browser going
         idle. A search that arrives first is queued, not dropped. */
      catalogueReady = false;
      catalogueLoading = false;
      catalogueFailed = false;
      var loading = null;
      var failed = false;
      var pageHiding = false;
      window.addEventListener('pagehide', function () { pageHiding = true; });
      function wantsNow() {
        try {
          var params = new URLSearchParams(location.search);
          return !!(params.get('q') || params.get('cat') || params.get('sort'));
        } catch (e) { return false; }
      }
      function finish(data) {
        // Validate before touching any state: a truncated or malformed
        // response (a captive portal's HTML, a half-written cache entry) must
        // land in fail() with the page exactly as it was, not half-mounted.
        if (state.catalogueTransform) data = state.catalogueTransform(data);
        if (!data || !Array.isArray(data.tools) || !data.tools.length || !Array.isArray(data.categories)) {
          throw new Error('catalogue payload is malformed');
        }
        var nextRows = data.tools.filter(function (t) { return t && t.slug && t.title; }).map(rowFromTool);
        if (!nextRows.length) throw new Error('catalogue has no usable rows');
        loading = null;
        catalogueLoading = false;
        catalogueReady = true;
        failed = false;
        catalogueFailed = false;
        state.rows = nextRows;
        categoryCounts = data.categories.filter(Boolean).map(function (c) { return { name: c.name, count: c.count, slug: c.slug }; });
        bar.innerHTML = toolbarHTML();
        els.input = bar.querySelector('#xp-input');
        els.field = bar.querySelector('.xp-field');
        els.count = bar.querySelector('#xp-count');
        els.countHTML = null;
        els.facets = bar.querySelector('[data-xp-facets]');
        facetStamp = null;
        paintKey = '';
        paintCount = -1;
        if (queuedQuery == null) applyFromUrl();
        else state.q = queuedQuery;
        // Typing during the catalogue fetch lives only in the boxes until the
        // filter timer queues it. Without this, the empty engine state was
        // written over the visitor's words: on a fast connection "BMI" showed
        // as "I" or as nothing. The text already in the box is the query.
        if (!state.q) state.q = liveSearchText();
        wire();
        setDensity(savedDensity());
        render();
        if (state.q) logSearch(state.q.trim(), visible().length);
        syncOtherInputs(state.q);
        pushState();
        document.dispatchEvent(new CustomEvent('mp:explore-ready'));
      }
      function fail() {
        // Re-armed, not dead. `loading` used to keep the rejected promise and
        // `catalogueReady` claimed success, so one failed fetch meant the list
        // could never appear without a reload — the next search just replayed
        // the same settled promise against zero rows. Now the next search,
        // scroll or tap retries the fetch, and the list itself says what
        // happened, with a retry next to the directory link.
        loading = null;
        catalogueLoading = false;
        catalogueReady = false;
        failed = true;
        catalogueFailed = true;
        paintKey = '';
        paintCount = -1;
        bar.innerHTML = '<span class="xp-count">The full list could not load here. ' +
          '<a href="tools-index.html" style="color:var(--xp-accent,#ffd700);">Open the plain directory →</a></span>';
        if (els.list) {
          els.list.innerHTML = '<li class="xp-row"><div class="xp-empty">' +
            '<strong>The list could not load.</strong><br>Check your connection, then ' +
            '<button type="button" class="xp-btn" data-xp-retry>try again</button> or ' +
            '<a href="tools-index.html" style="color:var(--xp-accent,#ffd700);">browse the plain directory</a>.' +
            '</div></li>';
        }
      }
      function loadCatalogue() {
        if (catalogueReady) return Promise.resolve();
        if (loading) return loading;
        // The abort window spans the fetch AND the body read: headers that
        // arrive with a body that never follows are the same hang from the
        // visitor's side. Without AbortController (very old browsers) this is
        // a plain fetch — the worker's own bound is still the backstop.
        var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
        var timedOut = false;
        var timer = ctrl ? setTimeout(function () { timedOut = true; ctrl.abort(); }, CATALOGUE_TIMEOUT_MS) : null;
        var clearTimer = function () { if (timer) { clearTimeout(timer); timer = null; } };
        catalogueLoading = true;
        catalogueFailed = false;
        loading = fetch(state.catalogueUrl || 'tools-index.json', ctrl ? { signal: ctrl.signal } : undefined)
          .then(function (r) { return r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status)); })
          .then(function (data) { clearTimer(); finish(data); })
          .catch(function (err) {
            clearTimer();
            // Leaving the page (clicking a tool) aborts in-flight subresources:
            // do not poison bfcache with an error banner for the Back button.
            if (!timedOut && pageHiding) {
              loading = null;
              catalogueLoading = false;
              return;
            }
            // Network, HTTP, malformed payload or a throw while building the
            // list: every one of them ends in the same honest state — a
            // retry and the plain directory — never a blank or frozen list.
            try { if (window.console) console.warn('[explore] catalogue:', err && err.message ? err.message : err); } catch (e) {}
            fail(err);
          });
        return loading;
      }
      ensureCatalogue = loadCatalogue;
      // A connection that comes back heals the list on its own: no reload,
      // no hunting for the retry button.
      window.addEventListener('online', function () {
        if (failed && !catalogueReady) loadCatalogue();
      });
      /* Intent: a visitor who focuses or taps the search box, or a popular
         chip, is about to search. Starting the catalogue then, rather than on
         their first keystroke, hides most of its download behind the time it
         takes to type a word. `pointerover` is deliberately excluded so a
         cursor sweeping across the hero toward a Featured tool never kicks off
         a 779 KB download right before navigation. */
      var INTENT = '#tool-search, #stickySearchInput, .popular-chip:not(.surprise-chip), .hero-search, [data-xp-warm]';
      var onIntent = function (e) {
        if (catalogueReady || loading) return;
        var t = e.target;
        if (t && t.nodeType === 1 && t.closest && t.closest(INTENT)) loadCatalogue();
      };
      ['focusin', 'pointerdown', 'touchstart'].forEach(function (type) {
        document.addEventListener(type, onIntent, { capture: true, passive: true });
      });
      // Retry for a failed catalogue load: delegated from the wrapper because
      // fail() replaces both the bar and the list contents, while the wrapper
      // itself is stable across failure and success. A tap while a fetch is
      // already in flight just rejoins it (loadCatalogue dedupes on `loading`).
      els.wrap.addEventListener('click', function (e) {
        if (!e.target.closest || !e.target.closest('[data-xp-retry]')) return;
        e.preventDefault();
        bar.innerHTML = '<span class="xp-count">Loading the full list…</span>';
        if (els.list) els.list.innerHTML = '<li class="xp-row"><div class="xp-empty xp-pending">Loading the catalogue…</div></li>';
        paintKey = '';
        paintCount = -1;
        loadCatalogue();
      });
      if (wantsNow()) return loadCatalogue();
      bar.innerHTML = '<span class="xp-count">The full list loads as you reach it.</span>';
      /* Nothing is fetched until the visitor is close to the list, or asks for
         it. That is the whole bandwidth decision, and it is measured: the
         home page is 501 KB over the wire with the catalogue fetched at idle
         and 253 KB without it, and on a throttled phone (4x CPU, 1.6 Mbps)
         the difference is 3.2 s of load and 776 ms of blocked main thread
         against 761 ms and almost none. 210 KB of JSON is 42% of the page to
         fill a section four screens down that most visits never reach.

         An earlier revision fetched at idle with a 600 ms bound, because the
         700 px observer below could leave the box visibly empty for a second
         or two. The fix for that is a *wider* margin, not an eager fetch: at
         1500 px the download starts a screen and a half before the section
         can be seen, so it is either ready on arrival or has the same head
         start it used to get. The intent listeners above (search focus,
         pointer, popular chips) and wantsNow() (a shared ?q= link) still
         start it immediately for anyone who is actually looking for it.
         Deduped by loadCatalogue's own `loading`. */
      var section = document.getElementById('all-tools-section') || container;
      var begin = function () { loadCatalogue(); };
      var io = null;
      function armObserver() {
        if (io) { try { io.disconnect(); } catch (e) {} io = null; }
        if (!window.IntersectionObserver) return;
        var currentIo = new IntersectionObserver(function (entries) {
          for (var i = 0; i < entries.length; i++) {
            if (!entries[i].isIntersecting) continue;
            currentIo.disconnect();
            if (io === currentIo) io = null;
            loadCatalogue();
            return;
          }
        }, { rootMargin: '1500px 0px' });
        io = currentIo;
        currentIo.observe(section);
      }
      if (window.IntersectionObserver) {
        armObserver();
      } else {
        // No observer (very old browser): the list is what the page is for.
        window.addEventListener('load', begin, { once: true });
      }
      // A deep link to the catalogue, or the back/forward cache restoring a
      // scroll position inside it, is an explicit request for the list.
      var hashWantsIt = function () {
        var h = location.hash || '';
        return h === '#all-tools-section' || h === '#all-tools' || h === '#explore';
      };
      if (hashWantsIt()) loadCatalogue();
      window.addEventListener('hashchange', function () { if (hashWantsIt()) loadCatalogue(); });
      window.addEventListener('pageshow', function (e) {
        pageHiding = false;
        if (!e.persisted || catalogueReady || loading) return;
        var activeSearch = wantsNow() || hashWantsIt()
          || !!(queuedQuery && String(queuedQuery).trim())
          || !!(state.q && String(state.q).trim());
        if (activeSearch) {
          if (failed) {
            failed = false;
            catalogueFailed = false;
            bar.innerHTML = '<span class="xp-count">Loading the full list…</span>';
            if (els.list) els.list.innerHTML = '<li class="xp-row"><div class="xp-empty xp-pending">Loading the catalogue…</div></li>';
          }
          loadCatalogue();
        } else if (failed) {
          // A previous navigation aborted an in-flight background fetch before
          // pagehide fired: restore the resting state and re-arm proximity.
          failed = false;
          catalogueFailed = false;
          bar.innerHTML = '<span class="xp-count">The full list loads as you reach it.</span>';
          if (els.list) els.list.innerHTML = '';
          armObserver();
        }
      });
      return Promise.resolve();
    }

    // Static mode: the rows are already in the served HTML, so nothing is
    // fetched and nothing is re-rendered. The generator writes the same row
    // markup the JSON mode does; this adds only what needs script (the ＋ and
    // the details toggle) and then filters by hiding rows.
    var rows = [];
    var catName = container.getAttribute('data-cat-name') || '';
    // The generator once stringified an object here ("[object Object]"); never
    // let a bad attribute become every row's category again.
    if (catName === '[object Object]') catName = '';
    container.querySelectorAll('.xp-row[data-slug]').forEach(function (el) {
      var row = rowFromElement(el, catName);
      if (row) rows.push({ el: el, row: row });
    });
    state.rows = rows.map(function (r) { return r.row; });
    state.staticRows = rows;
    // Structural references are fixed for this served page. Cache both group
    // wrappers and each row's own list once, not on every filter/sort.
    var groups = [], lists = [];
    rows.forEach(function (item) {
      var groupEl = item.el.closest('[data-xp-group]') || container;
      var listEl = item.el.parentNode || container;
      var group = null, list = null;
      groups.forEach(function (bucket) { if (bucket.el === groupEl) group = bucket; });
      lists.forEach(function (bucket) { if (bucket.list === listEl) list = bucket; });
      if (!group) { group = { el: groupEl, items: [] }; groups.push(group); }
      if (!list) { list = { list: listEl, items: [] }; lists.push(list); }
      group.items.push(item);
      list.items.push(item);
    });
    state.staticGroups = groups;
    state.staticLists = lists;
    var cats = {};
    rows.forEach(function (item) { if (item.row.catName) cats[item.row.catName] = true; });
    state.multiCategory = Object.keys(cats).length > 1;
    categoryCounts = [{ name: catName || 'Tools', count: state.rows.length }];
    bar.innerHTML = toolbarHTML();
    els.input = bar.querySelector('#xp-input');
    els.field = bar.querySelector('.xp-field');
    els.count = bar.querySelector('#xp-count');
    els.countHTML = null;
    els.facets = bar.querySelector('[data-xp-facets]');
    applyFromUrl();
    wire();
    setDensity(savedDensity());

    // Decorate the served rows in place. Everything here is additive: the row
    // is already a working link, so a visitor whose script failed still has the
    // full index.
    rows.forEach(function (item, idx) {
      var li = item.el;
      var a = li.querySelector('a[href]');
      /* A category chip says which category a row belongs to — useful on the
         index, noise on a page that is that category. So: only when the row
         has a category and the list shows more than one, and never when the
         page already grouped it under a heading. */
      var showCat = item.row.catName && !li.closest('[data-xp-group]') && state.multiCategory;
      if (a && showCat && !li.querySelector('.xp-cat')) {
        var cat = document.createElement('span');
        cat.className = 'xp-cat';
        cat.textContent = item.row.catName;
        a.appendChild(cat);
      }
      if (!li.querySelector('[data-toolbox-add]')) {
        var actions = document.createElement('div');
        actions.className = 'xp-actions';
        actions.innerHTML = previewButton(item.row.title) +
          '<button type="button" class="xp-icon" data-toolbox-add="' + esc(item.row.slug) + '" data-toolbox-label="' + esc(item.row.title) + '" aria-pressed="false" title="Save to my toolbox" aria-label="Save ' + esc(item.row.title) + ' to your toolbox">＋</button>';
        li.appendChild(actions);
      }
      ensurePreviewContext(li.querySelector('.xp-desc'));
      li.setAttribute('data-index', String(idx));
    });
    syncToolboxButtons();
    render();
    document.dispatchEvent(new CustomEvent('mp:explore-ready'));
    return Promise.resolve();
  }

  function start() {
    // Before the list guard: the home page's shelves need a mouse path even on
    // a page where the list itself failed to mount.
    watchShelves();
    var containers = document.querySelectorAll('[data-explore]');
    if (!containers.length) return;
    // One engine per page: the first container is the list. (Category pages and
    // tools.html each ship exactly one; the home page has exactly one.)
    mount(containers[0]);
  }

  window.mpExplore = {
    // opts.quiet filters without scrolling: the home page's hero box filters
    // on every keystroke, and scrolling there would yank the box away mid-word.
    filter: function (q, opts) { return setQuery(q, { scroll: !(opts && opts.quiet) }); },
    setCategory: setCategory,
    focusInput: focusInput,
    clear: clear,
    // A copy: visible() is memoised, and a caller must never be able to
    // mutate the cached result.
    rows: function () { return visible().slice(); },
    // Whether the rows are actually loaded (the home page's catalogue can
    // still be in flight, or have failed). home-core.js uses this to send a
    // search to the full directory instead of reporting "No matches" for a
    // list that never arrived.
    ready: function () { return catalogueReady; },
    loading: function () { return catalogueLoading; },
    failed: function () { return catalogueFailed; },
    warm: function () { return ensureCatalogue(); },
    state: state
  };

  // Popular chip fallback — the hero's \"Popular: BMI, Loan, …\" shortcuts are outside
  // the explore container and historically had no handler at all. home-core.js now
  // owns them on the home page; this delegated fallback keeps them working if that
  // file is blocked or fails to load, and is harmless as a duplicate because
  // filter() with the same query is idempotent.
  document.addEventListener('click', function (e) {
    var chip = e.target.closest && e.target.closest('.popular-chip');
    if (!chip || chip.id === 'heroSurpriseBtn' || chip.classList.contains('surprise-chip')) return;
    if (e.defaultPrevented) return;
    // Recent-tool chips are real browse links, not search shortcuts.
    if (chip.tagName === 'A' && !chip.hasAttribute('data-query')) return;
    var q = chip.getAttribute('data-query') || chip.textContent.trim();
    if (!q) return;
    if (window.mpExplore && window.mpExplore.state && window.mpExplore.state.q === q) return;
    ['tool-search', 'stickySearchInput', 'xp-input'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.value = q;
    });
    var clear = document.getElementById('mainSearchClear');
    if (clear) clear.style.display = q ? 'block' : 'none';
    if (window.mpExplore) {
      e.preventDefault();
      // Match home-core's chip path: filter quietly, then perform one scroll
      // after the catalogue is ready instead of starting two animations.
      var pending = window.mpExplore.filter(q, { quiet: true });
      var scrollToResults = function () {
        var section = document.getElementById('all-tools-section');
        if (section && typeof section.scrollIntoView === 'function') smoothScroll(section, 'start');
      };
      if (pending && typeof pending.then === 'function') pending.then(scrollToResults);
      else scrollToResults();
    }
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
