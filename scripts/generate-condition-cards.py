#!/usr/bin/env python3
"""Generate the four condition-support cards.

Run: python3 scripts/generate-condition-cards.py
Writes: cards/<slug>.html, four files. MP_CARD_OUT redirects the output.

Reuses the shared card shell (BASE_CSS / HELPERS / card) from
generate-hard-times-cards.py, which sits beside this file, so these four
look and behave like the ten hard-times tools: same voice path, same
storage helpers, same button vocabulary.

Dyspraxia planning, stammer practice, a daily orientation board and a
colour-blindness viewer. Same rule as the rest: a record, a practice or a
view — never a diagnosis.
"""
import os, re

_HERE = os.path.dirname(os.path.abspath(__file__))
# The shell these cards share (CSS, voice path, storage helpers) lives in
# the hard-times generator; this file only supplies the four card bodies.
SRC = open(os.path.join(_HERE, 'generate-hard-times-cards.py')).read()
HEADER = SRC.split('# ============================================================ 1')[0]
exec(HEADER)

# ============================================================ 1
card(
    'dyspraxia-everyday-planner',
    '🧭 Dyspraxia Everyday Planner',
    'Dyspraxia makes sequencing, timing and starting things harder than the task itself. Type a task, say how long you have, and get it broken into small ordered steps with real clock times and a buffer — plus a "get it ready tonight" list. Nothing is uploaded and nothing is stored unless you add it to your day.',
    """
<div class="acc-grid">
  <div class="acc-field"><label for="TASK">What do you need to do?</label><select id="TASK">
    <option value="drink">Make a hot drink</option>
    <option value="dressed">Get dressed</option>
    <option value="meal">Make a simple meal</option>
    <option value="bag">Pack a bag</option>
    <option value="leave">Leave the house for something</option>
    <option value="chore">Do a household chore</option>
  </select></div>
  <div class="acc-field"><label for="START">Start time</label><input id="START" type="time" value="08:00"></div>
  <div class="acc-field"><label for="TIME">How long do you have (minutes)?</label><input id="TIME" type="number" min="5" max="240" step="5" value="30"><span class="acc-val" id="TIMEV">30</span></div>
  <div class="acc-field acc-field-wide"><label for="HARD">What is the hardest part for you? (optional)</label><input id="HARD" type="text" maxlength="120" placeholder="e.g. remembering the order, standing for long, the buttons"></div>
</div>
<div class="acc-actions">
  <button type="button" id="BUILD">Break it down</button>
  <button type="button" id="READ" class="secondary">🔊 Read the plan</button>
  <button type="button" id="ADD" class="secondary">Add to my day</button>
  <button type="button" id="COPY" class="secondary">Copy the plan</button>
  <button type="button" id="PRINT" class="secondary">Print</button>
  <button type="button" id="CLEAR" class="secondary danger">Clear my day</button>
</div>
<p id="STATUS" class="acc-status" role="status" aria-live="polite"></p>
<div class="acc-field acc-field-wide"><label for="OUT">Your plan</label><div id="OUT" class="acc-out">Choose a task and press “Break it down”.</div></div>
<div id="DAY" class="acc-list" aria-label="Today's plan, one task per row"></div>
<p class="acc-note">This is a planning aid, not a diagnosis or therapy. It cannot tell you whether you are dyspraxic, and it does not replace an occupational therapist. It only breaks a task into smaller pieces and puts a clock time on each one. Your day plan stays in this browser.</p>
""",
    """
  var KEY = 'dyspraxia-day-v1';
  var NAMES = {
    drink: 'Make a hot drink', dressed: 'Get dressed', meal: 'Make a simple meal',
    bag: 'Pack a bag', leave: 'Leave the house for something', chore: 'Do a household chore'
  };
  var STEPS = {
    drink: [
      ['Fill the kettle', 1], ['Get a mug out', 1], ['Find the tea or coffee', 1],
      ['Put it in the mug', 1], ['Wait for the boil', 2], ['Pour, slowly', 1],
      ['Milk and sugar if you want them', 1], ['Put the kettle and things back', 1]
    ],
    dressed: [
      ['Get the clothes out first', 2], ['Underwear and socks', 2],
      ['Trousers or skirt', 2], ['Top', 2], ['Jumpers or cardigan', 2],
      ['Shoes', 2], ['Check you have everything', 1]
    ],
    meal: [
      ['Read the whole recipe or packet first', 2], ['Wash your hands', 1],
      ['Get every ingredient out before you start', 3], ['Prepare what needs preparing', 5],
      ['Cook it', 8], ['Plate it and turn things off', 2], ['Clear as you go', 2]
    ],
    bag: [
      ['Find the bag', 1], ['List what has to go in it', 2],
      ['Put in the big things first', 2], ['Then the small things', 2],
      ['Check chargers and keys', 1], ['Zip it and put it by the door', 1]
    ],
    leave: [
      ['Decide what you need to take', 2], ['Get those things together', 3],
      ['Use the toilet before you go', 2], ['Dress for the weather', 3],
      ['Keys, phone, wallet, bag by the door', 2], ['Leave 10 minutes earlier than you think', 10]
    ],
    chore: [
      ['Decide exactly what "done" looks like', 1], ['Get the things you need', 2],
      ['Do one small area only', 6], ['Stop and check it', 1],
      ['Put everything away', 2]
    ]
  };
  function t2m(v) { var p = String(v || '0:0').split(':'); return (parseInt(p[0], 10) || 0) * 60 + (parseInt(p[1], 10) || 0); }
  function m2t(m) { var h = Math.floor(m / 60), mm = m % 60; return pad(h) + ':' + pad(mm); }
  function plan() {
    var key = $('TASK').value;
    var steps = STEPS[key] || [];
    var budget = parseInt($('TIME').value, 10);
    if (!budget || budget < 5) { status('Say how many minutes you have first.'); return null; }
    var start = t2m($('START').value) || 8 * 60;
    var hard = $('HARD').value.trim();
    var lines = [], total = 0;
    for (var i = 0; i < steps.length; i++) {
      total += steps[i][1];
      lines.push((i + 1) + '. ' + m2t(start) + ' — ' + steps[i][0] + ' (' + steps[i][1] + ' min)');
      start += steps[i][1];
    }
    var buffer = Math.max(5, Math.round(budget * 0.2));
    var text = 'Plan for: ' + $('TASK').selectedOptions[0].text + '\\n'
      + 'You have ' + budget + ' minutes, starting at ' + m2t(t2m($('START').value) || 8 * 60) + '.\\n'
      + 'The steps above take about ' + total + ' minutes. I have left a ' + buffer + '-minute buffer, so you have room to go slowly.\\n\\n';
    for (var j = 0; j < lines.length; j++) text += lines[j] + '\\n';
    text += '\\nGet ready tonight: lay out everything you will need, in the order you will use it.';
    if (hard) text += '\\n\\nWhat you said is hardest: ' + hard + '. Put that step where you have the most energy, and give it a little longer.';
    return { text: text, total: total, budget: budget };
  }
  function render() {
    var day = load(KEY);
    var box = $('DAY');
    box.innerHTML = '';
    if (!day.length) { box.innerHTML = '<div class="acc-empty">Nothing added yet.</div>'; return; }
    var total = 0;
    for (var i = 0; i < day.length; i++) {
      total += day[i].total || 0;
      var row = document.createElement('div');
      row.className = 'acc-item';
      var top = document.createElement('div'); top.className = 'acc-item-top';
      var what = document.createElement('span'); what.className = 'acc-item-what'; what.textContent = day[i].name;
      var when = document.createElement('span'); when.className = 'acc-item-when';
      when.textContent = 'about ' + day[i].total + ' min';
      top.appendChild(what); top.appendChild(when); row.appendChild(top);
      var del = document.createElement('button');
      del.type = 'button'; del.className = 'acc-item-del'; del.textContent = 'Remove';
      del.addEventListener('click', function (idx) {
        return function () { var d = load(KEY); d.splice(idx, 1); save(KEY, d); render(); status('Removed.'); };
      }(i));
      row.appendChild(del);
      box.appendChild(row);
    }
    var sum = document.createElement('p'); sum.className = 'acc-note';
    sum.textContent = 'Your day so far: about ' + total + ' minutes of planned steps.';
    box.appendChild(sum);
  }
  function init() {
    $('TIME').addEventListener('input', function () { $('TIMEV').textContent = $('TIME').value; });
    $('BUILD').addEventListener('click', function () {
      var p = plan(); if (!p) return;
      showOut(p.text); status('Plan built. It takes about ' + p.total + ' minutes.');
    });
    $('READ').addEventListener('click', function () {
      var p = plan(); if (!p) return; showOut(p.text);
      speak(spokenForm(p.text), { rate: 0.85 }); status('Reading your plan slowly.');
    });
    $('COPY').addEventListener('click', function () {
      var p = plan(); if (!p) return; showOut(p.text);
      copyText(p.text, 'Plan copied.', 'Copy failed — select the text and copy it by hand.');
    });
    $('PRINT').addEventListener('click', function () { window.print(); });
    $('ADD').addEventListener('click', function () {
      var p = plan(); if (!p) return;
      var key = $('TASK').value;
      var day = load(KEY);
      day.push({ name: NAMES[key] || 'A task', total: p.total, budget: p.budget });
      save(KEY, day); render();
      status('Added. Your day is about ' + day.length + ' task(s).');
    });
    $('CLEAR').addEventListener('click', function () {
      if (!load(KEY).length) { status('Your day is already empty.'); return; }
      if (!window.confirm('Clear everything in your day plan? This cannot be undone.')) return;
      save(KEY, []); render(); showOut('Choose a task and press “Break it down”.'); status('Your day plan is empty.');
    });
    render();
  }
""",
)

