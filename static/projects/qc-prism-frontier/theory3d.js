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
      formula: "p\u2080 = (1 \u2212 d\u0302z) / 2   \u00b7   max(p\u2080, p\u2081) \u2265 0.50",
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
      plotName: "Unit circle in 3D \u00b7 union of closed offset balls (reach \u03c4 = 1)",
      heading: "Why certifying a closed loop takes two thickening radii",
      summary:
        "Grow balls of radius \u03c1 around N boundary samples. A single radius can still show short-lived noise loops, whereas counting only homology classes that survive from r = \u03b4 to r + 2\u03b4 guarantees the exact loop count whenever 4\u03b4 < 1.",
      formula: "\u03b4 \u2265 2 sin(\u03c0 / 2N)   \u00b7   r + 3\u03b4 < 1",
      label1: "Sample error bound \u03b4",
      label2: "Detected loops \u03b2\u2081",
      scope:
        "Tests the inclusion map between the r and r + 2\u03b4 offsets in the same scaled Euclidean metric. When sampling is too coarse (4\u03b4 \u2265 1, such as N = 8), the certificate declines to claim loop recovery.",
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
          makeEl("span", "theory-legend-item", "1 Occupied overlap \u00b7 Ring marker traces ky = 0")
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
        "At kx = " +
          (kx / PI).toFixed(2) +
          "\u03c0 and ky = 0, the spectral gap is still \u0394 = 2. " +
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

    function drawInspectorScene(targetCtx, w, h, camObj) {
      var az = camObj.yaw;
      var elAng = min(1.55, max(-1.55, camObj.pitch));
      var zoom = min(2.2, max(0.65, camObj.zoom || 1.0));
      var cx = w * 0.5;
      var cy = h * 0.51;

      var bg = targetCtx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, "#f8fcfd");
      bg.addColorStop(1, "#eaf2f5");
      targetCtx.fillStyle = bg;
      targetCtx.fillRect(0, 0, w, h);

      function p3(x, y, z, sc) {
        var a = x * cos(az) - y * sin(az);
        var b = x * sin(az) + y * cos(az);
        return [
          cx + sc * a,
          cy - sc * (b * sin(elAng) + z * cos(elAng)),
          sc * (-b * cos(elAng) + z * sin(elAng))
        ];
      }

      function poly(pts, fill, stroke, lw) {
        targetCtx.beginPath();
        for (var i = 0; i < pts.length; i += 1) {
          if (i === 0) targetCtx.moveTo(pts[i][0], pts[i][1]);
          else targetCtx.lineTo(pts[i][0], pts[i][1]);
        }
        if (fill) {
          targetCtx.closePath();
          targetCtx.fillStyle = fill;
          targetCtx.fill();
        }
        if (stroke) {
          targetCtx.lineWidth = lw || 1;
          targetCtx.strokeStyle = stroke;
          targetCtx.stroke();
        }
      }

      function dot(pt, rad, fill, outline) {
        targetCtx.beginPath();
        targetCtx.arc(pt[0], pt[1], rad, 0, TAU);
        targetCtx.fillStyle = fill;
        targetCtx.fill();
        if (outline) {
          targetCtx.lineWidth = 1.6;
          targetCtx.strokeStyle = outline;
          targetCtx.stroke();
        }
      }

      if (state.scene === 0) {
        var seq = [2, 3, 4, 6, 8, 12, 16, 12, 8, 6, 4, 3];
        var n = state.customN || seq[min(11, Math.floor(12 * state.t))];
        var sc0 = min(0.28 * w, 0.34 * h) * zoom;
        var surf0 = function (x, y) { return p3(x, y, 0.35 * (x * x + y * y) - 0.29, sc0); };
        var cells0 = [];
        var grid = 28;
        var step = 2 / grid;
        var i0, j0, x0, y0, v0;
        for (i0 = 0; i0 < grid; i0 += 1) {
          for (j0 = 0; j0 < grid; j0 += 1) {
            x0 = -1 + i0 * step;
            y0 = -1 + j0 * step;
            v0 = [surf0(x0, y0), surf0(x0 + step, y0), surf0(x0 + step, y0 + step), surf0(x0, y0 + step)];
            cells0.push([v0, v0[0][2] + v0[1][2] + v0[2][2] + v0[3][2], 0.5 + 0.25 * (x0 + y0)]);
          }
        }
        cells0.sort(function (a, b) { return a[1] - b[1]; });
        for (i0 = 0; i0 < cells0.length; i0 += 1) {
          var c0 = cells0[i0][2];
          var col0 = "rgb(" + Math.round(135 + 53 * c0) + "," + Math.round(202 + 23 * c0) + "," + Math.round(197 + 22 * c0) + ")";
          poly(cells0[i0][0], col0, col0, 0.7);
        }
        var h0 = 2 / n;
        for (i0 = 0; i0 < n; i0 += 1) {
          for (j0 = 0; j0 < n; j0 += 1) {
            x0 = -1 + i0 * h0;
            y0 = -1 + j0 * h0;
            var pa = surf0(x0, y0);
            var pb = surf0(x0 + h0, y0);
            var pc = surf0(x0 + h0, y0 + h0);
            var pd = surf0(x0, y0 + h0);
            poly([pa, pb, pc, pd, pa, pc], null, "rgba(37, 79, 121, 0.75)", 1.15);
            dot(pa, 2.0, "#193456");
          }
        }
        var idxMid = Math.floor((n - 1) / 2);
        var xm = -1 + (idxMid + 0.5) * h0;
        var ym = xm;
        var errH = 0.7 / (n * n);
        var topPt = p3(xm, ym, 0.35 * (xm * xm + ym * ym) - 0.29 + errH, sc0);
        var botPt = surf0(xm, ym);
        poly([botPt, topPt], null, "#c44c28", 4.0);
        dot(botPt, 4.2, "#c44c28", "#ffffff");
        dot(topPt, 3.4, "#ed8661");

        var orig = surf0(0, 0);
        var normTip = p3(0, 0, 0.63, sc0);
        poly([orig, normTip], null, "#006962", 2.5);
        dot(normTip, 4.2, "#006962");
        targetCtx.fillStyle = "#006962";
        targetCtx.font = "700 14px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
        targetCtx.textAlign = "left";
        targetCtx.textBaseline = "alphabetic";
        targetCtx.fillText("n*", normTip[0] + 7, normTip[1] - 3);

        var sheetPt = surf0(0.68, -0.58);
        var errMid = [(botPt[0] + topPt[0]) * 0.5, (botPt[1] + topPt[1]) * 0.5, botPt[2]];
        return [
          { sx: sheetPt[0], sy: sheetPt[1], depth: sheetPt[2], idealYaw: 0.62, idealPitch: 0.44 },
          { sx: errMid[0], sy: errMid[1], depth: errMid[2], idealYaw: 0.08, idealPitch: 0.14 },
          { sx: normTip[0], sy: normTip[1], depth: normTip[2], idealYaw: 0.85, idealPitch: 0.42 }
        ];
      }

      if (state.scene === 1) {
        var sc1 = min(0.23 * w, 0.23 * h) * zoom;
        var uSteps = 56;
        var vSteps = 32;
        var tPt = function (iu, iv) {
          var a = (TAU * iu) / uSteps;
          var b = (TAU * iv) / vSteps;
          var rad = 1.25 + 0.5 * cos(b);
          var dz = -1 + cos(a) + cos(b);
          var q = 0.5 * (1 - dz / sqrt(sin(a) * sin(a) + sin(b) * sin(b) + dz * dz));
          var pt = p3(rad * sin(a), -rad * cos(a), 0.5 * sin(b), sc1);
          var val = state.seedMode === "0" ? q : state.seedMode === "1" ? 1 - q : max(q, 1 - q);
          return [pt[0], pt[1], pt[2], val];
        };
        var rows1 = [];
        var i1, j1;
        for (i1 = 0; i1 <= uSteps; i1 += 1) {
          var rw = [];
          for (j1 = 0; j1 <= vSteps; j1 += 1) rw.push(tPt(i1, j1));
          rows1.push(rw);
        }
        var cells1 = [];
        for (i1 = 0; i1 < uSteps; i1 += 1) {
          for (j1 = 0; j1 < vSteps; j1 += 1) {
            var qPts = [rows1[i1][j1], rows1[i1 + 1][j1], rows1[i1 + 1][j1 + 1], rows1[i1][j1 + 1]];
            var dep = qPts[0][2] + qPts[1][2] + qPts[2][2] + qPts[3][2];
            var avgP = (qPts[0][3] + qPts[1][3] + qPts[2][3] + qPts[3][3]) * 0.25;
            cells1.push([qPts, dep, avgP, i1, j1]);
          }
        }
        cells1.sort(function (a, b) { return a[1] - b[1]; });
        for (i1 = 0; i1 < cells1.length; i1 += 1) {
          var fCol = overlapColor(cells1[i1][2]);
          poly(cells1[i1][0], fCol, fCol, 0.85);
        }
        var kx = (2 * state.t - 1) * PI;
        var mkPt = p3(1.75 * sin(kx), -1.75 * cos(kx), 0, sc1);
        dot(mkPt, 7.0, "#ffffff", "#152e44");
        dot(mkPt, 3.2, "#152e44");

        var zeroPt = p3(0, -1.75, 0, sc1);
        var highPt = p3(0, 1.75, 0, sc1);
        return [
          { sx: zeroPt[0], sy: zeroPt[1], depth: zeroPt[2], idealYaw: 0.0, idealPitch: 0.72 },
          { sx: highPt[0], sy: highPt[1], depth: highPt[2], idealYaw: 0.55, idealPitch: 0.68 },
          { sx: mkPt[0], sy: mkPt[1], depth: mkPt[2], idealYaw: -0.35, idealPitch: 0.64 }
        ];
      }

      // Scene 2: Two-radii offset balls around unit circle in 3D
      var r2 = max(0.08, 1.2 * state.t);
      var sc2 = (min(0.40 * w, 0.36 * h) / max(1.45, 1 + r2)) * zoom;
      var radPx = max(6, r2 * sc2);
      var balls = [];
      for (var jb = 0; jb < state.sampleCount; jb += 1) {
        var angB = (jb * TAU) / state.sampleCount;
        var ptB = p3(cos(angB), sin(angB), 0, sc2);
        balls.push({ pt: ptB, idx: jb });
      }
      var sortedBalls = balls.slice().sort(function (a, b) { return a.pt[2] - b.pt[2]; });
      for (var sb = 0; sb < sortedBalls.length; sb += 1) {
        var bp = sortedBalls[sb].pt;
        var gB = targetCtx.createRadialGradient(
          bp[0] - radPx * 0.28, bp[1] - radPx * 0.28, radPx * 0.1,
          bp[0], bp[1], radPx
        );
        gB.addColorStop(0, "rgba(63, 187, 177, 0.92)");
        gB.addColorStop(0.68, "rgba(22, 127, 123, 0.88)");
        gB.addColorStop(1, "rgba(24, 55, 67, 0.92)");
        targetCtx.beginPath();
        targetCtx.arc(bp[0], bp[1], radPx, 0, TAU);
        targetCtx.fillStyle = gB;
        targetCtx.fill();
      }
      for (var kb = 0; kb < balls.length; kb += 1) {
        dot(balls[kb].pt, 3.0, "#18364d", "#e4f5ef");
      }
      var holePt = p3(0, 0, 0, sc2);
      var samplePt = balls[0].pt;
      var ballPt = balls[Math.floor(state.sampleCount / 3)].pt;
      return [
        { sx: samplePt[0], sy: samplePt[1], depth: samplePt[2], idealYaw: 0.22, idealPitch: 0.85 },
        { sx: ballPt[0], sy: ballPt[1], depth: ballPt[2], idealYaw: 0.65, idealPitch: 0.72 },
        { sx: holePt[0], sy: holePt[1], depth: holePt[2], idealYaw: 0.15, idealPitch: 1.02 }
      ];
    }

    var SCENE_INSPECTOR_GUIDES = [
      {
        title: "Curved boundary patch and affine triangulation (Propositions 7.4\u20137.6)",
        hover: "Smooth curved boundary sheet approximated by flat triangles through exact vertices; halving mesh spacing cuts max error fourfold.",
        plain: "Smooth transition boundaries curve gently in parameter space, whereas reconstructed meshes connect exact crossing vertices with flat simplices. Halving edge length n -> 2n divides the worst vertical mismatch (coral bar) by four while converging linearly in normal orientation (teal arrow n*).",
        live3d: "theory",
        pins: [
          { x: 0.62, y: 0.44, title: "Smooth curved boundary sheet", desc: "Teal quadratic surface z = 0.35(x\u00b2 + y\u00b2) representing a smooth transition manifold patch with bounded second derivatives." },
          { x: 0.48, y: 0.50, title: "Worst vertical mismatch", desc: "Coral vertical segment tracks max |\u0394z| = 0.70 / n\u00b2 inside the cell, shrinking fourfold every time mesh resolution doubles." },
          { x: 0.50, y: 0.28, title: "Exact unit normal n*", desc: "Teal normal arrow anchors the local tangent plane recovered by co-oriented local PCA (Proposition 7.4)." }
        ]
      },
      {
        title: "Topological warm-start obstruction on a Chern band (Proposition 7.9)",
        hover: "On a rank-one Chern band with C = +1, any single continuous trial state loses occupied overlap somewhere on the Brillouin torus.",
        plain: "Even when the spectral gap remains open everywhere (\u0394 \u2265 2), a nonzero Chern number prevents any single continuous reference vector from staying non-orthogonal to the occupied band across the entire Brillouin torus. Where the first seed hits zero overlap at k = (0, 0) (coral zone), a second overlapping chart restores occupied weight above 0.50.",
        live3d: "theory",
        pins: [
          { x: 0.50, y: 0.72, title: "Zero-overlap obstruction at k = (0, 0)", desc: "Deep coral zone where the first continuous seed |0\u27e9 becomes orthogonal to the occupied state (p\u2080 = 0), stalling single-seed cooling." },
          { x: 0.50, y: 0.28, title: "High-overlap region", desc: "Teal side of the momentum torus where the first trial seed maintains near-unit occupied weight." },
          { x: 0.52, y: 0.50, title: "Tracked momentum cut (ky = 0)", desc: "Ring marker sweeps along ky = 0 across the torus, contrasting first-seed weight p\u2080 against second-chart weight p\u2081." }
        ]
      },
      {
        title: "Two-radii offset-homology recovery (Proposition 7.10)",
        hover: "Counting homology classes that persist from offset radius r = \u03b4 to r + 2\u03b4 certifies the exact loop count whenever 4\u03b4 < reach.",
        plain: "Growing balls around sampled boundary points creates a thickened offset union in 3D. A single offset radius can still contain transient sampling artifacts, whereas evaluating the rank of the inclusion map between radius r = \u03b4 and radius r + 2\u03b4 certifies exact Betti numbers whenever 4\u03b4 is strictly smaller than the manifold reach.",
        live3d: "theory",
        pins: [
          { x: 0.72, y: 0.50, title: "Sampled boundary vertices", desc: "Dark points spaced along the unit circle with Hausdorff sample bound \u03b4 = 2 sin(\u03c0 / 2N)." },
          { x: 0.34, y: 0.36, title: "Thickened offset union", desc: "Closed balls of radius \u03c1 merge into an unbroken ring once \u03c1 reaches sin(\u03c0 / N) and remain hollow until \u03c1 = 1." },
          { x: 0.50, y: 0.50, title: "Certified central hole (\u03b2\u2081 = 1)", desc: "Because the central loop survives cleanly across both inclusion cuts [r, r + 2\u03b4], Proposition 7.10 certifies \u03b2\u2081 = 1." }
        ]
      }
    ];

    window.QCPrismTheory3D = {
      getScene: function () { return state.scene; },
      getCamera: function () {
        return { yaw: state.az, pitch: state.el, dist: 3.85, zoom: 1.0 };
      },
      getDefaultCamera: function () {
        var sp = SCENES[state.scene] || SCENES[0];
        return { yaw: sp.initAz, pitch: sp.initEl, dist: 3.85, zoom: 1.0 };
      },
      getActiveGuide: function () {
        return SCENE_INSPECTOR_GUIDES[state.scene] || SCENE_INSPECTOR_GUIDES[0];
      },
      renderInto: function (targetCtx, w, h, camObj) {
        return drawInspectorScene(targetCtx, w, h, camObj);
      }
    };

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
