/* voice.js — the site's voice system. Four engines; ours is the default.
 * Nothing is read aloud until a button is pressed.
 *
 *   VoiceSystem.speak(text, {lang, rate, pitch, volume, onboundary, onend})
 *   VoiceSystem.stop() / .pause() / .resume()
 *   VoiceSystem.open() / .close()          — the panel
 *   VoiceSystem.voices(provider)           — Promise of the usable voice list
 *   VoiceSystem.provider                   — 'device' | 'local' | 'elevenlabs' | 'cartesia'
 *   VoiceSystem.util                       — the pure text/voice helpers (tested)
 *
 * Why it exists in this shape: the site is static, and its first promise is that
 * a tool runs in the browser. So the engine has four providers and the default
 * one never touches the network:
 *
 *   device     the platform's own speechSynthesis voices. On Windows these are
 *              Azure Neural, on Apple platforms the Enhanced/Neural/Siri voices,
 *              on Chrome the Google voices (those need a connection; the rest
 *              do not). Ranked so the most natural voice for the language wins.
 *   elevenlabs ElevenLabs Flash v2.5 — the most realistic widely available
 *              neural voice. Opt-in, needs the visitor's own API key.
 *   cartesia   Cartesia Sonic. Opt-in, needs the visitor's own API key.
 *   local      our own voice: a neural model hosted on this origin and run on
 *              the device — the public-domain Piper voice en_US-joe-medium,
 *              with an MIT phonemizer. No key, no fee, no third party; cached
 *              on the device so it works offline. Ships for real (see
 *              voice-model/); if the manifest were absent the provider would be
 *              inert and the site would fall back to device voices.
 *
 * The whole local stack is about 31 MB (16.6 MB of weights, 10.6 MB of runtime,
 * 3.7 MB of dictionary) and runs slower than real time on the single-threaded
 * WASM a static host can offer — multi-threaded WASM needs cross-origin
 * isolation, which GitHub Pages cannot send. So the heavy path is never on the
 * first screen: the cloud providers are offered and off, and `local` downloads
 * its weights only when a visitor chooses it (then keeps them in Cache Storage).
 * The panel says what it will download before it downloads it, and it also says
 * what each engine can do — our model has one fixed voice character, so pitch
 * is not adjustable there even though the slider is present.
 *
 * A key entered here is written to this browser's localStorage and sent only to
 * the provider the visitor chose. It is never written to the repo, a log or an
 * analytics call. Nothing is read aloud until a button is pressed.
 *
 * Loaded on demand by voice-boot.js; see that file for the always-present shim
 * the cards call. This file is never parser-blocking and never on a card.
 */
