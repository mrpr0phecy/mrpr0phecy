/* catalogue-tour.js — an on-demand, non-modal tour of the home catalogue.
   The loader requests this file only for a first visit or an explicit replay.
   It never reads the catalogue, opens the toolbox, or schedules idle work. */
(function () {
  'use strict';
  if (window.mpCatalogueTour) return;
  var replay = document.querySelector('[data-catalogue-tour]');
  if (!replay || !document.body) return;

  var KEY = 'mp.catalogue-tour.v1';
  var steps = [
    { id: 'search', target: '#tool-search', title: 'Search the catalogue',
      text: 'Type a name, task or category. Press / to jump to search; the plain directory still works without JavaScript.', show: 'Show search' },
    { id: 'categories', target: '#categories-section', title: 'Browse your way',
      text: 'Use the browse shortcuts for a goal, learning path or guided job, or explore the category hubs below.', show: 'Show categories' },
    { id: 'toolbox', target: '#stickyToolboxToggle', title: 'Keep tools together',
      text: 'Save tools with + and open My toolbox from the command bar. Saved tools stay in this browser.', show: 'Show the command bar' },
    { id: 'list', target: '#all-tools-section', title: 'Open the full list',
      text: 'The full list loads when you reach it or search. Use / to filter, j/k to move and Enter to open a tool.', show: 'Show the full list' }
  ];
  var card = null, title = null, body = null, progress = null;
  var back = null, next = null, show = null;
  var opener = null, highlighted = null, current = 0;

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function button(className, text, action) {
    var node = el('button', className, text);
    node.type = 'button';
    node.setAttribute('data-tour-' + action, '');
    return node;
  }
  function ensureStyle() {
    if (document.querySelector('link[data-catalogue-tour-style]')) return;
    var own = document.currentScript || document.querySelector('script[src*="catalogue-tour.js"]');
    var link = el('link');
    link.rel = 'stylesheet';
    link.setAttribute('data-catalogue-tour-style', '');
    if (own && own.src) {
      try {
        var url = new URL('catalogue-tour.css', own.src);
        url.search = new URL(own.src).search;
        link.href = url.href;
      } catch (e) { link.href = 'catalogue-tour.css?v=76'; }
    } else link.href = 'catalogue-tour.css?v=76';
    document.head.appendChild(link);
  }
  function build() {
    if (card) return;
    ensureStyle();
    card = el('div', 'catalogue-tour');
    card.id = 'catalogueTour';
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-modal', 'false');
    card.setAttribute('aria-labelledby', 'catalogueTourTitle');
    card.setAttribute('aria-describedby', 'catalogueTourBody');
    card.tabIndex = -1;
    card.hidden = true;

    var header = el('div', 'catalogue-tour-header');
    header.appendChild(el('p', 'catalogue-tour-kicker', 'Catalogue tour'));
    var close = button('catalogue-tour-close', '×', 'close');
    close.setAttribute('aria-label', 'Close catalogue tour');
    header.appendChild(close);
    card.appendChild(header);
    progress = el('p', 'catalogue-tour-progress');
    progress.setAttribute('aria-live', 'polite');
    progress.setAttribute('aria-atomic', 'true');
    card.appendChild(progress);
    title = el('h2', 'catalogue-tour-title', '');
    title.id = 'catalogueTourTitle';
    card.appendChild(title);
    body = el('p', 'catalogue-tour-body', '');
    body.id = 'catalogueTourBody';
    card.appendChild(body);

    var actions = el('div', 'catalogue-tour-actions');
    back = button('catalogue-tour-back', 'Back', 'back');
    show = button('catalogue-tour-show', 'Show me', 'show');
    next = button('catalogue-tour-next', 'Next step', 'next');
    var skip = button('catalogue-tour-skip', 'Skip tour', 'skip');
    actions.appendChild(back);
    actions.appendChild(show);
    actions.appendChild(next);
    actions.appendChild(skip);
    card.appendChild(actions);
    document.body.appendChild(card);

    close.addEventListener('click', closeTour);
    skip.addEventListener('click', closeTour);
    back.addEventListener('click', function () { previous(); });
    next.addEventListener('click', advance);
    show.addEventListener('click', showTarget);
    document.addEventListener('keydown', onKeydown);
  }
  function targetFor(step) {
    try { return document.querySelector(step.target); }
    catch (e) { return null; }
  }
  function clearHighlight() {
    if (highlighted) highlighted.classList.remove('catalogue-tour-target');
    highlighted = null;
  }
  function setStep(index) {
    current = Math.max(0, Math.min(steps.length - 1, index));
    var step = steps[current], target = targetFor(step);
    // Step changes explain the tour. Only the explicit Show me action may
    // highlight or scroll to a page region.
    clearHighlight();
    title.textContent = step.title;
    body.textContent = step.text;
    progress.textContent = 'Step ' + (current + 1) + ' of ' + steps.length + ': ' + step.title;
    back.disabled = current === 0;
    next.textContent = current === steps.length - 1 ? 'Finish' : 'Next step';
    show.textContent = step.show;
    show.hidden = !target;
    card.setAttribute('data-tour-step', step.id);
  }
  function openTour(options) {
    if (!card) build();
    if (!card.hidden) {
      if (options && options.replay) {
        opener = document.activeElement;
        setStep(0);
        try { card.focus({ preventScroll: true }); }
        catch (e) { try { card.focus(); } catch (e2) {} }
      }
      return;
    }
    opener = document.activeElement;
    card.hidden = false;
    setStep(0);
    try { card.focus({ preventScroll: true }); }
    catch (e) { try { card.focus(); } catch (e2) {} }
  }
  function markSeen() {
    try { localStorage.setItem(KEY, 'seen'); } catch (e) {}
  }
  function closeTour() {
    if (!card || card.hidden) return;
    card.hidden = true;
    clearHighlight();
    markSeen();
    var returnTo = opener && opener.isConnected !== false && opener !== document.body && !/^(INPUT|TEXTAREA|SELECT)$/.test(opener.tagName) ? opener : replay;
    if (returnTo && typeof returnTo.focus === 'function') {
      try { returnTo.focus({ preventScroll: true }); }
      catch (e) { try { returnTo.focus(); } catch (e2) {} }
    }
    opener = null;
  }
  function onKeydown(event) {
    if (!card || card.hidden || event.key !== 'Escape') return;
    event.preventDefault();
    event.stopPropagation();
    closeTour();
  }
  function previous() {
    if (!card || card.hidden || current === 0) return;
    setStep(current - 1);
  }
  function advance() {
    if (!card || card.hidden) return;
    if (current === steps.length - 1) closeTour();
    else setStep(current + 1);
  }
  function showTarget() {
    if (!card || card.hidden) return;
    var step = steps[current], target = targetFor(step);
    if (!target) return;
    clearHighlight();
    highlighted = target;
    target.classList.add('catalogue-tour-target');
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var behavior = reduced ? 'auto' : 'smooth';
    // The toolbox opener is in a fixed command bar which is hidden at the top
    // of the home page. Reveal it with an explicit, small scroll. The tour
    // never opens or loads the toolbox: merely showing a step is not a request
    // to open it.
    if (step.id === 'toolbox') {
      var hero = document.getElementById('tool-search');
      var bar = document.getElementById('stickyCommandBar');
      var barVisible = bar && /(^|\s)visible(\s|$)/.test(bar.className);
      if (!barVisible && hero && typeof window.scrollTo === 'function') {
        var rect = hero.getBoundingClientRect();
        var top = Math.max(0, (window.scrollY || window.pageYOffset || 0) + rect.bottom + 32);
        try { window.scrollTo({ top: top, behavior: behavior }); }
        catch (e) { try { window.scrollTo(0, top); } catch (e2) {} }
        return;
      }
    }
    if (typeof target.scrollIntoView === 'function') {
      try { target.scrollIntoView({ behavior: behavior, block: 'start' }); }
      catch (e) { try { target.scrollIntoView(); } catch (e2) {} }
    }
  }

  window.mpCatalogueTour = {
    key: KEY,
    open: openTour,
    close: closeTour,
    next: advance,
    previous: previous,
    show: showTarget,
    isOpen: function () { return !!card && !card.hidden; },
    getStep: function () { return steps[current].id; },
    steps: steps.map(function (step) { return step.id; })
  };

  // The inline loader owns clicks while it is present. This fallback also
  // makes the module usable on its own in tests or another home-page shell.
  if (!window.mpCatalogueTourLoader) {
    document.addEventListener('click', function (event) {
      var link = event.target.closest && event.target.closest('[data-catalogue-tour]');
      if (!link || event.defaultPrevented || event.button > 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      try { openTour({ replay: true }); }
      catch (e) { location.href = link.href; }
    });
  }
})();
