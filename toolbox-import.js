/* Loaded only when a visitor chooses Import in their toolbox. */
(function () {
  'use strict';
  window.mpToolboxImport = function (api, mode, value, message) {
    if (mode === 'copy') {
      function fallback() {
        var area = document.createElement('textarea');
        area.value = value;
        area.setAttribute('readonly', '');
        area.style.position = 'fixed';
        area.style.top = '-1000px';
        document.body.appendChild(area);
        area.select();
        try { document.execCommand('copy'); } catch (e) {}
        document.body.removeChild(area);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(value).then(function () { api.toast(message); }, function () { fallback(); api.toast(message); });
      } else { fallback(); api.toast(message); }
      return;
    }
    if (mode === 'export') {
      var blob = JSON.stringify({ version: 1, saved: new Date().toISOString(), tools: api.slugs() }, null, 2);
      var link = document.createElement('a');
      link.href = 'data:application/json;charset=utf-8,' + encodeURIComponent(blob);
      link.download = 'my-toolbox.json';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      api.toast('Exported my-toolbox.json');
      return;
    }
    var input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.addEventListener('change', function () {
      var file = input.files && input.files[0];
      if (!file) return;
      if (file.size > 1024 * 1024) { api.toast('Toolbox import must be under 1 MB'); return; }
      var reader = new FileReader();
      reader.onload = function () {
        var list;
        try {
          var data = JSON.parse(String(reader.result));
          if (Array.isArray(data)) list = data;
          else if (data && Array.isArray(data.tools)) list = data.tools;
        } catch (e) { api.toast('That file is not a toolbox export'); return; }
        if (!list) { api.toast('That file is not a toolbox export'); return; }
        api.importTools(list);
      };
      reader.readAsText(file);
    });
    input.click();
  };
})();
