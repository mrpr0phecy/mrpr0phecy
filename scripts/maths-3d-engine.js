/*
 * Dependency-free, projected-3D renderer for the maths visual cards.
 * This file is embedded by generate-maths-3d-cards.py; it is not a runtime
 * dependency. Canvas 2D keeps the cards usable on browsers without WebGL.
 */
var M3D = (function () {
  'use strict';
  var TAU = Math.PI * 2;

  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function cross(a, b) {
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function length(a) { return Math.sqrt(dot(a, a)); }
  function normalise(a) { var l = length(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function rgb(c) {
    if (Array.isArray(c)) return c;
    if (typeof c === 'string' && c.charAt(0) === '#' && c.length === 7) {
      return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
    }
    return [100, 200, 255];
  }
  function css(c, a) {
    c = rgb(c);
    return 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + (a == null ? 1 : clamp(a, 0, 1)) + ')';
  }
  function faceNormal(points) {
    if (!points || points.length < 3) return [0, 0, 1];
    var n = cross(sub(points[1], points[0]), sub(points[2], points[0]));
    return length(n) < 0.000001 ? [0, 0, 1] : normalise(n);
  }
  function centerOf(points) {
    var c = [0, 0, 0];
    for (var i = 0; i < points.length; i++) {
      c[0] += points[i][0]; c[1] += points[i][1]; c[2] += points[i][2];
    }
    return [c[0] / points.length, c[1] / points.length, c[2] / points.length];
  }
  function shade(color, n, alpha, flat) {
    var c = rgb(color);
    if (flat) return css(c, alpha);
    var light = normalise([-0.45, -0.35, 0.82]);
    var d = Math.abs(dot(n, light));
    var k = 0.43 + d * 0.67;
    var rim = Math.pow(1 - Math.abs(n[2]), 2) * 24;
    return css([Math.min(255, c[0] * k + rim), Math.min(255, c[1] * k + rim), Math.min(255, c[2] * k + rim)], alpha);
  }

  function Scene(root, cfg) {
    this.root = root;
    this.cfg = cfg;
    this.canvas = root.querySelector('canvas');
    this.ctx = null;
    try { this.ctx = this.canvas.getContext('2d'); } catch (_) { this.ctx = null; }
    this.yaw = cfg.yaw == null ? 0.72 : cfg.yaw;
    this.pitch = cfg.pitch == null ? 0.43 : cfg.pitch;
    this.dist = cfg.dist || 7;
    this.home = { yaw: this.yaw, pitch: this.pitch, dist: this.dist };
    this.spin = cfg.spin !== false;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) this.spin = false;
    this.visible = true;
    this.dragging = false;
    this.destroyed = false;
    this.dirty = true;
    this.items = [];
    this.W = 600;
    this.H = cfg.height || 400;
    this.dpr = 1;
    this.last = 0;
    this.raf = 0;
    this.ro = null;
    this.io = null;
    this.pointers = {};
    this.pinch = 0;
    this.bindControls();
    if (!this.spin) {
      var spinButton = this.root.querySelector('[data-m3d-action="spin"]');
      if (spinButton) { spinButton.setAttribute('aria-pressed', 'false'); spinButton.textContent = '▶'; }
    }
    this.bindCanvas();
    this.observe();
    this.resize();
    this.render();
    this.start();
  }

  Scene.prototype.params = function () {
    var p = {}, controls = this.root.querySelectorAll('[data-m3d-control]');
    for (var i = 0; i < controls.length; i++) {
      var e = controls[i], key = e.getAttribute('data-m3d-control');
      if (e.type === 'checkbox') p[key] = !!e.checked;
      else if (e.type === 'range' || e.type === 'number') {
        var n = parseFloat(e.value); p[key] = isFinite(n) ? n : parseFloat(e.getAttribute('data-default')) || 0;
      } else p[key] = e.value;
    }
    return p;
  };

  Scene.prototype.resize = function () {
    if (!this.canvas) return;
    var r = this.canvas.getBoundingClientRect ? this.canvas.getBoundingClientRect() : { width: 0, height: 0 };
    var w = Math.max(280, Math.round(r.width || this.canvas.clientWidth || 600));
    var h = Math.max(240, Math.round(r.height || this.canvas.clientHeight || this.cfg.height || 400));
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    if (w !== this.W || h !== this.H || dpr !== this.dpr || this.canvas.width !== Math.round(w * dpr)) {
      this.W = w; this.H = h; this.dpr = dpr;
      this.canvas.width = Math.round(w * dpr); this.canvas.height = Math.round(h * dpr);
    }
    this.dirty = true;
  };

  Scene.prototype.project = function (p) {
    var cy = Math.cos(this.yaw), sy = Math.sin(this.yaw);
    var cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    var x = p[0], y = p[1], z = p[2];
    var x1 = x * cy - y * sy, y1 = x * sy + y * cy;
    var y2 = y1 * cp + z * sp, z2 = -y1 * sp + z * cp;
    var depth = Math.max(0.25, this.dist - z2);
    var perspective = this.dist / depth;
    var scale = Math.min(this.W, this.H) * 0.22;
    return [this.W / 2 + x1 * scale * perspective, this.H / 2 - y2 * scale * perspective, depth, perspective];
  };

  Scene.prototype.background = function () {
    var c = this.ctx, W = this.W, H = this.H;
    var g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#111a35'); g.addColorStop(0.48, '#080f22'); g.addColorStop(1, '#03060e');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    var glow = c.createRadialGradient(W * 0.5, H * 0.42, 0, W * 0.5, H * 0.42, Math.max(W, H) * 0.65);
    glow.addColorStop(0, 'rgba(45,110,170,.18)'); glow.addColorStop(0.55, 'rgba(30,50,110,.06)'); glow.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = glow; c.fillRect(0, 0, W, H);
    /* Deterministic dust: no random state and no per-frame flicker. */
    for (var i = 0; i < 38; i++) {
      var x = ((i * 73 + 19) % 101) / 101 * W, y = ((i * 47 + 31) % 97) / 97 * H;
      c.fillStyle = 'rgba(170,220,255,' + (0.08 + (i % 4) * 0.025) + ')';
      c.fillRect(x, y, 1.2, 1.2);
    }
  };

  Scene.prototype.view = function () {
    var self = this, items = this.items;
    var v = {};
    v.face = function (points, color, opts) {
      items.push({ kind: 'face', points: points, color: color || [90, 190, 255], opts: opts || {} });
    };
    v.line = function (a, b, color, width, opts) {
      items.push({ kind: 'line', points: [a, b], color: color || [120, 220, 255], width: width || 1.5, opts: opts || {} });
    };
    v.path = function (points, color, width, opts) {
      opts = opts || {};
      for (var i = 1; i < points.length; i++) v.line(points[i - 1], points[i], color, width, opts);
      if (opts.closed && points.length > 2) v.line(points[points.length - 1], points[0], color, width, opts);
    };
    v.point = function (p, radius, color, opts) {
      items.push({ kind: 'point', points: [p], radius: radius || 0.055, color: color || [220, 248, 255], opts: opts || {} });
    };
    v.label = function (p, text, color, opts) {
      items.push({ kind: 'label', points: [p], text: String(text), color: color || [210, 238, 255], opts: opts || {} });
    };
    v.arrow = function (a, b, color, width, opts) {
      items.push({ kind: 'arrow', points: [a, b], color: color || [250, 204, 21], width: width || 2, opts: opts || {} });
    };
    v.grid = function (n, step, opts) {
      opts = opts || {}; n = n || 3; step = step || 1; var z = opts.z == null ? -1.45 : opts.z;
      for (var i = -n; i <= n; i++) {
        var col = i === 0 ? [90, 150, 205] : [55, 95, 150];
        v.line([i * step, -n * step, z], [i * step, n * step, z], col, i === 0 ? 1 : 0.65, { alpha: i === 0 ? 0.42 : 0.2, ignoreFit: true });
        v.line([-n * step, i * step, z], [n * step, i * step, z], col, i === 0 ? 1 : 0.65, { alpha: i === 0 ? 0.42 : 0.2, ignoreFit: true });
      }
    };
    v.axes = function (L, opts) {
      opts = opts || {}; L = L || 2.2;
      v.arrow([0, 0, 0], [L, 0, 0], [248, 113, 113], 1.5);
      v.arrow([0, 0, 0], [0, L, 0], [163, 230, 53], 1.5);
      v.arrow([0, 0, 0], [0, 0, L], [96, 165, 250], 1.5);
      v.label([L * 1.08, 0, 0], opts.x || 'x', [248, 113, 113]);
      v.label([0, L * 1.08, 0], opts.y || 'y', [163, 230, 53]);
      v.label([0, 0, L * 1.08], opts.z || 'z', [96, 165, 250]);
    };
    v.surface = function (fn, nu, nv, color, opts) {
      opts = opts || {}; nu = Math.max(3, Math.round(nu || 28)); nv = Math.max(3, Math.round(nv || 20));
      var u0 = opts.u0 == null ? 0 : opts.u0, u1 = opts.u1 == null ? TAU : opts.u1;
      var v0 = opts.v0 == null ? 0 : opts.v0, v1 = opts.v1 == null ? TAU : opts.v1;
      function point(i, j) {
        var u = u0 + (u1 - u0) * (i / nu), w = v0 + (v1 - v0) * (j / nv);
        return fn(u, w);
      }
      for (var i = 0; i < nu; i++) for (var j = 0; j < nv; j++) {
        var a = point(i, j), b = point(i + 1, j), c = point(i + 1, j + 1), d = point(i, j + 1);
        var col = typeof color === 'function' ? color(centerOf([a, b, c, d]), faceNormal([a, b, c]), i, j) : color;
        v.face([a, b, c, d], col, opts);
      }
    };
    v.polyhedron = function (vertices, faces, color, opts) {
      for (var i = 0; i < faces.length; i++) {
        var points = faces[i].map(function (index) { return vertices[index]; });
        var col = typeof color === 'function' ? color(centerOf(points), faceNormal(points), i) : color;
        v.face(points, col, opts);
      }
    };
    v.sphereMesh = function (center, radius, color, segments) {
      segments = segments || 18; var vertices = [], faces = [], rings = Math.max(6, Math.round(segments / 2));
      for (var j = 0; j <= rings; j++) {
        var theta = j / rings * Math.PI;
        for (var i = 0; i < segments; i++) {
          var phi = i / segments * TAU;
          vertices.push([center[0] + radius * Math.sin(theta) * Math.cos(phi), center[1] + radius * Math.sin(theta) * Math.sin(phi), center[2] + radius * Math.cos(theta)]);
        }
      }
      for (var r = 0; r < rings; r++) for (var k = 0; k < segments; k++) {
        var a = r * segments + k, b = r * segments + (k + 1) % segments, c = (r + 1) * segments + (k + 1) % segments, d = (r + 1) * segments + k;
        faces.push([a, b, c, d]);
      }
      v.polyhedron(vertices, faces, color, { alpha: 0.72, stroke: 'rgba(210,240,255,.18)' });
    };
    return v;
  };

  Scene.prototype.projectItems = function () {
    var self = this, minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (var i = 0; i < this.items.length; i++) {
      var item = this.items[i]; item._p = item.points.map(function (p) { return self.project(p); });
      item._depth = item._p.reduce(function (sum, p) { return sum + p[2]; }, 0) / item._p.length;
      if (!item.opts.ignoreFit) for (var j = 0; j < item._p.length; j++) {
        var q = item._p[j]; minX = Math.min(minX, q[0]); maxX = Math.max(maxX, q[0]); minY = Math.min(minY, q[1]); maxY = Math.max(maxY, q[1]);
      }
    }
    if (!isFinite(minX)) { minX = 0; maxX = this.W; minY = 0; maxY = this.H; }
    var cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
    var spanX = Math.max(1, maxX - minX), spanY = Math.max(1, maxY - minY);
    var fit = clamp(Math.min(1.35, this.W * 0.78 / spanX, this.H * 0.70 / spanY), 0.18, 1.35);
    for (i = 0; i < this.items.length; i++) {
      var points = this.items[i]._p;
      for (var k = 0; k < points.length; k++) {
        points[k][0] = this.W / 2 + (points[k][0] - cx) * fit;
        points[k][1] = this.H / 2 + (points[k][1] - cy) * fit;
        points[k][3] *= fit;
      }
    }
    this.items.sort(function (a, b) { return b._depth - a._depth; });
  };

  Scene.prototype.paint = function () {
    var c = this.ctx;
    c.lineJoin = 'round'; c.lineCap = 'round';
    for (var i = 0; i < this.items.length; i++) {
      var item = this.items[i], p = item._p, opts = item.opts || {};
      c.globalAlpha = 1;
      if (item.kind === 'face') {
        var n = faceNormal(item.points), col = typeof item.color === 'function' ? item.color(centerOf(item.points), n) : item.color;
        c.beginPath(); c.moveTo(p[0][0], p[0][1]);
        for (var j = 1; j < p.length; j++) c.lineTo(p[j][0], p[j][1]);
        c.closePath(); c.fillStyle = shade(col, n, opts.alpha == null ? 0.9 : opts.alpha, opts.flat); c.fill();
        if (opts.stroke || (opts.alpha == null || opts.alpha > 0.75)) { c.strokeStyle = opts.stroke || css(col, 0.28); c.lineWidth = opts.lineWidth || 0.55; c.stroke(); }
      } else if (item.kind === 'line') {
        c.beginPath(); c.moveTo(p[0][0], p[0][1]); c.lineTo(p[1][0], p[1][1]);
        c.strokeStyle = css(item.color, (opts.alpha == null ? 1 : opts.alpha) * 0.18); c.lineWidth = (item.width || 1.5) * 3.2; c.stroke();
        c.strokeStyle = css(item.color, opts.alpha == null ? 1 : opts.alpha); c.lineWidth = item.width || 1.5;
        if (opts.dash) c.setLineDash(opts.dash); c.stroke(); c.setLineDash([]);
      } else if (item.kind === 'arrow') {
        var a = p[0], b = p[1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.sqrt(dx * dx + dy * dy) || 1, ux = dx / l, uy = dy / l, h = 9;
        c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0] - ux * 3, b[1] - uy * 3); c.strokeStyle = css(item.color, 0.9); c.lineWidth = item.width || 2; c.stroke();
        c.beginPath(); c.moveTo(b[0], b[1]); c.lineTo(b[0] - ux * h - uy * h * 0.45, b[1] - uy * h + ux * h * 0.45); c.lineTo(b[0] - ux * h + uy * h * 0.45, b[1] - uy * h - ux * h * 0.45); c.closePath(); c.fillStyle = css(item.color, 0.95); c.fill();
      } else if (item.kind === 'point') {
        var q = p[0], radius = clamp((item.radius || 0.055) * q[3] * Math.min(this.W, this.H) * 0.22, 1.2, 28);
        if (opts.glow !== false) {
          var glow = c.createRadialGradient(q[0], q[1], radius * 0.2, q[0], q[1], radius * 3.2);
          glow.addColorStop(0, css(item.color, 0.38)); glow.addColorStop(1, css(item.color, 0)); c.fillStyle = glow; c.beginPath(); c.arc(q[0], q[1], radius * 3.2, 0, TAU); c.fill();
        }
        var ball = c.createRadialGradient(q[0] - radius * 0.35, q[1] - radius * 0.4, radius * 0.05, q[0], q[1], radius);
        ball.addColorStop(0, '#ffffff'); ball.addColorStop(0.28, css(item.color, 1)); ball.addColorStop(1, css([item.color[0] * 0.3 || 20, item.color[1] * 0.3 || 30, item.color[2] * 0.3 || 50], 1));
        c.fillStyle = ball; c.beginPath(); c.arc(q[0], q[1], radius, 0, TAU); c.fill();
      }
    }
    /* Labels sit above the geometry so mathematical annotations stay legible. */
    for (i = 0; i < this.items.length; i++) {
      item = this.items[i]; if (item.kind !== 'label') continue;
      var at = item._p[0]; c.font = '600 11px ui-monospace, SFMono-Regular, Menlo, monospace'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.lineWidth = 3; c.strokeStyle = 'rgba(2,6,16,.88)'; c.strokeText(item.text, at[0], at[1]); c.fillStyle = css(item.color, 1); c.fillText(item.text, at[0], at[1]);
    }
    c.globalAlpha = 1;
  };

  Scene.prototype.render = function () {
    if (this.destroyed) return;
    this.resize(); this.items = [];
    var result = '', scene = M3D.scenes && M3D.scenes[this.cfg.scene];
    try {
      if (!scene) throw new Error('Unknown 3D scene: ' + this.cfg.scene);
      result = scene(this.view(), this.params()) || '';
    } catch (e) {
      result = { readout: e && e.message ? e.message : 'Check the values and try again.', hud: 'Unable to draw this view' };
    }
    if (typeof result === 'string') result = { readout: result, hud: result };
    var readout = this.root.querySelector('[data-m3d-readout]'), hud = this.root.querySelector('[data-m3d-hud]');
    if (readout) readout.textContent = result.readout || 'Drag to orbit the 3D view.';
    if (hud) hud.textContent = result.hud || result.readout || '';
    this.canvas.setAttribute('data-drawn', 'true');
    this.root.setAttribute('data-m3d-ready', 'true');
    if (!this.ctx) return;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.background(); this.projectItems(); this.paint(); this.dirty = false;
  };

  Scene.prototype.update = function () {
    var controls = this.root.querySelectorAll('[data-m3d-control]');
    for (var i = 0; i < controls.length; i++) {
      var e = controls[i], out = this.root.querySelector('output[for="' + e.id + '"]');
      if (out) out.textContent = e.value + (e.getAttribute('data-unit') || '');
    }
    this.dirty = true; this.render();
  };

  Scene.prototype.reset = function () {
    this.yaw = this.home.yaw; this.pitch = this.home.pitch; this.dist = this.home.dist;
    var controls = this.root.querySelectorAll('[data-m3d-control]');
    for (var i = 0; i < controls.length; i++) {
      var e = controls[i], value = e.getAttribute('data-default');
      if (e.type === 'checkbox') e.checked = value === 'true'; else e.value = value;
    }
    this.update();
  };

  Scene.prototype.savePng = function () {
    try {
      this.render(); var a = document.createElement('a');
      a.download = this.cfg.slug + '.png'; a.href = this.canvas.toDataURL('image/png');
      document.body.appendChild(a); a.click(); a.remove();
      var out = this.root.querySelector('[data-m3d-readout]'); if (out) out.textContent = 'PNG saved locally — no upload.';
    } catch (_) {
      var out2 = this.root.querySelector('[data-m3d-readout]'); if (out2) out2.textContent = 'PNG export is unavailable in this browser; the live 3D view is still available.';
    }
  };

  Scene.prototype.bindControls = function () {
    var self = this, controls = this.root.querySelectorAll('[data-m3d-control]');
    for (var i = 0; i < controls.length; i++) {
      controls[i].addEventListener('input', function () { self.update(); });
      controls[i].addEventListener('change', function () { self.update(); });
    }
    var actions = this.root.querySelectorAll('[data-m3d-action]');
    for (i = 0; i < actions.length; i++) actions[i].addEventListener('click', function () {
      var action = this.getAttribute('data-m3d-action');
      if (action === 'reset') self.reset();
      else if (action === 'png') self.savePng();
      else if (action === 'spin') {
        self.spin = !self.spin; this.setAttribute('aria-pressed', self.spin ? 'true' : 'false'); this.textContent = self.spin ? '❚❚' : '▶';
        self.dirty = true;
      }
    });
  };

  Scene.prototype.bindCanvas = function () {
    var self = this, c = this.canvas;
    function distance() {
      var keys = Object.keys(self.pointers); if (keys.length < 2) return 0;
      var a = self.pointers[keys[0]], b = self.pointers[keys[1]];
      return Math.sqrt(Math.pow(a[0] - b[0], 2) + Math.pow(a[1] - b[1], 2));
    }
    c.addEventListener('pointerdown', function (e) {
      self.pointers[e.pointerId] = [e.clientX, e.clientY]; self.dragging = true; self.pinch = distance();
      if (c.setPointerCapture) { try { c.setPointerCapture(e.pointerId); } catch (_) {} }
    });
    c.addEventListener('pointermove', function (e) {
      var old = self.pointers[e.pointerId]; if (!old) return;
      var dx = e.clientX - old[0], dy = e.clientY - old[1]; self.pointers[e.pointerId] = [e.clientX, e.clientY];
      if (Object.keys(self.pointers).length === 1) {
        self.yaw -= dx * 0.008; self.pitch = clamp(self.pitch + dy * 0.008, -1.45, 1.45);
      } else {
        var d = distance(); if (self.pinch > 0 && d > 0) self.dist = clamp(self.dist * self.pinch / d, 2.5, 30); self.pinch = d;
      }
      self.dirty = true;
    });
    function up(e) { delete self.pointers[e.pointerId]; self.pinch = distance(); if (!Object.keys(self.pointers).length) self.dragging = false; }
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    c.addEventListener('wheel', function (e) { e.preventDefault(); self.dist = clamp(self.dist * (e.deltaY > 0 ? 1.08 : 0.925), 2.5, 30); self.dirty = true; }, { passive: false });
    c.addEventListener('dblclick', function () { self.yaw = self.home.yaw; self.pitch = self.home.pitch; self.dist = self.home.dist; self.dirty = true; });
    c.addEventListener('keydown', function (e) {
      var k = e.key, hit = true;
      if (k === 'ArrowLeft') self.yaw += 0.12; else if (k === 'ArrowRight') self.yaw -= 0.12;
      else if (k === 'ArrowUp') self.pitch = clamp(self.pitch + 0.1, -1.45, 1.45); else if (k === 'ArrowDown') self.pitch = clamp(self.pitch - 0.1, -1.45, 1.45);
      else if (k === '+' || k === '=') self.dist = clamp(self.dist * 0.9, 2.5, 30); else if (k === '-' || k === '_') self.dist = clamp(self.dist * 1.1, 2.5, 30);
      else if (k === 'r' || k === 'R') { self.yaw = self.home.yaw; self.pitch = self.home.pitch; self.dist = self.home.dist; }
      else if (k === ' ') { self.spin = !self.spin; }
      else hit = false;
      if (hit) { e.preventDefault(); self.dirty = true; }
    });
  };

  Scene.prototype.observe = function () {
    var self = this;
    if (window.ResizeObserver) { this.ro = new window.ResizeObserver(function () { self.dirty = true; }); this.ro.observe(this.canvas); }
    if (window.IntersectionObserver) { this.io = new window.IntersectionObserver(function (entries) { self.visible = entries[entries.length - 1].isIntersecting; self.dirty = true; }); this.io.observe(this.canvas); }
  };

  Scene.prototype.start = function () {
    var self = this;
    if (!window.requestAnimationFrame) return;
    function loop(ts) {
      if (self.destroyed || !self.root.isConnected) { self.destroy(); return; }
      var dt = Math.min(0.05, Math.max(0, (ts - self.last) / 1000 || 0.016)); self.last = ts;
      if (self.spin && !self.dragging) { self.yaw += dt * 0.18; self.dirty = true; }
      if (self.dirty && self.visible) self.render();
      self.raf = window.requestAnimationFrame(loop);
    }
    this.raf = window.requestAnimationFrame(loop);
  };

  Scene.prototype.destroy = function () {
    if (this.destroyed) return; this.destroyed = true;
    if (this.raf && window.cancelAnimationFrame) window.cancelAnimationFrame(this.raf);
    if (this.ro) this.ro.disconnect(); if (this.io) this.io.disconnect();
  };

  function mount(root, cfg) {
    try { return new Scene(root, cfg); }
    catch (e) {
      var out = root.querySelector('[data-m3d-readout]');
      if (out) out.textContent = 'The 3D view could not start: ' + (e && e.message ? e.message : 'unknown error');
      root.setAttribute('data-m3d-error', 'true'); return null;
    }
  }

  return { mount: mount, scenes: {}, clamp: clamp, TAU: TAU };
})();
