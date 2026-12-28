/* Loaded only for a zero-result search. Suggests a likely spelling; never
   rewrites the visitor's query without an explicit choice. */
(function () {
  'use strict';
  var source = document.currentScript;
  if (source && source.src) {
    var style = document.createElement('link'); style.rel = 'stylesheet';
    var styleUrl = new URL('search-assist.css', source.src); styleUrl.search = new URL(source.src).search;
    style.href = styleUrl.href; document.head.appendChild(style);
  }
  function distance(a, b, stopAt) {
    if (Math.abs(a.length - b.length) > stopAt) return stopAt + 1;
    var prev = Array.from({ length: b.length + 1 }, function (_, i) { return i; }), prevPrev = null;
    for (var i = 1; i <= a.length; i++) {
      var cur = [i], rowMin = i;
      for (var j = 1; j <= b.length; j++) {
        var v = Math.min(cur[j - 1] + 1, prev[j] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && prevPrev && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prevPrev[j - 2] + 1);
        cur[j] = v; if (v < rowMin) rowMin = v;
      }
      if (rowMin > stopAt) return stopAt + 1;
      prevPrev = prev; prev = cur;
    }
    return prev[b.length];
  }
  function suggest(query, rows) {
    var freq = new Map();
    (rows || []).forEach(function (row) {
      var words = String((row.title || '') + ' ' + (row.categoryName || row.catName || '') + ' ' +
        (row.slug || '') + ' ' + (row.tags || []).join(' ')).toLowerCase().match(/[a-z][a-z0-9-]{2,}/g) || [];
      new Set(words).forEach(function (word) { if (word.length >= 4) freq.set(word, (freq.get(word) || 0) + 1); });
    });
    var candidates = Array.from(freq.keys());
    /* Every misspelt word is corrected, not just the worst one, so "mortage
       calculater" becomes "mortgage calculator". Short words stay in the query. */
    var words = String(query || '').toLowerCase().split(/\s+/).filter(Boolean);
    var corrected = words.slice(), first = null;
    words.forEach(function (raw, index) {
      var word = raw.replace(/[^a-z0-9-]/g, '');
      if (word.length < 4 || freq.has(word)) return;
      var max = word.length >= 8 ? 2 : 1, best = null;
      candidates.forEach(function (candidate) {
        if (Math.abs(candidate.length - word.length) > max) return;
        var d = distance(word, candidate, max);
        if (d > max) return;
        if (!best || d < best.distance || (d === best.distance && freq.get(candidate) > best.frequency)) {
          best = { candidate: candidate, distance: d, frequency: freq.get(candidate) };
        }
      });
      if (!best) return;
      corrected[index] = best.candidate;
      if (!first) first = { from: word, to: best.candidate };
    });
    if (!first) return [];
    return [{ query: corrected.join(' '), from: first.from, to: first.to }];
  }
  function render(host, query, rows) {
    if (!host) return [];
    var suggestions = suggest(query, rows);
    if (!suggestions.length) return [];
    var empty = host.querySelector('.xp-empty');
    if (!empty) return suggestions;
    empty.textContent = '';
    var box = document.createElement('p'); box.className = 'xp-spelling-suggestion';
    box.appendChild(document.createTextNode('No exact matches for “' + query + '”. Did you mean '));
    var button = document.createElement('button'); button.type = 'button'; button.className = 'xp-btn';
    button.setAttribute('data-xp-suggest', suggestions[0].query); button.textContent = suggestions[0].query;
    box.appendChild(button); box.appendChild(document.createTextNode('?'));
    empty.appendChild(box);
    var broad = document.createElement('p'); broad.className = 'xp-spelling-broader';
    broad.appendChild(document.createTextNode('Or try a broader search: '));
    ['calculator', 'converter', 'timer'].filter(function (q) { return q !== suggestions[0].query; }).forEach(function (q, i) {
      if (i) broad.appendChild(document.createTextNode(' · '));
      var option = document.createElement('button'); option.type = 'button'; option.className = 'xp-btn';
      option.setAttribute('data-xp-suggest', q); option.textContent = q; broad.appendChild(option);
    });
    broad.appendChild(document.createTextNode(' · '));
    var directory = document.createElement('a'); directory.href = 'tools-index.html'; directory.textContent = 'browse all tools';
    broad.appendChild(directory); empty.appendChild(broad);
    return suggestions;
  }
  window.mpSearchAssist = { suggest: suggest, render: render, distance: distance };
})();