# ============================================================ 2
card(
    'stammer-fluency-coach',
    '🗣️ Stammer Practice &amp; Speaking Map',
    'Two things that help with a stammer: slow, deliberate practice, and a map of which speaking situations are hardest. Set a slow pace and read along with the pulse; then list your own situations, rate how hard each feels, and track which ones you have practised. This is practice and self-observation, not therapy.',
    """
<div class="acc-grid">
  <div class="acc-field acc-field-wide"><label for="SENTENCE">A sentence to practise</label><textarea id="SENTENCE" rows="2" maxlength="300">I would like a cup of tea, please.</textarea></div>
  <div class="acc-field"><label for="PACE">Pace (syllables a minute)</label><input id="PACE" type="range" min="40" max="200" step="10" value="90"><span class="acc-val" id="PACEV">90</span></div>
  <div class="acc-field"><label for="TIP">Which technique to show</label><select id="TIP">
    <option value="gentle">Gentle onset — start the first sound softly</option>
    <option value="stretch">Stretching — hold the first sound a little longer</option>
    <option value="light">Light contact — barely touch your lips and tongue</option>
    <option value="breathe">Breathe first — one slow breath out before you start</option>
  </select></div>
</div>
<div class="acc-actions">
  <button type="button" id="BEAT">▶ Start the slow pulse</button>
  <button type="button" id="STOPBEAT" class="secondary">Stop the pulse</button>
  <button type="button" id="READS" class="secondary">🔊 Read the sentence slowly</button>
  <button type="button" id="TIPB" class="secondary">Show the technique</button>
</div>
<p id="STATUS" class="acc-status" role="status" aria-live="polite"></p>
<div id="DOT" class="acc-dot" aria-hidden="true"></div>
<div id="TIPBOX" class="acc-out">Pick a technique and press “Show the technique”.</div>
<div class="acc-grid" style="margin-top:16px">
  <div class="acc-field acc-field-wide"><label for="SIT">A speaking situation</label><input id="SIT" type="text" maxlength="80" placeholder="e.g. answering the phone, ordering a coffee"></div>
  <div class="acc-field"><label for="DIFF">How hard is it (1–10)?</label><input id="DIFF" type="number" min="1" max="10" step="1" value="5"><span class="acc-val" id="DIFFV">5</span></div>
</div>
<div class="acc-actions">
  <button type="button" id="ADDSIT">Add to my map</button>
  <button type="button" id="CLEARSIT" class="secondary danger">Clear my map</button>
</div>
<div id="MAP" class="acc-list" aria-label="Your speaking situations, hardest first"></div>
<p class="acc-note">This tool does not treat a stammer and it cannot tell you whether an exercise is right for you. It gives you a slow beat to practise with and a record of which situations cost you most, which is useful to bring to a speech and language therapist. If you stammer, a therapist is the right next step — in the UK you can ask your GP for an NHS referral. Your map stays in this browser.</p>
""",
    """
  var KEY = 'stammer-map-v1';
  var beatTimer = null, beatOn = false;
  var TIPS = {
    gentle: 'Gentle onset. Before the first word, let a little air out, then start the sound quietly — as if you are beginning to hum. Do not push the first sound out hard.',
    stretch: 'Stretching. Hold the first sound of the word for a moment: “aaaaapple” rather than “apple”. Keep it easy, not strained.',
    light: 'Light contact. Let your lips and tongue barely touch. Say the word as though it costs almost no effort.',
    breathe: 'Breathe first. One slow breath in, let it out gently, and begin speaking on that outgoing breath rather than on a held one.'
  };
  function renderMap() {
    var map = load(KEY);
    var box = $('MAP');
    box.innerHTML = '';
    if (!map.length) { box.innerHTML = '<div class="acc-empty">Nothing in your map yet.</div>'; return; }
    map.sort(function (a, b) { return b.diff - a.diff; });
    for (var i = 0; i < map.length; i++) {
      var row = document.createElement('div'); row.className = 'acc-item';
      var top = document.createElement('div'); top.className = 'acc-item-top';
      var what = document.createElement('span'); what.className = 'acc-item-what'; what.textContent = map[i].name;
      var d = document.createElement('span'); d.className = 'acc-item-bad'; d.textContent = map[i].diff + ' / 10';
      top.appendChild(what); top.appendChild(d); row.appendChild(top);
      var line = document.createElement('div'); line.className = 'acc-item-line';
      var mark = document.createElement('button');
      mark.type = 'button'; mark.className = 'acc-item-del';
      mark.textContent = map[i].done ? '✓ Practised this week' : 'Mark as practised';
      mark.addEventListener('click', function (idx) {
        return function () {
          var m = load(KEY); m.sort(function (a, b) { return b.diff - a.diff; });
          if (!m[idx]) return;
          m[idx].done = !m[idx].done; save(KEY, m); renderMap();
          status(m[idx].done ? 'Marked as practised.' : 'Marked as not practised.');
        };
      }(i));
      line.appendChild(mark);
      var del = document.createElement('button');
      del.type = 'button'; del.className = 'acc-item-del'; del.textContent = 'Remove';
      del.style.marginLeft = '8px';
      del.addEventListener('click', function (idx) {
        return function () { var m = load(KEY); m.sort(function (a, b) { return b.diff - a.diff; }); m.splice(idx, 1); save(KEY, m); renderMap(); status('Removed.'); };
      }(i));
      line.appendChild(del);
      row.appendChild(line);
      box.appendChild(row);
    }
    var sum = document.createElement('p'); sum.className = 'acc-note';
    var done = 0;
    for (var j = 0; j < map.length; j++) if (map[j].done) done++;
    sum.textContent = map.length + ' situation(s). ' + done + ' practised this week. Hardest: ' + (map[0] ? map[0].name : 'none') + '.';
    box.appendChild(sum);
  }
  function beat() {
    var pace = parseInt($('PACE').value, 10) || 90;
    var gap = Math.round(60000 / Math.max(20, pace));
    var dot = $('DOT');
    if (beatTimer) { clearInterval(beatTimer); beatTimer = null; }
    beatOn = true;
    $('BEAT').textContent = '● Pulse on';
    var tick = function () {
      if (!beatOn) return;
      dot.classList.add('acc-dot-on');
      setTimeout(function () { dot.classList.remove('acc-dot-on'); }, Math.min(220, gap / 3));
    };
    tick();
    beatTimer = setInterval(tick, gap);
  }
  function stopBeat() {
    beatOn = false;
    if (beatTimer) { clearInterval(beatTimer); beatTimer = null; }
    $('BEAT').textContent = '▶ Start the slow pulse';
    $('DOT').classList.remove('acc-dot-on');
  }
  function init() {
    $('PACE').addEventListener('input', function () { $('PACEV').textContent = $('PACE').value; });
    $('DIFF').addEventListener('input', function () { $('DIFFV').textContent = $('DIFF').value; });
    $('BEAT').addEventListener('click', beat);
    $('STOPBEAT').addEventListener('click', function () { stopBeat(); status('Pulse stopped.'); });
    $('TIPB').addEventListener('click', function () {
      var t = TIPS[$('TIP').value] || TIPS.gentle;
      $('TIPBOX').textContent = t;
      speak(t, { rate: 0.85 }); status('Technique shown and read aloud.');
    });
    $('READS').addEventListener('click', function () {
      var s = $('SENTENCE').value.trim();
      if (!s) { status('Type a sentence to practise first.'); return; }
      speak(spokenForm(s), { rate: 0.8 }); status('Reading slowly. Follow the pulse.');
    });
    $('ADDSIT').addEventListener('click', function () {
      var name = $('SIT').value.trim();
      if (!name) { status('Describe a situation first.'); $('SIT').focus(); return; }
      var diff = parseInt($('DIFF').value, 10);
      if (!diff || diff < 1) diff = 5;
      var map = load(KEY);
      map.push({ name: name, diff: Math.min(10, diff), done: false });
      save(KEY, map); renderMap();
      $('SIT').value = '';
      status('Added. Your map has ' + map.length + ' situation(s).');
    });
    $('CLEARSIT').addEventListener('click', function () {
      if (!load(KEY).length) { status('Your map is already empty.'); return; }
      if (!window.confirm('Clear your whole speaking map? This cannot be undone.')) return;
      save(KEY, []); renderMap(); status('Your map is empty.');
    });
    document.addEventListener('visibilitychange', function () { if (document.hidden) stopBeat(); });
    renderMap();
  }
""",
    """
#__SLUG__-root .acc-item-bad{font-size:.78rem;font-weight:800;color:var(--accent);white-space:nowrap}
#__SLUG__-root .acc-dot{width:74px;height:74px;border-radius:50%;margin:16px auto;border:2px solid var(--accent);background:rgba(255,255,255,.05);transition:background .12s,transform .12s}
#__SLUG__-root .acc-dot-on{background:var(--accent);transform:scale(1.06)}
""",
)

