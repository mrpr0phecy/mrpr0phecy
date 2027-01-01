/* Homepage answer desk: enhance real example links without running a tool here. */
(function () {
  'use strict';
  var root = document.querySelector('[data-answer-desk]');
  if (!root) return;
  var content = root.querySelector('[data-answer-content]');
  var tabs = Array.prototype.slice.call(root.querySelectorAll('[data-answer-route]'));
  if (!content || !tabs.length) return;
  // The example is open in the HTML, so it works without JavaScript. On phones
  // it starts closed; its summary still names the example.
  var disclosure = root.querySelector('[data-answer-disclosure]');
  var summary = root.querySelector('[data-answer-summary]');
  if (disclosure && window.matchMedia && window.matchMedia('(max-width: 600px)').matches) disclosure.open = false;

  var routes = Object.create(null);
  var request = null;
  var current = '';
  var labels = {
    'dc-discount': 'Discount', 'dc-discount-input': 'Discount',
    'dc-price': 'Price', 'dc-currency': 'Currency', 'ftic-cm': 'Height',
    'hsal-hourly': 'Hourly rate', 'hsal-hpw': 'Hours / week', 'hsal-wpy': 'Weeks / year'
  };

  function element(tag, className, value) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (value != null) node.textContent = value;
    return node;
  }
  function localHref(value) {
    try {
      var url = new URL(value, location.href);
      return url.pathname.replace(/^\/+/, '') + url.search + url.hash;
    } catch (e) { return value; }
  }
  function labelFor(id) {
    return labels[id] || id.replace(/^.*-/, '').replace(/-/g, ' ');
  }
  function render(route) {
    if (!route || !route.id || !route.exampleUrl) return false;
    var url;
    try { url = new URL(route.exampleUrl, location.href); } catch (e) { return false; }
    current = route.id;
    content.textContent = '';
    if (summary) summary.textContent = (route.example || route.title || route.card) + ' · ' + (route.title || route.card);
    content.appendChild(element('p', 'answer-desk-question', route.example || route.title || route.card));
    content.appendChild(element('p', 'answer-desk-route', route.title || route.card));

    var fields = element('div', 'answer-desk-fields');
    fields.setAttribute('data-answer-fields', '');
    var seen = Object.create(null);
    Object.keys(route.fills || {}).forEach(function (id) {
      var value = url.searchParams.get(id);
      if (value === null) return;
      var label = labelFor(id);
      var key = label + '\u0000' + value;
      if (seen[key]) return;
      seen[key] = true;
      var field = element('span');
      field.appendChild(document.createTextNode(label + ' '));
      field.appendChild(element('b', '', value));
      fields.appendChild(field);
    });
    if (fields.children.length) content.appendChild(fields);

    var link = element('a', 'answer-desk-open');
    link.setAttribute('data-answer-link', '');
    link.href = localHref(route.exampleUrl);
    link.appendChild(document.createTextNode('Open prefilled tool '));
    link.appendChild(element('span', '', '→'));
    link.lastChild.setAttribute('aria-hidden', 'true');
    content.appendChild(link);
    content.appendChild(element('p', 'answer-desk-note', route.note || ''));

    tabs.forEach(function (tab) {
      var id = tab.getAttribute('data-answer-route');
      if (id === route.id) tab.setAttribute('aria-current', 'true');
      else tab.removeAttribute('aria-current');
      if (routes[id] && routes[id].exampleUrl) tab.href = localHref(routes[id].exampleUrl);
    });
    return true;
  }
  function load() {
    if (request) return request;
    if (typeof fetch !== 'function') return Promise.resolve(null);
    request = fetch('intents.json', { credentials: 'same-origin' })
      .then(function (response) { return response.ok ? response.json() : null; })
      .then(function (data) {
        routes = Object.create(null);
        if (data && Array.isArray(data.intents)) {
          data.intents.forEach(function (route) { if (route && route.id) routes[route.id] = route; });
        }
        if (routes[current]) render(routes[current]);
        return routes;
      })
      .catch(function () { return null; });
    return request;
  }
  function choose(tab) {
    var id = tab.getAttribute('data-answer-route');
    current = id;
    if (disclosure) disclosure.open = true;
    if (routes[id]) { render(routes[id]); return; }
    load().then(function (data) {
      if (current !== id) return;
      if (data && data[id]) render(data[id]);
      else location.href = tab.href;
    });
  }
  tabs.forEach(function (tab) {
    tab.addEventListener('click', function (event) {
      // The anchors are the no-JavaScript destination. Only an ordinary click
      // becomes an in-page preview; new tabs and modified clicks stay native.
      if (event.defaultPrevented || event.button > 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      choose(tab);
    });
  });
  var selected = tabs.filter(function (tab) { return tab.getAttribute('aria-current') === 'true'; })[0] || tabs[0];
  current = selected.getAttribute('data-answer-route');
  // The static preview is already complete. Fetch the route catalogue only
  // when a visitor chooses another example, not on every homepage visit.
  window.mpAnswerDesk = {
    load: load,
    select: function (id) {
      var tab = tabs.filter(function (item) { return item.getAttribute('data-answer-route') === id; })[0];
      if (tab) choose(tab);
    }
  };
})();
