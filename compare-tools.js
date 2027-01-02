/* Loaded only when a visitor starts comparing results. */
(function () {
  'use strict';
  var selected = [];
  var source = document.currentScript;
  var cssUrl = new URL('compare-tools.css', source ? source.src : location.href);
  if (source) cssUrl.search = new URL(source.src).search;
  var styleReady = new Promise(function (resolve) {
    var link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = cssUrl.href;
    link.onload = resolve;
    link.onerror = resolve;
    document.head.appendChild(link);
  });
  var tray = document.querySelector('[data-xp-compare-tray]');
  if (!tray) return;
  var status = tray.querySelector('[data-xp-compare-status]');
  var itemsEl = tray.querySelector('[data-xp-compare-items]');
  var compareBtn = tray.querySelector('[data-xp-compare-open]');
  var clearBtn = tray.querySelector('[data-xp-compare-clear]');
  var dialog = null, tableWrap = null, heading = null, loadStatus = null;
  var specs = Object.create(null), specRequests = Object.create(null), detailSerial = 0;

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }
  function compareIcon(button, selected) {
    var ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false');
    var path = document.createElementNS(ns, 'path');
    path.setAttribute('d', selected ? 'M5 12l4 4L19 6' : 'M4 8h15l-4-4m4 4-4 4M20 16H5l4 4m-4-4 4-4');
    path.setAttribute('fill', 'none'); path.setAttribute('stroke', 'currentColor'); path.setAttribute('stroke-width', '2'); path.setAttribute('stroke-linecap', 'round'); path.setAttribute('stroke-linejoin', 'round');
    svg.appendChild(path); button.textContent = ''; button.appendChild(svg);
  }
  function has(slug) { return selected.some(function (item) { return item.slug === slug; }); }
  function syncButtons() {
    document.querySelectorAll('[data-xp-compare]').forEach(function (button) {
      var slug = button.getAttribute('data-xp-compare');
      var chosen = has(slug);
      button.disabled = selected.length >= 3 && !chosen;
      button.setAttribute('aria-pressed', String(chosen));
      button.setAttribute('aria-label', (chosen ? 'Remove ' : 'Add ') +
        (button.getAttribute('data-xp-title') || slug) + (chosen ? ' from' : ' to') + ' comparison');
      button.title = chosen ? 'Remove from comparison' : 'Compare this tool';
      compareIcon(button, chosen);
    });
  }
  function syncTray() {
    tray.hidden = selected.length === 0;
    status.textContent = selected.length === 0 ? '' : selected.length === 1
      ? '1 selected — choose one more to compare (up to 3).'
      : selected.length + ' selected — ready to compare.';
    compareBtn.disabled = selected.length < 2;
    compareBtn.textContent = selected.length < 2 ? 'Select one more' : 'Compare ' + selected.length + ' tools';
    itemsEl.textContent = '';
    selected.forEach(function (item) {
      var remove = el('button', 'xp-compare-chip', item.title + ' ×');
      remove.type = 'button';
      remove.setAttribute('data-xp-compare-remove', item.slug);
      remove.setAttribute('aria-label', 'Remove ' + item.title + ' from comparison');
      itemsEl.appendChild(remove);
    });
    syncButtons();
  }
  function toggle(item) {
    if (!item || !item.slug) return;
    var index = selected.findIndex(function (entry) { return entry.slug === item.slug; });
    if (index !== -1) selected.splice(index, 1);
    else if (selected.length < 3) selected.push({
      slug: item.slug, title: item.title || item.slug, desc: item.desc || '',
      catName: item.catName || item.categoryName || 'Uncategorised',
      tags: Array.isArray(item.tags) ? item.tags.slice(0, 4) : [],
      updated: item.updated || '', url: item.url || ('tool/' + encodeURIComponent(item.slug) + '.html')
    });
    syncTray();
  }
  function makeDialog() {
    if (dialog) return;
    dialog = document.createElement('dialog');
    dialog.className = 'xp-compare-dialog';
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-labelledby', 'xp-compare-heading');
    var header = el('div', 'xp-compare-head');
    heading = el('h2', '', 'Compare tools');
    heading.id = 'xp-compare-heading';
    var close = el('button', 'xp-compare-close', '×');
    close.type = 'button';
    close.setAttribute('aria-label', 'Close comparison');
    close.addEventListener('click', closeDialog);
    header.append(heading, close);
    var lede = el('p', 'xp-compare-lede', 'Compare published details side by side. On narrow screens, scroll the table horizontally. Open a tool for its full experience.');
    loadStatus = el('p', 'xp-compare-meta-status', 'Loading published tool details…');
    loadStatus.setAttribute('role', 'status'); loadStatus.setAttribute('aria-live', 'polite');
    tableWrap = el('div', 'xp-compare-table-wrap');
    tableWrap.setAttribute('role', 'region');
    tableWrap.setAttribute('aria-label', 'Scrollable tool comparison');
    tableWrap.tabIndex = 0;
    dialog.append(header, lede, loadStatus, tableWrap);
    dialog.addEventListener('click', function (event) { if (event.target === dialog) closeDialog(); });
    dialog.addEventListener('cancel', function () { closeDialog(); });
    dialog.addEventListener('keydown', function (event) {
      if (!dialog.classList.contains('xp-compare-fallback')) return;
      if (event.key === 'Escape') { event.preventDefault(); closeDialog(); return; }
      if (event.key !== 'Tab') return;
      var focusables = Array.from(dialog.querySelectorAll('a[href],button:not([disabled]),[tabindex="0"]'))
        .filter(function (node) { return !node.hidden && node.getAttribute('aria-hidden') !== 'true'; });
      if (!focusables.length) { event.preventDefault(); dialog.focus(); return; }
      var first = focusables[0], last = focusables[focusables.length - 1];
      if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
        event.preventDefault(); last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) {
        event.preventDefault(); first.focus();
      }
    });
    document.body.appendChild(dialog);
    document.addEventListener('focusin', function (event) {
      if (dialog.classList.contains('xp-compare-fallback') && !dialog.contains(event.target)) {
        var close = dialog.querySelector('.xp-compare-close'); if (close) close.focus();
      }
    });
    document.addEventListener('click', function (event) {
      if (dialog.classList.contains('xp-compare-fallback') && !dialog.contains(event.target)) {
        event.preventDefault(); event.stopImmediatePropagation(); closeDialog();
      }
    }, true);
  }
  function meta(item) { return specs[item.slug] || null; }
  function loadSpec(item) {
    if (Object.prototype.hasOwnProperty.call(specs, item.slug)) return Promise.resolve(specs[item.slug]);
    if (!window.fetch) { specs[item.slug] = null; return Promise.resolve(null); }
    if (specRequests[item.slug]) return specRequests[item.slug];
    var url = new URL('api/tools/' + encodeURIComponent(item.slug) + '.json', document.baseURI);
    var controller = typeof AbortController === 'function' ? new AbortController() : null;
    var timeout = setTimeout(function () { if (controller) controller.abort(); }, 5000);
    specRequests[item.slug] = fetch(url.href, controller ? { signal: controller.signal } : undefined).then(function (response) {
      if (!response.ok) throw new Error('metadata unavailable');
      return response.json();
    }).then(function (spec) { specs[item.slug] = spec; return spec; })
      .catch(function () { specs[item.slug] = null; return null; })
      .then(function (spec) { clearTimeout(timeout); return spec; });
    return specRequests[item.slug];
  }
  function field(item, property) {
    var spec = meta(item);
    return spec && spec[property];
  }
  function renderTable() {
    var table = el('table', 'xp-compare-table');
    var caption = el('caption', '', 'Side-by-side tool comparison. Metadata rows are included only when present in the published tool spec.');
    var thead = document.createElement('thead'), headRow = document.createElement('tr');
    var firstHead = el('th', '', 'Details'); firstHead.scope = 'col'; headRow.appendChild(firstHead);
    selected.forEach(function (item) {
      var th = el('th'); th.scope = 'col';
      var link = el('a', '', item.title); link.href = item.url; th.appendChild(link); headRow.appendChild(th);
    });
    thead.appendChild(headRow);
    var tbody = document.createElement('tbody');
    var rows = [
      ['Purpose', function (item) { return item.desc || ''; }],
      ['Category', function (item) { return item.catName || ''; }],
      ['Inputs', function (item) {
        var inputs = field(item, 'inputs');
        return Array.isArray(inputs) ? Array.from(new Set(inputs.map(function (input) { return input.label || input.name; }).filter(Boolean))) : null;
      }],
      ['Output IDs (technical)', function (item) {
        var outputs = field(item, 'outputs');
        return Array.isArray(outputs) ? Array.from(new Set(outputs.map(function (output) { return output.label || output.name; }).filter(Boolean))) : null;
      }],
      ['Method / formula', function (item) { return field(item, 'formula'); }],
      ['Prefill behavior', function (item) {
        var prefill = field(item, 'prefill');
        return prefill ? (prefill.runs ? 'Prefilled values can auto-run' : 'Prefill is available; auto-run not declared') : null;
      }],
      ['Sources', function (item) { return field(item, 'sources'); }],
      ['Tags', function (item) { var tags = field(item, 'tags'); return Array.isArray(tags) && tags.length ? tags : item.tags.length ? item.tags : null; }],
      ['Catalogue updated', function (item) { return item.updated || null; }]
    ];
    if (selected.some(function (item) { return !Object.prototype.hasOwnProperty.call(specs, item.slug); })) {
      rows.push(['Published metadata', function () { return 'Loading tool details…'; }]);
    }
    rows.forEach(function (row) {
      var tr = document.createElement('tr'), th = el('th', '', row[0]); th.scope = 'row'; tr.appendChild(th);
      selected.forEach(function (item) {
        var td = el('td'), value = row[1](item);
        if (row[0] === 'Sources' && Array.isArray(value) && value.length) {
          value.forEach(function (source, index) {
            var href = typeof source === 'string' ? source : source && (source.url || source.href);
            var text = typeof source === 'string' ? source : source && (source.title || source.name) || ('Source ' + (index + 1));
            try {
              var parsed = new URL(href);
              if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
                var a = el('a', '', text); a.href = parsed.href; a.target = '_blank'; a.rel = 'noopener noreferrer'; td.appendChild(a);
              } else td.appendChild(document.createTextNode(text));
            } catch (e) { td.appendChild(document.createTextNode(text)); }
            if (index < value.length - 1) td.appendChild(document.createElement('br'));
          });
        } else if (Array.isArray(value)) td.textContent = value.length ? value.join(', ') : 'Not listed';
        else td.textContent = value == null || value === '' ? 'Not listed' : String(value);
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
    table.append(caption, thead, tbody); tableWrap.textContent = ''; tableWrap.appendChild(table);
  }
  function renderComparison() {
    makeDialog();
    heading.textContent = 'Compare ' + selected.length + ' tools';
    renderTable();
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else { dialog.classList.add('xp-compare-fallback'); dialog.setAttribute('open', ''); }
    var close = dialog.querySelector('.xp-compare-close'); if (close) close.focus();
    var snapshot = selected.map(function (item) { return item.slug; }).join('|'), request = ++detailSerial;
    Promise.all(selected.map(loadSpec)).then(function () {
      if (request === detailSerial && snapshot === selected.map(function (item) { return item.slug; }).join('|')) {
        renderTable();
        if (loadStatus) loadStatus.textContent = selected.every(function (item) { return !!meta(item); })
          ? 'Published details loaded.' : 'Some published details were unavailable; compare what is listed below.';
      }
    });
  }
  function closeDialog() {
    if (!dialog) return;
    if (typeof dialog.close === 'function' && dialog.open) dialog.close();
    else { dialog.removeAttribute('open'); dialog.classList.remove('xp-compare-fallback'); }
    var opener = tray.querySelector('[data-xp-compare-open]');
    if (opener && !opener.disabled) opener.focus();
  }
  tray.addEventListener('click', function (event) {
    var remove = event.target.closest('[data-xp-compare-remove]');
    if (remove) { toggle({ slug: remove.getAttribute('data-xp-compare-remove') }); return; }
    if (event.target.closest('[data-xp-compare-open]') && !compareBtn.disabled) renderComparison();
    if (event.target.closest('[data-xp-compare-clear]')) { selected = []; syncTray(); }
  });
  document.addEventListener('click', function (event) {
    var button = event.target.closest && event.target.closest('[data-xp-compare]');
    if (!button) return;
    var slug = button.getAttribute('data-xp-compare');
    var rows = window.mpExplore && window.mpExplore.rows ? window.mpExplore.rows() : [];
    var item = rows.find(function (row) { return row.slug === slug; });
    if (item) toggle(item);
  });
  window.mpCompare = { has: has, count: function () { return selected.length; }, toggle: toggle };
})();
