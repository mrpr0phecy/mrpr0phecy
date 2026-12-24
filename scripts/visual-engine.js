/*
 * Shared, dependency-free engine for the visual and 3D cards.
 * scripts/generate-visual-tools.py wraps this file in an IIFE and appends the
 * card's configuration. It is deliberately embedded in every card: tool.html
 * mounts fragments by cloning inline scripts, while a normal external script
 * would not have the same behaviour in that loader.
 */

function vtNum(root, key, fallback) {
  var el = root.querySelector('[data-control="' + key + '"]');
  if (!el) return fallback === undefined ? 0 : fallback;
  if (el.type === 'checkbox') return el.checked ? 1 : 0;
  var n = parseFloat(el.value);
  return isFinite(n) ? n : (fallback === undefined ? 0 : fallback);
}

function vtReadout(root, text) {
  var out = root.querySelector('[data-readout]');
  if (out) out.textContent = text;
}

function vtSetupCanvas(root, height) {
  var canvas = root.querySelector('canvas');
  var ctx = canvas.getContext('2d');
  var W = 600, H = height || 360, DPR = 1;
  function resize() {
    var rect = canvas.getBoundingClientRect();
    W = Math.max(280, Math.round(rect.width || canvas.clientWidth || 600));
    H = height || 360;
    DPR = Math.min(2, window.devicePixelRatio || 1);
    var pw = Math.round(W * DPR), ph = Math.round(H * DPR);
    if (canvas.width !== pw || canvas.height !== ph) {
      canvas.width = pw;
      canvas.height = ph;
    }
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  return { canvas: canvas, ctx: ctx, resize: resize,
    get W() { return W; }, get H() { return H; } };
}

function vtClear(s, top, bottom) {
  var ctx = s.ctx, W = s.W, H = s.H;
  var g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, top || '#101d35');
  g.addColorStop(1, bottom || '#05070d');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;
}

function vtLine(ctx, a, b, color, width) {
  ctx.strokeStyle = color || '#7dd3fc';
  ctx.lineWidth = width || 1;
  ctx.beginPath();
  ctx.moveTo(a[0], a[1]);
  ctx.lineTo(b[0], b[1]);
  ctx.stroke();
}

function vtDot(ctx, p, radius, color) {
  ctx.fillStyle = color || '#e0f2fe';
  ctx.beginPath();
  ctx.arc(p[0], p[1], radius || 2, 0, Math.PI * 2);
  ctx.fill();
}

function vtRotate(p, a, b, angle) {
  var c = Math.cos(angle), s = Math.sin(angle);
  var x = p[a] * c - p[b] * s;
  var y = p[a] * s + p[b] * c;
  p[a] = x; p[b] = y;
}

function vtHyperVertices(dims) {
  var count = Math.pow(2, dims), vertices = [];
  for (var i = 0; i < count; i++) {
    var p = [];
    for (var d = 0; d < dims; d++) p.push((i & (1 << d)) ? 1 : -1);
    vertices.push(p);
  }
  return vertices;
}

function vtHyperEdges(vertices) {
  var edges = [], dims = vertices[0].length;
  for (var i = 0; i < vertices.length; i++) {
    for (var j = i + 1; j < vertices.length; j++) {
      var different = 0;
      for (var d = 0; d < dims; d++) if (vertices[i][d] !== vertices[j][d]) different++;
      if (different === 1) edges.push([i, j]);
    }
  }
  return edges;
}

function vtCell24() {
  var vertices = [];
  for (var a = 0; a < 4; a++) for (var b = a + 1; b < 4; b++) {
    var free = [];
    for (var d = 0; d < 4; d++) if (d !== a && d !== b) free.push(d);
    for (var sa = -1; sa <= 1; sa += 2) for (var sb = -1; sb <= 1; sb += 2) {
      var p = [0, 0, 0, 0]; p[free[0]] = sa; p[free[1]] = sb; vertices.push(p);
    }
  }
  var edges = [];
  for (var i = 0; i < vertices.length; i++) for (var j = i + 1; j < vertices.length; j++) {
    var distance = 0;
    for (var k = 0; k < 4; k++) distance += Math.pow(vertices[i][k] - vertices[j][k], 2);
    if (Math.abs(distance - 2) < 0.001) edges.push([i, j]);
  }
  return { vertices: vertices, edges: edges };
}

