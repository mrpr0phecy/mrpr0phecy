/* voice-boot.js — the always-present half of the voice system.
 *
 * Loaded deferred on the catalogue pages. It does two cheap things:
 *
 *   1. puts a `window.VoiceSystem` shim on the page so every tool can call
 *      `VoiceSystem.speak(...)` without knowing whether the engine is loaded.
 *      The first call loads voice.js on demand (a few KB, cached afterwards)
 *      and then delegates to the real engine. The heavy engine is therefore
 *      never on a page's critical path and never downloaded by a visit that
 *      never asks for it.
 *   2. builds the floating "Listen" button. It is the only voice UI on the
 *      page until the visitor presses it, and nothing is ever read aloud
 *      without that press.
 *
 * If voice.js cannot load (opened from a file:// path, or a very old browser),
 * the shim falls back to the platform's raw speechSynthesis, so the tools that
 * already spoke keep speaking.
 */
(function () {
  'use strict';

  // The real engine may already be here (a page that loaded it directly).
  if (window.VoiceSystem && window.VoiceSystem.__voiceEngine) return;

  var loaded = null;

  function selfSrc() {
    if (document.currentScript && document.currentScript.src) return document.currentScript.src;
    var tags = document.getElementsByTagName('script');
    for (var i = tags.length - 1; i >= 0; i--) {
      if (/voice-boot\.js/.test(tags[i].src || '')) return tags[i].src;
    }
    return '';
  }

  var src = selfSrc();
  var query = src && src.indexOf('?') > -1 ? src.slice(src.indexOf('?')) : '';
  var ENGINE = '/voice.js' + query;

  function load() {
    if (loaded) return loaded;
    loaded = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = ENGINE;
      s.async = true;
      s.onload = function () { resolve(window.VoiceSystem); };
      s.onerror = function () { loaded = null; reject(new Error('voice-unavailable')); };
      document.head.appendChild(s);
    });
    return loaded;
  }

  function later(method) {
    return function () {
      var args = arguments;
      return load().then(function (vs) {
        return typeof vs[method] === 'function' ? vs[method].apply(vs, args) : undefined;
      }).catch(function () {
        if (method === 'speak') return rawSpeak(args[0], args[1]);
        return undefined;
      });
    };
  }

  /* The fallback: exactly what the tools did before the voice system existed,
     kept so a failed engine load is not a silent regression. */
  var synth = (typeof speechSynthesis !== 'undefined') ? speechSynthesis : null;
  var Utterance = (typeof SpeechSynthesisUtterance !== 'undefined') ? SpeechSynthesisUtterance : null;

  function rawSpeak(text, opts) {
    opts = opts || {};
    if (!synth || !Utterance) return Promise.resolve(0);
    synth.cancel();
    var u = new Utterance(String(text == null ? '' : text));
    u.lang = opts.lang || 'en-GB';
    if (opts.rate !== undefined) u.rate = opts.rate;
    if (opts.pitch !== undefined) u.pitch = opts.pitch;
    if (opts.volume !== undefined) u.volume = opts.volume;
    synth.speak(u);
    return Promise.resolve(0);
  }

  function rawStop() {
    if (synth) { try { synth.cancel(); } catch (e) {} }
  }

  window.VoiceSystem = {
    __shim: true,
    version: '0.1.0-shim',
    ready: load,
    // Matches voice.js: the site's own voice is the default engine. The shim
    // itself still says nothing until a button is pressed.
    provider: 'local',
    speak: later('speak'),
    stop: function () { rawStop(); return later('stop')(); },
    pause: later('pause'),
    resume: later('resume'),
    open: later('open'),
    close: later('close'),
    readPage: later('readPage'),
    voices: function () { return Promise.resolve([]); },
    on: function () { return function () {}; },
    off: function () {},
    util: {},
    isSpeaking: function () { return false; },
    isPaused: function () { return false; }
  };

  /* The floating button. A few rules inline so it is presentable before the
     engine (and its stylesheet) arrives; voice.js injects the full set. */
  var CSS = [
    '.vp-fab{position:fixed;left:calc(14px + env(safe-area-inset-left,0px));bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:241;display:inline-flex;align-items:center;gap:7px;min-height:44px;padding:10px 14px;font:600 13.5px/1 Inter,system-ui,-apple-system,"Segoe UI",sans-serif;color:var(--xp-text,#e6faff);background:var(--xp-surface,#0b1219);border:1px solid var(--xp-line,rgba(255,255,255,.14));border-radius:100px;cursor:pointer;box-shadow:0 6px 22px rgba(0,0,0,.45)}',
    '.vp-fab:hover{border-color:var(--xp-accent,#ffd700);color:var(--xp-accent,#ffd700)}',
    '.vp-fab:focus-visible{outline:2px solid var(--xp-accent,#ffd700);outline-offset:2px}',
    '.vp-fab .vp-fab-dot{width:8px;height:8px;border-radius:50%;background:var(--xp-accent,#ffd700);opacity:0}',
    '.vp-fab.vp-on .vp-fab-dot{opacity:1}'
  ].join('\n');

  function boot() {
    if (document.getElementById('voice-fab')) return;
    if (!document.getElementById('vp-boot-style')) {
      var style = document.createElement('style');
      style.id = 'vp-boot-style';
      style.textContent = CSS;
      document.head.appendChild(style);
    }
    var fab = document.createElement('button');
    fab.type = 'button';
    fab.id = 'voice-fab';
    fab.className = 'vp-fab';
    fab.setAttribute('aria-label', 'Listen — open voice controls');
    fab.setAttribute('aria-expanded', 'false');
    fab.setAttribute('aria-controls', 'voice-panel');
    var dot = document.createElement('span');
    dot.className = 'vp-fab-dot';
    dot.setAttribute('aria-hidden', 'true');
    fab.appendChild(dot);
    var label = document.createElement('span');
    label.textContent = 'Listen';
    fab.appendChild(label);
    document.body.appendChild(fab);
    fab.addEventListener('click', function () {
      load().then(function (vs) {
        if (typeof vs.open === 'function') vs.open();
      }).catch(function () {
        // No engine: the button still says why, rather than doing nothing.
        label.textContent = 'Voice unavailable';
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
