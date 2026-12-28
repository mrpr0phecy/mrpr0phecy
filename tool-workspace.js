/* tool-workspace.js — opt-in local capture drawer for a running tool.
   Loaded only by the workspace=1 bootstrap; ordinary tool pages never fetch it. */
(function (global) {
  'use strict';
  var W = global.mpWorkspace;
  if (!W) return;
  var state = { root: null, slug: '', spec: null, session: null, drawer: null, els: {}, loadedSlug: '', recipe: null, recipeIndex: 0 };

  function cleanSlug(value) { return W.cleanSlug(value); }
  function slugFromLocation() {
    try {
      var params = new URLSearchParams(global.location.search), fromParam = cleanSlug(params.get('card'));
      if (fromParam) return fromParam;
      var match = /(?:^|\/)tool\/([a-z0-9-]+)\.html(?:$|[?#])/.exec(global.location.pathname);
      return match ? cleanSlug(match[1]) : '';
    } catch (e) { return ''; }
  }
  function base() { return /(^|\/)tool\/[^/]+$/.test(global.location.pathname) ? '../' : ''; }
  function el(tag, attrs, textValue) {
    var node = global.document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (key) { if (attrs[key] != null) node.setAttribute(key, attrs[key]); });
    if (textValue != null) node.textContent = textValue;
    return node;
  }
  function clear(node) { while (node && node.firstChild) node.removeChild(node.firstChild); }
  function button(label, primary, handler) { var b = el('button', { type: 'button', class: primary ? 'tw-primary' : '' }, label); b.addEventListener('click', handler); return b; }
  function status(message, error) { if (state.els.status) { state.els.status.textContent = message || ''; state.els.status.classList.toggle('tw-error', !!error); } }
  function copyText(value, message) {
    if (global.navigator.clipboard && global.navigator.clipboard.writeText) return global.navigator.clipboard.writeText(value).then(function () { status(message || 'Copied'); }, function () { fallback(value, message); });
    fallback(value, message); return Promise.resolve();
  }
  function fallback(value, message) {
    var area = el('textarea', { readonly: '' }); area.value = value; area.style.position = 'fixed'; area.style.opacity = '0'; global.document.body.appendChild(area); area.select();
    var ok = false; try { ok = global.document.execCommand('copy'); } catch (e) {} area.remove(); status(ok ? (message || 'Copied') : 'Copy unavailable — select the text instead', !ok);
  }
  function download(name, value, type) {
    try { var blob = new Blob([value], { type: type || 'text/plain;charset=utf-8' }), url = URL.createObjectURL(blob), a = el('a', { href: url, download: name }); global.document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 1000); status('Downloaded ' + name); }
    catch (e) { status('Download unavailable in this browser.', true); }
  }
  function section(title, open) {
    var details = el('details', open ? { open: '' } : {}), summary = el('summary', {}, title); details.appendChild(summary); var body = el('div'); details.appendChild(body); state.drawer.body.appendChild(details); return body;
  }
  function actions() { var box = el('div', { class: 'tw-actions' }); return box; }
  function addAction(box, label, primary, handler) { var b = button(label, primary, handler); box.appendChild(b); return b; }
  function item(title, meta, controls) {
    var wrap = el('div', { class: 'tw-item' }); wrap.appendChild(el('strong', {}, title)); if (meta) wrap.appendChild(el('small', {}, meta));
    if (controls && controls.length) { var box = actions(); controls.forEach(function (control) { if (control.href) box.appendChild(el('a', { href: control.href, class: '' }, control.label)); else box.appendChild(button(control.label, false, control.handler)); }); wrap.appendChild(box); }
    return wrap;
  }
  function list(host, entries, empty) { clear(host); if (!entries.length) { host.appendChild(el('p', {}, empty)); return; } entries.forEach(function (entry) { host.appendChild(entry); }); }

  function applyInputs(inputs) {
    if (!state.root || !inputs) return 0;
    var nodes = state.root.querySelectorAll('input[id], select[id], textarea[id]'), changed = 0;
    for (var i = 0; i < nodes.length; i++) {
      var node = nodes[i], key = node.id; if (!Object.prototype.hasOwnProperty.call(inputs, key)) continue;
      var type = String(node.type || node.tagName || '').toLowerCase(), value = inputs[key];
      if (type === 'checkbox' || type === 'radio') node.checked = value === true || value === '1' || value === 'on' || value === 'true';
      else node.value = value == null ? '' : value;
      try { node.dispatchEvent(new Event('input', { bubbles: true })); } catch (e) {}
      try { node.dispatchEvent(new Event('change', { bubbles: true })); } catch (e2) {}
      changed++;
    }
    return changed;
  }
  function capture() {
    if (!state.root || !state.slug) { status('The tool is not ready yet.', true); return null; }
    var session = W.capture(state.root, state.slug, state.spec); state.session = session; W.recordHistory(session);
    status('Captured ' + Object.keys(session.inputs || {}).length + ' input(s) and ' + Object.keys(session.outputs || {}).length + ' output(s) locally.');
    renderAll(); return session;
  }
  function ensureSession() { return state.session || capture(); }
  function outcome() { if (state.slug && state.session) W.trackOutcome(state.slug, 'export'); }
  function savePreset() {
    var session = ensureSession(); if (!session) return; var name = state.els.presetName && state.els.presetName.value.trim() || state.slug + ' preset';
    W.savePreset(name, state.slug, session.inputs, true); if (state.els.presetName) state.els.presetName.value = ''; status('Preset saved locally.'); renderLists();
  }
  function saveScenario() {
    var session = ensureSession(); if (!session) return; var name = state.els.scenarioName && state.els.scenarioName.value.trim() || 'Scenario';
    W.saveScenario(name, state.slug, session.inputs); if (state.els.scenarioName) state.els.scenarioName.value = ''; status('Scenario saved locally. Run it from the workbench Scenario Bench.'); renderLists();
  }
  function saveReceipt() {
    var session = ensureSession(); if (!session) return; W.recordReceipt(session, state.spec); W.trackOutcome(state.slug, 'export'); status('Receipt saved locally.'); renderAll();
  }
  function renderReceipt() {
    var session = state.session, spec = state.spec;
    if (state.els.receipt) state.els.receipt.value = session ? W.receiptText(session, spec) : 'Capture the current tool first.';
    if (state.els.explainer) state.els.explainer.textContent = session ? explanation(session, spec) : 'Capture a result to see the published method and input/output trail.';
    if (state.els.units) {
      clear(state.els.units); if (!session) state.els.units.appendChild(el('p', {}, 'No unit chain yet.'));
      else { var listEl = el('ol'); W.unitChain(session, spec).forEach(function (step) { listEl.appendChild(el('li', {}, step.label + ': ' + step.value + ' [' + step.unit + ']')); }); state.els.units.appendChild(listEl); }
    }
    if (state.els.shareCard) state.els.shareCard.textContent = session ? W.shareCardText(session, spec) : 'No result to share yet.';
    if (state.els.freshness) state.els.freshness.textContent = W.freshnessText(spec, session);
  }
  function explanation(session, spec) {
    var assumptions = W.sessionAssumptions(session, spec);
    var lines = ['1. Inputs: ' + Object.keys(session.inputs || {}).length, '2. Method: ' + (spec && spec.formula ? String(spec.formula).replace(/<[^>]*>/g, ' ') : 'not published'), '3. Outputs: ' + (Object.keys(session.outputs || {}).length ? Object.keys(session.outputs).map(function (key) { return W.outputLabel(spec, key) + '=' + session.outputs[key]; }).join('; ') : 'not captured'), '4. Assumptions: ' + (assumptions.length ? assumptions.join('; ') : 'no separate assumptions published or captured'), '5. ' + W.freshnessText(spec, session).replace(/\n/g, ' · ')];
    return lines.join('\n');
  }
  function renderLists() {
    if (state.els.presets) list(state.els.presets, W.list('presets').filter(function (p) { return p.slug === state.slug; }).map(function (preset) {
      return item(preset.name, UIInputs(preset.inputs), [
        { label: 'Apply', handler: function () { var n = applyInputs(preset.inputs); status(n + ' control(s) updated; press the tool result control if needed.'); } },
        { label: 'Copy link', handler: function () { copyText(W.presetUrl(preset), 'Preset link copied'); } },
        { label: 'Delete', handler: function () { W.remove('presets', preset.id); renderLists(); } }
      ]);
    }), 'No presets for this tool yet.');
    if (state.els.history) list(state.els.history, W.list('history').filter(function (h) { return h.slug === state.slug; }).slice(0, 12).map(function (entry) {
      return item((entry.at || '').slice(0, 19).replace('T', ' '), UIInputs(entry.inputs), [
        { label: 'Rewind', handler: function () { var n = applyInputs(entry.inputs); status(n + ' control(s) rewound locally.'); } },
        { label: 'Open link', href: W.toolUrl(entry.slug, entry.inputs, { run: false }) }
      ]);
    }), 'No input history for this tool yet.');
    if (state.els.scenarios) list(state.els.scenarios, W.list('scenarios').filter(function (s) { return s.slug === state.slug; }).map(function (scenario) {
      return item(scenario.name, UIInputs(scenario.inputs), [
        { label: 'Use', handler: function () { applyInputs(scenario.inputs); status('Scenario inputs applied locally.'); } },
        { label: 'Delete', handler: function () { W.remove('scenarios', scenario.id); renderLists(); } }
      ]);
    }), 'No scenarios for this tool yet.');
  }
  function UIInputs(inputs) { var keys = Object.keys(inputs || {}); return keys.length ? keys.slice(0, 4).map(function (key) { return key + '=' + String(inputs[key]).slice(0, 40); }).join(' · ') : 'No inputs'; }
  function renderAll() { renderLists(); renderReceipt(); }

  function buildIssue() {
    var session = state.session || capture(); if (!session) return;
    var report = { slug: state.slug, title: state.spec && state.spec.title || state.slug, url: global.location.href, at: new Date().toISOString(), steps: state.els.reportSteps && state.els.reportSteps.value || 'Open the tool, enter the captured values and use the result control.', actual: state.els.reportActual && state.els.reportActual.value || '', expected: state.els.reportExpected && state.els.reportExpected.value || '', notes: state.els.reportNotes && state.els.reportNotes.value || '', inputs: session.inputs, browser: global.navigator.userAgent };
    W.put('reports', report); if (state.els.issueOutput) state.els.issueOutput.value = W.issueText(report); status('Issue report built locally. Review it before sending.');
  }
  function addReminder() {
    var date = state.els.reminderDate && state.els.reminderDate.value; if (!date) { status('Choose a review date.', true); return; }
    W.addReminder(state.slug, date); status('Local review reminder saved for ' + date + '.');
  }
  function workspaceLink(panel) { var a = el('a', { href: base() + 'workspace.html?panel=' + panel + '&tool=' + encodeURIComponent(state.slug) }, panel === 'offline' ? 'Open offline field kits →' : panel === 'journeys' ? 'Open journey builder →' : 'Open scenario bench →'); return a; }

  function readRecipe() {
    try {
      var params = new URLSearchParams(global.location.search); state.recipe = W.parseRecipe(params.get('recipe'));
      var step = parseInt(params.get('step') || '1', 10); state.recipeIndex = state.recipe ? Math.max(0, Math.min(state.recipe.steps.length - 1, step - 1)) : 0;
    } catch (e) { state.recipe = null; state.recipeIndex = 0; }
  }
  function handoffValue(from) {
    if (!state.root || !from) return '';
    var inputs = W.captureInputs(state.root); if (Object.prototype.hasOwnProperty.call(inputs, from)) return inputs[from];
    var outputs = W.captureOutputs(state.root, { outputs: [{ name: from }] }); return outputs[from] || '';
  }
  function renderRecipeRail() {
    var host = state.els.recipeRail; if (!host) return; clear(host);
    if (!state.recipe) return;
    var recipe = state.recipe, index = state.recipeIndex, step = recipe.steps[index], next = recipe.steps[index + 1];
    host.appendChild(el('p', { class: 'tw-note' }, 'Recipe: ' + (recipe.name || 'Untitled') + ' · step ' + (index + 1) + ' of ' + recipe.steps.length + ' · ' + (step.title || step.slug)));
    var nav = actions();
    if (index > 0) addAction(nav, '← Previous step', false, function () { global.location.href = W.journeyUrl(recipe, index - 1, {}, { base: base() }); });
    if (next) addAction(nav, 'Next step →', true, function () {
      var values = {}, carry = step.carry;
      if (carry && carry.from && carry.to) {
        var value = handoffValue(carry.from);
        if (!value) { status('Waiting for ' + carry.from + ' on this step. Capture or calculate it before continuing.', true); return; }
        values[carry.to] = value;
      }
      global.location.href = W.journeyUrl(recipe, index + 1, values, { base: base() });
    });
    host.appendChild(nav);
    var share = actions(); addAction(share, 'Copy recipe link', false, function () { copyText(W.journeyUrl(recipe, 0, {}, { base: base() }), 'Recipe link copied'); }); host.appendChild(share);
    if (!next) host.appendChild(el('p', {}, 'This is the last step. The tool remains available for further use.'));
  }

  function buildDrawer() {
    var drawer = el('aside', { class: 'tw-drawer', 'aria-label': 'Local tool workbench' }), head = el('div', { class: 'tw-head' }), title = el('strong', {}, '⚙ Local workbench');
    var toggle = button('Hide', false, function () { drawer.classList.toggle('tw-collapsed'); toggle.textContent = drawer.classList.contains('tw-collapsed') ? 'Show' : 'Hide'; }); head.appendChild(title); head.appendChild(toggle); drawer.appendChild(head);
    var body = el('div', { class: 'tw-body' }); drawer.appendChild(body); state.drawer = { root: drawer, body: body }; state.els = {};
    state.els.recipeRail = el('div', { class: 'tw-recipe-rail' }); body.appendChild(state.els.recipeRail); renderRecipeRail();
    var captureSection = section('Capture, presets & scenarios', true);
    captureSection.appendChild(el('p', {}, 'Nothing is saved until you press a button. Password and file inputs are excluded. Results stay in this browser.'));
    var captureActions = actions(); addAction(captureActions, 'Capture current session', true, capture); captureSection.appendChild(captureActions);
    state.els.status = el('p', { class: 'tw-status', role: 'status', 'aria-live': 'polite' }); captureSection.appendChild(state.els.status);
    var presetLabel = el('label', {}, 'Preset name'), presetName = el('input', { type: 'text', maxlength: '120', placeholder: 'My usual setup' }); presetLabel.appendChild(presetName); captureSection.appendChild(presetLabel); state.els.presetName = presetName;
    var presetActions = actions(); addAction(presetActions, 'Save preset', false, savePreset); addAction(presetActions, 'Copy filled link', false, function () { var session = ensureSession(); if (session) copyText(W.toolUrl(state.slug, session.inputs, { run: true }), 'Filled link copied'); }); captureSection.appendChild(presetActions);
    state.els.presets = el('div', { class: 'tw-list' }); captureSection.appendChild(state.els.presets);
    var scenarioLabel = el('label', {}, 'Scenario name'), scenarioName = el('input', { type: 'text', maxlength: '120', placeholder: 'Conservative case' }); scenarioLabel.appendChild(scenarioName); captureSection.appendChild(scenarioLabel); state.els.scenarioName = scenarioName;
    var scenarioActions = actions(); addAction(scenarioActions, 'Save scenario', false, saveScenario); captureSection.appendChild(scenarioActions); captureSection.appendChild(workspaceLink('scenarios'));
    state.els.scenarios = el('div', { class: 'tw-list' }); captureSection.appendChild(state.els.scenarios);

    var historySection = section('Input history & rewind', false); historySection.appendChild(el('p', {}, 'Rewind applies the saved values to this open tool. Open link creates a shareable filled URL.')); state.els.history = el('div', { class: 'tw-list' }); historySection.appendChild(state.els.history);

    var receiptSection = section('Result receipt & share card', false);
    state.els.receipt = el('textarea', { rows: '9', readonly: '' }); receiptSection.appendChild(state.els.receipt);
    var receiptActions = actions(); addAction(receiptActions, 'Save receipt', true, saveReceipt); addAction(receiptActions, 'Copy', false, function () { outcome(); copyText(state.els.receipt.value, 'Receipt copied'); }); addAction(receiptActions, 'Print', false, function () { outcome(); printReceipt(); }); addAction(receiptActions, 'Download', false, function () { outcome(); download('result-receipt.txt', state.els.receipt.value); }); receiptSection.appendChild(receiptActions);
    state.els.shareCard = el('pre', { class: 'tw-pre' }); receiptSection.appendChild(state.els.shareCard);
    var shareActions = actions(); addAction(shareActions, 'Copy share card', false, function () { outcome(); if (state.session) W.recordShareCard(state.session, state.spec); copyText(state.els.shareCard.textContent, 'Share card copied'); }); addAction(shareActions, 'Download static card', false, function () { outcome(); if (state.session) W.recordShareCard(state.session, state.spec); download('result-share-card.html', W.shareCardHTML(state.session, state.spec), 'text/html;charset=utf-8'); }); receiptSection.appendChild(shareActions);

    var explainSection = section('Calculation explainer & unit chain', false); state.els.explainer = el('pre', { class: 'tw-pre' }); explainSection.appendChild(state.els.explainer); state.els.units = el('div'); explainSection.appendChild(state.els.units);
    var copyExplain = actions(); addAction(copyExplain, 'Copy explanation', false, function () { copyText(state.els.explainer.textContent, 'Explanation copied'); }); explainSection.appendChild(copyExplain);

    var reviewSection = section('Freshness, reminders & issue report', false); state.els.freshness = el('p', { class: 'tw-note' }); reviewSection.appendChild(state.els.freshness);
    var reminderLabel = el('label', {}, 'Local recheck date'), reminderDate = el('input', { type: 'date' }); reminderLabel.appendChild(reminderDate); reviewSection.appendChild(reminderLabel); state.els.reminderDate = reminderDate; var reminderActions = actions(); addAction(reminderActions, 'Save reminder', false, addReminder); reviewSection.appendChild(reminderActions);
    [['Steps', 'reportSteps', 'text'], ['Observed result', 'reportActual', 'text'], ['Expected result', 'reportExpected', 'text'], ['Notes', 'reportNotes', 'textarea']].forEach(function (definition) { var label = el('label', {}, definition[1]), input = el(definition[2] === 'textarea' ? 'textarea' : 'input', definition[2] === 'textarea' ? { rows: '3' } : { type: 'text' }); label.appendChild(input); reviewSection.appendChild(label); state.els[definition[1]] = input; });
    var reportActions = actions(); addAction(reportActions, 'Build issue report', true, buildIssue); reviewSection.appendChild(reportActions); state.els.issueOutput = el('textarea', { rows: '8', readonly: '' }); reviewSection.appendChild(state.els.issueOutput);
    var issueActions = actions(); addAction(issueActions, 'Copy report', false, function () { copyText(state.els.issueOutput.value, 'Issue report copied'); }); addAction(issueActions, 'Download report', false, function () { download('tool-issue-report.txt', state.els.issueOutput.value); }); reviewSection.appendChild(issueActions);

    var offlineSection = section('Offline & journeys', false); offlineSection.appendChild(workspaceLink('offline')); offlineSection.appendChild(workspaceLink('journeys')); offlineSection.appendChild(el('p', {}, 'Field kits cache files only after you explicitly create one in the workbench.'));
    return drawer;
  }
  function printReceipt() {
    var value = state.els.receipt && state.els.receipt.value; if (!value) return; var win = global.open('', '_blank'); if (!win) { status('Print window blocked; copy the receipt instead.', true); return; }
    var pre = win.document.createElement('pre'); pre.style.cssText = 'white-space:pre-wrap;font:14px/1.5 system-ui;padding:24px'; pre.textContent = value; win.document.body.appendChild(pre); win.print();
  }
  function loadSpec() {
    if (!state.slug) return; var controller = typeof AbortController !== 'undefined' ? new AbortController() : null, timer = controller ? setTimeout(function () { controller.abort(); }, 8000) : null;
    fetch(base() + 'api/tools/' + encodeURIComponent(state.slug) + '.json', controller ? { signal: controller.signal } : undefined).then(function (response) { if (!response.ok) throw new Error('HTTP ' + response.status); return response.json(); }).then(function (spec) { if (timer) clearTimeout(timer); if (state.loadedSlug !== state.slug) return; state.spec = spec; renderReceipt(); }).catch(function () { if (timer) clearTimeout(timer); if (state.loadedSlug === state.slug) status('Published spec unavailable; local capture and rewind still work.', true); });
  }
  function loadDrawerStyle() {
    if (!global.document) return;
    try { var prefs = JSON.parse(global.localStorage.getItem('mp.workspace.preferences.v1') || '{}') || {}; global.document.documentElement.classList.toggle('tw-low-data', prefs.lowBandwidth === true); } catch (e) {}
    if (global.document.getElementById('tool-workspace-style')) return;
    var link = el('link', { id: 'tool-workspace-style', rel: 'stylesheet', href: base() + 'tool-workspace.css?v=74' });
    try {
      var params = new URLSearchParams(global.location.search);
      if (params.get('workspaceKit') === '1' && params.get('kit')) { link.href += '&workspaceKit=1&kit=' + encodeURIComponent(params.get('kit')); }
    } catch (e) {}
    (global.document.head || global.document.documentElement).appendChild(link);
  }
  function attach(root, slug) {
    if (!root || !global.document) return null; slug = cleanSlug(slug || slugFromLocation()); if (!slug) return null;
    loadDrawerStyle();
    if (state.drawer && state.root === root && state.slug === slug) return state.drawer.root;
    if (state.drawer && state.drawer.root.parentNode) state.drawer.root.parentNode.removeChild(state.drawer.root);
    state.root = root; state.slug = slug; state.spec = null; state.session = null; state.loadedSlug = slug; readRecipe();
    var drawer = buildDrawer(); state.drawer.root = drawer;
    var host = global.document.getElementById('toolContainer') || global.document.getElementById('tool-main') || root.parentNode || global.document.body;
    if (root.parentNode === host) host.insertBefore(drawer, root); else host.appendChild(drawer);
    W.trackOutcome(slug, 'open'); loadSpec(); renderAll(); return drawer;
  }
  function boot() {
    try { if (!/[?&]workspace=1(?:&|$)/.test(global.location.search)) return; } catch (e) { return; }
    var slug = slugFromLocation(); if (!slug) return;
    var attempts = 0, timer = null;
    function check() {
      var root = null; try { root = global.document.getElementById('tool-root') || global.document.querySelector('#toolContainer .card'); } catch (e) {}
      if (root) { attach(root, slug); if (timer) clearInterval(timer); return true; }
      if (++attempts > 100) { if (timer) clearInterval(timer); return true; } return false;
    }
    global.document.addEventListener('mp:tool-ready', function (event) { if (event.detail && event.detail.root) attach(event.detail.root, slugFromLocation()); });
    if (check()) return; timer = setInterval(check, 100);
  }
  global.mpToolWorkspace = { attach: attach, capture: capture, applyInputs: applyInputs, state: state };
  if (global.document && global.location) {
    if (/[?&]workspace=1(?:&|$)/.test(global.location.search)) {
      if (global.document.readyState === 'loading') global.document.addEventListener('DOMContentLoaded', boot); else boot();
    }
  }
})(typeof window !== 'undefined' ? window : this);
