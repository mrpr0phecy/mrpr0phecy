/* Progressive enhancement for the static, source-linked by-product guide. */
(() => {
  'use strict';

  const MAX_INPUT = 1e12;
  const MAX_SCREENING_AMOUNT = Number.MAX_SAFE_INTEGER;
  const $ = (id) => document.getElementById(id);
  const state = { result: null };
  let cards = [];

  function normalized(value) {
    return String(value || '')
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLocaleLowerCase();
  }

  function filterMaterials() {
    const query = normalized($('materialSearch').value.trim());
    const category = $('materialCategory').value;
    let shown = 0;

    for (const card of cards) {
      const categoryMatches = category === 'all' || card.dataset.category === category;
      const searchSpace = normalized((card.dataset.keywords || '') + ' ' + card.textContent);
      const terms = query.split(/\s+/).filter(Boolean);
      const queryMatches = terms.length === 0 || terms.every((term) => searchSpace.includes(term));
      const visible = categoryMatches && queryMatches;
      card.hidden = !visible;
      if (visible) shown += 1;
    }

    $('materialCount').textContent = shown === cards.length
      ? cards.length + ' source-linked examples shown. This starter library is not a complete list of global farm materials.'
      : shown === 0
        ? 'No source-linked examples match those filters. Try a broader search or choose all material streams.'
        : shown + ' of ' + cards.length + ' source-linked examples shown. This starter library is not a complete list of global farm materials.';
    $('materialEmpty').hidden = shown !== 0;
  }

  function formatAmount(value, currency) {
    let formatted;
    try {
      formatted = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(value);
    } catch (error) {
      formatted = String(Math.round(value * 100) / 100);
    }
    return currency + ' ' + formatted;
  }

  function setStatus(message, isError = false) {
    const status = $('assessmentStatus');
    status.textContent = message;
    status.classList.toggle('is-error', isError);
  }

  function showBlankResult(message, isError = false) {
    $('netbackValue').textContent = '—';
    $('grossValue').textContent = '—';
    $('routeCosts').textContent = '—';
    $('currentUseValue').textContent = '—';
    $('avoidedCostValue').textContent = '—';
    setStatus(message, isError);
  }

  function resetCalculatedResult(message) {
    state.result = null;
    showBlankResult(message || 'No values are assumed. Enter every added cost and current-use value; use a local quote and enter zero only when checked.');
  }

  function parseNumber(id, label, options = {}) {
    const field = $(id);
    const raw = field.value.trim();
    if (!raw && options.optional) return 0;
    if (!raw) throw { field: id, message: 'Enter ' + label + ' using your local estimate or quote.' };

    const value = Number(raw);
    if (!Number.isFinite(value)) throw { field: id, message: label + ' must be a finite number.' };
    const minimum = options.min ?? 0;
    if (value < minimum) throw { field: id, message: label + ' must be at least ' + minimum + '.' };
    if (value > MAX_INPUT) throw { field: id, message: label + ' is above this worksheet’s input limit; split the batch and calculate it separately.' };
    return value;
  }

  function collectInputs() {
    const material = $('assessmentMaterial').value.trim();
    const route = $('assessmentRoute').value.trim();
    if (!material) throw { field: 'assessmentMaterial', message: 'Name the material or by-product you are assessing.' };
    if (!route) throw { field: 'assessmentRoute', message: 'Describe the product or route being tested.' };

    const quantity = parseNumber('assessmentQuantity', 'the saleable output or replacement quantity', { min: 0.000001 });
    const unitValue = parseNumber('assessmentUnitValue', 'a local quoted value per same unit');
    const currency = $('assessmentCurrency').value.trim().toUpperCase();
    if (!/^[A-Z]{3}$/.test(currency)) {
      throw { field: 'assessmentCurrency', message: 'Enter a three-letter currency code and use it consistently for every amount.' };
    }

    const costs = {
      collection: parseNumber('assessmentCollection', 'collection, sorting and loading costs'),
      processing: parseNumber('assessmentProcessing', 'processing, drying or treatment costs'),
      quality: parseNumber('assessmentQuality', 'testing, compliance and packaging costs'),
      logistics: parseNumber('assessmentLogistics', 'storage, transport and marketing costs')
    };
    const currentUseValue = parseNumber('assessmentCurrentUse', 'the value of your best current use');
    const avoidedCost = parseNumber('assessmentAvoidedCost', 'the disposal cost genuinely avoided', { optional: true });

    const grossValue = quantity * unitValue;
    const routeCosts = Object.values(costs).reduce((sum, value) => sum + value, 0);
    const netback = grossValue - routeCosts - currentUseValue + avoidedCost;
    const amounts = [grossValue, routeCosts, currentUseValue, avoidedCost, netback];
    if (amounts.some((value) => !Number.isFinite(value) || Math.abs(value) > MAX_SCREENING_AMOUNT)) {
      throw { field: 'assessmentQuantity', message: 'These values exceed the worksheet’s reliable arithmetic range. Split the batch or use a more suitable accounting tool.' };
    }

    return {
      material,
      route,
      quantity,
      unit: $('assessmentUnit').value,
      unitValue,
      currency,
      costs,
      currentUseValue,
      avoidedCost,
      grossValue,
      routeCosts,
      netback
    };
  }

  function calculate(event) {
    event.preventDefault();
    state.result = null;
    let inputs;
    try {
      inputs = collectInputs();
    } catch (error) {
      showBlankResult(error.message || 'Check the values and try again.', true);
      const field = error.field && $(error.field);
      if (field && typeof field.focus === 'function') field.focus();
      return;
    }

    state.result = inputs;
    $('assessmentCurrency').value = inputs.currency;
    const direction = inputs.netback < 0 ? 'below zero' : 'at or above zero';
    showBlankResult('With only the values you entered, the screening estimate is ' + direction + '. Check the quote, saleable yield, costs and safeguards locally; this is not proof of a buyer or profit.');
    $('netbackValue').textContent = formatAmount(inputs.netback, inputs.currency);
    $('grossValue').textContent = formatAmount(inputs.grossValue, inputs.currency);
    $('routeCosts').textContent = formatAmount(inputs.routeCosts, inputs.currency);
    $('currentUseValue').textContent = formatAmount(inputs.currentUseValue, inputs.currency);
    $('avoidedCostValue').textContent = formatAmount(inputs.avoidedCost, inputs.currency);
  }

  function resetForm(event) {
    state.result = null;
    if (event && event.type === 'reset') {
      showBlankResult('Entries cleared. Nothing was uploaded or stored by this page.');
    }
  }

  function invalidateResult(event) {
    if (event && event.target && event.target.id === 'assessmentPrivacyConfirmed') return;
    if (event && event.target && ['assessmentMaterial', 'assessmentRoute'].includes(event.target.id)) {
      $('assessmentPrivacyConfirmed').checked = false;
    }
    if (!state.result) return;
    resetCalculatedResult('Inputs changed. Calculate again to update the screening estimate.');
  }

  function selectRoute(button) {
    const preservedCurrency = $('assessmentCurrency').value;
    const fieldsToClear = [
      'assessmentQuantity', 'assessmentUnitValue', 'assessmentCollection', 'assessmentProcessing',
      'assessmentQuality', 'assessmentLogistics', 'assessmentCurrentUse', 'assessmentAvoidedCost'
    ];
    for (const id of fieldsToClear) $(id).value = '';
    $('assessmentUnit').value = 'kg';
    $('assessmentMaterial').value = button.dataset.assessMaterial || '';
    $('assessmentRoute').value = button.dataset.assessRoute || '';
    $('assessmentCurrency').value = preservedCurrency;
    $('assessmentPrivacyConfirmed').checked = false;
    resetCalculatedResult('Material and route selected. Quantity and cost entries were cleared so old estimates are not carried across; verify a local quote and re-enter your figures.');
    const section = $('value-checker');
    if (section && typeof section.scrollIntoView === 'function') {
      let behavior = 'smooth';
      try { if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) behavior = 'auto'; } catch (error) { /* optional media-query support */ }
      section.scrollIntoView({ behavior, block: 'start' });
    }
    $('assessmentQuantity').focus({ preventScroll: true });
  }

  function nullableNumber(id) {
    const raw = $(id).value.trim();
    if (!raw) return null;
    const value = Number(raw);
    return Number.isFinite(value) ? value : null;
  }

  function worksheetRecord() {
    const input = {
      material: $('assessmentMaterial').value.trim(),
      route: $('assessmentRoute').value.trim(),
      quantity: nullableNumber('assessmentQuantity'),
      unit: $('assessmentUnit').value,
      quotedValuePerUnit: nullableNumber('assessmentUnitValue'),
      currencyCode: $('assessmentCurrency').value.trim().toUpperCase() || null,
      addedCosts: {
        collectionSortingLoading: nullableNumber('assessmentCollection'),
        processingDryingTreatment: nullableNumber('assessmentProcessing'),
        testingCompliancePackaging: nullableNumber('assessmentQuality'),
        storageTransportMarketing: nullableNumber('assessmentLogistics')
      },
      valueOfCurrentUseForgone: nullableNumber('assessmentCurrentUse'),
      disposalCostGenuinelyAvoided: nullableNumber('assessmentAvoidedCost')
    };
    const calculation = state.result ? {
      grossValue: state.result.grossValue,
      totalAddedCosts: state.result.routeCosts,
      currentUseValueForgone: state.result.currentUseValue,
      disposalCostAvoided: state.result.avoidedCost,
      screeningEstimate: state.result.netback,
      currencyCode: state.result.currency,
      formula: 'gross value - added route costs - current-use value forgone + disposal cost genuinely avoided'
    } : null;
    return {
      schemaId: 'fieldwork.farm-byproduct-screening',
      schemaVersion: '1.0.0',
      recordedAt: new Date().toISOString(),
      purpose: 'User-entered screening worksheet; not a market quote, verified buyer or profit forecast.',
      inputs: input,
      calculation,
      privacy: {
        personalDetailsReviewedByUserBeforeDownload: true,
        automaticPersonalInformationDetectionOrRedaction: false,
        uploadedByThisPage: false
      }
    };
  }

  function downloadWorksheet() {
    if (!$('assessmentPrivacyConfirmed').checked) {
      setStatus('Before downloading, review the material and route text for names, contact details, precise locations and confidential buyer information. This page does not detect or redact them.', true);
      $('assessmentPrivacyConfirmed').focus();
      return;
    }
    if (!window.URL || typeof window.URL.createObjectURL !== 'function') {
      setStatus('This browser cannot create a local worksheet download. Your entries remain on this page and have not been uploaded.', true);
      return;
    }

    const data = JSON.stringify(worksheetRecord(), null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'farm-byproduct-screening-' + new Date().toISOString().slice(0, 10) + '.json';
    link.hidden = true;
    document.body.appendChild(link);
    link.click();
    link.remove();
    if (typeof window.URL.revokeObjectURL === 'function') window.setTimeout(() => window.URL.revokeObjectURL(url), 0);
    $('opportunityForm').reset();
    resetCalculatedResult('Worksheet downloaded to your device. The form has been cleared; nothing was uploaded or stored by this page.');
  }

  function init() {
    cards = Array.from(document.querySelectorAll('[data-material-card]'));
    const filters = $('materialFilters');
    const form = $('opportunityForm');
    const noScript = document.querySelector('.no-script-note');
    if (filters) filters.hidden = false;
    if (noScript) noScript.hidden = true;
    if (form) form.hidden = false;

    if ($('materialSearch')) $('materialSearch').addEventListener('input', filterMaterials);
    if ($('materialCategory')) $('materialCategory').addEventListener('change', filterMaterials);
    for (const button of document.querySelectorAll('[data-assess-material]')) {
      button.addEventListener('click', () => selectRoute(button));
    }
    if (form) {
      form.addEventListener('submit', calculate);
      form.addEventListener('reset', resetForm);
      form.addEventListener('input', invalidateResult);
      form.addEventListener('change', invalidateResult);
      $('downloadAssessment').addEventListener('click', downloadWorksheet);
    }
    filterMaterials();
    if (window.FIELDWORK_TRANSLATION && typeof window.FIELDWORK_TRANSLATION.init === 'function') {
      window.FIELDWORK_TRANSLATION.init();
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
