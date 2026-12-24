'use strict';
(function () {
  var ROOTS = document.querySelectorAll('[data-sumerian-tool]');
  function add(parent, tag, text, cls) {
    var node = document.createElement(tag);
    if (text != null) node.textContent = String(text);
    if (cls) node.className = cls;
    parent.appendChild(node);
    return node;
  }
  function field(root, name) { var node = root.querySelector('[name="' + name + '"]'); return node ? node.value : ''; }
  function number(root, name, fallback) { var n = Number(field(root, name)); return Number.isFinite(n) ? n : fallback; }
  function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); }
  function sourceLink(parent, url, label) {
    var a = add(parent, 'a', label || 'Open source'); a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer'; return a;
  }
  var periods = [
    { name: 'Uruk period', from: 4000, to: 3100, note: 'Southern Mesopotamia’s Uruk culture: urban growth and early record-keeping. The identity of the people who made the earliest tablets is not certain.' },
    { name: 'Jemdet Nasr period', from: 3100, to: 2900, note: 'A conventional archaeological period between Uruk and Early Dynastic; labels and boundaries are modern scholarly tools.' },
    { name: 'Early Dynastic period', from: 2900, to: 2350, note: 'The Met chronology describes rival city-states in southern Mesopotamia. Exact absolute dates remain approximate.' },
    { name: 'Akkadian dynasty', from: 2350, to: 2150, note: 'Akkadian imperial rule follows the Early Dynastic period in the Met’s Middle Chronology framework; Sumerian continued in use.' },
    { name: 'Third Dynasty of Ur (Ur III)', from: 2112, to: 2004, note: 'The Met gives ca. 2112–2004 BCE. This convention is not a precise year-by-year clock.' }
  ];
  var cities = {
    'Uruk': {
      'Uruk period': 'The Met describes Uruk as a very large southern city with monumental mud-brick buildings and early administrative tablets.',
      'Early Dynastic': 'Uruk was one of several southern centres; later literary tradition associates Gilgamesh with the city, but contemporary evidence for him is not known.',
      'Akkadian period': 'Uruk remained part of a wider Mesopotamian political landscape; do not infer uninterrupted city-state independence from its earlier prominence.',
      'Ur III': 'Uruk appears within the broader southern Mesopotamian world ruled by Ur III; this tool does not map administrative boundaries.',
      'Later periods': 'The city’s history continued beyond the periods in this tool; “Sumerian” is not a label for every later inhabitant or political phase.'
    },
    'Ur': {
      'Uruk period': 'Ur was one of the settlements in the southern region; this overview does not assign a fixed political status to it for this entire span.',
      'Early Dynastic': 'The Royal Cemetery at Ur provides material evidence for elite burials and crafted goods. The British Museum dates the Standard of Ur to Early Dynastic III.',
      'Akkadian period': 'Ur’s local history sits within changing regional powers; a single city label does not imply unchanged control.',
      'Ur III': 'Ur became the centre of the Third Dynasty of Ur (Ur III), dated ca. 2112–2004 BCE in the Met chronology.',
      'Later periods': 'Ur continued to be occupied and remembered after Ur III; later history is outside this compact comparison.'
    },
    'Lagash / Girsu': {
      'Uruk period': 'The evidence for political organisation changes across time; this tool avoids projecting later city-state labels back unchanged.',
      'Early Dynastic': 'Lagash and neighbouring Girsu belong to a landscape of competing southern city-states known through inscriptions and archaeological remains.',
      'Akkadian period': 'Akkadian imperial rule altered the regional setting; local institutions and political status should be assessed from dated evidence.',
      'Ur III': 'Ur III administrative sources document a highly organised southern state, but this summary does not claim a fixed border or uniform local practice.',
      'Later periods': 'Later site histories are distinct from the Early Dynastic rulers commonly associated with Lagash.'
    },
    'Nippur': {
      'Uruk period': 'Nippur’s later reputation as a religious and scribal centre should not be projected unchanged into the earliest urban period.',
      'Early Dynastic': 'Nippur was an important religious centre; religious importance is not the same as being a political capital.',
      'Akkadian period': 'Nippur’s position in wider political networks changed over time; its cultic significance remained important in later traditions.',
      'Ur III': 'Scribal education and mathematical school texts from Nippur help document learned traditions; school exercises are not direct descriptions of all daily practice.',
      'Later periods': 'Scribal copies from later periods preserve older Sumerian compositions, so composition date and copy date must be distinguished.'
    },
    'Eridu': {
      'Uruk period': 'The Met’s regional chronology describes a long sequence of temple building at Eridu in the earlier Ubaid tradition; this period label does not define a single Sumerian state.',
      'Early Dynastic': 'Eridu appears in southern Mesopotamian religious and settlement history; its exact political role depends on the period and source.',
      'Akkadian period': 'A single continuous political status cannot be inferred from Eridu’s earlier religious importance.',
      'Ur III': 'Ur III’s central administration is distinct from the older temple sequence at Eridu.',
      'Later periods': 'Eridu remained significant in later memory and scholarship; later traditions should be distinguished from contemporary records.'
    }
  };
  function result(root, title, lines, url) {
    var out = root.querySelector('[data-result]'); clear(out);
    add(out, 'h3', title);
    lines.forEach(function (line) { add(out, 'p', line); });
    if (url) sourceLink(out, url, 'Source and further reading');
  }
  function render(root) {
    var mode = root.getAttribute('data-sumerian-tool');
    if (mode === 'timeline') {
      var year = number(root, 'year', 2600), hits = periods.filter(function (p) { return year <= p.from && year >= p.to; });
      result(root, year.toLocaleString() + ' BCE', hits.length ? hits.map(function (p) { return p.name + ' — ' + p.note; }) : ['No period in this small teaching timeline covers this year; this is not evidence that the region was uninhabited.'], 'https://www.metmuseum.org/toah/ht/02/wam.html');
    } else if (mode === 'city') {
      var city = field(root, 'city'), period = field(root, 'period');
      result(root, city + ' · ' + period, [cities[city][period], 'This comparison is thematic, not a map of borders or proof that one city controlled another at this date.', 'Southern Mesopotamian city histories overlap and vary by period; do not read a modern country boundary into this view.'], 'https://www.metmuseum.org/toah/ht/02/wam.html');
    } else if (mode === 'script') {
      var y = number(root, 'year', 3200), stage;
      if (y > 3400) stage = 'Before the earliest well-attested Uruk accounting tablets in this overview. Earlier records and precursors are debated; the timeline is deliberately schematic.';
      else if (y >= 3000) stage = 'Late fourth-millennium Uruk tablets use proto-cuneiform: early accounting marks and pictographic signs. The language cannot be securely identified for every early text.';
      else if (y >= 2600) stage = 'During the third millennium, the writing system develops and sign use broadens. “Cuneiform” describes a script, not one language.';
      else if (y >= 2000) stage = 'Sumerian and Akkadian are both written in cuneiform. Sumerian remains important in administration, education and literature even as spoken-language use changes.';
      else stage = 'Cuneiform continues long after Sumerian is no longer generally spoken; later users write other languages too.';
      result(root, 'Around ' + y.toLocaleString() + ' BCE', [stage, 'Dates are approximate and a single slider cannot represent regional variation or the gradual change of scripts.'], 'https://www.metmuseum.org/essays/the-origins-of-writing');
    } else if (mode === 'base60') {
      var raw = field(root, 'sexagesimal').trim(), decimal = 0, valid = /^\d{1,2}(?::\d{1,2}){0,7}$/.test(raw) && raw.split(':').every(function (part) { return Number(part) < 60; });
      if (raw && valid) {
        raw.split(':').forEach(function (part) { decimal = decimal * 60 + Number(part); });
        result(root, 'Place-value conversion', [raw + ' (base 60) = ' + decimal.toLocaleString() + ' (base 10).', 'Each colon separates a place. Leading/trailing zero places carry meaning; this is a modern notation for the exercise, not a transcription of a clay tablet.'], 'https://cdli.earth/articles/cdlj/2009-1');
      } else if (raw) {
        result(root, 'Check the input', ['Use base-60 digits from 0 to 59 separated by colons, such as 1:02:03.']);
      } else {
        var val = number(root, 'decimal', 0);
        if (!Number.isInteger(val) || val < 0 || val > 999999999) result(root, 'Check the input', ['Use a non-negative whole number up to 999,999,999, or base-60 digits such as 1:02:03.']);
        else {
          var n = val, digits = [];
          do { digits.unshift(String(n % 60).padStart(2, '0')); n = Math.floor(n / 60); } while (n > 0);
          result(root, 'Place-value conversion', val.toLocaleString() + ' (base 10) = ' + digits.join(':') + ' (base 60).', 'https://cdli.earth/articles/cdlj/2009-1');
        }
      }
    } else if (mode === 'metrology') {
      var amount = number(root, 'sila', 1), per = number(root, 'litres', 1);
      if (amount < 0 || per <= 0) result(root, 'Check the inputs', ['Enter a non-negative quantity and a positive assumed litres-per-sila value.']);
      else result(root, 'Illustrative capacity estimate', [amount.toLocaleString() + ' sila₃ × ' + per.toFixed(2) + ' L per sila₃ ≈ ' + (amount * per).toLocaleString(undefined, { maximumFractionDigits: 2 }) + ' L.', 'The litre figure is an adjustable modern approximation, not an exact conversion for every place, period, document or metrological context. The tool does not convert weight, area or historical grain quality.'], 'https://cdli.earth/articles/cdlj/2009-1');
    } else if (mode === 'ration') {
      var label = field(root, 'group').trim() || 'Unnamed group', people = number(root, 'people', 1), qty = number(root, 'amount', 0), months = number(root, 'months', 1);
      if (!Number.isInteger(people) || people < 1 || people > 100000 || qty < 0 || months < 1 || months > 120) result(root, 'Check the inputs', ['People must be a whole number from 1 to 100,000; quantity must be non-negative; months must be 1–120.']);
      else result(root, 'Illustrative ledger line', [label + ': ' + people.toLocaleString() + ' people × ' + qty.toLocaleString() + ' user-entered sila₃ per person per month × ' + months + ' months = ' + (people * qty * months).toLocaleString() + ' sila₃.', 'This is arithmetic on your assumptions, not a claim that this was a standard Sumerian ration. Actual records differ by person, work, institution, date and unit. No personal data is saved.'], 'https://www.metmuseum.org/toah/works-of-art/1988.433.1');
    } else if (mode === 'evidence') {
      var claim = field(root, 'claim').trim(), kind = field(root, 'kind'), ref = field(root, 'reference').trim();
      if (!claim) result(root, 'Add a claim first', ['Write one specific claim, then record what kind of evidence you have and where it comes from.']);
      else result(root, 'Evidence note · ' + kind, ['Claim: ' + claim, 'Evidence type: ' + kind + '. This label does not score truth or certainty; a source can be incomplete, later, contested or context-dependent.', 'Reference: ' + (ref || 'not supplied'), 'Keep the distinction between an excavated object, a contemporary inscription, a later copy, a literary tradition and a modern interpretation visible.']);
    } else if (mode === 'gilgamesh') {
      var layer = field(root, 'layer'), data = {
        'King and city': 'Gilgamesh/Bilgames is associated by tradition with Uruk. The Met notes that no contemporary information about him is known; historicity remains uncertain.',
        'Sumerian tales': 'Five Sumerian Gilgamesh stories survive in Old Babylonian school copies, according to the Met. Their surviving copy date is not the same as the date of an imagined event.',
        'Akkadian epic': 'The Akkadian epic is a later literary composition with its own textual history. It is not a direct contemporary biography of a securely documented king.'
      };
      result(root, layer, [data[layer], 'Separate the proposed setting, the composition, the surviving manuscript/copy, and modern interpretation.'], 'https://www.metmuseum.org/essays/gilgamesh');
    } else if (mode === 'standard') {
      var side = field(root, 'side'), details = side === 'War panel'
        ? 'The British Museum describes soldiers, wagons, prisoners and a larger figure commonly read as the ruler. These are depictions on an object, not a neutral photograph of an actual battle.'
        : 'The British Museum describes people carrying goods and animals and a banquet with a musician. “Tribute”, “booty” and the role of the object involve interpretation.';
      result(root, side + ' · Standard of Ur', [details, 'Museum date: Early Dynastic III, about 2550–2400 BCE. Materials include shell, red limestone and lapis lazuli inlay. The object’s original function is unknown; “standard” is a conventional name.'], 'https://www.britishmuseum.org/collection/object/W_1928-1010-3');
    } else if (mode === 'citation') {
      var title = field(root, 'title').trim(), institution = field(root, 'institution').trim(), url = field(root, 'url').trim(), date = field(root, 'accessed').trim();
      var out = root.querySelector('[data-result]'); clear(out); add(out, 'h3', 'Research note');
      add(out, 'p', 'Source: ' + (institution || '[institution]') + '. “' + (title || '[title]') + '.” ' + (date ? 'Accessed ' + date + '. ' : '') + (url || '[URL]'));
      add(out, 'p', 'Before relying on it, record whether this is a primary object/text, a museum interpretation, a reference work or a later retelling. Check the object ID, period label and date range on the source itself.');
      if (/^https?:\/\//i.test(url)) sourceLink(out, url, 'Open entered source');
    }
  }
  ROOTS.forEach(function (root) {
    var form = root.querySelector('form');
    if (!form) return;
    form.addEventListener('input', function () { render(root); });
    form.addEventListener('change', function () { render(root); });
    form.addEventListener('submit', function (event) { event.preventDefault(); render(root); });
    render(root);
  });
})();
