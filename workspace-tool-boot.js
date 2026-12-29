/* Small tool-surface bootstrap. It activates only for ?workspace=1 and keeps
   the local core and optional drawer off ordinary tool visits. */
(function (global) {
  'use strict';
  if (!global.location || !/[?&]workspace=1(?:&|$)/.test(global.location.search) ||
      !/(?:^|\/)tool(?:\/|\.html|$)/.test(global.location.pathname)) return;
  var source = global.document && global.document.currentScript;
  var base = source && source.src ? new URL('.', source.src) : new URL('/', global.location.href);
  function asset(name) {
    var url = new URL(name, base);
    try {
      var sourceUrl = new URL(source.src), version = sourceUrl.searchParams.get('v');
      if (version) url.searchParams.set('v', version);
      var page = new URL(global.location.href), kit = page.searchParams.get('kit');
      if (kit && page.searchParams.get('workspaceKit') === '1') {
        url.searchParams.set('workspaceKit', '1'); url.searchParams.set('kit', kit);
      }
    } catch (e) {}
    return url.href;
  }
  function drawer() {
    if (global.mpToolWorkspace || global.document.querySelector('script[data-workspace-loader]')) return;
    var script = global.document.createElement('script');
    script.src = asset('tool-workspace.js'); script.async = true; script.setAttribute('data-workspace-loader', '');
    (global.document.head || global.document.documentElement).appendChild(script);
  }
  if (global.mpWorkspace) { drawer(); return; }
  if (global.document.querySelector('script[data-workspace-core-loader]')) return;
  var core = global.document.createElement('script');
  core.src = asset('workspace-core.js'); core.async = false; core.setAttribute('data-workspace-core-loader', '');
  core.addEventListener('load', drawer);
  (global.document.head || global.document.documentElement).appendChild(core);
})(typeof window !== 'undefined' ? window : this);
