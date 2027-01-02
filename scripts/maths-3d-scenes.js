/* Mathematical scenes for generate-maths-3d-cards.py. All coordinates are local. */
(function () {
  'use strict';
  var TAU = Math.PI * 2;
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function fmt(n, d) {
    if (!isFinite(n)) return '—';
    if (Math.abs(n) < 0.0000001) n = 0;
    return String(Number(n.toFixed(d == null ? 3 : d)));
  }
  function add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function mul(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function len(a) { return Math.sqrt(dot(a, a)); }
  function unit(a) { var l = len(a) || 1; return mul(a, 1 / l); }
  function factorial(n) { var r = 1; for (var i = 2; i <= n; i++) r *= i; return r; }
  function pathCircle(v, center, radius, z, color, width, segments) {
    var pts = [], n = segments || 64;
    for (var i = 0; i <= n; i++) { var a = i / n * TAU; pts.push([center[0] + radius * Math.cos(a), center[1] + radius * Math.sin(a), z]); }
    v.path(pts, color, width || 1.2, { alpha: 0.65 });
  }
  function arc(a, b, radius, color, v, n) {
    var omega = Math.acos(clamp(dot(a, b), -1, 1)), pts = [], count = n || 28;
    for (var i = 0; i <= count; i++) {
      var t = i / count;
      var p = omega < 0.0001 ? mul(add(a, b), 0.5) :
        add(mul(a, Math.sin((1 - t) * omega) / Math.sin(omega)), mul(b, Math.sin(t * omega) / Math.sin(omega)));
      pts.push(mul(unit(p), radius));
    }
    v.path(pts, color, 2.1, { alpha: 0.95 });
  }
  function box(v, center, size, color, alpha) {
    var x = center[0], y = center[1], z = center[2], s = size / 2;
    var vertices = [[x-s,y-s,z-s],[x+s,y-s,z-s],[x+s,y+s,z-s],[x-s,y+s,z-s],[x-s,y-s,z+s],[x+s,y-s,z+s],[x+s,y+s,z+s],[x-s,y+s,z+s]];
    v.polyhedron(vertices, [[0,1,2,3],[4,7,6,5],[0,4,5,1],[1,5,6,2],[2,6,7,3],[3,7,4,0]], color, { alpha: alpha == null ? 0.82 : alpha, stroke: 'rgba(220,245,255,.22)' });
  }
  function hue(t) { return [45 + 180 * t, 130 + 90 * (1 - t), 245 - 100 * t]; }

  M3D.scenes['maths-3d-gaussian-surface'] = function (v, p) {
    var sx = Math.max(0.25, p.sx), sy = Math.max(0.25, p.sy), rho = clamp(p.rho, -0.85, 0.85);
    var peak = 1 / (TAU * sx * sy * Math.sqrt(1 - rho * rho)), height = 2.6, zscale = height / peak;
    var root = Math.sqrt(1 - rho * rho);
    function density(x, y) {
      var a = (x - p.mx) / sx, b = (y - p.my) / sy;
      return peak * Math.exp(-(a * a - 2 * rho * a * b + b * b) / (2 * (1 - rho * rho)));
    }
    v.grid(3, 1, { z: -0.12 }); v.axes(2.8);
    v.surface(function (u, w) { var x = (u - 0.5) * 5, y = (w - 0.5) * 5; return [x, y, density(x, y) * zscale]; }, 38, 34,
      function (c) { var t = clamp(c[2] / height, 0, 1); return [35 + 80 * t, 105 + 100 * t, 245 - 65 * t]; },
      { u0: 0, u1: 1, v0: 0, v1: 1, alpha: 0.9 });
    /* These are exact Mahalanobis ellipses, not circular stand-ins. */
    for (var k = 1; k <= 4; k++) {
      var level = k / 5, radius = Math.sqrt(-2 * Math.log(level)), pts = [];
      for (var i = 0; i <= 64; i++) {
        var t = i / 64 * TAU, ct = Math.cos(t), st = Math.sin(t);
        pts.push([p.mx + radius * sx * ct,
          p.my + radius * sy * (rho * ct + root * st), level * height + 0.018]);
      }
      v.path(pts, [251, 191, 36], 1.15, { alpha: 0.72 });
    }
    return { readout: 'Density peak = ' + fmt(peak) + ' · σx = ' + fmt(sx) + ', σy = ' + fmt(sy) + ', correlation = ' + fmt(rho) + ' · vertical relief ×' + fmt(zscale), hud: 'Bivariate Gaussian · vertical relief exaggerated' };
  };

  M3D.scenes['maths-3d-lorenz-attractor'] = function (v, p) {
    var sigma = p.sigma, rho = p.rho, beta = p.beta, x = 0.1, y = 0, z = 0, pts = [], colors = [];
    for (var i = 0; i < 2800; i++) {
      var dx = sigma * (y - x), dy = x * (rho - z) - y, dz = x * y - beta * z;
      x += dx * 0.004; y += dy * 0.004; z += dz * 0.004;
      if (i % 2 === 0) { pts.push([x * 0.075, y * 0.075, (z - 25) * 0.075]); colors.push(z); }
    }
    v.grid(3, 1, { z: -1.65 }); v.axes(2.1);
    for (i = 1; i < pts.length; i++) v.line(pts[i - 1], pts[i], hue(clamp((colors[i] - 5) / 42, 0, 1)), 1.25, { alpha: 0.82 });
    for (i = 0; i < pts.length; i += 90) v.point(pts[i], 0.035, [240, 249, 255], { glow: false });
    return { readout: 'σ = ' + fmt(sigma) + ' · ρ = ' + fmt(rho) + ' · β = ' + fmt(beta) + ' · 1,400 trajectory samples', hud: 'Lorenz system · deterministic chaos in three dimensions' };
  };

  M3D.scenes['maths-3d-mandelbulb'] = function (v, p) {
    var power = clamp(Math.round(p.power), 2, 8), iterations = clamp(Math.round(p.detail), 2, 5), N = 25, points = [], maxR = 2.7;
    var escaped = new Array(N * N * N), radius = new Array(N * N * N);
    function index(x, y, z) { return (x * N + y) * N + z; }
    /* Classify a regular volume first.  A finite-iteration distance estimate
       alone is not a surface test: deeply interior points can have tiny values. */
    for (var ix = 0; ix < N; ix++) for (var iy = 0; iy < N; iy++) for (var iz = 0; iz < N; iz++) {
      var ox = (ix / (N - 1) - 0.5) * 3.4, oy = (iy / (N - 1) - 0.5) * 3.4, oz = (iz / (N - 1) - 0.5) * 3.4;
      var x = ox, y = oy, z = oz, r = Math.sqrt(x * x + y * y + z * z);
      for (var k = 0; k < iterations && r < maxR && isFinite(r); k++) {
        var theta = Math.acos(clamp(z / (r || 1), -1, 1)), phi = Math.atan2(y, x), rp = Math.pow(r, power);
        x = rp * Math.sin(power * theta) * Math.cos(power * phi) + ox;
        y = rp * Math.sin(power * theta) * Math.sin(power * phi) + oy;
        z = rp * Math.cos(power * theta) + oz;
        r = Math.sqrt(x * x + y * y + z * z);
      }
      var id = index(ix, iy, iz); escaped[id] = !isFinite(r) || r >= maxR; radius[id] = r;
    }
    /* Keep non-escaped samples next to an escaped sample: this is the visible
       boundary shell, rather than a cloud filling the whole interior. */
    for (ix = 0; ix < N; ix++) for (iy = 0; iy < N; iy++) for (iz = 0; iz < N; iz++) {
      id = index(ix, iy, iz); if (escaped[id]) continue;
      var boundary = false;
      for (var d = 0; d < 6 && !boundary; d++) {
        var dx = d === 0 ? 1 : d === 1 ? -1 : 0, dy = d === 2 ? 1 : d === 3 ? -1 : 0, dz = d === 4 ? 1 : d === 5 ? -1 : 0;
        var nx = ix + dx, ny = iy + dy, nz = iz + dz;
        if (nx >= 0 && nx < N && ny >= 0 && ny < N && nz >= 0 && nz < N && escaped[index(nx, ny, nz)]) boundary = true;
      }
      if (boundary) points.push([(ix / (N - 1) - 0.5) * 3.4, (iy / (N - 1) - 0.5) * 3.4, (iz / (N - 1) - 0.5) * 3.4, radius[id]]);
    }
    var stride = Math.max(1, Math.ceil(points.length / 1400));
    v.grid(3, 1, { z: -1.75 }); v.axes(2.1);
    for (var i = 0; i < points.length; i += stride) {
      var q = points[i], t = clamp(Math.sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2]) / 2.2, 0, 1);
      v.point([q[0], q[1], q[2]], 0.034, hue(t), { glow: false });
    }
    return { readout: 'Mandelbulb power = ' + power + ' · ' + iterations + ' iterations · ' + Math.ceil(points.length / stride) + ' sampled surface points', hud: 'Mandelbulb escape-boundary point cloud' };
  };

  function legendre(l, m, x) {
    var pmm = 1;
    if (m > 0) {
      var somx2 = Math.sqrt(Math.max(0, (1 - x) * (1 + x))), fact = 1;
      for (var i = 1; i <= m; i++) { pmm *= -fact * somx2; fact += 2; }
    }
    if (l === m) return pmm;
    var pmmp1 = x * (2 * m + 1) * pmm;
    if (l === m + 1) return pmmp1;
    for (var ll = m + 2; ll <= l; ll++) {
      var pll = ((2 * ll - 1) * x * pmmp1 - (ll + m - 1) * pmm) / (ll - m);
      pmm = pmmp1; pmmp1 = pll;
    }
    return pmmp1;
  }
  M3D.scenes['maths-3d-spherical-harmonics'] = function (v, p) {
    var l = clamp(Math.round(p.l), 1, 4), m = clamp(Math.round(p.m), -l, l), am = Math.abs(m);
    function harmonic(theta, phi) {
      var y = legendre(l, am, Math.cos(theta));
      return y * (m < 0 ? Math.sin(am * phi) : Math.cos(am * phi));
    }
    v.axes(1.55);
    v.surface(function (phi, theta) {
      var y = harmonic(theta, phi), r = 0.28 + 0.72 * Math.abs(y);
      return [r * Math.sin(theta) * Math.cos(phi), r * Math.sin(theta) * Math.sin(phi), r * Math.cos(theta)];
    }, 42, 26, function (c, n, i, j) {
      var y = harmonic((j / 26) * Math.PI, (i / 42) * TAU); return y >= 0 ? [56, 189, 248] : [251, 113, 133];
    }, { u0: 0, u1: TAU, v0: 0, v1: Math.PI, alpha: 0.82 });
    pathCircle(v, [0, 0], 1.08, 0, [148, 163, 184], 0.8, 64);
    return { readout: 'Real spherical harmonic · l = ' + l + ', m = ' + m + ' · cyan positive / rose negative', hud: 'Associated Legendre pattern on a sphere' };
  };

  M3D.scenes['maths-3d-quadratic-forms'] = function (v, p) {
    var s = p.scale; v.grid(3, 1, { z: -1.55 }); v.axes(2.1);
    if (p.form === 'ellipsoid') {
      v.surface(function (u, w) { return [s * Math.sin(w) * Math.cos(u), 0.72 * s * Math.sin(w) * Math.sin(u), 1.25 * s * Math.cos(w)]; }, 34, 24,
        function (c) { return [80 + c[2] * 35, 170, 245 - c[2] * 40]; }, { u0: 0, u1: TAU, v0: 0, v1: Math.PI, alpha: 0.86 });
      return { readout: 'Ellipsoid: x² + (y/0.72)² + (z/1.25)² = 1 · positive-definite quadratic form', hud: 'Three positive eigenvalues · closed surface' };
    }
    if (p.form === 'hyperboloid') {
      v.surface(function (u, w) { var r = Math.cosh(w * 1.15); return [s * r * Math.cos(u), 0.75 * s * r * Math.sin(u), 0.65 * s * Math.sinh(w * 1.15)]; }, 36, 22,
        function (c) { return [190, 110 + c[2] * 35, 235]; }, { u0: 0, u1: TAU, v0: -1, v1: 1, alpha: 0.82 });
      return { readout: 'One-sheet hyperboloid · mixed-sign quadratic form · indefinite', hud: 'A hyperbola rotated around its axis' };
    }
    var saddle = p.form === 'saddle';
    v.surface(function (x, y) { return [x * s, y * s, (x * x + (saddle ? -1 : 1) * y * y) * 0.42 * s]; }, 32, 28,
      function (c) { var t = clamp((c[2] + 1) / 2, 0, 1); return [70 + 150 * t, 130 + 70 * (1 - t), 240]; },
      { u0: -1.5, u1: 1.5, v0: -1.5, v1: 1.5, alpha: 0.86 });
    return { readout: (saddle ? 'Hyperbolic paraboloid (saddle): z = x² − y²' : 'Elliptic paraboloid: z = x² + y²') + ' · scale ' + fmt(s), hud: saddle ? 'Negative curvature at the origin' : 'Positive curvature at the origin' };
  };

  M3D.scenes['maths-3d-convex-optimization'] = function (v, p) {
    var a = p.a, b = p.b, c = p.c, dx = p.dx, dy = p.dy, det = a * c - b * b;
    if (det <= 0.04) throw new Error('Choose a positive-definite quadratic: a·c − b² must be greater than zero.');
    var xo = (dx * c - b * dy) / det, yo = (a * dy - b * dx) / det, minimum = -dx * xo - dy * yo;
    function f(x, y) { return a * x * x + 2 * b * x * y + c * y * y - 2 * dx * x - 2 * dy * y - minimum; }
    v.grid(3, 1, { z: -0.12 }); v.axes(2.1);
    v.surface(function (x, y) { return [x, y, f(x, y) * 0.35]; }, 34, 30,
      function (q) { var t = clamp(q[2] / 2.2, 0, 1); return [45 + 160 * t, 120 + 100 * (1 - t), 245 - 60 * t]; },
      { u0: -2, u1: 2, v0: -2, v1: 2, alpha: 0.88 });
    for (var k = 1; k <= 4; k++) {
      var r = Math.sqrt(k * 0.22 / Math.min(a, c)), pts = [];
      for (var i = 0; i <= 56; i++) { var t = i / 56 * TAU; pts.push([xo + r * Math.cos(t), yo + r * Math.sin(t), -0.08]); }
      v.path(pts, [251, 191, 36], 1.1, { alpha: 0.65 });
    }
    v.point([xo, yo, 0.03], 0.085, [250, 204, 21]); v.label([xo, yo, 0.28], 'minimum', [254, 240, 138]);
    return { readout: 'Minimiser = (' + fmt(xo) + ', ' + fmt(yo) + ') · minimum = ' + fmt(minimum) + ' · determinant = ' + fmt(det), hud: 'Convex quadratic loss landscape' };
  };

  M3D.scenes['maths-3d-pascal-pyramid'] = function (v, p) {
    var n = clamp(Math.round(p.layers), 3, 7), vertices = [[-1,-1,-1],[1,-1,-1],[-1,1,-1],[0,0,1.5]], points = [], lookup = {};
    function fact4(i, j, k, l) { return factorial(n) / (factorial(i) * factorial(j) * factorial(k) * factorial(l)); }
    for (var i = 0; i <= n; i++) for (var j = 0; j <= n - i; j++) for (var k = 0; k <= n - i - j; k++) {
      var l = n - i - j - k, q = [0, 0, 0], weights = [i, j, k, l], coefficient = fact4(i, j, k, l);
      for (var d = 0; d < 3; d++) for (var t = 0; t < 4; t++) q[d] += vertices[t][d] * weights[t] / n;
      var index = points.length; points.push({ p: q, c: coefficient, key: i + ',' + j + ',' + k + ',' + l }); lookup[points[index].key] = index;
    }
    var max = 0; points.forEach(function (q) { max = Math.max(max, q.c); });
    v.grid(3, 1, { z: -1.65 }); v.axes(2.1);
    points.forEach(function (q, index) {
      Object.keys(lookup).forEach(function (key) {
        var other = lookup[key]; if (other <= index) return;
        var delta = key.split(',').map(function (x, d) { return Math.abs(+x - points[index].key.split(',')[d]); }).reduce(function (a, b) { return a + b; }, 0);
        if (delta === 2) v.line(q.p, points[other].p, [103, 232, 249], 0.8, { alpha: 0.32 });
      });
      v.point(q.p, 0.025 + 0.045 * q.c / max, hue(q.c / max), { glow: false });
    });
    return { readout: 'Order ' + n + ' · ' + points.length + ' tetrahedral lattice points · largest multinomial coefficient = ' + max, hud: 'Pascal pyramid · coefficients count arrangements' };
  };

  M3D.scenes['maths-3d-modular-arithmetic'] = function (v, p) {
    var m = clamp(Math.round(p.modulus), 2, 12), base = ((Math.round(p.base) % m) + m) % m, residue = 1, seen = {}, residues = [], pts = [];
    for (var i = 0; i <= m * 2; i++) {
      if (seen[residue]) break; seen[residue] = true; residues.push(residue);
      var a = i / m * TAU, z = (residue / Math.max(1, m - 1) - 0.5) * 1.8;
      pts.push([Math.cos(a), Math.sin(a), z]); residue = (residue * base) % m;
    }
    v.grid(3, 1, { z: -1.35 }); v.axes(1.8);
    for (i = 1; i < pts.length; i++) v.line(pts[i - 1], pts[i], hue((residues[i] || 0) / m), 2.1, { alpha: 0.9 });
    pts.forEach(function (q, i) { v.point(q, 0.065, hue(residues[i] / m)); v.label([q[0] * 1.18, q[1] * 1.18, q[2]], String(residues[i]), [220, 240, 255]); });
    return { readout: 'Modulo ' + m + ' · base ' + base + ' · cycle length ' + residues.length + ' · residues ' + residues.join(' → '), hud: 'Powers modulo m on a cylindrical residue map' };
  };

  M3D.scenes['maths-3d-spherical-geometry'] = function (v, p) {
    var spread = p.spread * Math.PI / 180, tilt = p.tilt * Math.PI / 180;
    var A = [0, 0, 1], B = [Math.sin(spread), 0, Math.cos(spread)], C = [Math.sin(spread) * Math.cos(tilt), Math.sin(spread) * Math.sin(tilt), Math.cos(spread)];
    v.surface(function (phi, theta) { return [Math.sin(theta) * Math.cos(phi), Math.sin(theta) * Math.sin(phi), Math.cos(theta)]; }, 30, 18,
      [60, 120, 210], { u0: 0, u1: TAU, v0: 0, v1: Math.PI, alpha: 0.16, stroke: 'rgba(125,211,252,.12)' });
    pathCircle(v, [0, 0], 1.01, 0, [148, 163, 184], 1, 72);
    arc(A, B, 1.035, [250, 204, 21], v); arc(B, C, 1.035, [250, 204, 21], v); arc(C, A, 1.035, [250, 204, 21], v);
    [A, B, C].forEach(function (q, i) { v.point(mul(q, 1.04), 0.07, [244, 114, 182]); v.label(mul(q, 1.18), String.fromCharCode(65 + i), [255, 228, 230]); });
    function side(a, b) { return Math.acos(clamp(dot(a, b), -1, 1)); }
    function angleAt(P, A1, B1) {
      var ta = unit(sub(A1, mul(P, dot(P, A1)))), tb = unit(sub(B1, mul(P, dot(P, B1))));
      return Math.acos(clamp(dot(ta, tb), -1, 1));
    }
    var sides = [side(B, C), side(C, A), side(A, B)].map(function (x) { return x * 180 / Math.PI; });
    var angles = [angleAt(A, B, C), angleAt(B, C, A), angleAt(C, A, B)].map(function (x) { return x * 180 / Math.PI; });
    return { readout: 'Sides = ' + sides.map(function (x) { return fmt(x, 1) + '°'; }).join(', ') + ' · angle sum = ' + fmt(angles.reduce(function (a, b) { return a + b; }, 0), 1) + '°', hud: 'Spherical triangle · great-circle arcs' };
  };

  M3D.scenes['maths-3d-fourier-waves'] = function (v, p) {
    var count = clamp(Math.round(p.harmonics), 1, 8), phase = p.phase * Math.PI / 180, amp = p.amp;
    v.grid(3, 1, { z: -1.45 }); v.axes(2.1);
    for (var h = 1; h <= count; h++) {
      var pts = [], yoff = (h - (count + 1) / 2) * 0.22;
      for (var i = 0; i <= 100; i++) { var x = -2 + i / 100 * 4; pts.push([x, yoff + 0.1 * Math.sin(h * x + phase), 0.12 * Math.cos(h * x + phase)]); }
      v.path(pts, hue((h - 1) / Math.max(1, count - 1)), 1.25, { alpha: 0.72 });
    }
    var result = [];
    for (i = 0; i <= 140; i++) { var x = -2 + i / 140 * 4, z = 0; for (h = 1; h <= count; h++) z += Math.sin(h * x + phase) / h; result.push([x, 0, z * amp * 0.65]); }
    v.path(result, [250, 204, 21], 2.8, { alpha: 0.98 });
    return { readout: 'Fourier synthesis · ' + count + ' harmonic' + (count === 1 ? '' : 's') + ' · phase ' + fmt(p.phase, 0) + '° · amplitude ' + fmt(amp), hud: 'Individual harmonics and their resultant wave' };
  };

  M3D.scenes['maths-3d-petersen-graph'] = function (v, p) {
    var twist = p.twist * Math.PI / 180, lift = p.lift, outer = [], inner = [];
    for (var i = 0; i < 5; i++) {
      var a = i / 5 * TAU; outer.push([1.25 * Math.cos(a), 1.25 * Math.sin(a), 0.65 + lift * 0.25]);
      var b = a + twist; inner.push([0.65 * Math.cos(b), 0.65 * Math.sin(b), -0.65 - lift * 0.25]);
    }
    v.grid(3, 1, { z: -1.45 }); v.axes(1.9);
    for (i = 0; i < 5; i++) {
      v.line(outer[i], outer[(i + 1) % 5], [56, 189, 248], 2.1);
      v.line(inner[i], inner[(i + 2) % 5], [251, 113, 133], 2.1);
      v.line(outer[i], inner[i], [250, 204, 21], 1.5, { alpha: 0.8 });
    }
    outer.concat(inner).forEach(function (q, i) { v.point(q, 0.075, i < 5 ? [56, 189, 248] : [251, 113, 133]); v.label(add(q, [0, 0, 0.18]), String(i), [230, 245, 255]); });
    return { readout: 'Petersen graph · 10 vertices · 15 edges · non-planar embedding', hud: 'Outer pentagon, inner pentagram, five spokes' };
  };

  M3D.scenes['maths-3d-euler-characteristic'] = function (v, p) {
    var s = p.scale, shape = p.shape, vertices = [], faces = [], color = [94, 180, 245];
    if (shape === 'tetrahedron') {
      vertices = [[1,1,1],[-1,-1,1],[-1,1,-1],[1,-1,-1]]; faces = [[0,1,2],[0,3,1],[0,2,3],[1,3,2]];
    } else if (shape === 'cube') {
      for (var i = 0; i < 8; i++) vertices.push([(i & 1 ? 1 : -1), (i & 2 ? 1 : -1), (i & 4 ? 1 : -1)]);
      faces = [[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]];
    } else if (shape === 'octahedron') {
      vertices = [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]; faces = [[0,2,4],[2,1,4],[1,3,4],[3,0,4],[2,0,5],[1,2,5],[3,1,5],[0,3,5]];
    }
    v.grid(3, 1, { z: -1.55 }); v.axes(1.9);
    var V, E, F, chi;
    if (shape === 'torus') {
      var nu = 20, nv = 10;
      v.surface(function (u, w) { var R = 1 + 0.36 * Math.cos(w); return [s * R * Math.cos(u), s * R * Math.sin(u), s * 0.36 * Math.sin(w)]; }, nu, nv,
        function (c) { return [75 + c[2] * 45, 155, 235]; }, { u0: 0, u1: TAU, v0: 0, v1: TAU, alpha: 0.82 });
      V = nu * nv; E = 2 * V; F = V; chi = V - E + F;
      for (i = 0; i < nu; i += 2) for (var j = 0; j < nv; j += 2) { var u = i / nu * TAU, w = j / nv * TAU, R = 1 + 0.36 * Math.cos(w); v.point([s * R * Math.cos(u), s * R * Math.sin(u), s * 0.36 * Math.sin(w)], 0.035, [224, 242, 254], { glow: false }); }
    } else {
      vertices = vertices.map(function (q) { return mul(q, s); }); v.polyhedron(vertices, faces, color, { alpha: 0.86 });
      var edges = {}, edgeList = [];
      faces.forEach(function (f) { for (var k = 0; k < f.length; k++) { var a = f[k], b = f[(k + 1) % f.length], key = Math.min(a,b) + ':' + Math.max(a,b); if (!edges[key]) { edges[key] = true; edgeList.push([a,b]); } } });
      edgeList.forEach(function (e) { v.line(vertices[e[0]], vertices[e[1]], [224, 242, 254], 1.4, { alpha: 0.8 }); });
      vertices.forEach(function (q) { v.point(q, 0.055, [250, 204, 21]); });
      V = vertices.length; E = edgeList.length; F = faces.length; chi = V - E + F;
    }
    return { readout: shape + ' · V = ' + V + ', E = ' + E + ', F = ' + F + ' · Euler characteristic χ = ' + chi, hud: 'Vertices − edges + faces' };
  };

  M3D.scenes['maths-3d-random-walk'] = function (v, p) {
    var steps = clamp(Math.round(p.steps), 20, 160), seed = clamp(Math.round(p.seed), 1, 99), jump = p.jump, state = seed, pts = [[0,0,0]], total = 0;
    function random() { state = (state + 0x6D2B79F5) | 0; var t = state; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
    for (var i = 0; i < steps; i++) {
      var z = random() * 2 - 1, a = random() * TAU, r = Math.sqrt(Math.max(0, 1 - z * z)), d = [r * Math.cos(a), r * Math.sin(a), z];
      var next = add(pts[pts.length - 1], mul(d, jump)); total += jump; pts.push(next);
    }
    v.grid(3, 1, { z: -1.65 }); v.axes(1.9);
    for (i = 1; i < pts.length; i++) v.line(pts[i - 1], pts[i], hue(i / pts.length), 1.6, { alpha: 0.85 });
    v.point(pts[0], 0.07, [56, 189, 248]); v.point(pts[pts.length - 1], 0.09, [250, 204, 21]); v.label(pts[0], 'start', [186, 230, 253]); v.label(pts[pts.length - 1], 'end', [254, 240, 138]);
    var displacement = len(pts[pts.length - 1]);
    return { readout: 'Seed ' + seed + ' · ' + steps + ' steps · path length = ' + fmt(total) + ' · displacement = ' + fmt(displacement), hud: 'A deterministic 3D random walk' };
  };

  M3D.scenes['maths-3d-log-spiral'] = function (v, p) {
    var growth = p.growth, turns = p.turns, maxT = turns * TAU, pts = [], base = [];
    for (var i = 0; i <= 240; i++) {
      var t = i / 240 * maxT, r = Math.exp(growth * (t - maxT)), a = t;
      pts.push([r * Math.cos(a), r * Math.sin(a), (t / maxT - 0.5) * 1.8]); base.push([r * Math.cos(a), r * Math.sin(a), -1.25]);
    }
    v.grid(3, 1, { z: -1.35 }); v.axes(1.8);
    for (i = 1; i < pts.length; i++) { v.line(pts[i - 1], pts[i], hue(i / pts.length), 2.2, { alpha: 0.95 }); v.line(base[i - 1], base[i], [100, 116, 139], 0.8, { alpha: 0.35, dash: [3, 4] }); }
    for (i = 0; i < pts.length; i += 30) v.line(pts[i], base[i], [100, 116, 139], 0.7, { alpha: 0.28, dash: [2, 4] });
    v.point(pts[pts.length - 1], 0.08, [250, 204, 21]);
    return { readout: 'Logarithmic spiral · growth = ' + fmt(growth) + ' · ' + fmt(turns, 1) + ' turns · final radius = 1', hud: 'Equal angles multiply the radius by a constant factor' };
  };

  M3D.scenes['maths-3d-probability-simplex'] = function (v, p) {
    var a = p.p / 100, b = p.q / 100; if (a + b > 1.00001) throw new Error('Choose p + q ≤ 100% so the third probability is non-negative.');
    var c = 1 - a - b, A = [-1,-0.72,0], B = [1,-0.72,0], C = [0,1,0], N = 18;
    function entropy(x, y, z) { var h = 0; [x,y,z].forEach(function (q) { if (q > 0.000001) h -= q * Math.log(q) / Math.log(2); }); return h; }
    function point(i, j) { var x = i / N, y = j / N, z = 1 - x - y, h = entropy(x,y,z); return [x * A[0] + y * B[0] + z * C[0], x * A[1] + y * B[1] + z * C[1], h * 0.85]; }
    v.grid(3, 1, { z: -0.15 }); v.axes(1.6);
    for (var i = 0; i < N; i++) for (var j = 0; j < N - i; j++) {
      var q0 = point(i,j), q1 = point(i+1,j), q2 = point(i,j+1);
      v.face([q0,q1,q2], function (center) { return [45 + center[2] * 80, 145 + center[2] * 65, 240 - center[2] * 55]; }, { alpha: 0.82 });
      if (i + j + 2 <= N) { var q3 = point(i+1,j+1); v.face([q1,q3,q2], [90, 160, 235], { alpha: 0.72 }); }
    }
    v.path([A,B,C,A], [224, 242, 254], 1.5, { alpha: 0.8 });
    var h = entropy(a,b,c), at = [a * A[0] + b * B[0] + c * C[0], a * A[1] + b * B[1] + c * C[1], h * 0.85 + 0.04];
    v.point(at, 0.09, [250, 204, 21]); v.label(at, 'p = ' + fmt(a*100,0) + '%, q = ' + fmt(b*100,0) + '%, r = ' + fmt(c*100,0) + '%', [254, 240, 138]);
    return { readout: 'P = ' + fmt(a*100,1) + '%, Q = ' + fmt(b*100,1) + '%, R = ' + fmt(c*100,1) + '% · Shannon entropy = ' + fmt(h,3) + ' bits', hud: 'Probability simplex · height is entropy' };
  };

  M3D.scenes['maths-3d-wave-equation'] = function (v, p) {
    var mx = clamp(Math.round(p.mx), 1, 5), my = clamp(Math.round(p.my), 1, 5), amp = p.amp, time = p.time * Math.PI / 180;
    v.grid(3, 1, { z: -1.35 }); v.axes(1.9);
    v.surface(function (x, y) { var z = amp * 0.7 * Math.sin(mx * Math.PI * (x + 1) / 2) * Math.sin(my * Math.PI * (y + 1) / 2) * Math.cos(time); return [x, y, z]; }, 38, 32,
      function (c) { var t = clamp((c[2] + amp) / (2 * amp), 0, 1); return [55 + 170 * t, 120 + 100 * (1 - t), 245 - 55 * t]; },
      { u0: -1, u1: 1, v0: -1, v1: 1, alpha: 0.88 });
    return { readout: 'Membrane mode (' + mx + ', ' + my + ') · amplitude ' + fmt(amp) + ' · relative frequency ' + fmt(Math.sqrt(mx * mx + my * my), 2), hud: 'Standing wave · z = A sin(mxπx) sin(myπy) cos(ωt)' };
  };

  M3D.scenes['maths-3d-normal-modes'] = function (v, p) {
    var mode = clamp(Math.round(p.mode), 1, 3), amp = p.amp, phase = p.phase * Math.PI / 180;
    var shapes = { 1: [1,1,1], 2: [1,0,-1], 3: [1,-2,1] }, shape = shapes[mode];
    v.grid(3, 1, { z: -1.35 }); v.axes(1.9);
    for (var ghost = 0; ghost < 3; ghost++) {
      var ph = phase + ghost * TAU / 3, pts = [];
      for (var i = 0; i < 3; i++) pts.push([i - 1, shape[i] * amp * Math.cos(ph), shape[i] * amp * 0.35 * Math.sin(ph)]);
      v.path(pts, [100, 116, 139], 1, { alpha: 0.25, dash: [3, 4] });
    }
    var masses = [];
    for (i = 0; i < 3; i++) masses.push([i - 1, shape[i] * amp * Math.cos(phase), shape[i] * amp * 0.35 * Math.sin(phase)]);
    for (i = 0; i < 2; i++) {
      var a = masses[i], b = masses[i + 1], spring = [];
      for (var k = 0; k <= 16; k++) { var t = k / 16, q = add(mul(a,1-t),mul(b,t)); q[1] += (k % 2 ? 1 : -1) * 0.07; spring.push(q); }
      v.path(spring, [251, 191, 36], 1.4, { alpha: 0.85 });
    }
    masses.forEach(function (q, i) { v.point(q, 0.11, [56, 189, 248]); v.label(add(q,[0,0,0.25]), 'm' + (i+1), [224, 242, 254]); });
    return { readout: 'Normal mode ' + mode + ' · shape [' + shape.join(', ') + '] · relative frequency ' + fmt(Math.sqrt(2 - 2 * Math.cos(mode * Math.PI / 4)), 3), hud: 'Three coupled oscillators · ghost curves show the cycle' };
  };

  M3D.scenes['maths-3d-prime-lattice'] = function (v, p) {
    var limit = clamp(Math.round(p.limit), 50, 300), layers = clamp(Math.round(p.layers), 1, 5), sieve = new Array(limit + 1).fill(true); sieve[0] = sieve[1] = false;
    for (var i = 2; i * i <= limit; i++) if (sieve[i]) for (var j = i * i; j <= limit; j += i) sieve[j] = false;
    var coords = [null], x = 0, y = 0, dx = 1, dy = 0, stepLen = 1, step = 0, dir = 0, dirs = [[1,0],[0,1],[-1,0],[0,-1]];
    for (i = 1; i <= limit; i++) { coords[i] = [x,y]; x += dx; y += dy; step++; if (step === stepLen) { dir = (dir + 1) % 4; step = 0; if (dir % 2 === 0) stepLen++; } dx = dirs[dir][0]; dy = dirs[dir][1]; }
    var primes = []; for (i = 2; i <= limit; i++) if (sieve[i]) primes.push(i);
    v.grid(3, 1, { z: -1.45 }); v.axes(1.9);
    var previous = null;
    primes.forEach(function (n, index) {
      var q = coords[n], z = (index % layers - (layers - 1) / 2) * 0.25, point = [q[0] * 0.12, q[1] * 0.12, z];
      if (previous) v.line(previous, point, [100, 116, 139], 0.65, { alpha: 0.22 });
      v.point(point, 0.045 + 0.025 * (index % 3 === 0), hue(index / Math.max(1, primes.length)), { glow: false }); previous = point;
    });
    return { readout: 'Primes up to ' + limit + ' · ' + primes.length + ' primes · density ' + fmt(primes.length / (limit - 1) * 100, 1) + '% · ' + layers + ' layers', hud: 'Ulam-spiral prime lattice' };
  };

  M3D.scenes['maths-3d-latin-cube'] = function (v, p) {
    var n = clamp(Math.round(p.order), 3, 5), layer = clamp(Math.round(p.layer), 0, n - 1), shift = ((Math.round(p.shift) % n) + n) % n, size = 0.22 / (n / 3);
    v.grid(3, 1, { z: -1.45 }); v.axes(1.8);
    for (var i = 0; i < n; i++) for (var j = 0; j < n; j++) for (var k = 0; k < n; k++) {
      var symbol = (i + j + k + shift) % n, q = [(i - (n - 1) / 2) * 0.32, (j - (n - 1) / 2) * 0.32, (k - (n - 1) / 2) * 0.32];
      if (k === layer) box(v, q, size, hue(symbol / n), 0.88); else v.point(q, 0.018, [100, 116, 139], { glow: false });
    }
    return { readout: 'Order ' + n + ' Latin cube · layer ' + (layer + 1) + ' · symbol = (i + j + k + shift) mod ' + n, hud: 'Each row, column and file contains every symbol once' };
  };

  M3D.scenes['maths-3d-taylor-surface'] = function (v, p) {
    var degree = clamp(Math.round(p.degree), 1, 6), x = p.x, y = p.y;
    function original(a, b) { return Math.exp(a) * Math.cos(b); }
    function approximation(a, b) {
      var sum = 0;
      for (var i = 0; i <= degree; i++) for (var k = 0; 2 * k + i <= degree; k++) sum += Math.pow(a, i) / factorial(i) * (k % 2 ? -1 : 1) * Math.pow(b, 2 * k) / factorial(2 * k);
      return sum;
    }
    v.grid(3, 1, { z: -1.45 }); v.axes(2.1);
    v.surface(function (a, b) { return [a - 1.35, b, original(a,b) * 0.42]; }, 28, 24, [56,189,248], { u0: -1.2, u1: 1.2, v0: -1.2, v1: 1.2, alpha: 0.8 });
    v.surface(function (a, b) { return [a + 1.35, b, approximation(a,b,degree) * 0.42]; }, 28, 24, [192,132,252], { u0: -1.2, u1: 1.2, v0: -1.2, v1: 1.2, alpha: 0.8 });
    v.label([-1.35, 1.45, 0.2], 'f(x,y)', [186, 230, 253]); v.label([1.35, 1.45, 0.2], 'Taylor · degree ' + degree, [233, 213, 255]);
    v.point([x - 1.35, y, original(x,y) * 0.42], 0.07, [56,189,248]); v.point([x + 1.35, y, approximation(x,y,degree) * 0.42], 0.07, [192,132,252]);
    var error = Math.abs(original(x,y) - approximation(x,y,degree));
    return { readout: 'f(x,y) = eˣ cos(y) · probe (' + fmt(x) + ', ' + fmt(y) + ') · absolute Taylor error = ' + fmt(error, 5), hud: 'Original surface and truncated bivariate Taylor polynomial' };
  };
})();
