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
  function open(intent, link) {
    if (!host || !choices[intent]) { if (link) location.href = link.href; return; }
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
  }
  if (host) host.addEventListener('click', function (event) {
    var option = event.target.closest('[data-intent-query]');
    if (!option) return;
    event.preventDefault(); event.stopPropagation(); search(option.getAttribute('data-intent-query'));
  });
  window.mpIntentFinder = { open: open, search: search };
})();
