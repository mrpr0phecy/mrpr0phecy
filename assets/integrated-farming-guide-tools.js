/* Local guide search, quick actions and an illustrative field-pass sketch. */
(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const toolsToggle = $('guideToolsToggle');
  const toolsMenu = $('guideToolsMenu');
  const toolsRoot = $('guideTools');
  if (!toolsToggle || !toolsMenu || !toolsRoot) return;

  const closeToolsButton = $('closeGuideTools');
  const searchForm = $('guideSearchForm');
  const searchInput = $('guideSearchInput');
  const clearSearchButton = $('clearGuideSearch');
  const searchStatus = $('guideSearchStatus');
  const searchResults = $('guideSearchResults');
  let generatedSearchTarget = 0;

  function setToolsOpen(open, returnFocus = false) {
    toolsMenu.hidden = !open;
    toolsToggle.setAttribute('aria-expanded', String(open));
    toolsToggle.setAttribute('aria-label', open ? 'Close guide tools' : 'Open guide tools');
    if (open) {
      const nav = $('mainNav');
      const navToggle = $('navToggle');
      if (nav) nav.classList.remove('is-open');
      if (navToggle) {
        navToggle.setAttribute('aria-expanded', 'false');
        navToggle.setAttribute('aria-label', 'Open navigation');
      }
      if (searchInput) searchInput.focus();
    } else if (returnFocus) {
      toolsToggle.focus();
    }
  }

  toolsToggle.addEventListener('click', () => setToolsOpen(toolsMenu.hidden));
  if (closeToolsButton) closeToolsButton.addEventListener('click', () => setToolsOpen(false, true));
  const navToggle = $('navToggle');
  if (navToggle) navToggle.addEventListener('click', () => {
    if (!toolsMenu.hidden) setToolsOpen(false);
  });
  document.addEventListener('click', (event) => {
    if (!toolsMenu.hidden && !toolsRoot.contains(event.target)) setToolsOpen(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !toolsMenu.hidden) setToolsOpen(false, true);
  });
  toolsMenu.addEventListener('click', (event) => {
    if (event.target.closest('a[href^="#"]')) setToolsOpen(false);
  });

  function normalize(value) {
    return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  }

  const SEARCH_SYNONYMS = {
    fertilizer: ['fertilizer', 'fertiliser'], fertiliser: ['fertiliser', 'fertilizer'],
    plow: ['plow', 'plough'], plough: ['plough', 'plow'],
    vaccine: ['vaccine', 'vaccines', 'vaccination', 'vaccinations'],
    vaccines: ['vaccines', 'vaccine', 'vaccination', 'vaccinations'],
    vaccination: ['vaccination', 'vaccinations', 'vaccine', 'vaccines'],
    vaccinations: ['vaccinations', 'vaccination', 'vaccines', 'vaccine'],
    vitamin: ['vitamin', 'vitamins'], vitamins: ['vitamins', 'vitamin'],
    equipment: ['equipment', 'machinery', 'machine', 'machines', 'tools'],
    machinery: ['machinery', 'equipment', 'machine', 'machines', 'mechanisation', 'mechanization'],
    mechanisation: ['mechanisation', 'mechanization', 'machinery', 'equipment'],
    mechanization: ['mechanization', 'mechanisation', 'machinery', 'equipment'],
    greenhouse: ['greenhouse', 'greenhouses', 'glasshouse', 'glasshouses', 'polytunnel', 'protected growing'],
    glasshouse: ['glasshouse', 'glasshouses', 'greenhouse', 'greenhouses'],
    polytunnel: ['polytunnel', 'polytunnels', 'high tunnel', 'greenhouse'],
    clothing: ['clothing', 'clothes', 'workwear', 'garments', 'uniform'],
    clothes: ['clothes', 'clothing', 'workwear', 'garments'],
    ppe: ['ppe', 'personal protective equipment', 'protective clothing', 'gloves', 'respirator'],
    tractor: ['tractor', 'tractors', 'machinery', 'equipment', 'pto', 'rollover'],
    tractors: ['tractors', 'tractor', 'machinery', 'equipment', 'pto', 'rollover']
  };

  function sectionTitleFor(node) {
    const section = node.closest('main section[id]');
    if (!section) return 'Guide';
    const heading = section.querySelector('h2, h3');
    return heading ? heading.textContent.replace(/\s+/g, ' ').trim() : section.id;
  }

  function makeSnippet(text, terms) {
    const plain = text.replace(/\s+/g, ' ').trim();
    const lower = plain.toLowerCase();
    let first = -1;
    for (const term of terms) {
      const position = lower.indexOf(term.toLowerCase());
      if (position >= 0 && (first < 0 || position < first)) first = position;
    }
    if (first < 0 || plain.length <= 150) return plain.slice(0, 150) + (plain.length > 150 ? '…' : '');
    const start = Math.max(0, first - 56);
    const end = Math.min(plain.length, first + 96);
    return (start ? '…' : '') + plain.slice(start, end) + (end < plain.length ? '…' : '');
  }

  function targetIdFor(node) {
    if (!node.id) {
      generatedSearchTarget += 1;
      node.id = 'guide-search-result-' + generatedSearchTarget;
      node.dataset.guideSearchTarget = 'true';
    }
    return node.id;
  }

  function runGuideSearch() {
    if (!searchInput || !searchStatus || !searchResults) return;
    const query = searchInput.value.trim();
    const terms = normalize(query).split(/\s+/).filter(Boolean);
    const termOptions = terms.map((term) => SEARCH_SYNONYMS[term] || [term]);
    searchResults.replaceChildren();
    if (terms.join('').length < 2) {
      searchResults.hidden = true;
      searchStatus.textContent = 'Search crop stages, machinery, worker safety, clothing, greenhouses, animal care and storage. Results stay local on this device.';
      return;
    }

    const candidates = Array.from(document.querySelectorAll(
      'main h2, main h3, main h4, main p, main li, main dt, main dd, main figcaption'
    )).filter((node) => {
      if (!node.textContent.trim() || node.closest('[hidden], [aria-hidden="true"], noscript')) return false;
      return node.textContent.trim().length <= 3000;
    });
    const matches = [];
    candidates.forEach((node, index) => {
      const text = node.textContent.replace(/\s+/g, ' ').trim();
      const normalizedText = normalize(text);
      if (!termOptions.every((options) => options.some((term) => normalizedText.includes(term)))) return;
      const matchedTerms = termOptions.flatMap((options) => options.filter((term) => normalizedText.includes(term)));
      const tag = node.tagName.toLowerCase();
      const score = (tag === 'h2' ? 14 : tag === 'h3' ? 11 : tag === 'h4' ? 8 : tag === 'dt' ? 5 : 0)
        + (normalizedText.includes(normalize(query)) ? 6 : 0)
        + matchedTerms.reduce((total, term) => total + Math.min(3, normalizedText.split(term).length - 1), 0);
      matches.push({ node, index, text, score, section: sectionTitleFor(node), matchedTerms });
    });
    matches.sort((a, b) => b.score - a.score || a.index - b.index);
    const shown = matches.slice(0, 7);

    if (!shown.length) {
      searchResults.hidden = true;
      searchStatus.textContent = 'No guide matches for “' + query + '”. Try a crop, machine, safety topic or system in fewer words.';
      return;
    }

    for (const match of shown) {
      const item = document.createElement('li');
      const link = document.createElement('a');
      link.href = '#' + targetIdFor(match.node);
      const section = document.createElement('span');
      section.className = 'guide-search-section';
      section.textContent = match.section;
      const snippet = document.createElement('span');
      snippet.className = 'guide-search-snippet';
      snippet.textContent = makeSnippet(match.text, match.matchedTerms);
      link.append(section, snippet);
      item.append(link);
      searchResults.append(item);
    }
    searchResults.hidden = false;
    searchStatus.textContent = matches.length + ' matching passage' + (matches.length === 1 ? '' : 's') + ' for “' + query + '”. Open a result to jump to it; nothing is sent or saved.';
  }

  if (searchForm) searchForm.addEventListener('submit', (event) => {
    event.preventDefault();
    runGuideSearch();
  });
  if (searchInput) searchInput.addEventListener('input', runGuideSearch);
  if (clearSearchButton) clearSearchButton.addEventListener('click', () => {
    searchInput.value = '';
    runGuideSearch();
    searchInput.focus();
  });
  const printButton = $('printGuideButton');
  if (printButton) printButton.addEventListener('click', () => window.print());

  /* The sketch shows lane direction only. It does not use location or soil maps. */
  const routeSvg = $('fieldPlanSvg');
  const routePasses = $('fieldPlanPasses');
  const routeBoundary = $('fieldPlanBoundary');
  const routeEntry = $('fieldPlanEntry');
  const routeStatus = $('fieldPlanStatus');
  const routePassCount = $('fieldPlanPassCount');
  const routeTag = $('fieldPlanTag');
  const routeReset = $('resetFieldPlan');
  if (!routeSvg || !routePasses || !routeBoundary || !routeStatus || !routePassCount) return;

  const svgNS = 'http://www.w3.org/2000/svg';
  const fieldInputs = ['fieldShape', 'fieldPattern', 'fieldDirection', 'fieldSlope', 'fieldCondition', 'fieldLength', 'fieldWidth', 'fieldImplementWidth']
    .map($).filter(Boolean);
  let fieldPlanEdited = false;

  const SHAPES = {
    rectangle: [[82, 66], [558, 66], [558, 326], [82, 326]],
    trapezoid: [[126, 66], [532, 66], [588, 326], [74, 326]],
    irregular: [[105, 66], [546, 81], [574, 178], [527, 326], [92, 305], [67, 170]],
    lshape: [[82, 66], [558, 66], [558, 169], [360, 169], [360, 326], [82, 326]]
  };
  const SHAPE_LABELS = {
    rectangle: 'rectangular boundary', trapezoid: 'tapered boundary',
    irregular: 'irregular boundary', lshape: 'L-shaped boundary'
  };
  const PATTERN_LABELS = {
    seedbed: 'plough / seedbed passes', rows: 'crop rows or raised beds',
    broadacre: 'broad-acre / cover-crop passes', orchard: 'orchard or perennial lanes'
  };

  function intersectionsAt(points, axis, coordinate) {
    const values = [];
    for (let index = 0; index < points.length; index += 1) {
      const first = points[index];
      const second = points[(index + 1) % points.length];
      const a = axis === 'horizontal' ? first.y : first.x;
      const b = axis === 'horizontal' ? second.y : second.x;
      if (!((a <= coordinate && b > coordinate) || (b <= coordinate && a > coordinate))) continue;
      const otherA = axis === 'horizontal' ? first.x : first.y;
      const otherB = axis === 'horizontal' ? second.x : second.y;
      values.push(otherA + ((coordinate - a) / (b - a)) * (otherB - otherA));
    }
    return values.sort((a, b) => a - b);
  }

  function addPassLine(x1, y1, x2, y2, index, pattern) {
    const line = document.createElementNS(svgNS, 'line');
    line.setAttribute('x1', String(x1));
    line.setAttribute('y1', String(y1));
    line.setAttribute('x2', String(x2));
    line.setAttribute('y2', String(y2));
    line.setAttribute('class', 'field-plan-pass');
    line.setAttribute('data-lane', String(index + 1));
    line.setAttribute('stroke', pattern === 'orchard' ? '#e7c57b' : '#c9e697');
    line.setAttribute('stroke-width', pattern === 'rows' ? '2.2' : '3');
    line.setAttribute('stroke-linecap', 'round');
    line.setAttribute('stroke-opacity', '0.88');
    if (pattern === 'rows') line.setAttribute('stroke-dasharray', '6 3');
    if (pattern === 'orchard') line.setAttribute('stroke-dasharray', '2 5');
    line.setAttribute('marker-end', 'url(#fieldPlanArrow)');
    routePasses.append(line);
  }

  function updateFieldPlan() {
    const shape = $('fieldShape').value || 'rectangle';
    const pattern = $('fieldPattern').value || 'seedbed';
    const direction = $('fieldDirection').value || 'long-axis';
    const slope = $('fieldSlope').value || 'level';
    const condition = $('fieldCondition').value || 'workable';
    const length = Number($('fieldLength').value);
    const width = Number($('fieldWidth').value);
    const implementWidth = Number($('fieldImplementWidth').value);
    const dimensionsValid = [length, width, implementWidth].every(Number.isFinite)
      && length > 0 && width > 0 && implementWidth > 0
      && length <= 5000 && width <= 5000 && implementWidth <= 100;
    const polygon = (SHAPES[shape] || SHAPES.rectangle).map(([x, y]) => ({ x, y }));
    const polygonPath = polygon.map((point, index) => (index ? 'L' : 'M') + point.x + ' ' + point.y).join(' ') + ' Z';
    routeBoundary.setAttribute('d', polygonPath);
    routePasses.replaceChildren();
    if (routeTag) routeTag.textContent = fieldPlanEdited ? 'EDITABLE DRAFT' : 'ILLUSTRATIVE EXAMPLE';
    if (routeEntry) routeEntry.setAttribute('transform', shape === 'lshape' ? 'translate(14 0)' : '');
    routeSvg.setAttribute('aria-label', 'Illustrative ' + (SHAPE_LABELS[shape] || 'field boundary') + ' with ' + (fieldPlanEdited ? 'a draft' : 'an example') + ' pass layout. It is not a surveyed or GPS route.');

    if (!dimensionsValid) {
      routePassCount.textContent = '—';
      routeStatus.textContent = 'Enter positive field dimensions and a machine working width to sketch a pass pattern. These values are not checked against a real boundary.';
      return;
    }
    if (condition === 'wet') {
      routePassCount.textContent = 'PAUSE';
      routeStatus.textContent = 'No passes drawn. Soft, saturated or waterlogged soil can rut and compact under traffic. Wait until the field is workable for its soil type; check drainage and local advice rather than ploughing wet ground.';
      return;
    }
    if (slope === 'steep' || slope === 'unknown') {
      routePassCount.textContent = 'SURVEY';
      routeStatus.textContent = 'No route drawn. ' + (slope === 'steep' ? 'Steep ground needs a site-specific soil and water plan.' : 'The slope and safe contour are not known.') + ' Ask local soil-conservation or extension staff to mark safe travel lines, waterways and outlets before planning machinery passes.';
      return;
    }

    const horizontal = direction !== 'across-long-axis';
    const span = horizontal ? width : length;
    const laneCount = Math.max(1, Math.ceil(span / implementWidth));
    const visualLaneCount = Math.min(laneCount, 44);
    const xs = polygon.map((point) => point.x);
    const ys = polygon.map((point) => point.y);
    const minX = Math.min(...xs); const maxX = Math.max(...xs);
    const minY = Math.min(...ys); const maxY = Math.max(...ys);
    const patternSpan = horizontal ? maxY - minY : maxX - minX;
    for (let index = 0; index < visualLaneCount; index += 1) {
      const coordinate = (horizontal ? minY : minX) + patternSpan * (index + 1) / (visualLaneCount + 1);
      const crossings = intersectionsAt(polygon, horizontal ? 'horizontal' : 'vertical', coordinate);
      for (let segment = 0; segment + 1 < crossings.length; segment += 2) {
        const start = crossings[segment];
        const end = crossings[segment + 1];
        const reverse = index % 2 === 1;
        if (horizontal) addPassLine(reverse ? end : start, coordinate, reverse ? start : end, coordinate, index, pattern);
        else addPassLine(coordinate, reverse ? end : start, coordinate, reverse ? start : end, index, pattern);
      }
    }
    const countText = '≈' + laneCount;
    routePassCount.textContent = countText + ' lanes';
    const roundedLength = Math.round(length);
    const roundedWidth = Math.round(width);
    let guidance = countText + ' lane sweeps across the selected ' + Math.round(span) + ' m span, using a ' + implementWidth + ' m working width; dimensions entered: about ' + roundedLength + ' × ' + roundedWidth + ' m. This rough count ignores overlap, partial widths, turns, headlands, obstacles and field access.';
    guidance += ' Pattern: ' + (PATTERN_LABELS[pattern] || PATTERN_LABELS.seedbed) + ' on a ' + (SHAPE_LABELS[shape] || 'field') + '.';
    if (direction === 'contour') guidance += ' Contour mode only sketches parallel bands; no contour, bearing, elevation or waterway has been measured.';
    if (slope === 'gentle') guidance += ' For a slope, align to a locally surveyed safe contour and outlet; do not treat straight screen lines as a contour.';
    if (laneCount > 44) guidance += ' The illustration is capped at 44 lines for readability; the estimate above is not capped.';
    routeStatus.textContent = guidance;
  }

  fieldInputs.forEach((input) => {
    input.addEventListener(input.type === 'number' ? 'input' : 'change', () => {
      fieldPlanEdited = true;
      updateFieldPlan();
    });
  });
  if (routeReset) routeReset.addEventListener('click', () => {
    $('fieldShape').value = 'rectangle';
    $('fieldPattern').value = 'seedbed';
    $('fieldDirection').value = 'long-axis';
    $('fieldSlope').value = 'level';
    $('fieldCondition').value = 'workable';
    $('fieldLength').value = '120';
    $('fieldWidth').value = '60';
    $('fieldImplementWidth').value = '3';
    fieldPlanEdited = false;
    updateFieldPlan();
  });
  updateFieldPlan();
})();