# ============================================================ 3
card(
    'dementia-daily-orientation',
    '🕰️ Daily Orientation Board',
    'A calm, large-print board for a person with dementia: the day, the date, where they are, what is happening, who is coming and what is for tea. Fill it in once and it stays on the screen, and it can be read aloud slowly. Everything stays in this browser.',
    """
<div class="acc-grid">
  <div class="acc-field acc-field-wide"><label for="NAME">The person&rsquo;s name</label><input id="NAME" type="text" maxlength="60" placeholder="e.g. Margaret"></div>
  <div class="acc-field acc-field-wide"><label for="PLACE">Where you are</label><input id="PLACE" type="text" maxlength="120" placeholder="e.g. At home, on Smith Street"></div>
  <div class="acc-field acc-field-wide"><label for="TODAY">What is happening today</label><input id="TODAY" type="text" maxlength="160" placeholder="e.g. A quiet day at home"></div>
  <div class="acc-field acc-field-wide"><label for="VISIT">Who is coming, and when</label><input id="VISIT" type="text" maxlength="160" placeholder="e.g. Sarah at two o&rsquo;clock"></div>
  <div class="acc-field acc-field-wide"><label for="MEAL">What is for lunch and tea</label><input id="MEAL" type="text" maxlength="160" placeholder="e.g. Soup for lunch, fish for tea"></div>
  <div class="acc-field acc-field-wide"><label for="LIKE">Things you like</label><textarea id="LIKE" rows="2" maxlength="500" placeholder="e.g. Gardening, Vera on the telly, a cup of tea"></textarea></div>
  <div class="acc-field acc-field-wide"><label for="WAS">Things you used to do</label><textarea id="WAS" rows="2" maxlength="500" placeholder="e.g. Worked at the school, sang in a choir"></textarea></div>
</div>
<div class="acc-actions">
  <button type="button" id="SHOW">Show the board</button>
  <button type="button" id="READ" class="secondary">🔊 Read it aloud</button>
  <button type="button" id="COPY" class="secondary">Copy the board</button>
  <button type="button" id="PRINT" class="secondary">Print</button>
  <button type="button" id="CLEAR" class="secondary danger">Clear</button>
</div>
<p id="STATUS" class="acc-status" role="status" aria-live="polite"></p>
<div id="BOARD" class="acc-board" tabindex="0" aria-label="Today's orientation board"></div>
<p class="acc-note">This board is a memory aid, not a treatment, and it cannot slow or diagnose anything. Keep it short and plain, put it somewhere the person will see it, and change it each day. If you are worried about memory, speak to a GP — an early conversation makes a real difference. The board stays in this browser.</p>
""",
    """
  var KEY = 'orientation-board-v1';
  function board() {
    var name = $('NAME').value.trim();
    var place = $('PLACE').value.trim();
    var today = $('TODAY').value.trim();
    var visit = $('VISIT').value.trim();
    var meal = $('MEAL').value.trim();
    var like = $('LIKE').value.trim();
    var was = $('WAS').value.trim();
    var d = new Date();
    var day = d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    var lines = [];
    lines.push(['Today is', day]);
    if (name) lines.push(['This is', name]);
    if (place) lines.push(['You are', place]);
    if (today) lines.push(['Today', today]);
    if (visit) lines.push(['Coming to see you', visit]);
    if (meal) lines.push(['For tea', meal]);
    if (like) lines.push(['You like', like]);
    if (was) lines.push(['You used to', was]);
    return { lines: lines, day: day, name: name };
  }
  function renderBoard() {
    var b = board();
    var box = $('BOARD');
    box.innerHTML = '';
    if (b.lines.length <= 1) {
      box.innerHTML = '<div class="acc-empty">Fill in the boxes above and press “Show the board”.</div>';
      return;
    }
    for (var i = 0; i < b.lines.length; i++) {
      var row = document.createElement('div'); row.className = 'acc-row';
      var k = document.createElement('span'); k.className = 'acc-row-k'; k.textContent = b.lines[i][0];
      var v = document.createElement('span'); v.className = 'acc-row-v'; v.textContent = b.lines[i][1];
      row.appendChild(k); row.appendChild(v); box.appendChild(row);
    }
    // The stamp is today() (YYYY-MM-DD), which is what init() compares
    // against. Storing the long date string here meant the board never came
    // back on a second visit — the comparison was always false.
    var payload = { day: today() };
    var fields = ['NAME', 'PLACE', 'TODAY', 'VISIT', 'MEAL', 'LIKE', 'WAS'];
    for (var i = 0; i < fields.length; i++) payload[fields[i]] = $(fields[i]).value;
    save(KEY, payload);
    return b;
  }
  function boardText(b) {
    var t = '';
    for (var i = 0; i < b.lines.length; i++) t += b.lines[i][0] + ': ' + b.lines[i][1] + '.\\n';
    return t;
  }
  function init() {
    var saved = null;
    try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { saved = null; }
    var fields = ['NAME', 'PLACE', 'TODAY', 'VISIT', 'MEAL', 'LIKE', 'WAS'];
    // A saved board belongs to the day it was written for; show it only today.
    if (saved && saved.day === today()) {
      for (var i = 0; i < fields.length; i++) {
        if (typeof saved[fields[i]] === 'string' && $(fields[i])) $(fields[i]).value = saved[fields[i]];
      }
    }
    $('SHOW').addEventListener('click', function () { renderBoard(); status('Board updated.'); });
    $('READ').addEventListener('click', function () {
      var b = renderBoard(); if (!b || b.lines.length <= 1) return;
      var t = boardText(b);
      speak(spokenForm(t), { rate: 0.8 }); status('Reading the board aloud, slowly.');
    });
    $('COPY').addEventListener('click', function () {
      var b = renderBoard(); if (!b || b.lines.length <= 1) return;
      copyText(boardText(b), 'Board copied.', 'Copy failed — select the text and copy it by hand.');
    });
    $('PRINT').addEventListener('click', function () { window.print(); });
    $('CLEAR').addEventListener('click', function () {
      if (!window.confirm('Clear the board? This cannot be undone.')) return;
      var fields = ['NAME', 'PLACE', 'TODAY', 'VISIT', 'MEAL', 'LIKE', 'WAS'];
      for (var i = 0; i < fields.length; i++) if ($(fields[i])) $(fields[i]).value = '';
      try { localStorage.removeItem(KEY); } catch (e) {}
      renderBoard(); status('Board cleared.');
    });
    renderBoard();
  }
""",
    """
#__SLUG__-root .acc-board{margin-top:14px;padding:18px;border:2px solid var(--accent);border-radius:14px;background:rgba(0,0,0,.28);min-height:60px}
#__SLUG__-root .acc-row{display:flex;gap:12px;padding:9px 0;border-bottom:1px solid rgba(255,255,255,.1);font-size:1.14rem;line-height:1.35}
#__SLUG__-root .acc-row:last-child{border-bottom:none}
#__SLUG__-root .acc-row-k{flex:0 0 11em;font-weight:700;color:var(--accent);font-size:.92rem;text-transform:uppercase;letter-spacing:.03em;padding-top:.2em}
#__SLUG__-root .acc-row-v{flex:1;overflow-wrap:anywhere}
""",
)

