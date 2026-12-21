/* ==========================================================================
   QC PRISM Frontier: Interactive 3D Mathematical Guarantees (Section 7)
   DOM-safe: createElement, textContent, replaceChildren, and Canvas 2D only.
   No raw HTML injection, no inline styles, no dynamic code, no external origins.
   ========================================================================== */
(function () {
  "use strict";

  var TAU = Math.PI * 2;
  var PI = Math.PI;
  var sin = Math.sin;
  var cos = Math.cos;
  var sqrt = Math.sqrt;
  var max = Math.max;
  var min = Math.min;

  function byId(id) {
    return document.getElementById(id);
  }

  function setText(id, txt) {
    var node = byId(id);
    if (node) node.textContent = txt;
  }

  function makeEl(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  var SCENES = [
    {
      badge: "Propositions 7.4\u20137.6",
      plotName: "Curved patch (z = 0.35(x\u00b2 + y\u00b2)) with flat triangles",
      heading: "Flat triangles get four times tighter each time you halve mesh spacing",
      summary:
        "The smooth teal sheet bends quadratically while blue triangles connect exact boundary vertices. The coral vertical segment tracks the largest height mismatch inside a cell.",
      formula: "h = 2\u221a2 / n   \u00b7   max |\u0394z| = 0.70 / n\u00b2",
      label1: "Cells per axis (n)",
      label2: "Max height error",
      scope:
        "Applies on a smooth single sheet with certified vertices. It does not catch a missed separate island or a long edge bridging across two different walls.",
      sources: "Waldron (1998) \u00b7 Supplementary Sections SM3.3 and SM6.3",
      legendItems: [
        { swatch: "theory-swatch-sheet", label: "Smooth boundary sheet" },
        { swatch: "theory-swatch-mesh", label: "Flat triangle mesh" },
        { swatch: "theory-swatch-error", label: "Worst height mismatch" }
      ],
      initAz: 0.62,
      initEl: 0.44,
      initT: 0.23
    },
    {
      badge: "Proposition 7.9",
      plotName: "Brillouin torus \u00b7 Qi\u2013Wu\u2013Zhang Chern band (m = \u22121, C = +1)",
      heading: "Why one quantum trial state always hits zero overlap on a Chern band",
      summary:
        "Even when the energy gap stays wide open everywhere (\u0394 \u2265 2), a nonzero Chern twist forces any single continuous trial vector to become orthogonal to the occupied band at some momentum. Switching to a second overlapping chart covers the blind spot.",
      formula: "p\u2080 = (1 \u2212 d\u0302_z) / 2   \u00b7   max(p\u2080, p\u2081) \u2265 0.50",
      label1: "First seed overlap p\u2080",
      label2: "Second seed overlap p\u2081",
      scope:
        "Applies to a rank-one band with nonzero first Chern number. At k = (0, 0), |0\u27e9 has zero overlap and zero energy variance, stalling pure-state cooling until a second chart takes over.",
      sources: "Panati (2007), Mustafa et al. (2016), Li et al. (2024) \u00b7 Section SM6.6",
      legendRamp: true,
      initAz: 0.0,
      initEl: 0.73,
      initT: 0.5
    },
    {
      badge: "Proposition 7.10",
      plotName: "Unit circle in 3D \u00b7 union of closed offset balls (\u03c4_Y = 1)",
      heading: "Why certifying a closed loop takes two thickening radii",
      summary:
        "Grow balls of radius \u03c1 around N boundary samples. A single radius can still show short-lived noise loops, whereas counting only homology classes that survive from r = \u03b4 to r + 2\u03b4 guarantees the exact loop count whenever 4\u03b4 < 1.",
      formula: "\u03b4 \u2265 2 sin(\u03c0 / 2N)   \u00b7   r + 3\u03b4 < 1",
      label1: "Sample error bound \u03b4",
      label2: "Detected loops \u03b2\u2081",
      scope:
        "Tests the inclusion map from X^r to X^(r + 2\u03b4) in the same scaled Euclidean metric. When sampling is too coarse (4\u03b4 \u2265 1, such as N = 8), the certificate declines to claim loop recovery.",
      sources: "Federer (1959), Chazal & Lieutier (2007), Chazal & Oudot (2008) \u00b7 Section SM6.4",
      legendItems: [
        { swatch: "theory-swatch-balls", label: "Thickened offset union" },
        { swatch: "theory-swatch-pts", label: "Sampled boundary points" }
      ],
      initAz: 0.22,
      initEl: 0.85,
      initT: 0.14 / 1.2
    }
  ];

  function initTheory3D() {
    var canvas = byId("theory3d-canvas");
    if (!canvas) return;
    var ctx = canvas.getContext("2d");
    if (!ctx) return;

    var tabButtons = Array.prototype.slice.call(
      document.querySelectorAll("[data-theory-scene]")
    );
    var motionBtn = byId("theory3d-motion");
    var resetBtn = byId("theory3d-reset");
    var scrubInput = byId("theory3d-scrub");
    var optionsSlot = byId("theory3d-options");
    var legendSlot = byId("theory3d-legend");

    var reduceMotion = false;
    if (window.matchMedia) {
      reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    }

    var state = {
      scene: 0,
      running: !reduceMotion,
      t: SCENES[0].initT,
      az: SCENES[0].initAz,
      el: SCENES[0].initEl,
      w: 680,
      h: 430,
      scale: 150,
      cx: 340,
      cy: 215,
      dragging: false,
      px: 0,
      py: 0,
      seedMode: "0",
      sampleCount: 24,
      customN: 0,
      dirty: true,
      lastTime: 0,
      meshSelect: null
    };

    function sampleDelta() {
      return Math.ceil(200 * sin(PI / (2 * state.sampleCount))) / 100;
    }

    function pause() {
      state.running = false;
      if (motionBtn) motionBtn.textContent = "Play";
    }

    function play() {
      state.running = true;
      if (motionBtn) motionBtn.textContent = "Pause";
    }

    function setCut(mult) {
      pause();
      state.t = min(0.99, (mult * sampleDelta()) / 1.2);
      state.dirty = true;
      drawFrame();
    }

    function renderLegend(spec) {
      if (!legendSlot) return;
      legendSlot.replaceChildren();
      if (spec.legendRamp) {
        legendSlot.appendChild(makeEl("span", "theory-legend-item", "0"));
        legendSlot.appendChild(makeEl("span", "theory-ramp-swatch"));
        legendSlot.appendChild(
          makeEl("span", "theory-legend-item", "1 Occupied overlap \u00b7 Ring marker traces k_y = 0")
        );
        return;
      }
      (spec.legendItems || []).forEach(function (item) {
        var wrap = makeEl("span", "theory-legend-item");
        wrap.appendChild(makeEl("span", "theory-swatch " + item.swatch));
        wrap.appendChild(document.createTextNode(item.label));
        legendSlot.appendChild(wrap);
      });
    }

    function buildSceneOptions(idx) {
      if (!optionsSlot) return;
      optionsSlot.replaceChildren();
      state.meshSelect = null;

      if (idx === 0) {
        var lbl0 = makeEl("label", "theory-select-label");
        lbl0.appendChild(makeEl("span", null, "Mesh:"));
        var sel0 = makeEl("select", "theory-select");
        sel0.setAttribute("aria-label", "Triangle mesh resolution");
        [
          { val: "0", text: "Animate refinement" },
          { val: "2", text: "2 \u00d7 2 cells" },
          { val: "4", text: "4 \u00d7 4 cells" },
          { val: "8", text: "8 \u00d7 8 cells" },
          { val: "16", text: "16 \u00d7 16 cells" }
        ].forEach(function (opt) {
          var o = makeEl("option", null, opt.text);
          o.value = opt.val;
          sel0.appendChild(o);
        });
        sel0.addEventListener("change", function () {
          state.customN = Number(sel0.value) || 0;
          if (state.customN > 0) pause();
          else play();
          state.dirty = true;
          drawFrame();
        });
        state.meshSelect = sel0;
        lbl0.appendChild(sel0);
        optionsSlot.appendChild(lbl0);

        var sideBtn = makeEl("button", "preset-btn", "Side view");
        sideBtn.type = "button";
        sideBtn.addEventListener("click", function () {
          state.az = 0;
          state.el = 0.055;
          state.dirty = true;
          drawFrame();
        });
        optionsSlot.appendChild(sideBtn);
      } else if (idx === 1) {
        var lbl1 = makeEl("label", "theory-select-label");
        lbl1.appendChild(makeEl("span", null, "Color by:"));
        var sel1 = makeEl("select", "theory-select");
        sel1.setAttribute("aria-label", "Quantum seed overlap mode");
        [
          { val: "0", text: "First seed |0\u27e9" },
          { val: "1", text: "Second seed |1\u27e9" },
          { val: "2", text: "Best of two charts" }
        ].forEach(function (opt) {
          var o = makeEl("option", null, opt.text);
          o.value = opt.val;
          sel1.appendChild(o);
        });
        sel1.addEventListener("change", function () {
          state.seedMode = sel1.value;
          state.dirty = true;
          drawFrame();
        });
        lbl1.appendChild(sel1);
        optionsSlot.appendChild(lbl1);

        var zeroBtn = makeEl("button", "preset-btn", "Jump to zero at k = (0, 0)");
        zeroBtn.type = "button";
        zeroBtn.addEventListener("click", function () {
          pause();
          state.t = 0.5;
          state.az = 0;
          state.el = 0.73;
          state.dirty = true;
          drawFrame();
        });
        optionsSlot.appendChild(zeroBtn);
      } else {
        var lbl2 = makeEl("label", "theory-select-label");
        lbl2.appendChild(makeEl("span", null, "Samples N:"));
        var sel2 = makeEl("select", "theory-select");
        sel2.setAttribute("aria-label", "Number of circle boundary samples");
        [8, 12, 24, 48].forEach(function (nVal) {
          var o = makeEl("option", null, String(nVal));
          o.value = String(nVal);
          if (nVal === 24) o.selected = true;
          sel2.appendChild(o);
        });
        sel2.addEventListener("change", function () {
          state.sampleCount = Number(sel2.value) || 24;
          setCut(1);
        });
        lbl2.appendChild(sel2);
        optionsSlot.appendChild(lbl2);

        var cut1Btn = makeEl("button", "preset-btn", "First cut (r = \u03b4)");
        cut1Btn.type = "button";
        cut1Btn.addEventListener("click", function () {
          setCut(1);
        });
        optionsSlot.appendChild(cut1Btn);

        var cut2Btn = makeEl("button", "preset-btn", "Second cut (r + 2\u03b4)");
        cut2Btn.type = "button";
        cut2Btn.addEventListener("click", function () {
          setCut(3);
        });
        optionsSlot.appendChild(cut2Btn);
      }
    }

    function resizeCanvas() {
      var rect = canvas.getBoundingClientRect();
      var dpr = min(1.75, window.devicePixelRatio || 1);
      var cssW = max(320, Math.round(rect.width || 680));
      var cssH = max(280, Math.round(rect.height || 430));
      state.w = canvas.width = Math.round(cssW * dpr);
      state.h = canvas.height = Math.round(cssH * dpr);
      state.cx = state.w * 0.5;
      state.cy = state.h * 0.505;
      state.dirty = true;
    }

    function selectScene(idx) {
      var clamped = idx < 0 ? 0 : idx >= SCENES.length ? 0 : idx;
      var spec = SCENES[clamped];
      state.scene = clamped;
      state.az = spec.initAz;
      state.el = spec.initEl;
      state.t = spec.initT;
      state.customN = 0;
      state.seedMode = "0";
      state.sampleCount = 24;

      setText("theory3d-plotname", spec.plotName);
      setText("theory3d-badge", spec.badge);
      setText("theory3d-heading", spec.heading);
      setText("theory3d-summary", spec.summary);
      setText("theory3d-formula", spec.formula);
      setText("theory3d-label1", spec.label1);
      setText("theory3d-label2", spec.label2);
      setText("theory3d-scope", spec.scope);
      setText("theory3d-sources", spec.sources);

      tabButtons.forEach(function (btn) {
        var active = Number(btn.getAttribute("data-theory-scene")) === clamped;
        btn.classList.toggle("active", active);
        btn.setAttribute("aria-selected", active ? "true" : "false");
      });

      renderLegend(spec);
      buildSceneOptions(clamped);
      if (motionBtn) motionBtn.textContent = state.running ? "Pause" : "Play";
      resizeCanvas();
      state.dirty = true;
      drawFrame();
    }

    function proj(x, y, z) {
      var a = x * cos(state.az) - y * sin(state.az);
      var b = x * sin(state.az) + y * cos(state.az);
      return [
        state.cx + state.scale * a,
        state.cy - state.scale * (b * sin(state.el) + z * cos(state.el)),
        state.scale * (-b * cos(state.el) + z * sin(state.el))
      ];
    }

    function drawPoly(pts, fill, stroke, lineWidth) {
      ctx.beginPath();
      for (var i = 0; i < pts.length; i += 1) {
        if (i === 0) ctx.moveTo(pts[i][0], pts[i][1]);
        else ctx.lineTo(pts[i][0], pts[i][1]);
      }
      if (fill) {
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
      }
      if (stroke) {
        ctx.lineWidth = lineWidth || 1;
        ctx.strokeStyle = stroke;
        ctx.stroke();
      }
    }

    function drawDot(pt, radius, fill, outline) {
      ctx.beginPath();
      ctx.arc(pt[0], pt[1], radius, 0, TAU);
      ctx.fillStyle = fill;
      ctx.fill();
      if (outline) {
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = outline;
        ctx.stroke();
      }
    }

    function overlapColor(p) {
      var u = p < 0.5 ? [208, 85, 49] : [253, 240, 204];
      var v = p < 0.5 ? [253, 240, 204] : [0, 134, 126];
      var r = p < 0.5 ? 2 * p : 2 * p - 1;
      var cr = Math.round(u[0] + (v[0] - u[0]) * r);
      var cg = Math.round(u[1] + (v[1] - u[1]) * r);
      var cb = Math.round(u[2] + (v[2] - u[2]) * r);
      return "rgb(" + cr + "," + cg + "," + cb + ")";
    }

    function drawPatchScene() {
      var seq = [2, 3, 4, 6, 8, 12, 16, 12, 8, 6, 4, 3];
      var n = state.customN || seq[min(11, Math.floor(12 * state.t))];
      state.scale = min(0.29 * state.w, 0.35 * state.h);
      state.cy = state.h * 0.51;

      function surf(x, y) {
        return proj(x, y, 0.35 * (x * x + y * y) - 0.29);
      }

      var cells = [];
      var grid = 34;
      var step = 2 / grid;
      var i, j, x, y, v;
      for (i = 0; i < grid; i += 1) {
        for (j = 0; j < grid; j += 1) {
          x = -1 + i * step;
          y = -1 + j * step;
          v = [surf(x, y), surf(x + step, y), surf(x + step, y + step), surf(x, y + step)];
          cells.push([v, v[0][2] + v[1][2] + v[2][2] + v[3][2], 0.5 + 0.25 * (x + y)]);
        }
      }
      cells.sort(function (a, b) {
        return a[1] - b[1];
      });
      for (i = 0; i < cells.length; i += 1) {
        var c = cells[i][2];
        var col =
          "rgb(" +
          Math.round(135 + 53 * c) +
          "," +
          Math.round(202 + 23 * c) +
          "," +
          Math.round(197 + 22 * c) +
          ")";
        drawPoly(cells[i][0], col, col, 0.7);
      }

      var h = 2 / n;
      for (i = 0; i < n; i += 1) {
        for (j = 0; j < n; j += 1) {
          x = -1 + i * h;
          y = -1 + j * h;
          var a = surf(x, y);
          var b = surf(x + h, y);
          var cp = surf(x + h, y + h);
          var d = surf(x, y + h);
          drawPoly([a, b, cp, d, a, cp], null, "rgba(37, 79, 121, 0.75)", 1.2);
          drawDot(a, 2.0, "#193456");
        }
      }

      var idxMid = Math.floor((n - 1) / 2);
      var xm = -1 + (idxMid + 0.5) * h;
      var ym = xm;
      var errH = 0.7 / (n * n);
      var topPt = proj(xm, ym, 0.35 * (xm * xm + ym * ym) - 0.29 + errH);
      var botPt = surf(xm, ym);
      drawPoly([botPt, topPt], null, "#c44c28", 4.2);
      drawDot(botPt, 4.4, "#c44c28", "#ffffff");
      drawDot(topPt, 3.4, "#ed8661");

      var orig = surf(0, 0);
      var normTip = proj(0, 0, 0.63);
      drawPoly([orig, normTip], null, "#006962", 2.5);
      drawDot(normTip, 4.2, "#006962");
      ctx.fillStyle = "#006962";
      ctx.font = "700 16px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
      ctx.fillText("n*", normTip[0] + 8, normTip[1] - 3);

      setText("theory3d-readout", "n = " + n);
      setText("theory3d-v1", String(n));
      setText("theory3d-v2", errH.toFixed(5));
      setText(
        "theory3d-insight",
        "Doubling n divides the worst vertical mismatch by four (here " +
          errH.toFixed(5) +
          "). The mesh meets the smooth surface exactly at every vertex; the teal arrow shows the exact normal at the origin."
      );
    }

    function drawTorusScene() {
      state.scale = min(0.235 * state.w, 0.232 * state.h);
      state.cy = state.h * 0.505;
      var uSteps = 78;
      var vSteps = 44;

      function torusPoint(i, j) {
        var a = (TAU * i) / uSteps;
        var b = (TAU * j) / vSteps;
        var rad = 1.25 + 0.5 * cos(b);
        var dz = -1 + cos(a) + cos(b);
        var q = 0.5 * (1 - dz / sqrt(sin(a) * sin(a) + sin(b) * sin(b) + dz * dz));
        var pt = proj(rad * sin(a), -rad * cos(a), 0.5 * sin(b));
        var val = state.seedMode === "0" ? q : state.seedMode === "1" ? 1 - q : max(q, 1 - q);
        return [pt[0], pt[1], pt[2], val];
      }

      var rows = [];
      var i, j;
      for (i = 0; i <= uSteps; i += 1) {
        var row = [];
        for (j = 0; j <= vSteps; j += 1) {
          row.push(torusPoint(i, j));
        }
        rows.push(row);
      }

      var cells = [];
      for (i = 0; i < uSteps; i += 1) {
        for (j = 0; j < vSteps; j += 1) {
          var pts = [rows[i][j], rows[i + 1][j], rows[i + 1][j + 1], rows[i][j + 1]];
          var depth = pts[0][2] + pts[1][2] + pts[2][2] + pts[3][2];
          var avgP = (pts[0][3] + pts[1][3] + pts[2][3] + pts[3][3]) * 0.25;
          cells.push([pts, depth, avgP, i, j]);
        }
      }
      cells.sort(function (a, b) {
        return a[1] - b[1];
      });

      for (i = 0; i < cells.length; i += 1) {
        var cPts = cells[i][0];
        var fill = overlapColor(cells[i][2]);
        drawPoly(cPts, fill, fill, 0.85);
        if (cells[i][3] % 8 === 0) drawPoly([cPts[0], cPts[3]], null, "rgba(18, 47, 70, 0.16)", 0.8);
        if (cells[i][4] % 4 === 0) drawPoly([cPts[0], cPts[1]], null, "rgba(18, 47, 70, 0.16)", 0.8);
      }

      var kx = (2 * state.t - 1) * PI;
      var p0 = sin(kx * 0.5) * sin(kx * 0.5);
      var p1 = 1 - p0;
      var marker = proj(1.75 * sin(kx), -1.75 * cos(kx), 0);
      drawDot(marker, 7.2, "#ffffff", "#152e44");
      drawDot(marker, 3.4, "#152e44");

      setText("theory3d-readout", (kx / PI).toFixed(2) + "\u03c0");
      setText("theory3d-v1", p0.toFixed(3));
      setText("theory3d-v2", p1.toFixed(3));
      setText(
        "theory3d-insight",
        "At k_x = " +
          (kx / PI).toFixed(2) +
          "\u03c0 and k_y = 0, the spectral gap is still \u0394 = 2. " +
          (p0 < 0.005
            ? "Here |0\u27e9 has essentially zero occupied weight, so pure-state cooling stalls; switch to the second chart |1\u27e9."
            : "The stronger chart seed is " +
              (p0 >= 0.5 ? "|0\u27e9" : "|1\u27e9") +
              " with occupied overlap " +
              max(p0, p1).toFixed(3) +
              ".")
      );
    }

    function drawBallsScene() {
      var r = max(0, 1.2 * state.t);
      var d = sampleDelta();
      var firstTouch = sin(PI / state.sampleCount);
      state.scale = min(0.425 * state.w, 0.378 * state.h) / max(1.45, 1 + r);
      state.cy = state.h * 0.505;

      var pts = [];
      var j;
      for (j = 0; j < state.sampleCount; j += 1) {
        var ang = (j * TAU) / state.sampleCount;
        pts.push(proj(cos(ang), sin(ang), 0));
      }

      var radPx = r * state.scale;
      if (radPx > 0.4 && typeof ctx.createImageData === "function") {
        var im = ctx.createImageData(state.w, state.h);
        var zbuf = new Float32Array(state.w * state.h);
        zbuf.fill(-1e6);
        for (j = 0; j < pts.length; j += 1) {
          var bx = pts[j][0];
          var by = pts[j][1];
          var bz = pts[j][2];
          var yMin = max(0, Math.floor(by - radPx));
          var yMax = min(state.h - 1, Math.ceil(by + radPx));
          for (var iy = yMin; iy <= yMax; iy += 1) {
            var dy = iy - by;
            var rem = radPx * radPx - dy * dy;
            if (rem < 0) continue;
            var dx = sqrt(rem);
            var xMin = max(0, Math.ceil(bx - dx));
            var xMax = min(state.w - 1, Math.floor(bx + dx));
            for (var ix = xMin; ix <= xMax; ix += 1) {
              var k = ix + state.w * iy;
              var ax = ix - bx;
              var cz = sqrt(max(0, rem - ax * ax));
              var dep = bz + cz;
              if (dep < zbuf[k]) continue;
              zbuf[k] = dep;
              var shade = 0.48 + 0.5 * max(0, (-0.34 * ax - 0.48 * dy + 0.8 * cz) / radPx);
              var wIdx = k * 4;
              im.data[wIdx] = Math.round(24 + 39 * shade);
              im.data[wIdx + 1] = Math.round(55 + 132 * shade);
              im.data[wIdx + 2] = Math.round(67 + 110 * shade);
              im.data[wIdx + 3] = 255;
            }
          }
        }
        ctx.putImageData(im, 0, 0);
      }

      for (j = 0; j < pts.length; j += 1) {
        drawDot(pts[j], 2.8, "#18364d", "#e4f5ef");
      }

      var b1 = r >= firstTouch && r < 1 ? "1" : "0";
      setText("theory3d-readout", "\u03c1 = " + r.toFixed(3));
      setText("theory3d-v1", d.toFixed(2));
      setText("theory3d-v2", b1);

      var stageMsg =
        r < firstTouch
          ? "The balls have not yet merged into a closed ring. "
          : r < 1
          ? "The thickened union encloses one central hole. "
          : "Every ball now covers the center, filling the hole in. ";
      var certMsg =
        4 * d < 1
          ? "Between cuts " +
            d.toFixed(2) +
            " and " +
            (3 * d).toFixed(2) +
            ", the image rank is 1 (4\u03b4 = " +
            (4 * d).toFixed(2) +
            " < 1)."
          : "At N = " +
            state.sampleCount +
            ", 4\u03b4 = " +
            (4 * d).toFixed(2) +
            " \u2265 1, so Proposition 7.10 declines to certify.";
      setText("theory3d-insight", stageMsg + certMsg);
    }

    function drawFrame() {
      ctx.clearRect(0, 0, state.w, state.h);
      if (scrubInput) scrubInput.value = String(Math.round(1000 * state.t));
      if (state.scene === 0) drawPatchScene();
      else if (state.scene === 1) drawTorusScene();
      else drawBallsScene();
      state.dirty = false;
    }

    function tick(now) {
      if (state.running && !state.dragging && now - state.lastTime > 32) {
        var dt = min(0.08, (now - state.lastTime) / 1000);
        state.t = (state.t + dt / (state.scene === 0 ? 16 : 14)) % 1;
        if (state.scene === 0) state.az += dt * 0.09;
        else if (state.scene === 2) state.az += dt * 0.065;
        state.lastTime = now;
        state.dirty = true;
      }
      if (state.dirty) drawFrame();
      window.requestAnimationFrame(tick);
    }

    tabButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var idx = Number(btn.getAttribute("data-theory-scene")) || 0;
        selectScene(idx);
        if (!reduceMotion) play();
      });
    });

    if (motionBtn) {
      motionBtn.addEventListener("click", function () {
        if (state.running) pause();
        else {
          if (state.scene === 0) {
            state.customN = 0;
            if (state.meshSelect) state.meshSelect.value = "0";
          }
          play();
        }
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        pause();
        selectScene(state.scene);
      });
    }

    if (scrubInput) {
      scrubInput.addEventListener("input", function () {
        pause();
        state.t = Number(scrubInput.value) / 1000;
        if (state.scene === 0) {
          state.customN = 0;
          if (state.meshSelect) state.meshSelect.value = "0";
        }
        state.dirty = true;
        drawFrame();
      });
    }

    canvas.addEventListener("pointerdown", function (e) {
      if (typeof canvas.setPointerCapture === "function") {
        try {
          canvas.setPointerCapture(e.pointerId);
        } catch (_err) {
          /* ignore synthetic pointer events */
        }
      }
      state.dragging = true;
      state.px = e.clientX;
      state.py = e.clientY;
    });

    canvas.addEventListener("pointermove", function (e) {
      if (!state.dragging) return;
      state.az += (e.clientX - state.px) * 0.009;
      state.el = min(1.55, max(-1.55, state.el + (e.clientY - state.py) * 0.009));
      state.px = e.clientX;
      state.py = e.clientY;
      state.dirty = true;
    });

    function endDrag() {
      state.dragging = false;
    }
    canvas.addEventListener("pointerup", endDrag);
    canvas.addEventListener("pointercancel", endDrag);

    canvas.addEventListener("keydown", function (e) {
      if (!e.key || e.key.indexOf("Arrow") !== 0) return;
      e.preventDefault();
      if (e.key === "ArrowRight") state.az += 0.12;
      else if (e.key === "ArrowLeft") state.az -= 0.12;
      else if (e.key === "ArrowUp") state.el = min(1.55, state.el + 0.12);
      else if (e.key === "ArrowDown") state.el = max(-1.55, state.el - 0.12);
      state.dirty = true;
    });

    window.addEventListener("resize", resizeCanvas);
    if (typeof window.ResizeObserver === "function") {
      new window.ResizeObserver(resizeCanvas).observe(canvas);
    }

    selectScene(0);
    drawFrame();
    if (typeof window.requestAnimationFrame === "function") {
      window.requestAnimationFrame(tick);
    }
  }

  document.addEventListener("DOMContentLoaded", initTheory3D);
})();
