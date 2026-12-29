// Home page: one small part, cut once, typed in ASCII, in the space above the intro.
// Each visit picks one of the parts in parts.js (one per place I've worked). The toolpath is
// laid onto a fine character grid: each cell shows - | / \ for the direction the tool was moving.
// Fresh cuts are dark and settle to light grey. Click the drawing for the next part in order.
(function () {
  var wrap = document.getElementById('cut'), canvas = document.getElementById('toolpath');
  if (!wrap || !canvas || !window.CNC) return;
  var ctx = canvas.getContext('2d'), readout = document.getElementById('gcode');
  var CUT_SECONDS = 2.5;                 // how long the whole program takes
  var CW = 5, CH = 9, FONT = 9;          // character cell and font size, px
  var SCALE = 1.0;                       // px per part unit (parts are about 200 units wide)
  var MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace';
  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var parts = window.CNC.parts, names = window.CNC.order;
  var current = names[Math.floor(Math.random() * names.length)];
  var runId = 0, sizeKey = '';

  function glyph(a) {                    // heading (y up) to a line character
    var d = ((a % Math.PI) + Math.PI) % Math.PI;
    return d < 0.39 || d > 2.75 ? '-' : d < 1.18 ? '/' : d < 1.96 ? '|' : '\\';
  }

  function run() {
    var id = ++runId;
    var dpr = Math.min(window.devicePixelRatio || 1, 2), W = wrap.clientWidth, H = wrap.clientHeight;
    if (W < 40 || H < 40) return;
    canvas.width = W * dpr; canvas.height = H * dpr;
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    sizeKey = W + 'x' + H;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.font = FONT + 'px ' + MONO; ctx.textBaseline = 'top';
    var s = Math.min(SCALE, W / 215, H / 195), ox = Math.min(W / 2, 105 * s + 4), oy = H / 2;

    // Walk the program in small steps and record which cell each step lands in.
    var steps = [];                      // { cell, ch, profile, x, y }
    parts[current].ops().forEach(function (op) {
      for (var k = 1; k < op.pts.length; k++) {
        var a = op.pts[k - 1], b = op.pts[k], dx = b[0] - a[0], dy = b[1] - a[1];
        var n = Math.max(1, Math.round(Math.sqrt(dx * dx + dy * dy) / 1.2)), ch = glyph(Math.atan2(dy, dx));
        for (var i = 0; i < n; i++) {
          var x = a[0] + dx * i / n, y = a[1] + dy * i / n;
          var c = Math.floor((ox + x * s) / CW), r = Math.floor((oy - y * s) / CH);
          steps.push({ c: c, r: r, ch: ch, profile: op.profile, x: x, y: y });
        }
      }
    });

    function draw(n) {
      ctx.clearRect(0, 0, W, H);
      var cells = {}, hot = Math.max(20, steps.length / 14);
      for (var i = 0; i < n; i++) { var st = steps[i]; cells[st.c + ',' + st.r] = i; }      // last pass over a cell wins
      for (var key in cells) {
        var j = cells[key], q = steps[j], fresh = n < steps.length && n - j < hot;
        ctx.fillStyle = fresh ? '#444' : (q.profile ? '#999' : '#c4c4c4');
        ctx.fillText(q.ch, q.c * CW, q.r * CH);
      }
      if (n > 0 && n < steps.length) { var t = steps[n - 1]; ctx.fillStyle = '#000'; ctx.fillText('+', t.c * CW, t.r * CH); }
    }
    function say(text) { if (readout) readout.textContent = text; }

    if (still) { draw(steps.length); say(parts[current].caption); return; }
    var t0 = 0;
    requestAnimationFrame(function loop(t) {
      if (id !== runId) return;
      if (!t0) t0 = t;
      var n = Math.min(steps.length, Math.floor(steps.length * (t - t0) / (CUT_SECONDS * 1000)));
      draw(n);
      if (n >= steps.length) { say(parts[current].caption); return; }
      var p = steps[Math.max(0, n - 1)];
      say('G1  X' + p.x.toFixed(1) + '  Y' + p.y.toFixed(1));
      requestAnimationFrame(loop);
    });
  }

  wrap.addEventListener('click', function () {
    current = names[(names.indexOf(current) + 1) % names.length];
    run();
  });
  // Redraw if the space for the drawing changes size (window resize, fonts arriving).
  var rt;
  function recheck() { if (wrap.clientWidth + 'x' + wrap.clientHeight !== sizeKey) run(); }
  if (window.ResizeObserver) new ResizeObserver(function () { clearTimeout(rt); rt = setTimeout(recheck, 150); }).observe(wrap);
  else window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(recheck, 200); });
  run();
})();
