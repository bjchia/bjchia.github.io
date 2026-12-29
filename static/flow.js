// Wind-tunnel background: streamlines drawn in ASCII that bend around the page's content.
// Elements marked data-flow-avoid act as obstacles, and so do the cursor and any point you click.
(function () {
  var canvas = document.getElementById('flow');
  if (!canvas) return;
  var ctx = canvas.getContext('2d');
  var CW = 9, CH = 16;                  // character cell
  var W = 0, H = 0, cols = 0, rows = 0, dpr = 1;
  var ink, glyph, blocked;             // per-cell state
  var cylinders = [], posts = [], particles = [];
  var mouse = { x: -9999, y: -9999, on: false };
  var counter = document.getElementById('flow-count');

  function measure() {
    cylinders = [];
    blocked = new Uint8Array(cols * rows);
    var els = document.querySelectorAll('[data-flow-avoid]');
    for (var i = 0; i < els.length; i++) {
      var b = els[i].getBoundingClientRect();
      if (!b.width || !b.height) continue;
      var pad = 14;
      var c0 = Math.max(0, Math.floor((b.left - pad) / CW)), c1 = Math.min(cols - 1, Math.floor((b.right + pad) / CW));
      var r0 = Math.max(0, Math.floor((b.top - pad) / CH)), r1 = Math.min(rows - 1, Math.floor((b.bottom + pad) / CH));
      for (var r = r0; r <= r1; r++) for (var c = c0; c <= c1; c++) blocked[r * cols + c] = 1;
      // approximate the box with a row of cylinders
      var R = Math.min(b.height, b.width) / 2 + 22, cy = b.top + b.height / 2;
      if (b.width <= b.height * 1.3) {
        cylinders.push({ x: b.left + b.width / 2, y: cy, R2: R * R * 0.9 });
      } else {
        var n = Math.max(2, Math.round(b.width / (R * 1.3)));
        for (var k = 0; k < n; k++) {
          cylinders.push({ x: b.left + R * 0.6 + (b.width - R * 1.2) * k / (n - 1), y: cy, R2: R * R * 0.8 });
        }
      }
    }
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.font = '13px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    ctx.textBaseline = 'top';
    cols = Math.ceil(W / CW); rows = Math.ceil(H / CH);
    ink = new Float32Array(cols * rows); glyph = new Uint8Array(cols * rows);
    measure();
    var want = Math.max(60, Math.min(320, Math.round(W * H / 5200)));
    particles = [];
    for (var i = 0; i < want; i++) particles.push(spawn(true));
  }

  function spawn(anywhere) {
    return { x: anywhere ? Math.random() * W : -8, y: Math.random() * H, s: 0.7 + Math.random() * 0.6 };
  }

  var vel = [1, 0];
  function field(x, y) {
    var u = 1, v = 0;
    function add(cx, cy, R2) {
      var dx = x - cx, dy = y - cy, r2 = dx * dx + dy * dy;
      if (r2 < R2 * 0.25) r2 = R2 * 0.25;
      var k = R2 / (r2 * r2);
      u -= k * (dx * dx - dy * dy);
      v -= k * 2 * dx * dy;
    }
    for (var i = 0; i < cylinders.length; i++) add(cylinders[i].x, cylinders[i].y, cylinders[i].R2);
    for (var j = 0; j < posts.length; j++) add(posts[j].x, posts[j].y, posts[j].R2);
    if (mouse.on) add(mouse.x, mouse.y, 2400);
    vel[0] = u; vel[1] = v;
  }

  var GLYPHS = ['-', '\\', '|', '/'];
  function deposit(p) {
    var c = Math.floor(p.x / CW), r = Math.floor(p.y / CH);
    if (c < 0 || r < 0 || c >= cols || r >= rows) return true;
    var i = r * cols + c;
    if (blocked[i]) return true;       // pass under content without drawing
    // screen y grows downward, so a positive v is a downward slope: "\"
    var a = Math.atan2(vel[1] * CW / CH * 1.6, vel[0]);
    var g = 0;
    if (a > 1.1 || a < -1.1) g = 2; else if (a > 0.28) g = 1; else if (a < -0.28) g = 3;
    ink[i] = 1; glyph[i] = g;
    return true;
  }

  function step(dt) {
    var now = performance.now();
    posts = posts.filter(function (p) { return now - p.t < 12000; });
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      field(p.x, p.y);
      var sp = Math.sqrt(vel[0] * vel[0] + vel[1] * vel[1]);
      if (sp > 2.2) { vel[0] *= 2.2 / sp; vel[1] *= 2.2 / sp; }
      p.x += vel[0] * 70 * p.s * dt; p.y += vel[1] * 70 * p.s * dt;
      var ok = deposit(p);
      if (!ok || p.x > W + 8 || p.x < -12 || p.y < -12 || p.y > H + 12 || sp < 0.05) particles[i] = spawn(false);
    }
  }

  function draw(decay) {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#000';
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var i = r * cols + c, v = ink[i];
        if (v < 0.04) continue;
        ctx.globalAlpha = v * 0.34;
        ctx.fillText(GLYPHS[glyph[i]], c * CW, r * CH);
        ink[i] = v * decay;
      }
    }
    ctx.globalAlpha = 0.5;
    for (var j = 0; j < posts.length; j++) ctx.fillText('o', posts[j].x - CW / 2, posts[j].y - CH / 2);
    ctx.globalAlpha = 1;
    if (counter) counter.textContent = posts.length ? posts.length + (posts.length === 1 ? ' cylinder' : ' cylinders') : 'click to place a cylinder';
  }

  window.addEventListener('pointermove', function (e) { mouse.x = e.clientX; mouse.y = e.clientY; mouse.on = e.pointerType !== 'touch'; });
  document.addEventListener('pointerleave', function () { mouse.on = false; });
  window.addEventListener('pointerdown', function (e) {
    if (e.target.closest && e.target.closest('a, button, input')) return;
    posts.push({ x: e.clientX, y: e.clientY, R2: 1500, t: performance.now() });
    if (posts.length > 8) posts.shift();
  });
  var rt;
  window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(resize, 150); });

  resize();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);

  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    for (var k = 0; k < 400; k++) step(1 / 30);   // settle into a still picture of the streamlines
    for (var m = 0; m < ink.length; m++) if (ink[m] > 0) ink[m] = 0.7;
    draw(1);
    return;
  }
  var last = 0;
  (function loop(t) {
    var dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t;
    step(dt); draw(Math.pow(0.975, dt * 60));
    requestAnimationFrame(loop);
  })(0);
})();
