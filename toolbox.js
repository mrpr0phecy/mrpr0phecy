/* toolbox.js — the visitor's own toolbox: a saved list, not a running grid.
   ---------------------------------------------------------------------------
   What this replaced
   ------------------
   The old toolbox held *live* tools. Adding a tool meant mounting its card in
   the panel, which meant the panel could only ever be offered on the page that
   already had the whole catalogue loaded and could only hold a handful of
   tools before it became a second copy of the site's heaviest page.

   This one stores what a toolbox actually needs — the slugs — and renders them
   as an expandable list. That makes it:
     - cheap (a few hundred bytes in localStorage, no tool code);
     - portable (the same panel works on the home page, the index, the
       directory and all 29 category pages);
     - shareable (a toolbox is a list of slugs, so it fits in a URL);
     - durable (it survives a tool being parked, rewired or rewritten).

   Storage key: `mp.toolbox.v1` — deliberately *not* an `__mp_` key, which are
   reserved for site instrumentation (docs/INSTRUMENTATION.md).

   Nothing here leaves the device. There is no account, no sync and no fetch of
   anything but `cards/cards-lite.json` — and that one is only fetched when the
   visitor reaches for the toolbox (see warm()), because the panel is closed at
   first paint and the badge counts slugs, not names.

   Public API (used by explore.js and by anything that wants a ＋ button):
     mpToolbox.has(slug) / add(slug) / remove(slug) / toggle(slug)
     mpToolbox.slugs() / replace(slugs) / count() / clear()
     mpToolbox.subscribe(fn)        → fn(slugs) on every change
     mpToolbox.open()               → open the panel
     mpToolbox.toast(msg)           → the shared little confirmation
*/
(function () {
  'use strict';

  var KEY = 'mp.toolbox.v1';
  var PANEL_ID = 'toolbox';
  // Slugs are [a-z0-9-]; anything else arriving from storage, an import or a
  // shared link is corruption or garbage, never a tool. One helper so every
  // intake agrees — and every intake dedupes, so a list is always a set.
  var SLUG_RE = /^[a-z0-9][a-z0-9-]{0,80}$/;
  function cleanSlugs(list) {
    if (!Array.isArray(list)) return [];
    var out = [], seen = Object.create(null);
    for (var i = 0; i < list.length && out.length < 500; i++) {
      var s = list[i];
      if (typeof s === 'string' && SLUG_RE.test(s) && !seen[s]) {
        seen[s] = true;
        out.push(s);
      }
    }
    return out;
  }
  var slugs = [];
  var membership = null;
  var panelPaint = null;
  var byslug = null;                 // slug → { name, title, category } from cards-lite.json
  var litePromise = null;
  // The lookup fetch carries its own abort window, spanning headers and body:
  // a stalled download must degrade the panel to raw slugs, not leave it
  // hanging on its first paint. Same contract as the list's catalogue fetch.
  var LITE_TIMEOUT_MS = 12000;
  var listeners = [];
  var groupState = {};               // category → open? remembered for this visit
  var lastToolboxOpener = null;      // restored when a dialog closes
  var toolboxQuery = '';              // saved-tool search survives panel rerenders
  var lastFilterQuery = '';
  var preSearchGroupState = null;

  /* ---------------------------------------------------------------- storage */
  function read() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return [];
      return cleanSlugs(JSON.parse(raw));
    } catch (e) { return []; }
  }
  // Whether storage is the source of truth right now. In private mode (or
  // when the quota is full) the write fails and the in-memory list is the
  // only copy — re-reading storage then would wipe the visitor's session.
  var storageOk = true;
  function write() {
    try { localStorage.setItem(KEY, JSON.stringify(slugs)); storageOk = true; }
    catch (e) { storageOk = false; /* private mode: session only */ }
  }
  /* Another tab (or this page before a back/forward restore) may have changed
     the toolbox: every list page and tool.html share it. Every mutation starts
     from what is stored, so adding a tool here can never silently drop the
     one just added on tool.html in another tab — the whole list is written
     back on each change, which is exactly how that used to happen. */
  function refresh() {
    if (!storageOk) return false;
    var next = read();
    if (next.join(',') === slugs.join(',')) return false;
    slugs = next;
    membership = null;
    return true;
  }
  function repaint() {
    paintCounts();
    renderPanel();
    listeners.forEach(function (fn) { try { fn(slugs.slice()); } catch (e) {} });
  }
  function emit() {
    membership = null;
    write();
    repaint();
  }

  /* ---------------------------------------------------------------- api bits */
  function index(slug) { return slugs.indexOf(slug); }
  function has(slug) {
    if (typeof slug !== 'string') return false;
    // A 500-tool shortlist should not turn each directory paint into hundreds
    // of thousands of linear membership comparisons. Ordering stays in slugs.
    if (!membership) {
      membership = Object.create(null);
      slugs.forEach(function (s) { membership[s] = true; });
    }
    return membership[slug] === true;
  }
  function add(slug) {
    refresh();
    if (!slug || !SLUG_RE.test(slug) || has(slug)) return false;
    slugs.push(slug);
    emit();
    return true;
  }
  function remove(slug) {
    refresh();
    var i = index(slug);
    if (i === -1) return false;
    slugs.splice(i, 1);
    emit();
    return true;
  }
  function toggle(slug) {
    refresh();
    var added = has(slug) ? (remove(slug), false) : (add(slug), true);
    return added;
  }
  function move(slug, dir) {
    refresh();
    var i = index(slug), j = i + dir;
    if (i === -1 || j < 0 || j >= slugs.length) return false;
    var tmp = slugs[j];
    slugs[j] = slugs[i];
    slugs[i] = tmp;
    emit();
    return true;
  }
  function replace(list) {
    slugs = cleanSlugs(list || []);
    emit();
  }

  /* ------------------------------------------------------------------ toast */
  var toastEl = null, toastTimer = null;
  function toast(msg, label, href) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      // .xp-toast only: xp-wrap's max-width and auto margins fight the fixed
      // left:50% centering and pad the pill out to the page gutter.
      toastEl.className = 'xp-toast';
      toastEl.setAttribute('role', 'status');
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    if (label && href) {
      var a = document.createElement('a');
      a.href = href;
      a.textContent = ' ' + label;
      toastEl.appendChild(a);
    }
    toastEl.classList.add('xp-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('xp-show'); }, 2600);
  }

  /* ------------------------------------------------------------ tool lookup */
  // cards-lite.json is about 171 KB and name/title/category only, so the panel
  // can name a saved tool without pulling the about 1.1 MB index.
  function lite() {
    if (byslug) return Promise.resolve(byslug);
    if (litePromise) return litePromise;
    /* The lite tier is at the site root, and half the pages that load this
       file live one directory down (/categories/<slug>.html) — asking for
       `cards/cards-lite.json` from there 404s, which silently degrades the
       panel to raw slugs. `data-cards-dir` on <body> overrides the guess for
       any future nesting. */
    var dir = document.body.getAttribute('data-cards-dir') ||
      (location.pathname.indexOf('/categories/') !== -1 ? '../' : '');
    var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, LITE_TIMEOUT_MS) : null;
    litePromise = fetch(dir + 'cards/cards-lite.json', ctrl ? { signal: ctrl.signal } : undefined)
      .then(function (r) { return r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status)); })
      .then(function (list) {
        if (timer) clearTimeout(timer);
        byslug = {};
        var categories = list && Array.isArray(list.categories) ? list.categories : null;
        var tools = list && Array.isArray(list.tools) ? list.tools : list;
        // Version 2 stores rows grouped by category and omits titles that can
        // be losslessly derived from their slug. Keep accepting the legacy
        // flat [slug,title,categoryIndex] rows for cached/offline copies.
        if (categories && tools.length === categories.length && tools.every(Array.isArray) && tools.some(function (group) { return group.length && Array.isArray(group[0]); })) {
          tools.forEach(function (group, categoryIndex) {
            (group || []).forEach(function (row) {
              if (!Array.isArray(row) || !row[0]) return;
              var slug = row[0];
              var title = row[1] || slug.split('-').map(function (part) { return part ? part.charAt(0).toUpperCase() + part.slice(1) : ''; }).join(' ');
              byslug[slug] = { name: slug, title: title, category: categories[categoryIndex] || '' };
            });
          });
        } else {
          (tools || []).forEach(function (t) {
            if (!Array.isArray(t) || !t[0]) return;
            var slug = t[0];
            byslug[slug] = { name: slug, title: t[1] || slug, category: categories ? (categories[t[2]] || '') : (t[2] || '') };
          });
        }
        return byslug;
      })
      .catch(function () {
        if (timer) clearTimeout(timer);
        litePromise = null;   // re-arm: a failed lookup retries on next use…
        return byslug || {};  // …while this render degrades to raw slugs
      });
    return litePromise;
  }
  // Saved-tool links are browse links (the panel stores slugs, never values),
  // so they go to the tool's own page: base is `tool/` (or `../tool/` from a
  // category page) and the slug gets the `.html` here. Value-carrying URLs
  // stay on the tool.html?card= shell and never come from this function.
  function toolHref(slug, base) {
    return base + encodeURIComponent(slug) + '.html';
  }

  /* --------------------------------------------------------- when to fetch it
     The lite tier does exactly one job: putting a saved tool's *name* where a
     slug would otherwise be. Nothing the visitor sees at first paint needs it —
     the panel is closed, and the badge counts slugs.

     It used to be fetched from init() on DOMContentLoaded for every visitor,
     panel open or not. Measured on a throttled mid-tier phone (1.6 Mbps, 4x
     CPU), that put 123 KB of JSON on the wire at ~600 ms — inside the window
     where the font, both stylesheets and three scripts are still arriving — and
     it was the second heaviest response of the page behind the catalogue
     itself, for a panel most visitors never open.

     Now it is fetched when the visitor reaches for the toolbox, by whichever
     route they take: the pointer on its way to the button, the button taking
     focus, the panel opening, or a tool being added. lite() dedupes, so the
     first one in wins and the rest are free. */
  function warm() {
    // lite() dedupes the fetch and re-arms after a failure. renderPanel()
    // skips unchanged content, so pointer/focus/open intent stays cheap but
    // a successful retry still replaces raw slugs with names. Resolves to the
    // slug → tool map, which is what mpToolbox.ready() promises its callers.
    return lite().then(function (map) { renderPanel(); return map; });
  }
  var OPENER = '[popovertarget="toolbox"], [data-toolbox-toggle], [data-xp-toolbox], [data-tb-open], a[href="#toolbox"]';
  var OPENER_STATE = '[popovertarget="toolbox"], [data-toolbox-toggle], [data-xp-toolbox], [data-tb-open]';

  function syncOpeners(open) {
    if (typeof document.querySelectorAll !== 'function') return;
    document.querySelectorAll(OPENER_STATE).forEach(function (toggle) {
      toggle.setAttribute('aria-expanded', String(open));
      if (!toggle.getAttribute('aria-controls')) toggle.setAttribute('aria-controls', PANEL_ID);
      toggle.classList.toggle('xp-open', open);
    });
  }

  function rememberOpener(target) {
    if (!target || !target.closest) return;
    var opener = target.closest(OPENER_STATE);
    if (opener) lastToolboxOpener = opener;
  }

  function restoreOpener() {
    var target = lastToolboxOpener;
    lastToolboxOpener = null;
    if ((!target || target.isConnected === false) && typeof document.querySelector === 'function') {
      target = document.querySelector(OPENER_STATE);
    }
    if (!target || typeof target.focus !== 'function') return;
    try { target.focus({ preventScroll: true }); }
    catch (e) { try { target.focus(); } catch (e2) {} }
  }

  function panelIsOpen(panel) {
    if (!panel) return false;
    if (typeof panel.matches === 'function') {
      try { if (panel.matches(':popover-open')) return true; } catch (e) {}
    }
    if (panel.classList && panel.classList.contains('open')) return true;
    // A closed native popover can briefly retain aria-hidden=false while the
    // browser dispatches its toggle event. Do not mistake that for an open
    // dialog; generated non-popover panels use hidden/aria-hidden instead.
    if (panel.hasAttribute && panel.hasAttribute('popover')) return false;
    if (panel.hasAttribute && panel.hasAttribute('hidden')) return false;
    return !!(panel.getAttribute && panel.getAttribute('aria-hidden') === 'false' &&
      (!panel.style || panel.style.display !== 'none'));
  }

  function closeOtherPanels() {
    ['palettePanel', 'contributionsPanel'].forEach(function (id) {
      var other = document.getElementById(id);
      if (!other) return;
      if (typeof other.hidePopover === 'function' && other.hasAttribute('popover')) {
        try { other.hidePopover(); } catch (e) {}
      } else {
        other.classList.remove('open');
        other.setAttribute('aria-hidden', 'true');
      }
    });
  }

  function watchForIntent() {
    // Capture phase, because pointerenter does not bubble — a capture listener
    // on the document still sees it on the way down to the button.
    ['pointerenter', 'pointerdown', 'focusin'].forEach(function (type) {
      document.addEventListener(type, function (e) {
        var t = e.target;
        if (t && t.closest && t.closest(OPENER)) {
          rememberOpener(t);
          warm();
        }
      }, true);
    });
    var panel = document.getElementById(PANEL_ID);
    if (!panel) return;
    syncOpeners(panelIsOpen(panel));
    // The home page's panel is opened natively by popovertarget, which never
    // runs open() — the panel announces itself instead. Keep opener state and
    // focus restoration in one place for native, programmatic and fallback opens.
    panel.addEventListener('toggle', function (e) {
      var open = e.newState ? e.newState === 'open' : panelIsOpen(panel);
      panel.setAttribute('aria-hidden', String(!open));
      syncOpeners(open);
      if (open) {
        closeOtherPanels();
        rememberOpener(document.activeElement);
        warm();
      } else if (lastToolboxOpener) {
        restoreOpener();
      }
    });
  }

  /* ------------------------------------------------------------------- panel */
  function panelBase() {
    var panel = document.getElementById(PANEL_ID);
    var explicit = panel && panel.getAttribute('data-tool-base');
    if (explicit) return explicit;
    return document.body.getAttribute('data-tool-base') ||
      (location.pathname.indexOf('/categories/') !== -1 ? '../tool/' : 'tool/');
  }

  function paintCounts() {
    var n = slugs.length;
    var buttons = document.querySelectorAll('[data-toolbox-add]');
    for (var b = 0; b < buttons.length; b++) {
      var btnSlug = buttons[b].getAttribute('data-toolbox-add');
      var inBox = has(btnSlug);
      if (buttons[b].getAttribute('aria-pressed') !== String(inBox)) buttons[b].setAttribute('aria-pressed', String(inBox));
      if (buttons[b].classList.contains('xp-in') !== inBox) buttons[b].classList.toggle('xp-in', inBox);
      var itemName = buttons[b].getAttribute('data-toolbox-label');
      if (!itemName) {
        var oldLabel = buttons[b].getAttribute('aria-label') || '';
        itemName = oldLabel.replace(/^(Add|Save|Remove)\s+/, '').replace(/\s+(to|from) your toolbox$/i, '');
        if (itemName && itemName !== oldLabel) buttons[b].setAttribute('data-toolbox-label', itemName);
      }
      if (itemName) {
        buttons[b].setAttribute('aria-label', (inBox ? 'Remove ' : 'Save ') + itemName + ' ' + (inBox ? 'from' : 'to') + ' your toolbox');
        buttons[b].title = inBox ? 'Remove from my toolbox' : 'Save to my toolbox';
        buttons[b].textContent = inBox ? '✓' : '+';
      }
    }
    var nodes = document.querySelectorAll('[data-toolbox-count]');
    var label = n ? String(n) : '';
    for (var i = 0; i < nodes.length; i++) if (nodes[i].textContent !== label) nodes[i].textContent = label;
    var counter = document.getElementById('toolboxCardCount');
    var countLabel = n === 1 ? '1 tool' : n + ' tools';
    if (counter && counter.textContent !== countLabel) counter.textContent = countLabel;
  }

  function shareUrl() {
    // base64url of the slug list. A toolbox is small by nature — 200 tools of
    // the longest slug this site ships is still only ~5 KB of URL, and the
    // panel warns rather than silently truncating.
    var payload = slugs.join(',');
    var b64;
    try {
      b64 = btoa(payload).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    } catch (e) {
      b64 = encodeURIComponent(payload);
    }
    var url = location.origin + location.pathname + '?toolbox=' + b64;
    return { url: url, payload: payload, b64: b64 };
  }

  function groupByCategory(list) {
    var groups = [];
    var seen = {};
    list.forEach(function (slug) {
      var t = (byslug && byslug[slug]) || null;
      var cat = (t && t.category) || 'Saved tools';
      if (!seen[cat]) { seen[cat] = { name: cat, items: [] }; groups.push(seen[cat]); }
      seen[cat].items.push({ slug: slug, tool: t });
    });
    return groups;
  }

  function renderPanel() {
    var host = document.getElementById('toolboxContent');
    if (!host) return;
    var key = slugs.join(',');
    var base = panelBase();
    if (panelPaint && panelPaint.host === host && panelPaint.key === key &&
        panelPaint.lookup === byslug && panelPaint.base === base) return;
    panelPaint = { host: host, key: key, lookup: byslug, base: base };
    if (!slugs.length) {
      toolboxQuery = '';
      lastFilterQuery = '';
      preSearchGroupState = null;
      host.innerHTML =
        '<div class="tb-empty">' +
        '<p style="margin:0 0 10px;"><strong>Your saved tools will appear here.</strong> Use the ＋ beside any result to keep it in this browser.</p>' +
        '<p style="margin:0 0 10px;">On the home page, press <kbd>/</kbd> to search. Your list stays on this device unless you export or share it.</p>' +
        '<p style="margin:0 0 12px;">No account or sync. Clearing browser data removes this list.</p>' +
        '<a class="tb-browse-link" href="/#all-tools-section">Find tools to save</a>' +
        '</div>' +
        '<div class="tb-foot">The toolbox is free and always will be. If it earns its keep: ' +
        '<a href="' + donateHref() + '">buy the site a coffee</a> · ' +
        '<a href="' + sponsorHref() + '">sponsor a category</a>.</div>';
      return;
    }

    var groups = groupByCategory(slugs);
    var html = '<div class="tb-search-wrap">' +
      '<label for="tbSearch">Find a saved tool</label>' +
      '<input id="tbSearch" class="tb-search" type="search" data-tb-search autocomplete="off" placeholder="Search titles and categories" aria-controls="tbList" aria-describedby="tbFilterStatus">' +
      '<p id="tbFilterStatus" class="tb-filter-status" data-tb-filter-status role="status" aria-live="polite"></p>' +
      '</div>' +
      '<div class="tb-bar">' +
      '<button type="button" data-tb="open-all">Open saved tools (up to 40 tabs)</button>' +
      '<button type="button" data-tb="copy">Copy as list</button>' +
      '<button type="button" data-tb="share">Share link</button>' +
      '<button type="button" data-tb="export">Export</button>' +
      '<button type="button" data-tb="import">Import</button>' +
      '<button type="button" data-tb="clear">Clear</button>' +
      '</div>';

    html += '<ul class="tb-list" id="tbList">';
    groups.forEach(function (g, gi) {
      var open = groupState[g.name] !== false;
      html += '<li data-tb-group-row><details class="tb-group" data-group="' + esc(g.name) + '"' + (open ? ' open' : '') + '>' +
        '<summary>' + esc(g.name) + '<span class="tb-n" data-tb-group-count data-total="' + g.items.length + '">' + g.items.length + (g.items.length === 1 ? ' tool' : ' tools') + '</span></summary>';
      g.items.forEach(function (item) {
        var title = (item.tool && item.tool.title) || item.slug;
        var category = (item.tool && item.tool.category) || '';
        var searchText = (title + ' ' + category + ' ' + item.slug).toLowerCase();
        html += '<div class="tb-item" data-tb-item data-search="' + esc(searchText) + '">' +
          '<div><a href="' + esc(toolHref(item.slug, base)) + '" title="Open ' + esc(title) + '">' + esc(title) + '</a>' +
          '<span class="tb-cat">' + esc(category || 'Saved tool') + '</span></div>' +
          '<div class="tb-acts">' +
          '<button type="button" data-tb-move="-1" data-slug="' + esc(item.slug) + '" title="Move up" aria-label="Move ' + esc(title) + ' up">↑</button>' +
          '<button type="button" data-tb-move="1" data-slug="' + esc(item.slug) + '" title="Move down" aria-label="Move ' + esc(title) + ' down">↓</button>' +
          '<button type="button" data-tb-remove="' + esc(item.slug) + '" title="Remove" aria-label="Remove ' + esc(title) + ' from toolbox">✕</button>' +
          '</div></div>';
      });
      html += '</details></li>';
    });
    html += '</ul><p class="tb-no-results" data-tb-no-results hidden>No saved tools match that search. Try another word or clear the search.</p>';

    var s = shareUrl();
    html += '<div class="tb-foot">' +
      '<strong style="color:var(--xp-text,#e6faff);">Saved on this device only.</strong> No account, nothing uploaded. ' +
      'Share a toolbox with the link below — it carries the list, not your data.' +
      '<input class="tb-share" type="text" readonly value="' + esc(s.url.length > 900 ? 'Toolbox too long to share as a link — use Export.' : s.url) + '" aria-label="Shareable toolbox link" />' +
      '<div style="margin-top:10px;">Free and account-free forever. If it earns its keep: ' +
      '<a href="' + donateHref() + '">buy the site a coffee</a> · ' +
      '<a href="' + sponsorHref() + '">sponsor a category</a>.</div>' +
      '</div>';

    host.innerHTML = html;
    var search = host.querySelector('[data-tb-search]');
    if (search) search.value = toolboxQuery;
    filterPanel(host);
    wirePanel(host);
  }

  function filterPanel(host) {
    if (!host) return;
    var input = host.querySelector('[data-tb-search]');
    if (input && input.value !== toolboxQuery) input.value = toolboxQuery;
    var query = String(toolboxQuery || '').trim().toLowerCase();
    var startsSearch = !!query && !lastFilterQuery;
    var endsSearch = !query && !!lastFilterQuery;
    var groupRows = host.querySelectorAll('[data-tb-group-row]');
    if (startsSearch) {
      preSearchGroupState = Object.create(null);
      for (var g0 = 0; g0 < groupRows.length; g0++) {
        var d0 = groupRows[g0].querySelector('.tb-group');
        if (d0) preSearchGroupState[d0.getAttribute('data-group')] = d0.open;
      }
    }
    var items = host.querySelectorAll('[data-tb-item]');
    var visible = 0;
    var groupCounts = Object.create(null);
    for (var i = 0; i < items.length; i++) {
      var item = items[i];
      var match = !query || String(item.getAttribute('data-search') || '').indexOf(query) !== -1;
      item.hidden = !match;
      if (match) {
        visible++;
        var group = item.closest('.tb-group');
        if (group) {
          var name = group.getAttribute('data-group');
          groupCounts[name] = (groupCounts[name] || 0) + 1;
        }
      }
    }
    var groups = groupRows;
    for (var g = 0; g < groups.length; g++) {
      var details = groups[g].querySelector('.tb-group');
      var name = details && details.getAttribute('data-group');
      var count = groupCounts[name] || 0;
      groups[g].hidden = count === 0;
      var countLabel = groups[g].querySelector('[data-tb-group-count]');
      if (countLabel) {
        var total = parseInt(countLabel.getAttribute('data-total'), 10) || 0;
        countLabel.textContent = query ? (count + (count === 1 ? ' match' : ' matches')) : (total + (total === 1 ? ' tool' : ' tools'));
      }
      if (details && query && count) details.open = true;
      else if (details && !query) {
        var restoreOpen = endsSearch && preSearchGroupState && Object.prototype.hasOwnProperty.call(preSearchGroupState, name)
          ? preSearchGroupState[name] : groupState[name] !== false;
        details.open = restoreOpen;
        groupState[name] = restoreOpen;
      }
    }
    var status = host.querySelector('[data-tb-filter-status]');
    if (status) status.textContent = query ? (visible + (visible === 1 ? ' match' : ' matches')) : (slugs.length + (slugs.length === 1 ? ' saved tool' : ' saved tools'));
    var empty = host.querySelector('[data-tb-no-results]');
    if (empty) empty.hidden = !query || visible > 0;
    lastFilterQuery = query;
    if (endsSearch) preSearchGroupState = null;
  }

  function wirePanel(host) {
    // renderPanel() runs on every change, but these listeners live on the host
    // itself — wiring twice would double every toast, confirm and action.
    if (host._mpWired) return;
    host._mpWired = true;
    // <details> fires `toggle`, never `change` — and it does not bubble, hence
    // the capture phase. Without this, a collapsed group springs back open on
    // the next render because its state was never remembered.
    host.addEventListener('toggle', function (e) {
      var d = e.target.closest && e.target.closest('.tb-group');
      if (d) groupState[d.getAttribute('data-group')] = d.open;
    }, true);
    host.addEventListener('input', function (e) {
      if (e.target && e.target.matches && e.target.matches('[data-tb-search]')) {
        toolboxQuery = e.target.value;
        filterPanel(host);
      }
    });
    host.addEventListener('click', function (e) {
      var t = e.target;
      if (!t.closest) return;
      var removeBtn = t.closest('[data-tb-remove]');
      if (removeBtn) {
        var slug = removeBtn.getAttribute('data-tb-remove');
        remove(slug);
        toast('Removed from your toolbox');
        return;
      }
      var moveBtn = t.closest('[data-tb-move]');
      if (moveBtn) {
        move(moveBtn.getAttribute('data-slug'), parseInt(moveBtn.getAttribute('data-tb-move'), 10));
        return;
      }
      var action = t.closest('[data-tb]');
      if (!action) return;
      var kind = action.getAttribute('data-tb');
      if (kind === 'clear') {
        if (slugs.length > 4 && !window.confirm('Clear all ' + slugs.length + ' tools from your toolbox?')) return;
        slugs = [];
        emit();
        toast('Toolbox cleared');
      } else if (kind === 'copy') {
        var text = slugs.map(function (s) {
          var tool = byslug && byslug[s];
          return '- ' + ((tool && tool.title) || s) + ' — ' + toolHref(s, 'https://www.themostusefulsiteintheworld.com/tool/');
        }).join('\n');
        loadImporter('copy', text, 'Toolbox copied as a list');
      } else if (kind === 'share') {
        var url = shareUrl().url;
        loadImporter('copy', url, 'Share link copied');
      } else if (kind === 'export') {
        loadImporter('export');
      } else if (kind === 'import') {
        loadImporter();
      } else if (kind === 'open-all') {
        if (slugs.length > 10 && !window.confirm('Open ' + slugs.length + ' tabs? Browsers may block them all.')) return;
        var base = panelBase();
        var targets = slugs.slice(0, 40), blocked = 0;
        targets.forEach(function (s) {
          // Open synchronously inside the user gesture; delayed windows are
          // routinely rejected by popup blockers. Detach each opener immediately.
          var win = window.open(toolHref(s, base), '_blank');
          if (!win) blocked++;
          else try { win.opener = null; } catch (e) {}
        });
        if (slugs.length > targets.length) toast('Opened the first 40 tools; use Export for the full list');
        else if (blocked) toast('Your browser blocked some tabs; open tools from their titles instead');
        else toast('Opened ' + targets.length + (targets.length === 1 ? ' tool' : ' tools'));
      }
    });
  }

  function loadImporter(mode, value, message) {
    if (window.mpToolboxImport) return window.mpToolboxImport(window.mpToolbox, mode, value, message);
    var script = document.createElement('script');
    script.src = '/toolbox-import.js';
    script.onload = function () { if (window.mpToolboxImport) window.mpToolboxImport(window.mpToolbox, mode, value, message); };
    script.onerror = function () { toast('Could not load toolbox import'); };
    document.head.appendChild(script);
  }

  function mergeImport(list) {
    refresh();
    var merged = slugs.slice();
    list.forEach(function (s) { if (typeof s === 'string' && merged.indexOf(s) === -1) merged.push(s); });
    var before = slugs.length;
    replace(merged);
    toast('Imported ' + (slugs.length - before) + ' tools');
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function donateHref() {
    return document.body.getAttribute('data-donate-href') ||
      (location.pathname.indexOf('/categories/') !== -1 ? '../donate.html' : 'donate.html');
  }
  function sponsorHref() {
    return document.body.getAttribute('data-sponsor-href') ||
      (location.pathname.indexOf('/categories/') !== -1 ? '../sponsor.html' : 'sponsor.html');
  }

  /* ------------------------------------------------------------ shared links */
  // ?toolbox=<base64> — someone sent a list. Nothing is added without a click.
  function readShared() {
    var m = /[?&]toolbox=([A-Za-z0-9\-_%=]+)/.exec(location.search);
    if (!m) return;
    var raw = m[1];
    // Not a share link: the manifest's installed-app shortcut (?toolbox=open),
    // which home-core.js answers by opening the panel.
    if (raw === 'open') return;
    var payload = '';
    try {
      // shareUrl() strips the base64 padding; atob() wants it back, and
      // without it most shared links decode to nothing.
      var padded = raw.replace(/-/g, '+').replace(/_/g, '/');
      while (padded.length % 4) padded += '=';
      payload = atob(padded);
    } catch (e) {
      try { payload = decodeURIComponent(raw); } catch (e2) { payload = ''; }
    }
    var incoming = cleanSlugs(payload.split(',').map(function (s) { return s.trim(); }));
    if (!incoming.length) return;
    var fresh = incoming.filter(function (s) { return !has(s); });
    if (!fresh.length) { toast('Every tool in that shared toolbox is already saved'); return; }
    showSharedBanner(fresh, incoming.length);
  }

  function showSharedBanner(fresh, total) {
    var bar = document.createElement('div');
    bar.className = 'xp-wrap';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'Shared toolbox');
    bar.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:280;';
    bar.innerHTML =
      '<div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;' +
      'margin:0 0 14px;padding:12px 14px;background:rgba(10,15,20,0.97);border:1px solid rgba(255,215,0,0.4);border-radius:12px;">' +
      '<span style="font-size:13px;">Someone shared a toolbox: <strong>' + total + ' tools</strong> (' + fresh.length + ' new to you).</span>' +
      '<span style="display:flex;gap:8px;">' +
      '<button type="button" class="xp-btn xp-gold" data-shared-add>Add them to my toolbox</button>' +
      '<button type="button" class="xp-btn" data-shared-close>Not now</button>' +
      '</span></div>';
    document.body.appendChild(bar);
    bar.addEventListener('click', function (e) {
      if (e.target.closest('[data-shared-add]')) {
        refresh();
        var merged = slugs.slice();
        fresh.forEach(function (s) { if (merged.indexOf(s) === -1) merged.push(s); });
        replace(merged);
        toast('Added ' + fresh.length + ' tools to your toolbox', 'Open it', '#toolbox');
        bar.remove();
      } else if (e.target.closest('[data-shared-close]')) {
        bar.remove();
      }
    });
  }

  var ACCESS_KEY = 'mp.accessibility.preferences.v1';
  var ACCESS_CHOICES = {
    motion: ['system', 'reduce', 'allow'], contrast: ['standard', 'high'],
    targetSize: ['standard', 'large'], input: ['auto', 'keyboard', 'touch'],
    reading: ['standard', 'large', 'xlarge']
  };
  var accessMemory = null;
  function accessCopy(value) { return Object.assign({}, value); }
  function accessDefaults() {
    var out = {};
    Object.keys(ACCESS_CHOICES).forEach(function (key) { out[key] = ACCESS_CHOICES[key][0]; });
    return out;
  }
  function accessNormalize(input, strict) {
    var source = input && input.preferences !== undefined ? input.preferences : input;
    if (!source || typeof source !== 'object' || Array.isArray(source)) return null;
    var out = accessDefaults();
    var keys = Object.keys(ACCESS_CHOICES);
    for (var i = 0; i < keys.length; i++) {
      var key = keys[i], value = source[key];
      if (value == null) continue;
      if (ACCESS_CHOICES[key].indexOf(value) === -1) { if (strict) return null; continue; }
      out[key] = value;
    }
    return out;
  }
  function accessRead() {
    var saved;
    if (accessMemory) return accessCopy(accessMemory);
    try { saved = accessNormalize(JSON.parse(localStorage.getItem(ACCESS_KEY)), false); } catch (e) {}
    if (saved) accessMemory = accessCopy(saved);
    return accessCopy(accessMemory || accessDefaults());
  }
  function accessApply(prefs) {
    var root = document.documentElement;
    var reduced = prefs.motion === 'reduce' || (prefs.motion === 'system' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    root.setAttribute('data-access-motion', reduced ? 'reduce' : 'allow');
    root.setAttribute('data-access-contrast', prefs.contrast);
    root.setAttribute('data-access-target', prefs.targetSize);
    root.setAttribute('data-access-input', prefs.input);
    root.setAttribute('data-access-reading', prefs.reading);
  }
  function accessWrite(prefs) {
    accessMemory = accessCopy(prefs);
    try { localStorage.setItem(ACCESS_KEY, JSON.stringify({ format: 'mrp-accessibility-profile', version: 1, preferences: prefs })); } catch (e) {}
    accessApply(prefs);
    return accessCopy(prefs);
  }
  function accessSet(name, value) {
    if (!ACCESS_CHOICES[name] || ACCESS_CHOICES[name].indexOf(value) === -1) throw new Error('Invalid preference');
    var prefs = accessRead(); prefs[name] = value;
    return accessWrite(prefs);
  }
  function accessExport() {
    return { format: 'mrp-accessibility-profile', version: 1, exportedAt: new Date().toISOString(), preferences: accessRead() };
  }
  function accessImport(input) {
    var parsed = typeof input === 'string' ? JSON.parse(input) : input;
    if (!parsed || parsed.format !== 'mrp-accessibility-profile' || parsed.version !== 1 ||
        !parsed.preferences || typeof parsed.preferences !== 'object' || Array.isArray(parsed.preferences)) throw new Error('Invalid profile');
    var prefs = accessNormalize(parsed, true);
    if (!prefs) throw new Error('Invalid profile');
    return accessWrite(prefs);
  }
  accessApply(accessRead());
  if (typeof window.addEventListener === 'function') window.addEventListener('storage', function (event) {
    if (event.key !== null && event.key !== ACCESS_KEY) return;
    accessMemory = null;
    accessApply(accessRead());
  });
  window.mpAccessibility = {
    key: ACCESS_KEY, get: accessRead, set: accessSet,
    reset: function () { return accessWrite(accessDefaults()); },
    exportProfile: accessExport, importProfile: accessImport
  };

  /* ------------------------------------------------------------------- boot */
  function open() {
    ensureChrome();
    var panel = document.getElementById(PANEL_ID);
    if (!panel) return;
    rememberOpener(document.activeElement);
    closeOtherPanels();
    if (panelIsOpen(panel)) {
      syncOpeners(true);
      warm();
      return;
    }
    var opened = false;
    panel.removeAttribute('hidden');
    panel.style.display = '';
    if (typeof panel.showPopover === 'function' && panel.hasAttribute('popover')) {
      try { panel.showPopover(); opened = true; } catch (e) {}
    } else if (panel.hasAttribute('data-popover-fallback')) {
      // Pre-popover browsers: the .open class is the mechanism.
      panel.classList.add('open');
      opened = true;
    } else {
      // toolbox.js-created panels predate native popovers and have no popover
      // attribute. They were already made visible by removing hidden above.
      panel.style.display = 'block';
      opened = true;
    }
    if (!opened) {
      panel.setAttribute('aria-hidden', 'true');
      syncOpeners(false);
      return;
    }
    panel.setAttribute('aria-hidden', 'false');
    syncOpeners(true);
    warm();
  }

  function init() {
    slugs = read();
    membership = null;
    // Any ＋ button anywhere on the page.
    document.addEventListener('click', function (e) {
      var btn = e.target.closest && e.target.closest('[data-toolbox-add]');
      if (!btn) return;
      e.preventDefault();
      var slug = btn.getAttribute('data-toolbox-add');
      var added = toggle(slug);
      if (added) {
        warm().then(function () {
          var t = byslug && byslug[slug];
          toast('Added to your toolbox' + (t ? ': ' + t.title : ''), 'Open it', '#toolbox');
        });
      } else {
        toast('Removed from your toolbox');
      }
    });
    // Legacy/toast link that opens the panel.
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href="#toolbox"]');
      if (!a) return;
      e.preventDefault();
      open();
    });
    var close = document.getElementById('toolboxClose');
    if (close) close.addEventListener('click', function () { hide(); });
    document.addEventListener('keydown', function (e) {
      // A manual popover does not light-dismiss on Escape. The home page's
      // toolbox uses one, so handle it here rather than relying on the browser.
      // Consume the event only while this dialog is actually open; search and
      // row Escape behavior must continue to work everywhere else.
      if (e.key === 'Escape' && panelIsOpen(document.getElementById(PANEL_ID))) {
        e.preventDefault();
        if (e.stopImmediatePropagation) e.stopImmediatePropagation();
        hide();
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      var t = e.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
      if (e.key === 't' || e.key === 'T') { e.preventDefault(); open(); }
    });
    ensureChrome();
    decorateRows();
    paintCounts();
    // The panel is painted now, from slugs alone: it is closed at first paint,
    // and the only thing missing is the names — see warm() below.
    renderPanel();
    watchForIntent();
    readShared();
    // Keep this page honest when the toolbox changes elsewhere: a `storage`
    // event from another tab, or a back/forward restore (bfcache pages miss
    // storage events while frozen) after adding a tool on its own page.
    if (typeof window.addEventListener === 'function') {
      window.addEventListener('storage', function (e) {
        if (e.key !== null && e.key !== KEY) return;
        if (refresh()) repaint();
      });
      window.addEventListener('pageshow', function (e) {
        if (e.persisted && refresh()) repaint();
      });
    }
  }

  /* Rows that ship as plain links get the ＋ here, not in the markup: with
     JavaScript off there is no dead button, and with it on every list on the
     site behaves the same way. */
  /* Adds the ＋ to anything marked as a toolbox row.
     Two shapes, because the site has two:
       - a list row (<li class="xp-row" data-toolbox-row=…>) takes the button
         inside itself, where the row's own layout already reserves space;
       - a card (<div class="card-wrap" data-toolbox-row=…><a class="…-card">)
         takes it as a positioned sibling, because a <button> inside an <a> is
         invalid and would follow the link when pressed. */
  /* Pages that do not ship a toolbox panel get one, built here.
     The home page has its panel in the sticky bar; the index, the directory
     and the 29 category pages do not — and those are exactly the pages where a
     visitor is most likely to want to keep something. Building the button and
     the panel from the same script (and the same stylesheet) keeps one toolbox
     on the site rather than one per page. */
  function ensureChrome() {
    if (document.getElementById(PANEL_ID)) return;

    // toolbox.css gives the page 72 px of body clearance under the float
    // button, scoped to html.xp-has-float; the CSS comments name this script
    // as the place that sets the flag where it builds the button (explore.js
    // keeps it on the list pages). Without it the 44 px button covers the
    // footer's last links on narrow screens.
    document.documentElement.classList.add('xp-has-float');

    var toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'xp-tb-float';
    toggle.setAttribute('data-toolbox-toggle', '');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-controls', PANEL_ID);
    toggle.innerHTML = '<span aria-hidden="true">🧰</span> My toolbox <span class="tb-badge" data-toolbox-count></span>';

    var panel = document.createElement('div');
    panel.id = PANEL_ID;
    panel.className = 'tb-panel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'My toolbox');
    panel.setAttribute('hidden', '');
    panel.innerHTML =
      '<div class="tb-head">' +
      '<strong>🧰 My toolbox</strong>' +
      '<span id="toolboxCardCount">0 tools</span>' +
      '<button type="button" id="toolboxClose" class="tb-x" aria-label="Close toolbox">✕</button>' +
      '</div>' +
      '<div id="toolboxContent" aria-live="polite"></div>';

    document.body.appendChild(toggle);
    document.body.appendChild(panel);

    toggle.addEventListener('click', function () {
      if (panel.hasAttribute('hidden')) open(); else hide();
    });
    panel.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('#toolboxClose')) {
        hide();
        toggle.focus();
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !panel.hasAttribute('hidden')) hide();
    });
  }

  function hide(restoreFocus) {
    var panel = document.getElementById(PANEL_ID);
    if (!panel) return;
    var wasOpen = panelIsOpen(panel);
    if (typeof panel.hidePopover === 'function' && panel.hasAttribute('popover')) {
      try { panel.hidePopover(); } catch (e) {}
      panel.setAttribute('aria-hidden', 'true');
    } else if (panel.hasAttribute('data-popover-fallback')) {
      panel.classList.remove('open');
      panel.setAttribute('aria-hidden', 'true');
    } else {
      panel.setAttribute('hidden', '');
      panel.style.display = 'none';
      panel.setAttribute('aria-hidden', 'true');
    }
    syncOpeners(false);
    if (wasOpen && restoreFocus !== false) restoreOpener();
    else if (restoreFocus === false) lastToolboxOpener = null;
    if (location.hash === '#' + PANEL_ID) {
      try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
    }
  }

  function decorateRows() {
    var rows = document.querySelectorAll('[data-toolbox-row]');
    for (var i = 0; i < rows.length; i++) {
      var row = rows[i];
      if (row.querySelector('[data-toolbox-add]')) continue;
      var slug = row.getAttribute('data-toolbox-row');
      if (!slug) {
        // Compact static rows keep the marker empty; derive only from their own canonical tool link.
        var link = row.querySelector('a[href]');
        var match = link && /tool\/([^/?#]+)\.html(?:[?#]|$)/.exec(link.getAttribute('href') || '');
        slug = match ? match[1] : '';
      }
      if (!slug) continue;
      var actions = document.createElement('div');
      actions.className = 'xp-actions';
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'xp-icon';
      btn.setAttribute('data-toolbox-add', slug);
      btn.setAttribute('aria-pressed', String(has(slug)));
      btn.title = 'Save to my toolbox';
      var label = row.querySelector('.xp-title');
      var itemName = label ? label.textContent.trim() : slug;
      btn.setAttribute('data-toolbox-label', itemName);
      btn.setAttribute('aria-label', 'Save ' + itemName + ' to your toolbox');
      btn.textContent = '+';
      actions.appendChild(btn);
      row.appendChild(actions);
      if (has(slug)) btn.classList.add('xp-in');
    }
  }

  window.mpToolbox = {
    has: has, add: add, remove: remove, toggle: toggle, move: move, replace: replace,
    slugs: function () { return slugs.slice(); },
    count: function () { return slugs.length; },
    clear: function () { slugs = []; emit(); },
    subscribe: function (fn) { listeners.push(fn); try { fn(slugs.slice()); } catch (e) {} },
    open: open,
    close: hide,
    toast: toast,
    importTools: mergeImport,
    // Resolves once the panel has been rendered, not merely once the lookup
    // data has arrived — "ready" is what a caller waits on before reading the
    // panel, and the render is the last thing that happens to it.
    ready: function () { return warm(); }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
