/* workspace-panels.js — feature panels for workspace.html.
   All dynamic values are inserted with textContent or safe DOM properties. */
(function () {
  'use strict';
  var W = window.mpWorkspace, UI = window.mpWorkspaceUI;
  if (!W || !UI) return;
  var state = UI.state, $ = UI.$, node = UI.node, clear = UI.clear;
  var P = {};

  function actionButton(label, action, extra) {
    var attrs = { type: 'button', class: extra && extra.class || '', 'data-wb-action': action };
    if (extra && extra.id) attrs['data-id'] = extra.id;
    if (extra && extra.slug) attrs['data-slug'] = extra.slug;
    if (extra && extra.index != null) attrs['data-index'] = String(extra.index);
    if (extra && extra.category) attrs['data-category'] = extra.category;
    return node('button', attrs, label);
  }
  function item(title, meta, actions, badges) {
    var wrap = node('div', { class: 'wb-item' }), main = node('div', { class: 'wb-item-main' });
    main.appendChild(node('div', { class: 'wb-item-title' }, title));
    if (meta) main.appendChild(node('div', { class: 'wb-item-meta' }, meta));
    if (badges && badges.length) {
      var badgeBox = node('div'); badges.forEach(function (badge) { badgeBox.appendChild(node('span', { class: 'wb-badge' + (badge.kind ? ' wb-' + badge.kind : '') }, badge.text)); }); main.appendChild(badgeBox);
    }
    wrap.appendChild(main);
    if (actions && actions.length) {
      var box = node('div', { class: 'wb-item-actions' });
      actions.forEach(function (action) {
        if (action.href) box.appendChild(node('a', { href: action.href }, action.label));
        else box.appendChild(actionButton(action.label, action.action, action));
      });
      wrap.appendChild(box);
    }
    return wrap;
  }
  function renderList(host, items, emptyText) {
    if (!host) return; clear(host);
    if (!items.length) { host.appendChild(node('div', { class: 'wb-empty' }, emptyText || 'Nothing saved yet.')); return; }
    items.forEach(function (entry) { host.appendChild(entry); });
  }
  function selectedTool(id) { var el = $(id); return el && el.value && el.value !== '__palette__' ? el.value : state.activeTool; }
  function currentSpec(slug) { return state.specs[slug || state.activeTool] || null; }
  function resultOutcome(session) { var slug = session && session.slug || state.activeTool; if (slug && session) W.trackOutcome(slug, 'export'); }
  function plainFormula(spec) { return spec && spec.formula ? String(spec.formula).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim() : ''; }
  function setText(id, value) { var el = $(id); if (el) el.textContent = value || ''; }
  function setValue(id, value) { var el = $(id); if (el) el.value = value || ''; }

  function blankStep(slug) { return { slug: slug || '', title: slug ? UI.toolTitle(slug) : '', fills: '', carryFrom: '', carryTo: '' }; }
  function parseFills(value) {
    var out = {}, source = String(value || '').trim(); if (!source) return out;
    source.split(';').forEach(function (part) {
      var index = part.indexOf('='); if (index < 1) return;
      var key = part.slice(0, index).trim(), val = part.slice(index + 1).trim();
      if (/^[A-Za-z][A-Za-z0-9_-]{1,63}$/.test(key)) out[key] = val;
    });
    return out;
  }
  function editorJourney() {
    var name = ($('wb-journey-name') && $('wb-journey-name').value.trim()) || 'Untitled recipe';
    var steps = state.journeyEditor.filter(function (step) { return W.cleanSlug(step.slug); }).map(function (step) {
      var result = { slug: step.slug, title: step.title || UI.toolTitle(step.slug), fills: parseFills(step.fills) };
      if (step.carryFrom && step.carryTo) result.carry = { from: step.carryFrom.trim(), to: step.carryTo.trim(), label: step.carryFrom.trim() };
      return result;
    });
    return { name: name, steps: steps };
  }
  function validEditor() {
    var journey = editorJourney();
    if (journey.steps.length < 2 || journey.steps.length > 5) { UI.status('A recipe needs between two and five tools.', true); return null; }
    return journey;
  }
  function saveEditor() {
    var journey = validEditor(); if (!journey) return null;
    var saved = W.put('journeys', journey); UI.toast('Recipe saved locally'); return saved;
  }
  function renderJourneyEditor() {
    var host = $('wb-journey-steps'); if (!host) return; clear(host);
    if (!state.journeyEditor.length) { host.appendChild(node('div', { class: 'wb-empty' }, 'Add two to five tools to begin a recipe.')); return; }
    state.journeyEditor.forEach(function (step, index) {
      var row = node('div', { class: 'wb-step' }); row.appendChild(node('span', { class: 'wb-step-n', 'aria-hidden': 'true' }, String(index + 1)));
      var toolLabel = node('label', {}, 'Tool'), tool = node('select', { 'data-step-tool': String(index) });
      UI.toolChoices().forEach(function (choice) { tool.appendChild(node('option', { value: choice.slug }, choice.title)); });
      if (step.slug && !UI.toolChoices().some(function (choice) { return choice.slug === step.slug; })) tool.appendChild(node('option', { value: step.slug }, step.slug));
      tool.appendChild(node('option', { value: '__palette__' }, 'Choose any tool…')); tool.value = step.slug || '__palette__'; toolLabel.appendChild(tool); row.appendChild(toolLabel);
      [['fills', 'Starter values (field=value; …)', step.fills], ['carryFrom', 'Handoff output ID (optional)', step.carryFrom], ['carryTo', 'Next field ID (optional)', step.carryTo]].forEach(function (definition) {
        var label = node('label', {}, definition[1]), input = node('input', { type: 'text', ['data-step-' + definition[0]]: String(index), placeholder: definition[0] === 'fills' ? 'height=175; weight=70' : 'output-or-input-id' });
        input.value = definition[2] || ''; label.appendChild(input); row.appendChild(label);
      });
      row.appendChild(actionButton('Remove', 'remove-journey-step', { index: index, class: 'wb-remove' })); host.appendChild(row);
    });
    host.querySelectorAll('[data-step-tool]').forEach(function (select) { select.addEventListener('change', function () {
      var index = Number(select.getAttribute('data-step-tool'));
      if (select.value === '__palette__') { UI.openPalette(select); return; }
      state.journeyEditor[index].slug = select.value; state.journeyEditor[index].title = UI.toolTitle(select.value);
    }); });
    host.querySelectorAll('[data-step-fills], [data-step-carryFrom], [data-step-carryTo]').forEach(function (input) { input.addEventListener('input', function () {
      var index = Number(input.getAttribute('data-step-fills') || input.getAttribute('data-step-carryFrom') || input.getAttribute('data-step-carryTo'));
      if (input.hasAttribute('data-step-fills')) state.journeyEditor[index].fills = input.value;
      else if (input.hasAttribute('data-step-carryFrom')) state.journeyEditor[index].carryFrom = input.value;
      else state.journeyEditor[index].carryTo = input.value;
    }); });
  }
  function renderJourneys() {
    renderJourneyEditor();
    var host = $('wb-journey-list'); if (!host) return;
    renderList(host, W.list('journeys').map(function (journey) {
      var link = W.journeyUrl(journey, 0);
      return item(journey.name || 'Untitled recipe', journey.steps.length + ' steps · ' + journey.steps.map(function (step) { return step.slug; }).join(' → '), [
        { label: 'Open first step', href: link }, { label: 'Copy recipe link', action: 'copy-journey', id: journey.id }, { label: 'Delete', action: 'delete-journey', id: journey.id }
      ]);
    }), 'No recipes yet. Add two tools above and save your first journey.');
  }

  function renderPresets() {
    var host = $('wb-preset-list'); if (!host) return;
    renderList(host, W.list('presets').map(function (preset) {
      return item(preset.name || 'Untitled preset', preset.slug + ' · ' + UI.formatInputs(preset.inputs), [
        { label: 'Apply preset', href: W.presetUrl(preset) }, { label: 'Copy link', action: 'copy-preset', id: preset.id }, { label: 'Delete', action: 'delete-preset', id: preset.id }
      ]);
    }), 'No presets yet. Open a tool with ?workspace=1 and choose Save preset.');
  }
  function importPresetLink() {
    var input = $('wb-preset-share'), raw = input && input.value.trim(); if (!raw) { UI.status('Paste a preset link first.', true); return; }
    try {
      var decoded = null, inputs = {}, run = false, slug = '';
      if (/^https?:\/\/|^tool\.html\?|^\.\/tool\.html\?/.test(raw)) {
        var url = new URL(raw, location.href), encoded = url.searchParams.get('preset'); decoded = encoded ? W.shareDecode(encoded) : null;
        url.searchParams.forEach(function (value, key) {
          if (['card', 'workspace', 'preset', 'run', 'step', 'recipe', 'embed', 'job', 't', 'tool', 'q', 'cat', 'src', 'ref', 'text', 'title', 'url', 'action', 'toolbox'].indexOf(key) !== -1) return;
          if (/^[A-Za-z][A-Za-z0-9_-]{1,63}$/.test(key)) inputs[key] = value;
        }); slug = url.searchParams.get('card') || ''; run = url.searchParams.get('run') === '1';
      } else decoded = W.shareDecode(raw);
      if (decoded && decoded.inputs) inputs = decoded.inputs;
      slug = slug || decoded && decoded.slug || ''; var name = decoded && decoded.name || 'Imported preset';
      if (!W.cleanSlug(slug)) throw new Error('The link does not name a valid tool');
      W.savePreset(name, slug, inputs, run); input.value = ''; UI.toast('Preset imported locally'); renderPresets();
    } catch (e) { UI.status('That preset link could not be read. Check the link and try again.', true); }
  }

  function renderScenarios() {
    var host = $('wb-scenario-list'); if (!host) return;
    renderList(host, W.list('scenarios').map(function (scenario) {
      return item(scenario.name || 'Scenario', scenario.slug + ' · ' + UI.formatInputs(scenario.inputs), [
        { label: 'Use inputs', action: 'use-scenario', id: scenario.id }, { label: 'Run', action: 'run-one-scenario', id: scenario.id }, { label: 'Delete', action: 'delete-scenario', id: scenario.id }
      ], scenario.outputs ? [{ text: 'result captured' }] : []);
    }), 'No scenarios yet. Add one from JSON or capture inputs in a tool.');
  }
  function renderHistory() {
    var host = $('wb-history-list'); if (!host) return;
    renderList(host, W.list('history').map(function (entry) {
      return item(entry.title || entry.slug, (entry.at || '').slice(0, 19).replace('T', ' ') + ' · ' + UI.formatInputs(entry.inputs), [
        { label: 'Rewind', href: W.toolUrl(entry.slug, entry.inputs, { run: false }) }, { label: 'Use in bench', action: 'use-history', id: entry.id }
      ]);
    }), 'Input history appears after you capture a tool or run a scenario.');
  }
  function addScenario() {
    var slug = selectedTool('wb-scenario-tool'), raw = $('wb-scenario-inputs') && $('wb-scenario-inputs').value.trim();
    if (!W.cleanSlug(slug)) { UI.status('Choose a tool for this scenario.', true); return; }
    var inputs; try { inputs = raw ? JSON.parse(raw) : {}; } catch (e) { UI.status('Inputs must be valid JSON, for example {"height":175}.', true); return; }
    if (!inputs || typeof inputs !== 'object' || Array.isArray(inputs)) { UI.status('Inputs must be a JSON object.', true); return; }
    var name = $('wb-scenario-name') && $('wb-scenario-name').value.trim() || 'Scenario';
    W.saveScenario(name, slug, inputs); setValue('wb-scenario-name', ''); UI.toast('Scenario saved locally'); renderScenarios();
  }
  function scenarioFromPreset() {
    var presets = W.list('presets'), slug = selectedTool('wb-scenario-tool'), preset = presets.filter(function (p) { return p.slug === slug; })[0] || presets[0];
    if (!preset) { UI.status('Save a preset in a tool first, then use it here.', true); return; }
    UI.ensureTool(preset.slug); setValue('wb-scenario-tool', preset.slug); setValue('wb-scenario-inputs', JSON.stringify(preset.inputs || {}, null, 2)); setValue('wb-scenario-name', preset.name || 'From preset');
  }

  function renderBenchResults() {
    var host = $('wb-scenario-results'); if (!host) return; clear(host);
    if (!state.benchResults || !state.benchResults.length) return;
    var table = node('table', { class: 'wb-table' }), caption = node('caption', {}, 'Captured outputs from the sequential same-origin tool runs'); table.appendChild(caption);
    var head = node('tr'), heads = ['Scenario', 'Inputs', 'Captured outputs']; heads.forEach(function (label) { head.appendChild(node('th', { scope: 'col' }, label)); }); table.appendChild(node('thead')).appendChild(head);
    var body = node('tbody'); state.benchResults.forEach(function (result) {
      var row = node('tr'); row.appendChild(node('td', {}, result.name)); row.appendChild(node('td', {}, UI.formatInputs(result.inputs)));
      var outputKeys = Object.keys(result.outputs || {}); row.appendChild(node('td', {}, outputKeys.length ? outputKeys.map(function (key) { return key + ': ' + result.outputs[key]; }).join('\n') : 'No published output captured'));
      body.appendChild(row);
    });
    if (state.benchRange) {
      var names = Object.keys(state.benchResults.reduce(function (out, result) { Object.keys(result.outputs || {}).forEach(function (key) { out[key] = true; }); return out; }, {}));
      names.forEach(function (key) {
        var values = state.benchResults.map(function (result) { return W.outputNumber(result.outputs[key]); }).filter(function (n) { return isFinite(n); });
        if (values.length > 1) { var row = node('tr'); row.appendChild(node('th', { scope: 'row' }, 'Observed range · ' + key)); row.appendChild(node('td', {}, 'Endpoint scan only')); row.appendChild(node('td', {}, Math.min.apply(Math, values) + ' – ' + Math.max.apply(Math, values))); body.appendChild(row); }
      });
    }
    table.appendChild(body); host.appendChild(table);
  }
  function runBench(slug, scenarios, range) {
    if (state.benchRunning) { UI.status('A scenario bench is already running.', true); return; }
    if (!W.cleanSlug(slug) || !scenarios || !scenarios.length) { UI.status('Choose a tool and at least one scenario.', true); return; }
    if (scenarios.length > 5) scenarios = scenarios.slice(0, 5);
    state.benchRunning = true; state.benchRange = !!range; state.benchResults = [];
    setText('wb-scenario-status', 'Loading the published spec and checking offline classification…'); renderBenchResults();
    UI.loadMetadata().then(function (meta) {
      if (!meta || !meta.map[slug]) throw new Error('offline metadata unavailable');
      if (meta.map[slug].offline !== 'ready') throw new Error('This tool has a reviewed network dependency; the local scenario runner will not send its inputs to it.');
      return UI.loadSpec(slug);
    }).then(function (spec) {
      var host = $('wb-scenario-results'); clear(host); var frameHost = node('div', { 'aria-hidden': 'true' }); frameHost.style.cssText = 'position:fixed;left:-10000px;top:0;width:800px;height:600px;overflow:hidden'; document.body.appendChild(frameHost);
      var frame = node('iframe', { title: 'Scenario capture shell', tabindex: '-1' }); frameHost.appendChild(frame);
      var index = 0;
      function finishOne(outputs) {
        var scenario = scenarios[index], session = { slug: slug, title: spec && spec.title || UI.toolTitle(slug), at: new Date().toISOString(), inputs: scenario.inputs || {}, outputs: outputs || {} };
        state.lastSession = session; state.benchResults.push({ name: scenario.name || 'Scenario ' + (index + 1), inputs: session.inputs, outputs: session.outputs });
        W.recordHistory(session); W.put('scenarios', Object.assign({}, scenario, { slug: slug, inputs: session.inputs, outputs: session.outputs, at: session.at }));
        renderBenchResults(); renderHistory(); index++; if (index < scenarios.length) runNext(); else finishAll();
      }
      function runNext() {
        var scenario = scenarios[index], settled = false, pollTimer = null, timeout = null;
        setText('wb-scenario-status', 'Running ' + (index + 1) + ' of ' + scenarios.length + ' · ' + (scenario.name || scenario.slug) + '…');
        function finish() {
          if (settled) return; settled = true; clearTimeout(pollTimer); clearTimeout(timeout);
          var outputs = {}; try { var doc = frame.contentDocument, root = doc && (doc.querySelector('#toolContainer .card') || doc.querySelector('#tool-root')); outputs = W.captureOutputs(root, spec); } catch (e) {}
          finishOne(outputs);
        }
        function poll(attempt) {
          if (settled) return; var outputs = {}; try { var doc = frame.contentDocument, root = doc && (doc.querySelector('#toolContainer .card') || doc.querySelector('#tool-root')); outputs = W.captureOutputs(root, spec); } catch (e) {}
          var keys = Object.keys(outputs), meaningful = keys.filter(function (key) { return String(outputs[key] == null ? '' : outputs[key]).trim() && !/^[–—−-]$/.test(String(outputs[key]).trim()); });
          // Display fields can update before the actual calculation. Give the
          // tool a few frames and wait for placeholder outputs to settle; the
          // hard timeout still captures an honest partial result for tools
          // whose published output is intentionally blank.
          var placeholders = keys.filter(function (key) { return /^[–—−-]$/.test(String(outputs[key] == null ? '' : outputs[key]).trim()); });
          if ((meaningful.length && attempt >= 3 && !placeholders.length) || attempt >= 20) { finish(); return; }
          pollTimer = setTimeout(function () { poll(attempt + 1); }, 150);
        }
        frame.onload = function () { poll(0); }; frame.onerror = finish;
        frame.src = W.toolUrl(slug, scenario.inputs || {}, { workspace: false, run: true, extra: { embed: '1' } });
        timeout = setTimeout(finish, 5000);
      }
      function finishAll() {
        state.benchRunning = false; frameHost.remove(); renderBenchResults(); renderScenarios(); renderJournals(); renderResultFramework();
        setText('wb-scenario-status', 'Bench complete. Outputs are local captures; endpoint ranges are not statistical confidence intervals.');
      }
      runNext();
    }).catch(function (error) {
      state.benchRunning = false; setText('wb-scenario-status', error && error.message === 'offline metadata unavailable' ? 'Offline metadata is unavailable; try again.' : (error && error.message || 'The scenario bench could not run.'), true);
    });
  }
  function runRangeMode() {
    var slug = selectedTool('wb-range-tool'), field = $('wb-range-field') && $('wb-range-field').value.trim();
    var min = $('wb-range-min') && $('wb-range-min').value, max = $('wb-range-max') && $('wb-range-max').value;
    var count = $('wb-range-count') && $('wb-range-count').value || '2';
    if (!W.cleanSlug(slug) || !field) { UI.status('Choose a tool and a published numeric input ID.', true); return; }
    var values = W.rangeSeries(min, max, count);
    if (!values.length) { UI.status('Enter a finite lower value no greater than the upper value.', true); return; }
    UI.loadSpec(slug).then(function (spec) {
      if (!spec) { UI.status('No published input spec is available for this tool.', true); return; }
      var definition = (spec.inputs || []).filter(function (input) { return input && input.name === field; })[0];
      if (!definition || typeof definition.default === 'undefined' && definition.type !== 'number' && definition.type !== 'range') {
        UI.status('The published spec does not declare that numeric input. Use its exact input ID.', true); return;
      }
      var inputs = {};
      (spec.inputs || []).forEach(function (input) { if (input && input.name && input.default != null) inputs[input.name] = input.default; });
      var latest = W.list('history').filter(function (entry) { return entry.slug === slug; })[0];
      if (latest) inputs = Object.assign(inputs, latest.inputs || {});
      var scenarios = values.map(function (value, index) {
        var next = Object.assign({}, inputs); next[field] = value;
        return { id: 'range-' + index, name: 'Sample ' + (index + 1) + ' · ' + field + '=' + value, slug: slug, inputs: next };
      });
      runBench(slug, scenarios, true);
    });
  }
  function rangeBench() {
    var slug = selectedTool('wb-scenario-tool'); if (!W.cleanSlug(slug)) { UI.status('Choose a tool for the endpoint scan.', true); return; }
    UI.loadSpec(slug).then(function (spec) {
      if (!spec) { UI.status('No published input spec is available for this tool.', true); return; }
      var inputs = {}; (spec.inputs || []).forEach(function (field) { if (field && field.name && field.default != null) inputs[field.name] = field.default; });
      var existing = W.list('scenarios').filter(function (scenario) { return scenario.slug === slug; })[0]; if (existing) inputs = existing.inputs;
      var scenarios = W.rangeScenarios(inputs, spec.inputs || []);
      if (scenarios.length < 2) { UI.status('This tool has no numeric input range to scan.', true); return; }
      scenarios = scenarios.map(function (scenario, index) { return { id: 'range-' + index, name: scenario.name, slug: slug, inputs: scenario.inputs }; });
      runBench(slug, scenarios, true);
    });
  }

  function explanationText(session, spec) {
    if (!session) return 'Capture a result in a tool with ?workspace=1 first.';
    var lines = ['CALCULATION EXPLAINER — ' + (session.title || session.slug), '', '1. Inputs read from this session'];
    Object.keys(session.inputs || {}).forEach(function (key) { lines.push('- ' + W.fieldLabel(spec, key) + ' = ' + session.inputs[key] + (W.fieldUnit(spec, key) ? ' ' + W.fieldUnit(spec, key) : '')); });
    var assumptions = W.sessionAssumptions(session, spec);
    lines.push('', '2. Assumptions'); (assumptions.length ? assumptions : ['No separate assumptions were published or captured.']).forEach(function (assumption) { lines.push('- ' + assumption); });
    lines.push('', '3. Published method'); lines.push(spec && plainFormula(spec) || 'No formula is published in the API spec; the workbench will not invent one.');
    lines.push('', '4. Outputs read from this session'); Object.keys(session.outputs || {}).forEach(function (key) { lines.push('- ' + W.outputLabel(spec, key) + ' = ' + session.outputs[key]); });
    if (!Object.keys(session.outputs || {}).length) lines.push('- No output was captured; press the tool’s own result control and capture again.');
    lines.push('', '5. Unit and source check'); W.unitChain(session, spec).forEach(function (step) { lines.push('- ' + step.label + ': ' + step.unit); });
    lines.push(W.freshnessText(spec, session));
    lines.push('Sources: ' + ((spec && spec.sources || []).map(function (source) { return typeof source === 'string' ? source : source && (source.title || source.url) || ''; }).filter(Boolean).join('; ') || 'not published'));
    return lines.join('\n');
  }
  function renderJournals() {
    var host = $('wb-journal-list'); if (!host) return;
    renderList(host, W.list('journals').map(function (entry) {
      return item(entry.title || entry.slug, (entry.at || '').slice(0, 19).replace('T', ' ') + ' · ' + UI.formatInputs(entry.inputs), [
        { label: 'Open tool', href: W.fullToolUrl(entry.slug, { workspace: true }) },
        { label: 'Use inputs', action: 'use-journal', id: entry.id }
      ]);
    }), 'Captured tool sessions will appear here and travel with workspace export.');
  }
  function renderResultFramework() {
    var session = state.lastSession || W.list('receipts')[0] || null;
    if (session && !state.activeTool) { state.activeTool = session.slug; UI.ensureTool(session.slug); }
    var spec = session && currentSpec(session.slug), host = $('wb-last-result');
    if (host) { clear(host); if (session) {
      host.appendChild(node('h3', {}, session.title || session.slug));
      host.appendChild(node('p', {}, (session.at || '').slice(0, 19).replace('T', ' ') + ' · ' + UI.formatInputs(session.inputs)));
      var pre = node('pre', {}, Object.keys(session.outputs || {}).length ? Object.keys(session.outputs).map(function (key) { return W.outputLabel(spec, key) + ': ' + session.outputs[key]; }).join('\n') : 'No outputs captured yet. Open this tool with ?workspace=1 and use its result control.'); host.appendChild(pre);
    } else host.appendChild(node('p', {}, 'No captured result yet. Open a tool with ?workspace=1, or load a saved receipt below.')); }
    setValue('wb-receipt', session ? W.receiptText(session, spec) : '');
    var explainer = $('wb-explainer'); if (explainer) { clear(explainer); var text = explanationText(session, spec); explainer.appendChild(node('pre', {}, text)); }
    var chain = $('wb-unit-chain'); if (chain) { clear(chain); if (!session) chain.appendChild(node('p', {}, 'Capture a session to see its unit chain.')); else {
      var list = node('ol'); W.unitChain(session, spec).forEach(function (step) { list.appendChild(node('li', {}, step.label + ': ' + step.value + ' [' + step.unit + ']')); }); chain.appendChild(list);
      if (!W.unitChain(session, spec).some(function (step) { return step.unit.indexOf('not declared') === -1 && step.unit !== 'check units'; })) chain.appendChild(node('p', {}, 'The published spec does not declare enough units for a complete chain; verify them in the tool.'));
    } }
    var share = $('wb-share-card'); if (share) { clear(share); share.appendChild(node('pre', {}, session ? W.shareCardText(session, spec) : 'No result to share yet.')); }
    var receipts = $('wb-receipt-list'); if (receipts) renderList(receipts, W.list('receipts').map(function (receipt) {
      return item(receipt.title || receipt.slug, (receipt.at || '').slice(0, 10) + ' · ' + Object.keys(receipt.outputs || {}).length + ' output(s)', [
        { label: 'Use receipt', action: 'use-receipt', id: receipt.id }, { label: 'Delete', action: 'delete-receipt', id: receipt.id }
      ]);
    }), 'Saved receipts will appear here.');
  }
  function loadResultSpec() {
    var slug = selectedTool('wb-result-tool'); if (!W.cleanSlug(slug)) { UI.status('Choose a tool for the result framework.', true); return; }
    state.activeTool = slug; setText('wb-result-status', 'Loading published spec…'); UI.loadSpec(slug).then(function (spec) {
      setText('wb-result-status', spec ? 'Published spec loaded. Capture a result in the tool for outputs, or use a saved receipt.' : 'No published spec was available; local capture still works.', !spec);
      if (state.lastSession && state.lastSession.slug === slug) renderResultFramework(); else renderResultFramework();
    });
  }
  function printReceipt() {
    var textValue = $('wb-receipt') && $('wb-receipt').value; if (!textValue) { UI.status('There is no receipt to print.', true); return; }
    var win = window.open('', '_blank'); if (!win) { UI.status('The browser blocked the print window. Allow pop-ups or copy the receipt instead.', true); return; }
    win.document.title = 'Result receipt'; var pre = win.document.createElement('pre'); pre.style.cssText = 'white-space:pre-wrap;font:14px/1.5 system-ui;padding:24px'; pre.textContent = textValue; win.document.body.appendChild(pre); win.print();
  }

  function lowBandwidth() { return !!W.preferences().lowBandwidth; }
  function syncLowBandwidth() {
    document.querySelectorAll('[data-wb-action="low-bandwidth"]').forEach(function (button) { button.setAttribute('aria-pressed', String(lowBandwidth())); });
    setText('wb-bandwidth-status', lowBandwidth() ? 'Low-bandwidth mode is on. The next catalogue load uses cards/cards-lite.json.' : 'Low-bandwidth mode is off. The full catalogue remains the default.');
  }
  function toggleLowBandwidth() {
    var next = !lowBandwidth(); W.setPreference('lowBandwidth', next); document.documentElement.classList.toggle('wb-low-data', next);
    if (window.mpExplore) window.mpExplore.setLowBandwidth(next); syncLowBandwidth();
    UI.status(next ? 'Low-bandwidth mode on. If the full catalogue is already loaded, it stays in memory rather than being downloaded twice.' : 'Low-bandwidth mode off. The full catalogue is the default on the next load.');
  }
  function checkOffline() {
    UI.loadMetadata().then(function (meta) {
      if (!meta) return; var host = $('wb-offline-results'); clear(host); var ready = meta.rows.filter(function (row) { return row.offline === 'ready'; }), network = meta.rows.filter(function (row) { return row.offline !== 'ready'; });
      host.appendChild(node('p', { class: 'wb-item-title' }, meta.counts.offlineReady + ' classified offline-ready · ' + meta.counts.network + ' network-dependent'));
      host.appendChild(node('p', {}, 'Browser online: ' + (navigator.onLine === false ? 'no' : 'yes/unknown') + '. This is a reviewed classification, not a live connectivity test.'));
      var list = node('div', { class: 'wb-list' }); network.slice(0, 16).forEach(function (row) { list.appendChild(item(row.slug, 'Network class ' + row.networkClass + ' · review before sensitive use', [{ label: 'Open tool', href: W.fullToolUrl(row.slug, { workspace: false }) }], [{ text: 'network', kind: 'bad' }])); }); host.appendChild(list);
    });
  }
  function assetVersion() {
    var script = document.querySelector('script[src*="workspace-core.js"]'); if (!script) return '66'; var match = /[?&]v=(\d+)/.exec(script.src); return match ? match[1] : '66';
  }
  function kitUrls(kit) {
    var v = assetVersion(), urls = ['cards/card.css?v=' + v, 'tool-page.css?v=' + v, 'tool-learning.css?v=' + v, 'risk-notices.js?v=' + v, 'toolbox.js?v=' + v, 'toolbox.css?v=' + v, 'voice-boot.js?v=' + v, 'workspace-core.js?v=' + v, 'workspace-tool-boot.js?v=' + v, 'tool-workspace.js?v=' + v, 'tool-workspace.css?v=' + v, 'workspace.css?v=' + v, 'cards/cards-lite.json', 'logo-mark.svg', 'favicon.svg', 'fonts/inter-latin.woff2', 'fonts/inter-latin-ext.woff2'], seen = Object.create(null);
    (kit.slugs || []).forEach(function (slug) {
      if (!W.cleanSlug(slug)) return;
      ['tool/' + slug + '.html', 'tool/' + slug + '.html?workspace=1', 'tool/' + slug + '.html?workspace=1&workspaceKit=1&kit=' + slug, 'cards/' + slug + '.html', 'api/tools/' + slug + '.json', W.toolUrl(slug, {}, { workspace: true }), W.toolUrl(slug, {}, { workspace: true, extra: { workspaceKit: '1', kit: slug } })].forEach(function (url) { if (!seen[url]) { seen[url] = true; urls.push(url); } });
    });
    return urls;
  }
  function trimKitCache(cache) {
    return cache.keys().then(function (keys) {
      if (!keys || keys.length <= 40) return;
      var chain = Promise.resolve();
      keys.slice(0, keys.length - 40).forEach(function (key) { chain = chain.then(function () { return cache.delete(key); }); });
      return chain;
    }).catch(function () {});
  }
  function cacheKit(kit) {
    if (!window.caches) { UI.status('Cache Storage is unavailable; the kit was saved but not cached.', true); return Promise.resolve(false); }
    if (!kit.slugs || !kit.slugs.length) { UI.status('Choose at least one tool for a field kit.', true); return Promise.resolve(false); }
    UI.status('Caching ' + kit.slugs.length + ' tool(s) and shared shell assets. Keep this tab open…');
    return caches.open('mp-workspace-kits-v1').then(function (cache) {
      var urls = kitUrls(kit), failures = [], chain = Promise.resolve();
      urls.forEach(function (url) { chain = chain.then(function () { return cache.add(url).catch(function (error) { failures.push({ url: url, error: String(error && error.message || error) }); }); }); });
      return chain.then(function () { return trimKitCache(cache); }).then(function () {
        var updated = Object.assign({}, kit, { cached: failures.length === 0, cachedAt: new Date().toISOString(), failures: failures }); W.put('kits', updated); renderKits();
        UI.status(failures.length ? 'Kit saved with ' + failures.length + ' failed asset(s). Refresh or retry before relying on it offline.' : 'Field kit cached for offline use.', !!failures.length); return failures.length === 0;
      });
    }).catch(function (error) { UI.status('The field kit could not be cached: ' + (error && error.message || error), true); return false; });
  }
  function kitFromToolbox() {
    var slugs = window.mpToolbox && window.mpToolbox.slugs ? window.mpToolbox.slugs() : [];
    if (!slugs.length) { UI.status('Your toolbox is empty. Save a few tools first.', true); return; }
    if (slugs.length > 12) { UI.status('A field kit holds up to 12 tools; the first 12 were selected.', true); slugs = slugs.slice(0, 12); }
    var kit = W.put('kits', { name: 'Field kit · ' + new Date().toISOString().slice(0, 10), slugs: slugs, cached: false }); cacheKit(kit);
  }
  function refreshKits() {
    if (!window.caches) { UI.status('Cache Storage is unavailable.', true); return; }
    caches.open('mp-workspace-kits-v1').then(function (cache) {
      var chain = Promise.resolve(); W.list('kits').forEach(function (kit) { chain = chain.then(function () {
        return Promise.all(kitUrls(kit).map(function (url) { return cache.match(url).then(function (response) { return !!response; }); })).then(function (states) { W.put('kits', Object.assign({}, kit, { cached: states.every(Boolean) })); });
      }); }); return chain;
    }).then(function () { renderKits(); UI.status('Kit cache status refreshed.'); }).catch(function () { UI.status('Kit status could not be refreshed.', true); });
  }
  function renderKits() {
    var host = $('wb-kit-list'); if (!host) return;
    renderList(host, W.list('kits').map(function (kit) {
      return item(kit.name || 'Field kit', (kit.slugs || []).join(', '), [
        { label: 'Open first', href: W.toolUrl((kit.slugs || [])[0], {}, { workspace: true, extra: { workspaceKit: '1', kit: (kit.slugs || [])[0] } }) }, { label: 'Refresh', action: 'refresh-kit', id: kit.id }, { label: 'Delete', action: 'delete-kit', id: kit.id }
      ], [{ text: kit.cached ? 'cached' : 'not fully cached', kind: kit.cached ? '' : 'warn' }].concat(kit.failures && kit.failures.length ? [{ text: kit.failures.length + ' failed', kind: 'bad' }] : []));
    }), 'No field kits yet. Save tools to your toolbox, then cache a kit.');
  }
  function renderFreshness() {
    var host = $('wb-freshness-list'); if (!host || !state.meta) return;
    var rows = state.meta.rows.filter(function (row) { return row.review || row.updated; }).sort(function (a, b) { return String(a.review || a.updated).localeCompare(String(b.review || b.updated)); }).slice(0, 12);
    renderList(host, rows.map(function (row) {
      var fresh = row.review ? W.freshness(row.review) : W.freshness(row.updated, null, 'updated');
      var label = row.review ? (fresh.stale ? 'ageing review' : 'review date') : 'spec update · not a source review';
      return item(row.slug, fresh.label, [{ label: 'Remind me', action: 'remind-freshness', slug: row.slug }], [{ text: label, kind: fresh.stale ? 'warn' : '' }]);
    }), 'No published review or spec-update dates are available.');
  }
  function renderReminders() {
    var host = $('wb-reminder-list'); if (!host) return;
    renderList(host, W.list('reminders').map(function (reminder) { return item(reminder.slug, 'Recheck ' + reminder.date, [
      { label: reminder.done ? 'Reopen' : 'Mark done', action: 'toggle-reminder', id: reminder.id }, { label: 'Delete', action: 'delete-reminder', id: reminder.id }
    ], [{ text: !reminder.done && reminder.date <= new Date().toISOString().slice(0, 10) ? 'due' : reminder.done ? 'done' : 'scheduled', kind: !reminder.done && reminder.date <= new Date().toISOString().slice(0, 10) ? 'warn' : '' }]); }), 'No review reminders yet.');
    var due = $('wb-due-reminders'); if (due) renderList(due, W.dueReminders().map(function (reminder) { return item(reminder.slug, 'Recheck was ' + reminder.date, [{ label: 'Open tool', href: W.fullToolUrl(reminder.slug, { workspace: false }) }, { label: 'Mark done', action: 'toggle-reminder', id: reminder.id }]); }), 'No reminders are due.');
  }
  function addReminder() {
    var slug = selectedTool('wb-reminder-tool'), date = $('wb-reminder-date') && $('wb-reminder-date').value;
    if (!W.cleanSlug(slug) || !date) { UI.status('Choose a tool and a recheck date.', true); return; }
    W.addReminder(slug, date); UI.toast('Local review reminder saved'); renderReminders();
  }
  function exportData() { UI.download('mrp-workspace-' + new Date().toISOString().slice(0, 10) + '.json', JSON.stringify(W.exportBundle(), null, 2), 'application/json;charset=utf-8'); }
  function clearWorkspace() {
    if (!window.confirm('Clear all locally saved workbench presets, journeys, scenarios, history, receipts, reminders and reports? Your toolbox will not be changed.')) return;
    W.clear(); state.lastSession = null; state.benchResults = []; UI.toast('Workspace data cleared'); renderAll();
  }

  function renderTaxonomy() {
    var host = $('wb-taxonomy-map'); if (!host) return; clear(host);
    var rows = window.mpExplore && window.mpExplore.state && window.mpExplore.state.rows || [];
    if (!rows.length) { host.appendChild(node('div', { class: 'wb-empty' }, 'Load the catalogue to draw the category map. Relationships are optional and load separately.')); return; }
    var groups = Object.create(null); rows.forEach(function (row) { var category = row.catName || 'Uncategorised'; (groups[category] || (groups[category] = [])).push(row); });
    var names = Object.keys(groups).sort(), positions = Object.create(null);
    names.forEach(function (name, index) {
      var angle = (index / names.length) * Math.PI * 2 - Math.PI / 2, x = 50 + 40 * Math.cos(angle), y = 50 + 40 * Math.sin(angle); positions[name] = { x: x, y: y };
      var button = actionButton(name + ' (' + groups[name].length + ')', 'select-category', { category: name }); button.classList.add('wb-node'); button.style.left = x + '%'; button.style.top = y + '%'; button.setAttribute('aria-pressed', String(state.taxonomyCategory === name)); button.appendChild(node('small', {}, 'category · ' + groups[name].length + ' tools')); host.appendChild(button);
    });
    if (!state.taxonomyCategory && names.length) state.taxonomyCategory = names[0];
    drawTaxonomyLines(host, positions, names);
    var detail = $('wb-taxonomy-detail'); if (!detail) return; clear(detail);
    var category = state.taxonomyCategory, tools = groups[category] || [];
    detail.appendChild(node('h3', {}, category || 'Choose a category'));
    if (!category) return;
    var toolList = node('div', { class: 'wb-list' });
    tools.slice(0, 12).forEach(function (tool) {
      toolList.appendChild(item(tool.title, tool.slug, [
        { label: 'Map tool', action: 'select-taxonomy-tool', slug: tool.slug },
        { label: 'Open', href: tool.url }
      ]));
    });
    detail.appendChild(toolList);
    if (state.taxonomyTool) {
      var related = state.related && state.related[state.taxonomyTool] || [];
      detail.appendChild(node('h3', {}, 'Related to ' + state.taxonomyTool));
      if (!state.related) {
        detail.appendChild(node('p', {}, 'Relationships have not been loaded. Choose Load relationships to fetch the published graph.'));
      } else if (!related.length) {
        detail.appendChild(node('p', {}, 'No related tools are published for this entry.'));
      } else {
        var relatedList = node('div', { class: 'wb-list' });
        related.forEach(function (slug) {
          relatedList.appendChild(item(slug, 'related tool', [
            { label: 'Map related tool', action: 'select-taxonomy-tool', slug: slug },
            { label: 'Open', href: 'tool/' + slug + '.html' }
          ]));
        });
        detail.appendChild(relatedList);
      }
    }
  }
  function drawTaxonomyLines(host, positions, names) {
    if (!state.related || !state.taxonomyTool) return;
    var related = state.related[state.taxonomyTool] || [], rows = window.mpExplore.state.rows, categories = Object.create(null);
    rows.forEach(function (row) { categories[row.slug] = row.catName; });
    var targets = {}; related.forEach(function (slug) { if (categories[slug]) targets[categories[slug]] = true; });
    var from = positions[state.taxonomyCategory]; if (!from) return;
    Object.keys(targets).forEach(function (category) {
      var to = positions[category]; if (!to || category === state.taxonomyCategory) return;
      var width = host.clientWidth || 600, height = host.clientHeight || 490, x1 = from.x / 100 * width, y1 = from.y / 100 * height, x2 = to.x / 100 * width, y2 = to.y / 100 * height, dx = x2 - x1, dy = y2 - y1;
      var line = node('div', { class: 'wb-taxonomy-line' }); line.style.left = x1 + 'px'; line.style.top = y1 + 'px'; line.style.width = Math.sqrt(dx * dx + dy * dy) + 'px'; line.style.transform = 'rotate(' + Math.atan2(dy, dx) + 'rad)'; host.insertBefore(line, host.firstChild);
    });
  }
  function loadRelationships() {
    setText('wb-status', 'Loading the published relationship graph…'); fetch('related.json').then(function (response) { if (!response.ok) throw new Error('HTTP ' + response.status); return response.json(); }).then(function (data) { state.related = data; UI.status('Relationship graph loaded locally for this visit.'); renderTaxonomy(); }).catch(function () { UI.status('The relationship graph could not load. The category map still works.', true); });
  }

  function renderInsights() {
    var host = $('wb-insights-list'); if (!host) return; var metrics = W.outcomeMetrics();
    renderList(host, metrics.map(function (metric) { return item(metric.slug, metric.samples + ' local outcome sample(s) · average ' + Math.round(metric.averageMs / 1000) + ' seconds', [{ label: 'Open tool', href: W.fullToolUrl(metric.slug, { workspace: false }) }]); }), 'No outcome samples yet. Open a tool with ?workspace=1 and copy or export a result.');
    renderReminders();
  }
  function buildIssue() {
    var slug = selectedTool('wb-report-tool'); if (!W.cleanSlug(slug)) { UI.status('Choose the tool with the issue.', true); return; }
    var session = state.lastSession && state.lastSession.slug === slug ? state.lastSession : null;
    var report = { slug: slug, title: UI.toolTitle(slug), url: location.href, at: new Date().toISOString(), steps: $('wb-report-steps').value, actual: $('wb-report-actual').value, expected: $('wb-report-expected').value, notes: $('wb-report-notes').value, inputs: session ? session.inputs : {}, browser: navigator.userAgent };
    W.put('reports', report); setValue('wb-issue-output', W.issueText(report)); UI.toast('Issue report built locally — review it before sharing');
  }

  function accessibilityAPI() { return window.mpAccessibility || null; }
  function renderAccessibility() {
    var api = accessibilityAPI();
    if (!api) { setText('wb-access-status', 'The shared accessibility profile is unavailable. Reload the page to try again.', true); return; }
    var prefs = api.get(), controls = {
      motion: 'wb-access-motion', contrast: 'wb-access-contrast', targetSize: 'wb-access-target-size',
      input: 'wb-access-input', reading: 'wb-access-reading'
    };
    Object.keys(controls).forEach(function (key) { setValue(controls[key], prefs[key]); });
    setValue('wb-access-preview', JSON.stringify(api.exportProfile(), null, 2));
  }
  function accessibilityChanged(event) {
    var control = event.target, key = control && control.getAttribute('data-access-preference');
    if (!key || !accessibilityAPI()) return;
    try {
      accessibilityAPI().set(key, control.value);
      renderAccessibility();
      setText('wb-access-status', 'Preference saved in this browser.');
    } catch (e) {
      renderAccessibility();
      setText('wb-access-status', 'That preference could not be saved.', true);
    }
  }
  function exportAccessibility(copy) {
    var api = accessibilityAPI();
    if (!api) { setText('wb-access-status', 'The accessibility profile is unavailable.', true); return; }
    var text = JSON.stringify(api.exportProfile(), null, 2);
    if (copy) UI.copyText(text, 'Accessibility profile copied');
    else UI.download('accessibility-profile.json', text, 'application/json;charset=utf-8');
  }
  function importAccessibility(file) {
    var chosen = file && file.files && file.files[0]; if (!chosen) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        accessibilityAPI().importProfile(String(reader.result));
        renderAccessibility();
        setText('wb-access-status', 'Accessibility profile imported locally.');
      } catch (e) { setText('wb-access-status', 'That accessibility profile could not be imported. Check its format and values.', true); }
      file.value = '';
    };
    reader.onerror = function () { setText('wb-access-status', 'The selected profile file could not be read.', true); file.value = ''; };
    reader.readAsText(chosen);
  }

  function renderAll() {
    renderJourneys(); renderPresets(); renderScenarios(); renderHistory(); renderJournals(); renderResultFramework(); renderKits(); renderFreshness(); renderReminders(); renderInsights(); renderAccessibility();
    if (!$('wb-panel-taxonomy').hidden) renderTaxonomy();
  }
  function filterStatus() {
    var el = $('wb-filter-status'); if (!el) return;
    if (!state.meta) { el.textContent = 'Constraint metadata loads only when a filter is used. The catalogue remains independently lazy.'; return; }
    if (!window.mpExplore || !window.mpExplore.ready()) { el.textContent = state.meta.counts.tools + ' tools classified · load the catalogue to apply filters.'; return; }
    var visible = window.mpExplore.rows().length, total = window.mpExplore.state.rows.length, active = Object.keys(state.constraints).filter(function (key) { return state.constraints[key] !== 'any'; });
    el.textContent = visible + ' of ' + total + ' tools match' + (active.length ? ' · ' + active.join(', ') + ' constraint(s)' : ' · no extra constraints') + '. Time and effort are estimates.';
  }

  P.init = function () {
    if (!state.journeyEditor.length) state.journeyEditor = [blankStep('bmi'), blankStep('bmr')];
    state.lastSession = W.list('receipts')[0] || null;
    var file = $('wb-import-file'); if (file) file.addEventListener('change', function () {
      var chosen = file.files && file.files[0]; if (!chosen) return; var reader = new FileReader();
      reader.onload = function () { try { var counts = W.importBundle(String(reader.result), { toolbox: $('wb-import-toolbox').checked }); UI.populateToolSelects(); renderAll(); UI.status('Imported ' + Object.keys(counts).map(function (key) { return counts[key] + ' ' + key; }).join(', ') + '.'); } catch (e) { UI.status('That workspace file could not be imported.', true); } file.value = ''; };
      reader.onerror = function () { UI.status('The selected file could not be read.', true); }; reader.readAsText(chosen);
    });
    var accessFile = $('wb-access-import-file');
    if (accessFile) accessFile.addEventListener('change', function () { importAccessibility(accessFile); });
    document.querySelectorAll('[data-access-preference]').forEach(function (control) { control.addEventListener('change', accessibilityChanged); });
    renderAll(); syncLowBandwidth(); filterStatus();
  };
  P.onMetadata = function () { UI.populateToolSelects(); renderAll(); filterStatus(); };
  P.onExplore = function () { filterStatus(); if (!$('wb-panel-taxonomy').hidden) renderTaxonomy(); };
  P.showTab = function (name) { if (name === 'accessibility') renderAccessibility(); if (name === 'offline') { renderKits(); renderFreshness(); renderReminders(); } if (name === 'taxonomy') renderTaxonomy(); if (name === 'insights') renderInsights(); };
  P.renderAll = renderAll; P.filterStatus = filterStatus; P.syncLowBandwidth = syncLowBandwidth; P.renderAccessibility = renderAccessibility;
  P.action = function (name, el) {
    var id = el && el.getAttribute('data-id'), slug = el && el.getAttribute('data-slug');
    switch (name) {
      case 'export-accessibility': exportAccessibility(false); return;
      case 'copy-accessibility': exportAccessibility(true); return;
      case 'import-accessibility': var accessFile = $('wb-access-import-file'); if (accessFile) accessFile.click(); return;
      case 'reset-accessibility':
        if (accessibilityAPI()) { accessibilityAPI().reset(); renderAccessibility(); setText('wb-access-status', 'Accessibility profile reset to defaults.'); }
        return;
      case 'low-bandwidth': toggleLowBandwidth(); return;
      case 'export-data': exportData(); return;
      case 'import-data': $('wb-import-file').click(); return;
      case 'clear-workspace': clearWorkspace(); return;
      case 'add-journey-step':
        var tool = selectedTool('wb-journey-tool'); if (!W.cleanSlug(tool)) { UI.status('Choose a tool to add to the recipe.', true); return; }
        if (state.journeyEditor.length >= 5) { UI.status('A recipe can contain at most five tools.', true); return; }
        state.journeyEditor.push(blankStep(tool)); renderJourneyEditor(); return;
      case 'remove-journey-step': state.journeyEditor.splice(Number(el.getAttribute('data-index')), 1); renderJourneyEditor(); return;
      case 'save-journey': saveEditor(); renderJourneys(); return;
      case 'share-journey': var saved = saveEditor(); if (saved) UI.copyText(W.journeyUrl(saved, 0), 'Recipe link copied'); return;
      case 'clear-journey-editor': state.journeyEditor = []; renderJourneyEditor(); return;
      case 'copy-journey': var journey = W.list('journeys').filter(function (j) { return j.id === id; })[0]; if (journey) UI.copyText(W.journeyUrl(journey, 0), 'Recipe link copied'); return;
      case 'delete-journey': W.remove('journeys', id); renderJourneys(); return;
      case 'import-preset-link': importPresetLink(); return;
      case 'copy-preset': var preset = W.list('presets').filter(function (p) { return p.id === id; })[0]; if (preset) UI.copyText(W.presetUrl(preset), 'Preset link copied'); return;
      case 'delete-preset': W.remove('presets', id); renderPresets(); return;
      case 'add-scenario': addScenario(); return;
      case 'scenario-from-preset': scenarioFromPreset(); return;
      case 'use-scenario': var scenario = W.list('scenarios').filter(function (s) { return s.id === id; })[0]; if (scenario) { UI.ensureTool(scenario.slug); setValue('wb-scenario-tool', scenario.slug); setValue('wb-scenario-inputs', JSON.stringify(scenario.inputs || {}, null, 2)); setValue('wb-scenario-name', scenario.name || ''); } return;
      case 'run-one-scenario': var one = W.list('scenarios').filter(function (s) { return s.id === id; })[0]; if (one) runBench(one.slug, [one], false); return;
      case 'delete-scenario': W.remove('scenarios', id); renderScenarios(); return;
      case 'run-scenarios': var slug = selectedTool('wb-scenario-tool'), scenarios = W.list('scenarios').filter(function (s) { return s.slug === slug; }); runBench(slug, scenarios, false); return;
      case 'range-bench': rangeBench(); return;
      case 'run-range-mode': runRangeMode(); return;
      case 'clear-scenarios': if (window.confirm('Clear all saved scenarios?')) { W.clear('scenarios'); state.benchResults = []; renderScenarios(); renderBenchResults(); } return;
      case 'use-history': var history = W.list('history').filter(function (h) { return h.id === id; })[0]; if (history) { UI.ensureTool(history.slug); setValue('wb-scenario-tool', history.slug); setValue('wb-scenario-inputs', JSON.stringify(history.inputs || {}, null, 2)); } return;
      case 'use-journal': var journal = W.list('journals').filter(function (j) { return j.id === id; })[0]; if (journal) { UI.ensureTool(journal.slug); setValue('wb-scenario-tool', journal.slug); setValue('wb-scenario-inputs', JSON.stringify(journal.inputs || {}, null, 2)); } return;
      case 'load-result-spec': loadResultSpec(); return;
      case 'use-last-result': var latest = state.lastSession || W.list('receipts')[0] || W.list('history')[0]; if (!latest) { UI.status('Capture a result first.', true); return; } state.lastSession = latest; state.activeTool = latest.slug; UI.ensureTool(latest.slug); UI.loadSpec(latest.slug).then(renderResultFramework); return;
      case 'use-receipt': var receipt = W.list('receipts').filter(function (r) { return r.id === id; })[0]; if (receipt) { state.lastSession = receipt; state.activeTool = receipt.slug; UI.ensureTool(receipt.slug); UI.loadSpec(receipt.slug).then(renderResultFramework); } return;
      case 'delete-receipt': W.remove('receipts', id); renderResultFramework(); return;
      case 'copy-receipt': resultOutcome(state.lastSession); UI.copyText($('wb-receipt').value, 'Receipt copied'); return;
      case 'print-receipt': resultOutcome(state.lastSession); printReceipt(); return;
      case 'download-receipt': resultOutcome(state.lastSession); UI.download('result-receipt.txt', $('wb-receipt').value); return;
      case 'copy-explainer': resultOutcome(state.lastSession); UI.copyText(explanationText(state.lastSession, currentSpec(state.lastSession && state.lastSession.slug)), 'Explanation copied'); return;
      case 'copy-share-card': resultOutcome(state.lastSession); if (state.lastSession) W.recordShareCard(state.lastSession, currentSpec(state.lastSession.slug)); UI.copyText(W.shareCardText(state.lastSession, currentSpec(state.lastSession && state.lastSession.slug)), 'Share card copied'); return;
      case 'download-share-card': resultOutcome(state.lastSession); if (state.lastSession) W.recordShareCard(state.lastSession, currentSpec(state.lastSession.slug)); UI.download('result-share-card.html', W.shareCardHTML(state.lastSession, currentSpec(state.lastSession && state.lastSession.slug)), 'text/html;charset=utf-8'); return;
      case 'check-offline': checkOffline(); return;
      case 'kit-from-toolbox': kitFromToolbox(); return;
      case 'refresh-kits': refreshKits(); return;
      case 'refresh-kit': var kit = W.list('kits').filter(function (k) { return k.id === id; })[0]; if (kit) cacheKit(kit); return;
      case 'delete-kit': W.remove('kits', id); renderKits(); return;
      case 'add-reminder': addReminder(); return;
      case 'toggle-reminder': var reminder = W.list('reminders').filter(function (r) { return r.id === id; })[0]; if (reminder) W.put('reminders', Object.assign({}, reminder, { done: !reminder.done })); renderReminders(); return;
      case 'delete-reminder': W.remove('reminders', id); renderReminders(); return;
      case 'remind-freshness': if (slug) { W.addReminder(slug, new Date().toISOString().slice(0, 10)); UI.toast('Review reminder saved for today'); renderReminders(); } return;
      case 'taxonomy-relationships': loadRelationships(); return;
      case 'taxonomy-fit': state.taxonomyCategory = ''; state.taxonomyTool = ''; renderTaxonomy(); return;
      case 'select-category': state.taxonomyCategory = el.getAttribute('data-category'); state.taxonomyTool = ''; renderTaxonomy(); return;
      case 'select-taxonomy-tool': state.taxonomyTool = slug; UI.ensureTool(slug); renderTaxonomy(); return;
      case 'refresh-insights': renderInsights(); UI.toast('Local dashboard refreshed'); return;
      case 'build-issue': buildIssue(); return;
      case 'copy-issue': UI.copyText($('wb-issue-output').value, 'Issue report copied'); return;
      case 'download-issue': UI.download('tool-issue-report.txt', $('wb-issue-output').value); return;
      default: return;
    }
  };
  window.mpWorkspacePanels = P;
})();
