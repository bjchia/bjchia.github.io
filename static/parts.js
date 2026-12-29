// The parts drawn on the home page and in the lab: one per place I've worked, oldest first.
// Each is a list of operations in a box about 200 units wide (y up). The last one is the outer profile.
(function () {
  var TAU = Math.PI * 2;
  function circle(cx, cy, r) {
    var n = Math.max(14, Math.round(r * 1.2)), p = [];
    for (var i = 0; i <= n; i++) p.push([cx + r * Math.cos(TAU * i / n), cy + r * Math.sin(TAU * i / n)]);
    return p;
  }
  function rrect(cx, cy, w, h, r) {
    var p = [], cs = [[w / 2 - r, h / 2 - r, 0], [-w / 2 + r, h / 2 - r, 1], [-w / 2 + r, -h / 2 + r, 2], [w / 2 - r, -h / 2 + r, 3]];
    for (var c = 0; c < 4; c++) for (var i = 0; i <= 6; i++) {
      var a = (cs[c][2] + i / 6) * Math.PI / 2;
      p.push([cx + cs[c][0] + r * Math.cos(a), cy + cs[c][1] + r * Math.sin(a)]);
    }
    p.push(p[0].slice());
    return p;
  }
  function closed(pts) { return pts.concat([pts[0].slice()]); }
  function op(pts, profile) { return { pts: pts, profile: !!profile }; }

  var parts = {
    stent: {
      caption: 'structural heart frame · Boston Scientific · 2018',
      ops: function () {
        var o = [];
        [36, 12, -12, -36].forEach(function (y, row) {          // rows of zigzag struts
          var z = [];
          for (var i = 0; i <= 14; i++) z.push([-84 + 12 * i, y + ((i + row) % 2 ? 11 : -11)]);
          o.push(op(z));
        });
        o.push(op(rrect(0, 0, 192, 112, 22), true));
        return o;
      }
    },
    hatch: {
      caption: 'launch tube hatch · Northrop Grumman · 2019–2021',
      ops: function () {
        var o = [];
        for (var i = 0; i < 12; i++) o.push(op(circle(68 * Math.cos(TAU * i / 12), 68 * Math.sin(TAU * i / 12) - 6, 4.5)));
        o.push(op(circle(0, -6, 18)), op(circle(0, -6, 42)), op(rrect(0, 80, 46, 16, 4)), op(circle(0, -6, 80), true));
        return o;
      }
    },
    heatpump: {
      caption: 'window heat pump · Gradient · 2020–2021',
      ops: function () {
        var o = [op(circle(-60, -12, 8)), op(circle(-60, -12, 22))];                    // outdoor fan
        [-42, -27, -12, 3].forEach(function (y) { o.push(op([[42, y], [78, y]])); });    // indoor louvers
        // side profile: two halves hanging either side of the window sill, joined by a bridge
        o.push(op(closed([[-90, -70], [-30, -70], [-30, 50], [30, 50], [30, -70], [90, -70], [90, 70], [-90, 70]]), true));
        return o;
      }
    },
    linac: {
      caption: 'linear accelerator · Varian · 2021',
      ops: function () {
        return [
          op(circle(25, -8, 4)), op([[13, -8], [37, -8]]), op([[25, -20], [25, 4]]),     // isocentre
          op(rrect(40, -28, 116, 8, 3)), op(rrect(66, -56, 20, 48, 3)),                   // couch and pedestal
          op([[-96, -80], [96, -80]]),                                                    // floor
          op(closed([[-90, -80], [-55, -80], [-55, 35], [10, 35], [10, 20], [40, 20], [40, 62], [-90, 62]]), true)   // stand and gantry
        ];
      }
    },
    bin: {
      caption: 'kitchen bin · Mill · 2021–2024',
      ops: function () {
        return [
          op(circle(-10, 14, 3)), op(circle(0, 14, 3)), op(circle(10, 14, 3)),            // status lights
          op(rrect(0, -74, 34, 7, 3)),                                                    // foot pedal
          op(rrect(0, 50, 112, 22, 9)),                                                   // lid
          op(closed([[-42, -82], [42, -82], [50, 38], [-50, 38]]), true)                  // tapered body
        ];
      }
    },
    letter: {
      caption: 'newsletter · Hardware FYI · 2024–',
      ops: function () {
        return [
          op([[-88, -56], [-18, 4]]), op([[88, -56], [18, 4]]),                           // lower folds
          op([[-88, 56], [0, -10], [88, 56]]),                                            // flap
          op(rrect(0, 0, 176, 112, 6), true)
        ];
      }
    }
  };
  window.CNC = { parts: parts, order: ['stent', 'hatch', 'heatpump', 'linac', 'bin', 'letter'] };
})();
