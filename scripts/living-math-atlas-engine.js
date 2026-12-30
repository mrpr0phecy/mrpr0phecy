(function () {
  'use strict';
  var root = document.getElementById('__SLUG__-root');
  if (!root) return;
  var mode = '__MODE__', canvas = root.querySelector('canvas'), ctx = canvas.getContext('2d');
  var slider = root.querySelector('[data-detail]'), seedField = root.querySelector('[data-seed]');
  var play = root.querySelector('[data-play]'), status = root.querySelector('[data-status]');
  var vector = ['primes','chords','dragon','hilbert','hopalong','clifford','canopy'].indexOf(mode) !== -1;
  var W = vector ? 640 : 480, H = vector ? 400 : 300;
  canvas.width = W; canvas.height = H;
  var time = 0, active = false, frame = 0, last = 0, focusX = 0, focusY = 0;
  var TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs;
  var clamp = function (x) { return Math.max(0, Math.min(1, x)); };
  var fract = function (x) { return x - Math.floor(x); };
  var seed = function () { return Number(seedField.value) || 1; };
  var detail = function () { return Number(slider.value) / 100; };
  function rgb(h, s, v) {
    h = ((h % 1) + 1) % 1; var i = Math.floor(h * 6), f = h * 6 - i;
    var p = v * (1 - s), q = v * (1 - f * s), t = v * (1 - (1 - f) * s);
    var c = [[v,t,p],[q,v,p],[p,v,t],[p,q,v],[t,p,v],[v,p,q]][i];
    return c.map(function (n) { return Math.round(n * 255); });
  }
  function color(h, v) { var c = rgb(h + time*.02, .83, clamp(v)); return 'rgb(' + c.join(',') + ')'; }
  function shader(x, y, t, p, s) {
    var r = Math.hypot(x, y), a = Math.atan2(y, x), v, z, d, q, k;
    switch (mode) {
      case 'voronoi':
        d = 9; q = 9;
        for (k = 0; k < 19; k++) {
          var px = (fract(sin(k * 127.1 + s * 2.17) * 43758.5453) - .5) * 2.4 + .10 * sin(t + k);
          var py = (fract(sin(k * 93.7 + s * 7.19) * 23421.17) - .5) * 1.6 + .08 * cos(t + k);
          z = Math.hypot(x - px, y - py);
          if (z < d) { q = d; d = z; } else if (z < q) q = z;
        }
        return clamp(.15 + .65 * (q - d) + .35 * sin(d * (24 + p * 16)));
      case 'newton':
        var zoom = 1.1 + p * 1.5, zx = x * zoom, zy = y * zoom, iteration = 0;
        for (; iteration < 15; iteration++) {
          // Newton step for z^3 - 1, with division by 3z^2.
          var ax = zx * zx - zy * zy, ay = 2 * zx * zy, denom = 3 * (ax * ax + ay * ay);
          if (denom < 1e-8) break;
          var fx = zx * ax - zy * ay - 1, fy = zx * ay + zy * ax;
          var nx = (fx * ax + fy * ay) / denom, ny = (fy * ax - fx * ay) / denom;
          zx -= nx; zy -= ny;
          if (nx * nx + ny * ny < .00003) break;
        }
        return clamp(.08 + ((Math.atan2(zy, zx) + Math.PI) / TAU) * .6 + .36 * (iteration / 15) + .08 * sin(t));
      case 'ripples':
        var r1 = Math.hypot(x - .35 - .18 * sin(t), y + .16), r2 = Math.hypot(x + .35, y - .22 - .18 * cos(t));
        return clamp(.5 + .24 * sin((24 + p * 20) * r1 - t * 5) + .24 * sin((24 + p * 20) * r2 - t * 5));
      case 'rose':
        v = cos(a * (4 + Math.round(p * 8)) + t) * .55 + .7;
        return clamp(Math.exp(-65 * (r - v * .63) ** 2) + .3 * Math.exp(-30 * (r - v * .47) ** 2));
      case 'spirals':
        z = a * (3 + Math.round(p * 5)) - (16 + p * 10) * Math.log(r + .12) + t;
        return clamp(.1 + Math.pow(.5 + .5 * cos(z), 7) * (1 - clamp(r / 1.7)) + .16 / (r + .3));
      case 'lace':
        return clamp(.15 + .42 * sin(8 * x * y * (2 + p * 4) + t) * cos(12 * (x + y)) + .4 * sin((x * x - y * y) * 14));
      case 'nebula':
        v = 0;
        for (k = 0; k < 7; k++) {
          var cx = .75 * sin(k * 2.4 + s) + .12 * sin(t + k), cy = .52 * cos(k * 3.3 + s), radius = .08 + .12 * p + .05 * k;
          v += .28 * Math.exp(-((x-cx)**2 + (y-cy)**2) / radius) * (.5 + .5 * cos(8 * x + k));
        }
        return clamp(v + .08 * (sin(33 * x + 12 * y) + 1));
      case 'moire':
        var angle = .06 + p * .38 + .1 * sin(t), xx = x * cos(angle) - y * sin(angle), yy = x * sin(angle) + y * cos(angle);
        return clamp(.15 + .4 * cos(35 * x) * cos(35 * y) + .4 * cos(35 * xx + t) * cos(35 * yy));
      case 'caustic':
        z = (10 + p * 10) * (x + .23 * sin(6 * y + t) + .12 * sin(13 * y - t));
        return clamp(.04 + .92 * Math.pow(.5 + .5 * cos(z), 12) + .15 * cos(18 * y - t));
      case 'contours':
        z = .4 * sin(5 * x + t) + .3 * cos(7 * y - t) + .25 * sin(8 * (x + y)) + .15 * sin(15 * x * y);
        return clamp(.09 + .86 * Math.pow(1 - abs(fract((z + 2) * (7 + Math.round(p * 9))) * 2 - 1), 8));
      case 'sectors':
        q = 4 + Math.round(p * 12); z = abs(fract(a * q / TAU + .5) - .5);
        return clamp(.12 + .7 * Math.pow(.5 + .5 * cos(30 * r + 25 * z + t), 5) + .17 * sin(16 * r * z));
      case 'harmonics':
        z = sin((8 + p * 14) * x + t) * cos((10 + p * 11) * y - t) + sin(13 * (x + y));
        return clamp(.16 + .42 * z + .2 * sin(23 * r + z * 3));
      case 'rule30':
        // The rule-30 automaton is calculated once per row by renderRule30.
        return 0;
      default: return 0;
    }
  }
  function drawPixels(p, s) {
    var pixels = ctx.createImageData(W, H), data = pixels.data;
    var palette = Array.from({length:256}, function (_, i) {
      var v = i / 255;
      return rgb((s * .037 + v * .29 + .55) % 1, .78, Math.pow(v, .78));
    });
    var t = time;
    for (var j = 0; j < H; j++) for (var i = 0; i < W; i++) {
      var x = (i / W - .5) * 2.6 - focusX * .4, y = (j / H - .5) * 1.65 - focusY * .4;
      var value = shader(x, y, t, p, s);
      var c = palette[Math.max(0, Math.min(255, Math.round((Number.isFinite(value) ? value : 0) * 255)))];
      var index = (j * W + i) * 4; data[index] = c[0]; data[index + 1] = c[1]; data[index + 2] = c[2]; data[index + 3] = 255;
    }
    ctx.putImageData(pixels, 0, 0);
  }
  function line(points, hue, width) {
    if (points.length < 2) return;
    ctx.beginPath(); ctx.moveTo(points[0][0], points[0][1]);
    for (var k = 1; k < points.length; k++) ctx.lineTo(points[k][0], points[k][1]);
    ctx.strokeStyle = color(hue, .88); ctx.lineWidth = width; ctx.stroke();
  }
  function drawVector(p, s) {
    ctx.fillStyle = '#060d1d'; ctx.fillRect(0, 0, W, H);
    var points = [], k, i, n, x, y;
    if (mode === 'primes') {
      var max = 800 + Math.round(p * 6500), composite = new Uint8Array(max + 1);
      for (i = 2; i * i <= max; i++) if (!composite[i]) for (k = i * i; k <= max; k += i) composite[k] = 1;
      var scale = (H - 50) / (Math.sqrt(max) + 2), ix = 0, iy = 0, dx = 1, dy = 0, segment = 1, used = 0, turns = 0;
      for (n = 1; n <= max; n++) {
        if (n > 1 && !composite[n]) {
          ctx.fillStyle = color(.56 + n / max * .4 + s * .01, .9);
          ctx.fillRect(W/2 + ix * scale, H/2 + iy * scale, Math.max(2, scale * .58), Math.max(2, scale * .58));
        }
        ix += dx; iy += dy; used++;
        if (used === segment) { used = 0; var old = dx; dx = -dy; dy = old; turns++; if (turns % 2 === 0) segment++; }
      }
    } else if (mode === 'chords') {
      n = 140 + Math.round(p * 440); var m = 2 + p * 18, radius = 175;
      for (i = 0; i < n; i++) {
        var aa = TAU * i / n, bb = TAU * ((i * m) % n) / n;
        ctx.beginPath(); ctx.moveTo(W/2 + radius*cos(aa), H/2 + radius*sin(aa));
        ctx.lineTo(W/2 + radius*cos(bb), H/2 + radius*sin(bb));
        ctx.strokeStyle = color(i / n * .35 + .52 + s*.01, .35); ctx.lineWidth = .65; ctx.stroke();
      }
    } else if (mode === 'dragon') {
      n = 8 + Math.round(p * 5); var seq = [1];
      for (k = 1; k < n; k++) seq = seq.concat([1], seq.slice().reverse().map(function (turn) { return -turn; }));
      x = W/2; y = H/2; var angle = 0, step = Math.min(8, 300 / Math.sqrt(seq.length));
      points.push([x,y]);
      for (i = 0; i < seq.length; i++) { x += cos(angle) * step; y += sin(angle) * step; points.push([x,y]); angle += seq[i] * Math.PI/2; }
      line(points, .58+s*.01, 1.3);
    } else if (mode === 'hilbert') {
      var order = 3 + Math.round(p * 4), side = 2 ** order, count = side * side;
      function xy(index) {
        var xx = 0, yy = 0, t = index;
        for (var step = 1; step < side; step *= 2) {
          var rx = 1 & (t >> 1), ry = 1 & (t ^ rx);
          if (ry === 0) { if (rx === 1) { xx = step - 1 - xx; yy = step - 1 - yy; } var swap = xx; xx = yy; yy = swap; }
          xx += step * rx; yy += step * ry; t >>= 2;
        }
        return [60 + xx * 520/(side-1), 30 + yy * 340/(side-1)];
      }
      for (i = 0; i < count - 1; i++) { var start = xy(i), end = xy(i+1); line([start,end], .52 + i/count*.4 + s*.01, order > 5 ? .65 : 1.3); }
    } else if (mode === 'hopalong') {
      x = .1; y = .1; var aa1 = -.5 - p * 2.8, bb1 = .6 + s*.01, cc1 = 1.2;
      for (i = 0; i < 30000; i++) {
        var next = y - Math.sign(x) * Math.sqrt(abs(bb1*x - cc1)), nextY = aa1 - x;
        x = next; y = nextY;
        if (i > 50) { ctx.fillStyle = color(.57 + (i/30000)*.3, .62); ctx.fillRect(W/2 + x*19, H/2 + y*19, 1.2, 1.2); }
      }
    } else if (mode === 'clifford') {
      x = .1; y = .1; var a = -1.4 - p*.4, b = 1.6 + s*.004, c = 1.0 + p*.6, d = .7 + s*.003;
      for (i = 0; i < 50000; i++) {
        var nx = sin(a*y) + c*cos(a*x), ny = sin(b*x) + d*cos(b*y); x = nx; y = ny;
        if (i > 50) { ctx.fillStyle = color(.55 + i/50000*.32, .55); ctx.fillRect(W/2 + x*120, H/2 + y*80, 1.1, 1.1); }
      }
    } else if (mode === 'canopy') {
      var depth = 4 + Math.round(p*4), angleSize = .27 + p*.35;
      function branch(bx, by, length, angle, level) {
        if (level <= 0 || length < 1) return;
        var ex = bx + cos(angle)*length, ey = by + sin(angle)*length;
        ctx.beginPath(); ctx.moveTo(bx,by); ctx.lineTo(ex,ey);
        ctx.strokeStyle = color(.42 + .06*level + s*.01, .3 + .08*level); ctx.lineWidth = Math.max(.7, level * .8); ctx.stroke();
        branch(ex,ey,length*.72,angle-angleSize,level-1);
        branch(ex,ey,length*.72,angle+angleSize,level-1);
      }
      branch(W/2,H-10,125,-Math.PI/2,depth);
    }
  }
  function drawRule(p, s) {
    var img = ctx.createImageData(W,H), data = img.data, cells = new Uint8Array(W), next = new Uint8Array(W);
    cells[Math.floor(W/2)] = 1;
    if (p > 0) cells[Math.min(W - 1, Math.floor(W/2) + 1 + Math.round(p*70))] = 1;
    for (var y = 0; y < H; y++) {
      var ink = rgb(.55 + (y/H)*.3 + s*.01 + time*.02, .9, .9);
      for (var x = 0; x < W; x++) {
        var i = (y*W+x)*4, v = cells[x] ? ink : [4,10,26];
        data[i]=v[0];data[i+1]=v[1];data[i+2]=v[2];data[i+3]=255;
        var left = cells[(x-1+W)%W], right = cells[(x+1)%W];
        var mask = (left<<2)|(cells[x]<<1)|right;
        next[x] = (30 >> mask) & 1;
      }
      var swap = cells; cells = next; next = swap;
    }
    ctx.putImageData(img,0,0);
  }
  function render() {
    var p = detail(), s = seed();
    if (mode === 'rule30') drawRule(p,s);
    else if (vector) drawVector(p,s);
    else drawPixels(p,s);
    status.textContent = 'Rendered ' + W + ' × ' + H + ' pixels · seed ' + s + ' · variation ' + slider.value + '. ' + (active ? 'Playing.' : 'Paused.');
  }
  function loop(stamp) {
    if (!active || !root.isConnected) { active = false; play.textContent = 'Play'; return; }
    if (stamp - last > 90 && document.visibilityState !== 'hidden') { time += .08; render(); last = stamp; }
    frame = requestAnimationFrame(loop);
  }
  slider.addEventListener('input', render);
  seedField.addEventListener('change', function () { seedField.value = String(Math.max(1,Math.min(9999,Math.floor(Number(seedField.value) || 1)))); render(); });
  root.querySelector('[data-new]').addEventListener('click', function () { seedField.value = String((seed()*1667 % 9999) + 1); time = 0; render(); });
  play.addEventListener('click', function () { active = !active; play.textContent = active ? 'Pause' : 'Play'; if (active) frame = requestAnimationFrame(loop); else cancelAnimationFrame(frame); render(); });
  root.querySelector('[data-save]').addEventListener('click', function () {
    try { var link = document.createElement('a'); link.download = '__SLUG__-' + seed() + '.png'; link.href = canvas.toDataURL('image/png'); link.click(); status.textContent = 'PNG saved from the current canvas.'; }
    catch (_) { status.textContent = 'PNG export unavailable in this browser; use a screenshot instead.'; }
  });
  if (!vector && mode !== 'rule30') canvas.addEventListener('pointerdown', function (e) { var box = canvas.getBoundingClientRect(); focusX = ((e.clientX-box.left)/box.width-.5)*2; focusY = ((e.clientY-box.top)/box.height-.5)*2; render(); });
  render();
})();
