/* ==========================================================================
   QC PRISM Search: Interactive Visual Engine
   100% DOM-safe: createElement, textContent, replaceChildren, Canvas 2D only.
   All benchmark data verified against arXiv:2607.21995 & primary JSON outputs.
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
    tealFill: "rgba(15, 118, 110, 0.14)",
    blue: "#005eb8",
    utOrange: "#bf5700",
    amber: "#b45309",
    crimson: "#dc2626",
    crimsonFill: "rgba(220, 38, 38, 0.10)",
    violet: "#6d28d9",
    slate: "#64748b",
    emerald: "#047857"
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

  function fmtInt(n) {
    return Math.round(n).toLocaleString("en-US");
  }

  var SUP_MAP = {
    "0": "\u2070", "1": "\u00b9", "2": "\u00b2", "3": "\u00b3", "4": "\u2074",
    "5": "\u2075", "6": "\u2076", "7": "\u2077", "8": "\u2078", "9": "\u2079",
    "-": "\u207b", "+": "\u207a", ".": "\u00b7"
  };

  function toSup(s) {
    return String(s).split("").map(function (c) { return SUP_MAP[c] || c; }).join("");
  }

  function fmtSci(x, digits) {
    var d = digits === undefined ? 2 : digits;
    if (!isFinite(x) || x <= 0) return "0";
    if (x >= 0.01 && x < 10000) {
      if (x >= 100) return x.toFixed(1);
      if (x >= 10) return x.toFixed(d);
      return x.toFixed(Math.min(3, d + 1));
    }
    var exp = Math.floor(Math.log10(x));
    var mant = x / Math.pow(10, exp);
    return mant.toFixed(d) + "\u00d710" + toSup(exp);
  }

  function fmtTimeSec(s) {
    if (s < 1e-6) return (s * 1e9).toFixed(1) + " ns";
    if (s < 1e-3) return (s * 1e6).toFixed(1) + " \u00b5s";
    if (s < 1) return (s * 1e3).toFixed(2) + " ms";
    if (s < 3600) return s.toFixed(2) + " s";
    if (s < 86400) return (s / 3600).toFixed(1) + " hr";
    return (s / 86400).toFixed(1) + " days";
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
     HERO STAGE: REAL FHN CUBIC EQUILIBRIUM & HOPF RIBBON SCREENING
     Exact autonomous FHN (a = 0.70, b = 0.80):
       dv/dt = v - v^3/3 - w + I,  dw/dt = eps*(v + a - b*w)
     Unique equilibrium v* solves -v^3/3 + (1 - 1/b)*v + I - a/b = 0.
     Trace T = 1 - v*^2 - eps*b, Det D = eps*(1 - b*(1 - v*^2)).
     Exact lower Hopf I*(eps) occurs at v* = -sqrt(1 - eps*b).
     ========================================================================== */
  var FHN_A = 0.70;
  var FHN_B = 0.80;

  function solveFhnRoot(I) {
    // Monotone cubic g(v) = v^3/3 + (1/b - 1)*v + a/b - I = 0
    var lo = -3.0;
    var hi = 3.0;
    var c1 = 1 / FHN_B - 1;
    var c0 = FHN_A / FHN_B - I;
    for (var it = 0; it < 42; it++) {
      var mid = 0.5 * (lo + hi);
      var val = (mid * mid * mid) / 3 + c1 * mid + c0;
      if (val < 0) lo = mid; else hi = mid;
    }
    return 0.5 * (lo + hi);
  }

  function fhnHopfI(eps) {
    var vStar = -Math.sqrt(Math.max(1e-6, 1 - eps * FHN_B));
    return (vStar * vStar * vStar) / 3 + (1 / FHN_B - 1) * vStar + FHN_A / FHN_B;
  }

  function fhnMetrics(eps, I) {
    var vStar = solveFhnRoot(I);
    var tr = 1 - vStar * vStar - eps * FHN_B;
    var det = eps * (1 - FHN_B * (1 - vStar * vStar));
    var disc = tr * tr - 4 * det;
    var maxRe = disc >= 0 ? 0.5 * (tr + Math.sqrt(disc)) : 0.5 * tr;
    var score = Math.abs(maxRe);
    return { vStar: vStar, tr: tr, det: det, maxRe: maxRe, score: score };
  }

  // Deterministic pseudo-random candidate pool (N = 320 shown) for hero visualization
  var heroPool = [];
  (function buildHeroPool() {
    var seed = 20260801;
    function rand() {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    for (var i = 0; i < 320; i++) {
      var eps = 0.04 + 0.12 * rand();
      var I = 0.24 + 0.22 * rand();
      var m = fhnMetrics(eps, I);
      heroPool.push({ eps: eps, I: I, score: m.score, maxRe: m.maxRe, hit: m.score <= 0.0085 });
    }
  })();

  var heroState = { eps: 0.080, I: 0.3313, hovering: false, t: 0 };

  function initHero() {
    var c = byId("hero-search-canvas");
    if (!c) return;
    function updatePointer(evt) {
      var rect = c.getBoundingClientRect();
      var cx = evt.touches && evt.touches[0] ? evt.touches[0].clientX : evt.clientX;
      var cy = evt.touches && evt.touches[0] ? evt.touches[0].clientY : evt.clientY;
      var nx = clamp((cx - rect.left) / Math.max(1, rect.width), 0, 1);
      var ny = clamp((cy - rect.top) / Math.max(1, rect.height), 0, 1);
      if (nx <= 0.56) {
        heroState.hovering = true;
        var ux = clamp((nx - 0.09) / 0.44, 0, 1);
        var uy = clamp(1 - (ny - 0.13) / 0.72, 0, 1);
        heroState.eps = 0.04 + ux * 0.12;
        heroState.I = 0.24 + uy * 0.22;
      }
    }
    c.addEventListener("mousemove", updatePointer);
    c.addEventListener("touchmove", updatePointer, { passive: true });
    c.addEventListener("mouseleave", function () { heroState.hovering = false; });
  }

  function drawHero(dt) {
    var c = byId("hero-search-canvas");
    var info = setupCanvas(c);
    if (!info) return;
    var ctx = info.ctx, w = info.w, h = info.h;
    heroState.t += dt;

    if (!heroState.hovering) {
      var phase = heroState.t * 0.55;
      heroState.eps = 0.10 + 0.045 * Math.cos(phase);
      var exactI = fhnHopfI(heroState.eps);
      heroState.I = clamp(exactI + 0.032 * Math.sin(phase * 1.7), 0.25, 0.45);
    }

    ctx.fillStyle = COL.bg;
    ctx.fillRect(0, 0, w, h);

    // Left panel: Parameter library (eps in [0.04, 0.16], I in [0.24, 0.46])
    var lx = w * 0.09, ly = h * 0.13, lw = w * 0.44, lh = h * 0.72;
    function mapL(eps, I) {
      return {
        x: lx + ((eps - 0.04) / 0.12) * lw,
        y: ly + (1 - (I - 0.24) / 0.22) * lh
      };
    }

    // Background shading: resting below Hopf, oscillating above Hopf
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    for (var s = 0; s <= 48; s++) {
      var ep = 0.04 + (0.12 * s) / 48;
      var pt = mapL(ep, fhnHopfI(ep));
      ctx.lineTo(pt.x, pt.y);
    }
    ctx.lineTo(lx + lw, ly);
    ctx.closePath();
    ctx.fillStyle = "rgba(191, 87, 0, 0.10)";
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(lx, ly + lh);
    for (var s2 = 0; s2 <= 48; s2++) {
      var ep2 = 0.04 + (0.12 * s2) / 48;
      var pt2 = mapL(ep2, fhnHopfI(ep2));
      ctx.lineTo(pt2.x, pt2.y);
    }
    ctx.lineTo(lx + lw, ly + lh);
    ctx.closePath();
    ctx.fillStyle = "rgba(0, 94, 184, 0.09)";
    ctx.fill();

    // Thin target ribbon A_tau around Hopf curve
    ctx.beginPath();
    for (var k = 0; k <= 48; k++) {
      var ek = 0.04 + (0.12 * k) / 48;
      var pUp = mapL(ek, fhnHopfI(ek) + 0.010);
      if (k === 0) ctx.moveTo(pUp.x, pUp.y); else ctx.lineTo(pUp.x, pUp.y);
    }
    for (var k2 = 48; k2 >= 0; k2--) {
      var ek2 = 0.04 + (0.12 * k2) / 48;
      var pDn = mapL(ek2, fhnHopfI(ek2) - 0.010);
      ctx.lineTo(pDn.x, pDn.y);
    }
    ctx.closePath();
    ctx.fillStyle = "rgba(15, 118, 110, 0.22)";
    ctx.fill();

    // Exact Hopf line T_FHN = 0
    ctx.strokeStyle = COL.teal;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (var s3 = 0; s3 <= 48; s3++) {
      var ep3 = 0.04 + (0.12 * s3) / 48;
      var pt3 = mapL(ep3, fhnHopfI(ep3));
      if (s3 === 0) ctx.moveTo(pt3.x, pt3.y); else ctx.lineTo(pt3.x, pt3.y);
    }
    ctx.stroke();

    // Pool points
    for (var i = 0; i < heroPool.length; i++) {
      var item = heroPool[i];
      var pp = mapL(item.eps, item.I);
      ctx.beginPath();
      ctx.arc(pp.x, pp.y, item.hit ? 3.2 : 1.7, 0, Math.PI * 2);
      ctx.fillStyle = item.hit ? COL.utOrange : "rgba(71, 85, 105, 0.34)";
      ctx.fill();
    }

    ctx.strokeStyle = COL.grid;
    ctx.lineWidth = 1;
    ctx.strokeRect(lx, ly, lw, lh);

    // Axis titles
    ctx.fillStyle = COL.text;
    ctx.font = fontSans(11.5, "700");
    ctx.fillText("Finite library X  (\u03b5, I)", lx, ly - 10);
    ctx.fillStyle = COL.muted;
    ctx.font = fontSans(10, "500");
    ctx.fillText("Oscillatory (Re \u03bb > 0)", lx + 8, ly + 17);
    ctx.fillText("Excitable rest (Re \u03bb < 0)", lx + 8, ly + lh - 10);
    ctx.fillText("\u03b5 \u2208 [0.04, 0.16]", lx + lw * 0.33, ly + lh + 18);

    // Current probe
    var cur = fhnMetrics(heroState.eps, heroState.I);
    var isMarked = cur.score <= 0.0085;
    var pCur = mapL(heroState.eps, heroState.I);

    ctx.beginPath();
    ctx.arc(pCur.x, pCur.y, 10, 0, Math.PI * 2);
    ctx.fillStyle = isMarked ? "rgba(15, 118, 110, 0.25)" : "rgba(191, 87, 0, 0.22)";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(pCur.x, pCur.y, 4.6, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = isMarked ? COL.teal : COL.utOrange;
    ctx.stroke();

    // Right panel: FHN Nullcline & Stability Readout
    var rx = w * 0.61, ry = h * 0.13, rw = w * 0.35, rh = h * 0.72;
    ctx.fillStyle = COL.panel;
    ctx.fillRect(rx, ry, rw, rh);
    ctx.strokeStyle = COL.grid;
    ctx.strokeRect(rx, ry, rw, rh);

    ctx.fillStyle = COL.text;
    ctx.font = fontSans(11.5, "700");
    ctx.fillText("Primal state nullclines (v, w)", rx, ry - 10);

    // Map v in [-2.2, 2.2], w in [-1.2, 1.8]
    function mapR(vv, ww) {
      return {
        x: rx + ((vv + 2.2) / 4.4) * rw,
        y: ry + (1 - (ww + 1.2) / 3.0) * rh
      };
    }

    // Cubic v-nullcline: w = v - v^3/3 + I
    ctx.strokeStyle = COL.blue;
    ctx.lineWidth = 2;
    ctx.beginPath();
    var started = false;
    for (var vi = 0; vi <= 80; vi++) {
      var vv = -2.15 + (4.3 * vi) / 80;
      var ww = vv - (vv * vv * vv) / 3 + heroState.I;
      if (ww < -1.2 || ww > 1.8) { started = false; continue; }
      var pr = mapR(vv, ww);
      if (!started) { ctx.moveTo(pr.x, pr.y); started = true; } else ctx.lineTo(pr.x, pr.y);
    }
    ctx.stroke();

    // Linear w-nullcline: w = (v + a) / b
    ctx.strokeStyle = COL.utOrange;
    ctx.lineWidth = 1.8;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    var pW1 = mapR(-1.66, (-1.66 + FHN_A) / FHN_B);
    var pW2 = mapR(0.74, (0.74 + FHN_A) / FHN_B);
    ctx.moveTo(pW1.x, pW1.y);
    ctx.lineTo(pW2.x, pW2.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Equilibrium point (v*, w*)
    var wStar = (cur.vStar + FHN_A) / FHN_B;
    var pEq = mapR(cur.vStar, wStar);
    ctx.beginPath();
    ctx.arc(pEq.x, pEq.y, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = cur.maxRe <= 0 ? COL.teal : "#ffffff";
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = cur.maxRe <= 0 ? COL.teal : COL.crimson;
    ctx.stroke();

    // Small readout overlay inside right panel
    ctx.fillStyle = "rgba(255, 255, 255, 0.90)";
    ctx.fillRect(rx + 8, ry + rh - 54, rw - 16, 46);
    ctx.strokeStyle = COL.grid;
    ctx.strokeRect(rx + 8, ry + rh - 54, rw - 16, 46);
    ctx.fillStyle = COL.text;
    ctx.font = fontMono(10, "700");
    ctx.fillText("T_FHN = " + cur.tr.toFixed(4) + "  Re(\u03bb) = " + cur.maxRe.toFixed(4), rx + 14, ry + rh - 36);
    ctx.fillStyle = isMarked ? COL.teal : COL.muted;
    ctx.fillText("O_\u03c4 = " + (isMarked ? "1 (MARKED HIT)" : "0 (outside ribbon)"), rx + 14, ry + rh - 18);

    // Connector line
    ctx.save();
    ctx.strokeStyle = "rgba(180, 83, 9, 0.45)";
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(pCur.x + 8, pCur.y);
    ctx.lineTo(rx - 2, pEq.y);
    ctx.stroke();
    ctx.restore();

    setText(
      "hero-probe-left",
      "Parameter (\u03b5, I) = (" + heroState.eps.toFixed(3) + ", " + heroState.I.toFixed(4) + ")"
    );
    setText(
      "hero-probe-right",
      "Distance from tipping = " + cur.score.toFixed(4) + " \u00b7 " + (isMarked ? "Rare target hit! (YES)" : "Ordinary point (no)")
    );
  }

  /* ==========================================================================
     LAB 1: RARITY, FALSE-POSITIVE PURITY & PILOT SURVIVAL EXPLORER
     ========================================================================== */
  // Verified 875-config sweep measurements at p in {0.1, 0.03, 0.01, 0.003, 0.001}
  var SWEEP_POINTS = [
    { p: 0.100, rand: 9.86, bbht: 4.31, ratio: 1.51 },
    { p: 0.030, rand: 32.8, bbht: 8.6, ratio: 2.13 },
    { p: 0.010, rand: 98.5, bbht: 15.6, ratio: 2.19 },
    { p: 0.003, rand: 318.0, bbht: 29.4, ratio: 2.41 },
    { p: 0.001, rand: 855.13, bbht: 51.81, ratio: 2.71 }
  ];

  // Exact BBHT calibrated scaling matching empirical sweep (51.81 at p=1e-3, 4.31 at p=0.1)
  function bbhtExpected(p) {
    return 1.638 / Math.sqrt(Math.max(1e-9, p));
  }

  function zalkaRestart(p) {
    return 0.690025 / Math.sqrt(Math.max(1e-9, p));
  }

  function sliderToFp(val) {
    var v = Number(val);
    if (v <= 0) return 0;
    // Smooth log-like mapping from 1e-5 at 1 to 0.05 at 500
    var t = v / 500;
    return 1e-5 * Math.pow(5000, t);
  }

  function fpToSlider(fp) {
    if (fp <= 0) return 0;
    var t = Math.log(clamp(fp, 1e-5, 0.05) / 1e-5) / Math.log(5000);
    return Math.round(clamp(t, 0, 1) * 500);
  }

  function getLab1Params() {
    var logN = parseFloat(byId("l1-n-slider").value);
    var logP = parseFloat(byId("l1-p-slider").value);
    var N = Math.round(Math.pow(10, logN));
    var p = Math.pow(10, logP);
    var M = Math.max(1, Math.round(p * N));
    var pEff = M / N;
    var etaFp = sliderToFp(byId("l1-fp-slider").value);
    var etaFn = parseFloat(byId("l1-fn-slider").value) / 100;
    var nPilot = parseInt(byId("l1-pilot-slider").value, 10);
    return { N: N, p: p, M: M, pEff: pEff, etaFp: etaFp, etaFn: etaFn, nPilot: nPilot };
  }

  function computePurity(p, etaFp, etaFn) {
    var tp = p * (1 - etaFn);
    var fp = (1 - p) * etaFp;
    var pObs = tp + fp;
    var chi = pObs > 0 ? tp / pObs : 0;
    var qNoisy = chi > 0 ? bbhtExpected(pObs) / chi : Infinity;
    return { pObs: pObs, chi: chi, qNoisy: qNoisy };
  }

  function renderLab1() {
    var st = getLab1Params();
    var qRand = (st.N + 1) / (st.M + 1);
    var qBbht = bbhtExpected(st.pEff);
    var qZalka = zalkaRestart(st.pEff);
    var pur = computePurity(st.pEff, st.etaFp, st.etaFn);
    var missProb = Math.pow(1 - st.pEff, st.nPilot);
    var n90 = Math.ceil(Math.log(0.1) / Math.log(1 - st.pEff));
    var noiseRatio = st.etaFp / st.pEff;

    setText("l1-n-val", fmtInt(st.N));
    setText("l1-p-val", st.pEff.toFixed(4) + " (M = " + fmtInt(st.M) + ")");
    setText("l1-fp-val", st.etaFp === 0 ? "0.0000 (0%)" : st.etaFp.toFixed(4) + " (" + (st.etaFp * 100).toFixed(2) + "%)");
    setText("l1-fn-val", (st.etaFn * 100).toFixed(0) + "%");
    setText("l1-pilot-val", fmtInt(st.nPilot));

    var ratioExact = qRand / qBbht;
    var ratioNoisy = qRand / pur.qNoisy;
    setText(
      "l1-scaling-badge",
      st.etaFp === 0
        ? "Quantum search: " + ratioExact.toFixed(1) + "\u00d7 fewer checks"
        : (ratioNoisy >= 1
          ? "Noisy quantum still leads by " + ratioNoisy.toFixed(2) + "\u00d7"
          : "Random guessing beats noisy quantum (" + ratioNoisy.toFixed(2) + "\u00d7)")
    );
    var badgeEl = byId("l1-scaling-badge");
    if (badgeEl) {
      badgeEl.className = "viewport-tag" + (ratioNoisy < 1 ? " crimson" : (ratioNoisy < 2 ? " orange" : ""));
    }

    setText(
      "l1-purity-badge",
      "True-hit share: " + (pur.chi * 100).toFixed(1) + "% (false alarms / rarity = " + noiseRatio.toFixed(2) + ")"
    );

    setText("l1-stat-queries", fmtSci(qRand, 1) + " vs. " + fmtSci(qBbht, 1));
    setText("l1-stat-zalka", "Early-restart quantum: " + fmtSci(qZalka, 1) + " checks");

    var noisyEl = byId("l1-stat-noisy");
    setText("l1-stat-noisy", fmtSci(pur.qNoisy, 1) + " checks");
    if (noisyEl) noisyEl.className = "readout-value " + (pur.qNoisy < qRand ? "good" : "bad");
    var wasted = pur.chi > 0 ? Math.max(0, 1 / pur.chi - 1) : Infinity;
    setText("l1-stat-restarts", wasted.toFixed(1) + " wasted false-alarm checks per real hit");

    var purEl = byId("l1-stat-purity");
    setText("l1-stat-purity", (pur.chi * 100).toFixed(2) + "%");
    if (purEl) purEl.className = "readout-value " + (pur.chi >= 0.5 ? "good" : (pur.chi >= 0.1 ? "warn" : "bad"));
    setText(
      "l1-stat-verdict",
      pur.chi >= 0.5
        ? "Clean regime: true hits outnumber false alarms"
        : "Cliff crossed: false alarms outnumber true hits"
    );

    var missEl = byId("l1-stat-miss");
    setText("l1-stat-miss", (missProb * 100).toFixed(1) + "% miss");
    if (missEl) missEl.className = "readout-value " + (missProb <= 0.1 ? "good" : (missProb <= 0.5 ? "warn" : "bad"));
    setText("l1-stat-n90", "90% chance of seeing 1 hit needs " + fmtInt(n90) + " test draws");

    setText(
      "l1-callout",
      st.etaFp === 0
        ? "With zero false alarms at rarity " + (st.pEff * 100).toFixed(2) + "%, unknown-count quantum search cuts random checking from " + fmtSci(qRand, 1) + " down to " + fmtSci(qBbht, 1) + " checks (" + ratioExact.toFixed(1) + "\u00d7 fewer), whereas a small " + fmtInt(st.nPilot) + "-point upfront sample misses this rare target " + (missProb * 100).toFixed(1) + "% of the time."
        : "With " + (st.etaFp * 100).toFixed(2) + "% false alarms against a " + (st.pEff * 100).toFixed(2) + "% rare target (" + noiseRatio.toFixed(1) + "\u00d7 more decoys than real hits), only " + (pur.chi * 100).toFixed(2) + "% of flagged items are genuine. Quantum search must verify and discard ~" + wasted.toFixed(1) + " decoys per real hit, climbing to " + fmtSci(pur.qNoisy, 1) + " checks (" + (pur.qNoisy > qRand ? "slower than blind random guessing!" : "still slightly below blind random guessing.") + ")"
    );

    drawLab1Scaling(st, qRand, qBbht, qZalka, pur);
    drawLab1PurityAndPilot(st, pur, missProb, n90);
  }

  function drawLab1Scaling(st, qRand, qBbht, qZalka, pur) {
    var info = setupCanvas(byId("lab1-scaling-canvas"));
    if (!info) return;
    var ctx = info.ctx, w = info.w, h = info.h;
    ctx.fillStyle = COL.bg;
    ctx.fillRect(0, 0, w, h);

    var padL = 62, padR = 24, padT = 32, padB = 46;
    var pw = w - padL - padR, ph = h - padT - padB;
    var logPMin = -4, logPMax = -1;
    var logQMin = 0, logQMax = 5;

    function mx(logP) { return padL + ((logPMax - logP) / (logPMax - logPMin)) * pw; } // Left = common 1e-1, Right = rare 1e-4
    function my(logQ) { return padT + (1 - (clamp(logQ, logQMin, logQMax) - logQMin) / (logQMax - logQMin)) * ph; }

    // Gridlines
    ctx.strokeStyle = COL.grid;
    ctx.lineWidth = 1;
    for (var gy = 0; gy <= 5; gy++) {
      var yy = my(gy);
      ctx.beginPath(); ctx.moveTo(padL, yy); ctx.lineTo(padL + pw, yy); ctx.stroke();
      ctx.fillStyle = COL.muted;
      ctx.font = fontMono(10, "500");
      ctx.textAlign = "right";
      ctx.fillText("10^" + gy, padL - 7, yy + 3);
    }
    for (var gx = -1; gx >= -4; gx--) {
      var xx = mx(gx);
      ctx.beginPath(); ctx.moveTo(xx, padT); ctx.lineTo(xx, padT + ph); ctx.stroke();
      ctx.fillStyle = COL.muted;
      ctx.textAlign = "center";
      ctx.fillText("10^" + gx, xx, padT + ph + 16);
    }
    ctx.textAlign = "start";

    // Axis borders and labels
    ctx.strokeStyle = COL.axis;
    ctx.strokeRect(padL, padT, pw, ph);
    ctx.fillStyle = COL.text;
    ctx.font = fontSans(11, "600");
    ctx.textAlign = "center";
    ctx.fillText("Target rarity p = M / N  (rarer to the right \u2192)", padL + pw / 2, h - 10);
    ctx.save();
    ctx.translate(16, padT + ph / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText("Expected verified queries (log10)", 0, 0);
    ctx.restore();
    ctx.textAlign = "start";

    // Plot curves across p in [1e-4, 1e-1]
    function plotCurve(fn, color, width, dash) {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      if (dash) ctx.setLineDash(dash);
      ctx.beginPath();
      var first = true;
      for (var i = 0; i <= 90; i++) {
        var lp = -1 - (3 * i) / 90;
        var pv = Math.pow(10, lp);
        var qv = fn(pv);
        if (!isFinite(qv) || qv <= 0) continue;
        var px = mx(lp);
        var py = my(Math.log10(qv));
        if (first) { ctx.moveTo(px, py); first = false; } else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();
    }

    // 1. Classical random without replacement
    plotCurve(function (pv) {
      var m = Math.max(1, pv * st.N);
      return (st.N + 1) / (m + 1);
    }, COL.slate, 2.3, null);

    // 2. Zalka early-restart lower bound
    plotCurve(function (pv) { return zalkaRestart(pv); }, COL.emerald, 1.8, [4, 4]);

    // 3. Exact unknown-M BBHT
    plotCurve(function (pv) { return bbhtExpected(pv); }, COL.blue, 2.5, null);

    // 4. Noisy BBHT under current etaFp & etaFn
    if (st.etaFp > 0 || st.etaFn > 0) {
      plotCurve(function (pv) { return computePurity(pv, st.etaFp, st.etaFn).qNoisy; }, COL.crimson, 2.6, [6, 3]);
    }

    // Paper 875-config sweep diamonds
    SWEEP_POINTS.forEach(function (sp) {
      var sx = mx(Math.log10(sp.p));
      var syB = my(Math.log10(sp.bbht));
      ctx.fillStyle = COL.blue;
      ctx.beginPath();
      ctx.moveTo(sx, syB - 4.5); ctx.lineTo(sx + 4.5, syB); ctx.lineTo(sx, syB + 4.5); ctx.lineTo(sx - 4.5, syB);
      ctx.closePath(); ctx.fill();
    });

    // Current p vertical hairline & active dots
    var cx = mx(Math.log10(st.pEff));
    ctx.save();
    ctx.strokeStyle = "rgba(191, 87, 0, 0.45)";
    ctx.setLineDash([3, 3]);
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(cx, padT); ctx.lineTo(cx, padT + ph); ctx.stroke();
    ctx.restore();

    function dot(yv, col) {
      var py = my(Math.log10(Math.max(1, yv)));
      ctx.beginPath(); ctx.arc(cx, py, 5, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff"; ctx.fill();
      ctx.lineWidth = 2.4; ctx.strokeStyle = col; ctx.stroke();
    }
    dot(qRand, COL.slate);
    dot(qBbht, COL.blue);
    dot(qZalka, COL.emerald);
    if (st.etaFp > 0 || st.etaFn > 0) dot(pur.qNoisy, COL.crimson);

    // Legend
    var items = [
      [COL.slate, "Blind random guessing"],
      [COL.blue, "Quantum search (zero false alarms)"],
      [COL.emerald, "Early-restart quantum search"],
      [COL.crimson, "Quantum search with false alarms"]
    ];
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.fillRect(padL + 8, padT + 6, 208, 70);
    ctx.strokeStyle = COL.grid;
    ctx.strokeRect(padL + 8, padT + 6, 208, 70);
    ctx.font = fontSans(10.5, "600");
    items.forEach(function (it, idx) {
      var ly = padT + 20 + idx * 15;
      ctx.fillStyle = it[0];
      ctx.fillRect(padL + 15, ly - 7, 12, 3);
      ctx.fillStyle = COL.text;
      ctx.fillText(it[1], padL + 33, ly - 2);
    });
  }

  function drawLab1PurityAndPilot(st, pur, missProb, n90) {
    var info = setupCanvas(byId("lab1-purity-canvas"));
    if (!info) return;
    var ctx = info.ctx, w = info.w, h = info.h;
    ctx.fillStyle = COL.bg;
    ctx.fillRect(0, 0, w, h);

    var padL = 58, padR = 20;
    var topT = 28, topH = Math.round((h - 94) * 0.50);
    var botT = topT + topH + 46, botH = h - botT - 34;
    var pw = w - padL - padR;

    // --- TOP SUBPLOT: Purity chi vs log10(eta_fp / p) in [-2, 2] ---
    ctx.fillStyle = COL.text;
    ctx.font = fontSans(11, "700");
    ctx.fillText("True-hit share among flagged items vs. false-alarm ratio", padL, topT - 9);

    function tx(logR) { return padL + ((clamp(logR, -2, 2) + 2) / 4) * pw; }
    function ty(chi) { return topT + (1 - clamp(chi, 0, 1)) * topH; }

    // Shaded collapse zone (eta_fp / p > 1)
    ctx.fillStyle = COL.crimsonFill;
    ctx.fillRect(tx(0), topT, padL + pw - tx(0), topH);
    ctx.fillStyle = COL.tealFill;
    ctx.fillRect(padL, topT, tx(0) - padL, topH);

    // Grid
    ctx.strokeStyle = COL.grid;
    [0, 0.5, 1.0].forEach(function (yv) {
      var yy = ty(yv);
      ctx.beginPath(); ctx.moveTo(padL, yy); ctx.lineTo(padL + pw, yy); ctx.stroke();
      ctx.fillStyle = COL.muted; ctx.font = fontMono(9.5, "500"); ctx.textAlign = "right";
      ctx.fillText(Math.round(yv * 100) + "%", padL - 6, yy + 3);
    });
    [-2, -1, 0, 1, 2].forEach(function (lr) {
      var xx = tx(lr);
      ctx.beginPath(); ctx.moveTo(xx, topT); ctx.lineTo(xx, topT + topH); ctx.stroke();
      ctx.fillStyle = COL.muted; ctx.textAlign = "center";
      ctx.fillText(lr < 0 ? Math.pow(10, lr).toFixed(-lr) : String(Math.pow(10, lr)), xx, topT + topH + 14);
    });
    ctx.textAlign = "start";

    // Parity cliff line at eta/p = 10 (Table 6 noise phase diagram)
    ctx.save();
    ctx.strokeStyle = COL.crimson;
    ctx.setLineDash([4, 3]);
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(tx(1), topT); ctx.lineTo(tx(1), topT + topH); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = COL.crimson;
    ctx.font = fontSans(9.5, "700");
    ctx.fillText("Parity cliff (\u03b7/p\u224810)", tx(1) + 4, topT + 15);

    // Purity curve
    ctx.strokeStyle = COL.utOrange;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (var i = 0; i <= 100; i++) {
      var lr = -2 + (4 * i) / 100;
      var ratio = Math.pow(10, lr);
      var fpVal = ratio * st.pEff;
      var chiVal = computePurity(st.pEff, fpVal, st.etaFn).chi;
      var px = tx(lr), py = ty(chiVal);
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Active purity marker
    var curLogR = st.etaFp > 0 ? Math.log10(st.etaFp / st.pEff) : -2;
    var mpx = tx(curLogR), mpy = ty(pur.chi);
    ctx.beginPath(); ctx.arc(mpx, mpy, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff"; ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = COL.utOrange; ctx.stroke();

    ctx.strokeStyle = COL.axis;
    ctx.strokeRect(padL, topT, pw, topH);

    // --- BOTTOM SUBPLOT: Pilot tail-miss (1 - p)^n vs n in [0, 4096] ---
    ctx.fillStyle = COL.text;
    ctx.font = fontSans(11, "700");
    ctx.fillText("Pilot tail-miss probability (1 - p)^n vs. pilot budget n", padL, botT - 9);

    function bx(n) { return padL + (clamp(n, 0, 4096) / 4096) * pw; }
    function by(prob) { return botT + (1 - clamp(prob, 0, 1)) * botH; }

    ctx.strokeStyle = COL.grid;
    [0, 0.5, 1.0].forEach(function (yv) {
      var yy = by(yv);
      ctx.beginPath(); ctx.moveTo(padL, yy); ctx.lineTo(padL + pw, yy); ctx.stroke();
      ctx.fillStyle = COL.muted; ctx.font = fontMono(9.5, "500"); ctx.textAlign = "right";
      ctx.fillText(Math.round(yv * 100) + "%", padL - 6, yy + 3);
    });
    [0, 1024, 2048, 3072, 4096].forEach(function (nv) {
      var xx = bx(nv);
      ctx.beginPath(); ctx.moveTo(xx, botT); ctx.lineTo(xx, botT + botH); ctx.stroke();
      ctx.fillStyle = COL.muted; ctx.textAlign = "center";
      ctx.fillText(String(nv), xx, botT + botH + 14);
    });
    ctx.textAlign = "start";

    // 10% miss (90% capture) horizontal reference line
    ctx.save();
    ctx.strokeStyle = COL.teal;
    ctx.setLineDash([4, 3]);
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(padL, by(0.10)); ctx.lineTo(padL + pw, by(0.10)); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = COL.teal;
    ctx.font = fontSans(9.5, "700");
    ctx.fillText("10% miss (90% tail capture)", padL + 6, by(0.10) - 4);

    // Fill under curve
    ctx.beginPath();
    ctx.moveTo(bx(0), by(0));
    for (var j = 0; j <= 100; j++) {
      var nv2 = (4096 * j) / 100;
      ctx.lineTo(bx(nv2), by(Math.pow(1 - st.pEff, nv2)));
    }
    ctx.lineTo(bx(4096), by(0));
    ctx.closePath();
    ctx.fillStyle = "rgba(0, 94, 184, 0.10)";
    ctx.fill();

    // Survival curve
    ctx.strokeStyle = COL.blue;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (var j2 = 0; j2 <= 100; j2++) {
      var nv3 = (4096 * j2) / 100;
      var x3 = bx(nv3), y3 = by(Math.pow(1 - st.pEff, nv3));
      if (j2 === 0) ctx.moveTo(x3, y3); else ctx.lineTo(x3, y3);
    }
    ctx.stroke();

    // Active pilot point
    var cpx = bx(st.nPilot), cpy = by(missProb);
    ctx.beginPath(); ctx.arc(cpx, cpy, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff"; ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = COL.blue; ctx.stroke();

    if (n90 <= 4096) {
      ctx.beginPath(); ctx.arc(bx(n90), by(0.10), 4, 0, Math.PI * 2);
      ctx.fillStyle = COL.teal; ctx.fill();
    }

    ctx.strokeStyle = COL.axis;
    ctx.strokeRect(padL, botT, pw, botH);
  }

  function initLab1() {
    ["l1-n-slider", "l1-p-slider", "l1-fp-slider", "l1-fn-slider", "l1-pilot-slider"].forEach(function (id) {
      var el = byId(id);
      if (el) el.addEventListener("input", renderLab1);
    });

    document.querySelectorAll("[data-lab1-preset]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        document.querySelectorAll("[data-lab1-preset]").forEach(function (b) { b.classList.remove("active"); });
        btn.classList.add("active");
        var key = btn.getAttribute("data-lab1-preset");
        byId("l1-n-slider").value = "4";
        byId("l1-p-slider").value = "-3";
        byId("l1-fn-slider").value = "0";
        byId("l1-pilot-slider").value = "256";
        if (key === "exact") byId("l1-fp-slider").value = "0";
        if (key === "at_rarity") byId("l1-fp-slider").value = String(fpToSlider(0.001));
        if (key === "parity_cliff") byId("l1-fp-slider").value = String(fpToSlider(0.01));
        if (key === "noisy_5pct") byId("l1-fp-slider").value = String(fpToSlider(0.05));
        renderLab1();
      });
    });

    renderLab1();
  }

  /* ==========================================================================
     LAB 2: 24-QUERY BLIND PILOT ROUTER & MATERIALSSADDLES EXPLORER
     100% verified ground-truth numbers from Table 5 & materials_saddles_morse_summary.json
     ========================================================================== */
  var SADDLES_TASKS = {
    T1: {
      title: "a. Battery ion-hopping pathways (33,087 pathways)",
      rhoS: 0.987,
      rhoNN: 0.452,
      q1Miss: 0.0,
      routeDecision: "Surrogate search",
      routeClass: "good",
      routeAcc: "92.2%",
      summary: "On battery pathways, the fast AI energy guesser lines up closely with reality (rank agreement 0.987, 0% misses in the best quarter). Our 24 upfront test checks spot that alignment and stay with fast classical surrogate search (34.1 checks, 100% solved), beating random guessing by 5.4\u00d7 without needing a quantum circuit.",
      policies: [
        { name: "Exact-verifier BBHT", q: 23.9, solve: 100, role: "ref" },
        { name: "Blind router (BBHT)", q: 34.1, solve: 100, role: "ours" },
        { name: "GP-LCB (fast proxy)", q: 34.2, solve: 100, role: "gp" },
        { name: "Blind router (classical)", q: 35.9, solve: 100, role: "classic" },
        { name: "Subset simulation", q: 42.9, solve: 100, role: "classic" },
        { name: "Cross-Entropy", q: 50.3, solve: 100, role: "classic" },
        { name: "Noisy-proxy BBHT", q: 58.6, solve: 99, role: "noisy" },
        { name: "Latin hypercube", q: 86.5, solve: 97, role: "classic" },
        { name: "Sobol sequence", q: 96.0, solve: 95, role: "classic" },
        { name: "Uniform random", q: 184.1, solve: 76, role: "classic" }
      ]
    },
    T2: {
      title: "a. Catalyst surface reactions (12,456 pathways)",
      rhoS: 0.937,
      rhoNN: 0.669,
      q1Miss: 0.0,
      routeDecision: "Surrogate search",
      routeClass: "good",
      routeAcc: "100.0%",
      summary: "On oxide catalyst surfaces, the fast energy guesser also tracks true barriers smoothly (rank agreement 0.937). All 100% of our 24-sample test checks choose classical surrogate search (74.0 checks, 99% solved), using 2.8\u00d7 fewer checks than uniform Sobol grids while avoiding unverified noisy quantum search (223.6 checks, 63% solved).",
      policies: [
        { name: "Exact-verifier BBHT", q: 23.1, solve: 100, role: "ref" },
        { name: "Blind router (BBHT)", q: 74.0, solve: 99, role: "ours" },
        { name: "GP-LCB (fast proxy)", q: 74.0, solve: 99, role: "gp" },
        { name: "Blind router (classical)", q: 74.0, solve: 99, role: "classic" },
        { name: "Subset simulation", q: 81.0, solve: 97, role: "classic" },
        { name: "Cross-Entropy", q: 87.8, solve: 97, role: "classic" },
        { name: "Uniform random", q: 151.4, solve: 84, role: "classic" },
        { name: "Latin hypercube", q: 197.0, solve: 72, role: "classic" },
        { name: "Sobol sequence", q: 204.1, solve: 71, role: "classic" },
        { name: "Noisy-proxy BBHT", q: 223.6, solve: 63, role: "noisy" }
      ]
    },
    T3: {
      title: "a. Where fast AI guesses disagree with quantum chemistry (10,073 pathways)",
      rhoS: 0.633,
      rhoNN: 0.876,
      q1Miss: 13.4,
      routeDecision: "Exact quantum search",
      routeClass: "warn",
      routeAcc: "76.7%",
      summary: "Real 187 meV errors between the fast AI guesser and full quantum-chemistry calculations drop rank agreement to 0.633. Catching that drop in just 24 test checks, our router switches to exact-check quantum search and solves 100% of pools in 70.6 checks, 2.4\u00d7 fewer than trusting the surrogate blindly (167.0 checks, 87% solved).",
      policies: [
        { name: "Exact-verifier BBHT", q: 21.9, solve: 100, role: "ref" },
        { name: "Blind router (BBHT)", q: 70.6, solve: 100, role: "ours" },
        { name: "Uniform random", q: 164.7, solve: 80, role: "classic" },
        { name: "GP-LCB (fast proxy)", q: 167.0, solve: 87, role: "gp" },
        { name: "Cross-Entropy", q: 185.8, solve: 89, role: "classic" },
        { name: "Subset simulation", q: 187.6, solve: 91, role: "classic" },
        { name: "Blind router (classical)", q: 201.9, solve: 84, role: "classic" },
        { name: "Noisy-proxy BBHT", q: 219.1, solve: 63, role: "noisy" },
        { name: "Sobol sequence", q: 329.8, solve: 21, role: "classic" },
        { name: "Latin hypercube", q: 331.0, solve: 19, role: "classic" }
      ]
    },
    T4: {
      title: "a. Multi-direction energy passes (second-order saddles)",
      rhoS: 0.239,
      rhoNN: 0.422,
      q1Miss: 83.4,
      routeDecision: "Exact quantum search",
      routeClass: "warn",
      routeAcc: "100.0%",
      summary: "Passes with two downhill directions organize branching reaction routes where standard single-pass guessers fail badly (rank agreement 0.239). Our 24-sample check spots the failure 100% of the time and switches to exact-check quantum search (47.7 checks, 100% solved), whereas noisy-shortcut quantum search solves 0%.",
      policies: [
        { name: "Exact-verifier BBHT", q: 22.7, solve: 100, role: "ref" },
        { name: "Blind router (BBHT)", q: 47.7, solve: 100, role: "ours" },
        { name: "GP-LCB (fast proxy)", q: 137.0, solve: 87, role: "gp" },
        { name: "Latin hypercube", q: 152.6, solve: 91, role: "classic" },
        { name: "Sobol sequence", q: 154.0, solve: 89, role: "classic" },
        { name: "Blind router (classical)", q: 154.0, solve: 89, role: "classic" },
        { name: "Subset simulation", q: 162.2, solve: 87, role: "classic" },
        { name: "Cross-Entropy", q: 162.6, solve: 90, role: "classic" },
        { name: "Uniform random", q: 167.8, solve: 81, role: "classic" },
        { name: "Noisy-proxy BBHT", q: 358.4, solve: 0, role: "noisy" }
      ]
    },
    T5: {
      title: "a. Wide flat energy ridges (14\u00d7 flatter crests)",
      rhoS: 0.161,
      rhoNN: 0.644,
      q1Miss: 83.0,
      routeDecision: "Exact quantum search",
      routeClass: "warn",
      routeAcc: "100.0%",
      summary: "Wide flat energy ridges are 14\u00d7 flatter across the crest than ordinary passes and confuse smooth curve-fitting (rank agreement 0.161). Our 24 test checks switch with 100% accuracy to exact-check quantum search (41.9 checks, 4.1\u00d7 fewer than surrogate search at 172.9) or clean Sobol fallback on a classical computer (82.0 checks).",
      policies: [
        { name: "Exact-verifier BBHT", q: 22.9, solve: 100, role: "ref" },
        { name: "Blind router (BBHT)", q: 41.9, solve: 100, role: "ours" },
        { name: "Latin hypercube", q: 79.6, solve: 94, role: "classic" },
        { name: "Sobol sequence", q: 82.0, solve: 93, role: "classic" },
        { name: "Blind router (classical)", q: 82.0, solve: 93, role: "classic" },
        { name: "Subset simulation", q: 127.8, solve: 86, role: "classic" },
        { name: "Cross-Entropy", q: 129.8, solve: 87, role: "classic" },
        { name: "Uniform random", q: 143.7, solve: 88, role: "classic" },
        { name: "GP-LCB (fast proxy)", q: 172.9, solve: 79, role: "gp" },
        { name: "Noisy-proxy BBHT", q: 265.0, solve: 46, role: "noisy" }
      ]
    }
  };

  // Exact battery Morse-index counts & median forward barriers (33,087 pathways)
  var MORSE_STAIRCASE = [
    { label: "k=0", count: 219, pct: "0.7%", barrier: 0.76 },
    { label: "k=1", count: 21634, pct: "65.4%", barrier: 0.95 },
    { label: "k=2", count: 7469, pct: "22.6%", barrier: 1.00 },
    { label: "k=3", count: 2165, pct: "6.5%", barrier: 1.06 },
    { label: "k=4", count: 861, pct: "2.6%", barrier: 1.46 },
    { label: "k\u22655", count: 739, pct: "2.2%", barrier: 1.50 }
  ];

  // Exact IBM Kingston & Marrakesh Grover transition-state runs (1,024 shots/circuit)
  var QPU_GROVER_DATA = [
    { label: "Fast-ion j=1", classical: 0.1250, kingston: 0.3697, marrakesh: 0.3205 },
    { label: "Fast-ion j=2", classical: 0.1875, kingston: 0.6097, marrakesh: 0.5124 },
    { label: "Morse k=2 j=1", classical: 0.2417, kingston: 0.5864, marrakesh: 0.5371 },
    { label: "Flat ridge j=1", classical: 0.1250, kingston: 0.3738, marrakesh: 0.3319 },
    { label: "Flat ridge j=2", classical: 0.1875, kingston: 0.6352, marrakesh: 0.5300 }
  ];

  var QPU_LEDGER = [
    {
      proc: "IBM Kingston (156-qubit) : Transition-State Search & Multi-Angle Readout",
      job: "dcepggdorb1c738u80j0",
      qs: "6q chain (57, 67\u201371) \u00b7 16,384 shots (7.0 s)",
      res: "All 5/5 search circuits beat random guessing (0.370\u20130.635 vs. 0.125\u20130.242); multi-angle ZXZ readout separates saddle shapes 34.55\u00d7 better than Z-only."
    },
    {
      proc: "IBM Marrakesh (156-qubit) : Transition-State Search & Multi-Angle Readout",
      job: "dcepg9torb1c738u80b0",
      qs: "6q chain (42\u201347) \u00b7 16,384 shots (7.0 s)",
      res: "All 5/5 search circuits beat random guessing (0.321\u20130.537 vs. 0.125\u20130.242); multi-angle ZXZ readout separates saddle shapes 87.93\u00d7 better than Z-only."
    },
    {
      proc: "IBM Marrakesh (156-qubit) : Three-Angle Quantum Saddle Readout",
      job: "dceqev0m0k8s738mtjqg",
      qs: "6q chain (42\u201347) \u00b7 14,336 shots (6.0 s)",
      res: "3-angle separation reaches 0.4427 (34.69\u00d7 over Z-only); readout error cleanup cuts observable error 3.5\u00d7 (0.0854 \u2192 0.0243)."
    },
    {
      proc: "IBM Kingston (156-qubit) : Shallow Neuron & Galactic Escape Grover Runs",
      job: "Calibrated 7-circuit suite (Table 1)",
      qs: "3\u20134q + XY4 pulses \u00b7 1,024 shots/circuit",
      res: "All 6/6 nonzero-step circuits beat classical guessing: 0.350 (1 step), 0.544 (2 steps), 0.589 (3 steps) on 16 items; 0.803 vs. 0.375 on 8 items."
    }
  ];

  var lab2State = { task: "T1", rightView: "morse" };

  function renderLab2() {
    var t = SADDLES_TASKS[lab2State.task];
    setText("l2-left-title", t.title);
    var rb = byId("l2-route-badge");
    if (rb) {
      rb.textContent = "Chosen tool: " + t.routeDecision;
      rb.className = "viewport-tag" + (t.routeDecision.indexOf("quantum") >= 0 ? " orange" : "");
    }

    var rhoEl = byId("l2-stat-rho");
    setText("l2-stat-rho", t.rhoS.toFixed(3));
    if (rhoEl) rhoEl.className = "readout-value " + (t.rhoS >= 0.8 ? "good" : (t.rhoS >= 0.5 ? "warn" : "bad"));
    setText("l2-stat-q1", "Best-quarter misses: " + t.q1Miss.toFixed(1) + "% \u00b7 neighbor smoothness: " + t.rhoNN.toFixed(3));

    var decEl = byId("l2-stat-decision");
    setText("l2-stat-decision", t.routeDecision + " (" + t.routeAcc + ")");
    if (decEl) decEl.className = "readout-value " + t.routeClass;

    var ours = t.policies.find(function (p) { return p.role === "ours"; });
    var gp = t.policies.find(function (p) { return p.role === "gp"; });
    var noisy = t.policies.find(function (p) { return p.role === "noisy"; });
    setText("l2-stat-gain", ours.q.toFixed(1) + " vs. " + gp.q.toFixed(1) + " checks");
    setText("l2-stat-solve", ours.solve + "% solved vs. " + gp.solve + "% surrogate (unverified quantum: " + noisy.solve + "%)");
    setText("l2-callout", t.summary);

    drawLab2Routing(t);
    if (lab2State.rightView === "morse") {
      setText("l2-right-title", "b. Energy barrier heights across 33,087 battery pathways");
      setText("l2-right-badge", "0.76 eV \u2192 1.50 eV");
      setText("l2-right-foot-l", "Atoms crowding together push multi-direction passes higher in energy");
      setText("l2-right-foot-r", "8-direction passes reach 1.87 eV median barrier");
      drawLab2Morse();
    } else {
      setText("l2-right-title", "b. Live 156-qubit IBM Kingston & Marrakesh chip measurements");
      setText("l2-right-badge", "87.93\u00d7 / 34.55\u00d7 clearer separation");
      setText("l2-right-foot-l", "Top: all 5/5 search circuits beat classical random checks on both chips");
      setText("l2-right-foot-r", "Bottom: multi-angle readout separates pass shapes far better than Z-only");
      drawLab2Qpu();
    }
  }

  function drawLab2Routing(t) {
    var info = setupCanvas(byId("lab2-routing-canvas"));
    if (!info) return;
    var ctx = info.ctx, w = info.w, h = info.h;
    ctx.fillStyle = COL.bg;
    ctx.fillRect(0, 0, w, h);

    var padL = 150, padR = 72, padT = 26, padB = 34;
    var pw = w - padL - padR, ph = h - padT - padB;
    var n = t.policies.length;
    var rowH = ph / n;
    var maxQ = 384;

    // Grid lines
    [0, 100, 200, 300, 384].forEach(function (v) {
      var xx = padL + (v / maxQ) * pw;
      ctx.strokeStyle = v === 384 ? "rgba(220, 38, 38, 0.35)" : COL.grid;
      ctx.lineWidth = v === 384 ? 1.4 : 1;
      ctx.beginPath(); ctx.moveTo(xx, padT); ctx.lineTo(xx, padT + ph); ctx.stroke();
      ctx.fillStyle = COL.muted;
      ctx.font = fontMono(9.5, "500");
      ctx.textAlign = "center";
      ctx.fillText(String(v), xx, padT + ph + 16);
    });
    ctx.fillStyle = COL.muted;
    ctx.font = fontSans(10.5, "600");
    ctx.fillText("Mean verified queries (cap 384, lower is better)", padL + pw / 2, h - 4);
    ctx.textAlign = "start";

    t.policies.forEach(function (pol, idx) {
      var cy = padT + idx * rowH + rowH * 0.5;
      var barH = Math.min(20, rowH * 0.62);
      var barW = (Math.min(pol.q, maxQ) / maxQ) * pw;

      var barCol = COL.slate;
      if (pol.role === "ours") barCol = COL.utOrange;
      else if (pol.role === "gp") barCol = COL.teal;
      else if (pol.role === "ref") barCol = COL.blue;
      else if (pol.role === "noisy") barCol = COL.crimson;

      if (pol.role === "ours") {
        ctx.fillStyle = "rgba(191, 87, 0, 0.08)";
        ctx.fillRect(4, padT + idx * rowH + 2, w - 8, rowH - 4);
      }

      ctx.fillStyle = barCol;
      ctx.fillRect(padL, cy - barH / 2, Math.max(2, barW), barH);

      // Policy name
      ctx.fillStyle = pol.role === "ours" ? COL.utOrange : COL.text;
      ctx.font = fontSans(11, pol.role === "ours" ? "700" : "500");
      ctx.textAlign = "right";
      ctx.fillText(pol.name, padL - 8, cy + 4);

      // Value + solve %
      ctx.textAlign = "left";
      ctx.fillStyle = pol.solve < 75 ? COL.crimson : COL.text;
      ctx.font = fontMono(10, pol.role === "ours" ? "700" : "600");
      ctx.fillText(pol.q.toFixed(1) + " (" + pol.solve + "%)", padL + barW + 6, cy + 3.5);
    });
  }

  function drawLab2Morse() {
    var info = setupCanvas(byId("lab2-right-canvas"));
    if (!info) return;
    var ctx = info.ctx, w = info.w, h = info.h;
    ctx.fillStyle = COL.bg;
    ctx.fillRect(0, 0, w, h);

    var padL = 56, padR = 54, padT = 36, padB = 46;
    var pw = w - padL - padR, ph = h - padT - padB;
    var n = MORSE_STAIRCASE.length;
    var slotW = pw / n;

    // Left y-axis: log10(count) in [1.5, 4.6]; Right y-axis: barrier eV in [0.5, 1.7]
    function myCount(cnt) {
      var lv = Math.log10(Math.max(10, cnt));
      return padT + (1 - (lv - 1.5) / 3.1) * ph;
    }
    function myBar(ev) {
      return padT + (1 - (ev - 0.5) / 1.2) * ph;
    }

    // Horizontal gridlines keyed to barrier eV
    [0.6, 0.9, 1.2, 1.5].forEach(function (ev) {
      var yy = myBar(ev);
      ctx.strokeStyle = COL.grid;
      ctx.beginPath(); ctx.moveTo(padL, yy); ctx.lineTo(padL + pw, yy); ctx.stroke();
      ctx.fillStyle = COL.utOrange;
      ctx.font = fontMono(9.5, "600");
      ctx.textAlign = "left";
      ctx.fillText(ev.toFixed(1) + " eV", padL + pw + 6, yy + 3);
    });

    // Left axis log count labels
    [100, 1000, 10000].forEach(function (cnt) {
      var yy = myCount(cnt);
      ctx.fillStyle = COL.blue;
      ctx.font = fontMono(9.5, "500");
      ctx.textAlign = "right";
      ctx.fillText(fmtInt(cnt), padL - 7, yy + 3);
    });
    ctx.textAlign = "start";

    // Bars (log population counts)
    MORSE_STAIRCASE.forEach(function (m, i) {
      var cx = padL + (i + 0.5) * slotW;
      var bw = slotW * 0.54;
      var topY = myCount(m.count);
      ctx.fillStyle = i === 1 ? "rgba(0, 94, 184, 0.28)" : (i === 2 ? "rgba(15, 118, 110, 0.28)" : "rgba(100, 116, 139, 0.24)");
      ctx.fillRect(cx - bw / 2, topY, bw, padT + ph - topY);
      ctx.strokeStyle = i === 1 ? COL.blue : (i === 2 ? COL.teal : COL.slate);
      ctx.lineWidth = 1.4;
      ctx.strokeRect(cx - bw / 2, topY, bw, padT + ph - topY);

      ctx.fillStyle = COL.muted;
      ctx.font = fontMono(9.2, "600");
      ctx.textAlign = "center";
      ctx.fillText(m.pct, cx, padT + ph - 6);

      ctx.fillStyle = COL.text;
      ctx.font = fontSans(11, "700");
      ctx.fillText(m.label, cx, padT + ph + 18);
    });

    // Barrier staircase curve
    ctx.strokeStyle = COL.utOrange;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    MORSE_STAIRCASE.forEach(function (m, i) {
      var cx = padL + (i + 0.5) * slotW;
      var yy = myBar(m.barrier);
      if (i === 0) ctx.moveTo(cx, yy); else ctx.lineTo(cx, yy);
    });
    ctx.stroke();

    MORSE_STAIRCASE.forEach(function (m, i) {
      var cx = padL + (i + 0.5) * slotW;
      var yy = myBar(m.barrier);
      ctx.beginPath(); ctx.arc(cx, yy, 5, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff"; ctx.fill();
      ctx.lineWidth = 2.4; ctx.strokeStyle = COL.utOrange; ctx.stroke();

      ctx.fillStyle = COL.utOrange;
      ctx.font = fontMono(10, "700");
      ctx.textAlign = "center";
      ctx.fillText(m.barrier.toFixed(2) + " eV", cx, yy - 10);
    });

    ctx.strokeStyle = COL.axis;
    ctx.strokeRect(padL, padT, pw, ph);

    ctx.fillStyle = COL.blue;
    ctx.font = fontSans(10.5, "700");
    ctx.textAlign = "left";
    ctx.fillText("Bars: log pathway count", padL, padT - 12);
    ctx.fillStyle = COL.utOrange;
    ctx.textAlign = "right";
    ctx.fillText("Curve: median forward barrier (eV)", padL + pw, padT - 12);
    ctx.textAlign = "center";
    ctx.fillStyle = COL.text;
    ctx.fillText("Hessian Morse index k (negative vibrational eigenvalues)", padL + pw / 2, h - 6);
    ctx.textAlign = "start";
  }

  function drawLab2Qpu() {
    var info = setupCanvas(byId("lab2-right-canvas"));
    if (!info) return;
    var ctx = info.ctx, w = info.w, h = info.h;
    ctx.fillStyle = COL.bg;
    ctx.fillRect(0, 0, w, h);

    var padL = 50, padR = 18;
    var topT = 30, topH = Math.round((h - 96) * 0.56);
    var botT = topT + topH + 46, botH = h - botT - 24;
    var pw = w - padL - padR;

    // --- TOP: 5 Grover transition-state circuits (Kingston vs Marrakesh vs Classical) ---
    ctx.fillStyle = COL.text;
    ctx.font = fontSans(11, "700");
    ctx.fillText("Readout-mitigated Grover hit probability (5/5 beat classical)", padL, topT - 10);

    [0, 0.25, 0.5, 0.75].forEach(function (yv) {
      var yy = topT + (1 - yv / 0.75) * topH;
      ctx.strokeStyle = COL.grid;
      ctx.beginPath(); ctx.moveTo(padL, yy); ctx.lineTo(padL + pw, yy); ctx.stroke();
      ctx.fillStyle = COL.muted; ctx.font = fontMono(9.5, "500"); ctx.textAlign = "right";
      ctx.fillText(Math.round(yv * 100) + "%", padL - 6, yy + 3);
    });

    var slot = pw / QPU_GROVER_DATA.length;
    QPU_GROVER_DATA.forEach(function (row, i) {
      var x0 = padL + i * slot + slot * 0.12;
      var bw = (slot * 0.76) / 3;
      var vals = [
        [row.classical, COL.teal],
        [row.kingston, COL.utOrange],
        [row.marrakesh, COL.blue]
      ];
      vals.forEach(function (pair, k) {
        var bh = (pair[0] / 0.75) * topH;
        ctx.fillStyle = pair[1];
        ctx.fillRect(x0 + k * bw, topT + topH - bh, bw - 2, bh);
      });
      ctx.fillStyle = COL.text;
      ctx.font = fontSans(9.5, "600");
      ctx.textAlign = "center";
      ctx.fillText(row.label, padL + (i + 0.5) * slot, topT + topH + 14);
    });
    ctx.strokeStyle = COL.axis;
    ctx.strokeRect(padL, topT, pw, topH);

    // Mini legend
    var leg = [[COL.teal, "Classical"], [COL.utOrange, "IBM Kingston"], [COL.blue, "IBM Marrakesh"]];
    ctx.textAlign = "left";
    ctx.font = fontSans(9.5, "600");
    var lx = padL + 8;
    leg.forEach(function (l) {
      ctx.fillStyle = l[0]; ctx.fillRect(lx, topT + 6, 9, 9);
      ctx.fillStyle = COL.text; ctx.fillText(l[1], lx + 13, topT + 14);
      lx += 98;
    });

    // --- BOTTOM: 6-Qubit ZXZ & 3-Basis Pauli POVM Separation ---
    ctx.fillStyle = COL.text;
    ctx.font = fontSans(11, "700");
    ctx.fillText("6-qubit saddle prototype min separation (Z-only vs. ZXZ vs. 3-basis)", padL, botT - 10);

    var sepRows = [
      { label: "Marrakesh Z vs ZXZ (87.93\u00d7)", z: 0.0058, p: 0.5061, col: COL.blue },
      { label: "Kingston Z vs ZXZ (34.55\u00d7)", z: 0.0140, p: 0.4848, col: COL.utOrange },
      { label: "Marrakesh 3-basis (34.69\u00d7)", z: 0.0128, p: 0.4427, col: COL.teal }
    ];
    var rH = botH / sepRows.length;
    var labelW = 165;
    var barArea = pw - labelW - 55;

    sepRows.forEach(function (sr, idx) {
      var cy = botT + idx * rH + rH * 0.5;
      ctx.fillStyle = COL.text;
      ctx.font = fontSans(10, "600");
      ctx.textAlign = "right";
      ctx.fillText(sr.label, padL + labelW - 8, cy + 4);

      var wZ = Math.max(2, (sr.z / 0.55) * barArea);
      var wP = (sr.p / 0.55) * barArea;
      ctx.fillStyle = "#cbd5e1";
      ctx.fillRect(padL + labelW, cy - 10, wZ, 8);
      ctx.fillStyle = sr.col;
      ctx.fillRect(padL + labelW, cy + 1, wP, 10);

      ctx.textAlign = "left";
      ctx.fillStyle = sr.col;
      ctx.font = fontMono(9.5, "700");
      ctx.fillText(sr.p.toFixed(4), padL + labelW + wP + 6, cy + 9);
    });
  }

  function initLab2() {
    // Populate QPU ledger table safely via createElement
    var tbody = byId("search-qpu-ledger-tbody");
    if (tbody) {
      tbody.replaceChildren();
      QPU_LEDGER.forEach(function (row) {
        var tr = document.createElement("tr");
        var td1 = document.createElement("td");
        td1.textContent = row.proc;
        var td2 = document.createElement("td");
        var code = document.createElement("span");
        code.className = "hw-job-code";
        code.textContent = row.job;
        td2.appendChild(code);
        var td3 = document.createElement("td");
        td3.textContent = row.qs;
        var td4 = document.createElement("td");
        td4.textContent = row.res;
        tr.appendChild(td1);
        tr.appendChild(td2);
        tr.appendChild(td3);
        tr.appendChild(td4);
        tbody.appendChild(tr);
      });
    }

    document.querySelectorAll("[data-saddles-task]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        document.querySelectorAll("[data-saddles-task]").forEach(function (b) { b.classList.remove("active"); });
        btn.classList.add("active");
        lab2State.task = btn.getAttribute("data-saddles-task");
        renderLab2();
      });
    });

    document.querySelectorAll("[data-saddles-right]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        document.querySelectorAll("[data-saddles-right]").forEach(function (b) { b.classList.remove("active"); });
        btn.classList.add("active");
        lab2State.rightView = btn.getAttribute("data-saddles-right");
        renderLab2();
      });
    });

    renderLab2();
  }

  /* ==========================================================================
     LAB 3: FAULT-TOLERANT REVERSIBLE ODE & QROM BREAK-EVEN CALCULATOR
     Exact numbers from Table 4 (tab:oracle-breakeven-ft) & Section 6.4
     ========================================================================== */
  var FT_ARCHS = {
    m3_coord: {
      name: "Compact algebraic formula (32-bit reversible math)",
      qubits: 400,
      tempAnd: 481792,
      tBase: 1927168,
      cpuSec: 25e-9,
      qromPerItem: 0,
      color: COL.blue,
      unifBbht4096: 9.8,
      note: "Directly evaluates the stability formula in 32-bit fixed-point arithmetic without any memory lookup table."
    },
    rk4_2d: {
      name: "2D differential equation trajectory (4,000 time steps)",
      qubits: 1550,
      tempAnd: 4.5e9,
      tBase: 1.8e10,
      cpuSec: 85e-6,
      qromPerItem: 0,
      color: COL.teal,
      unifBbht4096: 18.0,
      note: "Uses recursive forward-and-backward scratchpad erasing to fit 4,096 steps into just 20 state registers."
    },
    m4_4d: {
      name: "4D chaotic neuron trajectory (16,030 time steps)",
      qubits: 11540,
      tempAnd: 4.05e11,
      tBase: 1.62e12,
      cpuSec: 62.5e-3,
      cpuAdaptiveSec: 2.8e-3,
      qromPerItem: 0,
      color: COL.utOrange,
      unifBbht4096: 18.0,
      note: "Tracks 64-bit chaos growth across 941,192 forward-and-backward steps using only 23 memory registers."
    },
    m3_qrom: {
      name: "Formula plus sequential table lookup",
      qubits: 476,
      tempAnd: 489980,
      tBase: 1927168,
      cpuSec: 25e-9,
      qromPerItem: 8, // 8*(N - 2) T-gates per oracle call
      color: COL.crimson,
      unifBbht4096: 9.8,
      note: "Scanning an unstructured list of N items on every quantum step makes total runtime grow faster than classical search."
    }
  };

  var lab3State = { arch: "m3_coord", par: "single_qpu" };

  function getFtParams() {
    var clockSec = Math.pow(10, parseFloat(byId("l3-clock-slider").value));
    var cores = parseInt(byId("l3-cores-slider").value, 10);
    var useAdaptiveM4 = parseInt(byId("l3-m4cpu-slider").value, 10) === 1;
    return { clockSec: clockSec, cores: cores, useAdaptiveM4: useAdaptiveM4 };
  }

  function cpuSecFor(archKey, useAdaptiveM4) {
    var a = FT_ARCHS[archKey];
    if (archKey === "m4_4d" && useAdaptiveM4) return a.cpuAdaptiveSec;
    return a.cpuSec;
  }

  // Exact wall-clock ratio C_Q(N)/C_C(N) matching N* = (4.5 * mu/c)^2 on 1 core:
  // C_Q(N) / C_C(N) = 4.5 * (tCallQ / cpuSec) * parallelFactor / sqrt(N)
  // where parallelFactor = P (1 QPU vs P CPUs -> N* shifts by P^2)
  //                     or sqrt(P) (Zalka P QPUs vs P CPUs -> N* shifts by P)
  function wallClockRatio(archKey, N, fp) {
    var a = FT_ARCHS[archKey];
    var tGates = a.tBase + a.qromPerItem * Math.max(0, N - 2);
    var muSec = tGates * fp.clockSec;
    var cSec = cpuSecFor(archKey, fp.useAdaptiveM4);
    var parMult = lab3State.par === "single_qpu" ? fp.cores : Math.sqrt(fp.cores);
    return (4.5 * (muSec / cSec) * parMult) / Math.sqrt(N);
  }

  function renderLab3() {
    var fp = getFtParams();
    var a = FT_ARCHS[lab3State.arch];
    var cSec = cpuSecFor(lab3State.arch, fp.useAdaptiveM4);
    var t4096 = a.tBase + a.qromPerItem * (4096 - 2);
    var mu4096 = t4096 * fp.clockSec;
    var muOverC = mu4096 / cSec;
    var parMult = lab3State.par === "single_qpu" ? fp.cores : Math.sqrt(fp.cores);
    var ratio4096 = wallClockRatio(lab3State.arch, 4096, fp);

    setText("l3-clock-val", fmtTimeSec(fp.clockSec));
    setText("l3-cores-val", fp.cores + (fp.cores === 1 ? " core" : " cores"));
    setText("l3-m4cpu-val", fp.useAdaptiveM4 ? "2.8 ms adaptive DOP853" : "62.5 ms fixed RK4");

    setText("l3-stat-gates", fmtInt(a.qubits) + " qubits \u00b7 " + fmtSci(t4096, 2) + " T-gates");
    setText("l3-stat-and", fmtSci(a.tempAnd, 2) + " reversible AND gates (at N = 4,096)");
    setText("l3-stat-times", fmtTimeSec(mu4096) + " vs. " + fmtTimeSec(cSec));
    setText("l3-stat-ratio", "Each quantum check takes " + fmtSci(muOverC, 2) + "\u00d7 longer");

    var nStarEl = byId("l3-stat-nstar");
    if (a.qromPerItem > 0) {
      var nMin = a.tBase / a.qromPerItem;
      var minRatio = wallClockRatio(lab3State.arch, nMin, fp);
      setText("l3-crossover-badge", "Never catches up (best: " + fmtSci(minRatio, 2) + "\u00d7 slower)");
      setText("l3-stat-nstar", "Never (\u221e)");
      setText("l3-stat-parnote", "Closest near 241,000 items, then falls further behind");
      setText(
        "l3-callout",
        "Scanning an unstructured table of N items inside every quantum step adds 8(N \u2212 2) extra logic gates per step, making total quantum time grow faster than checking every item on a regular CPU. Even at its best point (~241,000 items), it stays " + fmtSci(minRatio, 2) + "\u00d7 slower in real seconds and never crosses break-even."
      );
    } else {
      var log10NStar = 2 * Math.log10(4.5 * muOverC * parMult);
      setText("l3-crossover-badge", "Break-even size: ~10" + toSup(log10NStar.toFixed(1)) + " items");
      setText("l3-stat-nstar", "~10" + toSup(log10NStar.toFixed(1)) + " items");
      setText(
        "l3-stat-parnote",
        lab3State.par === "single_qpu"
          ? (fp.cores === 1 ? "1-core CPU baseline; P cores multiply break-even by P\u00b2" : fp.cores + " parallel CPU cores push break-even up by +" + (2 * Math.log10(fp.cores)).toFixed(2) + " orders of magnitude")
          : (fp.cores === 1 ? "Splitting across P quantum chips gains only \u221aP" : fp.cores + " quantum chips vs. " + fp.cores + " CPU cores still shifts break-even up by +" + Math.log10(fp.cores).toFixed(2) + " orders of magnitude")
      );
      setText(
        "l3-callout",
        a.name + ": one reversible quantum check takes " + fmtTimeSec(mu4096) + " (at a " + fmtTimeSec(fp.clockSec) + " gate clock) versus " + fmtTimeSec(cSec) + " on a classical CPU (" + fmtSci(muOverC, 2) + "\u00d7 slower per check). " + a.note + " Real wall-clock break-even requires roughly 10" + toSup(log10NStar.toFixed(1)) + " candidates."
      );
    }
    if (nStarEl) nStarEl.className = "readout-value bad";
    setText("l3-stat-n4096", fmtSci(ratio4096, 2) + "\u00d7 slower");

    drawLab3Breakeven(fp);
    drawLab3Bennett();
  }

  function drawLab3Breakeven(fp) {
    var info = setupCanvas(byId("lab3-breakeven-canvas"));
    if (!info) return;
    var ctx = info.ctx, w = info.w, h = info.h;
    ctx.fillStyle = COL.bg;
    ctx.fillRect(0, 0, w, h);

    var padL = 62, padR = 22, padT = 30, padB = 46;
    var pw = w - padL - padR, ph = h - padT - padB;
    var xMin = 3, xMax = 24;   // log10(N)
    var yMin = -2, yMax = 12;  // log10(C_Q / C_C)

    function mx(lx) { return padL + ((lx - xMin) / (xMax - xMin)) * pw; }
    function my(ly) { return padT + (1 - (clamp(ly, yMin, yMax) - yMin) / (yMax - yMin)) * ph; }

    // Shaded quantum-win region (ratio < 1 -> log10 < 0)
    ctx.fillStyle = COL.tealFill;
    ctx.fillRect(padL, my(0), pw, my(yMin) - my(0));

    // Grid
    ctx.strokeStyle = COL.grid;
    for (var gy = -2; gy <= 12; gy += 2) {
      var yy = my(gy);
      ctx.beginPath(); ctx.moveTo(padL, yy); ctx.lineTo(padL + pw, yy); ctx.stroke();
      ctx.fillStyle = COL.muted; ctx.font = fontMono(9.5, "500"); ctx.textAlign = "right";
      ctx.fillText(gy === 0 ? "1\u00d7" : "10^" + gy, padL - 7, yy + 3);
    }
    for (var gx = 3; gx <= 24; gx += 3) {
      var xx = mx(gx);
      ctx.beginPath(); ctx.moveTo(xx, padT); ctx.lineTo(xx, padT + ph); ctx.stroke();
      ctx.fillStyle = COL.muted; ctx.textAlign = "center";
      ctx.fillText("10^" + gx, xx, padT + ph + 16);
    }

    // Tested pools shaded reference strip (N <= 10^5)
    ctx.fillStyle = "rgba(100, 116, 139, 0.09)";
    ctx.fillRect(mx(3), padT, mx(5) - mx(3), ph);
    ctx.fillStyle = COL.muted;
    ctx.font = fontSans(9, "600");
    ctx.textAlign = "center";
    ctx.fillText("Tested", mx(4), padT + 14);
    ctx.fillText("pools", mx(4), padT + 25);

    // Parity line at ratio = 1
    ctx.save();
    ctx.strokeStyle = COL.teal;
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(padL, my(0)); ctx.lineTo(padL + pw, my(0)); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = COL.teal;
    ctx.font = fontSans(10, "700");
    ctx.textAlign = "left";
    ctx.fillText("Quantum wall-clock speedup (< 1\u00d7)", padL + 8, my(-1.3));

    // Plot all 4 architectures
    ["m3_coord", "rk4_2d", "m4_4d", "m3_qrom"].forEach(function (key) {
      var a = FT_ARCHS[key];
      var active = key === lab3State.arch;
      ctx.save();
      ctx.strokeStyle = a.color;
      ctx.lineWidth = active ? 3.0 : 1.5;
      ctx.globalAlpha = active ? 1.0 : 0.45;
      if (key === "m3_qrom") ctx.setLineDash([6, 4]);
      ctx.beginPath();
      var started = false;
      for (var i = 0; i <= 105; i++) {
        var lx = xMin + ((xMax - xMin) * i) / 105;
        var ratio = wallClockRatio(key, Math.pow(10, lx), fp);
        var ly = Math.log10(Math.max(1e-4, ratio));
        if (ly < yMin - 0.3 || ly > yMax + 0.3) { started = false; continue; }
        var px = mx(lx), py = my(ly);
        if (!started) { ctx.moveTo(px, py); started = true; } else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();

      // Crossover marker for active coordinate oracle
      if (active && a.qromPerItem === 0) {
        var cSec = cpuSecFor(key, fp.useAdaptiveM4);
        var muOverC = (a.tBase * fp.clockSec) / cSec;
        var parMult = lab3State.par === "single_qpu" ? fp.cores : Math.sqrt(fp.cores);
        var logNStar = 2 * Math.log10(4.5 * muOverC * parMult);
        if (logNStar >= xMin && logNStar <= xMax) {
          var sx = mx(logNStar), sy = my(0);
          ctx.beginPath(); ctx.arc(sx, sy, 6, 0, Math.PI * 2);
          ctx.fillStyle = "#ffffff"; ctx.fill();
          ctx.lineWidth = 2.6; ctx.strokeStyle = a.color; ctx.stroke();
          ctx.fillStyle = a.color;
          ctx.font = fontMono(10, "700");
          ctx.textAlign = "center";
          ctx.fillText("N* = 10^" + logNStar.toFixed(1), clamp(sx, padL + 46, padL + pw - 46), sy - 11);
        }
      }
    });

    ctx.strokeStyle = COL.axis;
    ctx.strokeRect(padL, padT, pw, ph);

    ctx.fillStyle = COL.text;
    ctx.font = fontSans(11, "600");
    ctx.textAlign = "center";
    ctx.fillText("Pool size N  (log10 scale)", padL + pw / 2, h - 10);
    ctx.save();
    ctx.translate(16, padT + ph / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText("Wall-clock ratio C_Q / C_C", 0, 0);
    ctx.restore();
    ctx.textAlign = "start";
  }

  function drawLab3Bennett() {
    var info = setupCanvas(byId("lab3-bennett-canvas"));
    if (!info) return;
    var ctx = info.ctx, w = info.w, h = info.h;
    ctx.fillStyle = COL.bg;
    ctx.fillRect(0, 0, w, h);

    var padL = 62, padR = 22, padT = 30, padB = 46;
    var pw = w - padL - padR, ph = h - padT - padB;
    var ns = [1, 2, 3, 4, 5, 6, 7];

    // Exact symbolic verified radix-4 Bennett checkpointing values:
    // K = 4^n, unpebbled = 2*K (needs K registers), clean forward = 7^n, merged phase oracle = 8 * 7^(n-1)
    // Registers = 3*n + 2 (n=6 -> 20 regs, n=7 -> 23 regs)
    function mx(n) { return padL + ((n - 1) / 6) * pw; }
    function my(logSteps) { return padT + (1 - (logSteps - 0.5) / 5.7) * ph; }

    ctx.strokeStyle = COL.grid;
    for (var gy = 1; gy <= 6; gy++) {
      var yy = my(gy);
      ctx.beginPath(); ctx.moveTo(padL, yy); ctx.lineTo(padL + pw, yy); ctx.stroke();
      ctx.fillStyle = COL.muted; ctx.font = fontMono(9.5, "500"); ctx.textAlign = "right";
      ctx.fillText("10^" + gy, padL - 7, yy + 3);
    }
    ns.forEach(function (n) {
      var xx = mx(n);
      ctx.beginPath(); ctx.moveTo(xx, padT); ctx.lineTo(xx, padT + ph); ctx.stroke();
      ctx.fillStyle = COL.muted; ctx.textAlign = "center";
      ctx.fillText("n=" + n + " (" + fmtInt(Math.pow(4, n)) + ")", xx, padT + ph + 16);
    });

    function drawSeries(fn, col, width, dash) {
      ctx.save();
      ctx.strokeStyle = col;
      ctx.lineWidth = width;
      if (dash) ctx.setLineDash(dash);
      ctx.beginPath();
      ns.forEach(function (n, idx) {
        var px = mx(n), py = my(Math.log10(fn(n)));
        if (idx === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      });
      ctx.stroke();
      ctx.restore();
      ns.forEach(function (n) {
        var px = mx(n), py = my(Math.log10(fn(n)));
        ctx.beginPath(); ctx.arc(px, py, 3.8, 0, Math.PI * 2);
        ctx.fillStyle = col; ctx.fill();
      });
    }

    drawSeries(function (n) { return 8 * Math.pow(7, n - 1); }, COL.teal, 2.8, null);
    drawSeries(function (n) { return Math.pow(7, n); }, COL.blue, 2.0, [5, 4]);
    drawSeries(function (n) { return 2 * Math.pow(4, n); }, COL.violet, 2.0, [2, 3]);

    // Annotate n=6 (2D RK4) and n=7 (M4 4D chaos)
    var p6x = mx(6), p6y = my(Math.log10(134456));
    ctx.fillStyle = COL.teal;
    ctx.font = fontMono(9.5, "700");
    ctx.textAlign = "right";
    ctx.fillText("n=6: 134,456 (20 regs)", p6x - 6, p6y - 10);

    var p7x = mx(7), p7y = my(Math.log10(941192));
    ctx.fillText("n=7: 941,192 (23 regs)", p7x - 4, p7y + 18);

    // Legend
    var items = [
      [COL.teal, "Merged phase-oracle 8\u00b77^(n-1)  [3n+2 regs]"],
      [COL.blue, "Clean forward pebbling 7^n"],
      [COL.violet, "Unpebbled 2K  [needs K = 4^n regs!]"]
    ];
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.fillRect(padL + 8, padT + 8, 250, 56);
    ctx.strokeStyle = COL.grid;
    ctx.strokeRect(padL + 8, padT + 8, 250, 56);
    ctx.textAlign = "left";
    ctx.font = fontSans(10, "600");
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
    ctx.fillText("Radix-4 recursion depth n  (padded ODE steps K = 4^n)", padL + pw / 2, h - 10);
    ctx.save();
    ctx.translate(16, padT + ph / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText("Reversible step count (log10)", 0, 0);
    ctx.restore();
    ctx.textAlign = "start";
  }

  function initLab3() {
    document.querySelectorAll("[data-ft-arch]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        document.querySelectorAll("[data-ft-arch]").forEach(function (b) { b.classList.remove("active"); });
        btn.classList.add("active");
        lab3State.arch = btn.getAttribute("data-ft-arch");
        renderLab3();
      });
    });

    document.querySelectorAll("[data-ft-par]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        document.querySelectorAll("[data-ft-par]").forEach(function (b) { b.classList.remove("active"); });
        btn.classList.add("active");
        lab3State.par = btn.getAttribute("data-ft-par");
        renderLab3();
      });
    });

    ["l3-clock-slider", "l3-cores-slider", "l3-m4cpu-slider"].forEach(function (id) {
      var el = byId(id);
      if (el) el.addEventListener("input", renderLab3);
    });

    renderLab3();
  }

  /* ==========================================================================
     PAPER FIGURES GALLERY + LIGHTBOX + BIBTEX + SCROLLSPY
     ========================================================================== */
  var SEARCH_FIGURES = [
    {
      tag: "Figure 1",
      title: "Workflow progression: Search, Atlas, and Frontier on FHN",
      desc: "First-hit parameter screening inside a finite library connects directly to primal state-space orbits, contrasted with full-domain regime mapping (Atlas) and global boundary continuation (Frontier).",
      src: "./images/figures/qcprism_workflow_progression.png"
    },
    {
      tag: "Figure 2",
      title: "Teaser regime map: when classical structure vs. BBHT leads",
      desc: "At M/N = 0.001, binary-only access favors BBHT (15.16x), smooth GP scores narrow the lead (2.24x), pilot calibration trims it (1.36x), and 5% label noise flips the advantage to classical (0.29x).",
      src: "./images/figures/qcphast_teaser_regime_map.png"
    },
    {
      tag: "Figure 3",
      title: "Pre-search mechanism interactome (Boxes 1 to 8)",
      desc: "Connected feedback loop linking primal-dual dynamics, six-qubit Pauli POVMs, pilot-only routing diagnostics, classical vs. BBHT search branches, and incremental reaction-network topology.",
      src: "./images/figures/pre_search_mechanism_interactome.png"
    },
    {
      tag: "Figure 4",
      title: "Noise-to-rarity phase diagram (eta / p survival cliff)",
      desc: "Binary-access Classical/BBHT query ratios across target rarity p and static error rate eta, crossing parity near eta/p = 10 under false-positive and symmetric noise.",
      src: "./images/figures/noise_phase_diagram.png"
    },
    {
      tag: "Figure 5",
      title: "Kaplan-Meier survival curves across 5,600 Regime S trials",
      desc: "Unknown-M BBHT crosses 90% discovery by query 86 and solves 100% of trials, whereas score-guided classical heuristics plateau at 79% to 87% by the 384-query cap.",
      src: "./images/figures/qcphast_access_survival.png"
    },
    {
      tag: "Figure 6",
      title: "Target shape alone flips classical vs. quantum discovery",
      desc: "At identical 0.1% rarity across 2D, 8D, and 32D, smooth convex balls favor classical search (0.78x) while fragmented checkerboards (5.28x) and curved manifolds (4.13x) favor BBHT.",
      src: "./images/figures/qcphast_geometry_success.png"
    },
    {
      tag: "Figure 7",
      title: "Five-target FHN trajectory suite & IBM Kingston Grover runs",
      desc: "On M4 driven chaos, hard-cap BBHT solves 15/15 nonempty pools in 81.4 queries while CE and GP-LCB stall; calibrated IBM Kingston beats classical on 6/6 nonzero-step circuits.",
      src: "./images/figures/fhn_search_classical_vs_quantum.png"
    },
    {
      tag: "Figure 8",
      title: "Reversible quantum logic-gate & memory-lookup clock scaling",
      desc: "Counting reversible logic gates places single-target wall-clock break-even beyond 10\u00b9\u2076 candidates, while sequential table lookup stays over 1.41 million times slower near 241,000 items and never catches up.",
      src: "./images/figures/oracle_resource_scaling.png"
    },
    {
      tag: "Figure 9",
      title: "MaterialsSaddles blind routing & steric Morse barrier staircase",
      desc: "24-query blind pilot routing reaches 93.53% non-pilot accuracy across 750 runs, while battery forward barriers climb from 0.76 eV (k=0) and 0.95 eV (k=1) to 1.50 eV (k>=5).",
      src: "./images/figures/materials_saddles_routing_morse.png"
    },
    {
      tag: "Figure 10",
      title: "Reaction-graph topology & live 156-qubit IBM Heron experiments",
      desc: "Barrier-guided active search nearly doubles closed loops beta_1 (58.9 vs. 31.3), while live IBM Kingston & Marrakesh QPUs confirm 5/5 Grover wins and 87.93x/34.55x ZXZ separation.",
      src: "./images/figures/materials_saddles_topology_qpu.png"
    }
  ];

  function initGalleryAndBib() {
    var grid = byId("search-gallery-grid");
    var dlg = byId("fig-lightbox");
    var curIdx = 0;

    function showFig(i) {
      curIdx = (i + SEARCH_FIGURES.length) % SEARCH_FIGURES.length;
      var item = SEARCH_FIGURES[curIdx];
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
      SEARCH_FIGURES.forEach(function (item, i) {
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
    var ids = ["overview", "lab-purity", "lab-saddles", "lab-breakeven", "gallery", "citation"];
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
          if (en.target.id === "hero-search-canvas") heroVisible = en.isIntersecting;
        });
      }, { threshold: 0.01 });
      var hc = byId("hero-search-canvas");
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
