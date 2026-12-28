/* Optional catalogue extensions for workspace.html only.
   explore.js supplies the generic source/transform and predicate hooks; this
   file owns the workbench's lite-payload format and constraint API. It is not
   loaded by index.html or an ordinary tool page. */
(function (global) {
  'use strict';
  var explore = global.mpExplore;
  if (!explore || !explore.state) return;
  var low = false;

  // cards-lite.json is the positional [slug, title, category] tier. Adapt it
  // to the same row shape as tools-index.json before explore validates it.
  function normalise(data) {
    if (!Array.isArray(data)) return data;
    var counts = Object.create(null);
    var tools = data.map(function (item) {
      var slug = Array.isArray(item) ? item[0] : item && (item.slug || item.name || item.n);
      var title = Array.isArray(item) ? item[1] : item && (item.title || item.t);
      var cat = Array.isArray(item) ? item[2] : item && (item.categoryName || item.category || item.c);
      if (!slug || !title) return null;
      cat = cat || 'Uncategorised';
      counts[cat] = (counts[cat] || 0) + 1;
      return {
        slug: String(slug), title: String(title), description: '', cat: '',
        categoryName: String(cat), tags: [], pop: 0, updated: '', featured: false,
        url: 'tool/' + encodeURIComponent(String(slug)) + '.html'
      };
    }).filter(Boolean);
    var categories = Object.keys(counts).sort().map(function (name) {
      return { name: name, count: counts[name], slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') };
    });
    return { tools: tools, categories: categories };
  }

  function setLowBandwidth(enabled) {
    low = !!enabled;
    explore.state.catalogueUrl = low ? 'cards/cards-lite.json' : 'tools-index.json';
    explore.state.catalogueTransform = low ? normalise : null;
    return low;
  }

  function setExtra(fn) {
    // A fresh wrapper invalidates the catalogue memo even when the caller
    // reuses the same predicate after metadata changes.
    explore.state.extra = typeof fn === 'function' ? function (row) { return fn(row); } : null;
    // setCategory is the existing public render/refresh path. Do not start a
    // catalogue request here: constraint changes before the first load only
    // configure the predicate, and mp:explore-ready applies it after finish().
    if (explore.ready()) explore.setCategory(explore.state.cat);
  }

  // Keep the workbench's existing calls source-compatible while ensuring an
  // ordinary catalogue page never receives these optional methods.
  explore.setLowBandwidth = setLowBandwidth;
  explore.lowBandwidth = function () { return low; };
  explore.setExtra = setExtra;
  global.mpWorkspaceCatalogue = { normalise: normalise, setLowBandwidth: setLowBandwidth, setExtra: setExtra };
})(typeof window !== 'undefined' ? window : this);