(function () {
  'use strict';

  if (window.VoiceSystem && window.VoiceSystem.__voiceEngine) return;

  var VERSION = '1.0.0';
  var STORE = 'vs-settings-v1';
  var ENGINE_URL_DEFAULT = '/voice.js';
  var SEGMENT_MAX = 220;          // characters per spoken chunk
  var PAUSE_SCALE = 1;            // reserved for future per-persona pause tuning

  var VS = { version: VERSION, __voiceEngine: true };

  /* ------------------------------------------------------------------ *
   *  State
   * ------------------------------------------------------------------ */

  var DEFAULTS = {
    provider: 'local',
    deviceVoice: '',              // '' = pick the best for the language
    cloudVoice: { elevenlabs: '', cartesia: '' },
    persona: 'natural',
    rate: 1,
    pitch: 1,
    volume: 1,
    lang: '',
    autoRead: false,              // hard off: nothing is ever read unasked
    cloudKeys: { elevenlabs: '', cartesia: '' },
    cloudMeta: { elevenlabs: '', cartesia: '' },
    cloudVoices: { elevenlabs: [], cartesia: [] }
  };

  var state = shallowClone(DEFAULTS);
  var voices = { device: [], elevenlabs: [], cartesia: [], local: [] };
  var voicesReady = { device: false, elevenlabs: false, cartesia: false };

  var queue = [];
  var qIndex = 0;
  var playing = false;
  var paused = false;
  var cancelled = false;
  var audioEl = null;
  var audioUrl = null;
  var prefetch = { index: -1, url: null, provider: '' };
  var synth = (typeof speechSynthesis !== 'undefined') ? speechSynthesis : null;
  var Utterance = (typeof SpeechSynthesisUtterance !== 'undefined') ? SpeechSynthesisUtterance : null;

  var listeners = {};
  var panel = null;
  var fab = null;
  var panelOpen = false;

  function shallowClone(o) {
    var out = {};
    for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) out[k] = o[k];
    return out;
  }

  function clamp(v, lo, hi) {
    v = Number(v);
    if (!isFinite(v)) return lo;
    return v < lo ? lo : v > hi ? hi : v;
  }

  /* ------------------------------------------------------------------ *
   *  Settings
   * ------------------------------------------------------------------ */

  function loadSettings() {
    var raw = null;
    try { raw = localStorage.getItem(STORE); } catch (e) { return; }
    if (!raw) return;
    var data;
    try { data = JSON.parse(raw); } catch (e) { return; }
    if (!data || typeof data !== 'object') return;
    for (var k in DEFAULTS) {
      if (!Object.prototype.hasOwnProperty.call(data, k)) continue;
      var v = data[k];
      if (k === 'cloudKeys' || k === 'cloudVoice') {
        if (v && typeof v === 'object') {
          for (var p in DEFAULTS[k]) {
            if (typeof v[p] === 'string') state[k][p] = v[p];
          }
        }
      } else if (k === 'cloudVoices') {
        if (v && typeof v === 'object') {
          for (var q in DEFAULTS[k]) {
            if (Array.isArray(v[q])) state[k][q] = v[q].slice(0, 200);
          }
        }
      } else if (k === 'cloudMeta') {
        if (v && typeof v === 'object') state[k] = shallowClone(v);
      } else if (typeof v === typeof DEFAULTS[k]) {
        state[k] = v;
      }
    }
    state.provider = (state.provider === 'elevenlabs' || state.provider === 'cartesia' || state.provider === 'local') ? state.provider : 'device';
    state.rate = clamp(state.rate, 0.5, 2.5);
    state.pitch = clamp(state.pitch, 0.5, 2);
    state.volume = clamp(state.volume, 0, 1);
    state.autoRead = false;       // never restored as true: the default is off
  }

  function saveSettings() {
    try { localStorage.setItem(STORE, JSON.stringify(state)); } catch (e) { /* private mode */ }
  }

  /* ------------------------------------------------------------------ *
   *  Pure helpers (exposed as VoiceSystem.util, covered by the tests)
   * ------------------------------------------------------------------ */

  var ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine',
    'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen',
    'eighteen', 'nineteen'];
  var TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  var SCALES = [[1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million'], [1e3, 'thousand']];

  function three(n) {
    var s = '';
    if (n >= 100) {
      s += ONES[Math.floor(n / 100)] + ' hundred';
      n %= 100;
      if (n) s += ' and ';
    }
    if (n >= 20) {
      s += TENS[Math.floor(n / 10)];
      if (n % 10) s += '-' + ONES[n % 10];
    } else if (n > 0) {
      s += ONES[n];
    }
    return s;
  }

  function intToWords(n) {
    n = Math.floor(Math.abs(n));
    if (n === 0) return 'zero';
    var s = '';
    for (var i = 0; i < SCALES.length; i++) {
      if (n >= SCALES[i][0]) {
        s += intToWords(Math.floor(n / SCALES[i][0])) + ' ' + SCALES[i][1] + ' ';
        n %= SCALES[i][0];
      }
    }
    if (n) s += three(n);
    return s.trim();
  }

  var ORD = { one: 'first', two: 'second', three: 'third', four: 'fourth', five: 'fifth',
    six: 'sixth', seven: 'seventh', eight: 'eighth', nine: 'ninth', ten: 'tenth',
    eleven: 'eleventh', twelve: 'twelfth', thirteen: 'thirteenth', fourteen: 'fourteenth',
    fifteen: 'fifteenth', sixteen: 'sixteenth', seventeen: 'seventeenth',
    eighteen: 'eighteenth', nineteen: 'nineteenth' };
  var ORD_TENS = { twenty: 'twentieth', thirty: 'thirtieth', forty: 'fortieth',
    fifty: 'fiftieth', sixty: 'sixtieth', seventy: 'seventieth', eighty: 'eightieth',
    ninety: 'ninetieth' };
  var ORD_SCALE = { hundred: 'hundredth', thousand: 'thousandth', million: 'millionth',
    billion: 'billionth', trillion: 'trillionth' };

  /* "23" -> "twenty-third", "100" -> "one hundredth", "2026" -> "two thousand and twenty-sixth" */
  function ordinalWords(m) {
    var n = parseInt(m, 10);
    if (!isFinite(n)) return String(m);
    var w = intToWords(n);
    var i = w.lastIndexOf(' ');
    var stem = i >= 0 ? w.slice(0, i + 1) : '';
    var last = i >= 0 ? w.slice(i + 1) : w;
    var ord;
    if (last.indexOf('-') >= 0) {
      var p = last.split('-');
      ord = p[0] + '-' + (ORD[p[1]] || p[1] + 'th');
    } else if (ORD[last]) {
      ord = ORD[last];
    } else if (ORD_TENS[last]) {
      ord = ORD_TENS[last];
    } else if (ORD_SCALE[last]) {
      ord = ORD_SCALE[last];
    } else {
      ord = last + 'th';
    }
    return stem + ord;
  }

  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
    'August', 'September', 'October', 'November', 'December'];

  // A trailing (?=\s|$|[,;:.)]) keeps a unit from matching inside a word: "m"
  // must not become "metres" in "me", and "Dec" must not become "December" in
  // "December". Units are handled with a number before them; these are the
  // standalone spellings.
  var ABBREVIATIONS = [
    [/\bMr\.?(?=\s|$|[,;:.)])/g, 'Mister'], [/\bMrs\.?(?=\s|$|[,;:.)])/g, 'Missus'],
    [/\bMs\.?(?=\s|$|[,;:.)])/g, 'Miss'], [/\bDr\.?(?=\s|$|[,;:.)])/g, 'Doctor'],
    [/\bProf\.?(?=\s|$|[,;:.)])/g, 'Professor'], [/\bSt\.?(?=\s|$|[,;:.)])/g, 'Saint'],
    [/\bJr\.?(?=\s|$|[,;:.)])/g, 'Junior'], [/\bSr\.?(?=\s|$|[,;:.)])/g, 'Senior'],
    [/\bEsq\.?(?=\s|$|[,;:.)])/g, 'Esquire'], [/\bvs\.?(?=\s|$|[,;:.)])/g, 'versus'],
    [/\betc\.?(?=\s|$|[,;:.)])/g, 'et cetera'], [/\bapprox\.?(?=\s|$|[,;:.)])/g, 'approximately'],
    [/\bNo\.?(?=\s*\d)/g, 'number'], [/\bFig\.?(?=\s|$|[,;:.)])/g, 'figure'],
    [/\bInc\.?(?=\s|$|[,;:.)])/g, 'Incorporated'], [/\bLtd\.?(?=\s|$|[,;:.)])/g, 'Limited'],
    [/\bCo\.?(?=\s|$|[,;:.)])/g, 'Company'], [/\bDept\.?(?=\s|$|[,;:.)])/g, 'Department'],
    [/\bUniv\.?(?=\s|$|[,;:.)])/g, 'University'], [/\bAve\.?(?=\s|$|[,;:.)])/g, 'Avenue'],
    [/\bRd\.?(?=\s|$|[,;:.)])/g, 'Road'], [/\bBlvd\.?(?=\s|$|[,;:.)])/g, 'Boulevard'],
    [/\bApt\.?(?=\s|$|[,;:.)])/g, 'Apartment'], [/\bSq\.?(?=\s|$|[,;:.)])/g, 'Square'],
    [/\bJan\.?(?=\s|$|[,;:.)])/g, 'January'], [/\bFeb\.?(?=\s|$|[,;:.)])/g, 'February'],
    [/\bMar\.?(?=\s|$|[,;:.)])/g, 'March'], [/\bApr\.?(?=\s|$|[,;:.)])/g, 'April'],
    [/\bJun\.?(?=\s|$|[,;:.)])/g, 'June'], [/\bJul\.?(?=\s|$|[,;:.)])/g, 'July'],
    [/\bAug\.?(?=\s|$|[,;:.)])/g, 'August'], [/\bSep\.?(?=\s|$|[,;:.)])/g, 'September'],
    [/\bSept\.?(?=\s|$|[,;:.)])/g, 'September'], [/\bOct\.?(?=\s|$|[,;:.)])/g, 'October'],
    [/\bNov\.?(?=\s|$|[,;:.)])/g, 'November'], [/\bDec\.?(?=\s|$|[,;:.)])/g, 'December'],
    [/\bkph(?=\s|$|[,;:.)])/g, ' kilometres per hour'],
    [/\mph(?=\s|$|[,;:.)])/g, ' miles per hour'],
    [/\bcm²(?=\s|$|[,;:.)])/g, ' square centimetres'],
    [/\bm²(?=\s|$|[,;:.)])/g, ' square metres'],
    [/\b°C(?=\s|$|[,;:.)])/g, ' degrees Celsius'],
    [/\b°F(?=\s|$|[,;:.)])/g, ' degrees Fahrenheit']
  ];

  // Number + unit: "2.5kg" -> "two point five kilograms", "50%" -> "fifty percent".
  var UNITS = {
    kg: 'kilograms', g: 'grams', mg: 'milligrams', km: 'kilometres', m: 'metres',
    cm: 'centimetres', mm: 'millimetres', ml: 'millilitres', l: 'litres',
    kph: 'kilometres per hour', mph: 'miles per hour', percent: 'percent'
  };
  var UNIT_KEYS = Object.keys(UNITS).sort(function (a, b) { return b.length - a.length; });
  var UNIT_RE = new RegExp('(\\d+(?:\\.\\d+)?)\\s*(' + UNIT_KEYS.join('|') + ')(?=\\s|$|[,;:.)])', 'gi');

  function normaliseText(text) {
    if (text == null) return '';
    var t = String(text);

    // A page's textContent carries the entities as typed; undo the common ones.
    t = t.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ');

    // Markdown: links keep their label, images go, emphasis markers go.
    t = t.replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1');
    t = t.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1');
    t = t.replace(/`{1,3}([^`]*)`{1,3}/g, '$1');
    t = t.replace(/^\s{0,3}#{1,6}\s+/gm, '');
    t = t.replace(/(\*\*|__)(.*?)\1/g, '$2');
    t = t.replace(/(\*|_)(.*?)\1/g, '$2');
    t = t.replace(/^\s*>\s?/gm, '');
    t = t.replace(/^\s*[-*+]\s+/gm, '');

    // Emoji and other pictographs: a voice cannot say them.
    t = t.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2190}-\u{21FF}\u{2B00}-\u{2BFF}\u{FE0F}]/gu, ' ');

    // URLs and email addresses.
    t = t.replace(/https?:\/\/[^\s<>"')\]]+/gi, ' link ');
    t = t.replace(/\b[\w.+-]+@[\w-]+\.[\w.-]+\b/g, ' email address ');
    t = t.replace(/\bwww\.[^\s<>"')\]]+/gi, ' link ');

    // Currency before bare numbers.
    t = t.replace(/£\s*(\d[\d,]*(?:\.\d+)?)/g, function (m, n) { return moneyWords(n, 'pounds', 'pence'); });
    t = t.replace(/\$\s*(\d[\d,]*(?:\.\d+)?)/g, function (m, n) { return moneyWords(n, 'dollars', 'cents'); });
    t = t.replace(/€\s*(\d[\d,]*(?:\.\d+)?)/g, function (m, n) { return moneyWords(n, 'euros', 'cents'); });

    // Dates: 23/12/2026, 23-12-2026, 2026-12-23, 23 December 2026, 23rd December.
    t = t.replace(/\b(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})\b/g, function (m, d, mo, y) {
      var dd = parseInt(d, 10), mm = parseInt(mo, 10), yy = parseInt(y, 10);
      if (mm < 1 || mm > 12 || dd < 1 || dd > 31) return m;
      return 'the ' + ordinalWords(String(dd)) + ' of ' + MONTHS[mm - 1] + ' ' + yearWords(yy);
    });
    t = t.replace(/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/g, function (m, y, mo, d) {
      var dd = parseInt(d, 10), mm = parseInt(mo, 10), yy = parseInt(y, 10);
      if (mm < 1 || mm > 12 || dd < 1 || dd > 31) return m;
      return 'the ' + ordinalWords(String(dd)) + ' of ' + MONTHS[mm - 1] + ' ' + yearWords(yy);
    });
    t = t.replace(/\b(\d{1,2})(?:st|nd|rd|th)\s+(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{4})\b/gi,
      function (m, d, mo, y) { return 'the ' + ordinalWords(d) + ' of ' + mo + ' ' + y; });

    // Times: 14:30, 2:30pm, 14.30.
    t = t.replace(/\b([01]?\d|2[0-3]):([0-5]\d)\s*(am|pm)?\b/gi, function (m, h, min, ap) {
      var hh = parseInt(h, 10), mm = parseInt(min, 10);
      var out = intToWords(hh);
      if (mm === 0) out += ap ? ' ' + ap.toLowerCase() : " o'clock";
      else if (mm === 15) out += ' fifteen';
      else if (mm === 30) out += ' thirty';
      else if (mm === 45) out += ' forty-five';
      else out += ' ' + intToWords(mm);
      if (ap) out += ' ' + ap.toLowerCase();
      return out;
    });

    // Ordinals: 3rd, 21st, 12th.
    t = t.replace(/\b(\d+)(st|nd|rd|th)\b/gi, function (m, n) { return ordinalWords(n); });

    // Decimals and negatives before integers.
    t = t.replace(/(?<![\w.])-?(\d+)\.(\d+)(?![\w.])/g, function (m, a, b) {
      return (m.charAt(0) === '-' ? 'minus ' : '') + intToWords(parseInt(a, 10)) + ' point ' +
        b.split('').map(function (d) { return ONES[parseInt(d, 10)]; }).join(' ');
    });

    // Phone numbers and other long digit runs: read digit by digit, the way a
    // person would say them. A run with no separator has to be genuinely long,
    // or "1000000" would be read as a telephone number.
    t = t.replace(/\b(\d[\d\s-]{5,}\d)\b/g, function (m) {
      var digits = m.replace(/\D/g, '');
      if (!/[\s-]/.test(m) && digits.length < 10) return m;
      return digits.split('').map(function (d) { return ONES[parseInt(d, 10)]; }).join(' ');
    });

    // Negative numbers: "minus four", but not the dash in "10-12".
    t = t.replace(/(?<![\w.])-(\d+(?:\.\d+)?)(?![\w.])/g, function (m, n) {
      return 'minus ' + (/^\d+$/.test(n) ? intToWords(parseInt(n, 10)) : n.replace('.', ' point '));
    });

    // Number + unit, so "2.5kg" is not read as "two point five kay-gee".
    t = t.replace(UNIT_RE, function (m, num, unit) {
      var words = /^\d+$/.test(num) ? intToWords(parseInt(num, 10)) : num.replace('.', ' point ');
      return words + ' ' + UNITS[unit.toLowerCase()];
    });
    t = t.replace(/(\d+(?:\.\d+)?)\s?%/g, function (m, num) {
      var words = /^\d+$/.test(num) ? intToWords(parseInt(num, 10)) : num.replace('.', ' point ');
      return words + ' percent';
    });

    // Bare integers (grouped digits already carry commas).
    t = t.replace(/\b(\d[\d,]*)\b/g, function (m) {
      var n = parseInt(m.replace(/,/g, ''), 10);
      if (!isFinite(n) || Math.abs(n) > 999999999999) return m;
      return intToWords(n);
    });

    // Abbreviations last, so the expansions above are not re-matched.
    for (var i = 0; i < ABBREVIATIONS.length; i++) {
      t = t.replace(ABBREVIATIONS[i][0], ABBREVIATIONS[i][1]);
    }

    // Symbols a voice stumbles on.
    t = t.replace(/&/g, ' and ');
    t = t.replace(/@/g, ' at ');
    t = t.replace(/#/g, ' number ');
    t = t.replace(/\+/g, ' plus ');
    t = t.replace(/=/g, ' equals ');
    t = t.replace(/\*/g, ' ');
    t = t.replace(/\.{3,}/g, ', ');
    t = t.replace(/[–—]/g, ', ');
    t = t.replace(/\s+([.,;:!?])/g, '$1');
    t = t.replace(/\s{2,}/g, ' ');
    t = t.replace(/\n{3,}/g, '\n\n');
    return t.trim();
  }

  function moneyWords(n, major, minor) {
    var parts = String(n).split('.');
    var whole = parseInt(parts[0].replace(/,/g, ''), 10) || 0;
    var frac = parts[1] ? parseInt((parts[1] + '00').slice(0, 2), 10) : 0;
    var out = whole === 0 && frac === 0 ? 'zero ' + major : intToWords(whole) + (whole === 1 ? ' ' + major.replace(/s$/, '') : ' ' + major);
    if (frac) out += (out ? ' and ' : '') + intToWords(frac) + (frac === 1 ? ' ' + minor.replace(/s$/, '') : ' ' + minor);
    return out;
  }

  function yearWords(y) {
    if (y >= 1000 && y <= 9999) {
      var a = Math.floor(y / 100), b = y % 100;
      if (b === 0) return intToWords(a) + ' hundred';
      if (b < 10) return intToWords(a) + ' ' + intToWords(b);
      return intToWords(a) + ' ' + intToWords(b);
    }
    return intToWords(y);
  }

  /* Split into speakable chunks, keeping each chunk's offset in the original
     text so a caller can highlight what is being said. Long sentences are cut
     at a clause boundary, then at a word. */
  function splitSegments(text, maxLen) {
    maxLen = maxLen || SEGMENT_MAX;
    var src = String(text || '');
    if (!src.trim()) return [];
    var out = [];
    var re = /[^.!?\n]+[.!?]*(?:["'”’)\]]*)\s*|\n+/g;
    var m;
    while ((m = re.exec(src)) !== null) {
      var piece = m[0];
      var start = m.index;
      if (!piece.trim()) continue;
      if (piece.length <= maxLen) {
        out.push({ text: piece.trim(), start: start, end: start + piece.length });
        continue;
      }
      // Long: cut at a clause boundary near the limit, else at a word.
      var rest = piece;
      var restStart = start;
      while (rest.length > maxLen) {
        var window = rest.slice(0, maxLen + 1);
        var cut = Math.max(window.lastIndexOf('; '), window.lastIndexOf(', '),
          window.lastIndexOf(' and '), window.lastIndexOf(' but '), window.lastIndexOf(' — '));
        if (cut < Math.floor(maxLen * 0.45)) {
          var sp = rest.lastIndexOf(' ', maxLen);
          cut = sp > 0 ? sp : maxLen;
        }
        var chunk = rest.slice(0, cut).trim();
        if (chunk) out.push({ text: chunk, start: restStart, end: restStart + cut });
        rest = rest.slice(cut).trim();
        restStart += cut;
      }
      if (rest) out.push({ text: rest.trim(), start: restStart, end: restStart + rest.length });
    }
    return out;
  }

  function cleanPageText(root) {
    root = root || document.querySelector('main') || document.querySelector('#tool-root') || document.body;
    if (!root) return '';
    var clone = root.cloneNode(true);
    var drop = 'script,style,noscript,template,nav,footer,form,button,select,textarea,input,label,.tp-nav,.tp-foot,.tp-crumbs,.tp-pn,.tp-rel,.vp-fab,.vp-panel,[aria-hidden="true"]';
    var nodes = clone.querySelectorAll(drop);
    for (var i = 0; i < nodes.length; i++) nodes[i].remove();
    var t = clone.textContent || '';
    t = t.replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n');
    return t.trim();
  }

  var NEURAL_MARK = /neural|enhanced|premium|natural|siri|wavenet|azure|deep ?mind|samantha|daniel|serena|aria|jenny|guy|ryan|michelle|emma|oliver|charlotte|brian|kate|stephanie|ella|joanna|matthew|justin|amy|ivy|joey|kendra|kimberly|dave|marlene|glinda|james|reed|sandy|scott|aria|breeze|thunder|maple|orbit|river|willow|denice|eddie|paul|aaron|nick|erin|salli|kirk|jeff|nancy|craig|roger|danielle|gregory|vmr|gvcl/i;

  function voiceQuality(v) {
    var n = ((v && v.name) || '').toLowerCase();
    if (NEURAL_MARK.test(n)) return 'neural';
    if (/google/.test(n)) return 'cloud';
    return 'standard';
  }

  function langRank(v, lang) {
    var l = (v.lang || '').toLowerCase().replace('_', '-');
    var want = (lang || '').toLowerCase().replace('_', '-');
    if (!want) return 0;
    if (l === want) return 0;
    if (l.slice(0, 2) === want.slice(0, 2)) return 1;
    if (l.indexOf(want) === 0 || want.indexOf(l) === 0) return 1;
    return 2;
  }

  function rankVoices(list, lang) {
    var quality = { neural: 0, cloud: 1, standard: 2 };
    return (list || []).slice().sort(function (a, b) {
      var la = langRank(a, lang), lb = langRank(b, lang);
      if (la !== lb) return la - lb;
      var qa = quality[voiceQuality(a)], qb = quality[voiceQuality(b)];
      if (qa !== qb) return qa - qb;
      if (!!a.localService !== !!b.localService) return a.localService ? -1 : 1;
      return (a.name || '').localeCompare(b.name || '');
    });
  }

  var PERSONAS = {
    natural: { rate: 1.0, pitch: 1.0, volume: 1.0, note: 'As spoken, no adjustment.' },
    calm: { rate: 0.94, pitch: 0.98, volume: 0.95, note: 'Slightly slower, level pitch — for instructions and reassurance.' },
    clear: { rate: 0.9, pitch: 1.04, volume: 1.0, note: 'Slower and a touch higher — for learning and language practice.' },
    warm: { rate: 0.92, pitch: 0.94, volume: 0.95, note: 'Softer and lower — for stories and winding down.' },
    bright: { rate: 1.06, pitch: 1.1, volume: 1.0, note: 'Quicker and lighter — for lists and results.' },
    story: { rate: 0.86, pitch: 1.0, volume: 1.0, note: 'Slow and even — for reading a page or a bedtime story.' }
  };

  function persona(name) {
    return PERSONAS[name] || PERSONAS.natural;
  }

  /* ------------------------------------------------------------------ *
   *  Events
   * ------------------------------------------------------------------ */

  function on(ev, fn) {
    if (typeof fn !== 'function') return function () {};
    (listeners[ev] = listeners[ev] || []).push(fn);
    return function () { off(ev, fn); };
  }
  function off(ev, fn) {
    var a = listeners[ev];
    if (!a) return;
    var i = a.indexOf(fn);
    if (i >= 0) a.splice(i, 1);
  }
  function emit(ev, data) {
    var a = listeners[ev];
    if (!a) return;
    for (var i = 0; i < a.length; i++) {
      try { a[i](data); } catch (e) { /* a listener must not break the voice */ }
    }
  }

  /* ------------------------------------------------------------------ *
   *  Device provider
   * ------------------------------------------------------------------ */

  function deviceVoices() {
    if (!synth) return [];
    var list = synth.getVoices() || [];
    return list.filter(function (v) { return v && v.name && v.lang; });
  }

  function refreshDeviceVoices(cb) {
    if (!synth) { voicesReady.device = true; if (cb) cb([]); return; }
    var list = deviceVoices();
    if (list.length) {
      voices.device = list;
      voicesReady.device = true;
      if (cb) cb(list);
      return;
    }
    var tries = 0;
    var timer = setInterval(function () {
      tries++;
      list = deviceVoices();
      if (list.length || tries > 20) {
        clearInterval(timer);
        voices.device = list;
        voicesReady.device = true;
        if (synth.onvoiceschanged !== undefined && !synth.onvoiceschanged) synth.onvoiceschanged = null;
        if (cb) cb(list);
      }
    }, 100);
    if (synth.onvoiceschanged !== undefined) {
      synth.onvoiceschanged = function () {
        var v = deviceVoices();
        if (v.length) {
          clearInterval(timer);
          voices.device = v;
          voicesReady.device = true;
          if (cb) cb(v);
        }
      };
    }
  }

  function pickDeviceVoice(lang) {
    var want = lang || state.lang || (typeof navigator !== 'undefined' && navigator.language) || 'en-GB';
    var ranked = rankVoices(voices.device.length ? voices.device : deviceVoices(), want);
    if (!ranked.length) return null;
    if (state.deviceVoice) {
      for (var i = 0; i < ranked.length; i++) {
        if (ranked[i].name === state.deviceVoice) return ranked[i];
      }
    }
    // Prefer a British English voice for English unless the visitor chose one.
    if (want.toLowerCase().replace('_', '-').slice(0, 2) === 'en') {
      for (var j = 0; j < ranked.length; j++) {
        if (/en-GB/i.test(ranked[j].lang)) return ranked[j];
      }
    }
    return ranked[0];
  }

  function deviceSpeak(seg, opts) {
    return new Promise(function (resolve) {
      if (!synth || !Utterance) { resolve(); return; }
      var u = new Utterance(seg.text);
      var want = opts.lang || state.lang || (typeof navigator !== 'undefined' && navigator.language) || 'en-GB';
      var list = voices.device.length ? voices.device : deviceVoices();
      var v = null;
      // An explicit choice wins, in either direction: a tool naming a voice or
      // the visitor picking one in the panel.
      var wanted = opts.voice || state.deviceVoice;
      if (wanted && list.length) {
        for (var vi = 0; vi < list.length; vi++) {
          if (list[vi].name === wanted) { v = list[vi]; break; }
        }
      }
      if (!v && list.length) {
        var ranked = rankVoices(list, want);
        // Only take a voice that actually speaks the requested language. If the
        // device has none, leave the voice unset and let the browser choose for
        // that lang — setting a French utterance to an English voice is worse.
        if (langRank(ranked[0], want) < 2) v = ranked[0];
      }
      if (v) { u.voice = v; u.lang = v.lang; }
      else { u.lang = want; }
      var prof = persona(state.persona);
      u.rate = clamp(opts.rate !== undefined ? opts.rate : (state.rate * prof.rate), 0.5, 2.5);
      u.pitch = clamp(opts.pitch !== undefined ? opts.pitch : (state.pitch * prof.pitch), 0.5, 2);
      u.volume = clamp(opts.volume !== undefined ? opts.volume : (state.volume * prof.volume), 0, 1);
      u.onboundary = function (e) {
        if (e && typeof e.charIndex === 'number') {
          emit('boundary', {
            index: qIndex,
            text: seg.text,
            charIndex: e.charIndex,
            charLength: e.charLength || (seg.text.slice(e.charIndex).match(/^\S+/) || [''])[0].length
          });
        }
      };
      u.onend = function () { resolve(); };
      u.onerror = function (e) {
        var err = (e && e.error) || '';
        if (err !== 'interrupted' && err !== 'canceled' && err !== 'synthesis-failed') {
          emit('error', { error: err || 'unknown' });
        }
        resolve();
      };
      synth.speak(u);
    });
  }

  /* ------------------------------------------------------------------ *
   *  Cloud providers
   * ------------------------------------------------------------------ */

  var CLOUD = {
    elevenlabs: {
      name: 'ElevenLabs',
      host: 'https://api.elevenlabs.io',
      needsKey: true,
      voicesPath: '/v1/voices',
      ttsPath: function (voiceId) { return '/v1/text-to-speech/' + encodeURIComponent(voiceId) + '?output_format=mp3_44100_128'; },
      headers: function (key) { return { 'xi-api-key': key, 'Content-Type': 'application/json' }; },
      body: function (voiceId, text, opts) {
        var prof = persona(state.persona);
        return {
          text: text,
          model_id: 'eleven_flash_v2_5',
          voice_settings: {
            stability: 0.5,
            similarity_boost: 0.75,
            style: 0.2 * (prof.pitch - 0.9),
            use_speaker_boost: true
          }
        };
      },
      parseVoices: function (data) {
        var list = Array.isArray(data) ? data : (data && data.voices) || [];
        return list.map(function (v) {
          return {
            id: v.voice_id || v.id,
            name: v.name || (v.voice_id || 'Voice'),
            lang: (v.labels && v.labels.locale) || v.language || 'en',
            category: v.category || '',
            preview: v.preview_url || '',
            localService: false
          };
        }).filter(function (v) { return v.id && v.name; });
      }
    },
    cartesia: {
      name: 'Cartesia',
      host: 'https://api.cartesia.ai',
      needsKey: true,
      voicesPath: '/voices',
      ttsPath: function () { return '/tts/bytes'; },
      headers: function (key) {
        return {
          'Authorization': 'Bearer ' + key,
          'X-API-Key': key,
          'Cartesia-Version': '2026-08-14',
          'Content-Type': 'application/json'
        };
      },
      body: function (voiceId, text, opts) {
        return {
          model_id: 'sonic-3.6',
          transcript: text,
          voice: { id: voiceId },
          output_format: { container: 'mp3', sample_rate: 44100, bit_rate: 128000 },
          language: (opts.lang || state.lang || 'en').slice(0, 2)
        };
      },
      parseVoices: function (data) {
        var list = Array.isArray(data) ? data : (data && (data.voices || data.data)) || [];
        return list.map(function (v) {
          return {
            id: v.id || v.voice_id,
            name: v.name || v.id || 'Voice',
            lang: v.language || (v.languages && v.languages[0]) || 'en',
            category: '',
            preview: '',
            localService: false
          };
        }).filter(function (v) { return v.id && v.name; });
      }
    }
  };

  function fetchJson(url, opts) {
    if (typeof fetch !== 'function') return Promise.reject(new Error('no-fetch'));
    var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 20000) : null;
    return fetch(url, {
      method: (opts && opts.method) || 'GET',
      headers: (opts && opts.headers) || {},
      body: (opts && opts.body) || undefined,
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) {
      if (timer) clearTimeout(timer);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r;
    }).catch(function (e) {
      if (timer) clearTimeout(timer);
      throw e;
    });
  }

  function cloudVoices(provider) {
    var conf = CLOUD[provider];
    var key = state.cloudKeys[provider];
    if (!conf || !key) return Promise.resolve([]);
    if (voices[provider].length && voicesReady[provider]) return Promise.resolve(voices[provider]);
    return fetchJson(conf.host + conf.voicesPath, { headers: conf.headers(key) })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        voices[provider] = conf.parseVoices(data);
        voicesReady[provider] = true;
        state.cloudVoices[provider] = voices[provider].slice(0, 200);
        saveSettings();
        emit('voices', { provider: provider });
        return voices[provider];
      })
      .catch(function (e) {
        emit('error', { provider: provider, error: String(e && e.message || e) });
        return [];
      });
  }

  function cloudTts(provider, voiceId, text, opts) {
    var conf = CLOUD[provider];
    var key = state.cloudKeys[provider];
    if (!conf || !key) return Promise.reject(new Error('no-key'));
    var body = conf.body(voiceId, text, opts);
    return fetchJson(conf.host + conf.ttsPath(voiceId), {
      method: 'POST',
      headers: conf.headers(key),
      body: JSON.stringify(body)
    }).then(function (r) { return r.blob(); });
  }

  /* Volume is the one part of a persona that every provider can honour: the
     device engine sets it on the utterance, but a decoded audio file plays at
     full volume unless someone sets it. Without this the volume slider and the
     persona's volume were silently ignored for both of the other engines. */
  function effectiveVolume(opts) {
    var prof = persona(state.persona);
    var v = (opts && opts.volume !== undefined) ? opts.volume : (state.volume * prof.volume);
    return clamp(v, 0, 1);
  }

  function playAudioUrl(url, volume) {
    return new Promise(function (resolve) {
      if (audioEl) { audioEl.pause(); audioEl = null; }
      var el = new Audio();
      audioEl = el;
      var done = false;
      el.volume = effectiveVolume(volume || {});
      function finish() {
        if (done) return;
        done = true;
        el.removeEventListener('ended', finish);
        el.removeEventListener('error', finish);
        if (audioEl === el) audioEl = null;
        resolve();
      }
      el.addEventListener('ended', finish);
      el.addEventListener('error', finish);
      el.onpause = function () { emit('state', { playing: playing, paused: true }); };
      el.onplay = function () { emit('state', { playing: true, paused: false }); };
      el.src = url;
      el.play().catch(function () { finish(); });
    });
  }

  function cloudSpeak(seg, opts) {
    var provider = state.provider;
    var conf = CLOUD[provider];
    var voiceId = opts.voice || state.cloudVoice[provider] || (voices[provider][0] && voices[provider][0].id);
    if (voiceId && voices[provider].length) {
      for (var vi = 0; vi < voices[provider].length; vi++) {
        if (voices[provider][vi].name === voiceId || voices[provider][vi].id === voiceId) {
          voiceId = voices[provider][vi].id;
          break;
        }
      }
    }
    if (!voiceId) return Promise.reject(new Error('no-voice'));
    return cloudTts(provider, voiceId, seg.text, opts).then(function (blob) {
      var url = URL.createObjectURL(blob);
      if (audioUrl) { try { URL.revokeObjectURL(audioUrl); } catch (e) {} }
      audioUrl = url;
      return playAudioUrl(url, opts).then(function () {
        try { URL.revokeObjectURL(url); } catch (e) {}
        if (audioUrl === url) audioUrl = null;
      });
    });
  }

  /* ------------------------------------------------------------------ *
   *  Artefact + audio helpers (pure: exercised by scripts/tests/)
   * ------------------------------------------------------------------ */

  /* The voice-model manifest is the contract between the training recipe and
     this engine. A malformed one must be named, not guessed at. */
  function validateManifest(m) {
    if (!m || typeof m !== 'object') return 'manifest is not an object';
    if (typeof m.name !== 'string' || !m.name.trim()) return 'manifest.name missing';
    if (typeof m.engine !== 'string' || !m.engine.trim()) return 'manifest.engine missing';
    // Only two graph contracts exist. An unknown one must be named here rather
    // than discovered as a runtime TypeError three layers down.
    if (m.engine !== 'piper' && m.engine !== 'kokoro') return 'manifest.engine must be piper or kokoro';
    if (typeof m.model !== 'string' || m.model.indexOf('/') !== 0) return 'manifest.model must be an absolute same-origin path';
    if (typeof m.ort !== 'string' || m.ort.indexOf('/') !== 0) return 'manifest.ort must be an absolute same-origin path';
    // A path that climbs out of the artefact would read files that are not ours.
    if (typeof m.model === 'string' && /(?:^|\/)\.\.(?:\/|$)/.test(m.model)) return 'manifest.model must not traverse upwards';
    if (typeof m.ort === 'string' && /(?:^|\/)\.\.(?:\/|$)/.test(m.ort)) return 'manifest.ort must not traverse upwards';
    if (typeof m.sampleRate !== 'number' || !(m.sampleRate > 0)) return 'manifest.sampleRate must be a positive number';
    if (m.phonemes !== undefined && (typeof m.phonemes !== 'string' || m.phonemes.indexOf('/') !== 0)) return 'manifest.phonemes must be an absolute same-origin path to the id table';
    if (typeof m.phonemes === 'string' && /(?:^|\/)\.\.(?:\/|$)/.test(m.phonemes)) return 'manifest.phonemes must not traverse upwards';
    // The phonemizer is the one part that is code rather than data: it turns
    // text into the symbol sequence the model was trained on.
    if (m.g2p !== undefined && (typeof m.g2p !== 'string' || m.g2p.indexOf('/') !== 0)) return 'manifest.g2p must be an absolute same-origin path to the phonemizer module';
    if (typeof m.g2p === 'string' && /(?:^|\/)\.\.(?:\/|$)/.test(m.g2p)) return 'manifest.g2p must not traverse upwards';
    if (m.encoder !== undefined && (typeof m.encoder !== 'string' || m.encoder.indexOf('/') !== 0)) return 'manifest.encoder must be an absolute same-origin path to the id encoder';
    if (typeof m.encoder === 'string' && /(?:^|\/)\.\.(?:\/|$)/.test(m.encoder)) return 'manifest.encoder must not traverse upwards';
    if (m.dict !== undefined && (typeof m.dict !== 'string' || m.dict.indexOf('/') !== 0)) return 'manifest.dict must be an absolute same-origin path to the pronunciation dictionary';
    if (typeof m.dict === 'string' && /(?:^|\/)\.\.(?:\/|$)/.test(m.dict)) return 'manifest.dict must not traverse upwards';
    if (m.style && !Array.isArray(m.style)) return 'manifest.style must be an array';
    if (m.wasmPaths !== undefined && typeof m.wasmPaths !== 'string') return 'manifest.wasmPaths must be a string';
    return '';
  }

  /* Float32 PCM -> 16-bit little-endian WAV. The worker hands back raw samples;
     this is the whole container, so no encoder library is needed. */
  function wavFromPcm(samples, sampleRate) {
    var n = samples ? samples.length : 0;
    var buf = new ArrayBuffer(44 + n * 2);
    var v = new DataView(buf);
    function str(off, s) { for (var i = 0; i < s.length; i++) v.setUint8(off + i, s.charCodeAt(i)); }
    str(0, 'RIFF');
    v.setUint32(4, 36 + n * 2, true);
    str(8, 'WAVE');
    str(12, 'fmt ');
    v.setUint32(16, 16, true);
    v.setUint16(20, 1, true);          // PCM
    v.setUint16(22, 1, true);          // mono
    v.setUint32(24, sampleRate, true);
    v.setUint32(28, sampleRate * 2, true);
    v.setUint16(32, 2, true);
    v.setUint16(34, 16, true);
    str(36, 'data');
    v.setUint32(40, n * 2, true);
    for (var i = 0; i < n; i++) {
      var s = Math.max(-1, Math.min(1, samples[i]));
      v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    }
    return buf;
  }

  /* ------------------------------------------------------------------ *
   *  The site's own voice (provider: 'local')
   *
   *  Everything above uses someone else's voice: the platform's, or a cloud
   *  API's. This provider is the one that is ours — a model we trained on a
   *  voice we own the rights to, exported to ONNX, hosted on our own origin
   *  and cached on the device. No key, no per-request fee, no third party in
   *  the path, and it keeps working offline once it has been fetched.
   *
   *  It is inert until `voice-model/manifest.json` exists. Nothing is
   *  downloaded by default, and a missing or broken artefact falls back to
   *  the device voices rather than failing the page. See voice-model/README.md
   *  for the artefact contract, the training recipe and the consent rules.
   * ------------------------------------------------------------------ */

  var PROVIDERS = [['device', 'Device'], ['local', 'Ours'], ['elevenlabs', 'ElevenLabs'], ['cartesia', 'Cartesia']];
  // One plain line per engine, shown under the buttons, so nobody is left
  // wondering why a slider does nothing or where the text goes.
  var PROVIDER_NOTES = {
    device: 'Device voices are already on this machine, so they start instantly. Nothing is downloaded and nothing is sent anywhere. Use these for a language our voice does not speak.',
    local: 'Our voice is the default: it runs on this device, costs nothing and works offline. It is one fixed English voice, so pitch does not change here; other languages use your device\'s own voices. It downloads about 31 MB once.',
    elevenlabs: 'ElevenLabs generates the voice. The text you read is sent to them, and the audio comes back over your connection.',
    cartesia: 'Cartesia generates the voice. The text you read is sent to them, and the audio comes back over your connection.'
  };
  var MANIFEST_URL = '/voice-model/manifest.json';
  var LOCAL_CACHE = 'mp-voice-model-v1';
  var localManifest = null;
  var localWorker = null;
  var localReady = null;        // Promise once the worker has the session
  var localBroken = '';         // last failure, so the UI can say why
  var localDown = false;         // set after a load failure, so one bad run is not retried per segment
  var failed = '';               // last provider failure (any provider)

  function localCacheUrl(url) {
    // Cache Storage is origin-scoped, so a relative artefact path is enough.
    return url;
  }

  /* Fetch a artefact, preferring the cached copy: the model is tens of MB and
     a repeat visit must not download it again. */
  function localFetch(url) {
    if (typeof caches === 'undefined' || !caches.open) return fetchJson(url).then(function (r) { return r.arrayBuffer(); });
    return caches.open(LOCAL_CACHE).then(function (cache) {
      return cache.match(localCacheUrl(url)).then(function (hit) {
        if (hit) return hit.arrayBuffer();
        return fetchJson(url).then(function (r) {
          var copy = r.clone();
          cache.put(localCacheUrl(url), copy).catch(function () {});
          return r.arrayBuffer();
        });
      });
    });
  }

  function readLocalManifest() {
    return fetchJson(MANIFEST_URL).then(function (r) { return r.json(); }).then(function (m) {
      var bad = validateManifest(m);
      if (bad) throw new Error(bad);
      if (!m.phonemes) { localManifest = m; return m; }
      // The id table can be large, so it travels as its own file and is
      // fetched once, with the manifest.
      return fetchJson(m.phonemes).then(function (r) { return r.json(); }).then(function (table) {
        // `phonemeIdMap` is the Piper spelling (symbol -> [ids]); `map` is the
        // older Kokoro one (symbol -> id). Both flatten to the same thing.
        var map = table && (table.phonemeIdMap || table.map);
        if (!map || typeof map !== 'object') throw new Error('phoneme table has no id map');
        m.phonemeIdMap = map;
        m.phonemeMap = map;
        if (table.inference) m.inference = table.inference;
        if (table.audio && table.audio.sample_rate) m.sampleRate = table.audio.sample_rate;
        localManifest = m;
        return m;
      });
    });
  }

  /* The worker is built from a Blob so the engine stays one file and no
     second request is needed for it. It owns the ONNX session: a session is
     expensive to create (~600-750 ms) and its WASM memory never shrinks, so
     one long-lived worker serves every utterance on the page. */
  function localWorkerSource() {
    return [
      "'use strict';",
      "var session = null, manifest = null, ort = null;",
      "function send(o) { self.postMessage(o); }",
      "function fail(id, e) { send({ type: 'error', id: id || null, message: String((e && e.message) || e) }); }",
      "self.onmessage = function (e) {",
      "  var m = e.data || {};",
      "  if (m.type === 'load') { start(m.manifest).then(function () { send({ type: 'ready' }); }, function (e) { fail(null, e); }); return; }",
      "  if (m.type === 'speak') { if (!session) { fail(m.id, new Error('not-loaded')); return; } talk(m).then(function (r) { send({ type: 'audio', id: m.id, pcm: r.pcm, sampleRate: r.sampleRate, seconds: r.seconds }); }, function (e) { fail(m.id, e); }); return; }",
      "  if (m.type === 'dispose') { try { if (session && session.release) session.release(); } catch (e) {} session = null; send({ type: 'disposed' }); }",
      "};",
      "function start(m) {",
      "  manifest = m;",
      "  return Promise.resolve().then(function () {",
      // importScripts, not eval. The runtime is a classic script whose top-level
      // `var ort` only becomes a global when it is run AS a script; eval code
      // keeps its vars inside the eval. importScripts is also what a Content
      // Security Policy permits, where eval is refused.
      "    if (typeof importScripts !== 'function') throw new Error('no-importscripts');",
      "    importScripts(m.ort);",
      "    if (typeof self.ort === 'undefined') throw new Error('onnxruntime failed to initialise');",
      "    ort = self.ort;",
      "    ort.env.wasm.numThreads = 1;",
      "    if (m.wasmPaths) ort.env.wasm.wasmPaths = m.wasmPaths;",
      "    return fetch(m.model).then(function (r) { if (!r.ok) throw new Error('model ' + r.status); return r.arrayBuffer(); });",
      "  }).then(function (buf) {",
      "    return ort.InferenceSession.create(buf, { executionProviders: ['wasm'] });",
      "  }).then(function (s) { session = s; });",
      "}",
      // Two graph contracts, both VITS-family: only the tensor names and the
      // conditioning differ. `piper` is the one this artefact ships; `kokoro`
      // is kept so a trained replacement needs no engine change.
      "function idsTensor(ids) { return new ort.Tensor('int64', BigInt64Array.from(ids.map(function (i) { return BigInt(i); })), [1, ids.length]); }",
      "function collect(out) {",
      "  var audio = out.output || out.audio || out[Object.keys(out)[0]];",
      "  var pcm = new Float32Array(audio.data);",
      "  var sr = manifest.sampleRate || 24000;",
      "  return { pcm: pcm.buffer, sampleRate: sr, seconds: pcm.length / sr };",
      "}",
      "function talk(m) {",
      "  var ids = m.ids;",
      "  if (!ids || !ids.length) return Promise.reject(new Error('no-phonemes'));",
      "  if (manifest.engine === 'kokoro') {",
      "    var style = m.style || [];",
      "    return session.run({ input_ids: idsTensor(ids), style: new ort.Tensor('float32', style, [1, style.length]), speed: new ort.Tensor('float32', [m.speed || 1], [1]) }).then(collect);",
      "  }",
      "  var sc = manifest.inference || {};",
      "  var lengthScale = sc.length_scale || 1;",
      "  if ((m.speed || 1) !== 1) lengthScale = lengthScale / m.speed;",
      "  var scales = new ort.Tensor('float32', new Float32Array([sc.noise_scale == null ? 0.667 : sc.noise_scale, lengthScale, sc.noise_w == null ? 0.8 : sc.noise_w]), [3]);",
      "  return session.run({ input: idsTensor(ids), input_lengths: new ort.Tensor('int64', BigInt64Array.from([BigInt(ids.length)]), [1]), scales: scales }).then(collect);",
      "}",
      "self.talk = talk;"
    ].join('\n');
  }

  function ensureLocalWorker() {
    if (localWorker) return Promise.resolve(localWorker);
    if (typeof Worker === 'undefined') return Promise.reject(new Error('no-worker'));
    return readLocalManifest().then(function (m) {
      var w = new Worker(URL.createObjectURL(new Blob([localWorkerSource()], { type: 'text/javascript' })));
      localWorker = w;
      var ready = new Promise(function (resolve, reject) {
        var done = false;
        w.onmessage = function (e) {
          var d = e.data || {};
          if (d.type === 'ready') { if (!done) { done = true; resolve(w); } }
          else if (d.type === 'error' && !done) { done = true; reject(new Error(d.message || 'worker error')); }
        };
        w.onerror = function (ev) { if (!done) { done = true; reject(new Error(ev.message || 'worker error')); } };
      });
      // The worker fetches the runtime and the weights through its own cache.
      w.postMessage({ type: 'load', manifest: {
        ort: m.ort, model: m.model, sampleRate: m.sampleRate,
        engine: m.engine, wasmPaths: m.wasmPaths || ''
      }});
      return ready;
    });
  }

  /* Phonemes are the one part a browser cannot guess. Text goes in, the
     symbol sequence the model was trained on comes out, and the id table in
     `phonemes` turns that into tensor input. Both halves are loaded on demand
     from the manifest, so a visit that never selects this voice never
     downloads them; absent, the provider says so instead of speaking
     gibberish. */
  var localPhonemizer = null;       // { g2p, encoder }
  var localPhonemizerReady = null;

  function loadPhonemizer() {
    var m = localManifest || {};
    if (!m.g2p || !m.encoder || !m.phonemeIdMap) return Promise.reject(new Error('no-phonemizer'));
    if (localPhonemizer) return Promise.resolve(localPhonemizer);
    if (localPhonemizerReady) return localPhonemizerReady;
    localPhonemizerReady = Promise.all([
      import(m.g2p),
      import(m.encoder),
      m.dict ? fetchJson(m.dict).then(function (r) { return r.json(); }) : Promise.resolve(null)
    ]).then(function (parts) {
      var g2pMod = parts[0], encMod = parts[1], dict = parts[2];
      var G2P = g2pMod.EnglishG2P || g2pMod.default;
      var Encoder = encMod.Encoder;
      if (!G2P || !Encoder) throw new Error('phonemizer module is incomplete');
      return Promise.resolve(G2P.create(dict ? { cmuDict: dict } : {})).then(function (g2p) {
        localPhonemizer = { g2p: g2p, encoder: new Encoder(m.phonemeIdMap) };
        return localPhonemizer;
      });
    }).catch(function (e) {
      // A failed load must be retryable: the next utterance tries again.
      localPhonemizerReady = null;
      throw e;
    });
    return localPhonemizerReady;
  }

  function localPhonemes(text) {
    var m = localManifest || {};
    if (!m.g2p || !m.phonemeIdMap) return Promise.reject(new Error('no-phonemizer'));
    // The vendored phonemizer is the English engine. Saying so beats feeding
    // it French and getting English sounds.
    if (String(m.lang || 'en').slice(0, 2).toLowerCase() !== 'en') return Promise.reject(new Error('phonemizer supports English only'));
    return loadPhonemizer().then(function (p) {
      var out = p.g2p.phonemize(String(text), { language: 'en' });
      var tokens = out && out.tokens;
      if (!tokens || !tokens.length) return [];
      return p.encoder.encode(tokens).phonemeIds;
    });
  }

  function localSpeak(seg, opts) {
    if (localDown) return deviceSpeak(seg, opts);
    if (!localReady) {
      localReady = ensureLocalWorker().catch(function (e) {
        localBroken = String(e && e.message || e);
        localReady = null;
        throw e;
      });
    }
    return localSpeakInner(seg, opts).catch(function (e) {
      // Our model is the default, so a failure here must never mean silence:
      // say it with a device voice instead and say why, once.
      localBroken = String((e && e.message) || e);
      localDown = true;
      localReady = null;
      failed = localBroken;
      emit('fallback', { provider: 'local', error: localBroken });
      if (synth && Utterance) return deviceSpeak(seg, opts);
      throw e;
    });
  }

  function localSpeakInner(seg, opts) {
    return localReady.then(function (w) {
      return localPhonemes(seg.text).then(function (ids) {
        if (!ids || !ids.length) throw new Error('no-phonemes');
        var speed = clamp((opts && opts.rate) || state.rate || 1, 0.5, 2.5);
        return new Promise(function (resolve, reject) {
          var onMsg = function (e) {
            var d = e.data || {};
            if (d.type === 'audio' && d.id === id) {
              w.removeEventListener('message', onMsg);
              resolve({ pcm: d.pcm, sampleRate: d.sampleRate || 24000 });
            } else if (d.type === 'error' && d.id === id) {
              w.removeEventListener('message', onMsg);
              reject(new Error(d.message || 'local voice failed'));
            }
          };
          var id = 'u' + (++localSeq);
          w.addEventListener('message', onMsg);
          w.postMessage({ type: 'speak', id: id, ids: ids, speed: speed });
        });
      });
    }).then(function (r) {
      var blob = new Blob([wavFromPcm(new Float32Array(r.pcm), r.sampleRate)], { type: 'audio/wav' });
      var url = URL.createObjectURL(blob);
      if (audioUrl) { try { URL.revokeObjectURL(audioUrl); } catch (e) {} }
      audioUrl = url;
      return playAudioUrl(url, opts).then(function () {
        try { URL.revokeObjectURL(url); } catch (e) {}
        if (audioUrl === url) audioUrl = null;
      });
    });
  }
  var localSeq = 0;

  /* Download the weights in the background once the visitor chooses this
     engine, so the first sentence is not waiting on tens of MB. The worker
     shares this cache, so anything fetched here is reused there. */
  function localPrepare() {
    localDown = false;
    return readLocalManifest().then(function (m) {
      if (typeof caches === 'undefined' || !caches.open) return true;
      return caches.open(LOCAL_CACHE).then(function (cache) {
        // The dictionary is the second-largest artefact and the phonemizer
        // cannot work without it, so it is warmed with the rest.
        var files = [m.ort, m.model].concat(m.phonemes ? [m.phonemes] : []).concat(m.dict ? [m.dict] : []);
        return Promise.all(files.map(function (url) {
          return cache.match(localCacheUrl(url)).then(function (hit) {
            if (hit) return true;
            return fetchJson(url).then(function (r) {
              var copy = r.clone();
              return cache.put(localCacheUrl(url), copy).then(function () { return true; }, function () { return false; });
            }).catch(function () { return false; });
          });
        })).then(function () { return true; });
      });
    }).catch(function () { return false; });
  }

  function localAvailable() {
    return fetchJson(MANIFEST_URL).then(function (r) { return r.json(); })
      .then(function (m) { return !validateManifest(m); })
      .catch(function () { return false; });
  }

  function disposeLocal() {
    localDown = false;
    if (localWorker) { try { localWorker.postMessage({ type: 'dispose' }); localWorker.terminate(); } catch (e) {} }
    localWorker = null;
    localReady = null;
    localPhonemizer = null;
    localPhonemizerReady = null;
  }

  /* ------------------------------------------------------------------ *
   *  Player
   * ------------------------------------------------------------------ */

  /* Our model is one English voice. Feed it Japanese, Welsh or Yoruba and it
     will read the letters as English — confidently wrong. So the local engine
     only ever takes English; anything else is handed to a device voice that
     actually speaks that language, without asking the visitor to notice. */
  function isEnglish(lang) {
    var l = String(lang || '').trim();
    // No language named means the site's own language, which is English.
    if (!l) return true;
    return /^en([-_]|$)/i.test(l);
  }

  function providerSpeak(seg, opts) {
    if (state.provider === 'device') return deviceSpeak(seg, opts);
    if (state.provider === 'local') {
      var lang = (opts && opts.lang) || state.lang || '';
      if (!isEnglish(lang)) return deviceSpeak(seg, opts);
      return localSpeak(seg, opts);
    }
    return cloudSpeak(seg, opts);
  }

  function speak(text, opts) {
    opts = opts || {};
    stop();
    var raw = String(text == null ? '' : text);
    var segments = splitSegments(opts.normalised ? raw : normaliseText(raw), opts.maxLen || SEGMENT_MAX);
    if (!segments.length) { emit('end', {}); return Promise.resolve(0); }
    queue = segments;
    qIndex = 0;
    cancelled = false;
    paused = false;
    playing = true;
    emit('state', { playing: true, paused: false });
    emit('start', { total: queue.length });

    var run = (async function () {
      try {
        for (var i = 0; i < queue.length; i++) {
          if (cancelled) break;
          qIndex = i;
          emit('segment', { index: i, total: queue.length, text: queue[i].text });
          await providerSpeak(queue[i], opts);
        }
      } catch (err) {
        // A provider that fails (no key, no artefact, no network) must leave
        // the engine idle, not stuck as "playing" forever.
        failed = String((err && err.message) || err);
        emit('error', { provider: state.provider, error: failed });
      } finally {
        playing = false;
        paused = false;
        emit('state', { playing: false, paused: false });
        emit('end', { cancelled: cancelled });
      }
      return queue.length;
    })();
    return run;
  }

  function stop() {
    cancelled = true;
    paused = false;
    if (synth) { try { synth.cancel(); } catch (e) {} }
    if (audioEl) { try { audioEl.pause(); } catch (e) {} audioEl = null; }
    if (audioUrl) { try { URL.revokeObjectURL(audioUrl); } catch (e) {} audioUrl = null; }
    if (localWorker) { try { localWorker.postMessage({ type: 'dispose' }); } catch (e) {} }
    if (playing) {
      playing = false;
      emit('state', { playing: false, paused: false });
      emit('end', { cancelled: true });
    }
  }

  function pause() {
    if (!playing || paused) return;
    paused = true;
    if (state.provider === 'device' && synth && synth.pause) { try { synth.pause(); } catch (e) {} }
    else if (audioEl) { try { audioEl.pause(); } catch (e) {} }
    emit('state', { playing: true, paused: true });
  }

  function resume() {
    if (!playing || !paused) return;
    paused = false;
    if (state.provider === 'device' && synth && synth.resume) { try { synth.resume(); } catch (e) {} }
    else if (audioEl) { try { audioEl.play(); } catch (e) {} }
    emit('state', { playing: true, paused: false });
  }

  function readPage() {
    return speak(cleanPageText(), { lang: state.lang || undefined });
  }

  /* ------------------------------------------------------------------ *
   *  Styles (injected once, only when the engine is loaded)
   * ------------------------------------------------------------------ */

  var CSS = [
    '.vp-fab{position:fixed;left:calc(14px + env(safe-area-inset-left,0px));bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:241;display:inline-flex;align-items:center;gap:7px;min-height:44px;padding:10px 14px;font:600 13.5px/1 Inter,system-ui,-apple-system,"Segoe UI",sans-serif;color:var(--xp-text,#e6faff);background:var(--xp-surface,#0b1219);border:1px solid var(--xp-line,rgba(255,255,255,.14));border-radius:100px;cursor:pointer;box-shadow:0 6px 22px rgba(0,0,0,.45)}',
    '.vp-fab:hover{border-color:var(--xp-accent,#ffd700);color:var(--xp-accent,#ffd700)}',
    '.vp-fab:focus-visible,.vp-panel :is(button,a,input,select):focus-visible{outline:2px solid var(--xp-accent,#ffd700);outline-offset:2px}',
    '.vp-fab[hidden]{display:none}',
    '.vp-fab .vp-fab-dot{width:8px;height:8px;border-radius:50%;background:var(--xp-accent,#ffd700);opacity:0}',
    '.vp-fab.vp-on .vp-fab-dot{opacity:1;animation:vp-pulse 1.4s ease-in-out infinite}',
    '@keyframes vp-pulse{0%,100%{transform:scale(1);opacity:.55}50%{transform:scale(1.5);opacity:1}}',
    '.vp-panel{position:fixed;left:14px;bottom:calc(68px + env(safe-area-inset-bottom,0px));z-index:246;width:min(430px,calc(100vw - 28px));max-height:min(74vh,640px);overflow:auto;padding:14px;background:rgba(8,8,9,.98);border:1px solid var(--xp-line,rgba(255,255,255,.14));border-radius:14px;box-shadow:0 18px 48px rgba(0,0,0,.55);color:var(--xp-text,#e6faff);font:400 13.5px/1.5 Inter,system-ui,-apple-system,"Segoe UI",sans-serif}',
    '.vp-panel[hidden]{display:none}',
    '.vp-head{display:flex;align-items:center;gap:10px;padding-bottom:10px;margin-bottom:10px;border-bottom:1px solid var(--xp-line,rgba(255,255,255,.12)}',
    '.vp-head strong{flex:1;font-size:14px;font-weight:800}',
    '.vp-x{width:32px;height:32px;font-size:13px;line-height:1;color:var(--xp-muted,#8a8a8a);background:transparent;border:1px solid var(--xp-line,rgba(255,255,255,.14));border-radius:8px;cursor:pointer}',
    '.vp-x:hover{color:var(--xp-text,#e6faff);border-color:var(--xp-accent,#ffd700)}',
    '.vp-status{min-height:1.2em;font-size:12px;color:var(--xp-muted,#8a8a8a);margin-bottom:8px}',
    '.vp-seg{display:flex;gap:6px;margin-bottom:10px}',
    '.vp-seg button{flex:1;padding:8px 6px;font:600 12px/1.2 Inter,system-ui,sans-serif;color:var(--xp-muted,#8a8a8a);background:rgba(255,255,255,.05);border:1px solid var(--xp-line,rgba(255,255,255,.14));border-radius:8px;cursor:pointer}',
    '.vp-seg button[aria-pressed="true"]{color:#04070a;background:var(--xp-accent,#ffd700);border-color:var(--xp-accent,#ffd700)}',
    '.vp-row{margin-bottom:10px}',
    '.vp-row label{display:block;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.04em;color:var(--xp-muted,#8a8a8a);margin-bottom:4px}',
    '.vp-row select,.vp-row input[type="text"],.vp-row input[type="password"]{width:100%;padding:8px;border-radius:8px;border:1px solid var(--xp-line,rgba(255,255,255,.14));background:rgba(255,255,255,.05);color:var(--xp-text,#e6faff);font:400 13px/1.3 Inter,system-ui,sans-serif}',
    '.vp-sliders{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}',
    '.vp-actions{display:flex;gap:6px;flex-wrap:wrap;margin:12px 0 8px}',
    '.vp-btn{padding:10px 12px;border-radius:9px;border:1px solid var(--xp-line,rgba(255,255,255,.14));background:rgba(255,255,255,.06);color:var(--xp-text,#e6faff);font:700 13px/1 Inter,system-ui,sans-serif;cursor:pointer}',
    '.vp-btn:hover{border-color:var(--xp-accent,#ffd700);color:var(--xp-accent,#ffd700)}',
    '.vp-btn.vp-primary{background:var(--xp-accent,#ffd700);border-color:var(--xp-accent,#ffd700);color:#04070a}',
    '.vp-btn.vp-primary:hover{filter:brightness(1.06);color:#04070a}',
    '.vp-note{font-size:11.5px;line-height:1.6;color:var(--xp-muted,#8a8a8a);margin:8px 0 0}',
    '.vp-note strong{color:var(--xp-text,#e6faff)}',
    '.vp-note a{color:var(--xp-text,#e6faff);text-decoration:underline}',
    '.vp-cloud{margin-top:10px;padding-top:10px;border-top:1px solid var(--xp-line,rgba(255,255,255,.12)}',
    '.vp-warn{margin-top:8px;padding:8px 10px;border-radius:8px;background:rgba(255,215,0,.1);border:1px solid rgba(255,215,0,.35);font-size:11.5px;line-height:1.55;color:#f0dc9a}',
    '@media (prefers-reduced-motion:reduce){.vp-fab.vp-on .vp-fab-dot{animation:none;opacity:1}}',
    '@media (prefers-reduced-transparency:reduce){.vp-fab,.vp-panel{background:#04070a;-webkit-backdrop-filter:none;backdrop-filter:none}}'
  ].join('\n');

  function injectCSS() {
    if (document.getElementById('vp-style')) return;
    var style = document.createElement('style');
    style.id = 'vp-style';
    style.textContent = CSS;
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------ *
   *  Panel
   * ------------------------------------------------------------------ */

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function buildPanel() {
    if (panel) return panel;
    injectCSS();

    panel = el('div', 'vp-panel');
    panel.id = 'voice-panel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Voice controls');
    panel.setAttribute('hidden', '');

    var head = el('div', 'vp-head');
    head.appendChild(el('strong', null, '🎧 Voice'));
    var status = el('span', 'vp-status');
    status.id = 'vp-status';
    status.setAttribute('aria-live', 'polite');
    var close = el('button', 'vp-x', '✕');
    close.type = 'button';
    close.setAttribute('aria-label', 'Close voice controls');
    head.appendChild(status);
    head.appendChild(close);
    panel.appendChild(head);

    var seg = el('div', 'vp-seg');
    seg.setAttribute('role', 'group');
    seg.setAttribute('aria-label', 'Voice engine');
    PROVIDERS.forEach(function (p) {
      var b = el('button', null, p[1]);
      b.type = 'button';
      b.setAttribute('data-vp-provider', p[0]);
      b.setAttribute('aria-pressed', String(state.provider === p[0]));
      seg.appendChild(b);
    });
    panel.appendChild(seg);

    var segNote = el('p', 'vp-note');
    segNote.id = 'vp-provider-note';
    segNote.textContent = PROVIDER_NOTES[state.provider] || '';
    panel.appendChild(segNote);

    // The shipped voice is a real audio file, so a visitor can hear it before
    // downloading the model. The clips page is otherwise reachable only from the
    // sitemap, and this is the one place where the question comes up.
    var samples = el('p', 'vp-note');
    samples.id = 'vp-samples';
    var samplesLink = el('a', null, 'Hear this voice');
    samplesLink.href = '/voice-samples/';
    samples.appendChild(samplesLink);
    samples.appendChild(document.createTextNode(' — six short clips of the voice that ships here.'));
    samples.hidden = state.provider !== 'local';
    panel.appendChild(samples);

    var voiceRow = el('div', 'vp-row');
    voiceRow.appendChild(el('label', null, 'Voice'));
    var voiceSel = document.createElement('select');
    voiceSel.id = 'vp-voice';
    voiceRow.appendChild(voiceSel);
    panel.appendChild(voiceRow);

    var personaRow = el('div', 'vp-row');
    personaRow.appendChild(el('label', null, 'Voice character'));
    var personaSel = document.createElement('select');
    personaSel.id = 'vp-persona';
    Object.keys(PERSONAS).forEach(function (k) {
      var o = document.createElement('option');
      o.value = k;
      o.textContent = k.charAt(0).toUpperCase() + k.slice(1) + ' — ' + PERSONAS[k].note;
      personaSel.appendChild(o);
    });
    personaSel.value = state.persona;
    personaRow.appendChild(personaSel);
    panel.appendChild(personaRow);

    var sliders = el('div', 'vp-sliders');
    [['rate', 'Speed', 0.5, 2.5, 0.05], ['pitch', 'Pitch', 0.5, 2, 0.05], ['volume', 'Volume', 0, 1, 0.05]].forEach(function (s) {
      var wrap = el('div');
      var lab = el('label', null, s[1]);
      lab.setAttribute('for', 'vp-' + s[0]);
      var val = el('span', null, '');
      val.id = 'vp-' + s[0] + 'v';
      var input = document.createElement('input');
      input.type = 'range';
      input.id = 'vp-' + s[0];
      input.min = String(s[2]);
      input.max = String(s[3]);
      input.step = String(s[4]);
      input.value = String(state[s[0]]);
      lab.appendChild(document.createTextNode(' '));
      lab.appendChild(val);
      wrap.appendChild(lab);
      wrap.appendChild(input);
      sliders.appendChild(wrap);
    });
    panel.appendChild(sliders);

    var actions = el('div', 'vp-actions');
    var preview = el('button', 'vp-btn', '▶ Preview');
    preview.type = 'button';
    preview.id = 'vp-preview';
    var readPage = el('button', 'vp-btn vp-primary', 'Read this page');
    readPage.type = 'button';
    readPage.id = 'vp-readpage';
    var stop = el('button', 'vp-btn', '■ Stop');
    stop.type = 'button';
    stop.id = 'vp-stop';
    actions.appendChild(preview);
    actions.appendChild(readPage);
    actions.appendChild(stop);
    panel.appendChild(actions);

    var cloud = el('div', 'vp-cloud');
    cloud.id = 'vp-cloud';
    cloud.setAttribute('hidden', '');
    var keyRow = el('div', 'vp-row');
    keyRow.appendChild(el('label', null, 'API key'));
    var key = document.createElement('input');
    key.type = 'password';
    key.id = 'vp-key';
    key.autocomplete = 'off';
    key.placeholder = 'Stored in this browser only';
    keyRow.appendChild(key);
    cloud.appendChild(keyRow);
    var saveKey = el('button', 'vp-btn', 'Save key');
    saveKey.type = 'button';
    saveKey.id = 'vp-savekey';
    cloud.appendChild(saveKey);
    var warn = el('p', 'vp-warn');
    warn.id = 'vp-warn';
    warn.textContent = 'Cloud voices send the text you choose to read to the provider, and use your key. '
      + 'The key is saved only in this browser (localStorage) and is never sent anywhere else. '
      + 'Device voices never leave your device.';
    cloud.appendChild(warn);
    panel.appendChild(cloud);

    var note = el('p', 'vp-note');
    note.id = 'vp-note';
    note.textContent = 'Off by default: nothing is read aloud until you press a button. '
      + 'Every voice here is synthesised by a machine — the natural-sounding ones too — '
      + 'and none of them is a real person reading your page. '
      + 'Alt+L opens or closes this panel, Escape closes it.';
    panel.appendChild(note);

    document.body.appendChild(panel);

    close.addEventListener('click', function () { closePanel(); });
    seg.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-vp-provider]');
      if (b) setProvider(b.getAttribute('data-vp-provider'), true);
    });
    personaSel.addEventListener('change', function () { state.persona = personaSel.value; saveSettings(); setStatus('Voice character: ' + state.persona); });
    voiceSel.addEventListener('change', function () {
      if (state.provider === 'device') state.deviceVoice = voiceSel.value;
      else state.cloudVoice[state.provider] = voiceSel.value;
      saveSettings();
    });
    ['rate', 'pitch', 'volume'].forEach(function (k) {
      var input = document.getElementById('vp-' + k);
      input.addEventListener('input', function () {
        state[k] = Number(input.value);
        document.getElementById('vp-' + k + 'v').textContent = k === 'volume'
          ? Math.round(state[k] * 100) + '%'
          : (k === 'rate' ? state[k].toFixed(2) + '×' : state[k].toFixed(2));
        saveSettings();
      });
    });
    preview.addEventListener('click', function () {
      var sample = 'This is the voice that will read for you. ' +
        (state.provider === 'device'
          ? 'It comes from your own device, so nothing you hear was uploaded anywhere.'
          : 'It is generated by ' + CLOUD[state.provider].name + ' from your own key.');
      speak(sample, { lang: state.lang || undefined });
    });
    readPage.addEventListener('click', function () { readPage(); });
    stop.addEventListener('click', function () { stop(); });
    saveKey.addEventListener('click', function () {
      var v = key.value.trim();
      state.cloudKeys[state.provider] = v;
      saveSettings();
      setStatus(v ? 'Key saved for ' + CLOUD[state.provider].name + '.' : 'Key removed.');
      refreshProviderVoices();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && panelOpen) closePanel();
      if ((e.altKey || e.metaKey) && (e.key === 'l' || e.key === 'L')) {
        e.preventDefault();
        if (panelOpen) closePanel(); else openPanel();
      }
    });
    return panel;
  }

  function setStatus(msg) {
    var s = document.getElementById('vp-status');
    if (s) s.textContent = msg || '';
  }

  function setProvider(p, warm) {
    if (!CLOUD[p] && p !== 'device' && p !== 'local') return;
    localDown = false;
    state.provider = p;
    saveSettings();
    var seg = panel && panel.querySelector('.vp-seg');
    if (seg) {
      var btns = seg.querySelectorAll('[data-vp-provider]');
      for (var i = 0; i < btns.length; i++) {
        btns[i].setAttribute('aria-pressed', String(btns[i].getAttribute('data-vp-provider') === p));
      }
    }
    var cloud = document.getElementById('vp-cloud');
    if (cloud) cloud.hidden = (p === 'device' || p === 'local');
    var key = document.getElementById('vp-key');
    if (key) key.value = state.cloudKeys[p] || '';
    var segNote = document.getElementById('vp-provider-note');
    if (segNote) segNote.textContent = PROVIDER_NOTES[p] || '';
    var samples = document.getElementById('vp-samples');
    if (samples) samples.hidden = (p !== 'local');
    refreshProviderVoices();
    if (warm !== false && p === 'local') localPrepare();
  }

  function refreshProviderVoices() {
    var sel = document.getElementById('vp-voice');
    if (!sel) return;
    sel.innerHTML = '';
    if (state.provider === 'device') {
      var list = rankVoices(voices.device.length ? voices.device : deviceVoices(), state.lang || undefined);
      if (!list.length) {
        if (!synth) {
          // No speechSynthesis at all — an old or locked-down browser. There is
          // nothing to wait for, and refreshDeviceVoices() would answer
          // synchronously, so retrying here would recurse without bound.
          var none = document.createElement('option');
          none.value = '';
          none.textContent = 'No speech voices on this device';
          sel.appendChild(none);
          return;
        }
        var o = document.createElement('option');
        o.value = '';
        o.textContent = 'Loading device voices…';
        sel.appendChild(o);
        refreshDeviceVoices(function () { refreshProviderVoices(); });
        return;
      }
      list.forEach(function (v) {
        var opt = document.createElement('option');
        opt.value = v.name;
        opt.textContent = v.name + ' — ' + v.lang + (v.localService ? '' : ' · cloud') + (voiceQuality(v) === 'neural' ? ' · natural' : '');
        sel.appendChild(opt);
      });
      sel.value = state.deviceVoice || (pickDeviceVoice(state.lang) || {}).name || list[0].name;
      return;
    }
    if (state.provider === 'local') {
      var lo = document.createElement('option');
      lo.value = 'local';
      var lname = (localManifest && localManifest.name) || 'Our voice';
      // Say what it costs before it is downloaded: the whole stack is tens of
      // MB, once, and a visitor choosing it should know that.
      lo.textContent = lname + ' — on this device · about 31 MB once';
      sel.appendChild(lo);
      sel.value = 'local';
      return;
    }
    var conf = CLOUD[state.provider];
    var o = document.createElement('option');
    o.value = '';
    o.textContent = 'Loading ' + conf.name + ' voices…';
    sel.appendChild(o);
    cloudVoices(state.provider).then(function (list) {
      sel.innerHTML = '';
      if (!list.length) {
        var e = document.createElement('option');
        e.value = '';
        e.textContent = state.cloudKeys[state.provider] ? 'No voices returned — check the key' : 'Enter your API key below';
        sel.appendChild(e);
        return;
      }
      list.forEach(function (v) {
        var opt = document.createElement('option');
        opt.value = v.id;
        opt.textContent = v.name + (v.lang ? ' — ' + v.lang : '') + (v.category ? ' · ' + v.category : '');
        sel.appendChild(opt);
      });
      sel.value = state.cloudVoice[state.provider] || list[0].id;
    });
  }

  function openPanel() {
    buildPanel();
    panel.hidden = false;
    panelOpen = true;
    if (fab) fab.setAttribute('aria-expanded', 'true');
    setProvider(state.provider, false);
    setStatus('Off by default — press Read this page when you want to hear it.');
    var focusable = panel.querySelector('button');
    if (focusable) focusable.focus();
  }

  function closePanel() {
    if (!panel) return;
    panel.hidden = true;
    panelOpen = false;
    if (fab) fab.setAttribute('aria-expanded', 'false');
  }

  function buildFab() {
    if (fab || document.getElementById('voice-fab')) {
      fab = document.getElementById('voice-fab');
      if (fab) wireFab();
      return fab;
    }
    injectCSS();
    fab = el('button', 'vp-fab');
    fab.id = 'voice-fab';
    fab.type = 'button';
    fab.setAttribute('aria-label', 'Listen: open voice controls');
    fab.setAttribute('aria-expanded', 'false');
    var dot = el('span', 'vp-fab-dot');
    dot.setAttribute('aria-hidden', 'true');
    fab.appendChild(dot);
    fab.appendChild(el('span', null, 'Listen'));
    document.body.appendChild(fab);
    wireFab();
    return fab;
  }

  function wireFab() {
    if (!fab || fab.__vpWired) return;
    fab.__vpWired = true;
    fab.addEventListener('click', function () {
      if (panelOpen) closePanel(); else openPanel();
    });
  }

  /* ------------------------------------------------------------------ *
   *  Public API
   * ------------------------------------------------------------------ */

  VS.util = {
    normalise: normaliseText,
    segments: splitSegments,
    cleanPageText: cleanPageText,
    rankVoices: rankVoices,
    voiceQuality: voiceQuality,
    personas: PERSONAS,
    persona: persona,
    clamp: clamp,
    intToWords: intToWords,
    ordinalWords: ordinalWords,
    validateManifest: validateManifest,
    wavFromPcm: wavFromPcm,
    // The worker is a string, so the exact code that will run in the browser
    // can be executed and tested somewhere else. See scripts/tests/.
    workerSource: localWorkerSource,
    providers: function () { return PROVIDERS.map(function (p) { return p[0]; }); },
    localCacheName: function () { return LOCAL_CACHE; },
    localManifestUrl: function () { return MANIFEST_URL; },
    prepareLocal: localPrepare,
    disposeLocal: disposeLocal,
    localBroken: function () { return localBroken; },
    lastFailure: function () { return failed; },
    SEGMENT_MAX: SEGMENT_MAX
  };

  VS.speak = speak;
  VS.stop = stop;
  VS.pause = pause;
  VS.resume = resume;
  VS.readPage = readPage;
  VS.open = openPanel;
  VS.close = closePanel;
  VS.on = on;
  VS.off = off;
  VS.refreshVoices = refreshProviderVoices;
  VS.voices = function (provider) {
    var p = provider || state.provider;
    if (p === 'device') {
      if (voices.device.length) return Promise.resolve(rankVoices(voices.device, state.lang || undefined));
      return new Promise(function (res) { refreshDeviceVoices(function (l) { res(rankVoices(l, state.lang || undefined)); }); });
    }
    if (p === 'local') {
      return localAvailable().then(function (ok) {
        return ok ? [{ id: 'local', name: (localManifest && localManifest.name) || 'Our voice', lang: (localManifest && localManifest.lang) || 'en-GB', localService: true }] : [];
      });
    }
    return cloudVoices(p);
  };
  VS.isSpeaking = function () { return playing; };
  VS.isPaused = function () { return paused; };

  Object.defineProperty(VS, 'provider', {
    get: function () { return state.provider; },
    set: function (p) { setProvider(p); }
  });
  Object.defineProperty(VS, 'settings', {
    get: function () { return shallowClone(state); },
    set: function (s) { if (s && typeof s === 'object') { state = shallowClone(s); saveSettings(); } }
  });
  Object.defineProperty(VS, 'speaking', { get: function () { return playing; } });
  Object.defineProperty(VS, 'paused', { get: function () { return paused; } });

  VS.setProvider = function (p) { setProvider(p, true); };
  VS.saveKey = function (provider, key) {
    state.cloudKeys[provider || state.provider] = String(key || '').trim();
    saveSettings();
    refreshProviderVoices();
  };
  /* One call a tool can use to apply its own controls. Accepts persona, rate,
     pitch, volume, lang, provider and voice (a device voice name or a cloud
     voice id). Unknown keys are ignored, and the settings are persisted. */
  VS.configure = function (patch) {
    if (!patch || typeof patch !== 'object') return shallowClone(state);
    if (typeof patch.persona === 'string' && PERSONAS[patch.persona]) state.persona = patch.persona;
    if (typeof patch.rate === 'number') state.rate = clamp(patch.rate, 0.5, 2.5);
    if (typeof patch.pitch === 'number') state.pitch = clamp(patch.pitch, 0.5, 2);
    if (typeof patch.volume === 'number') state.volume = clamp(patch.volume, 0, 1);
    if (typeof patch.lang === 'string') state.lang = patch.lang;
    if (typeof patch.deviceVoice === 'string') state.deviceVoice = patch.deviceVoice;
    if (patch.voice !== undefined) {
      if (state.provider === 'device') state.deviceVoice = String(patch.voice || '');
      else state.cloudVoice[state.provider] = String(patch.voice || '');
    }
    if (patch.provider) setProvider(patch.provider);
    saveSettings();
    return shallowClone(state);
  };

  window.VoiceSystem = VS;

  /* ------------------------------------------------------------------ *
   *  Boot
   * ------------------------------------------------------------------ */

  function boot() {
    loadSettings();
    buildFab();
    on('state', function (s) {
      if (!fab) return;
      fab.classList.toggle('vp-on', !!s.playing && !s.paused);
      fab.setAttribute('aria-label', s.playing ? (s.paused ? 'Listen: resume voice' : 'Listen: stop voice') : 'Listen: open voice controls');
    });
    // Our voice is the default, so a failure must be said out loud in the UI
    // rather than only recorded: the visitor should know the voice changed.
    on('fallback', function (e) {
      var why = (e && e.error) || 'unknown';
      if (fab) fab.setAttribute('title', 'Our voice could not load (' + why + ') — a device voice was used instead.');
      setStatus('Our voice could not load (' + why + ') — this was read by a device voice. Pick Device above to keep using one.');
    });
    // A page that asks for the voice on load does so explicitly; nothing here
    // speaks unless state.autoRead is true, and loadSettings forces it false.
    if (state.autoRead) readPage();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  // Expose the pure helpers for the node test without a DOM.
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = VS.util;
  }
})();