function vtProjectHyper(vertices, edges, dims, root, cx, cy, scale, ctx, autoFit) {
  // The optional context argument keeps the kaleidoscope able to draw around
  // its own origin without changing the mathematical projection.
  ctx = ctx || root.querySelector('canvas').getContext('2d');
  var angles = [vtNum(root, 'a', 35), vtNum(root, 'b', -20), vtNum(root, 'c', 15), vtNum(root, 'd', 0), vtNum(root, 'e', 0)];
  var distance = Math.max(2.2, vtNum(root, 'distance', 4));
  var projected = vertices.map(function (source) {
    var p = source.slice();
    var pairs = dims === 4 ? [[0, 3], [1, 3], [2, 3], [0, 1]] :
      dims === 5 ? [[0, 4], [1, 4], [2, 4], [3, 4], [0, 1]] :
      [[0, 5], [1, 5], [2, 5], [3, 5], [4, 5]];
    for (var r = 0; r < pairs.length; r++) vtRotate(p, pairs[r][0], pairs[r][1], angles[r] * Math.PI / 180);
    // Project each extra dimension into the next lower-dimensional space.
    for (var d = dims - 1; d >= 3; d--) {
      var q = distance / Math.max(0.35, distance - p[d]);
      p[0] *= q; p[1] *= q; p[2] *= q;
    }
    var perspective = 4 / Math.max(1.2, 4 - p[2]);
    return [cx + p[0] * scale * perspective, cy + p[1] * scale * perspective, p[2], p[dims - 1]];
  });
  if (autoFit !== false) {
    // Fit the actual projected bounds, not an assumed radius. A 6D cube and a
    // 24-cell have different extents, and a phone canvas is much wider than it
    // is tall; this keeps both readable without clipping at extreme rotations.
    var canvas = ctx.canvas, viewW = canvas.clientWidth || 600, viewH = canvas.clientHeight || 360;
    var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    projected.forEach(function (p) {
      minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]);
      minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]);
    });
    var spanX = Math.max(1, maxX - minX), spanY = Math.max(1, maxY - minY);
    var sizeFactor = Math.max(0.1, vtNum(root, 'scale', 100) / 100);
    var baseSpanX = Math.max(1, spanX / sizeFactor), baseSpanY = Math.max(1, spanY / sizeFactor);
    var fit = Math.min(viewW * 0.84 / baseSpanX, viewH * 0.80 / baseSpanY, 3) * sizeFactor;
    fit = Math.min(fit, viewW * 0.94 / spanX, viewH * 0.94 / spanY);
    var centerX = (minX + maxX) / 2, centerY = (minY + maxY) / 2;
    projected.forEach(function (p) {
      p[0] = viewW / 2 + (p[0] - centerX) * fit;
      p[1] = viewH / 2 + (p[1] - centerY) * fit;
    });
  }
  var ordered = edges.map(function (e) {
    return { e: e, z: (projected[e[0]][2] + projected[e[1]][2]) / 2 };
  }).sort(function (a, b) { return a.z - b.z; });
  for (var i = 0; i < ordered.length; i++) {
    var edge = ordered[i].e, a = projected[edge[0]], b = projected[edge[1]];
    var depth = Math.max(0, Math.min(1, (ordered[i].z + 2) / 4));
    ctx.globalAlpha = 0.35 + depth * 0.65;
    vtLine(ctx, a, b, 'hsl(' + (185 + depth * 105) + ',90%,' + (58 + depth * 20) + '%)', 0.7 + depth * 1.5);
  }
  ctx.globalAlpha = 1;
  for (var j = 0; j < projected.length; j++) vtDot(ctx, projected[j], dims > 4 ? 1.5 : 2.2, '#f0f9ff');
  return { vertices: vertices.length, edges: edges.length };
}

function vtDrawHyper(root, s, dims) {
  var vertices = vtHyperVertices(dims), edges = vtHyperEdges(vertices);
  var stats = vtProjectHyper(vertices, edges, dims, root, s.W / 2, s.H / 2,
    Math.min(s.W, s.H) * 0.19 * Math.max(0.5, vtNum(root, 'scale', 100) / 100), s.ctx);
  vtReadout(root, dims + 'D hypercube · ' + stats.vertices + ' vertices · ' + stats.edges + ' edges · extra dimensions rotated in real time');
}

function vtDrawCell24(root, s) {
  var shape = vtCell24();
  var stats = vtProjectHyper(shape.vertices, shape.edges, 4, root, s.W / 2, s.H / 2,
    Math.min(s.W, s.H) * 0.22 * Math.max(0.5, vtNum(root, 'scale', 100) / 100), s.ctx);
  vtReadout(root, '24-cell · ' + stats.vertices + ' vertices · ' + stats.edges + ' edges · self-dual 4D polytope');
}

