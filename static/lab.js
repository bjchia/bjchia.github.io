// Variant lab: the same part program drawn six ways, side by side, with shared controls.
(function () {
  var TAU = Math.PI * 2;
  var PARTS = window.CNC.parts, ORDER = window.CNC.order;

  // Resample a part into evenly spaced points: x, y, heading, operation number, profile flag.
  var STEP = 1.5, S = [];
  function build(name) {
    S = [];
    PARTS[name].ops().forEach(function (op, oi) {
      for (var k = 1; k < op.pts.length; k++) {
        var a = op.pts[k - 1], b = op.pts[k], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.sqrt(dx * dx + dy * dy), n = Math.max(1, Math.round(d / STEP));
        for (var i = 0; i < n; i++) S.push({ x: a[0] + dx * i / n, y: a[1] + dy * i / n, a: Math.atan2(dy, dx), op: oi, prof: !!op.profile, start: k === 1 && i === 0 });
      }
    });
  }

  var MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace';
  function glyph(a) {                     // heading in part space (y up) to a line character
    var d = ((a % Math.PI) + Math.PI) % Math.PI;
    return d < 0.39 || d > 2.75 ? '-' : d < 1.18 ? '/' : d < 1.96 ? '|' : '\\';
  }
  function view(W, H, frac) { var s = Math.min(W / 215, H / 195) * (frac || 1); return { s: s, ox: W / 2, oy: H / 2 }; }
  function gridCells(n, W, H, CW, CH, cb) {   // one cell per sample, last writer wins
    var v = view(W, H), seen = {};
    for (var i = 0; i < n; i++) { var p = S[i], c = Math.floor((v.ox + p.x * v.s) / CW), r = Math.floor((v.oy - p.y * v.s) / CH); seen[c + ',' + r] = i; }
    for (var k in seen) { var q = k.split(','); cb(+q[0], +q[1], seen[k]); }
  }

  var RENDER = {
    A: { name: 'Thin line', note: 'What the home page has now, only faster.', draw: function (ctx, W, H, n) {
      var v = view(W, H); ctx.lineWidth = 1;
      for (var i = 1; i < n; i++) { if (S[i].start) continue; ctx.strokeStyle = S[i].prof ? 'rgba(0,0,0,.5)' : 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.moveTo(v.ox + S[i - 1].x * v.s, v.oy - S[i - 1].y * v.s); ctx.lineTo(v.ox + S[i].x * v.s, v.oy - S[i].y * v.s); ctx.stroke(); }
      tool(ctx, v, n);
    } },
    B: { name: 'ASCII path', note: 'The path itself is typed in - | / \\ characters, with + as the tool.', draw: function (ctx, W, H, n) {
      var CW = 7, CH = 13; ctx.font = '12px ' + MONO; ctx.textBaseline = 'top';
      gridCells(n, W, H, CW, CH, function (c, r, i) { ctx.fillStyle = S[i].prof ? '#333' : '#999'; ctx.fillText(glyph(S[i].a), c * CW, r * CH); });
      if (n > 0 && n < S.length) { var v = view(W, H), p = S[n - 1]; ctx.fillStyle = '#000'; ctx.fillText('+', Math.floor((v.ox + p.x * v.s) / CW) * CW, Math.floor((v.oy - p.y * v.s) / CH) * CH); }
    } },
    C: { name: 'Cut from stock', note: 'A field of dots is the raw stock; the tool removes them and the part appears as the gaps.', draw: function (ctx, W, H, n) {
      var CW = 7, CH = 9, v = view(W, H, 0.9), cut = {}; ctx.font = '10px ' + MONO; ctx.textBaseline = 'top';
      for (var i = 0; i < n; i++) { var x = v.ox + S[i].x * v.s, y = v.oy - S[i].y * v.s; cut[Math.floor(x / CW) + ',' + Math.floor(y / CH)] = 1; }
      var c0 = Math.floor((v.ox - 100 * v.s) / CW), c1 = Math.ceil((v.ox + 100 * v.s) / CW), r0 = Math.floor((v.oy - 92 * v.s) / CH), r1 = Math.ceil((v.oy + 92 * v.s) / CH);
      ctx.fillStyle = '#aaa';
      for (var r = r0; r < r1; r++) for (var c = c0; c < c1; c++) if (!cut[c + ',' + r]) ctx.fillText('.', c * CW, r * CH - 3);
      tool(ctx, v, n);
    } },
    D: { name: 'Plotted points', note: 'Only the points along the path, like a plot of the G-code coordinates.', draw: function (ctx, W, H, n) {
      var v = view(W, H);
      for (var i = 0; i < n; i += 3) { ctx.fillStyle = S[i].prof ? '#333' : '#999'; ctx.fillRect(v.ox + S[i].x * v.s - 0.6, v.oy - S[i].y * v.s - 0.6, 1.3, 1.3); }
      tool(ctx, v, n);
    } },
    E: { name: 'Line + G-code', note: 'Thin line drawing with the program scrolling beside it as text.', draw: function (ctx, W, H, n) {
      var v = view(W * 0.62, H); ctx.lineWidth = 1;
      for (var i = 1; i < n; i++) { if (S[i].start) continue; ctx.strokeStyle = S[i].prof ? 'rgba(0,0,0,.5)' : 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.moveTo(v.ox + S[i - 1].x * v.s, v.oy - S[i - 1].y * v.s); ctx.lineTo(v.ox + S[i].x * v.s, v.oy - S[i].y * v.s); ctx.stroke(); }
      tool(ctx, v, n);
      ctx.font = '10px ' + MONO; ctx.textBaseline = 'top';
      var lines = [], every = 14;
      for (var k = Math.max(0, n - 1 - every * 11); k < n; k += every) lines.push((S[k].start ? 'G0' : 'G1') + ' X' + S[k].x.toFixed(1) + ' Y' + S[k].y.toFixed(1));
      if (n >= S.length) lines.push('M30');
      lines = lines.slice(-12);
      for (var l = 0; l < lines.length; l++) { ctx.fillStyle = 'rgba(0,0,0,' + (0.15 + 0.45 * (l + 1) / lines.length) + ')'; ctx.fillText(lines[l], W * 0.64, H / 2 - 78 + l * 13); }
    } },
    F: { name: 'ASCII, cooling', note: 'ASCII path where fresh cuts are heavy characters that settle to light ones.', draw: function (ctx, W, H, n) {
      var CW = 7, CH = 13, HOT = '@#%*+'; ctx.font = '12px ' + MONO; ctx.textBaseline = 'top';
      gridCells(n, W, H, CW, CH, function (c, r, i) {
        var age = (n - i) / 90, ch = n < S.length && age < 1 ? HOT.charAt(Math.floor(age * HOT.length)) : glyph(S[i].a);
        ctx.fillStyle = n < S.length && age < 1 ? '#111' : (S[i].prof ? '#555' : '#aaa'); ctx.fillText(ch, c * CW, r * CH);
      });
    } }
  };
  function tool(ctx, v, n) {
    if (n <= 0 || n >= S.length) return;
    var p = S[n - 1]; ctx.strokeStyle = '#666'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(v.ox + p.x * v.s, v.oy - p.y * v.s, 4, 0, TAU); ctx.stroke();
  }

  // --- page ---
  var grid = document.getElementById('lab-grid'), tiles = [];
  Object.keys(RENDER).forEach(function (id) {
    var fig = document.createElement('figure'); fig.className = 'tile';
    var cv = document.createElement('canvas'), cap = document.createElement('figcaption');
    cap.innerHTML = '<strong>' + id + ' · ' + RENDER[id].name + '</strong><br>' + RENDER[id].note.replace(/</g, '&lt;');
    fig.appendChild(cv); fig.appendChild(cap); grid.appendChild(fig);
    tiles.push({ id: id, cv: cv, ctx: cv.getContext('2d') });
  });
  function size() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    tiles.forEach(function (t) { var W = t.cv.clientWidth, H = t.cv.clientHeight; t.W = W; t.H = H; t.cv.width = W * dpr; t.cv.height = H * dpr; t.ctx.setTransform(dpr, 0, 0, dpr, 0, 0); });
  }
  var state = { part: 'bin', secs: 2, t0: 0 };
  var partRow = document.getElementById('part-buttons'), capEl = document.getElementById('part-caption');
  ORDER.forEach(function (k) { var b = document.createElement('button'); b.setAttribute('data-part', k); b.textContent = k; partRow.appendChild(b); });
  function caption() { if (capEl) capEl.textContent = PARTS[state.part].caption; }
  function choose(group, attr, val) {
    var bs = document.querySelectorAll('[data-' + attr + ']');
    for (var i = 0; i < bs.length; i++) bs[i].setAttribute('aria-pressed', bs[i].getAttribute('data-' + attr) === String(val));
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-part')) { state.part = b.getAttribute('data-part'); build(state.part); choose(0, 'part', state.part); caption(); }
    if (b.hasAttribute('data-secs')) { state.secs = +b.getAttribute('data-secs'); choose(0, 'secs', state.secs); }
    state.t0 = performance.now();
  });
  window.addEventListener('resize', size);
  build(state.part); size(); caption(); choose(0, 'part', state.part); choose(0, 'secs', state.secs);
  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  (function loop(t) {
    if (!state.t0) state.t0 = t;
    var el = (t - state.t0) / 1000, hold = 2.5;
    if (el > state.secs + hold) { state.t0 = t; el = 0; }            // replay after a pause
    var n = still ? S.length : Math.min(S.length, Math.floor(S.length * el / state.secs));
    tiles.forEach(function (tl) { tl.ctx.clearRect(0, 0, tl.W, tl.H); RENDER[tl.id].draw(tl.ctx, tl.W, tl.H, n); });
    requestAnimationFrame(loop);
  })(0);
})();
