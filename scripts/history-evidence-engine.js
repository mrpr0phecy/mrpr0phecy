(function () {
  'use strict';
  function init() {
    var root = document.getElementById(CFG.slug + '-root');
    if (!root || root.dataset.ready) return;
    root.dataset.ready = '1';
    var $ = function (id) { return root.querySelector('#' + CFG.slug + '-' + id); };
    var fields = CFG.fields;
    function val(key) { var el = $(key); return el ? el.value.trim().replace(/\s+/g, ' ') : ''; }
    function section(label, value) { return value ? label + ': ' + value : label + ': [not supplied]'; }
    function eraYear(key) {
      var text = val(key), era = val(key + '-era');
      if (!/^\d{1,4}$/.test(text)) return null;
      var n = Number(text);
      if (n < 1 || n > 3000) return null;
      return era === 'BCE' ? 1 - n : n;
    }
    function dateLabel(n) { return n <= 0 ? (1 - n) + ' BCE' : n + ' CE'; }
    function makeReport() {
      var lines = [CFG.title, 'Research worksheet · user-entered notes, not verified history', ''];
      var mode = CFG.mode, required = CFG.required || [];
      if (required.some(function (key) { return !val(key); })) return { error: 'Fill in: ' + required.filter(function (key) { return !val(key); }).map(function (key) { return fields.find(function (f) { return f.key === key; }).label; }).join(', ') + '.' };
      if (mode === 'timeline') {
        var rows = ['a', 'b', 'c'].map(function (key) {
          return { name: val(key + '-name'), start: eraYear(key + '-start'), end: eraYear(key + '-end') };
        });
        if (rows.some(function (r) { return !r.name || r.start === null || r.end === null || r.start > r.end; })) return { error: 'Give each named event valid start and end years (1–3000 BCE/CE), with the start no later than the end.' };
        rows.sort(function (a, b) { return a.start - b.start; });
        lines.push('Ordered by earliest possible start:');
        rows.forEach(function (r) { lines.push('• ' + r.name + ': ' + dateLabel(r.start) + ' to ' + dateLabel(r.end)); });
        lines.push('');
        for (var i = 0; i < rows.length; i++) for (var j = i + 1; j < rows.length; j++) {
          var a = rows[i], b = rows[j], from = Math.max(a.start, b.start), to = Math.min(a.end, b.end);
          lines.push(a.name + ' / ' + b.name + ': ' + (from <= to ? 'ranges overlap from ' + dateLabel(from) + ' to ' + dateLabel(to) : 'no range overlap; ' + (from > a.end ? from - a.end - 1 : a.start - b.end - 1) + ' whole calendar year(s) strictly between the ranges'));
        }
        lines.push('', 'Caution: Overlapping date ranges do not prove contact or simultaneous activity. No year zero is used. Dates are your inputs, not verified by this tool.');
      } else if (mode === 'census') {
        var x = Number(val('earlier')), y = Number(val('later'));
        if (!/^\d+$/.test(val('earlier')) || !/^\d+$/.test(val('later')) || !Number.isSafeInteger(x) || !Number.isSafeInteger(y)) return { error: 'Enter non-negative whole counts within the safe integer range.' };
        lines.push(section('Earlier record and date', val('record-a')), section('Later record and date', val('record-b')),
          section('Earlier category and definition', val('category-a')), section('Later category and definition', val('category-b')),
          'Recorded counts: ' + x.toLocaleString() + ' → ' + y.toLocaleString());
        if (val('category-a').toLowerCase() === val('category-b').toLowerCase()) {
          lines.push('Arithmetic difference of entered counts: ' + (y - x).toLocaleString() + ' (not an adjusted population change).');
        } else lines.push('No difference calculated: category definitions differ. Compare collection methods and coverage before drawing conclusions.');
        lines.push(section('Coverage / missing records', val('limits')), 'Caution: Recorded counts are not a complete population estimate; category names alone do not establish comparability.');
      } else if (mode === 'oral') {
        var topic = val('topic'), narrator = val('narrator'), place = val('place');
        lines.push('Conversation topic: ' + topic, section('Preferred name or pseudonym', narrator), section('Place / time context', place),
          section('Participation agreement status', val('consent')), section('Access and reuse preferences to discuss', val('access')), '', 'Open prompts to adapt with the narrator:',
          '1. What would you like someone unfamiliar with ' + topic + ' to understand first?',
          '2. What do you remember about ' + topic + (place ? ' in ' + place : '') + '?',
          '3. Who else might remember it differently, and why?',
          '4. Are there documents, objects, or places you would like to discuss?',
          '5. What have I not asked that matters to you?', '',
          'Ask before recording; explain preservation, access, potential risks, and withdrawal options. A worksheet or checkbox is not a release or permission to publish. Do not share a recording without a separate agreed authorization.');
      } else if (mode === 'period') {
        var first = eraYear('first'), second = eraYear('second');
        if (first === null || second === null) return { error: 'Enter both boundary years as 1–3000 BCE/CE.' };
        lines.push(section('Topic / region', val('topic')), 'Boundary proposal A: ' + dateLabel(first), 'Boundary proposal B: ' + dateLabel(second),
          'Distance between boundary years: ' + Math.abs(second - first) + ' calendar year(s) (not elapsed time with an invented year zero).',
          section('Change emphasised by A', val('change-a')), section('Change emphasised by B', val('change-b')),
          section('Continuities across both dates', val('continuity')), section('Whose experience the boundaries omit', val('omission')),
          'Period labels are interpretations; neither boundary is automatically correct.');
      } else {
        fields.forEach(function (field) { lines.push(section(field.label, val(field.key))); });
        lines.push('');
        var notes = {
          photo: 'Separate visible details from inferred motives. A crop, caption, staging, or missing view can change an interpretation; identify a source that could challenge it.',
          map: 'A historic map records a maker’s choices, not a neutral or timeless border. Legend, scale, names, and omissions may change between versions; do not infer control from a drawn line alone.',
          newspaper: 'Headlines, reporting, and advertising have different purposes. Check publication date, audience, and other independent accounts before repeating a claim as fact.',
          letter: 'A letter shows what one writer chose to tell one recipient. Silence or private tone is not proof that other people shared the same view.',
          speech: 'A speech tells you what was said to an audience, not whether its factual claims came true. Keep a quotation distinct from your paraphrase and check the transcript edition.',
          object: 'The material and marks may be observed; function and ownership need context. An uncertain excavation or collection history limits claims about original use.',
          compare: 'Agreement is not independent corroboration if sources copied each other. Disagreement is a research question, not permission to average away a voice.'
        };
        lines.push('Interpretive check: ' + notes[mode]);
      }
      lines.push('', 'Method starting point: ' + CFG.source);
      return { text: lines.join('\n') };
    }
    function update() {
      var result = makeReport();
      $('report').textContent = result.error ? '' : result.text;
      $('status').textContent = result.error || 'Draft ready. Recheck sources and context before using this note.';
      $('copy').disabled = $('download').disabled = !!result.error;
    }
    root.querySelectorAll('input,textarea,select').forEach(function (el) { el.addEventListener('input', update); el.addEventListener('change', update); });
    $('clear').addEventListener('click', function () { root.querySelectorAll('input,textarea').forEach(function (el) { el.value = ''; }); root.querySelectorAll('select').forEach(function (el) { el.selectedIndex = 0; }); update(); });
    $('copy').addEventListener('click', function () {
      if (!navigator.clipboard || !navigator.clipboard.writeText) { $('status').textContent = 'Clipboard unavailable. Select the note below instead.'; return; }
      navigator.clipboard.writeText($('report').textContent).then(function () { if (document.getElementById(CFG.slug + '-root')) $('status').textContent = 'Note copied.'; }, function () { if (document.getElementById(CFG.slug + '-root')) $('status').textContent = 'Clipboard unavailable. Select the note below instead.'; });
    });
    $('download').addEventListener('click', function () {
      if ($('download').disabled) return;
      var url = URL.createObjectURL(new Blob([$('report').textContent], { type: 'text/plain;charset=utf-8' }));
      var a = document.createElement('a'); a.href = url; a.download = CFG.slug + '-notes.txt'; root.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    });
    update();
  }
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', init, { once: true }); } else { init(); }
})();