function vtDrawSlice(root, s) {
  var ctx = s.ctx, W = s.W, H = s.H, radius = vtNum(root, 'radius', 100) / 100;
  var w = vtNum(root, 'slice', 0) / 100, tilt = vtNum(root, 'tilt', 25) * Math.PI / 180;
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(tilt);
  for (var i = 8; i >= 0; i--) {
    var z = -radius + (2 * radius * i / 8);
    var r = Math.sqrt(Math.max(0, radius * radius - z * z));
    ctx.globalAlpha = 0.18 + (1 - Math.abs(z) / (radius + 0.01)) * 0.55;
    ctx.strokeStyle = 'hsl(' + (185 + i * 12) + ',90%,68%)';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.ellipse(0, 0, r * Math.min(W, H) * 0.42, r * Math.min(W, H) * 0.18, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, 0, r * Math.min(W, H) * 0.18, r * Math.min(W, H) * 0.42, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore(); ctx.globalAlpha = 1;
  var current = Math.sqrt(Math.max(0, radius * radius - w * w));
  vtDot(ctx, [W / 2, H / 2], 5, '#fef08a');
  vtReadout(root, 'Hypersphere slice at w = ' + w.toFixed(2) + ' · cross-section radius ' + current.toFixed(2) + ' · move the slice through the 4D ball');
}

function vtDrawWave(root, s) {
  var ctx = s.ctx, W = s.W, H = s.H, frequency = vtNum(root, 'frequency', 3), phase = vtNum(root, 'phase', 0), tilt = vtNum(root, 'tilt', 35);
  for (var row = 0; row < 18; row++) {
    ctx.beginPath();
    for (var x = 0; x <= W; x += 4) {
      var u = x / W * Math.PI * 2;
      var y = H * (0.12 + row / 18 * 0.76) + Math.sin(u * frequency + row * 0.32 + phase * Math.PI / 180) * 18 * Math.cos(row / 18 * Math.PI + tilt * Math.PI / 180);
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = 'hsla(' + (185 + row * 7) + ',90%,68%,.72)'; ctx.lineWidth = 1.2; ctx.stroke();
  }
  for (var col = 0; col < 12; col++) {
    ctx.beginPath();
    for (var y = 0; y <= H; y += 5) {
      var x = W * (0.08 + col / 12 * 0.84) + Math.sin(y / H * Math.PI * 2 * frequency + phase * Math.PI / 180 + col) * 12;
      if (y === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = 'hsla(' + (265 + col * 5) + ',85%,72%,.35)'; ctx.lineWidth = 1; ctx.stroke();
  }
  vtReadout(root, '4D harmonic field · frequency ' + frequency.toFixed(1) + ' · phase ' + Math.round(phase) + '° · two perpendicular wave families');
}

function vtIsoCube(ctx, cx, cy, size, angle) {
  var vertices = [], edges = [];
  for (var i = 0; i < 8; i++) {
    var p = [(i & 1) ? 1 : -1, (i & 2) ? 1 : -1, (i & 4) ? 1 : -1];
    vtRotate(p, 0, 1, angle); vtRotate(p, 0, 2, angle * 0.7);
    var q = 3 / (3 - p[2]);
    vertices.push([cx + p[0] * size * q, cy + p[1] * size * q]);
  }
  for (var a = 0; a < 8; a++) for (var b = a + 1; b < 8; b++) {
    var different = 0; for (var d = 0; d < 3; d++) if (((a >> d) & 1) !== ((b >> d) & 1)) different++;
    if (different === 1) edges.push([a, b]);
  }
  for (var e = 0; e < edges.length; e++) vtLine(ctx, vertices[edges[e][0]], vertices[edges[e][1]], 'rgba(125,211,252,.75)', 1.2);
}

function vtDrawUnfold(root, s) {
  var ctx = s.ctx, W = s.W, H = s.H, amount = vtNum(root, 'unfold', 65) / 100;
  var positions = [[-1.35, -0.9], [0, -0.9], [1.35, -0.9], [-1.35, 0.15], [0, 0.15], [1.35, 0.15], [-0.68, 1.15], [0.68, 1.15]];
  for (var i = 0; i < positions.length; i++) {
    var x = W / 2 + positions[i][0] * Math.min(W, H) * 0.22 * amount;
    var y = H / 2 + positions[i][1] * Math.min(W, H) * 0.22 * amount;
    vtIsoCube(ctx, x, y, Math.min(W, H) * 0.075, i * 0.18 + vtNum(root, 'angle', 25) * Math.PI / 180);
  }
  vtReadout(root, 'Tesseract cell net · ' + Math.round(amount * 100) + '% unfolded · eight cubical cells made visible as a 3D shadow');
}

function vtDrawColor(root, s) {
  var ctx = s.ctx, W = s.W, H = s.H, hue = vtNum(root, 'hue', 195), alpha = vtNum(root, 'alpha', 85) / 100;
  var cols = 32, rows = 18, cw = W / cols, ch = H / rows;
  for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++) {
    var h = (hue + x / cols * 150 + y / rows * 55) % 360;
    ctx.fillStyle = 'hsla(' + h + ',85%,' + (35 + y / rows * 35) + '%,' + (0.25 + alpha * 0.75) + ')';
    ctx.fillRect(x * cw, y * ch, cw + 1, ch + 1);
  }
  ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2; ctx.strokeRect(W * 0.18, H * 0.25, W * 0.22, H * 0.25);
  vtReadout(root, 'RGBA colour atlas · hue ' + Math.round(hue) + '° · alpha ' + Math.round(alpha * 100) + '% · the fourth channel changes how the same colour feels');
}

function vtDrawSpacetime(root, s) {
  var ctx = s.ctx, W = s.W, H = s.H, time = vtNum(root, 'time', 0), velocity = vtNum(root, 'velocity', 35) / 100;
  ctx.strokeStyle = 'rgba(125,211,252,.25)'; ctx.lineWidth = 1;
  for (var i = 0; i <= 14; i++) {
    var y = H * i / 14;
    ctx.beginPath();
    for (var x = 0; x <= W; x += 8) {
      var yy = y + Math.sin(x / W * Math.PI * 2 + time * Math.PI / 180 + i) * 5 * velocity;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  for (var j = 0; j <= 18; j++) {
    var x = W * j / 18;
    vtLine(ctx, [x, 0], [W / 2 + (x - W / 2) * (1 - velocity * 0.35), H], 'rgba(167,139,250,.22)', 1);
  }
  ctx.fillStyle = 'rgba(250,204,21,.16)';
  ctx.beginPath(); ctx.moveTo(W / 2, H * 0.18); ctx.lineTo(W * 0.18, H * 0.88); ctx.lineTo(W * 0.82, H * 0.88); ctx.closePath(); ctx.fill();
  vtLine(ctx, [W / 2, H * 0.18], [W * 0.18, H * 0.88], '#facc15', 2);
  vtLine(ctx, [W / 2, H * 0.18], [W * 0.82, H * 0.88], '#facc15', 2);
  vtDot(ctx, [W / 2, H * 0.18 + (time % 360) / 360 * H * 0.5], 6, '#fef08a');
  vtReadout(root, 'Spacetime light-cone lab · time ' + Math.round(time) + '° · velocity ' + Math.round(velocity * 100) + '% of c · the time axis bends the view');
}

function vtDrawKaleido(root, s) {
  var ctx = s.ctx;
  ctx.save(); ctx.translate(s.W / 2, s.H / 2);
  for (var i = 0; i < 12; i++) {
    ctx.save(); ctx.rotate(i * Math.PI / 6 + vtNum(root, 'angle', 0) * Math.PI / 180);
    vtProjectHyper(vtHyperVertices(4), vtHyperEdges(vtHyperVertices(4)), 4, root, 0, 0,
      Math.min(s.W, s.H) * 0.105 * (vtNum(root, 'scale', 100) / 100), ctx, false); ctx.restore();
  }
  ctx.restore(); ctx.globalAlpha = 1;
  vtReadout(root, 'Hyperspace kaleidoscope · twelve rotated projections of one 4D object · symmetry reveals the hidden plane');
}

function vtDrawGarden(root, s) {
  var ctx = s.ctx, W = s.W, H = s.H, seed = vtNum(root, 'seed', 7), terrain = vtNum(root, 'terrain', 55) / 100, bloom = vtNum(root, 'bloom', 60) / 100;
  for (var row = 0; row < 16; row++) {
    ctx.beginPath();
    for (var x = 0; x <= W; x += 5) {
      var y = H * (0.25 + row / 16 * 0.7) + Math.sin(x * 0.018 + seed + row * 0.5) * 22 * terrain + Math.cos(x * 0.041 - seed) * 8 * terrain;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = 'hsla(' + (155 + row * 4) + ',75%,' + (35 + row * 2) + '%,.8)'; ctx.lineWidth = 1.4; ctx.stroke();
  }
  for (var i = 0; i < 42; i++) {
    var px = ((i * 73 + seed * 31) % 997) / 997 * W;
    var py = H * (0.18 + ((i * 37 + seed * 17) % 991) / 991 * 0.68);
    var r = 2 + bloom * 7 * (0.4 + (i % 5) / 5);
    ctx.globalAlpha = 0.35 + bloom * 0.6; vtDot(ctx, [px, py], r, 'hsl(' + (185 + i * 13) + ',90%,72%)');
    ctx.globalAlpha = 1;
  }
  vtReadout(root, 'Extra-dimensional garden · seed ' + Math.round(seed) + ' · terrain ' + Math.round(terrain * 100) + '% · bloom ' + Math.round(bloom * 100) + '%');
}

function vtVisual(root, cfg) {
  var s = vtSetupCanvas(root, cfg.height), last = 0, frame = 0;
  function render() {
    if (!root.isConnected) return;
    vtClear(s, '#101d35', '#05070d');
    switch (cfg.scene) {
      case 'hyper5': vtDrawHyper(root, s, 5); break;
      case 'hyper6': vtDrawHyper(root, s, 6); break;
      case 'cell24': vtDrawCell24(root, s); break;
      case 'slice': vtDrawSlice(root, s); break;
      case 'wave': vtDrawWave(root, s); break;
      case 'unfold': vtDrawUnfold(root, s); break;
      case 'color': vtDrawColor(root, s); break;
      case 'spacetime': vtDrawSpacetime(root, s); break;
      case 'kaleido': vtDrawKaleido(root, s); break;
      case 'garden': vtDrawGarden(root, s); break;
      default: vtDrawHyper(root, s, 4);
    }
  }
  function loop(ts) {
    if (!root.isConnected || !vtNum(root, 'spin', 0)) { frame = 0; return; }
    var dt = Math.min(0.05, (ts - last) / 1000 || 0.016); last = ts;
    ['a', 'b', 'c', 'd', 'e', 'phase', 'angle', 'slice', 'time'].forEach(function (key) {
      var el = root.querySelector('[data-control="' + key + '"]');
      if (!el || el.type !== 'range') return;
      var min = parseFloat(el.min), max = parseFloat(el.max), next = parseFloat(el.value) + dt * 18;
      if (next > max) next = min; if (next < min) next = max;
      el.value = String(next);
      var out = root.querySelector('output[for="' + el.id + '"]');
      if (out) out.textContent = el.value + (el.getAttribute('data-unit') || '');
    });
    render(); frame = requestAnimationFrame(loop);
  }
  function bind() {
    Array.prototype.forEach.call(root.querySelectorAll('[data-control]'), function (el) {
      el.addEventListener('input', function () {
        var out = root.querySelector('output[for="' + el.id + '"]');
        if (out) out.textContent = el.value + (el.getAttribute('data-unit') || '');
        render();
        if (el.getAttribute('data-control') === 'spin' && el.checked && !frame) { last = 0; frame = requestAnimationFrame(loop); }
      });
    });
    var reset = root.querySelector('[data-vt-action="reset"]');
    if (reset) reset.addEventListener('click', function () {
      Array.prototype.forEach.call(root.querySelectorAll('[data-control]'), function (el) { el.value = el.getAttribute('data-default') || (el.type === 'checkbox' ? '' : el.defaultValue); if (el.type === 'checkbox') el.checked = el.getAttribute('data-default') === 'true'; });
      render();
    });
    var png = root.querySelector('[data-vt-action="png"]');
    if (png) png.addEventListener('click', function () {
      var a = document.createElement('a'); a.href = s.canvas.toDataURL('image/png'); a.download = cfg.slug + '.png'; document.body.appendChild(a); a.click(); a.remove();
      vtReadout(root, 'PNG exported locally · no image left your browser');
    });
    window.addEventListener('resize', function () { if (root.isConnected) { s.resize(); render(); } });
  }
  s.resize(); bind(); render();
  if (vtNum(root, 'spin', 0)) frame = requestAnimationFrame(loop);
}

/* ------------------------------- 3D meshes ------------------------------- */

function vtSurface(fn, nu, nv, wrapU, wrapV) {
  var cols = wrapU ? nu : nu + 1, rows = wrapV ? nv : nv + 1, vertices = [], faces = [];
  for (var i = 0; i < cols; i++) for (var j = 0; j < rows; j++) vertices.push(fn(i / nu, j / nv));
  function index(i, j) { return (i % cols) * rows + (j % rows); }
  for (var x = 0; x < nu; x++) for (var y = 0; y < nv; y++) {
    if (!wrapU && x === nu) continue; if (!wrapV && y === nv) continue;
    faces.push([index(x, y), index(x + 1, y), index(x + 1, y + 1), index(x, y + 1)]);
  }
  return { v: vertices, f: faces };
}

function vtTube(points, radius, sides, closed) {
  var vertices = [], faces = [], n = points.length;
  for (var i = 0; i < n; i++) {
    var prev = points[(i - 1 + n) % n], next = points[(i + 1) % n];
    if (!closed && i === 0) prev = points[0]; if (!closed && i === n - 1) next = points[n - 1];
    var tangent = [next[0] - prev[0], next[1] - prev[1], next[2] - prev[2]];
    var length = Math.sqrt(tangent[0] * tangent[0] + tangent[1] * tangent[1] + tangent[2] * tangent[2]) || 1;
    tangent = tangent.map(function (x) { return x / length; });
    var ref = Math.abs(tangent[1]) < 0.85 ? [0, 1, 0] : [1, 0, 0];
    var normal = [tangent[1] * ref[2] - tangent[2] * ref[1], tangent[2] * ref[0] - tangent[0] * ref[2], tangent[0] * ref[1] - tangent[1] * ref[0]];
    var nl = Math.sqrt(normal[0] * normal[0] + normal[1] * normal[1] + normal[2] * normal[2]) || 1;
    normal = normal.map(function (x) { return x / nl; });
    var binormal = [tangent[1] * normal[2] - tangent[2] * normal[1], tangent[2] * normal[0] - tangent[0] * normal[2], tangent[0] * normal[1] - tangent[1] * normal[0]];
    for (var j = 0; j < sides; j++) {
      var a = j / sides * Math.PI * 2, c = Math.cos(a) * radius, s = Math.sin(a) * radius;
      vertices.push([points[i][0] + normal[0] * c + binormal[0] * s, points[i][1] + normal[1] * c + binormal[1] * s, points[i][2] + normal[2] * c + binormal[2] * s]);
    }
  }
  var rings = closed ? n : n - 1;
  for (var r = 0; r < rings; r++) for (var k = 0; k < sides; k++) {
    var nextRing = (r + 1) % n, nextSide = (k + 1) % sides;
    faces.push([r * sides + k, nextRing * sides + k, nextRing * sides + nextSide, r * sides + nextSide]);
  }
  if (!closed) {
    var start = vertices.length; vertices.push(points[0].slice());
    var end = vertices.length; vertices.push(points[n - 1].slice());
    for (var q = 0; q < sides; q++) {
      faces.push([start, (q + 1) % sides, q]);
      faces.push([end, (n - 1) * sides + q, (n - 1) * sides + (q + 1) % sides]);
    }
  }
  return { v: vertices, f: faces };
}

function vtMerge(meshes) {
  var out = { v: [], f: [] };
  meshes.forEach(function (m) {
    var offset = out.v.length; out.v = out.v.concat(m.v);
    m.f.forEach(function (f) { out.f.push(f.map(function (i) { return i + offset; })); });
  });
  return out;
}

function vtBox(cx, cy, cz, sx, sy, sz, angle) {
  var vertices = [], faces = [];
  for (var i = 0; i < 8; i++) {
    var p = [((i & 1) ? 0.5 : -0.5) * sx, ((i & 2) ? 0.5 : -0.5) * sy, ((i & 4) ? 0.5 : -0.5) * sz];
    vtRotate(p, 0, 1, angle); vertices.push([p[0] + cx, p[1] + cy, p[2] + cz]);
  }
  [[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]].forEach(function (f) { faces.push(f); });
  return { v: vertices, f: faces };
}

function vtIcosphere(subdivisions) {
  var t = (1 + Math.sqrt(5)) / 2;
  var vertices = [[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]].map(function (p) {
    var l = Math.sqrt(p[0]*p[0]+p[1]*p[1]+p[2]*p[2]); return p.map(function (x) { return x/l; });
  });
  var faces = [[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];
  for (var s = 0; s < subdivisions; s++) {
    var cache = {}, next = [];
    function midpoint(a, b) {
      var key = a < b ? a + ':' + b : b + ':' + a;
      if (cache[key] !== undefined) return cache[key];
      var p = [(vertices[a][0]+vertices[b][0])/2,(vertices[a][1]+vertices[b][1])/2,(vertices[a][2]+vertices[b][2])/2];
      var l = Math.sqrt(p[0]*p[0]+p[1]*p[1]+p[2]*p[2]); p = p.map(function (x) { return x/l; });
      var index = vertices.length; vertices.push(p); cache[key] = index; return index;
    }
    faces.forEach(function (f) {
      var a=midpoint(f[0],f[1]), b=midpoint(f[1],f[2]), c=midpoint(f[2],f[0]);
      next.push([f[0],a,c],[f[1],b,a],[f[2],c,b],[a,b,c]);
    }); faces = next;
  }
  return { v: vertices, f: faces };
}

function vtModel(kind, p) {
  var detail = Math.max(8, Math.round(p.detail || 24)), twist = (p.twist || 0) * Math.PI / 180, size = p.size || 1, i, j, points;
  if (kind === 'torus-knot') {
    points = [];
    for (i = 0; i < detail * 2; i++) { var t = i / (detail * 2) * Math.PI * 2, r = 0.72 + 0.22 * Math.cos(3 * t + twist); points.push([r * Math.cos(2*t) * size, r * Math.sin(2*t) * size, 0.38 * Math.sin(3*t) * size]); }
    return vtTube(points, 0.12 * size, 10, true);
  }
  if (kind === 'mobius') return vtSurface(function (u, v) {
    var t = u * Math.PI * 2, w = (v - 0.5) * 1.25, r = 1 + w * 0.38 * Math.cos(t / 2 + twist);
    return [r * Math.cos(t) * size, r * Math.sin(t) * size, w * Math.sin(t / 2 + twist) * size];
  }, detail, 8, true, false);
  if (kind === 'helix') {
    points = [];
    for (i = 0; i <= detail * 3; i++) { var h = i / (detail * 3), a = h * Math.PI * 6 + twist; points.push([Math.cos(a) * 0.65 * size, Math.sin(a) * 0.65 * size, (h - 0.5) * 2.4 * size]); }
    return vtTube(points, 0.13 * size, 10, false);
  }
  if (kind === 'icosphere') {
    var sphere = vtIcosphere(Math.max(0, Math.min(3, Math.round((detail - 12) / 12))));
    sphere.v = sphere.v.map(function (v) { var p = v.map(function (x) { return x * size; }); vtRotate(p, 0, 1, twist); return p; });
    return sphere;
  }
  if (kind === 'rose') {
    points = [];
    for (i = 0; i < detail * 3; i++) { var r = i / (detail * 3) * Math.PI * 2, radius = (0.55 + 0.35 * Math.cos(5 * r + twist)) * size; points.push([radius * Math.cos(r) * Math.cos(2*r), radius * Math.sin(r) * Math.cos(2*r), radius * Math.sin(2*r) * 0.65]); }
    return vtTube(points, 0.075 * size, 8, true);
  }
  if (kind === 'torus') return vtSurface(function (u, v) {
    var a = u * Math.PI * 2, b = v * Math.PI * 2, ring = 0.72 + 0.08 * Math.sin(8*a + twist), tube = 0.3 + 0.035 * Math.sin(12*b);
    return [(ring + tube * Math.cos(b)) * Math.cos(a) * size, (ring + tube * Math.cos(b)) * Math.sin(a) * size, tube * Math.sin(b) * size];
  }, detail * 2, 12, true, true);
  if (kind === 'braid') {
    var meshes = [];
    for (j = 0; j < 3; j++) { points = []; for (i = 0; i < detail * 3; i++) { var q = i / (detail * 3) * Math.PI * 2, a = q + j * Math.PI * 2 / 3, rr = 0.72 + 0.12 * Math.sin(3*q + twist); points.push([rr * Math.cos(a) * size, rr * Math.sin(a) * size, 0.22 * Math.sin(6*q + j * 2.1) * size]); } meshes.push(vtTube(points, 0.075 * size, 8, true)); }
    return vtMerge(meshes);
  }
  if (kind === 'crystal') {
    var crystal = vtIcosphere(Math.max(0, Math.min(2, Math.round((detail - 12) / 18))));
    var cscale = 1 + 0.28 * Math.cos(twist);
    crystal.v = crystal.v.map(function (v) { return [v[0] * size * cscale, v[1] * size * (2 - cscale), v[2] * size * cscale]; }); return crystal;
  }
  if (kind === 'staircase') {
    var steps = [];
    for (i = 0; i < detail; i++) { var a = i / detail * Math.PI * 4 + twist, radius = 0.85 * size; steps.push(vtBox(Math.cos(a)*radius, Math.sin(a)*radius, (i/detail-0.5)*2.2*size, 0.65*size, 0.22*size, 0.16*size, a)); }
    steps.push(vtTube([[0,0,-1.2*size],[0,0,1.2*size]], 0.12*size, 10, false)); return vtMerge(steps);
  }
  // Hyperboloid: a ruled surface whose radius opens as it travels in Z.
  return vtSurface(function (u, v) {
    var a = u * Math.PI * 2, z = (v - 0.5) * 2.2, r = Math.sqrt(1 + Math.pow(z * 0.85, 2)) * 0.55 + 0.08 * Math.sin(6*a + twist);
    return [(r * Math.cos(a + z * twist) ) * size, (r * Math.sin(a + z * twist)) * size, z * size];
  }, detail * 2, 12, true, false);
}

function vtObj(mesh, slug) {
  var lines = ['# ' + slug + ' — generated locally', '# units are arbitrary; scale in your modelling program'];
  mesh.v.forEach(function (v) { lines.push('v ' + v.map(function (n) { return n.toFixed(6); }).join(' ')); });
  mesh.f.forEach(function (f) { lines.push('f ' + f.map(function (i) { return i + 1; }).join(' ')); });
  return lines.join('\n') + '\n';
}

function vtStl(mesh, slug) {
  var lines = ['solid ' + slug];
  mesh.f.forEach(function (f) {
    for (var k = 1; k < f.length - 1; k++) {
      var a = mesh.v[f[0]], b = mesh.v[f[k]], c = mesh.v[f[k+1]];
      var u = [b[0]-a[0],b[1]-a[1],b[2]-a[2]], v = [c[0]-a[0],c[1]-a[1],c[2]-a[2]];
      var n = [u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]], l = Math.sqrt(n[0]*n[0]+n[1]*n[1]+n[2]*n[2]) || 1;
      n = n.map(function (x) { return x/l; });
      lines.push('  facet normal ' + n.map(function (x) { return x.toFixed(6); }).join(' ')); lines.push('    outer loop');
      [a,b,c].forEach(function (p) { lines.push('      vertex ' + p.map(function (x) { return x.toFixed(6); }).join(' ')); });
      lines.push('    endloop'); lines.push('  endfacet');
    }
  }); lines.push('endsolid ' + slug); return lines.join('\n') + '\n';
}

function vt3D(root, cfg) {
  var s = vtSetupCanvas(root, cfg.height || 400), mesh, last = 0, frame = 0;
  function params() { return { size: vtNum(root, 'size', 100) / 100, detail: vtNum(root, 'detail', 24), twist: vtNum(root, 'twist', 35) }; }
  function rebuild() { mesh = vtModel(cfg.model, params()); }
  function render() {
    if (!root.isConnected || !mesh) return;
    var rotation = vtNum(root, 'rotation', 25) * Math.PI / 180, tilt = vtNum(root, 'tilt', 20) * Math.PI / 180;
    var vertices = mesh.v.map(function (source) {
      var p = source.slice(); vtRotate(p, 0, 1, rotation); vtRotate(p, 0, 2, tilt);
      var q = 4 / Math.max(1.5, 4 - p[2]); return [s.W / 2 + p[0] * Math.min(s.W, s.H) * 0.25 * q, s.H / 2 + p[1] * Math.min(s.W, s.H) * 0.25 * q, p[2]];
    });
    // Fit the rotated mesh to the actual canvas. This is especially important
    // for thin ribbons and tall staircases, whose bounds change with rotation.
    var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    vertices.forEach(function (p) {
      minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]);
      minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]);
    });
    var spanX = Math.max(1, maxX - minX), spanY = Math.max(1, maxY - minY);
    var sizeFactor = Math.max(0.1, vtNum(root, 'size', 100) / 100);
    var baseSpanX = Math.max(1, spanX / sizeFactor), baseSpanY = Math.max(1, spanY / sizeFactor);
    var fit = Math.min(s.W * 0.84 / baseSpanX, s.H * 0.80 / baseSpanY, 3) * sizeFactor;
    fit = Math.min(fit, s.W * 0.94 / spanX, s.H * 0.94 / spanY);
    var centerX = (minX + maxX) / 2, centerY = (minY + maxY) / 2;
    vertices.forEach(function (p) {
      p[0] = s.W / 2 + (p[0] - centerX) * fit;
      p[1] = s.H / 2 + (p[1] - centerY) * fit;
    });
    vtClear(s, '#171b35', '#05070d');
    var faces = mesh.f.map(function (f) { return { f: f, z: f.reduce(function (sum, i) { return sum + vertices[i][2]; }, 0) / f.length }; }).sort(function (a,b) { return a.z - b.z; });
    var wire = vtNum(root, 'wire', 0);
    faces.forEach(function (item, index) {
      var ctx = s.ctx; ctx.beginPath();
      item.f.forEach(function (vertex, i) { if (i === 0) ctx.moveTo(vertices[vertex][0], vertices[vertex][1]); else ctx.lineTo(vertices[vertex][0], vertices[vertex][1]); }); ctx.closePath();
      var depth = Math.max(0, Math.min(1, (item.z + 1.5) / 3));
      if (!wire) { ctx.fillStyle = 'hsla(' + (190 + index % 70) + ',75%,' + (28 + depth * 38) + '%,.9)'; ctx.fill(); }
      ctx.strokeStyle = wire ? 'rgba(165,243,252,.85)' : 'rgba(224,242,254,.28)'; ctx.lineWidth = wire ? 1 : 0.55; ctx.stroke();
    });
    vtReadout(root, mesh.v.length.toLocaleString() + ' vertices · ' + mesh.f.length.toLocaleString() + ' faces · OBJ and STL exported locally');
  }
  function loop(ts) {
    if (!root.isConnected || !vtNum(root, 'spin', 0)) { frame = 0; return; }
    var dt = Math.min(0.05, (ts - last) / 1000 || 0.016); last += dt;
    var rotation = root.querySelector('[data-control="rotation"]');
    if (rotation) {
      rotation.value = String((parseFloat(rotation.value) + dt * 18) % 360);
      var out = root.querySelector('output[for="' + rotation.id + '"]');
      if (out) out.textContent = rotation.value + '°';
    }
    render(); frame = requestAnimationFrame(loop);
  }
  function download(text, extension, type) {
    var blob = new Blob([text], { type: type }), url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = cfg.slug + '.' + extension; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 0);
    vtReadout(root, extension.toUpperCase() + ' exported locally · ' + mesh.v.length.toLocaleString() + ' vertices · no upload');
  }
  function bind() {
    Array.prototype.forEach.call(root.querySelectorAll('[data-control]'), function (el) {
      el.addEventListener('input', function () {
        var out = root.querySelector('output[for="' + el.id + '"]'); if (out) out.textContent = el.value + (el.getAttribute('data-unit') || '');
        if (['size','detail','twist'].indexOf(el.getAttribute('data-control')) >= 0) rebuild(); render();
        if (el.getAttribute('data-control') === 'spin' && el.checked && !frame) { last = 0; frame = requestAnimationFrame(loop); }
      });
    });
    Array.prototype.forEach.call(root.querySelectorAll('[data-vt-export]'), function (button) {
      button.addEventListener('click', function () { var format = button.getAttribute('data-vt-export'); download(format === 'obj' ? vtObj(mesh, cfg.slug) : vtStl(mesh, cfg.slug), format, 'text/plain'); });
    });
    var reset = root.querySelector('[data-vt-action="reset"]');
    if (reset) reset.addEventListener('click', function () {
      Array.prototype.forEach.call(root.querySelectorAll('[data-control]'), function (el) { if (el.type === 'checkbox') el.checked = el.getAttribute('data-default') === 'true'; else el.value = el.getAttribute('data-default'); });
      rebuild(); render();
    });
    window.addEventListener('resize', function () { if (root.isConnected) { s.resize(); render(); } });
  }
  rebuild(); s.resize(); bind(); render();
  if (vtNum(root, 'spin', 0)) frame = requestAnimationFrame(loop);
}
