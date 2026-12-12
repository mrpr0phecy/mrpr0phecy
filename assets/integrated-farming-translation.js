/* Consent-gated Google Translate controls with privacy-preserving language hints for shared pages. */
(() => {
  'use strict';

  const CONSENT_KEY = 'fieldwork-google-translate-consent-v1';
  const LANGUAGE_KEY = 'fieldwork-google-translate-language-v1';
  const SOURCE_LANGUAGE = 'en';
  const SOURCE_DOCUMENT_LANGUAGE = 'en-GB';
  const GOOGLE_TRANSLATE_URL = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
  const $ = (id) => document.getElementById(id);
  const state = {
    alpha2: '', countrySource: '', countryDetail: '', suggestion: null, consented: false, manualLanguage: '',
    combo: null, widgetReady: false, widgetConstructed: false, script: null, loading: false,
    applying: false, pendingTarget: null, initialized: false
  };

  function setStatus(message) {
    const node = $('translationStatus');
    if (node) node.textContent = message;
  }

  function readStorage(key) {
    try { return window.localStorage.getItem(key) || ''; } catch (error) { return ''; }
  }

  function writeStorage(key, value) {
    try { window.localStorage.setItem(key, value); } catch (error) { /* translation remains available for this visit */ }
  }

  function removeStorage(key) {
    try { window.localStorage.removeItem(key); } catch (error) { /* optional browser storage */ }
  }

  function fromLanguageTag(tag, source) {
    const value = String(tag || '').trim().replace(/_/g, '-');
    if (!value) return null;
    try {
      const locale = new Intl.Locale(value);
      if (!locale.language || locale.language === 'und') return null;
      return { code: locale.language.toLowerCase(), tag: locale.toString(), source, originalTag: value };
    } catch (error) {
      const code = value.split('-')[0].toLowerCase();
      return /^[a-z]{2,3}$/.test(code) && code !== 'und' ? { code, tag: code, source, originalTag: value } : null;
    }
  }

  function languageName(target) {
    const code = typeof target === 'string' ? target : (target && (target.code || target.tag)) || SOURCE_LANGUAGE;
    const displayTag = typeof target === 'object' && target && target.code === 'zh' && target.tag ? target.tag : code;
    const preferences = Array.isArray(navigator.languages) && navigator.languages.length
      ? navigator.languages.filter(Boolean)
      : [navigator.language || 'en-GB'];
    try {
      return new Intl.DisplayNames(preferences, { type: 'language' }).of(displayTag) || displayTag;
    } catch (error) {
      try { return new Intl.DisplayNames(['en-GB'], { type: 'language' }).of(displayTag) || displayTag; }
      catch (ignored) { return displayTag; }
    }
  }

  function browserLanguage() {
    const tags = Array.isArray(navigator.languages) && navigator.languages.length
      ? navigator.languages
      : [navigator.language || ''];
    for (const tag of tags) {
      const target = fromLanguageTag(tag, 'browser');
      if (target) return target;
    }
    return null;
  }

  function countryLanguage() {
    if (!/^[A-Z]{2}$/.test(state.alpha2) || state.countrySource === 'fallback') return null;
    try {
      const locale = new Intl.Locale('und-' + state.alpha2).maximize();
      if (!locale.language || locale.language === 'und') return null;
      return { code: locale.language.toLowerCase(), tag: locale.toString(), source: 'country', originalTag: state.alpha2 };
    } catch (error) {
      return null;
    }
  }

  function detectDeviceCountry() {
    const support = window.FIELDWORK_COUNTRY_SUPPORT || {};
    let timeZone = '';
    try { timeZone = new Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (error) { /* no time-zone hint */ }
    const timeZoneRegion = support.timeZonesByRegion && support.timeZonesByRegion[timeZone];
    if (/^[A-Z]{2}$/.test(String(timeZoneRegion || ''))) {
      return { alpha2: String(timeZoneRegion), source: 'timezone', detail: timeZone };
    }

    const tags = [];
    if (Array.isArray(navigator.languages)) tags.push(...navigator.languages);
    if (navigator.language) tags.push(navigator.language);
    for (const tag of tags) {
      try {
        const region = new Intl.Locale(String(tag)).region;
        if (region && /^[A-Z]{2}$/.test(region)) return { alpha2: region, source: 'locale', detail: String(tag) };
      } catch (error) { /* ignore malformed or generic language tags */ }
    }
    return null;
  }

  function getSuggestion() {
    const browser = browserLanguage();
    if (browser && browser.code !== SOURCE_LANGUAGE) return browser;

    // When the browser is already set to this page's English, a non-English
    // country hint can still offer a useful opt-in suggestion. Never auto-translate.
    const country = countryLanguage();
    if (country && country.code !== SOURCE_LANGUAGE) return country;
    return browser || country || fromLanguageTag(SOURCE_DOCUMENT_LANGUAGE, 'fallback');
  }

  function countryName() {
    if (!state.alpha2) return 'the selected country';
    try { return new Intl.DisplayNames(['en-GB'], { type: 'region' }).of(state.alpha2) || state.alpha2; }
    catch (error) { return state.alpha2; }
  }

  function countryHintDescription() {
    const name = countryName();
    if (state.countrySource === 'timezone') {
      return 'Your device time zone' + (state.countryDetail ? ' (' + state.countryDetail + ')' : '') + ' suggests ' + name;
    }
    if (state.countrySource === 'locale') {
      return 'Your browser region' + (state.countryDetail ? ' (' + state.countryDetail + ')' : '') + ' suggests ' + name;
    }
    if (state.countrySource === 'saved') return 'Your saved country preference is ' + name;
    if (state.countrySource === 'manual') return 'Your selected country is ' + name;
    return 'The country context is ' + name;
  }

  function renderSuggestion() {
    state.suggestion = getSuggestion();
    const target = state.suggestion;
    const name = languageName(target);
    const translateButton = $('translateSuggestedButton');
    const chooseButton = $('chooseLanguageButton');
    if (translateButton) {
      const buttonName = target && target.code === 'id' ? 'Indonesian (Bahasa Indonesia)' : name;
      translateButton.hidden = !target || target.code === SOURCE_LANGUAGE || state.widgetReady;
      const label = translateButton.querySelector('[data-translate-label]');
      if (label) label.textContent = 'Translate to ' + buttonName;
      else translateButton.textContent = 'Translate to ' + buttonName;
    }
    if (chooseButton && !state.widgetReady) {
      const label = target && target.code !== SOURCE_LANGUAGE ? 'Choose another language' : 'Choose a language';
      const labelNode = chooseButton.querySelector('[data-language-label]');
      if (labelNode) labelNode.textContent = label;
      else chooseButton.textContent = label;
    }

    if (!state.widgetReady && !state.loading) {
      if (target.source === 'browser' && target.code !== SOURCE_LANGUAGE) {
        setStatus('Suggested from your browser language (' + target.originalTag + '): ' + name + '. Google Translate stays off until you choose to use it; no pop-up appears automatically.');
      } else if (target.source === 'country') {
        setStatus(countryHintDescription() + ', so ' + name + ' is suggested. This is only a hint; no GPS or IP lookup is used. Choose another language if you prefer. Google Translate stays off until you opt in; no pop-up appears automatically.');
      } else if (target.source === 'browser') {
        setStatus('Your browser language is English. Choose a language below if you prefer another; Google Translate stays off until you opt in. No pop-up appears automatically.');
      } else {
        setStatus('No browser or device-region language hint was available. The page remains in English; choose a language below if you want to translate it. Google Translate stays off until you opt in.');
      }
    }
    return target;
  }

  function setDocumentLanguage(code, tag) {
    document.documentElement.lang = code === SOURCE_LANGUAGE ? SOURCE_DOCUMENT_LANGUAGE : (tag || code || SOURCE_LANGUAGE);
  }

  function targetFromCode(code, source = 'manual') {
    if (code === SOURCE_LANGUAGE || !code) return { code: SOURCE_LANGUAGE, tag: SOURCE_DOCUMENT_LANGUAGE, source };
    return fromLanguageTag(code, source) || { code: String(code).split('-')[0], tag: String(code), source };
  }

  function languageCandidates(target) {
    const candidates = [];
    const add = (value) => {
      const normalized = String(value || '').trim().replace(/_/g, '-');
      if (normalized && !candidates.some((item) => item.toLowerCase() === normalized.toLowerCase())) candidates.push(normalized);
    };
    let locale = null;
    try { locale = new Intl.Locale(target.tag || target.code); } catch (error) { /* use language code below */ }
    if (locale) {
      if (locale.language === 'zh') {
        if (locale.script === 'Hant' || ['TW', 'HK', 'MO'].includes(locale.region)) add('zh-TW');
        else if (locale.script === 'Hans' || ['CN', 'SG'].includes(locale.region)) add('zh-CN');
      }
      add(locale.toString());
      if (locale.region) add(locale.language + '-' + locale.region);
      if (locale.script) add(locale.language + '-' + locale.script);
      add(locale.language);
    } else add(target.code);
    return candidates;
  }

  function findGoogleOption(target) {
    if (!state.combo) return null;
    if (target.code === SOURCE_LANGUAGE) return { value: '', label: 'English (original)' };
    const options = Array.from(state.combo.options).filter((option) => option.value);
    for (const candidate of languageCandidates(target)) {
      const match = options.find((option) => option.value.toLowerCase() === candidate.toLowerCase());
      if (match) return match;
    }
    if (target.code !== 'zh') {
      const languageOnly = options.find((option) => option.value.toLowerCase() === target.code.toLowerCase());
      if (languageOnly) return languageOnly;
      const regional = options.find((option) => option.value.toLowerCase().startsWith(target.code.toLowerCase() + '-'));
      if (regional) return regional;
    }
    return null;
  }

  function updateSessionControls() {
    const active = state.consented && state.widgetReady;
    const startActions = $('translationStartActions');
    const menu = $('translationMenu');
    const sessionActions = $('translationSessionActions');
    if (startActions) startActions.hidden = active;
    if (menu) menu.hidden = !active;
    if (sessionActions) sessionActions.hidden = !active;
    const translateButton = $('translateSuggestedButton');
    const chooseButton = $('chooseLanguageButton');
    if (translateButton) translateButton.disabled = state.loading;
    if (chooseButton) chooseButton.disabled = state.loading;
  }

  function applyTarget(target, options = {}) {
    if (!state.combo || !target) return false;
    let option = findGoogleOption(target);
    let usedCountryFallback = false;
    let unavailableBrowserLanguage = '';
    if (!option && options.allowCountryFallback && target.source === 'browser') {
      const fallback = countryLanguage();
      if (fallback && fallback.code !== target.code) {
        const fallbackOption = findGoogleOption(fallback);
        if (fallbackOption) {
          unavailableBrowserLanguage = target.originalTag || target.code;
          state.suggestion = fallback;
          usedCountryFallback = true;
          target = fallback;
          option = fallbackOption;
        }
      }
    }
    if (!option) {
      setStatus('Google Translate does not list ' + languageName(target) + '. The page is still in English; choose a language from the menu.');
      return false;
    }
    state.applying = true;
    try {
      state.combo.value = option.value;
      state.combo.dispatchEvent(new Event('change', { bubbles: true }));
    } finally {
      state.applying = false;
    }
    setDocumentLanguage(target.code, target.tag);
    state.pendingTarget = null;
    setStatus(target.code === SOURCE_LANGUAGE
      ? 'Showing the original English page. Choose a language above whenever you want to translate it.'
      : (usedCountryFallback ? 'Your browser language (' + unavailableBrowserLanguage + ') was unavailable, so Google Translate is using the country-based suggestion: ' : 'Google Translate is translating the page to ') + languageName(target) + '. Country language is only a starting point; machine translation may be inaccurate. Check crop and legal guidance against the original sources.');
    return true;
  }

  function handleGoogleLanguageChange() {
    if (!state.combo) return;
    const value = state.combo.value || SOURCE_LANGUAGE;
    const target = targetFromCode(value, 'manual');
    setDocumentLanguage(target.code, target.tag);
    if (!state.applying) {
      state.manualLanguage = value;
      writeStorage(LANGUAGE_KEY, value);
    }
    setStatus(target.code === SOURCE_LANGUAGE
      ? 'Showing the original English page. Your language choice is saved in this browser.'
      : 'Google Translate is translating the page to ' + languageName(target) + '. Machine translation may be inaccurate; check crop and legal guidance against the original sources.');
  }

  function bindGoogleLanguageControl(attempt = 0) {
    const container = $('google_translate_element');
    const combo = container && container.querySelector('select.goog-te-combo');
    if (!combo) {
      if (attempt < 40) {
        window.setTimeout(() => bindGoogleLanguageControl(attempt + 1), 250);
        return;
      }
      failWidget('Google Translate did not provide a language menu. The page is still available in English; try again or use your browser’s translation feature.');
      return;
    }
    state.combo = combo;
    combo.id = 'googleTranslateSelect';
    combo.setAttribute('aria-label', 'Choose the language for this page');
    combo.setAttribute('aria-describedby', 'translationPrivacyNote');
    if (!combo.dataset.fieldworkTranslationBound) {
      combo.dataset.fieldworkTranslationBound = 'true';
      combo.addEventListener('change', handleGoogleLanguageChange);
    }
    state.widgetReady = true;
    state.loading = false;
    updateSessionControls();
    if (!state.consented) {
      setStatus('Google Translate is off. It will not auto-load on future visits unless you enable it again.');
      return;
    }

    let target = state.pendingTarget;
    if (target === false) target = null;
    else if (!target && state.manualLanguage) target = targetFromCode(state.manualLanguage, 'saved');
    else if (!target && state.consented) target = state.suggestion || renderSuggestion();
    if (target) applyTarget(target, { allowCountryFallback: true });
    else setStatus('Google Translate is ready. Choose a language from the menu; your selection stays in this browser.');
  }

  function googleTranslateElementInit() {
    if (state.widgetConstructed) return;
    const Translator = window.google && window.google.translate && window.google.translate.TranslateElement;
    if (typeof Translator !== 'function') {
      failWidget('Google Translate could not start. The page remains available in English; you can retry or use your browser’s translation feature.');
      return;
    }
    try {
      new Translator({ pageLanguage: SOURCE_LANGUAGE, autoDisplay: false }, 'google_translate_element');
      state.widgetConstructed = true;
      window.setTimeout(() => bindGoogleLanguageControl(), 0);
    } catch (error) {
      failWidget('Google Translate could not start. The page remains available in English; you can retry or use your browser’s translation feature.');
    }
  }

  function failWidget(message) {
    state.loading = false;
    state.widgetConstructed = false;
    state.widgetReady = false;
    state.combo = null;
    if (state.script && state.script.parentNode) state.script.parentNode.removeChild(state.script);
    state.script = null;
    const container = $('google_translate_element');
    if (container) container.replaceChildren();
    setStatus(message);
    updateSessionControls();
  }

  function onScriptFailure() {
    failWidget('Google Translate could not be reached. The page remains available in English; check your connection or use your browser’s translation feature.');
  }

  function loadGoogleTranslate(target, intent) {
    state.consented = true;
    writeStorage(CONSENT_KEY, 'google');
    state.pendingTarget = intent === 'choose' ? false : target;
    $('google_translate_element').hidden = false;
    state.loading = true;
    setStatus('Loading Google Translate. The service may process visible page text and network data.');
    updateSessionControls();

    if (state.widgetReady && state.combo) {
      state.loading = false;
      updateSessionControls();
      if (state.pendingTarget && state.pendingTarget !== false) applyTarget(state.pendingTarget, { allowCountryFallback: true });
      else if (state.pendingTarget !== false && state.manualLanguage) applyTarget(targetFromCode(state.manualLanguage, 'saved'));
      else setStatus('Google Translate is ready. Choose a language from the menu.');
      state.pendingTarget = null;
      return;
    }

    if (window.google && window.google.translate && typeof window.google.translate.TranslateElement === 'function') {
      googleTranslateElementInit();
      return;
    }
    if (state.script) return;

    window.googleTranslateElementInit = googleTranslateElementInit;
    const script = document.createElement('script');
    script.src = GOOGLE_TRANSLATE_URL;
    script.async = true;
    script.referrerPolicy = 'strict-origin-when-cross-origin';
    script.onerror = onScriptFailure;
    state.script = script;
    document.head.appendChild(script);
    window.setTimeout(() => {
      if (state.loading && !state.widgetConstructed && !state.widgetReady && state.script === script) onScriptFailure();
    }, 15000);
  }

  function refreshForCountry(alpha2, context = {}) {
    state.alpha2 = String(alpha2 || '').toUpperCase();
    state.countrySource = String(context.source || 'manual');
    state.countryDetail = String(context.detail || '');
    const target = renderSuggestion();
    if (!state.initialized || !state.consented || state.manualLanguage) return;
    if (state.loading && state.pendingTarget && state.pendingTarget !== false) state.pendingTarget = target;
    if (state.widgetReady && target) applyTarget(target, { allowCountryFallback: true });
  }

  function chooseSuggestedLanguage() {
    state.manualLanguage = '';
    removeStorage(LANGUAGE_KEY);
    const target = renderSuggestion();
    if (target && state.combo) applyTarget(target, { allowCountryFallback: true });
    else if (target && target.code !== SOURCE_LANGUAGE) loadGoogleTranslate(target, 'suggested');
    else setStatus('Your browser preference is English, so the original page is already in your preferred language. Choose another language if you want to translate it.');
  }

  function showEnglishOriginal() {
    state.manualLanguage = SOURCE_LANGUAGE;
    writeStorage(LANGUAGE_KEY, SOURCE_LANGUAGE);
    if (state.combo) applyTarget(targetFromCode(SOURCE_LANGUAGE, 'manual'));
    else {
      setDocumentLanguage(SOURCE_LANGUAGE, SOURCE_DOCUMENT_LANGUAGE);
      setStatus('Showing the original English page. Your language choice is saved in this browser.');
    }
  }

  function clearGoogleTranslateCookie() {
    try { document.cookie = 'googtrans=; Max-Age=0; path=/; SameSite=Lax'; } catch (error) { /* browser may block cookie access */ }
  }

  function turnTranslationOff() {
    if (state.combo) applyTarget(targetFromCode(SOURCE_LANGUAGE, 'manual'));
    state.consented = false;
    state.manualLanguage = '';
    state.pendingTarget = false;
    removeStorage(CONSENT_KEY);
    removeStorage(LANGUAGE_KEY);
    clearGoogleTranslateCookie();
    if (state.widgetReady) {
      const menu = $('translationMenu');
      const sessionActions = $('translationSessionActions');
      const startActions = $('translationStartActions');
      if (menu) menu.hidden = true;
      if (sessionActions) sessionActions.hidden = true;
      if (startActions) startActions.hidden = false;
    }
    setDocumentLanguage(SOURCE_LANGUAGE, SOURCE_DOCUMENT_LANGUAGE);
    setStatus('Google Translate is off. It will not auto-load on future visits unless you enable it again.');
    updateSessionControls();
  }

  function init() {
    if (state.initialized) return;
    state.initialized = true;
    if (!state.alpha2) {
      const countryHint = detectDeviceCountry();
      if (countryHint) {
        state.alpha2 = countryHint.alpha2;
        state.countrySource = countryHint.source;
        state.countryDetail = countryHint.detail;
      }
    }
    const translateButton = $('translateSuggestedButton');
    const chooseButton = $('chooseLanguageButton');
    const suggestedButton = $('useSuggestedLanguageButton');
    const originalButton = $('showEnglishOriginalButton');
    const offButton = $('turnGoogleTranslationOffButton');
    if (!translateButton || !chooseButton) return;

    translateButton.addEventListener('click', () => {
      state.manualLanguage = '';
      removeStorage(LANGUAGE_KEY);
      const target = state.suggestion || renderSuggestion();
      if (!target || target.code === SOURCE_LANGUAGE) {
        setStatus('The page is already in English. Choose another language to translate it.');
        return;
      }
      loadGoogleTranslate(target, 'suggested');
    });
    chooseButton.addEventListener('click', () => loadGoogleTranslate(null, 'choose'));
    if (suggestedButton) suggestedButton.addEventListener('click', chooseSuggestedLanguage);
    if (originalButton) originalButton.addEventListener('click', showEnglishOriginal);
    if (offButton) offButton.addEventListener('click', turnTranslationOff);

    const storedConsent = readStorage(CONSENT_KEY) === 'google';
    const storedLanguage = readStorage(LANGUAGE_KEY);
    state.consented = storedConsent;
    state.manualLanguage = storedLanguage;
    const suggestion = renderSuggestion();
    if (storedConsent && storedLanguage === SOURCE_LANGUAGE) {
      setStatus('Showing the original English page, as saved in this browser. Choose another language if you want to translate it.');
    } else if (storedConsent) {
      const target = storedLanguage ? targetFromCode(storedLanguage, 'saved') : suggestion;
      if (target && target.code !== SOURCE_LANGUAGE) loadGoogleTranslate(target, 'suggested');
    }
  }

  window.FIELDWORK_TRANSLATION = {
    init,
    setCountry: refreshForCountry,
    getSuggestedLanguage: () => state.suggestion ? Object.assign({}, state.suggestion) : null
  };
})();
