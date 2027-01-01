(function () {
  'use strict';
  function init() {
    var root = document.getElementById(CFG.slug + '-root');
    if (!root || root.dataset.ready) return;
    root.dataset.ready = '1';
    var $ = function (id) { return root.querySelector('#' + CFG.slug + '-' + id); };
    var items = CFG.chapters, filtered = items.map(function (_, i) { return i; }), current = 0;
    function text(tag, value, cls) { var n = document.createElement(tag); n.textContent = value; if (cls) n.className = cls; return n; }
    function show(index) {
      if (index < 0 || index >= items.length) return;
      current = index;
      var c = items[index], box = $('detail');
      box.replaceChildren();
      box.appendChild(text('p', c[1] + ' · ' + c[2], 'whc-kicker'));
      box.appendChild(text('h3', c[0]));
      box.appendChild(text('p', c[3], 'whc-story'));
      var evidence = document.createElement('div'); evidence.className = 'whc-evidence';
      evidence.appendChild(text('strong', 'Source record · ')); evidence.appendChild(text('span', c[4]));
      box.appendChild(evidence);
      var caution = document.createElement('div'); caution.className = 'whc-caution';
      caution.appendChild(text('strong', 'Reading carefully · ')); caution.appendChild(text('span', c[5]));
      box.appendChild(caution);
      var a = document.createElement('a'); a.href = CFG.source; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = 'Read the UNESCO heritage record ↗'; box.appendChild(a);
      var where = filtered.indexOf(index);
      $('previous').disabled = where <= 0;
      $('next').disabled = where < 0 || where === filtered.length - 1;
      $('progress').textContent = where >= 0 ? 'Chapter ' + (where + 1) + ' of ' + filtered.length + ' in this view · ' + items.length + ' total' : 'Chapter outside current filter';
      root.querySelectorAll('.whc-chapter').forEach(function (btn) { var active = Number(btn.dataset.index) === current; btn.setAttribute('aria-current', active ? 'true' : 'false'); });
    }
    function filter() {
      var query = $('search').value.trim().toLocaleLowerCase(), theme = $('theme').value;
      filtered = items.map(function (_, i) { return i; }).filter(function (i) {
        var c = items[i]; return (theme === 'all' || c[2] === theme) && (!query || [c[0], c[1], c[2], c[3]].join(' ').toLocaleLowerCase().includes(query));
      });
      $('chapters').replaceChildren();
      filtered.forEach(function (i) { var c = items[i], button = text('button', c[1] + '  ·  ' + c[0], 'whc-chapter'); button.type = 'button'; button.dataset.index = i; button.addEventListener('click', function () { show(i); }); $('chapters').appendChild(button); });
      $('no-results').hidden = filtered.length > 0;
      $('previous').disabled = $('next').disabled = filtered.length < 2;
      if (filtered.length) show(filtered.includes(current) ? current : filtered[0]);
      else { $('detail').replaceChildren(text('p', 'No chapters match. Try another theme or search term.')); $('progress').textContent = '0 chapters in this view'; }
    }
    $('search').addEventListener('input', filter); $('theme').addEventListener('change', filter);
    $('previous').addEventListener('click', function () { var pos = filtered.indexOf(current); if (pos > 0) show(filtered[pos - 1]); });
    $('next').addEventListener('click', function () { var pos = filtered.indexOf(current); if (pos >= 0 && pos < filtered.length - 1) show(filtered[pos + 1]); });
    CFG.quiz.choices.forEach(function (choice, i) {
      var button = text('button', choice, 'whc-choice'); button.type = 'button';
      button.addEventListener('click', function () {
        $('feedback').textContent = (i === CFG.quiz.answer ? 'Correct. ' : 'Not quite. ') + CFG.quiz.explanation;
        root.querySelectorAll('.whc-choice').forEach(function (b) { b.setAttribute('aria-pressed', b === button ? 'true' : 'false'); });
      });
      $('choices').appendChild(button);
    });
    filter();
  }
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', init, { once:true }); } else { init(); }
})();