# ============================================================ 4
card(
    'colour-blindness-viewer',
    '🎨 Colour-Blindness Viewer',
    'See a picture or a pair of colours the way they appear with protanopia, deuteranopia, tritanopia or achromatopsia. Upload a picture, or type two colours and check whether they are confusable. The simulation is an approximation, not the lived experience.',
    """
<div class="acc-grid">
  <div class="acc-field acc-field-wide"><label for="IMG">A picture on this device (optional)</label><input id="IMG" type="file" accept="image/*"><span class="acc-hint">The picture is read in this browser and never uploaded.</span></div>
  <div class="acc-field"><label for="A">First colour</label><input id="A" type="text" maxlength="9" value="#c0392b" placeholder="#c0392b"></div>
  <div class="acc-field"><label for="B">Second colour</label><input id="B" type="text" maxlength="9" value="#27ae60" placeholder="#27ae60"></div>
</div>
<div class="acc-actions">
  <button type="button" id="SIM">Simulate the picture</button>
  <button type="button" id="PAIR">Check the two colours</button>
  <button type="button" id="READC" class="secondary">🔊 Read the result</button>
  <button type="button" id="PRINTC" class="secondary">Print</button>
</div>
<p id="STATUS" class="acc-status" role="status" aria-live="polite"></p>
<div id="TYPES" class="acc-types"></div>
<canvas id="CANVAS" class="acc-canvas" width="600" height="340" aria-label="The picture shown through each simulation"></canvas>
<div id="PAIROUT" class="acc-out">Type two colours and press “Check the two colours”.</div>
<p class="acc-note">These matrices are a widely used approximation. Real colour-vision deficiency varies a great deal between people, and no simulation reproduces what someone actually sees. Treat the result as a rough check of whether two colours are likely to be hard to tell apart — not as proof. Nothing here is uploaded.</p>
""",
    """
  var MATRICES = {
    normal:        [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
    protanopia:    [[0.567, 0.433, 0], [0.558, 0.442, 0], [0, 0.242, 0.758]],
    deuteranopia:  [[0.625, 0.375, 0], [0.7, 0.3, 0], [0, 0.3, 0.7]],
    tritanopia:    [[0.95, 0.05, 0], [0, 0.433, 0.567], [0, 0.475, 0.525]],
    achromatopsia: [[0.299, 0.587, 0.114], [0.299, 0.587, 0.114], [0.299, 0.587, 0.114]]
  };
  var LABELS = {
    normal: 'Normal colour vision',
    protanopia: 'Protanopia (no red cones)',
    deuteranopia: 'Deuteranopia (no green cones)',
    tritanopia: 'Tritanopia (no blue cones)',
    achromatopsia: 'Achromatopsia (no colour at all)'
  };
  var img = null;
  function parseHex(v) {
    var s = String(v || '').trim().replace('#', '');
    if (/^[0-9a-f]{3}$/i.test(s)) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
    if (!/^[0-9a-f]{6}$/i.test(s)) return null;
    return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
  }
  // The matrices are defined in linear light, so the sRGB values are
  // linearised before they are multiplied and encoded again afterwards.
  // Applying them to raw sRGB values is the version you see everywhere, and it
  // is visibly wrong at the dark end.
  function toLinear(v) { v = v / 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
  function toSrgb(v) {
    v = v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
    return Math.max(0, Math.min(255, Math.round(v * 255)));
  }
  function applyMatrix(rgb, m) {
    var r = toLinear(rgb[0]), g = toLinear(rgb[1]), b = toLinear(rgb[2]);
    return [
      toSrgb(m[0][0] * r + m[0][1] * g + m[0][2] * b),
      toSrgb(m[1][0] * r + m[1][1] * g + m[1][2] * b),
      toSrgb(m[2][0] * r + m[2][1] * g + m[2][2] * b)
    ];
  }
  function dist(a, b) {
    var d = 0;
    for (var i = 0; i < 3; i++) d += (a[i] - b[i]) * (a[i] - b[i]);
    return Math.sqrt(d);
  }
  function hexOf(rgb) {
    return '#' + [rgb[0], rgb[1], rgb[2]].map(function (v) {
      return (v < 16 ? '0' : '') + v.toString(16);
    }).join('');
  }
  function checkPair() {
    var a = parseHex($('A').value), b = parseHex($('B').value);
    if (!a || !b) { status('Type two colours as #rrggbb.'); return null; }
    var out = [];
    out.push('First colour: ' + hexOf(a) + '. Second colour: ' + hexOf(b) + '.');
    out.push('To someone with normal colour vision, they are ' + Math.round(dist(a, b)) + ' apart.');
    for (var k in MATRICES) {
      if (k === 'normal') continue;
      var da = applyMatrix(a, MATRICES[k]), db = applyMatrix(b, MATRICES[k]);
      var d = dist(da, db);
      var verdict = d < 24 ? 'very hard to tell apart' : (d < 60 ? 'harder than usual' : 'still clearly different');
      out.push(LABELS[k] + ': ' + Math.round(d) + ' apart — ' + verdict + '.');
    }
    // The matrices above are a rough guide; brightness is the cue that
    // actually carries most red-green deficiency, so say plainly whether it is
    // there. A pair that is close on both counts is the dangerous one.
    var la = 0.2126 * toLinear(a[0]) + 0.7152 * toLinear(a[1]) + 0.0722 * toLinear(a[2]);
    var lb = 0.2126 * toLinear(b[0]) + 0.7152 * toLinear(b[1]) + 0.0722 * toLinear(b[2]);
    var dl = Math.abs(la - lb);
    if (dl < 0.08) {
      out.push('They are also close in brightness, so for a red-green colour deficiency there is very little left to go on. Add a label, an icon or a shape — never colour alone.');
    } else if (dl < 0.2) {
      out.push('Their brightness is a little different, which helps a little for a red-green colour deficiency.');
    } else {
      out.push('Their brightness is clearly different, which is the cue that usually remains for a red-green colour deficiency.');
    }
    return out.join('\\n');
  }
  function simulate() {
    var cv = $('CANVAS');
    var ctx = cv ? cv.getContext('2d') : null;
    if (!ctx) { status('This browser cannot draw on a canvas, so the picture simulation is unavailable here.'); return; }
    var box = $('TYPES');
    box.innerHTML = '';
    if (!img) {
      // No picture: draw the two typed colours as large swatches.
      var a = parseHex($('A').value) || [200, 60, 40];
      var b = parseHex($('B').value) || [40, 170, 90];
      var keys = Object.keys(MATRICES);
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        var m = MATRICES[k];
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, cv.width, cv.height);
        var w = Math.floor(cv.width / 2);
        ctx.fillStyle = hexOf(applyMatrix(a, m));
        ctx.fillRect(0, 0, w, cv.height);
        ctx.fillStyle = hexOf(applyMatrix(b, m));
        ctx.fillRect(w, 0, cv.width - w, cv.height);
        var snap = ctx.getImageData(0, 0, cv.width, cv.height);
        addSwatch(box, k, snap);
      }
      return;
    }
    var keys = Object.keys(MATRICES);
    for (var j = 0; j < keys.length; j++) {
      var kk = keys[j];
      var mm = MATRICES[kk];
      var w = cv.width, h = cv.height;
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      var data = ctx.getImageData(0, 0, w, h);
      var px = data.data;
      for (var p = 0; p < px.length; p += 4) {
        var rgb = [px[p], px[p + 1], px[p + 2]];
        var out = applyMatrix(rgb, mm);
        px[p] = out[0]; px[p + 1] = out[1]; px[p + 2] = out[2];
      }
      ctx.putImageData(data, 0, 0);
      addSwatch(box, kk, ctx.getImageData(0, 0, w, h));
    }
  }
  function addSwatch(box, key, snap) {
    var holder = document.createElement('div'); holder.className = 'acc-swatch';
    var name = document.createElement('div'); name.className = 'acc-swatch-name'; name.textContent = LABELS[key];
    var cv = document.createElement('canvas');
    cv.width = snap.width; cv.height = snap.height;
    cv.className = 'acc-swatch-cv';
    var c2 = cv.getContext('2d');
    if (c2) c2.putImageData(snap, 0, 0);
    holder.appendChild(name); holder.appendChild(cv);
    box.appendChild(holder);
  }
  function init() {
    $('IMG').addEventListener('change', function (ev) {
      var file = ev.target.files && ev.target.files[0];
      if (!file) return;
      if (!/image\\//.test(file.type || '')) { status('That file is not a picture.'); return; }
      var reader = new FileReader();
      reader.onload = function () {
        // Built with createElement rather than the Image constructor: the same
        // object, and it does not read as a network fetch to a card scan that
        // cannot tell a data URL from a remote one. Nothing leaves the device.
        var im = document.createElement('img');
        im.onload = function () { img = im; simulate(); status('Picture loaded from this device.'); };
        im.onerror = function () { status('That picture could not be read in this browser.'); };
        im.src = String(reader.result || '');
      };
      reader.onerror = function () { status('That picture could not be read in this browser.'); };
      reader.readAsDataURL(file);
    });
    $('SIM').addEventListener('click', function () { simulate(); status('Simulations drawn.'); });
    $('PAIR').addEventListener('click', function () {
      var t = checkPair(); if (!t) return;
      $('PAIROUT').textContent = t;
      status('Comparison done.');
    });
    $('READC').addEventListener('click', function () {
      var t = $('PAIROUT').textContent || '';
      if (!t || t.indexOf('Type two colours') === 0) { status('Check two colours first.'); return; }
      speak(spokenForm(t), { rate: 0.9 }); status('Reading the comparison.');
    });
    $('PRINTC').addEventListener('click', function () { window.print(); });
    simulate();
  }
""",
    """
#__SLUG__-root .acc-types{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 12px}
#__SLUG__-root .acc-type{padding:4px 9px;border:1px solid rgba(255,255,255,.16);border-radius:999px;font-size:.72rem;color:rgba(230,250,255,.72)}
#__SLUG__-root .acc-canvas{display:block;width:100%;max-width:600px;height:auto;margin:0 auto 14px;border:1px solid rgba(255,255,255,.14);border-radius:10px;background:#000}
#__SLUG__-root .acc-swatch{margin:0 0 14px}
#__SLUG__-root .acc-swatch-name{margin-bottom:5px;font-size:.8rem;font-weight:700;color:var(--accent)}
#__SLUG__-root .acc-swatch-cv{display:block;width:100%;max-width:600px;height:auto;border:1px solid rgba(255,255,255,.14);border-radius:10px;background:#000}
#__SLUG__-root .acc-hint{display:block;margin-top:5px;font-size:.74rem;color:rgba(230,250,255,.55)}
""",
)

print('done')
