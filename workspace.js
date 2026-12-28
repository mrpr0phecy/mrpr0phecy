/* workspace.js — bootstrap for the optional catalogue workbench.
   The heavy panel implementations live in workspace-panels.js. Neither file is
   referenced by index.html or an ordinary tool page. */
(function () {
  'use strict';
  var W = window.mpWorkspace;
  var state = {
    meta: null, metaPromise: null, specs: Object.create(null), specPromises: Object.create(null),
    lastSession: null, activeTool: '', constraints: { time: 'any', effort: 'any', cost: 'any', device: 'any', privacy: 'any', accessibility: 'any', offline: 'any' },
    paletteTarget: null, paletteItems: [], paletteIndex: 0, paletteReturnFocus: null,
    journeyEditor: [], related: null, taxonomyCategory: '', taxonomyTool: ''
  };
  var PANEL_IDS = ['discover', 'accessibility', 'journeys', 'presets', 'scenarios', 'results', 'offline', 'taxonomy', 'insights'];
  var TOOL_SELECTS = ['wb-journey-tool', 'wb-scenario-tool', 'wb-range-tool', 'wb-result-tool', 'wb-reminder-tool', 'wb-report-tool'];
  var CONSTRAINTS = { 'wb-constraint-time': 'time', 'wb-constraint-effort': 'effort', 'wb-constraint-cost': 'cost', 'wb-constraint-device': 'device', 'wb-constraint-privacy': 'privacy', 'wb-constraint-accessibility': 'accessibility', 'wb-constraint-offline': 'offline' };
  var CURATED = ['bmi', 'mortgage', 'loan', 'bmr', 'unit-converter', 'percentages', 'datecalc', 'word-counter', 'json-formatter-validator', 'secure-password-generator', 'paint-calculator', 'recipeconverter', 'compoundinterest', 'age-calculator', 'wifi-qr-generator'];

  function $(id) { return document.getElementById(id); }
  function node(tag, attrs, textValue) {
    var el = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (key) {
      if (key === 'class') el.className = attrs[key];
      else if (key === 'text') el.textContent = attrs[key];
      else if (key === 'dataset') Object.keys(attrs[key]).forEach(function (k) { el.setAttribute('data-' + k.replace(/[A-Z]/g, function (m) { return '-' + m.toLowerCase(); }), attrs[key][k]); });
      else if (attrs[key] != null) el.setAttribute(key, attrs[key]);
    });
    if (textValue != null) el.textContent = textValue;
    return el;
  }
  function clear(el) { if (el) while (el.firstChild) el.removeChild(el.firstChild); }
  function status(message, error) {
    var el = $('wb-status'); if (!el) return;
    el.textContent = message || ''; el.classList.toggle('wb-error', !!error);
  }
  var toastTimer = null;
  function toast(message) {
    var el = $('wb-toast'); if (!el) return;
    el.textContent = message; el.hidden = false; clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, 3200);
  }
  function copyText(value, message) {
    var textValue = String(value == null ? '' : value);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(textValue).then(function () { toast(message || 'Copied'); }, function () { return fallbackCopy(textValue, message); });
    }
    return Promise.resolve(fallbackCopy(textValue, message));
  }
  function fallbackCopy(value, message) {
    var area = document.createElement('textarea'); area.value = value; area.setAttribute('readonly', ''); area.style.position = 'fixed'; area.style.opacity = '0';
    document.body.appendChild(area); area.select();
    var ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
    area.remove(); toast(ok ? (message || 'Copied') : 'Copy is unavailable — select the text instead'); return ok;
  }
  function download(name, value, type) {
    try {
      var blob = new Blob([value], { type: type || 'text/plain;charset=utf-8' }), url = URL.createObjectURL(blob), a = node('a', { href: url, download: name });
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 1000); toast('Downloaded ' + name);
    } catch (e) { status('Download is unavailable in this browser.', true); }
  }
  function formatInputs(inputs) {
    var keys = Object.keys(inputs || {}); if (!keys.length) return 'No inputs captured';
    return keys.slice(0, 5).map(function (key) { return key + '=' + String(inputs[key]).slice(0, 60); }).join(' · ') + (keys.length > 5 ? ' …' : '');
  }
  function toolTitle(slug) {
    var rows = window.mpExplore && window.mpExplore.state && window.mpExplore.state.rows || [];
    for (var i = 0; i < rows.length; i++) if (rows[i].slug === slug) return rows[i].title;
    return slug;
  }
  function toolChoices() {
    var rows = state.meta ? state.meta.rows : [], bySlug = Object.create(null), choices = [];
    rows.forEach(function (row) { bySlug[row.slug] = row; });
    function add(slug) { if (slug && W.cleanSlug(slug) && choices.indexOf(slug) === -1) choices.push(slug); }
    CURATED.forEach(add);
    (window.mpToolbox && window.mpToolbox.slugs ? window.mpToolbox.slugs() : []).forEach(add);
    if (state.activeTool) add(state.activeTool);
    TOOL_SELECTS.forEach(function (id) { var el = $(id); if (el && el.value && el.value !== '__palette__') add(el.value); });
    rows.slice(0, 180).forEach(function (row) { add(row.slug); });
    return choices.map(function (slug) { return { slug: slug, title: (bySlug[slug] && bySlug[slug].title) || toolTitle(slug) }; });
  }
  function populateToolSelects() {
    var choices = toolChoices();
    TOOL_SELECTS.forEach(function (id) {
      var select = $(id); if (!select) return;
      var current = select.value && select.value !== '__palette__' ? select.value : state.activeTool;
      clear(select);
      select.appendChild(node('option', { value: '' }, 'Choose a tool…'));
      choices.forEach(function (choice) { select.appendChild(node('option', { value: choice.slug }, choice.title + ' · ' + choice.slug)); });
      select.appendChild(node('option', { value: '__palette__' }, 'Choose any tool with ⌘K…'));
      if (current && W.cleanSlug(current)) {
        if (!choices.some(function (choice) { return choice.slug === current; })) select.appendChild(node('option', { value: current }, toolTitle(current) + ' · ' + current));
        select.value = current;
      }
    });
  }
  function ensureTool(slug) {
    slug = W.cleanSlug(slug); if (!slug) return;
    state.activeTool = slug;
    TOOL_SELECTS.forEach(function (id) {
      var select = $(id); if (!select) return;
      var exists = Array.prototype.some.call(select.options, function (option) { return option.value === slug; });
      if (!exists) select.appendChild(node('option', { value: slug }, toolTitle(slug) + ' · ' + slug));
    });
  }
  function setActiveTool(slug, target) {
    ensureTool(slug);
    if (target && target.tagName === 'SELECT') target.value = slug;
    TOOL_SELECTS.forEach(function (id) { var select = $(id); if (select && !target) select.value = slug; });
    status('Selected ' + toolTitle(slug) + '. Use it in the current panel.');
  }

  function loadMetadata() {
    if (state.meta) return Promise.resolve(state.meta);
    if (state.metaPromise) return state.metaPromise;
    var controller = typeof AbortController !== 'undefined' ? new AbortController() : null, timer = null;
    if (controller) timer = setTimeout(function () { controller.abort(); }, 12000);
    state.metaPromise = fetch('workspace-metadata.json', controller ? { signal: controller.signal } : undefined)
      .then(function (response) { if (!response.ok) throw new Error('HTTP ' + response.status); return response.json(); })
      .then(function (data) {
        if (timer) clearTimeout(timer);
        state.meta = W.metadata(data); populateToolSelects();
        if (window.mpWorkspacePanels) window.mpWorkspacePanels.onMetadata();
        applyConstraints(); return state.meta;
      })
      .catch(function (error) {
        if (timer) clearTimeout(timer); state.metaPromise = null;
        status('Workbench metadata could not load. The plain catalogue still works; try again when you need constraints.', true);
        return null;
      });
    return state.metaPromise;
  }
  function loadSpec(slug) {
    slug = W.cleanSlug(slug); if (!slug) return Promise.resolve(null);
    if (state.specs[slug]) return Promise.resolve(state.specs[slug]);
    if (state.specPromises[slug]) return state.specPromises[slug];
    var controller = typeof AbortController !== 'undefined' ? new AbortController() : null, timer = null;
    if (controller) timer = setTimeout(function () { controller.abort(); }, 10000);
    state.specPromises[slug] = fetch('api/tools/' + encodeURIComponent(slug) + '.json', controller ? { signal: controller.signal } : undefined)
      .then(function (response) { if (!response.ok) throw new Error('HTTP ' + response.status); return response.json(); })
      .then(function (spec) { if (timer) clearTimeout(timer); state.specs[slug] = spec; delete state.specPromises[slug]; return spec; })
      .catch(function () { if (timer) clearTimeout(timer); delete state.specPromises[slug]; return null; });
    return state.specPromises[slug];
  }
  function loadCatalogue() {
    var wrap = $('wb-catalogue'); if (wrap) wrap.hidden = false;
    if (window.mpExplore) {
      if (W.preferences().lowBandwidth) window.mpExplore.setLowBandwidth(true);
      try { return Promise.resolve(window.mpExplore.warm()); } catch (e) { status('The catalogue could not start. Try Load catalogue again.', true); }
    }
    return Promise.resolve();
  }
  function applyConstraints() {
    if (!state.meta || !window.mpExplore || !window.mpExplore.state.rows.length) return;
    window.mpExplore.state.rows.forEach(function (row) { row.workspace = state.meta.map[row.slug] || null; });
    var hasConstraints = Object.keys(state.constraints).some(function (key) { return state.constraints[key] !== 'any'; });
    window.mpExplore.setExtra(hasConstraints ? function (row) { return W.constraintMatches(row.workspace, state.constraints); } : null);
    if (window.mpWorkspacePanels) window.mpWorkspacePanels.filterStatus();
  }
  function constraintChanged(id) {
    var key = CONSTRAINTS[id]; if (!key) return;
    state.constraints[key] = $(id).value;
    var active = Object.keys(state.constraints).some(function (k) { return state.constraints[k] !== 'any'; });
    if (active) { loadMetadata(); loadCatalogue(); }
    applyConstraints();
    if (window.mpWorkspacePanels) window.mpWorkspacePanels.filterStatus();
  }
  function resetConstraints() {
    Object.keys(CONSTRAINTS).forEach(function (id) { state.constraints[CONSTRAINTS[id]] = 'any'; var el = $(id); if (el) el.value = 'any'; });
    applyConstraints(); if (window.mpWorkspacePanels) window.mpWorkspacePanels.filterStatus(); toast('Constraint filters reset');
  }

  function showTab(name, focus) {
    if (PANEL_IDS.indexOf(name) === -1) name = 'discover';
    PANEL_IDS.forEach(function (id) {
      var panel = $('wb-panel-' + id), tab = $('wb-tab-' + id); if (!panel || !tab) return;
      var active = id === name; panel.hidden = !active; tab.setAttribute('aria-selected', String(active)); tab.tabIndex = active ? 0 : -1;
    });
    if (focus) { var tab = $('wb-tab-' + name); if (tab) tab.focus(); }
    if (name !== 'discover' && name !== 'accessibility') loadMetadata();
    if (name === 'taxonomy') loadCatalogue();
    if (window.mpWorkspacePanels) window.mpWorkspacePanels.showTab(name);
  }

  function paletteActions() {
    return [
      { title: 'Load catalogue', meta: 'Discover · full or lite payload', action: 'load-catalogue' },
      { title: 'Open guided jobs', meta: 'Existing multi-step workflows', action: 'open-jobs' },
      { title: 'Toggle low-bandwidth mode', meta: 'Use the small catalogue tier', action: 'low-bandwidth' },
      { title: 'Check offline readiness', meta: 'Offline & data panel', action: 'check-offline' },
      { title: 'Export workspace JSON', meta: 'Presets, journeys, results and more', action: 'export-data' },
      { title: 'Open taxonomy map', meta: 'Categories and relationships', action: 'open-taxonomy' },
      { title: 'Open result framework', meta: 'Receipts, explainers and share cards', action: 'open-results' }
    ];
  }
  function paletteTools(query) {
    var rows = window.mpExplore && window.mpExplore.state && window.mpExplore.state.rows || [], q = String(query || '').toLowerCase().trim();
    if (!rows.length) return [];
    return rows.filter(function (row) {
      if (!q) return true;
      var hay = [row.title, row.desc, row.slug, (row.tags || []).join(' '), row.catName].join(' ').toLowerCase();
      return q.split(/\s+/).every(function (word) { return hay.indexOf(word) !== -1; });
    }).slice(0, 12).map(function (row) { return { title: row.title, meta: row.catName + ' · ' + row.slug, tool: row }; });
  }
  function renderPalette(query) {
    var host = $('wb-palette-results'); if (!host) return; clear(host);
    var q = String(query || '').toLowerCase().trim(), items = [];
    paletteActions().forEach(function (item) {
      if (!q || (item.title + ' ' + item.meta).toLowerCase().indexOf(q) !== -1) items.push(item);
    });
    paletteTools(query).forEach(function (item) { items.push(item); });
    state.paletteItems = items; state.paletteIndex = Math.min(state.paletteIndex, Math.max(0, items.length - 1));
    if (!items.length) { host.appendChild(node('p', { class: 'wb-empty' }, window.mpExplore && window.mpExplore.loading() ? 'Loading the catalogue…' : 'No matching tools or actions. Try a broader search.')); return; }
    items.forEach(function (item, index) {
      var button = node('button', { type: 'button', class: 'wb-palette-result', role: 'option', 'data-palette-index': String(index), 'aria-selected': String(index === state.paletteIndex) });
      var main = node('span'); main.appendChild(node('span', {}, item.title)); main.appendChild(node('small', {}, item.meta || (item.tool ? 'Open tool' : 'Workbench action'))); button.appendChild(main);
      button.appendChild(node('span', {}, item.tool ? '↵' : '→')); host.appendChild(button);
    });
  }
  function openPalette(target) {
    var dialog = $('wb-palette'); if (!dialog) return;
    state.paletteTarget = target || null; state.paletteReturnFocus = document.activeElement; state.paletteIndex = 0;
    if (typeof dialog.showModal === 'function') { try { dialog.showModal(); } catch (e) { dialog.setAttribute('open', ''); } }
    else dialog.setAttribute('open', '');
    renderPalette(''); loadCatalogue();
    var input = $('wb-palette-input'); if (input) { input.value = ''; setTimeout(function () { input.focus(); }, 0); }
  }
  function closePalette() {
    var dialog = $('wb-palette'); if (!dialog) return;
    if (typeof dialog.close === 'function' && dialog.open) dialog.close(); else dialog.removeAttribute('open');
    if (state.paletteReturnFocus && state.paletteReturnFocus.focus) state.paletteReturnFocus.focus();
  }
  function choosePalette(index, event) {
    var item = state.paletteItems[index]; if (!item) return;
    if (item.tool) {
      if (state.paletteTarget) { setActiveTool(item.tool.slug, state.paletteTarget); closePalette(); return; }
      closePalette();
      if (event && event.shiftKey) location.href = W.fullToolUrl(item.tool.slug);
      else location.href = item.tool.url || W.fullToolUrl(item.tool.slug, { workspace: false });
      return;
    }
    closePalette();
    if (item.action === 'open-jobs') location.href = 'jobs.html';
    else if (item.action === 'open-taxonomy') showTab('taxonomy', true);
    else if (item.action === 'open-results') showTab('results', true);
    else if (window.mpWorkspacePanels) window.mpWorkspacePanels.action(item.action, null);
  }
  function wirePalette() {
    var input = $('wb-palette-input'), host = $('wb-palette-results');
    if (input) input.addEventListener('input', function () { state.paletteIndex = 0; renderPalette(input.value); });
    if (input) input.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault(); var delta = event.key === 'ArrowDown' ? 1 : -1;
        state.paletteIndex = Math.max(0, Math.min(state.paletteItems.length - 1, state.paletteIndex + delta)); renderPalette(input.value);
        var selected = host && host.querySelector('[aria-selected="true"]'); if (selected && selected.scrollIntoView) selected.scrollIntoView({ block: 'nearest' });
      } else if (event.key === 'Enter') { event.preventDefault(); choosePalette(state.paletteIndex, event); }
      else if (event.key === 'Escape') { event.preventDefault(); closePalette(); }
    });
    if (host) host.addEventListener('click', function (event) { var button = event.target.closest('[data-palette-index]'); if (button) choosePalette(Number(button.getAttribute('data-palette-index')), event); });
    var dialog = $('wb-palette'); if (dialog) dialog.addEventListener('close', function () { state.paletteTarget = null; });
  }

  function wire() {
    document.addEventListener('click', function (event) {
      var tab = event.target.closest('[data-wb-tab]'); if (tab) { showTab(tab.getAttribute('data-wb-tab')); return; }
      var action = event.target.closest('[data-wb-action]'); if (!action) return;
      var name = action.getAttribute('data-wb-action');
      if (name === 'palette') { event.preventDefault(); openPalette(null); return; }
      if (name === 'accessibility') { event.preventDefault(); showTab('accessibility', true); return; }
      if (name === 'close-palette') { event.preventDefault(); closePalette(); return; }
      if (name === 'load-catalogue') { event.preventDefault(); loadCatalogue().then(function () { if (window.mpWorkspacePanels) window.mpWorkspacePanels.filterStatus(); }); return; }
      if (name === 'reset-constraints') { event.preventDefault(); resetConstraints(); return; }
      if (name === 'open-taxonomy') { event.preventDefault(); showTab('taxonomy', true); return; }
      if (name === 'open-results') { event.preventDefault(); showTab('results', true); return; }
      if (window.mpWorkspacePanels) window.mpWorkspacePanels.action(name, action);
    });
    document.addEventListener('change', function (event) {
      if (CONSTRAINTS[event.target.id]) constraintChanged(event.target.id);
      if (TOOL_SELECTS.indexOf(event.target.id) !== -1) {
        if (event.target.value === '__palette__') { event.target.value = state.activeTool || ''; openPalette(event.target); }
        else if (event.target.value) { state.activeTool = event.target.value; ensureTool(event.target.value); }
      }
    });
    document.addEventListener('keydown', function (event) {
      if ((event.ctrlKey || event.metaKey) && !event.altKey && String(event.key).toLowerCase() === 'k') { event.preventDefault(); openPalette(null); return; }
      var tab = event.target.closest && event.target.closest('[data-wb-tab]');
      if (tab && (event.key === 'ArrowRight' || event.key === 'ArrowLeft')) {
        event.preventDefault(); var current = PANEL_IDS.indexOf(tab.getAttribute('data-wb-tab')), delta = event.key === 'ArrowRight' ? 1 : -1;
        showTab(PANEL_IDS[(current + delta + PANEL_IDS.length) % PANEL_IDS.length], true);
      }
    });
    document.addEventListener('mp:explore-ready', function () { applyConstraints(); if (window.mpWorkspacePanels) window.mpWorkspacePanels.onExplore(); });
    document.addEventListener('mp:workspace-change', function () { if (window.mpWorkspacePanels) window.mpWorkspacePanels.renderAll(); });
    window.addEventListener('storage', function (event) { if (event.key === W.key || event.key === 'mp.toolbox.v1' || event.key === 'mp.accessibility.preferences.v1') { populateToolSelects(); if (window.mpWorkspacePanels) window.mpWorkspacePanels.renderAll(); } });
    wirePalette();
  }

  var UI = { state: state, $: $, node: node, clear: clear, status: status, toast: toast, copyText: copyText, download: download,
    formatInputs: formatInputs, toolTitle: toolTitle, toolChoices: toolChoices, populateToolSelects: populateToolSelects,
    ensureTool: ensureTool, setActiveTool: setActiveTool, loadMetadata: loadMetadata, loadSpec: loadSpec, loadCatalogue: loadCatalogue,
    applyConstraints: applyConstraints, showTab: showTab, openPalette: openPalette, closePalette: closePalette };
  window.mpWorkspaceUI = UI;

  var initAttempts = 0;
  function init() {
    if (!W) { status('The workbench core could not load. Reload to try again.', true); return; }
    // Deferred scripts execute in order, but init() may run as soon as this
    // file evaluates, before the following panel file has evaluated. Wait one
    // task for that registry rather than shipping an inert workbench.
    if (!window.mpWorkspacePanels) {
      if (initAttempts++ < 20) { setTimeout(init, 0); return; }
      status('The workbench panels could not load. Reload to try again.', true); return;
    }
    wire();
    if (window.mpWorkspacePanels) window.mpWorkspacePanels.init();
    if (window.mpExplore && window.mpExplore.ready()) applyConstraints();
    var low = !!W.preferences().lowBandwidth;
    document.documentElement.classList.toggle('wb-low-data', low);
    if (window.mpExplore) window.mpExplore.setLowBandwidth(low);
    if (window.mpWorkspacePanels) window.mpWorkspacePanels.syncLowBandwidth();
    try {
      var params = new URLSearchParams(location.search), requested = params.get('panel'), tool = params.get('tool');
      if (tool && W.cleanSlug(tool)) { ensureTool(tool); state.activeTool = tool; TOOL_SELECTS.forEach(function (id) { var select = $(id); if (select) select.value = tool; }); }
      if (requested && PANEL_IDS.indexOf(requested) !== -1) showTab(requested);
    } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
