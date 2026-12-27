/* Lazy second step for the homepage's task-first finder. */
(function () {
  'use strict';
  var choices = {
    calculator: [['Money', 'mortgage'], ['Health', 'bmi'], ['Everyday maths', 'percentage'], ['Science', 'calculator']],
    converter: [['Units and measurements', 'unit converter'], ['Temperature', 'temperature converter'], ['Pay and salary', 'salary converter'], ['Files and formats', 'file converter']],
    generator: [['Images and art', 'image generator'], ['Sound and music', 'music generator'], ['Writing and text', 'writing generator'], ['QR codes', 'qr generator']],
    planner: [['Money and budgets', 'budget planner'], ['Home and projects', 'home planner'], ['Work and time', 'schedule planner'], ['Trips and travel', 'travel planner']],
    checker: [['Text and writing', 'grammar checker'], ['Colour and accessibility', 'contrast checker'], ['Numbers and calculations', 'calculation checker'], ['Security and passwords', 'password checker']],
    simulator: [['Space and astronomy', 'astronomy simulator'], ['Science and physics', 'physics simulator'], ['Shapes and geometry', 'geometry explorer'], ['Sound and music', 'sound visualizer']]
  };
  // Presentation only: the routes and their URLs still come from intents.json.
  // Keep these ids in sync with the generated route catalogue; the tests check
  // that every published example used here is a real, validated route.
  var examples = {
    calculator: ['percent-of', 'percent-off', 'discount-price', 'tip-percent-first'],
    converter: ['length', 'temperature-celsius', 'temperature-fahrenheit', 'weight-kilograms', 'height-centimetres'],
    generator: ['password-length'],
    planner: ['compound', 'days-between', 'plant-spacing', 'countdown', 'hourly-pay'],
    checker: ['contrast'],
    simulator: ['solar-panels', 'energy-cost']
  };
  var host = document.getElementById('intent-refinements');
  if (!host) {
    var nav = document.querySelector('.intent-choices');
    if (nav) { host = document.createElement('div'); host.id = 'intent-refinements'; host.className = 'intent-refinements'; host.hidden = true; host.setAttribute('aria-live', 'polite'); nav.parentNode.insertBefore(host, nav.nextSibling); }
  }
  var script = document.currentScript;
  if (script) {
    var css = document.createElement('link'); css.rel = 'stylesheet';
    var cssUrl = new URL('intent-finder.css', script.src); cssUrl.search = new URL(script.src).search;
    css.href = cssUrl.href; document.head.appendChild(css);
  }
  function search(query) {
    if (!query) return;
    if (host) host.hidden = true;
    ['tool-search', 'stickySearchInput'].forEach(function (id) { var box = document.getElementById(id); if (box) box.value = query; });
    var clear = document.getElementById('mainSearchClear'); if (clear) clear.style.display = 'block';
    if (window.mpExplore) {
      window.mpExplore.filter(query);
      var section = document.getElementById('all-tools-section');
      if (section && section.scrollIntoView) {
        var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        try { section.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' }); } catch (e) { section.scrollIntoView(); }
      }
      if (typeof window.mpExplore.focusInput === 'function') window.mpExplore.focusInput();
    } else location.href = 'tools.html?q=' + encodeURIComponent(query);
  }
  var intentCache = null;
  var intentRequest = null;
  function loadIntents() {
    if (intentCache) return Promise.resolve(intentCache);
    if (intentRequest) return intentRequest;
    if (typeof fetch !== 'function') return Promise.resolve(null);
    intentRequest = fetch('intents.json', { credentials: 'same-origin' })
      .then(function (response) { return response.ok ? response.json() : null; })
      .then(function (data) {
        intentCache = data && Array.isArray(data.intents) ? data.intents : [];
        return intentCache;
      })
      .catch(function () { intentCache = []; return intentCache; });
    return intentRequest;
  }
  function localHref(value) {
    try {
      var url = new URL(value, location.href);
      // intents.json publishes absolute production URLs. Keep the visitor on
      // the host they are already using (including a preview or a mirror).
      return url.pathname.replace(/^\/+/, '') + url.search + url.hash;
    } catch (e) { return value; }
  }
  function addExamples(intent) {
    var ids = examples[intent] || [];
    if (!ids.length) return;
    loadIntents().then(function (data) {
      // A slower response must not put examples for the previous topic into
      // the panel after the visitor has chosen another one or started search.
      if (!data || !host || host.hidden || host._mpIntent !== intent) return;
      var byId = {};
      data.forEach(function (route) { if (route && route.id) byId[route.id] = route; });
      var routes = ids.map(function (id) { return byId[id]; }).filter(function (route) {
        return route && route.example && route.exampleUrl;
      }).slice(0, 3);
      if (!routes.length) return;
      var section = document.createElement('div'); section.className = 'intent-examples';
      var title = document.createElement('h4'); title.className = 'intent-examples-title'; title.textContent = 'Try a worked example';
      var list = document.createElement('div'); list.className = 'intent-example-list';
      routes.forEach(function (route) {
        var link = document.createElement('a'); link.className = 'intent-example-link'; link.href = localHref(route.exampleUrl);
        var query = document.createElement('span'); query.className = 'intent-example-query'; query.textContent = route.example;
        var note = document.createElement('span'); note.className = 'intent-example-note'; note.textContent = route.note || route.title || '';
        link.append(query, note); list.appendChild(link);
      });
      section.append(title, list); host.appendChild(section);
    });
  }
  function open(intent, link) {
    if (!host || !choices[intent]) { if (link) location.href = link.href; return; }
    host._mpIntent = intent;
    document.querySelectorAll('.intent-choices a').forEach(function (choice) {
      choice.setAttribute('aria-expanded', String(choice === link));
    });
    host.textContent = '';
    var title = document.createElement('h3'); title.className = 'intent-refinement-title'; title.textContent = 'Choose a topic'; title.tabIndex = -1; title.id = 'intent-refinement-title';
    host.setAttribute('role', 'region'); host.setAttribute('aria-labelledby', title.id);
    var prompt = document.createElement('p'); prompt.className = 'intent-refinement-prompt';
    prompt.textContent = 'Goal: ' + (link ? link.textContent.trim() : intent) + '. Pick a topic to narrow the results.';
    var options = document.createElement('div'); options.className = 'hero-jumps intent-refinement-options';
    choices[intent].forEach(function (entry) {
      var button = document.createElement('button'); button.type = 'button'; button.className = 'popular-chip';
      button.setAttribute('data-intent-query', entry[1]); button.textContent = entry[0]; options.appendChild(button);
    });
    var broad = document.createElement('button'); broad.type = 'button'; broad.className = 'intent-broad-link';
    broad.setAttribute('data-intent-query', link ? new URL(link.href, location.href).searchParams.get('q') || link.textContent.trim() : intent);
    broad.textContent = 'Show all ' + (link ? link.textContent.trim().toLowerCase() : intent) + ' tools'; options.appendChild(broad);
    host.append(title, prompt, options); host.hidden = false; title.focus();
    addExamples(intent);
  }
  if (host) host.addEventListener('click', function (event) {
    var option = event.target.closest('[data-intent-query]');
    if (!option) return;
    event.preventDefault(); event.stopPropagation(); search(option.getAttribute('data-intent-query'));
  });
  // The links are real directory destinations without JavaScript. Once this
  // lazy file has loaded, enhance them in place rather than taking visitors
  // away from the useful no-JS fallback.
  document.querySelectorAll('.intent-choices a').forEach(function (link) {
    link.addEventListener('click', function (event) {
      if (event.defaultPrevented || event.button > 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      var intent = link.getAttribute('data-intent');
      if (!intent) {
        try { intent = new URL(link.href, location.href).searchParams.get('q') || ''; } catch (e) { intent = ''; }
      }
      if (!choices[intent]) return;
      event.preventDefault(); open(intent, link);
    });
  });
  window.mpIntentFinder = { open: open, search: search, examples: examples };
})();
