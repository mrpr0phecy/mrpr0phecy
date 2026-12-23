/* Optional personal launch shelf. Preferences stay in this browser only. */
(function () {
  'use strict';
  var KEY = 'mp.start-shelf.v1', MAX = 8;
  var section = document.querySelector('[data-start-shelf]');
  if (!section) {
    var featured = document.querySelector('#start-here');
    if (!featured) return;
    section = document.createElement('section');
    section.className = 'discovery-section personal-start-shelf';
    section.setAttribute('data-start-shelf', '');
    section.hidden = true;
    section.setAttribute('aria-labelledby', 'personal-start-heading');
    section.innerHTML = '<div class="discovery-section-header"><div><p class="section-kicker">Your picks · saved on this device</p><h2 id="personal-start-heading" class="discovery-section-title">Your start shelf</h2><p class="discovery-section-sub">A quick-launch shelf you curate. Picks stay in this browser only.</p></div><div class="start-shelf-controls"><span data-start-shelf-status role="status" aria-live="polite"></span><button type="button" class="xp-btn" data-start-shelf-clear>Clear shelf</button></div></div><ul class="xp-list" data-start-shelf-items></ul>';
    featured.parentNode.insertBefore(section, featured);
  }
  var ownScript = document.currentScript || document.querySelector('script[src*="start-shelf.js"]');
  var stylesheet = document.createElement('link'); stylesheet.rel = 'stylesheet';
  var styleUrl = new URL('start-shelf.css', ownScript ? ownScript.src : location.href);
  if (ownScript && ownScript.src) styleUrl.search = new URL(ownScript.src).search;
  stylesheet.href = styleUrl.href; document.head.appendChild(stylesheet);
  var list = section.querySelector('[data-start-shelf-items]');
  var status = section.querySelector('[data-start-shelf-status]');
  var saved = [], storageFailed = false;
  function load() {
    try {
      var raw = JSON.parse(localStorage.getItem(KEY) || '[]');
      if (Array.isArray(raw)) saved = raw.filter(function (x) { return x && /^[a-z0-9-]{1,100}$/i.test(x.slug) && typeof x.title === 'string'; }).slice(0, MAX);
    } catch (e) { saved = []; }
  }
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(saved)); storageFailed = false; } catch (e) { storageFailed = true; } }
  function icon(button, d, filled) {
    var ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false');
    var path = document.createElementNS(ns, 'path'); path.setAttribute('d', d);
    path.setAttribute('fill', filled ? 'currentColor' : 'none'); path.setAttribute('stroke', 'currentColor');
    path.setAttribute('stroke-width', '2'); path.setAttribute('stroke-linecap', 'round'); path.setAttribute('stroke-linejoin', 'round');
    svg.appendChild(path); button.textContent = ''; button.appendChild(svg);
  }
  function render() {
    list.textContent = '';
    section.hidden = saved.length === 0;
    saved.forEach(function (item) {
      var li = document.createElement('li'); li.className = 'xp-row';
      var link = document.createElement('a'); link.className = 'xp-open'; link.href = 'tool/' + encodeURIComponent(item.slug) + '.html';
      var title = document.createElement('span'); title.className = 'xp-title'; title.textContent = item.title;
      var cat = document.createElement('span'); cat.className = 'xp-cat'; cat.textContent = item.category || 'Saved tool';
      link.append(title, cat);
      var actions = document.createElement('div'); actions.className = 'xp-actions';
      var position = saved.indexOf(item);
      [['up', 'Move ' + item.title + ' earlier', 'M12 19V5m-6 6 6-6 6 6', position === 0], ['down', 'Move ' + item.title + ' later', 'M12 5v14m-6-6 6 6 6-6', position === saved.length - 1]].forEach(function (move) {
        var button = document.createElement('button'); button.type = 'button'; button.className = 'xp-icon';
        icon(button, move[2], false); button.dataset.startShelfMove = item.slug; button.dataset.direction = move[0];
        button.setAttribute('aria-label', move[1]); button.title = move[1]; button.disabled = move[3];
        actions.appendChild(button);
      });
      var remove = document.createElement('button'); remove.type = 'button'; remove.className = 'xp-icon'; icon(remove, 'M6 6l12 12M18 6 6 18', false); remove.dataset.startShelfRemove = item.slug;
      remove.setAttribute('aria-label', 'Remove ' + item.title + ' from your start shelf'); remove.title = 'Remove from start shelf';
      actions.appendChild(remove); li.append(link, actions); list.appendChild(li);
    });
    if (status) status.textContent = storageFailed ? 'Browser storage is unavailable; shelf changes may not persist.' : saved.length ? saved.length + ' of ' + MAX + ' saved tools' : '';
    document.querySelectorAll('[data-start-shelf-add]').forEach(function (button) {
      var pinned = saved.some(function (x) { return x.slug === button.dataset.startShelfAdd; });
      icon(button, 'M12 3l2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z', pinned);
      button.setAttribute('aria-pressed', String(pinned));
      button.setAttribute('aria-label', (pinned ? 'Remove ' : 'Add ') + button.dataset.startShelfTitle + ' ' + (pinned ? 'from' : 'to') + ' your start shelf');
    });
  }
  function slugFrom(row) { return row.getAttribute('data-slug') || row.getAttribute('data-toolbox-row') || ''; }
  function decorate(root) {
    (root.matches && root.matches('.xp-row') ? [root] : []).concat(Array.from(root.querySelectorAll ? root.querySelectorAll('.xp-row') : [])).forEach(function (row) {
      if (!row.closest('#featured, #all-tools')) return;
      if (row.querySelector('[data-start-shelf-add]')) return;
      var slug = slugFrom(row), title = row.querySelector('.xp-title'), category = row.querySelector('.xp-cat'), actions = row.querySelector('.xp-actions');
      if (!slug || !title) return;
      if (!actions) { actions = document.createElement('div'); actions.className = 'xp-actions'; row.appendChild(actions); }
      var button = document.createElement('button'); button.type = 'button'; button.className = 'xp-icon'; button.dataset.startShelfAdd = slug;
      button.dataset.startShelfTitle = title.textContent.trim(); button.dataset.startShelfCategory = category ? category.textContent.trim() : '';
      var pinned = saved.some(function (x) { return x.slug === slug; });
      icon(button, 'M12 3l2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z', pinned);
      button.setAttribute('aria-pressed', String(pinned));
      button.setAttribute('aria-label', 'Add ' + title.textContent.trim() + ' to your start shelf'); button.title = 'Pin to start shelf';
      actions.appendChild(button);
    });
  }
  load(); render();
  decorate(document);
  document.addEventListener('click', function (event) {
    var move = event.target.closest('[data-start-shelf-move]');
    if (move) {
      var idx = saved.findIndex(function (x) { return x.slug === move.dataset.startShelfMove; });
      var next = idx + (move.dataset.direction === 'up' ? -1 : 1);
      if (idx >= 0 && next >= 0 && next < saved.length) {
        var item = saved.splice(idx, 1)[0]; saved.splice(next, 0, item); persist(); render();
        if (status) status.textContent = 'Moved ' + item.title + ' to position ' + (next + 1) + ' of ' + MAX + '.';
        var direction = move.dataset.direction;
        var focus = '[data-start-shelf-move="' + item.slug + '"][data-direction="' + direction + '"]';
        var control = section.querySelector(focus);
        if (!control || control.disabled) {
          direction = direction === 'up' ? 'down' : 'up';
          control = section.querySelector('[data-start-shelf-move="' + item.slug + '"][data-direction="' + direction + '"]');
        }
        if (control && !control.disabled) control.focus();
      }
      return;
    }
    var remove = event.target.closest('[data-start-shelf-remove]');
    if (remove) {
      var removedSlug = remove.dataset.startShelfRemove;
      saved = saved.filter(function (x) { return x.slug !== removedSlug; }); persist(); render(); decorate(document); return;
    }
    var add = event.target.closest('[data-start-shelf-add]');
    if (!add) return;
    var slug = add.dataset.startShelfAdd;
    var idx = saved.findIndex(function (x) { return x.slug === slug; });
    if (idx >= 0) saved.splice(idx, 1);
    else if (saved.length < MAX) saved.push({ slug: slug, title: add.dataset.startShelfTitle, category: add.dataset.startShelfCategory });
    else { if (status) status.textContent = 'The shelf holds up to ' + MAX + ' tools. Remove one before adding another.'; return; }
    persist(); render(); decorate(document);
  });
  document.addEventListener('click', function (event) {
    if (event.target.closest('[data-start-shelf-clear]')) {
      saved = []; persist(); render(); decorate(document);
      if (window.mpToolbox && window.mpToolbox.toast) window.mpToolbox.toast('Start shelf cleared.');
      var firstPin = document.querySelector('#featured [data-start-shelf-add]'); if (firstPin) firstPin.focus();
    }
  });
  var target = document.querySelector('#all-tools');
  if (target && window.MutationObserver) new MutationObserver(function (records) {
    records.forEach(function (record) { record.addedNodes.forEach(function (node) { if (node.nodeType === 1) decorate(node); }); });
  }).observe(target, { childList: true, subtree: true });
  window.addEventListener('storage', function (event) { if (event.key === KEY) { load(); render(); decorate(document); } });
})();
