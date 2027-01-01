/*
 * QC PRISM Frontier — Four-Part Interactive Research Atlas
 * Author-voiced, static client-side scientific canvas explorer.
 * TODO(security): Static read-only academic companion; no authentication, session,
 * database, or file-upload endpoints are used. All DOM updates use textContent /
 * createElement / replaceChildren with zero raw-HTML DOM injection or dynamic evaluation.
 */
(function () {
  'use strict';

  var ALLOWED_PARTS = new Set(['part1', 'part2', 'part3', 'part4']);

  var PART_SPECS = {
    part1: {
      eyebrow: 'Part I · Geometry & Topology',
      question: 'Can locally accurate points still have the wrong global topology?',
      summary: 'Unstructured learners achieve 100% pointwise boundary coverage yet insert 75 to 286 false cross-gap links across narrow corridors. Lifting crossings by validated unit normals separates opposite walls in 4D and enables an explicit two-radii homology certificate that abstains honestly when 4δ reaches or exceeds reach.',
      venue: 'Target: SIADS / SIMODS / FoCM · Algorithm 1, Complete Proofs, 8 Exclusive Plates & 3 Schematics',
      slider1Label: 'Normal lift weight λ',
      slider1Min: 0,
      slider1Max: 160,
      slider1Default: 80,
      slider2Label: 'Samples per wall N',
      slider2Min: 0,
      slider2Max: 2,
      slider2Default: 1
    },
    part2: {
      eyebrow: 'Part II · Classical Dynamics',
      question: 'Which dynamical boundary survives horizon and initial-state refinement?',
      summary: 'Slow linear relaxation near a Hopf threshold creates a thin O(1/T) unresolved collar (Brusselator: 9.27% down to 0.89% as T rises 8x), whereas bistable coexistence forms a persistent positive-area parameter wedge (Bautin: converging toward 20.83% on [-0.65, 0.25] × [0, 1.5]) where only initial-state ensembles resolve basin probability.',
      venue: 'Target: SIADS / Physica D · Four Dynamical Clocks, Hilbert Variational Stepping, 8 Exclusive Plates & 3 Schematics',
      slider1Label: 'Integration horizon T',
      slider1Min: 100,
      slider1Max: 800,
      slider1Default: 400,
      slider2Label: 'Bautin control α (at b = 1)',
      slider2Min: -24,
      slider2Max: -1,
      slider2Default: -15
    },
    part3: {
      eyebrow: 'Part III · Quantum Systems',
      question: 'Is a changing signal a phase transition, a basis artifact, or a broken warm start?',
      summary: 'A blind Z-only measurement collapses the pure-qubit Bloch sphere to an interval, erasing every equatorial loop even at infinite shots. Meanwhile, on a Chern-1 Qi-Wu-Zhang band with gap ≥ 2, any continuous periodic single trial seed must vanish somewhere on the Brillouin torus (at k = (0, 0), |0⟩ is an exact upper-band state with r = 0 and 100% leakage).',
      venue: 'Target: PRX Quantum / Quantum · Algorithm 3, Two-Chart Heron Chern Rescue, 8 Exclusive Plates & 3 Schematics',
      slider1Label: 'Detector tilt θ from Z toward X (°)',
      slider1Min: 0,
      slider1Max: 90,
      slider1Default: 0,
      slider2Label: 'QWZ mass parameter m',
      slider2Min: -25,
      slider2Max: 25,
      slider2Default: -10
    },
    part4: {
      eyebrow: 'Part IV · Queries, Stopping & Hardware',
      question: 'When does a lower query count survive sequential masking and hardware cost?',
      summary: 'Reusing a single-block 5% risk level across J sequential exclusion masks lets the union bound climb linearly to J × 5%. Spending α_j = α / [j(j+1)] caps total campaign false-stop risk strictly below 5% while full-cap randomized BBHT audits scale as O(p_min^{-1/2}) versus O(p_min^{-1}) classically.',
      venue: 'Target: SISC / Nature Comp. Sci. · Algorithms 2 & 4, 19,737-Config / 19-Suite & 150-Circuit Heron Ledger, 8 Plates & 4 Schematics',
      slider1Label: 'Minimum retained mass p_min (×10⁻³)',
      slider1Min: 2,
      slider1Max: 16,
      slider1Default: 2,
      slider2Label: 'Sequential mask audits J',
      slider2Min: 1,
      slider2Max: 20,
      slider2Default: 10
    }
  };

  var state = {
    part: 'part1',
    s1: 80,
    s2: 1
  };

  function el(id) {
    return document.getElementById(id);
  }

  function setText(id, txt) {
    var node = el(id);
    if (node) node.textContent = String(txt);
  }

  function renderMetrics(items) {
    var wrap = el('fp-metrics');
    if (!wrap) return;
    wrap.replaceChildren();
    for (var i = 0; i < items.length; i++) {
      var card = document.createElement('div');
      card.className = 'fp-metric-cell';
      var lab = document.createElement('span');
      lab.className = 'fp-metric-label';
      lab.textContent = items[i].label;
      var val = document.createElement('strong');
      val.className = items[i].tone ? ('fp-metric-val ' + items[i].tone) : 'fp-metric-val';
      val.textContent = items[i].value;
      card.appendChild(lab);
      card.appendChild(val);
      wrap.appendChild(card);
    }
  }

  function setupCanvas(canvas) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var rect = canvas.getBoundingClientRect();
    var w = Math.max(320, Math.round(rect.width || canvas.width));
    var h = Math.max(220, Math.round(rect.height || canvas.height));
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }
    var ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#fbfdff';
    ctx.fillRect(0, 0, w, h);
    return { ctx: ctx, w: w, h: h };
  }

  function drawAxes(ctx, x0, y0, pw, ph, xLab, yLab, title) {
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x0, y0 + ph);
    ctx.lineTo(x0 + pw, y0 + ph);
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.font = '600 12px Inter, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(title, x0, y0 - 8);

    ctx.fillStyle = '#475569';
    ctx.font = '11px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(xLab, x0 + pw / 2, y0 + ph + 28);

    ctx.save();
    ctx.translate(x0 - 34, y0 + ph / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(yLab, 0, 0);
    ctx.restore();
  }

  function drawPart1(canvas) {
    var g = setupCanvas(canvas);
    var ctx = g.ctx, w = g.w, h = g.h;
    var lam = state.s1 / 1000.0;
    var nChoices = [32, 64, 128];
    var N = nChoices[Math.max(0, Math.min(2, Math.round(state.s2)))];
    var a = 0.26, b = 0.28, ePos = 0.001, etaN = 0.02;
    var hFill = Math.PI * b / N;
    var reachFloor = Math.min(Math.hypot(a, lam), Math.hypot(0.5 * (b - a), lam));
    var deltaTilde = Math.hypot(1.0, lam / a) * hFill + Math.hypot(ePos, lam * etaN);
    var fourDelta = 4.0 * deltaTilde;
    var slack = reachFloor - fourDelta;
    var certified = slack > 0.0;

    setText('fp-s1-val', lam.toFixed(3));
    setText('fp-s2-val', N + ' / wall');

    // Left panel: Concentric annulus with opposing unit normals
    var cx = w * 0.25, cy = h * 0.52, Rsc = Math.min(w * 0.21, h * 0.36);
    var rIn = Rsc * (a / 0.32), rOut = Rsc * (b / 0.32);
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.arc(cx, cy, rOut, 0, 2 * Math.PI);
    ctx.arc(cx, cy, rIn, 0, 2 * Math.PI, true);
    ctx.fill();

    ctx.strokeStyle = '#0f766e';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(cx, cy, rIn, 0, 2 * Math.PI);
    ctx.stroke();

    ctx.strokeStyle = '#c2410c';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(cx, cy, rOut, 0, 2 * Math.PI);
    ctx.stroke();

    var arrowLen = 10 + 110 * lam;
    for (var k = 0; k < 12; k++) {
      var ang = (2 * Math.PI * k) / 12;
      var ux = Math.cos(ang), uy = Math.sin(ang);
      // Inner outward arrow
      ctx.strokeStyle = '#0f766e';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(cx + rIn * ux, cy + rIn * uy);
      ctx.lineTo(cx + (rIn - Math.min(22, arrowLen * 0.6)) * ux, cy + (rIn - Math.min(22, arrowLen * 0.6)) * uy);
      ctx.stroke();
      // Outer inward arrow
      ctx.strokeStyle = '#c2410c';
      ctx.beginPath();
      ctx.moveTo(cx + rOut * ux, cy + rOut * uy);
      ctx.lineTo(cx + (rOut + Math.min(22, arrowLen * 0.6)) * ux, cy + (rOut + Math.min(22, arrowLen * 0.6)) * uy);
      ctx.stroke();
    }
    ctx.fillStyle = '#0f172a';
    ctx.font = '600 12px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('A. Two walls (gap = 0.02), opposite normals', cx, 24);
    ctx.fillStyle = '#475569';
    ctx.font = '11px Inter, system-ui, sans-serif';
    ctx.fillText('Ambient reach = 0.010', cx, cy - 6);
    ctx.fillText('4D gap = ' + Math.hypot(0.02, 2 * lam).toFixed(4), cx, cy + 12);

    // Right panel: Reach floor vs 4*delta_tilde across lambda in [0, 0.16]
    var x0 = Math.round(w * 0.54), y0 = 34, pw = Math.round(w * 0.41), ph = h - 76;
    drawAxes(ctx, x0, y0, pw, ph, 'Normal lift scale λ', 'Lifted distance', 'B. Proposition 7.11 reach-vs-4δ̃ test');

    var yMax = 0.18;
    function mx(lv) { return x0 + (lv / 0.16) * pw; }
    function my(v) { return y0 + ph - Math.min(1, v / yMax) * ph; }

    // Shaded admissible region where reach > 4*delta
    ctx.fillStyle = 'rgba(15, 118, 110, 0.14)';
    ctx.beginPath();
    var started = false;
    for (var i = 0; i <= 80; i++) {
      var lv = (0.16 * i) / 80;
      var rf = Math.min(Math.hypot(a, lv), Math.hypot(0.01, lv));
      var fd = 4.0 * (Math.hypot(1.0, lv / a) * hFill + Math.hypot(ePos, lv * etaN));
      if (rf > fd) {
        if (!started) { ctx.moveTo(mx(lv), my(fd)); started = true; }
        else { ctx.lineTo(mx(lv), my(fd)); }
      }
    }
    if (started) {
      for (var j = 80; j >= 0; j--) {
        var lv2 = (0.16 * j) / 80;
        var rf2 = Math.min(Math.hypot(a, lv2), Math.hypot(0.01, lv2));
        var fd2 = 4.0 * (Math.hypot(1.0, lv2 / a) * hFill + Math.hypot(ePos, lv2 * etaN));
        if (rf2 > fd2) ctx.lineTo(mx(lv2), my(rf2));
      }
      ctx.closePath();
      ctx.fill();
    }

    // Reach curve
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (var p = 0; p <= 80; p++) {
      var lp = (0.16 * p) / 80;
      var rfp = Math.min(Math.hypot(a, lp), Math.hypot(0.01, lp));
      if (p === 0) ctx.moveTo(mx(lp), my(rfp)); else ctx.lineTo(mx(lp), my(rfp));
    }
    ctx.stroke();

    // 4*delta_tilde curve
    ctx.strokeStyle = '#0f766e';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (var q = 0; q <= 80; q++) {
      var lq = (0.16 * q) / 80;
      var fdq = 4.0 * (Math.hypot(1.0, lq / a) * hFill + Math.hypot(ePos, lq * etaN));
      if (q === 0) ctx.moveTo(mx(lq), my(fdq)); else ctx.lineTo(mx(lq), my(fdq));
    }
    ctx.stroke();

    // Current vertical marker
    ctx.strokeStyle = certified ? '#0f766e' : '#c2410c';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(mx(lam), y0);
    ctx.lineTo(mx(lam), y0 + ph);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(mx(lam), my(reachFloor), 4.5, 0, 2 * Math.PI);
    ctx.fill();
    ctx.fillStyle = certified ? '#0f766e' : '#c2410c';
    ctx.beginPath();
    ctx.arc(mx(lam), my(fourDelta), 4.5, 0, 2 * Math.PI);
    ctx.fill();

    renderMetrics([
      { label: 'Lifted reach floor ρ', value: reachFloor.toFixed(4) },
      { label: 'Minimum outer offset 4δ̃', value: fourDelta.toFixed(4) },
      { label: 'Certificate slack (ρ − 4δ̃)', value: (slack >= 0 ? '+' : '') + slack.toFixed(4), tone: certified ? 'good' : 'warn' },
      { label: 'Two-radii decision', value: certified ? 'Certified (β₀,β₁)=(2,2)' : 'Abstain (need denser cloud)', tone: certified ? 'good' : 'warn' }
    ]);
  }

  function drawPart2(canvas) {
    var g = setupCanvas(canvas);
    var ctx = g.ctx, w = g.w, h = g.h;
    var T = Math.max(100, Math.min(800, Number(state.s1)));
    var alpha = Number(state.s2) / 100.0;
    setText('fp-s1-val', 'T = ' + T);
    setText('fp-s2-val', 'α = ' + alpha.toFixed(2));

    // Brusselator thin collar vs Bautin persistent wedge across T
    var brArea = 9.27 * Math.pow(T / 100.0, -1.12);
    var baArea = 15.73 + (19.54 - 15.73) * Math.log(T / 100.0) / Math.log(8.0);
    var rMinusSq = 0.5 * (1.0 - Math.sqrt(Math.max(0.0, 1.0 + 4.0 * alpha)));
    var restBasinPct = 100.0 * Math.min(1.0, rMinusSq / (1.5 * 1.5));

    // Left panel: Area fraction vs horizon T
    var x0 = 56, y0 = 34, pw = Math.round(w * 0.40), ph = h - 76;
    drawAxes(ctx, x0, y0, pw, ph, 'Integration horizon T', 'Domain area (%)', 'A. Thin Hopf collar vs. persistent wedge');

    function tx(tv) { return x0 + ((tv - 100) / 700) * pw; }
    function ty(pct) { return y0 + ph - Math.min(1, pct / 25.0) * ph; }

    // Exact 20.83% reference line
    ctx.strokeStyle = '#334155';
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(x0, ty(20.833));
    ctx.lineTo(x0 + pw, ty(20.833));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#334155';
    ctx.font = '10px Inter, system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('Exact wedge: 20.83%', x0 + pw, ty(20.833) - 5);

    // Brusselator curve
    ctx.strokeStyle = '#c2410c';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (var i = 0; i <= 60; i++) {
      var tv = 100 + (700 * i) / 60;
      var yv = 9.27 * Math.pow(tv / 100.0, -1.12);
      if (i === 0) ctx.moveTo(tx(tv), ty(yv)); else ctx.lineTo(tx(tv), ty(yv));
    }
    ctx.stroke();

    // Bautin curve
    ctx.strokeStyle = '#0f766e';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (var j = 0; j <= 60; j++) {
      var tv2 = 100 + (700 * j) / 60;
      var yv2 = 15.73 + (19.54 - 15.73) * Math.log(tv2 / 100.0) / Math.log(8.0);
      if (j === 0) ctx.moveTo(tx(tv2), ty(yv2)); else ctx.lineTo(tx(tv2), ty(yv2));
    }
    ctx.stroke();

    // Current T dots
    ctx.fillStyle = '#c2410c';
    ctx.beginPath();
    ctx.arc(tx(T), ty(brArea), 5, 0, 2 * Math.PI);
    ctx.fill();
    ctx.fillStyle = '#0f766e';
    ctx.beginPath();
    ctx.arc(tx(T), ty(baArea), 5, 0, 2 * Math.PI);
    ctx.fill();

    // Right panel: Bautin [-0.65, 0.25] x [0, 1.5] coexistence wedge + chosen point (b=1, alpha)
    var rx0 = Math.round(w * 0.56), ry0 = 34, rpw = Math.round(w * 0.39), rph = h - 76;
    drawAxes(ctx, rx0, ry0, rpw, rph, 'Control b ∈ [0, 1.5]', 'Control α ∈ [-0.65, 0.25]', 'B. Exact Bautin box (area = 1.35)');

    function bx(bv) { return rx0 + (bv / 1.5) * rpw; }
    function by(av) { return ry0 + rph - ((av + 0.65) / 0.90) * rph; }

    ctx.fillStyle = 'rgba(15, 118, 110, 0.22)';
    ctx.beginPath();
    ctx.moveTo(bx(0), by(0));
    for (var k = 0; k <= 50; k++) {
      var bk = (1.5 * k) / 50;
      ctx.lineTo(bx(bk), by(-0.25 * bk * bk));
    }
    ctx.lineTo(bx(1.5), by(0));
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#0f766e';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    for (var m = 0; m <= 50; m++) {
      var bm = (1.5 * m) / 50;
      if (m === 0) ctx.moveTo(bx(bm), by(-0.25 * bm * bm));
      else ctx.lineTo(bx(bm), by(-0.25 * bm * bm));
    }
    ctx.stroke();

    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(bx(0), by(0));
    ctx.lineTo(bx(1.5), by(0));
    ctx.stroke();

    ctx.fillStyle = '#c2410c';
    ctx.beginPath();
    ctx.arc(bx(1.0), by(alpha), 5.5, 0, 2 * Math.PI);
    ctx.fill();

    renderMetrics([
      { label: 'Brusselator collar at T', value: brArea.toFixed(2) + '%', tone: 'good' },
      { label: 'Bautin wedge at T', value: baArea.toFixed(2) + '% (exact 20.83%)' },
      { label: 'Rest basin mass at (b=1, α)', value: restBasinPct.toFixed(2) + '%' },
      { label: 'Limit-cycle basin mass', value: (100 - restBasinPct).toFixed(2) + '%' }
    ]);
  }

  function drawPart3(canvas) {
    var g = setupCanvas(canvas);
    var ctx = g.ctx, w = g.w, h = g.h;
    var tiltDeg = Number(state.s1);
    var tiltRad = (tiltDeg * Math.PI) / 180.0;
    var mass = Number(state.s2) / 10.0;
    setText('fp-s1-val', tiltDeg + '°');
    setText('fp-s2-val', 'm = ' + mass.toFixed(1));

    // Left panel: Detector readout of equatorial Bloch loop (cos phi, sin phi, 0) under axis (sin tilt, 0, cos tilt)
    var x0 = 56, y0 = 34, pw = Math.round(w * 0.39), ph = h - 76;
    drawAxes(ctx, x0, y0, pw, ph, 'Equatorial state azimuth φ', 'Measured expectation', 'A. Detector fiber collapse on equatorial loop');
    ctx.strokeStyle = tiltDeg < 5 ? '#c2410c' : '#0f766e';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (var i = 0; i <= 80; i++) {
      var phi = (2 * Math.PI * i) / 80;
      var val = Math.sin(tiltRad) * Math.cos(phi);
      var px = x0 + (i / 80) * pw;
      var py = y0 + ph * 0.5 - val * (ph * 0.42);
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.fillStyle = '#475569';
    ctx.font = '11px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(tiltDeg < 5 ? 'Blind Z readout: all equatorial states map to 0' : 'Contrast amplitude = ' + Math.sin(tiltRad).toFixed(2), x0 + pw / 2, y0 + 18);

    // Right panel: QWZ lower-band projection weight |<u_-(k)|0>|^2 over Brillouin torus [-pi, pi]^2
    var rx0 = Math.round(w * 0.55), ry0 = 34, side = Math.min(Math.round(w * 0.38), h - 76);
    var gridN = 28;
    var cell = side / gridN;
    var minW = 1.0;
    for (var ix = 0; ix < gridN; ix++) {
      var kx = -Math.PI + (2 * Math.PI * (ix + 0.5)) / gridN;
      for (var iy = 0; iy < gridN; iy++) {
        var ky = -Math.PI + (2 * Math.PI * (iy + 0.5)) / gridN;
        var dx = Math.sin(kx), dy = Math.sin(ky), dz = mass + Math.cos(kx) + Math.cos(ky);
        var dn = Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-12;
        var w0 = 0.5 * (1.0 - dz / dn);
        if (w0 < minW) minW = w0;
        var rC = Math.round(194 * (1 - w0) + 15 * w0);
        var gC = Math.round(65 * (1 - w0) + 118 * w0);
        var bC = Math.round(12 * (1 - w0) + 110 * w0);
        ctx.fillStyle = 'rgb(' + rC + ',' + gC + ',' + bC + ')';
        ctx.fillRect(rx0 + ix * cell, ry0 + (gridN - 1 - iy) * cell, Math.ceil(cell), Math.ceil(cell));
      }
    }
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(rx0, ry0, side, side);
    ctx.fillStyle = '#0f172a';
    ctx.font = '600 12px Inter, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('B. QWZ |⟨u₋(k)|0⟩|² on Brillouin torus', rx0, ry0 - 8);
    ctx.fillStyle = '#475569';
    ctx.font = '11px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Orange = zero-overlap obstruction', rx0 + side / 2, ry0 + side + 20);

    var chern = (mass > -2 && mass < 0) ? '+1' : ((mass > 0 && mass < 2) ? '-1' : '0');
    renderMetrics([
      { label: 'Equatorial contrast |sin θ|', value: Math.sin(tiltRad).toFixed(3), tone: tiltDeg < 5 ? 'warn' : 'good' },
      { label: 'QWZ Chern number C₁', value: chern },
      { label: 'Min seed weight |⟨u₋|0⟩|²', value: minW.toFixed(4), tone: minW < 0.02 ? 'warn' : 'good' },
      { label: 'Global single-seed status', value: chern === '0' ? 'Trivial (no obstruction)' : 'Topological obstruction (Prop. 7.9)', tone: chern === '0' ? 'good' : 'warn' }
    ]);
  }

  function drawPart4(canvas) {
    var g = setupCanvas(canvas);
    var ctx = g.ctx, w = g.w, h = g.h;
    var pMin = Number(state.s1) / 1000.0;
    var J = Math.max(1, Math.min(20, Math.round(state.s2)));
    var alpha = 0.05;
    setText('fp-s1-val', pMin.toFixed(3));
    setText('fp-s2-val', J + ' audits');

    // Left panel: Single audit budget across p_min
    var x0 = 56, y0 = 34, pw = Math.round(w * 0.39), ph = h - 76;
    drawAxes(ctx, x0, y0, pw, ph, 'Retained mass floor p_min', 'Oracle calls / audit', 'A. Single empty audit at 5% risk');

    var cMax = 1600;
    function px(pm) { return x0 + ((pm - 0.002) / 0.014) * pw; }
    function py(c) { return y0 + ph - Math.min(1, c / cMax) * ph; }

    var Rbase = Math.ceil(Math.log(1 / alpha) / Math.log(4 / 3));
    ctx.strokeStyle = '#c2410c';
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    for (var i = 0; i <= 70; i++) {
      var pm = 0.002 + (0.014 * i) / 70;
      var cl = Math.ceil(Math.log(1 / alpha) / pm);
      if (i === 0) ctx.moveTo(px(pm), py(cl)); else ctx.lineTo(px(pm), py(cl));
    }
    ctx.stroke();

    ctx.strokeStyle = '#0f766e';
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    for (var j = 0; j <= 70; j++) {
      var pm2 = 0.002 + (0.014 * j) / 70;
      var qCap = Rbase * (Math.ceil(1 / Math.sqrt(pm2)) + 2);
      if (j === 0) ctx.moveTo(px(pm2), py(qCap)); else ctx.lineTo(px(pm2), py(qCap));
    }
    ctx.stroke();

    var curCl = Math.ceil(Math.log(1 / alpha) / pMin);
    var curQ = Rbase * (Math.ceil(1 / Math.sqrt(pMin)) + 2);
    ctx.fillStyle = '#c2410c';
    ctx.beginPath();
    ctx.arc(px(pMin), py(curCl), 5, 0, 2 * Math.PI);
    ctx.fill();
    ctx.fillStyle = '#0f766e';
    ctx.beginPath();
    ctx.arc(px(pMin), py(curQ), 5, 0, 2 * Math.PI);
    ctx.fill();

    // Right panel: Cumulative union bound across J mask audits
    var rx0 = Math.round(w * 0.56), ry0 = 34, rpw = Math.round(w * 0.39), rph = h - 76;
    drawAxes(ctx, rx0, ry0, rpw, rph, 'Number of mask audits J', 'Campaign false-stop bound', 'B. Unadjusted reuse vs. α / [j(j+1)]');

    function jx(jv) { return rx0 + ((jv - 1) / 19) * rpw; }
    function jy(pr) { return ry0 + rph - Math.min(1, pr) * rph; }

    ctx.strokeStyle = '#c2410c';
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    for (var k = 1; k <= 20; k++) {
      var unadj = Math.min(1.0, k * alpha);
      if (k === 1) ctx.moveTo(jx(k), jy(unadj)); else ctx.lineTo(jx(k), jy(unadj));
    }
    ctx.stroke();

    ctx.strokeStyle = '#0f766e';
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    for (var m = 1; m <= 20; m++) {
      var tel = alpha * (m / (m + 1));
      if (m === 1) ctx.moveTo(jx(m), jy(tel)); else ctx.lineTo(jx(m), jy(tel));
    }
    ctx.stroke();

    var curUnadj = Math.min(1.0, J * alpha);
    var curTel = alpha * (J / (J + 1));
    ctx.fillStyle = '#c2410c';
    ctx.beginPath();
    ctx.arc(jx(J), jy(curUnadj), 5, 0, 2 * Math.PI);
    ctx.fill();
    ctx.fillStyle = '#0f766e';
    ctx.beginPath();
    ctx.arc(jx(J), jy(curTel), 5, 0, 2 * Math.PI);
    ctx.fill();

    renderMetrics([
      { label: 'Classical single audit', value: curCl + ' draws' },
      { label: 'Full-cap BBHT audit', value: curQ + ' calls (' + (curCl / curQ).toFixed(2) + '× fewer)', tone: 'good' },
      { label: 'Unadjusted J-audit bound', value: (100 * curUnadj).toFixed(1) + '%', tone: 'warn' },
      { label: 'Telescopic α/[j(j+1)] bound', value: (100 * curTel).toFixed(2) + '% (< 5%)', tone: 'good' }
    ]);
  }

  function renderCurrent() {
    var spec = PART_SPECS[state.part] || PART_SPECS.part1;
    setText('fp-eyebrow', spec.eyebrow);
    setText('fp-question', spec.question);
    setText('fp-summary', spec.summary);
    setText('fp-venue', spec.venue);
    setText('fp-s1-label', spec.slider1Label);
    setText('fp-s2-label', spec.slider2Label);

    var canvas = el('fp-atlas-canvas');
    if (!canvas) return;
    if (state.part === 'part1') drawPart1(canvas);
    else if (state.part === 'part2') drawPart2(canvas);
    else if (state.part === 'part3') drawPart3(canvas);
    else drawPart4(canvas);
  }

  function selectPart(partKey) {
    if (!ALLOWED_PARTS.has(partKey)) return;
    var spec = PART_SPECS[partKey];
    state.part = partKey;
    state.s1 = spec.slider1Default;
    state.s2 = spec.slider2Default;

    var s1 = el('fp-s1');
    var s2 = el('fp-s2');
    if (s1) {
      s1.min = String(spec.slider1Min);
      s1.max = String(spec.slider1Max);
      s1.value = String(spec.slider1Default);
    }
    if (s2) {
      s2.min = String(spec.slider2Min);
      s2.max = String(spec.slider2Max);
      s2.value = String(spec.slider2Default);
    }

    var btns = document.querySelectorAll('[data-fp-part]');
    for (var i = 0; i < btns.length; i++) {
      var active = btns[i].getAttribute('data-fp-part') === partKey;
      btns[i].classList.toggle('active', active);
      btns[i].setAttribute('aria-selected', active ? 'true' : 'false');
    }
    renderCurrent();
  }

  function init() {
    var root = el('four-part-atlas');
    if (!root) return;

    var btns = document.querySelectorAll('[data-fp-part]');
    for (var i = 0; i < btns.length; i++) {
      btns[i].addEventListener('click', function (evt) {
        var key = evt.currentTarget.getAttribute('data-fp-part');
        selectPart(key);
      });
    }

    var s1 = el('fp-s1');
    var s2 = el('fp-s2');
    if (s1) {
      s1.addEventListener('input', function () {
        state.s1 = Number(s1.value);
        renderCurrent();
      });
    }
    if (s2) {
      s2.addEventListener('input', function () {
        state.s2 = Number(s2.value);
        renderCurrent();
      });
    }

    // Strictly validate URL hash against hardcoded allow-list before selecting a part
    var rawHash = (window.location.hash || '').replace(/^#/, '');
    if (ALLOWED_PARTS.has(rawHash)) {
      selectPart(rawHash);
    } else {
      selectPart('part1');
    }

    window.addEventListener('resize', renderCurrent);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
