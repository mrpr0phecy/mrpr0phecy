/* Optional catalogue extensions for workspace.html only.
   explore.js supplies the generic source/transform and predicate hooks; this
   file owns the workbench's lite-payload format and constraint API. It is not
   loaded by index.html or an ordinary tool page. */
(function (global) {
  'use strict';
  var explore = global.mpExplore;
  if (!explore || !explore.state) return;
  var low = false;

  // cards-lite.json supports both the legacy flat rows and the current
  // grouped-by-category payload. The latter omits titles that can be derived
  // from the slug. Adapt either shape before explore validates the rows.
  function titleFromSlug(slug) {
    return slug.split('-').map(function (part) {
      return part ? part.charAt(0).toUpperCase() + part.slice(1) : '';
    }).join(' ');
  }

  function categorySlug(name) {
    if (name === 'Arcade') return 'mrprophecy-arcade';
    return name.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  }

  function normalise(data) {
    var inputCategories = data && Array.isArray(data.categories) ? data.categories : null;
    var source = Array.isArray(data) ? data : data && Array.isArray(data.tools) ? data.tools : null;
    if (!source) return data;
    // A full tools-index payload already has the shape explore expects.
    if (!Array.isArray(data) && source.every(function (item) {
      return item && !Array.isArray(item) && item.slug;
    })) return data;

    var grouped = inputCategories && source.length === inputCategories.length &&
      source.every(function (group) { return Array.isArray(group); }) &&
      source.some(function (group) { return group.length && Array.isArray(group[0]); });
    var counts = Object.create(null);
    var tools = [];

    function add(item, category) {
      var slug = Array.isArray(item) ? item[0] : item && (item.slug || item.name || item.n);
      if (!slug) return;
      slug = String(slug);
      var title = Array.isArray(item) ? item[1] : item && (item.title || item.t);
      title = title ? String(title) : titleFromSlug(slug);
      var cat = category;
      if (cat == null) {
        cat = Array.isArray(item) ? item[2] : item && (item.categoryName || item.category || item.c);
        if (typeof cat === 'number' && inputCategories) {
          var entry = inputCategories[cat];
          cat = entry && typeof entry === 'object' ? entry.name : entry;
        }
      }
      cat = cat ? String(cat) : 'Uncategorised';
      counts[cat] = (counts[cat] || 0) + 1;
      var objectItem = !Array.isArray(item) && item ? item : {};
      tools.push({
        slug: slug, title: title, description: objectItem.description || '', cat: objectItem.category || '',
        categoryName: cat, tags: objectItem.tags || [], pop: objectItem.popularity || objectItem.pop || 0,
        updated: objectItem.updated || '', featured: !!objectItem.featured,
        url: objectItem.url || 'tool/' + encodeURIComponent(slug) + '.html'
      });
    }

    if (grouped) {
      source.forEach(function (group, categoryIndex) {
        var entry = inputCategories[categoryIndex];
        var category = entry && typeof entry === 'object' ? entry.name : entry;
        (group || []).forEach(function (item) { add(item, category); });
      });
    } else {
      source.forEach(function (item) { add(item, null); });
    }

    var names = inputCategories && inputCategories.length ? inputCategories.map(function (entry) {
      return entry && typeof entry === 'object' ? entry.name : entry;
    }).filter(function (name) { return name && counts[name]; }) : Object.keys(counts);
    if (!inputCategories || !inputCategories.length) names.sort();
    Object.keys(counts).forEach(function (name) {
      if (names.indexOf(name) === -1) names.push(name);
    });
    var categories = names.map(function (name) {
      return { name: name, count: counts[name], slug: categorySlug(name) };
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
