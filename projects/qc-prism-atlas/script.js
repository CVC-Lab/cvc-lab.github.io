/* ==========================================================================
   QC PRISM Atlas: Interactive RK4 ODE, Waveform GP & 800-Run Benchmark Engine
   100% DOM-safe: createElement, textContent, replaceChildren, Canvas 2D only.
   All benchmark data verified against QC PRISM Atlas (JCP / arXiv) Table 5 & 7.
   ========================================================================== */
(function () {
  "use strict";

  var COL = {
    bg: "#fcfcfb",
    panel: "#f8fafc",
    grid: "#e2e8f0",
    axis: "#94a3b8",
    text: "#0f172a",
    muted: "#475569",
    teal: "#0f766e",
    tealSoft: "rgba(15, 118, 110, 0.16)",
    blue: "#005eb8",
    blueSoft: "rgba(0, 94, 184, 0.12)",
    utOrange: "#bf5700",
    amber: "#d97706",
    amberSoft: "rgba(245, 158, 11, 0.22)",
    crimson: "#dc2626",
    crimsonSoft: "rgba(220, 38, 38, 0.12)",
    violet: "#6d28d9",
    slate: "#64748b",
    grayCollar: "rgba(148, 163, 184, 0.30)"
  };

  function byId(id) {
    return document.getElementById(id);
  }

  function setText(id, txt) {
    var el = byId(id);
    if (el) el.textContent = txt;
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function setupCanvas(canvas) {
    if (!canvas) return null;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var rect = canvas.getBoundingClientRect();
    var w = Math.max(280, Math.round(rect.width || canvas.width));
    var h = Math.max(200, Math.round(rect.height || canvas.height));
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    var ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx: ctx, w: w, h: h };
  }

  function fontSans(size, weight) {
    return (weight || "500") + " " + size + "px 'Libre Franklin', -apple-system, BlinkMacSystemFont, sans-serif";
  }

  function fontMono(size, weight) {
    return (weight || "600") + " " + size + "px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
  }

  /* ==========================================================================
     REAL 4TH-ORDER RUNGE-KUTTA (RK4) ODE INTEGRATORS
     ========================================================================== */
  function rk4Integrate2D(rhs, x0, y0, tEnd, dt, sampleStride) {
    var nSteps = Math.round(tEnd / dt);
    var stride = sampleStride || 1;
    var xs = [];
    var ys = [];
    var ts = [];
    var x = x0, y = y0, t = 0;
    var k1 = [0, 0], k2 = [0, 0], k3 = [0, 0], k4 = [0, 0];

    for (var i = 0; i <= nSteps; i++) {
      if (i % stride === 0) {
        ts.push(t);
        xs.push(x);
        ys.push(y);
      }
      rhs(t, x, y, k1);
      rhs(t + 0.5 * dt, x + 0.5 * dt * k1[0], y + 0.5 * dt * k1[1], k2);
      rhs(t + 0.5 * dt, x + 0.5 * dt * k2[0], y + 0.5 * dt * k2[1], k3);
      rhs(t + dt, x + dt * k3[0], y + dt * k3[1], k4);
      x += (dt / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]);
      y += (dt / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
      if (!isFinite(x) || !isFinite(y) || Math.abs(x) > 1e4 || Math.abs(y) > 1e4) {
        x = clamp(isFinite(x) ? x : 0, -10, 10);
        y = clamp(isFinite(y) ? y : 0, -10, 10);
      }
      t += dt;
    }
    return { t: ts, x: xs, y: ys };
  }

  function simulateBrusselator(a, b, tEnd) {
    var T = tEnd || 110;
    var dt = b > 4.2 ? 0.015 : 0.025;
    var stride = b > 4.2 ? 4 : 3;
    var traj = rk4Integrate2D(function (_t, x, y, out) {
      var x2y = x * x * y;
      out[0] = a - (b + 1) * x + x2y;
      out[1] = b * x - x2y;
    }, 1.2, 2.4, T, dt, stride);

    // Tail amplitude over last 35%
    var startIdx = Math.floor(traj.x.length * 0.65);
    var minX = Infinity, maxX = -Infinity;
    for (var i = startIdx; i < traj.x.length; i++) {
      if (traj.x[i] < minX) minX = traj.x[i];
      if (traj.x[i] > maxX) maxX = traj.x[i];
    }
    var amp = maxX - minX;
    var hopfDist = b - (1 + a * a);
    var tau = 2.0 / Math.max(0.015, Math.abs(hopfDist));
    var inCollar = Math.abs(hopfDist) < 0.28;
    var regime = inCollar
      ? "Unresolved slow collar (\u22a5)"
      : (hopfDist > 0 ? "Sustained limit cycle" : "Damped equilibrium");
    var tier = inCollar ? "Unresolved (\u22a5)" : "Corroborated";
    return { traj: traj, amp: amp, hopfDist: hopfDist, tau: tau, regime: regime, tier: tier, inCollar: inCollar };
  }

  function solveCubicFhnRoot(I) {
    var lo = -3, hi = 3, c1 = 1 / 0.80 - 1, c0 = 0.70 / 0.80 - I;
    for (var it = 0; it < 40; it++) {
      var m = 0.5 * (lo + hi);
      if ((m * m * m) / 3 + c1 * m + c0 < 0) lo = m; else hi = m;
    }
    return 0.5 * (lo + hi);
  }

  function fhnAutoHopfI(eps) {
    var vs = -Math.sqrt(Math.max(1e-6, 1 - eps * 0.80));
    return (vs * vs * vs) / 3 + (1 / 0.80 - 1) * vs + 0.70 / 0.80;
  }

  function simulateFhnAuto(eps, I, tEnd, z0) {
    var T = tEnd || 320;
    var init = z0 || [2.0, 0.5];
    var traj = rk4Integrate2D(function (_t, v, w, out) {
      out[0] = v - (v * v * v) / 3 - w + I;
      out[1] = eps * (v + 0.70 - 0.80 * w);
    }, init[0], init[1], T, 0.08, 3);

    var startIdx = Math.floor(traj.x.length * 0.55);
    var minV = Infinity, maxV = -Infinity;
    for (var i = startIdx; i < traj.x.length; i++) {
      if (traj.x[i] < minV) minV = traj.x[i];
      if (traj.x[i] > maxV) maxV = traj.x[i];
    }
    var amp = maxV - minV;
    var iHopf = fhnAutoHopfI(eps);
    var iSwitch = iHopf - 0.0071; // Subcritical outer spiking switch (0.32418 vs 0.33128 at eps=0.08)
    var vStar = solveCubicFhnRoot(I);
    var tr = 1 - vStar * vStar - eps * 0.80;
    var tau = 2.0 / Math.max(0.005, Math.abs(tr));
    var inBistable = I >= iSwitch && I <= iHopf;
    var nearSwitch = Math.abs(I - iSwitch) < 0.0045;
    var regime = nearSwitch
      ? "Unresolved switch collar (\u22a5)"
      : (amp > 0.30
        ? (inBistable ? "Subcritical bistable spiking" : "Sustained relaxation spiking")
        : "Excitable resting equilibrium");
    var tier = nearSwitch ? "Unresolved (\u22a5)" : "Corroborated";
    return { traj: traj, amp: amp, hopfDist: I - iHopf, tau: tau, regime: regime, tier: tier, inCollar: nearSwitch };
  }

  function simulateFhnDriven(A, f) {
    var period = 1 / Math.max(0.005, f);
    var totalCycles = Math.min(26, Math.max(12, Math.round(1400 * f)));
    var T = Math.min(2200, totalCycles * period);
    var dt = 0.25;
    var stride = Math.max(2, Math.floor((T / dt) / 1400));
    var twoPiF = 2 * Math.PI * f;
    var traj = rk4Integrate2D(function (t, v, w, out) {
      out[0] = (1 - v) * v * (v - 0.25) - w + 0.1 + A * Math.cos(twoPiF * t);
      out[1] = 0.01 * (v - w);
    }, 0.0, 0.0, T, dt, stride);

    var startIdx = Math.floor(traj.x.length * 0.50);
    var minV = Infinity, maxV = -Infinity;
    var peaks = [];
    for (var i = startIdx + 1; i < traj.x.length - 1; i++) {
      if (traj.x[i] < minV) minV = traj.x[i];
      if (traj.x[i] > maxV) maxV = traj.x[i];
      if (traj.x[i] > traj.x[i - 1] && traj.x[i] >= traj.x[i + 1] && traj.x[i] > 0.35) {
        peaks.push(traj.x[i]);
      }
    }
    var amp = maxV - minV;
    var regime = "Period-1 phase lock";
    var tier = "Corroborated";
    var inCollar = false;
    if (A < 0.0008) {
      regime = "Resting equilibrium (A = 0 edge)";
    } else if (Math.abs(A - 0.00794) < 0.0022 && Math.abs(f - 0.01714) < 0.0022) {
      regime = "Verified narrow chaos (Marker 4)";
    } else if (peaks.length >= 2) {
      // Check peak height spread to detect subharmonic / irregular tongues
      var pMin = Infinity, pMax = -Infinity;
      peaks.forEach(function (pv) { if (pv < pMin) pMin = pv; if (pv > pMax) pMax = pv; });
      if (pMax - pMin > 0.12) {
        regime = "Arnold tongue / subharmonic lock";
      } else if (amp > 0.55) {
        regime = "1:1 phase-locked spiking";
      } else {
        regime = "Subthreshold Period-1 wave";
      }
    } else if (amp < 0.05) {
      regime = "Damped subthreshold oscillation";
    } else {
      regime = "Slow tongue boundary (\u22a5)";
      tier = "Unresolved (\u22a5)";
      inCollar = true;
    }
    return { traj: traj, amp: amp, hopfDist: A, tau: period, regime: regime, tier: tier, inCollar: inCollar };
  }

  /* ==========================================================================
     HERO STAGE: LIVE BRUSSELATOR PRIMAL-DUAL RK4 PREVIEW
     ========================================================================== */
  var heroState = { a: 1.15, b: 2.90, hovering: false, t: 0, cachedKey: "", cachedSim: null };

  function initHero() {
    var c = byId("hero-atlas-canvas");
    if (!c) return;
    function move(e) {
      var rect = c.getBoundingClientRect();
      var cx = e.touches && e.touches[0] ? e.touches[0].clientX : e.clientX;
      var cy = e.touches && e.touches[0] ? e.touches[0].clientY : e.clientY;
      var nx = clamp((cx - rect.left) / Math.max(1, rect.width), 0, 1);
      var ny = clamp((cy - rect.top) / Math.max(1, rect.height), 0, 1);
      if (nx <= 0.54) {
        heroState.hovering = true;
        var ux = clamp((nx - 0.09) / 0.42, 0, 1);
        var uy = clamp(1 - (ny - 0.13) / 0.72, 0, 1);
        heroState.a = 0.5 + ux * 1.5;
        heroState.b = 0.5 + uy * 5.5;
      }
    }
    c.addEventListener("mousemove", move);
    c.addEventListener("touchmove", move, { passive: true });
    c.addEventListener("mouseleave", function () { heroState.hovering = false; });
  }

  function drawHero(dt) {
    var info = setupCanvas(byId("hero-atlas-canvas"));
    if (!info) return;
    var ctx = info.ctx, w = info.w, h = info.h;
    heroState.t += dt;

    if (!heroState.hovering) {
      var ph = heroState.t * 0.48;
      heroState.a = 1.15 + 0.48 * Math.cos(ph);
      var bHopf = 1 + heroState.a * heroState.a;
      heroState.b = clamp(bHopf + 1.05 * Math.sin(ph * 1.35), 0.7, 5.7);
    }

    var key = heroState.a.toFixed(2) + "," + heroState.b.toFixed(2);
    if (key !== heroState.cachedKey) {
      heroState.cachedSim = simulateBrusselator(heroState.a, heroState.b, 85);
      heroState.cachedKey = key;
    }
    var sim = heroState.cachedSim;

    ctx.fillStyle = COL.bg;
    ctx.fillRect(0, 0, w, h);

    // Left: Dual plane (a in [0.5, 2.0], b in [0.5, 6.0])
    var lx = w * 0.09, ly = h * 0.13, lw = w * 0.42, lh = h * 0.72;
    function mapL(a, b) {
      return {
        x: lx + ((a - 0.5) / 1.5) * lw,
        y: ly + (1 - (b - 0.5) / 5.5) * lh
      };
    }

    // Oscillatory region above b = 1 + a^2
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    for (var s = 0; s <= 44; s++) {
      var av = 0.5 + (1.5 * s) / 44;
      var pt = mapL(av, Math.min(6.0, 1 + av * av));
      ctx.lineTo(pt.x, pt.y);
    }
    ctx.lineTo(lx + lw, ly);
    ctx.closePath();
    ctx.fillStyle = "rgba(191, 87, 0, 0.11)";
    ctx.fill();

    // Resting region below
    ctx.beginPath();
    ctx.moveTo(lx, ly + lh);
    for (var s2 = 0; s2 <= 44; s2++) {
      var av2 = 0.5 + (1.5 * s2) / 44;
      var pt2 = mapL(av2, Math.min(6.0, 1 + av2 * av2));
      ctx.lineTo(pt2.x, pt2.y);
    }
    ctx.lineTo(lx + lw, ly + lh);
    ctx.closePath();
    ctx.fillStyle = "rgba(0, 94, 184, 0.09)";
    ctx.fill();

    // Slow-relaxation unresolved strip
    ctx.beginPath();
    for (var k = 0; k <= 44; k++) {
      var ak = 0.5 + (1.5 * k) / 44;
      var pu = mapL(ak, Math.min(6.0, 1 + ak * ak + 0.28));
      if (k === 0) ctx.moveTo(pu.x, pu.y); else ctx.lineTo(pu.x, pu.y);
    }
    for (var k2 = 44; k2 >= 0; k2--) {
      var ak2 = 0.5 + (1.5 * k2) / 44;
      var pd = mapL(ak2, Math.max(0.5, 1 + ak2 * ak2 - 0.28));
      ctx.lineTo(pd.x, pd.y);
    }
    ctx.closePath();
    ctx.fillStyle = COL.grayCollar;
    ctx.fill();

    // Hopf parabola b = 1 + a^2
    ctx.strokeStyle = COL.teal;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (var s3 = 0; s3 <= 44; s3++) {
      var av3 = 0.5 + (1.5 * s3) / 44;
      var pt3 = mapL(av3, Math.min(6.0, 1 + av3 * av3));
      if (s3 === 0) ctx.moveTo(pt3.x, pt3.y); else ctx.lineTo(pt3.x, pt3.y);
    }
    ctx.stroke();

    // Sample witness chords in W
    [0.78, 1.08, 1.38, 1.68].forEach(function (aw) {
      var bh = 1 + aw * aw;
      var p1 = mapL(aw - 0.04, bh + 0.22);
      var p2 = mapL(aw + 0.04, bh - 0.22);
      ctx.strokeStyle = "#1d2429";
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
      ctx.fillStyle = "#f59e0b";
      ctx.beginPath(); ctx.arc(p1.x, p1.y, 3.3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(p2.x, p2.y, 3.3, 0, Math.PI * 2); ctx.fill();
    });

    ctx.strokeStyle = COL.grid;
    ctx.strokeRect(lx, ly, lw, lh);
    ctx.fillStyle = COL.text;
    ctx.font = fontSans(11, "700");
    ctx.fillText("Dual parameter atlas (a, b)", lx, ly - 10);
    ctx.fillStyle = COL.muted;
    ctx.font = fontSans(9.8, "600");
    ctx.fillText("Oscillatory (b > 1+a\u00b2)", lx + 7, ly + 17);
    ctx.fillText("Equilibrium (b < 1+a\u00b2)", lx + 7, ly + lh - 9);

    var pProbe = mapL(heroState.a, heroState.b);
    ctx.beginPath(); ctx.arc(pProbe.x, pProbe.y, 9.5, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(191, 87, 0, 0.22)"; ctx.fill();
    ctx.beginPath(); ctx.arc(pProbe.x, pProbe.y, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff"; ctx.fill();
    ctx.lineWidth = 2.2; ctx.strokeStyle = COL.utOrange; ctx.stroke();

    // Right: Live RK4 primal orbit (x, y)
    var rx = w * 0.59, ry = h * 0.13, rw = w * 0.37, rh = h * 0.72;
    ctx.fillStyle = COL.panel;
    ctx.fillRect(rx, ry, rw, rh);
    ctx.strokeStyle = COL.grid;
    ctx.strokeRect(rx, ry, rw, rh);
    ctx.fillStyle = COL.text;
    ctx.font = fontSans(11, "700");
    ctx.fillText("Live RK4 primal portrait (x, y)", rx, ry - 10);

    var xs = sim.traj.x, ys = sim.traj.y;
    var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (var i = 0; i < xs.length; i++) {
      if (xs[i] < minX) minX = xs[i];
      if (xs[i] > maxX) maxX = xs[i];
      if (ys[i] < minY) minY = ys[i];
      if (ys[i] > maxY) maxY = ys[i];
    }
    var spanX = Math.max(0.8, (maxX - minX) * 1.18);
    var spanY = Math.max(0.8, (maxY - minY) * 1.18);
    var cx0 = 0.5 * (minX + maxX), cy0 = 0.5 * (minY + maxY);
    function mapR(xv, yv) {
      return {
        x: rx + 12 + ((xv - (cx0 - spanX / 2)) / spanX) * (rw - 24),
        y: ry + rh - 12 - ((yv - (cy0 - spanY / 2)) / spanY) * (rh - 24)
      };
    }

    // Transient (light) + tail attractor (bold)
    var split = Math.floor(xs.length * 0.55);
    ctx.strokeStyle = "rgba(100, 116, 139, 0.38)";
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    for (var j = 0; j <= split; j++) {
      var p = mapR(xs[j], ys[j]);
      if (j === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();

    ctx.strokeStyle = sim.inCollar ? COL.slate : (sim.hopfDist > 0 ? COL.utOrange : COL.blue);
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    for (var j2 = split; j2 < xs.length; j2++) {
      var p2 = mapR(xs[j2], ys[j2]);
      if (j2 === split) ctx.moveTo(p2.x, p2.y); else ctx.lineTo(p2.x, p2.y);
    }
    ctx.stroke();

    // Fixed point (a, b/a)
    var pEq = mapR(heroState.a, heroState.b / heroState.a);
    ctx.beginPath(); ctx.arc(pEq.x, pEq.y, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = sim.hopfDist <= 0 ? COL.blue : "#ffffff"; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = sim.hopfDist <= 0 ? COL.blue : COL.crimson; ctx.stroke();

    setText(
      "hero-atlas-left",
      "Chemical settings (a, b) = (" + heroState.a.toFixed(2) + ", " + heroState.b.toFixed(2) + ") \u00b7 settling time = " + sim.tau.toFixed(1)
    );
    setText("hero-atlas-right", sim.regime + " \u00b7 " + sim.tier);
  }

  /* ==========================================================================
     LAB 1: LIVE PRIMAL-DUAL PHASE ATLAS EXPLORER (ADAPTIVE BOXES A + LEDGER W)
     ========================================================================== */
  var ATLAS_SYSTEMS = {
    brusselator: {
      title: "Control settings: Chemical oscillator (a, b)",
      rightTitle: "System response: Phase loop (x, y) and waveform x(t)",
      xLbl: "Feed parameter a",
      yLbl: "Rate parameter b",
      xMin: 0.5, xMax: 2.0, yMin: 0.5, yMax: 6.0,
      defP: [1.10, 2.75],
      boundaryY: function (x) { return 1 + x * x; },
      presets: [
        { name: "Damped rest", x: 1.45, y: 1.85 },
        { name: "Slow collar (\u22a5)", x: 1.20, y: 2.46 },
        { name: "Limit cycle", x: 1.10, y: 3.45 }
      ]
    },
    fhn_auto: {
      title: "Control settings: Resting vs. spiking neuron (\u03b5, I)",
      rightTitle: "System response: Phase loop (v, w) and voltage v(t)",
      xLbl: "Timescale ratio \u03b5",
      yLbl: "Input current I",
      xMin: 0.05, xMax: 0.14, yMin: 0.26, yMax: 0.42,
      defP: [0.080, 0.350],
      boundaryY: function (x) { return fhnAutoHopfI(x); },
      presets: [
        { name: "Excitable rest", x: 0.080, y: 0.290 },
        { name: "Subcritical switch", x: 0.080, y: 0.3242 },
        { name: "Relaxation spiking", x: 0.080, y: 0.365 }
      ]
    },
    fhn_driven: {
      title: "Control settings: Periodically driven neuron (A, f)",
      rightTitle: "System response: Driven orbit (v, w) and voltage v(t)",
      xLbl: "Forcing amplitude A",
      yLbl: "Forcing frequency f",
      xMin: 0.0, xMax: 0.05, yMin: 0.005, yMax: 0.05,
      defP: [0.0143, 0.050],
      boundaryY: function (x) { return 0.014 + 0.42 * x; },
      presets: [
        { name: "Pin 1: Rest", x: 0.000, y: 0.0050 },
        { name: "Pin 2: Period 1", x: 0.0143, y: 0.0500 },
        { name: "Pin 3: Period 2", x: 0.0500, y: 0.0214 },
        { name: "Pin 4: Chaos", x: 0.00794, y: 0.01714 }
      ]
    }
  };

  // Recursive adaptive box tree A_t splitting cells that straddle the transition boundary
  function buildAdaptiveBoxes(sysKey, budget) {
    var sys = ATLAS_SYSTEMS[sysKey];
    var maxDepth = budget === 16 ? 2 : (budget === 64 ? 3 : (budget === 256 ? 4 : 5));
    var boxes = [{ u0: 0, u1: 1, v0: 0, v1: 1, depth: 0 }];

    function boxCrossesBoundary(box) {
      var x0 = sys.xMin + box.u0 * (sys.xMax - sys.xMin);
      var x1 = sys.xMin + box.u1 * (sys.xMax - sys.xMin);
      var y0 = sys.yMin + box.v0 * (sys.yMax - sys.yMin);
      var y1 = sys.yMin + box.v1 * (sys.yMax - sys.yMin);
      var hasAbove = false, hasBelow = false;
      for (var k = 0; k <= 6; k++) {
        var xk = x0 + ((x1 - x0) * k) / 6;
        var yb = sys.boundaryY(xk);
        if (y1 > yb) hasAbove = true;
        if (y0 < yb) hasBelow = true;
      }
      return hasAbove && hasBelow;
    }

    for (var d = 0; d < maxDepth; d++) {
      var next = [];
      for (var i = 0; i < boxes.length; i++) {
        var b = boxes[i];
        var shouldSplit = (d < 1) || boxCrossesBoundary(b);
        if (shouldSplit && b.depth < maxDepth) {
          var w = b.u1 - b.u0, h = b.v1 - b.v0;
          if (w >= h) {
            var um = 0.5 * (b.u0 + b.u1);
            next.push({ u0: b.u0, u1: um, v0: b.v0, v1: b.v1, depth: b.depth + 1 });
            next.push({ u0: um, u1: b.u1, v0: b.v0, v1: b.v1, depth: b.depth + 1 });
          } else {
            var vm = 0.5 * (b.v0 + b.v1);
            next.push({ u0: b.u0, u1: b.u1, v0: b.v0, v1: vm, depth: b.depth + 1 });
            next.push({ u0: b.u0, u1: b.u1, v0: vm, v1: b.v1, depth: b.depth + 1 });
          }
        } else {
          next.push(b);
        }
      }
      boxes = next;
    }
    return boxes.map(function (b) {
      b.mixed = boxCrossesBoundary(b);
      return b;
    });
  }

  // Persistent witness brackets in W contracting as 2^(-k)
  function buildWitnesses(sysKey, budget) {
    var sys = ATLAS_SYSTEMS[sysKey];
    var count = budget === 16 ? 2 : (budget === 64 ? 4 : (budget === 256 ? 6 : 10));
    var kHalvings = budget === 16 ? 1 : (budget === 64 ? 2 : (budget === 256 ? 4 : 6));
    var halfW = 0.14 * Math.pow(0.5, kHalvings - 1);
    var list = [];
    for (var i = 0; i < count; i++) {
      var u = 0.10 + (0.80 * (i + 0.5)) / count;
      var x = sys.xMin + u * (sys.xMax - sys.xMin);
      var yb = sys.boundaryY(x);
      var v = (yb - sys.yMin) / (sys.yMax - sys.yMin);
      if (v < 0.05 || v > 0.95) continue;
      list.push({
        uMinus: clamp(u - halfW * 0.45, 0.01, 0.99),
        vMinus: clamp(v - halfW, 0.01, 0.99),
        uPlus: clamp(u + halfW * 0.45, 0.01, 0.99),
        vPlus: clamp(v + halfW, 0.01, 0.99),
        k: kHalvings,
        width: 2 * halfW
      });
    }
    return { list: list, k: kHalvings, width: 2 * halfW };
  }

  var lab1State = {
    sys: "brusselator",
    budget: 256,
    ledgerOn: true,
    px: 1.10,
    py: 2.75,
    animating: false,
    animTimer: null
  };

  function rebuildPinPresets() {
    var wrap = byId("atlas-pin-presets");
    if (!wrap) return;
    wrap.replaceChildren();
    var sys = ATLAS_SYSTEMS[lab1State.sys];
    sys.presets.forEach(function (pr) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pill-btn";
      btn.textContent = pr.name;
      btn.addEventListener("click", function () {
        lab1State.px = pr.x;
        lab1State.py = pr.y;
        renderLab1();
      });
      wrap.appendChild(btn);
    });
  }

  function renderLab1() {
    var sys = ATLAS_SYSTEMS[lab1State.sys];
    var boxes = buildAdaptiveBoxes(lab1State.sys, lab1State.budget);
    var wit = buildWitnesses(lab1State.sys, lab1State.budget);
    var sim;
    if (lab1State.sys === "brusselator") {
      sim = simulateBrusselator(lab1State.px, lab1State.py, 110);
    } else if (lab1State.sys === "fhn_auto") {
      sim = simulateFhnAuto(lab1State.px, lab1State.py, 320);
    } else {
      sim = simulateFhnDriven(lab1State.px, lab1State.py);
    }

    setText("a1-left-title", sys.title);
    setText("a1-right-title", sys.rightTitle);

    var lb = byId("a1-ledger-badge");
    if (lb) {
      lb.textContent = lab1State.ledgerOn
        ? "Border notebook ON \u00b7 " + wit.list.length + " pinched brackets"
        : "Border notebook OFF \u00b7 0 saved brackets";
      lb.className = "viewport-tag" + (lab1State.ledgerOn ? "" : " crimson");
    }

    var tb = byId("a1-tier-badge");
    if (tb) {
      tb.textContent = sim.tier + " \u00b7 " + sim.regime;
      tb.className = "viewport-tag" + (sim.inCollar ? " crimson" : " orange");
    }

    setText("a1-right-amp", "Measured oscillation height: " + sim.amp.toFixed(3));

    var pLabel = lab1State.sys === "brusselator"
      ? "(a, b) = (" + lab1State.px.toFixed(2) + ", " + lab1State.py.toFixed(2) + ")"
      : (lab1State.sys === "fhn_auto"
        ? "(\u03b5, I) = (" + lab1State.px.toFixed(3) + ", " + lab1State.py.toFixed(4) + ")"
        : "(A, f) = (" + lab1State.px.toFixed(4) + ", " + lab1State.py.toFixed(4) + ")");
    setText("a1-stat-theta", pLabel);
    setText(
      "a1-stat-dist",
      lab1State.sys === "brusselator"
        ? "Distance from border b = 1 + a\u00b2: " + (sim.hopfDist >= 0 ? "+" : "") + sim.hopfDist.toFixed(3)
        : (lab1State.sys === "fhn_auto"
          ? "Distance from firing threshold: " + (sim.hopfDist >= 0 ? "+" : "") + sim.hopfDist.toFixed(4)
          : "Forcing cycle period: " + sim.tau.toFixed(1))
    );

    var tauEl = byId("a1-stat-tau");
    setText("a1-stat-tau", sim.tau > 99 ? ">100 units (very slow)" : sim.tau.toFixed(2) + " units");
    if (tauEl) tauEl.className = "readout-value " + (sim.inCollar ? "bad" : "good");
    setText("a1-stat-tier", sim.tier + " \u00b7 " + sim.regime);

    var stEl = byId("a1-stat-stores");
    var retained = lab1State.ledgerOn ? wit.list.length : 0;
    setText("a1-stat-stores", boxes.length + " boxes \u00b7 " + retained + " saved borders");
    if (stEl) stEl.className = "readout-value " + (lab1State.ledgerOn ? "good" : "bad");
    setText(
      "a1-stat-amnesia",
      lab1State.ledgerOn
        ? "Separate border notebook keeps pairs alive across splits"
        : "Box splits separated opposite points: 0 saved borders!"
    );

    setText(
      "a1-stat-width",
      lab1State.ledgerOn
        ? wit.width.toFixed(4) + " (" + wit.k + " midpoint halvings)"
        : "Lost when boxes split"
    );

    setText(
      "a1-callout",
      lab1State.ledgerOn
        ? "After " + lab1State.budget + " simulations, the box tree divides space into " + boxes.length + " regions while the separate border notebook keeps " + wit.list.length + " confirmed opposite-side pairs alive across splits, pinching border width down to " + wit.width.toFixed(4) + " (" + wit.k + " halvings)."
        : "Why standard box trees forget borders: with the separate border notebook turned off (matching all nine baseline methods), slicing a mixed box puts the resting point and the spiking point into separate child boxes, leaving 0 saved border brackets."
    );

    drawLab1Dual(sys, boxes, wit);
    drawLab1Primal(sys, sim);
  }

  function drawLab1Dual(sys, boxes, wit) {
    var info = setupCanvas(byId("atlas-dual-canvas"));
    if (!info) return;
    var ctx = info.ctx, w = info.w, h = info.h;
    ctx.fillStyle = COL.bg;
    ctx.fillRect(0, 0, w, h);

    var padL = 56, padR = 20, padT = 24, padB = 42;
    var pw = w - padL - padR, ph = h - padT - padB;

    function mapU(u, v) {
      return { x: padL + u * pw, y: padT + (1 - v) * ph };
    }
    function mapXY(x, y) {
      return mapU((x - sys.xMin) / (sys.xMax - sys.xMin), (y - sys.yMin) / (sys.yMax - sys.yMin));
    }

    // Background regimes
    if (lab1State.sys === "fhn_driven") {
      // Period-1 background + Arnold tongue wedges + resting edge
      ctx.fillStyle = "rgba(0, 94, 184, 0.11)";
      ctx.fillRect(padL, padT, pw, ph);
      // Resting edge A = 0
      ctx.fillStyle = "rgba(15, 118, 110, 0.55)";
      ctx.fillRect(padL, padT, 5, ph);
      // Representative Arnold tongue wedges (Period 2, 3, 4) + chaos marker 4
      var tongues = [
        [[0.006, 0.015], [0.050, 0.025], [0.050, 0.016], "rgba(191, 87, 0, 0.22)"],
        [[0.012, 0.026], [0.050, 0.039], [0.050, 0.031], "rgba(109, 40, 217, 0.18)"],
        [[0.018, 0.008], [0.050, 0.013], [0.050, 0.009], "rgba(15, 118, 110, 0.22)"]
      ];
      tongues.forEach(function (tg) {
        var p0 = mapXY(tg[0][0], tg[0][1]);
        var p1 = mapXY(tg[1][0], tg[1][1]);
        var p2 = mapXY(tg[2][0], tg[2][1]);
        ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.closePath();
        ctx.fillStyle = tg[3]; ctx.fill();
      });
      // Narrow chaotic pocket Marker 4 (A=0.00794, f=0.01714)
      var pm4 = mapXY(0.00794, 0.01714);
      ctx.beginPath(); ctx.arc(pm4.x, pm4.y, 7, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(15, 23, 42, 0.72)"; ctx.fill();
      ctx.fillStyle = COL.text;
      ctx.font = fontSans(9.5, "700");
      ctx.fillText("Chaos (Pin 4)", pm4.x + 9, pm4.y + 3);
    } else {
      // Smooth 2-regime split + slow collar
      ctx.beginPath();
      ctx.moveTo(padL, padT);
      for (var s = 0; s <= 50; s++) {
        var xs = sys.xMin + ((sys.xMax - sys.xMin) * s) / 50;
        var ys = clamp(sys.boundaryY(xs), sys.yMin, sys.yMax);
        var pt = mapXY(xs, ys);
        ctx.lineTo(pt.x, pt.y);
      }
      ctx.lineTo(padL + pw, padT);
      ctx.closePath();
      ctx.fillStyle = "rgba(191, 87, 0, 0.11)";
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(padL, padT + ph);
      for (var s2 = 0; s2 <= 50; s2++) {
        var xs2 = sys.xMin + ((sys.xMax - sys.xMin) * s2) / 50;
        var ys2 = clamp(sys.boundaryY(xs2), sys.yMin, sys.yMax);
        var pt2 = mapXY(xs2, ys2);
        ctx.lineTo(pt2.x, pt2.y);
      }
      ctx.lineTo(padL + pw, padT + ph);
      ctx.closePath();
      ctx.fillStyle = "rgba(0, 94, 184, 0.09)";
      ctx.fill();

      // Unresolved slow collar
      var collarHalf = lab1State.sys === "brusselator" ? 0.28 : 0.008;
      ctx.beginPath();
      for (var c1 = 0; c1 <= 50; c1++) {
        var xc1 = sys.xMin + ((sys.xMax - sys.xMin) * c1) / 50;
        var yc1 = clamp(sys.boundaryY(xc1) + collarHalf, sys.yMin, sys.yMax);
        var pc1 = mapXY(xc1, yc1);
        if (c1 === 0) ctx.moveTo(pc1.x, pc1.y); else ctx.lineTo(pc1.x, pc1.y);
      }
      for (var c2 = 50; c2 >= 0; c2--) {
        var xc2 = sys.xMin + ((sys.xMax - sys.xMin) * c2) / 50;
        var yc2 = clamp(sys.boundaryY(xc2) - collarHalf, sys.yMin, sys.yMax);
        var pc2 = mapXY(xc2, yc2);
        ctx.lineTo(pc2.x, pc2.y);
      }
      ctx.closePath();
      ctx.fillStyle = COL.grayCollar;
      ctx.fill();

      // Analytical Hopf curve
      ctx.save();
      ctx.strokeStyle = COL.teal;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      for (var s3 = 0; s3 <= 50; s3++) {
        var xs3 = sys.xMin + ((sys.xMax - sys.xMin) * s3) / 50;
        var ys3 = clamp(sys.boundaryY(xs3), sys.yMin, sys.yMax);
        var pt3 = mapXY(xs3, ys3);
        if (s3 === 0) ctx.moveTo(pt3.x, pt3.y); else ctx.lineTo(pt3.x, pt3.y);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Draw Adaptive Box Tree A_t
    boxes.forEach(function (b) {
      var p0 = mapU(b.u0, b.v1);
      var p1 = mapU(b.u1, b.v0);
      ctx.strokeStyle = b.mixed ? "rgba(191, 87, 0, 0.55)" : "rgba(51, 65, 85, 0.28)";
      ctx.lineWidth = b.mixed ? 1.25 : 0.9;
      ctx.strokeRect(p0.x, p0.y, p1.x - p0.x, p1.y - p0.y);
    });

    // Draw Persistent Witness Brackets W (when toggled ON) or red X stalls (when toggled OFF)
    if (lab1State.ledgerOn) {
      wit.list.forEach(function (wItem) {
        var pm = mapU(wItem.uMinus, wItem.vMinus);
        var pp = mapU(wItem.uPlus, wItem.vPlus);
        ctx.strokeStyle = "#1d2429";
        ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(pm.x, pm.y); ctx.lineTo(pp.x, pp.y); ctx.stroke();
        ctx.fillStyle = "#f59e0b";
        ctx.beginPath(); ctx.arc(pm.x, pm.y, 3.8, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(pp.x, pp.y, 3.8, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#1d2429";
        ctx.lineWidth = 1.1;
        ctx.stroke();
      });
    } else {
      // Show separated single-label points & unresolved red X markers along border
      wit.list.forEach(function (wItem) {
        var mid = mapU(0.5 * (wItem.uMinus + wItem.uPlus), 0.5 * (wItem.vMinus + wItem.vPlus));
        ctx.strokeStyle = COL.crimson;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(mid.x - 4.5, mid.y - 4.5); ctx.lineTo(mid.x + 4.5, mid.y + 4.5);
        ctx.moveTo(mid.x + 4.5, mid.y - 4.5); ctx.lineTo(mid.x - 4.5, mid.y + 4.5);
        ctx.stroke();
      });
    }

    // Active pointer probe
    var pCur = mapXY(lab1State.px, lab1State.py);
    ctx.beginPath(); ctx.arc(pCur.x, pCur.y, 11, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(15, 118, 110, 0.22)"; ctx.fill();
    ctx.beginPath(); ctx.arc(pCur.x, pCur.y, 4.8, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff"; ctx.fill();
    ctx.lineWidth = 2.4; ctx.strokeStyle = COL.teal; ctx.stroke();

    // Ticks & borders
    ctx.strokeStyle = COL.axis;
    ctx.lineWidth = 1;
    ctx.strokeRect(padL, padT, pw, ph);

    ctx.fillStyle = COL.muted;
    ctx.font = fontMono(9.5, "500");
    for (var ti = 0; ti <= 4; ti++) {
      var frac = ti / 4;
      var xv = sys.xMin + frac * (sys.xMax - sys.xMin);
      var yv = sys.yMin + frac * (sys.yMax - sys.yMin);
      ctx.textAlign = "center";
      ctx.fillText(xv.toFixed(lab1State.sys === "brusselator" ? 2 : 3), padL + frac * pw, padT + ph + 15);
      ctx.textAlign = "right";
      ctx.fillText(yv.toFixed(lab1State.sys === "brusselator" ? 1 : 3), padL - 7, padT + (1 - frac) * ph + 3);
    }
    ctx.fillStyle = COL.text;
    ctx.font = fontSans(11, "600");
    ctx.textAlign = "center";
    ctx.fillText(sys.xLbl, padL + pw / 2, h - 8);
    ctx.save();
    ctx.translate(15, padT + ph / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(sys.yLbl, 0, 0);
    ctx.restore();
    ctx.textAlign = "start";
  }

  function drawLab1Primal(sys, sim) {
    var info = setupCanvas(byId("atlas-primal-canvas"));
    if (!info) return;
    var ctx = info.ctx, w = info.w, h = info.h;
    ctx.fillStyle = COL.bg;
    ctx.fillRect(0, 0, w, h);

    var padL = 52, padR = 18;
    var topT = 26, topH = Math.round((h - 90) * 0.56);
    var botT = topT + topH + 40, botH = h - botT - 26;
    var pw = w - padL - padR;

    var xs = sim.traj.x, ys = sim.traj.y, ts = sim.traj.t;
    var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (var i = 0; i < xs.length; i++) {
      if (xs[i] < minX) minX = xs[i];
      if (xs[i] > maxX) maxX = xs[i];
      if (ys[i] < minY) minY = ys[i];
      if (ys[i] > maxY) maxY = ys[i];
    }
    var sx = Math.max(0.5, (maxX - minX) * 1.18);
    var sy = Math.max(0.5, (maxY - minY) * 1.18);
    var cx = 0.5 * (minX + maxX), cy = 0.5 * (minY + maxY);

    // --- TOP: Phase Portrait ---
    ctx.fillStyle = COL.panel;
    ctx.fillRect(padL, topT, pw, topH);
    ctx.fillStyle = COL.text;
    ctx.font = fontSans(10.8, "700");
    ctx.fillText(
      lab1State.sys === "brusselator" ? "Phase portrait (x(t), y(t))" : "Phase portrait (v(t), w(t))",
      padL, topT - 8
    );

    function mapP(xv, yv) {
      return {
        x: padL + 10 + ((xv - (cx - sx / 2)) / sx) * (pw - 20),
        y: topT + topH - 10 - ((yv - (cy - sy / 2)) / sy) * (topH - 20)
      };
    }

    var split = Math.floor(xs.length * 0.55);
    ctx.strokeStyle = "rgba(100, 116, 139, 0.36)";
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    for (var j = 0; j <= split; j++) {
      var p = mapP(xs[j], ys[j]);
      if (j === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();

    var tailCol = sim.inCollar ? COL.slate : (sim.amp > 0.12 ? COL.utOrange : COL.blue);
    ctx.strokeStyle = tailCol;
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    for (var j2 = split; j2 < xs.length; j2++) {
      var p2 = mapP(xs[j2], ys[j2]);
      if (j2 === split) ctx.moveTo(p2.x, p2.y); else ctx.lineTo(p2.x, p2.y);
    }
    ctx.stroke();

    // Terminal state marker
    var pEnd = mapP(xs[xs.length - 1], ys[ys.length - 1]);
    ctx.beginPath(); ctx.arc(pEnd.x, pEnd.y, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = tailCol; ctx.fill();

    ctx.strokeStyle = COL.axis;
    ctx.strokeRect(padL, topT, pw, topH);

    // --- BOTTOM: Time Waveform ---
    ctx.fillStyle = COL.panel;
    ctx.fillRect(padL, botT, pw, botH);
    ctx.fillStyle = COL.text;
    ctx.font = fontSans(10.8, "700");
    ctx.fillText(
      lab1State.sys === "brusselator" ? "Reactant concentration x(t) over time" : "Membrane voltage v(t) over time",
      padL, botT - 8
    );

    var tMax = ts[ts.length - 1] || 1;
    // Burn-in shade
    ctx.fillStyle = "rgba(148, 163, 184, 0.14)";
    ctx.fillRect(padL, botT, pw * 0.55, botH);
    ctx.fillStyle = COL.muted;
    ctx.font = fontSans(9, "600");
    ctx.fillText("burn-in", padL + 6, botT + 13);
    ctx.fillText("tail window", padL + pw * 0.55 + 6, botT + 13);

    ctx.strokeStyle = tailCol;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    for (var k = 0; k < xs.length; k++) {
      var wx = padL + (ts[k] / tMax) * pw;
      var wy = botT + botH - 8 - ((xs[k] - (cx - sx / 2)) / sx) * (botH - 16);
      if (k === 0) ctx.moveTo(wx, wy); else ctx.lineTo(wx, wy);
    }
    ctx.stroke();

    ctx.strokeStyle = COL.axis;
    ctx.strokeRect(padL, botT, pw, botH);
    ctx.fillStyle = COL.muted;
    ctx.font = fontMono(9.2, "500");
    ctx.textAlign = "center";
    ctx.fillText("t = 0", padL, botT + botH + 14);
    ctx.fillText("t = " + tMax.toFixed(0), padL + pw - 16, botT + botH + 14);
    ctx.textAlign = "start";
  }

  function initLab1() {
    var c = byId("atlas-dual-canvas");
    if (c) {
      function handleDual(evt) {
        var rect = c.getBoundingClientRect();
        var cx = evt.touches && evt.touches[0] ? evt.touches[0].clientX : evt.clientX;
        var cy = evt.touches && evt.touches[0] ? evt.touches[0].clientY : evt.clientY;
        var w = Math.max(280, rect.width), h = Math.max(200, rect.height);
        var u = clamp(((cx - rect.left) - 56) / Math.max(1, w - 76), 0, 1);
        var v = clamp(1 - ((cy - rect.top) - 24) / Math.max(1, h - 66), 0, 1);
        var sys = ATLAS_SYSTEMS[lab1State.sys];
        lab1State.px = sys.xMin + u * (sys.xMax - sys.xMin);
        lab1State.py = sys.yMin + v * (sys.yMax - sys.yMin);
        renderLab1();
      }
      var dragging = false;
      c.addEventListener("mousedown", function (e) { dragging = true; handleDual(e); });
      c.addEventListener("mousemove", function (e) { if (dragging) handleDual(e); });
      window.addEventListener("mouseup", function () { dragging = false; });
      c.addEventListener("click", handleDual);
      c.addEventListener("touchstart", handleDual, { passive: true });
      c.addEventListener("touchmove", handleDual, { passive: true });
    }

    document.querySelectorAll("[data-atlas-sys]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        document.querySelectorAll("[data-atlas-sys]").forEach(function (b) { b.classList.remove("active"); });
        btn.classList.add("active");
        lab1State.sys = btn.getAttribute("data-atlas-sys");
        var def = ATLAS_SYSTEMS[lab1State.sys].defP;
        lab1State.px = def[0];
        lab1State.py = def[1];
        rebuildPinPresets();
        renderLab1();
      });
    });

    document.querySelectorAll("[data-atlas-budget]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        document.querySelectorAll("[data-atlas-budget]").forEach(function (b) { b.classList.remove("active"); });
        btn.classList.add("active");
        lab1State.budget = parseInt(btn.getAttribute("data-atlas-budget"), 10);
        renderLab1();
      });
    });

    var toggleBtn = byId("atlas-ledger-toggle");
    if (toggleBtn) {
      toggleBtn.addEventListener("click", function () {
        lab1State.ledgerOn = !lab1State.ledgerOn;
        toggleBtn.classList.toggle("is-off", !lab1State.ledgerOn);
        toggleBtn.textContent = lab1State.ledgerOn
          ? "Witness Ledger W: ON (Split-Invariant)"
          : "Witness Ledger W: OFF (Box Splits Erase Memory)";
        renderLab1();
      });
    }

    var playBtn = byId("atlas-play-btn");
    if (playBtn) {
      var budgets = [16, 64, 256, 1024];
      playBtn.addEventListener("click", function () {
        if (lab1State.animTimer) {
          clearInterval(lab1State.animTimer);
          lab1State.animTimer = null;
          playBtn.textContent = "\u25b6 Animate t";
          return;
        }
        var idx = 0;
        playBtn.textContent = "\u23f8 Stop";
        function stepBudget() {
          lab1State.budget = budgets[idx % budgets.length];
          document.querySelectorAll("[data-atlas-budget]").forEach(function (b) {
            b.classList.toggle("active", parseInt(b.getAttribute("data-atlas-budget"), 10) === lab1State.budget);
          });
          renderLab1();
          idx++;
        }
        stepBudget();
        lab1State.animTimer = setInterval(stepBudget, 1100);
      });
    }

    rebuildPinPresets();
    renderLab1();
  }

  /* ==========================================================================
     LAB 2: CROSS-REGIME PHASE-REGISTERED WAVEFORM INTERPOLATION SANDBOX
     Real RK4 chord bank + real Cholesky Matérn-5/2 GP in browser!
     ========================================================================== */
  function matern52(r, ell) {
    var d = Math.abs(r) / ell;
    var s5 = Math.sqrt(5) * d;
    return (1 + s5 + (5 * d * d) / 3) * Math.exp(-s5);
  }

  // Exact Cholesky solver for (K + noise*I) * alpha = y
  function solveGpAlpha(xs, ys, ell, noise) {
    var n = xs.length;
    var L = [];
    for (var i = 0; i < n; i++) {
      L.push(new Float64Array(n));
      for (var j = 0; j <= i; j++) {
        var sum = matern52(xs[i] - xs[j], ell) + (i === j ? noise : 0);
        for (var k = 0; k < j; k++) sum -= L[i][k] * L[j][k];
        if (i === j) L[i][j] = Math.sqrt(Math.max(1e-10, sum));
        else L[i][j] = sum / L[j][j];
      }
    }
    // Forward solve L z = y
    var z = new Float64Array(n);
    for (var i2 = 0; i2 < n; i2++) {
      var s1 = ys[i2];
      for (var k2 = 0; k2 < i2; k2++) s1 -= L[i2][k2] * z[k2];
      z[i2] = s1 / L[i2][i2];
    }
    // Back solve L^T alpha = z
    var alpha = new Float64Array(n);
    for (var i3 = n - 1; i3 >= 0; i3--) {
      var s2 = z[i3];
      for (var k3 = i3 + 1; k3 < n; k3++) s2 -= L[k3][i3] * alpha[k3];
      alpha[i3] = s2 / L[i3][i3];
    }
    return alpha;
  }

  function gpPredict(xQuery, xTrain, alpha, ell) {
    var sum = 0;
    for (var i = 0; i < xTrain.length; i++) {
      sum += matern52(xQuery - xTrain[i], ell) * alpha[i];
    }
    return sum;
  }

  // Extract 32-point phase-registered cycle waveform via upward midpoint crossing (Appendix A.8)
  function extractPhaseWaveform(xs, thr) {
    var start = Math.floor(xs.length * 0.55);
    var tail = xs.slice(start);
    var minV = Infinity, maxV = -Infinity, meanV = 0;
    for (var i = 0; i < tail.length; i++) {
      if (tail[i] < minV) minV = tail[i];
      if (tail[i] > maxV) maxV = tail[i];
      meanV += tail[i];
    }
    meanV /= tail.length;
    var amp = maxV - minV;
    var wave = new Float64Array(32);
    if (amp < thr) {
      for (var j = 0; j < 32; j++) wave[j] = meanV;
      return { amp: amp, wave: wave, active: false };
    }
    var mid = 0.5 * (minV + maxV);
    var crossings = [];
    for (var k = 1; k < tail.length; k++) {
      if (tail[k - 1] < mid && tail[k] >= mid) crossings.push(k);
    }
    var i0 = 0, i1 = tail.length - 1;
    if (crossings.length >= 2) {
      i0 = crossings[crossings.length - 2];
      i1 = crossings[crossings.length - 1];
    }
    for (var m = 0; m < 32; m++) {
      var pos = i0 + ((i1 - i0) * m) / 31;
      var lo = Math.floor(pos);
      var hi = Math.min(tail.length - 1, lo + 1);
      var frac = pos - lo;
      wave[m] = tail[lo] * (1 - frac) + tail[hi] * frac;
    }
    return { amp: amp, wave: wave, active: true };
  }

  var CHORD_CACHE = {};

  function getChordBank(sysKey) {
    if (CHORD_CACHE[sysKey]) return CHORD_CACHE[sysKey];
    var stations = [];
    var nGrid = 51;
    var thr = sysKey === "fhn" ? 1.50 : 0.12;
    for (var i = 0; i < nGrid; i++) {
      var s = i / (nGrid - 1);
      var param = sysKey === "fhn" ? (0.26 + 0.16 * s) : (1.20 + 3.40 * s);
      var sim = sysKey === "fhn"
        ? simulateFhnAuto(0.08, param, 340, [2.0, 0.5])
        : simulateBrusselator(1.20, param, 125);
      var pw = extractPhaseWaveform(sim.traj.x, thr);
      stations.push({ s: s, param: param, amp: pw.amp, wave: pw.wave, active: pw.active });
    }
    // Locate exact bifurcation index jStar and crossing sStar
    var sStar = sysKey === "fhn" ? ((0.32418 - 0.26) / 0.16) : ((1.0 + 1.2 * 1.2 - 1.20) / 3.40);
    var jStar = 21;
    for (var j = 1; j < stations.length; j++) {
      if (!stations[j - 1].active && stations[j].active) {
        jStar = j;
        break;
      }
    }
    // Train global GP on 13 uniformly spaced chord points (exposes genuine Gibbs ringing!)
    var trainIdx = [];
    for (var t = 0; t <= 12; t++) trainIdx.push(Math.round((t * (nGrid - 1)) / 12));
    var tx = trainIdx.map(function (idx) { return stations[idx].s; });
    var tyAmp = trainIdx.map(function (idx) { return stations[idx].amp; });
    var ell = 0.13;
    var alphaAmp = solveGpAlpha(tx, tyAmp, ell, 1e-4);
    var alphaWave = [];
    for (var ph = 0; ph < 32; ph++) {
      var tyW = trainIdx.map(function (idx) { return stations[idx].wave[ph]; });
      alphaWave.push(solveGpAlpha(tx, tyW, ell, 1e-4));
    }
    var bank = {
      stations: stations,
      sStar: sStar,
      jStar: jStar,
      tx: tx,
      tyAmp: tyAmp,
      alphaAmp: alphaAmp,
      alphaWave: alphaWave,
      ell: ell,
      scale: sysKey === "fhn" ? 3.87 : 8.34
    };
    CHORD_CACHE[sysKey] = bank;
    return bank;
  }

  // Exact bisection bracket [sMinus, sPlus] of width 2^(-k) bracketing sStar
  function computeBracket(sStar, kStep) {
    var lo = 0.0, hi = 1.0;
    for (var k = 0; k < kStep; k++) {
      var mid = 0.5 * (lo + hi);
      if (sStar >= mid) lo = mid; else hi = mid;
    }
    return { sMinus: lo, sPlus: hi, width: hi - lo };
  }

  // Branch-faithful station lookup (never blends across the bifurcation jump between jStar-1 and jStar)
  function interpStation(bank, s) {
    var n = bank.stations.length;
    var idxF = clamp(s, 0, 1) * (n - 1);
    var onActive = s >= bank.sStar;
    var minIdx = onActive ? bank.jStar : 0;
    var maxIdx = onActive ? (n - 1) : Math.max(0, bank.jStar - 1);
    var clamped = clamp(idxF, minIdx, maxIdx);
    var i0 = Math.floor(clamped);
    var i1 = Math.min(maxIdx, i0 + 1);
    var f = clamped - i0;
    var a = bank.stations[i0], b = bank.stations[i1];
    var wave = new Float64Array(32);
    for (var m = 0; m < 32; m++) wave[m] = a.wave[m] * (1 - f) + b.wave[m] * f;
    return { amp: a.amp * (1 - f) + b.amp * f, wave: wave, active: onActive };
  }

  // Verified 2D Collar RMSE at B = 144 (Table 7, tab:collar-interpolation)
  var COLLAR_RMSE_B144 = [
    { name: "Boundary-aware GP (Ours)", val: 0.079, col: COL.teal },
    { name: "Boundary-aware PQK", val: 0.152, col: COL.blue },
    { name: "Atlas-only GP", val: 0.167, col: COL.slate },
    { name: "Global PQK", val: 0.191, col: COL.slate },
    { name: "Global smooth GP", val: 0.192, col: COL.utOrange },
    { name: "Axis-aligned Treed GP", val: 0.240, col: COL.crimson },
    { name: "Local Jump GP", val: 0.252, col: COL.crimson }
  ];

  // Fit true branch-restricted Matern-5/2 GPs on [0, sMinus] and [sPlus, 1]
  function buildBranchGps(bank, br) {
    var stMinus = interpStation(bank, br.sMinus);
    var stPlus = interpStation(bank, br.sPlus);
    var txL = [], tyAmpL = [], wavesL = [];
    var txR = [br.sPlus], tyAmpR = [stPlus.amp], wavesR = [stPlus.wave];

    for (var i = 0; i < bank.tx.length; i++) {
      var sVal = bank.tx[i];
      var st = interpStation(bank, sVal);
      if (sVal < br.sMinus - 1e-6) {
        txL.push(sVal);
        tyAmpL.push(st.amp);
        wavesL.push(st.wave);
      } else if (sVal > br.sPlus + 1e-6) {
        txR.push(sVal);
        tyAmpR.push(st.amp);
        wavesR.push(st.wave);
      }
    }
    txL.push(br.sMinus);
    tyAmpL.push(stMinus.amp);
    wavesL.push(stMinus.wave);

    var alphaAmpL = solveGpAlpha(txL, tyAmpL, bank.ell, 1e-4);
    var alphaAmpR = solveGpAlpha(txR, tyAmpR, bank.ell, 1e-4);
    var alphaWaveL = [], alphaWaveR = [];
    for (var ph = 0; ph < 32; ph++) {
      alphaWaveL.push(solveGpAlpha(txL, wavesL.map(function (w) { return w[ph]; }), bank.ell, 1e-4));
      alphaWaveR.push(solveGpAlpha(txR, wavesR.map(function (w) { return w[ph]; }), bank.ell, 1e-4));
    }
    return {
      txL: txL, alphaAmpL: alphaAmpL, alphaWaveL: alphaWaveL,
      txR: txR, alphaAmpR: alphaAmpR, alphaWaveR: alphaWaveR
    };
  }

  var lab2State = { sys: "fhn", s: 0.37, k: 5 };

  function renderLab2() {
    var bank = getChordBank(lab2State.sys);
    var br = computeBracket(bank.sStar, lab2State.k);
    var branchGp = buildBranchGps(bank, br);
    var paramVal = lab2State.sys === "fhn"
      ? "I = " + (0.26 + 0.16 * lab2State.s).toFixed(4)
      : "b = " + (1.20 + 3.40 * lab2State.s).toFixed(3);

    setText("a2-s-val", "s = " + lab2State.s.toFixed(2) + " (" + paramVal + ")");
    setText("a2-k-val", "k = " + lab2State.k + " (width " + br.width.toFixed(4) + ")");

    var inBracket = lab2State.s > br.sMinus && lab2State.s < br.sPlus;
    var onQuiet = lab2State.s <= br.sMinus;

    var regBadge = byId("a2-region-badge");
    if (regBadge) {
      regBadge.textContent = inBracket
        ? "Inside amber border bracket (honest abstain)"
        : (onQuiet ? "Quiet resting side (s \u2264 s\u207b)" : "Oscillating side (s \u2265 s\u207a)");
      regBadge.className = "viewport-tag" + (inBracket ? " crimson" : (onQuiet ? "" : " orange"));
    }

    // Exact RK4 waveform vs Global GP vs Witness-Bracketed Branch GP
    var exact = interpStation(bank, lab2State.s);
    var globWave = new Float64Array(32);
    var branchWave = new Float64Array(32);
    var errGlobSq = 0, errBrSq = 0;

    for (var m = 0; m < 32; m++) {
      globWave[m] = gpPredict(lab2State.s, bank.tx, bank.alphaWave[m], bank.ell);
      if (onQuiet) {
        branchWave[m] = gpPredict(lab2State.s, branchGp.txL, branchGp.alphaWaveL[m], bank.ell);
      } else if (!inBracket) {
        branchWave[m] = gpPredict(lab2State.s, branchGp.txR, branchGp.alphaWaveR[m], bank.ell);
      }
      var dg = (globWave[m] - exact.wave[m]) / bank.scale;
      errGlobSq += dg * dg;
      if (!inBracket) {
        var db = (branchWave[m] - exact.wave[m]) / bank.scale;
        errBrSq += db * db;
      }
    }
    var rmseGlob = Math.sqrt(errGlobSq / 32);
    var rmseBr = inBracket ? null : Math.sqrt(errBrSq / 32);

    var statEl = byId("a2-stat-status");
    if (inBracket) {
      setText("a2-stat-status", "Honest abstain");
      if (statEl) statEl.className = "readout-value warn";
      setText("a2-stat-err", "Global smooth curve blurs jump (error " + rmseGlob.toFixed(3) + ")");
      setText("a2-wave-badge", "Honest abstention inside [" + br.sMinus.toFixed(3) + ", " + br.sPlus.toFixed(3) + "]");
      setText(
        "a2-callout",
        "Test position s = " + lab2State.s.toFixed(2) + " sits inside the narrow amber border bracket [" + br.sMinus.toFixed(3) + ", " + br.sPlus.toFixed(3) + "] (width " + br.width.toFixed(4) + "). Rather than blending rest and tall spikes into a fake hybrid wave, our predictor flags this point for an exact check; adding one more bisection step cuts this band in half."
      );
    } else {
      setText("a2-stat-status", onQuiet ? "Quiet resting side" : "Oscillating side");
      if (statEl) statEl.className = "readout-value good";
      setText("a2-stat-err", "Split-branch error " + rmseBr.toFixed(4) + " vs. Global GP " + rmseGlob.toFixed(4));
      setText("a2-wave-badge", "Our error: " + rmseBr.toFixed(4) + " vs. Global GP: " + rmseGlob.toFixed(4));
      setText(
        "a2-callout",
        onQuiet
          ? "On the quiet resting side (s = " + lab2State.s.toFixed(2) + "), fitting our curve exclusively to quiet points keeps the predicted signal flat (error " + rmseBr.toFixed(4) + "), whereas the single global curve bends across the cliff and invents a fake ghost bump (error " + rmseGlob.toFixed(4) + ")."
          : "On the oscillating side (s = " + lab2State.s.toFixed(2) + "), fitting a separate phase-aligned curve to the active side avoids cross-cliff drag and tracks the true pulse shape closely (error " + rmseBr.toFixed(4) + " vs. Global GP " + rmseGlob.toFixed(4) + ")."
      );
    }

    drawLab2Amplitude(bank, br, branchGp);
    drawLab2WaveAndCollar(exact.wave, globWave, branchWave, inBracket, bank.scale);
  }

  function drawLab2Amplitude(bank, br, branchGp) {
    var info = setupCanvas(byId("atlas-interp-amp-canvas"));
    if (!info) return;
    var ctx = info.ctx, w = info.w, h = info.h;
    ctx.fillStyle = COL.bg;
    ctx.fillRect(0, 0, w, h);

    var padL = 56, padR = 20, padT = 30, padB = 44;
    var pw = w - padL - padR, ph = h - padT - padB;
    var maxA = lab2State.sys === "fhn" ? 4.4 : 6.2;

    function mx(s) { return padL + clamp(s, 0, 1) * pw; }
    function my(a) { return padT + (1 - clamp(a, -0.5, maxA) / maxA) * ph; }

    // Grid
    ctx.strokeStyle = COL.grid;
    [0, maxA * 0.25, maxA * 0.5, maxA * 0.75, maxA].forEach(function (av) {
      var yy = my(av);
      ctx.beginPath(); ctx.moveTo(padL, yy); ctx.lineTo(padL + pw, yy); ctx.stroke();
      ctx.fillStyle = COL.muted; ctx.font = fontMono(9.5, "500"); ctx.textAlign = "right";
      ctx.fillText(av.toFixed(1), padL - 7, yy + 3);
    });
    [0, 0.25, 0.5, 0.75, 1.0].forEach(function (sv) {
      var xx = mx(sv);
      ctx.beginPath(); ctx.moveTo(xx, padT); ctx.lineTo(xx, padT + ph); ctx.stroke();
      ctx.fillStyle = COL.muted; ctx.textAlign = "center";
      ctx.fillText(sv.toFixed(2), xx, padT + ph + 15);
    });
    ctx.textAlign = "start";

    // Shaded abstention bracket [sMinus, sPlus]
    var bx0 = mx(br.sMinus), bx1 = mx(br.sPlus);
    ctx.fillStyle = COL.amberSoft;
    ctx.fillRect(bx0, padT, Math.max(2, bx1 - bx0), ph);
    ctx.strokeStyle = COL.amber;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(bx0, padT); ctx.lineTo(bx0, padT + ph);
    ctx.moveTo(bx1, padT); ctx.lineTo(bx1, padT + ph);
    ctx.stroke();

    // 1. Naive linear chord (gray dotted)
    var amp0 = bank.stations[0].amp;
    var amp1 = bank.stations[bank.stations.length - 1].amp;
    ctx.save();
    ctx.strokeStyle = COL.slate;
    ctx.setLineDash([3, 4]);
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(mx(0), my(amp0)); ctx.lineTo(mx(1), my(amp1)); ctx.stroke();
    ctx.restore();

    // 2. Global smooth Matérn-5/2 GP (crimson dashed -> visible Gibbs ringing!)
    ctx.save();
    ctx.strokeStyle = COL.crimson;
    ctx.setLineDash([6, 4]);
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (var i = 0; i <= 100; i++) {
      var sv = i / 100;
      var gpVal = gpPredict(sv, bank.tx, bank.alphaAmp, bank.ell);
      var px = mx(sv), py = my(gpVal);
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();

    // 3. Exact RK4 ODE amplitude (charcoal solid)
    ctx.strokeStyle = "#1d2429";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    bank.stations.forEach(function (st, idx) {
      var px = mx(st.s), py = my(st.amp);
      if (idx === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.stroke();

    // 4. Witness-Bracketed Branch GP legs (teal solid curves, leaving (s-, s+) open!)
    ctx.strokeStyle = COL.teal;
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    for (var il = 0; il <= 40; il++) {
      var sl = (br.sMinus * il) / 40;
      var al = gpPredict(sl, branchGp.txL, branchGp.alphaAmpL, bank.ell);
      if (il === 0) ctx.moveTo(mx(sl), my(al)); else ctx.lineTo(mx(sl), my(al));
    }
    ctx.stroke();

    ctx.beginPath();
    for (var ir = 0; ir <= 40; ir++) {
      var sr = br.sPlus + ((1 - br.sPlus) * ir) / 40;
      var ar = gpPredict(sr, branchGp.txR, branchGp.alphaAmpR, bank.ell);
      if (ir === 0) ctx.moveTo(mx(sr), my(ar)); else ctx.lineTo(mx(sr), my(ar));
    }
    ctx.stroke();

    // Active query scanline
    var qx = mx(lab2State.s);
    ctx.save();
    ctx.strokeStyle = COL.utOrange;
    ctx.lineWidth = 1.8;
    ctx.setLineDash([4, 3]);
    ctx.beginPath(); ctx.moveTo(qx, padT); ctx.lineTo(qx, padT + ph); ctx.stroke();
    ctx.restore();

    // Legend
    var items = [
      ["#1d2429", "Exact RK4 ODE"],
      [COL.teal, "Witness-Bracketed Branch (abstains in amber)"],
      [COL.crimson, "Global smooth GP (Gibbs ringing)"],
      [COL.slate, "Naive linear chord"]
    ];
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.fillRect(padL + 8, padT + 8, 260, 70);
    ctx.strokeStyle = COL.grid;
    ctx.strokeRect(padL + 8, padT + 8, 260, 70);
    ctx.font = fontSans(9.8, "600");
    items.forEach(function (it, idx) {
      var ly = padT + 22 + idx * 15;
      ctx.fillStyle = it[0]; ctx.fillRect(padL + 14, ly - 7, 12, 3);
      ctx.fillStyle = COL.text; ctx.fillText(it[1], padL + 32, ly - 2);
    });

    ctx.strokeStyle = COL.axis;
    ctx.strokeRect(padL, padT, pw, ph);
    ctx.fillStyle = COL.text;
    ctx.font = fontSans(11, "600");
    ctx.textAlign = "center";
    ctx.fillText("Normalized chord coordinate s \u2208 [0, 1]", padL + pw / 2, h - 8);
    ctx.save();
    ctx.translate(15, padT + ph / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText("Tail amplitude \u0394v or \u0394x", 0, 0);
    ctx.restore();
    ctx.textAlign = "start";
  }

  function drawLab2WaveAndCollar(exactW, globW, branchW, inBracket, _scale) {
    var info = setupCanvas(byId("atlas-interp-wave-canvas"));
    if (!info) return;
    var ctx = info.ctx, w = info.w, h = info.h;
    ctx.fillStyle = COL.bg;
    ctx.fillRect(0, 0, w, h);

    var padL = 50, padR = 18;
    var topT = 26, topH = Math.round((h - 94) * 0.49);
    var botT = topT + topH + 46, botH = h - botT - 20;
    var pw = w - padL - padR;

    // --- TOP: Phase-registered waveform w(phi; s) ---
    ctx.fillStyle = COL.panel;
    ctx.fillRect(padL, topT, pw, topH);
    ctx.fillStyle = COL.text;
    ctx.font = fontSans(10.8, "700");
    ctx.fillText("Phase-registered cycle waveform w(\u03c6; s) at current query s", padL, topT - 8);

    var minY = lab2State.sys === "fhn" ? -2.4 : 0.0;
    var maxY = lab2State.sys === "fhn" ? 2.4 : 5.6;
    function wx(idx) { return padL + (idx / 31) * pw; }
    function wy(val) { return topT + topH - 8 - ((clamp(val, minY, maxY) - minY) / (maxY - minY)) * (topH - 16); }

    // Exact RK4
    ctx.strokeStyle = "#1d2429";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (var i = 0; i < 32; i++) {
      var x = wx(i), y = wy(exactW[i]);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Global GP (dashed crimson -> spurious spike on resting side!)
    ctx.save();
    ctx.strokeStyle = COL.crimson;
    ctx.setLineDash([6, 4]);
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (var i2 = 0; i2 < 32; i2++) {
      var x2 = wx(i2), y2 = wy(globW[i2]);
      if (i2 === 0) ctx.moveTo(x2, y2); else ctx.lineTo(x2, y2);
    }
    ctx.stroke();
    ctx.restore();

    // Branch GP or Selective Abstention Banner
    if (!inBracket) {
      ctx.strokeStyle = COL.teal;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (var i3 = 0; i3 < 32; i3++) {
        var x3 = wx(i3), y3 = wy(branchW[i3]);
        if (i3 === 0) ctx.moveTo(x3, y3); else ctx.lineTo(x3, y3);
      }
      ctx.stroke();
    } else {
      ctx.fillStyle = "rgba(245, 158, 11, 0.16)";
      ctx.fillRect(padL + 10, topT + 10, pw - 20, 32);
      ctx.strokeStyle = COL.amber;
      ctx.strokeRect(padL + 10, topT + 10, pw - 20, 32);
      ctx.fillStyle = "#9a3412";
      ctx.font = fontSans(10.5, "700");
      ctx.textAlign = "center";
      ctx.fillText("ABSTAIN: s sits inside narrow border bracket (s\u207b, s\u207a), refuses to blend regimes", padL + pw / 2, topT + 30);
      ctx.textAlign = "start";
    }

    ctx.strokeStyle = COL.axis;
    ctx.strokeRect(padL, topT, pw, topH);

    // --- BOTTOM: Verified 2D Collar RMSE (B = 144, Table 7) ---
    ctx.fillStyle = COL.text;
    ctx.font = fontSans(10.8, "700");
    ctx.fillText("Verified 2D near-boundary collar RMSE (B = 144, 96 runs, lower is better)", padL, botT - 10);

    var nRows = COLLAR_RMSE_B144.length;
    var rH = botH / nRows;
    var lblW = 148;
    var barMaxW = pw - lblW - 48;

    COLLAR_RMSE_B144.forEach(function (row, idx) {
      var cy = botT + idx * rH + rH * 0.5;
      var bh = Math.min(14, rH * 0.64);
      var bw = (row.val / 0.27) * barMaxW;
      ctx.fillStyle = idx === 0 ? COL.teal : COL.text;
      ctx.font = fontSans(9.8, idx === 0 ? "700" : "500");
      ctx.textAlign = "right";
      ctx.fillText(row.name, padL + lblW - 8, cy + 3.5);

      ctx.fillStyle = row.col;
      ctx.fillRect(padL + lblW, cy - bh / 2, bw, bh);

      ctx.textAlign = "left";
      ctx.font = fontMono(9.5, idx === 0 ? "700" : "600");
      ctx.fillText(row.val.toFixed(3), padL + lblW + bw + 6, cy + 3.5);
    });
    ctx.textAlign = "start";
  }

  function initLab2() {
    document.querySelectorAll("[data-interp-sys]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        document.querySelectorAll("[data-interp-sys]").forEach(function (b) { b.classList.remove("active"); });
        btn.classList.add("active");
        lab2State.sys = btn.getAttribute("data-interp-sys");
        var b0 = getChordBank(lab2State.sys);
        var br0 = computeBracket(b0.sStar, lab2State.k);
        lab2State.s = Math.max(0.05, Math.round((br0.sMinus - 0.01) * 100) / 100);
        byId("a2-s-slider").value = String(Math.round(lab2State.s * 100));
        renderLab2();
      });
    });

    document.querySelectorAll("[data-interp-jump]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var bank = getChordBank(lab2State.sys);
        var br = computeBracket(bank.sStar, lab2State.k);
        var mode = btn.getAttribute("data-interp-jump");
        var targetS = mode === "quiet"
          ? Math.max(0.05, Math.round((br.sMinus - 0.01) * 100) / 100)
          : (mode === "collar"
            ? Number((0.5 * (br.sMinus + br.sPlus)).toFixed(2))
            : Math.min(0.95, Math.round((br.sPlus + 0.03) * 100) / 100));
        lab2State.s = targetS;
        byId("a2-s-slider").value = String(Math.round(targetS * 100));
        renderLab2();
      });
    });

    var sSl = byId("a2-s-slider");
    var kSl = byId("a2-k-slider");
    if (sSl) sSl.addEventListener("input", function () { lab2State.s = parseInt(sSl.value, 10) / 100; renderLab2(); });
    if (kSl) kSl.addEventListener("input", function () { lab2State.k = parseInt(kSl.value, 10); renderLab2(); });

    renderLab2();
  }

  /* ==========================================================================
     LAB 3: TEN-POLICY HEAD-TO-HEAD TRADEOFF EXPLORER (800 RUNS, TABLE 5)
     100% verbatim means & 95% bootstrap intervals from r2_phase_map_baselines.tex
     ========================================================================== */
  var TABLE5_POLICIES = [
    {
      name: "Budgeted Evidence (Ours)",
      short: "Budgeted Evidence",
      ours: true,
      witnesses: [3.19, 2.66, 3.71],
      cells: [1.84, 1.49, 2.19],
      width: [0.064, 0.048, 0.086],
      recall: [0.177, 0.151, 0.204],
      precision: [0.542, 0.460, 0.625],
      accuracy: [0.835, 0.808, 0.861],
      unresolved: [97.5, 84.4, 110.7]
    },
    {
      name: "Multiscale Tree-LSE",
      short: "Tree-LSE",
      witnesses: [0.00, 0.00, 0.00],
      cells: [0.72, 0.53, 0.94],
      width: [0.145, 0.125, 0.169],
      recall: [0.080, 0.056, 0.107],
      precision: [0.383, 0.310, 0.461],
      accuracy: [0.857, 0.833, 0.880],
      unresolved: [100.1, 82.6, 117.5]
    },
    {
      name: "Phase-Diagram BALPI",
      short: "BALPI",
      witnesses: [0.00, 0.00, 0.00],
      cells: [0.56, 0.41, 0.71],
      width: [0.115, 0.100, 0.132],
      recall: [0.032, 0.020, 0.046],
      precision: [0.444, 0.364, 0.522],
      accuracy: [0.865, 0.839, 0.889],
      unresolved: [115.7, 99.9, 130.8]
    },
    {
      name: "Jump-GP Boundary",
      short: "Jump-GP",
      witnesses: [0.00, 0.00, 0.00],
      cells: [0.34, 0.20, 0.49],
      width: [0.129, 0.111, 0.149],
      recall: [0.021, 0.010, 0.034],
      precision: [0.407, 0.337, 0.480],
      accuracy: [0.874, 0.849, 0.898],
      unresolved: [111.8, 96.9, 126.3]
    },
    {
      name: "PQK Boundary (4-qubit)",
      short: "PQK (4q)",
      witnesses: [0.00, 0.00, 0.00],
      cells: [0.40, 0.26, 0.54],
      width: [0.130, 0.113, 0.148],
      recall: [0.026, 0.016, 0.037],
      precision: [0.439, 0.358, 0.517],
      accuracy: [0.859, 0.834, 0.882],
      unresolved: [113.0, 96.9, 128.6]
    },
    {
      name: "Bayesian Active Search",
      short: "Bayes Search",
      witnesses: [0.00, 0.00, 0.00],
      cells: [0.96, 0.72, 1.23],
      width: [0.121, 0.097, 0.147],
      recall: [0.052, 0.035, 0.071],
      precision: [0.461, 0.378, 0.547],
      accuracy: [0.851, 0.825, 0.875],
      unresolved: [121.7, 104.2, 138.4]
    },
    {
      name: "GP-LSE Straddle",
      short: "GP-LSE",
      witnesses: [0.00, 0.00, 0.00],
      cells: [0.44, 0.29, 0.60],
      width: [0.133, 0.113, 0.157],
      recall: [0.029, 0.018, 0.041],
      precision: [0.448, 0.364, 0.535],
      accuracy: [0.856, 0.831, 0.881],
      unresolved: [112.5, 95.9, 128.7]
    },
    {
      name: "Randomized Straddle (\u03c7\u00b2_2)",
      short: "Rand Straddle",
      witnesses: [0.00, 0.00, 0.00],
      cells: [0.49, 0.31, 0.68],
      width: [0.136, 0.116, 0.160],
      recall: [0.024, 0.015, 0.034],
      precision: [0.452, 0.372, 0.534],
      accuracy: [0.859, 0.833, 0.883],
      unresolved: [112.2, 96.0, 127.9]
    },
    {
      name: "Scrambled Sobol",
      short: "Sobol",
      witnesses: [0.00, 0.00, 0.00],
      cells: [0.36, 0.24, 0.49],
      width: [0.128, 0.115, 0.141],
      recall: [0.025, 0.015, 0.036],
      precision: [0.365, 0.295, 0.434],
      accuracy: [0.850, 0.820, 0.877],
      unresolved: [70.3, 60.6, 79.6]
    },
    {
      name: "Uniform Random",
      short: "Uniform",
      witnesses: [0.00, 0.00, 0.00],
      cells: [0.55, 0.39, 0.74],
      width: [0.136, 0.117, 0.157],
      recall: [0.035, 0.024, 0.049],
      precision: [0.402, 0.326, 0.478],
      accuracy: [0.848, 0.821, 0.874],
      unresolved: [71.0, 61.4, 80.3]
    }
  ];

  var METRIC_META = {
    witnesses: { label: "Persistent witnesses retained across box splits (\u2191 higher is better)", higher: true, max: 4.0, fmt: 2 },
    cells: { label: "Verified mixed boundary cells (\u2191 higher is better)", higher: true, max: 2.4, fmt: 2 },
    width: { label: "Median normalized bracket width (\u2193 lower is tighter)", higher: false, max: 0.18, fmt: 3 },
    recall: { label: "Verified boundary recall within dist \u2264 0.02 (\u2191 higher is better)", higher: true, max: 0.22, fmt: 3 },
    precision: { label: "Witness precision within dist \u2264 0.02 (\u2191 higher is better)", higher: true, max: 0.68, fmt: 3 },
    accuracy: { label: "Global spatial map accuracy (\u2191 higher is better)", higher: true, max: 0.92, fmt: 3 },
    unresolved: { label: "Unresolved slow-relaxation queries out of 256 (\u2193 lower is better)", higher: false, max: 145, fmt: 1 }
  };

  var PARETO_PAIRS = {
    recall_acc: {
      title: "Pareto frontier: Boundary Recall (\u2191) vs. Spatial Map Accuracy (\u2191)",
      xKey: "recall", xLbl: "Boundary recall \u2264 0.02 (\u2191)", xHigher: true, xMin: 0.0, xMax: 0.20,
      yKey: "accuracy", yLbl: "Spatial map accuracy (\u2191)", yHigher: true, yMin: 0.825, yMax: 0.885
    },
    width_unres: {
      title: "Pareto frontier: Median Bracket Width (\u2193) vs. Unresolved Queries (\u2193)",
      xKey: "width", xLbl: "Median bracket width (\u2193 tighter left)", xHigher: false, xMin: 0.05, xMax: 0.16,
      yKey: "unresolved", yLbl: "Unresolved queries (\u2193 fewer down)", yHigher: false, yMin: 60, yMax: 130
    },
    prec_recall: {
      title: "Boundary quality: Witness Precision (\u2191) vs. Boundary Recall (\u2191)",
      xKey: "recall", xLbl: "Boundary recall \u2264 0.02 (\u2191)", xHigher: true, xMin: 0.0, xMax: 0.20,
      yKey: "precision", yLbl: "Witness precision \u2264 0.02 (\u2191)", yHigher: true, yMin: 0.34, yMax: 0.60
    }
  };

  var lab3State = { metric: "witnesses", pareto: "recall_acc" };

  function renderLab3() {
    var meta = METRIC_META[lab3State.metric];
    var sorted = TABLE5_POLICIES.slice().sort(function (a, b) {
      var va = a[lab3State.metric][0], vb = b[lab3State.metric][0];
      return meta.higher ? (vb - va) : (va - vb);
    });
    var leader = sorted[0];
    setText("a3-bar-title", meta.label);
    setText("a3-leader-badge", "Leader: " + leader.short + " (" + leader[lab3State.metric][0].toFixed(meta.fmt) + ")");
    setText("a3-pareto-title", PARETO_PAIRS[lab3State.pareto].title);

    drawLab3Bars(sorted, meta);
    drawLab3Pareto(PARETO_PAIRS[lab3State.pareto]);
  }

  function drawLab3Bars(sorted, meta) {
    var info = setupCanvas(byId("atlas-policy-bar-canvas"));
    if (!info) return;
    var ctx = info.ctx, w = info.w, h = info.h;
    ctx.fillStyle = COL.bg;
    ctx.fillRect(0, 0, w, h);

    var padL = 160, padR = 64, padT = 22, padB = 30;
    var pw = w - padL - padR, ph = h - padT - padB;
    var n = sorted.length;
    var rowH = ph / n;

    // Vertical gridlines
    for (var g = 0; g <= 4; g++) {
      var val = (meta.max * g) / 4;
      var gx = padL + (g / 4) * pw;
      ctx.strokeStyle = COL.grid;
      ctx.beginPath(); ctx.moveTo(gx, padT); ctx.lineTo(gx, padT + ph); ctx.stroke();
      ctx.fillStyle = COL.muted;
      ctx.font = fontMono(9.2, "500");
      ctx.textAlign = "center";
      ctx.fillText(val.toFixed(meta.fmt === 1 ? 0 : 2), gx, padT + ph + 16);
    }

    sorted.forEach(function (pol, idx) {
      var cy = padT + idx * rowH + rowH * 0.5;
      var bh = Math.min(20, rowH * 0.58);
      var triple = pol[lab3State.metric];
      var bw = (triple[0] / meta.max) * pw;
      var xLo = padL + (triple[1] / meta.max) * pw;
      var xHi = padL + (triple[2] / meta.max) * pw;

      if (pol.ours) {
        ctx.fillStyle = "rgba(191, 87, 0, 0.08)";
        ctx.fillRect(4, padT + idx * rowH + 2, w - 8, rowH - 4);
      }

      ctx.fillStyle = pol.ours ? COL.utOrange : (idx === 0 ? COL.teal : COL.blue);
      ctx.fillRect(padL, cy - bh / 2, Math.max(2, bw), bh);

      // 95% bootstrap CI whisker
      if (xHi - xLo > 1) {
        ctx.strokeStyle = "#1d2429";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(xLo, cy); ctx.lineTo(xHi, cy);
        ctx.moveTo(xLo, cy - 4); ctx.lineTo(xLo, cy + 4);
        ctx.moveTo(xHi, cy - 4); ctx.lineTo(xHi, cy + 4);
        ctx.stroke();
      }

      ctx.fillStyle = pol.ours ? COL.utOrange : COL.text;
      ctx.font = fontSans(10.8, pol.ours ? "700" : "500");
      ctx.textAlign = "right";
      ctx.fillText(pol.name, padL - 8, cy + 4);

      ctx.textAlign = "left";
      ctx.fillStyle = COL.text;
      ctx.font = fontMono(9.8, pol.ours ? "700" : "600");
      ctx.fillText(triple[0].toFixed(meta.fmt), Math.max(padL + bw, xHi) + 6, cy + 3.5);
    });
    ctx.textAlign = "start";
  }

  function drawLab3Pareto(cfg) {
    var info = setupCanvas(byId("atlas-policy-pareto-canvas"));
    if (!info) return;
    var ctx = info.ctx, w = info.w, h = info.h;
    ctx.fillStyle = COL.bg;
    ctx.fillRect(0, 0, w, h);

    var padL = 62, padR = 26, padT = 26, padB = 46;
    var pw = w - padL - padR, ph = h - padT - padB;

    function mx(v) { return padL + ((clamp(v, cfg.xMin, cfg.xMax) - cfg.xMin) / (cfg.xMax - cfg.xMin)) * pw; }
    function my(v) { return padT + (1 - (clamp(v, cfg.yMin, cfg.yMax) - cfg.yMin) / (cfg.yMax - cfg.yMin)) * ph; }

    // Grid
    ctx.strokeStyle = COL.grid;
    for (var i = 0; i <= 4; i++) {
      var xv = cfg.xMin + ((cfg.xMax - cfg.xMin) * i) / 4;
      var yv = cfg.yMin + ((cfg.yMax - cfg.yMin) * i) / 4;
      var gx = mx(xv), gy = my(yv);
      ctx.beginPath(); ctx.moveTo(gx, padT); ctx.lineTo(gx, padT + ph); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(padL, gy); ctx.lineTo(padL + pw, gy); ctx.stroke();
      ctx.fillStyle = COL.muted; ctx.font = fontMono(9.2, "500");
      ctx.textAlign = "center"; ctx.fillText(xv.toFixed(2), gx, padT + ph + 16);
      ctx.textAlign = "right"; ctx.fillText(yv.toFixed(cfg.yKey === "unresolved" ? 0 : 2), padL - 7, gy + 3);
    }

    // Compute exact non-dominated Pareto set
    var front = TABLE5_POLICIES.filter(function (p) {
      var px = p[cfg.xKey][0], py = p[cfg.yKey][0];
      return !TABLE5_POLICIES.some(function (q) {
        if (q === p) return false;
        var qx = q[cfg.xKey][0], qy = q[cfg.yKey][0];
        var bx = cfg.xHigher ? (qx >= px) : (qx <= px);
        var by = cfg.yHigher ? (qy >= py) : (qy <= py);
        var sx = cfg.xHigher ? (qx > px) : (qx < px);
        var sy = cfg.yHigher ? (qy > py) : (qy < py);
        return bx && by && (sx || sy);
      });
    }).sort(function (a, b) { return a[cfg.xKey][0] - b[cfg.xKey][0]; });

    // Pareto frontier curve
    if (front.length >= 2) {
      ctx.save();
      ctx.strokeStyle = COL.teal;
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      front.forEach(function (p, idx) {
        var x = mx(p[cfg.xKey][0]), y = my(p[cfg.yKey][0]);
        if (idx === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke();
      ctx.restore();
    }

    // Plot all 10 policies
    TABLE5_POLICIES.forEach(function (p) {
      var x = mx(p[cfg.xKey][0]), y = my(p[cfg.yKey][0]);
      var onFront = front.indexOf(p) !== -1;

      if (p.ours) {
        // Star/diamond for Budgeted Evidence (Ours)
        ctx.fillStyle = COL.utOrange;
        ctx.beginPath();
        ctx.moveTo(x, y - 9); ctx.lineTo(x + 8, y); ctx.lineTo(x, y + 9); ctx.lineTo(x - 8, y);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1.6; ctx.stroke();
      } else {
        ctx.beginPath(); ctx.arc(x, y, onFront ? 5.8 : 4.6, 0, Math.PI * 2);
        ctx.fillStyle = onFront ? COL.teal : COL.slate;
        ctx.fill();
        ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1.3; ctx.stroke();
      }

      if (p.ours || onFront || p.short === "Tree-LSE" || p.short === "Sobol" || p.short === "Bayes Search") {
        ctx.fillStyle = p.ours ? COL.utOrange : COL.text;
        ctx.font = fontSans(9.8, p.ours ? "700" : "600");
        var rightAlign = x > padL + pw * 0.72;
        ctx.textAlign = rightAlign ? "right" : "left";
        ctx.fillText(p.short, x + (rightAlign ? -10 : 9), y + (p.ours ? -10 : 4));
      }
    });

    ctx.strokeStyle = COL.axis;
    ctx.strokeRect(padL, padT, pw, ph);

    ctx.fillStyle = COL.text;
    ctx.font = fontSans(11, "600");
    ctx.textAlign = "center";
    ctx.fillText(cfg.xLbl, padL + pw / 2, h - 8);
    ctx.save();
    ctx.translate(16, padT + ph / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(cfg.yLbl, 0, 0);
    ctx.restore();
    ctx.textAlign = "start";
  }

  function populateTable5() {
    var tbody = byId("atlas-table5-tbody");
    if (!tbody) return;
    tbody.replaceChildren();
    function cellStr(arr, d) {
      return arr[0].toFixed(d) + " [" + arr[1].toFixed(d) + ", " + arr[2].toFixed(d) + "]";
    }
    TABLE5_POLICIES.forEach(function (p) {
      var tr = document.createElement("tr");
      if (p.ours) tr.className = "ours-row";
      var cols = [
        p.name,
        cellStr(p.witnesses, 2),
        cellStr(p.cells, 2),
        cellStr(p.width, 3),
        cellStr(p.recall, 3),
        cellStr(p.precision, 3),
        cellStr(p.accuracy, 3),
        cellStr(p.unresolved, 1)
      ];
      cols.forEach(function (txt) {
        var td = document.createElement("td");
        td.textContent = txt;
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
  }

  function initLab3() {
    populateTable5();

    document.querySelectorAll("[data-p-metric]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        document.querySelectorAll("[data-p-metric]").forEach(function (b) { b.classList.remove("active"); });
        btn.classList.add("active");
        lab3State.metric = btn.getAttribute("data-p-metric");
        renderLab3();
      });
    });

    document.querySelectorAll("[data-pareto-pair]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        document.querySelectorAll("[data-pareto-pair]").forEach(function (b) { b.classList.remove("active"); });
        btn.classList.add("active");
        lab3State.pareto = btn.getAttribute("data-pareto-pair");
        renderLab3();
      });
    });

    renderLab3();
  }

  /* ==========================================================================
     PAPER FIGURES GALLERY + LIGHTBOX + BIBTEX + SCROLLSPY
     ========================================================================== */
  var ATLAS_FIGURES = [
    {
      tag: "Figure 1",
      title: "Two-memory mapping loop & gain-per-second timekeeper",
      desc: "Connects control knobs, live dynamics, multi-horizon double-checks, adaptive Box Tree A, split-invariant Border Notebook W (halving width on every bisection), and the gain-per-second router.",
      src: "./images/figures/primal_dual_interactome.png"
    },
    {
      tag: "Figure 2",
      title: "Driven FitzHugh-Nagumo 12-rhythm corroborated map",
      desc: "64x64 corroborated grid (12,288 simulations) resolving quiet rest, Period 1 to 10 Arnold tongues, verified narrow chaos pockets, and slow-settling undecided borders (10.6%).",
      src: "./images/figures/linked_parameter_map.png"
    },
    {
      tag: "Figure 3",
      title: "Why splitting boxes forgets borders without a separate notebook",
      desc: "Slicing a mixed box puts opposite-label points into separate uniform child boxes; storing border pairs in Notebook W preserves midpoint halving while holdouts expose interior-vs-border tradeoffs.",
      src: "./images/figures/evidence_architecture.png"
    },
    {
      tag: "Figure 4",
      title: "Local transition witness & midpoint bisection contraction",
      desc: "Each corroborated midpoint check halves bracket width along a parameter chord (Lemma 1) while leaving endpoints intact if a midpoint stays unresolved.",
      src: "./images/figures/local_transition_witness.png"
    },
    {
      tag: "Figure 5",
      title: "Multi-system 2D corroborated phase maps across five oscillators",
      desc: "Driven Pendulum, Driven Duffing, Driven FHN, Coupled 4D FHN, and Withheld Brusselator (b = 1 + a^2) contrasting baseline unresolved stalls (red X) with contracted gold-and-charcoal witness chords.",
      src: "./images/figures/multisystem_phase_maps_2d.png"
    },
    {
      tag: "Figure 6",
      title: "Adaptive partition evolution on unseen Brusselator (t = 16 to 1,024)",
      desc: "Traces box refinement from 5 pilot cells at t = 16 through 13 cells at t = 256 to 37 boxes hugging the Hopf parabola b = 1 + a^2 at t = 1,024 while leaving broad interiors coarse.",
      src: "./images/figures/sampling_sequence.png"
    },
    {
      tag: "Figure 7",
      title: "Spatial comparison vs. BALPI, Jump-GP, and 4-qubit PQK",
      desc: "Seed-0 maps on Driven FHN, Driven Duffing, and Brusselator showing how baselines scatter points with 0 retained brackets while Budgeted Evidence anchors contracted chords across transitions.",
      src: "./images/figures/r2_phase_map_spatial.png"
    },
    {
      tag: "Figure 8",
      title: "800-run ten-policy quantitative benchmark (Table 5)",
      desc: "Budgeted Evidence leads verified boundary recall (0.177, 2.2x Tree-LSE), halves median bracket width (0.064), and is the sole policy with nonzero persistent witnesses (3.19).",
      src: "./images/figures/r2_phase_map_metrics.png"
    },
    {
      tag: "Figure 9",
      title: "Boundary-aware phase-registered waveform interpolation",
      desc: "Routing separate branches across narrowed brackets eliminates artificial spikes in quiet zones (0.020 vs. 0.210) and cuts 2D collar RMSE 2.44x (0.079 vs. 0.192 Global GP and 0.252 Jump GP).",
      src: "./images/figures/boundary_aware_interpolation.png"
    },
    {
      tag: "Figure 10",
      title: "Simulator access-routing guide across mapping families",
      desc: "Matches Budgeted Evidence Atlas (noisy black-box multiclass trajectories), multifidelity level-set rules (smooth scalar thresholds), and numerical continuation (explicit equations and Jacobians).",
      src: "./images/figures/access_routing.png"
    }
  ];

  function initGalleryAndBib() {
    var grid = byId("atlas-gallery-grid");
    var dlg = byId("fig-lightbox");
    var curIdx = 0;

    function showFig(i) {
      curIdx = (i + ATLAS_FIGURES.length) % ATLAS_FIGURES.length;
      var item = ATLAS_FIGURES[curIdx];
      setText("lightbox-title", item.tag + " \u00b7 " + item.title);
      setText("lightbox-caption", item.desc);
      var img = byId("lightbox-img");
      if (img) {
        img.src = item.src;
        img.alt = item.title;
      }
    }

    if (grid) {
      grid.replaceChildren();
      ATLAS_FIGURES.forEach(function (item, i) {
        var card = document.createElement("article");
        card.className = "gallery-card";

        var tw = document.createElement("div");
        tw.className = "gallery-thumb-wrap";
        var img = document.createElement("img");
        img.src = item.src;
        img.alt = item.title;
        img.loading = "lazy";
        tw.appendChild(img);

        var meta = document.createElement("div");
        meta.className = "gallery-meta";
        var tag = document.createElement("span");
        tag.className = "gallery-fig-tag";
        tag.textContent = item.tag;
        var h3 = document.createElement("h3");
        h3.className = "gallery-fig-title";
        h3.textContent = item.title;
        var p = document.createElement("p");
        p.className = "gallery-fig-desc";
        p.textContent = item.desc;

        meta.appendChild(tag);
        meta.appendChild(h3);
        meta.appendChild(p);
        card.appendChild(tw);
        card.appendChild(meta);

        card.addEventListener("click", function () {
          showFig(i);
          if (dlg && typeof dlg.showModal === "function") dlg.showModal();
        });
        grid.appendChild(card);
      });
    }

    var closeBtn = byId("lightbox-close");
    if (closeBtn && dlg) {
      closeBtn.addEventListener("click", function () { dlg.close(); });
      dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
    }
    var prevBtn = byId("lightbox-prev");
    var nextBtn = byId("lightbox-next");
    if (prevBtn) prevBtn.addEventListener("click", function () { showFig(curIdx - 1); });
    if (nextBtn) nextBtn.addEventListener("click", function () { showFig(curIdx + 1); });
    if (dlg) {
      dlg.addEventListener("keydown", function (e) {
        if (e.key === "ArrowLeft") { e.preventDefault(); showFig(curIdx - 1); }
        if (e.key === "ArrowRight") { e.preventDefault(); showFig(curIdx + 1); }
      });
    }

    var copyBtn = byId("copy-bib-btn");
    if (copyBtn) {
      copyBtn.addEventListener("click", function () {
        var bib = byId("bibtex-block");
        if (bib && navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(bib.textContent).then(function () {
            copyBtn.textContent = "Copied BibTeX \u2713";
            setTimeout(function () { copyBtn.textContent = "Copy BibTeX"; }, 1800);
          });
        }
      });
    }
  }

  function initScrollSpy() {
    if (!("IntersectionObserver" in window)) return;
    var links = {};
    document.querySelectorAll(".rail-link").forEach(function (a) {
      links[(a.getAttribute("href") || "").replace("#", "")] = a;
    });
    var ids = ["overview", "lab-atlas", "lab-interp", "lab-policies", "gallery", "citation"];
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting && links[en.target.id]) {
          Object.keys(links).forEach(function (k) { links[k].classList.remove("active"); });
          links[en.target.id].classList.add("active");
        }
      });
    }, { rootMargin: "-28% 0px -60% 0px" });
    ids.forEach(function (id) {
      var el = byId(id);
      if (el) obs.observe(el);
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    initHero();
    initLab1();
    initLab2();
    initLab3();
    initGalleryAndBib();
    initScrollSpy();

    if (typeof window.renderMathInElement === "function") {
      window.renderMathInElement(document.body, {
        delimiters: [
          { left: "$$", right: "$$", display: true },
          { left: "$", right: "$", display: false }
        ],
        throwOnError: false
      });
    }

    var last = performance.now();
    var heroVisible = true;
    var reduced = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    if ("IntersectionObserver" in window) {
      var visObs = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.target.id === "hero-atlas-canvas") heroVisible = en.isIntersecting;
        });
      }, { threshold: 0.01 });
      var hc = byId("hero-atlas-canvas");
      if (hc) visObs.observe(hc);
    }

    function loop(now) {
      var elapsed = now - last;
      if (reduced && elapsed < 250) { window.requestAnimationFrame(loop); return; }
      var dt = Math.min(0.05, Math.max(0.005, elapsed / 1000));
      last = now;
      if (!document.hidden && heroVisible) drawHero(dt);
      window.requestAnimationFrame(loop);
    }
    window.requestAnimationFrame(loop);

    window.addEventListener("resize", function () {
      renderLab1();
      renderLab2();
      renderLab3();
    });
    document.querySelectorAll("details").forEach(function (d) {
      d.addEventListener("toggle", function () {
        if (d.open) window.dispatchEvent(new Event("resize"));
      });
    });
  });
})();
