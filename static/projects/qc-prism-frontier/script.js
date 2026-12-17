/* QC PRISM Frontier Interactive Companion
 * Strictly DOM-safe (zero innerHTML / insertAdjacentHTML / document.write / eval).
 * Renders verified TACC and 156-qubit IBM Heron datasets loaded from data/frontier_live_data.json.
 */
(function () {
  'use strict';

  var COLORS = {
    ink: '#1f2328',
    muted: '#64748b',
    grid: '#e2e8f0',
    teal: '#0d9488',
    tealSoft: 'rgba(13, 148, 136, 0.18)',
    blue: '#2563eb',
    orange: '#b45309',
    red: '#b91c1c',
    redSoft: 'rgba(185, 28, 28, 0.16)',
    purple: '#6d28d9',
    slate: '#94a3b8',
    bg: '#ffffff'
  };

  var FHN_COLORS = ['#e8eff7', '#b8dfd8', '#f7dec0', '#dcd0eb', '#f2b8b5'];
  var FHN_NAMES = ['Subthreshold', '1:1 locked', 'Higher-period', 'Quasiperiodic', 'Chaotic'];

  var STATE = {
    data: null,
    activeTab: 'continuation',
    // Tab 1: Continuation replay
    contGeom: 'annulus',
    contStep: 24,
    contPlaying: true,
    contLastTick: 0,
    // Tab 2: Hopf-Bautin live phase portrait
    bautinB: 1.0,
    bautinA: -0.15,
    bautinDragging: false,
    bautinParticles: [],
    // Tab 3: FHN + Correlated GP
    fhnMode: 'alg1',
    gpRho: 0.90,
    // Tab 4: Avoided crossing + 3D Bloch sphere
    qmDelta: 0.20,
    blochBasis: 'X',
    blochYaw: -0.65,
    blochPitch: 0.35,
    blochDragging: false,
    blochLastX: 0,
    blochLastY: 0,
    // Tab 5: 3D QWZ Chern surfaces
    qwzTy: 1.0,
    qwzYaw: -0.82,
    qwzPitch: 0.36,
    qwzAutoSpin: true,
    qwzDragging: false,
    qwzLastX: 0,
    qwzLastY: 0
  };

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function setupCanvas(canvas) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var rect = canvas.getBoundingClientRect();
    var w = Math.max(300, Math.round(rect.width || canvas.width || 520));
    var h = Math.max(220, Math.round((w * 340) / 520));
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    var ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx: ctx, w: w, h: h };
  }

  function renderMiniBars(labelText, items) {
    var lbl = document.getElementById('lab-bars-label');
    var container = document.getElementById('lab-bars');
    if (lbl) lbl.textContent = labelText;
    if (!container) return;
    var nodes = [];
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var row = el('div', 'mini-bar-row');
      var top = el('div', 'mini-bar-top');
      top.appendChild(el('span', null, it.name));
      top.appendChild(el('span', null, it.valText));
      var track = el('div', 'mini-bar-track');
      var fill = el('div', 'mini-bar-fill' + (it.cls ? ' ' + it.cls : ''));
      var pct = Math.max(2, Math.min(100, Number(it.pct) || 0));
      fill.style.width = pct.toFixed(1) + '%';
      track.appendChild(fill);
      row.appendChild(top);
      row.appendChild(track);
      nodes.push(row);
    }
    container.replaceChildren.apply(container, nodes);
  }

  function setFooterStory(verdict, story, barLabel, bars) {
    var vEl = document.getElementById('lab-verdict');
    var sEl = document.getElementById('lab-story');
    if (vEl) vEl.textContent = verdict;
    if (sEl) sEl.textContent = story;
    renderMiniBars(barLabel, bars);
  }

  // =========================================================================
  // TAB 1: CO-ORIENTED CONTINUATION ANIMATED REPLAY
  // =========================================================================
  function drawRefGeometry(ctx, geom, toX, toY, scale) {
    ctx.save();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.3;
    ctx.setLineDash([5, 4]);
    if (geom === 'annulus') {
      ctx.beginPath();
      ctx.arc(toX(0.5), toY(0.5), 0.31 * scale, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(toX(0.5), toY(0.5), 0.26 * scale, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.ellipse(toX(0.34), toY(0.48), 0.25 * scale, 0.20 * scale, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(toX(0.78), toY(0.70), 0.045 * scale, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function sheetId(geom, pt) {
    if (geom === 'annulus') {
      var r = Math.hypot(pt[0] - 0.5, pt[1] - 0.5);
      return r < 0.285 ? 0 : 1;
    }
    return pt[0] > 0.64 ? 1 : 0;
  }

  function drawContinuationTab() {
    if (!STATE.data) return;
    var tr = STATE.data.animation_traces[STATE.contGeom];
    if (!tr) return;
    var step = Math.min(STATE.contStep, tr.samples_x.length);
    var frac = step / Math.max(1, tr.samples_x.length);

    var cL = document.getElementById('cv-cont-frontier');
    var cR = document.getElementById('cv-cont-baseline');
    if (!cL || !cR) return;

    var L = setupCanvas(cL);
    var R = setupCanvas(cR);
    var pad = 26;

    function renderPanel(panel, isFrontier) {
      var ctx = panel.ctx;
      var w = panel.w;
      var h = panel.h;
      var box = Math.min(w - 2 * pad, h - 2 * pad);
      var ox = (w - box) * 0.5;
      var oy = (h - box) * 0.5;
      var toX = function (x) { return ox + x * box; };
      var toY = function (y) { return oy + (1 - y) * box; };

      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#fbfcfd';
      ctx.fillRect(ox, oy, box, box);
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1;
      ctx.strokeRect(ox, oy, box, box);

      drawRefGeometry(ctx, STATE.contGeom, toX, toY, box);

      // Query samples up to `step`
      if (isFrontier) {
        for (var i = 0; i < step; i++) {
          var p = tr.samples_x[i];
          var lbl = tr.samples_l[i];
          ctx.fillStyle = lbl === 1 ? 'rgba(13, 148, 136, 0.30)' : 'rgba(100, 116, 139, 0.24)';
          ctx.beginPath();
          ctx.arc(toX(p[0]), toY(p[1]), 2.1, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      var pts = isFrontier ? tr.crossings : tr.gp_crossings;
      var nShow = Math.max(2, Math.round(pts.length * frac));
      var visible = pts.slice(0, nShow);

      // Draw edges
      if (isFrontier) {
        ctx.strokeStyle = COLORS.teal;
        ctx.lineWidth = 2.0;
        for (var a = 0; a < visible.length; a++) {
          var sA = sheetId(STATE.contGeom, visible[a]);
          for (var b = a + 1; b < visible.length; b++) {
            if (sheetId(STATE.contGeom, visible[b]) !== sA) continue;
            var dist = Math.hypot(visible[a][0] - visible[b][0], visible[a][1] - visible[b][1]);
            if (dist < 0.085) {
              ctx.beginPath();
              ctx.moveTo(toX(visible[a][0]), toY(visible[a][1]));
              ctx.lineTo(toX(visible[b][0]), toY(visible[b][1]));
              ctx.stroke();
            }
          }
        }
        // Normal ticks on every 7th crossing
        ctx.strokeStyle = COLORS.ink;
        ctx.lineWidth = 1.15;
        for (var k = 0; k < visible.length; k += 7) {
          var q = visible[k];
          var nx = 0, ny = 0;
          if (STATE.contGeom === 'annulus') {
            var dx = q[0] - 0.5, dy = q[1] - 0.5;
            var rn = Math.hypot(dx, dy) || 1;
            var sgn = rn < 0.285 ? -1 : 1;
            nx = (sgn * dx) / rn;
            ny = (sgn * dy) / rn;
          } else {
            var cx = q[0] > 0.64 ? 0.78 : 0.34;
            var cy = q[0] > 0.64 ? 0.70 : 0.48;
            var ux = q[0] - cx, uy = q[1] - cy;
            var un = Math.hypot(ux, uy) || 1;
            nx = ux / un;
            ny = uy / un;
          }
          ctx.beginPath();
          ctx.moveTo(toX(q[0]), toY(q[1]));
          ctx.lineTo(toX(q[0] + 0.042 * nx), toY(q[1] + 0.042 * ny));
          ctx.stroke();
        }
      } else {
        var badBridges = 0;
        for (var u = 0; u < visible.length; u++) {
          var sU = sheetId(STATE.contGeom, visible[u]);
          for (var v = u + 1; v < visible.length; v++) {
            var dUV = Math.hypot(visible[u][0] - visible[v][0], visible[u][1] - visible[v][1]);
            if (dUV < 0.072) {
              var same = sheetId(STATE.contGeom, visible[v]) === sU;
              if (!same) badBridges++;
              ctx.strokeStyle = same ? 'rgba(180, 83, 9, 0.55)' : 'rgba(185, 28, 28, 0.85)';
              ctx.lineWidth = same ? 1.2 : 1.7;
              ctx.beginPath();
              ctx.moveTo(toX(visible[u][0]), toY(visible[u][1]));
              ctx.lineTo(toX(visible[v][0]), toY(visible[v][1]));
              ctx.stroke();
            }
          }
        }
        var baseBadge = document.getElementById('cont-base-label');
        if (baseBadge) {
          baseBadge.textContent = badBridges > 0
            ? badBridges + ' cross-gap false bridges'
            : (STATE.contGeom === 'unequal_pair' ? 'Small island coverage lag' : 'Scanning cloud');
        }
      }

      // Draw crossing vertices
      for (var m = 0; m < visible.length; m++) {
        ctx.fillStyle = isFrontier ? COLORS.teal : COLORS.orange;
        ctx.beginPath();
        ctx.arc(toX(visible[m][0]), toY(visible[m][1]), isFrontier ? 3.2 : 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    renderPanel(L, true);
    renderPanel(R, false);

    var sLbl = document.getElementById('cont-step-label');
    var vLbl = document.getElementById('val-cont-step');
    var rng = document.getElementById('rng-cont-step');
    if (sLbl) sLbl.textContent = 'Query ' + step + ' / ' + tr.samples_x.length;
    if (vLbl) vLbl.textContent = String(step);
    if (rng && document.activeElement !== rng) rng.value = String(step);

    // Closest budget row from verified curve
    var bestRow = tr.budget_curve[0];
    for (var r = 0; r < tr.budget_curve.length; r++) {
      if (tr.budget_curve[r].budget <= Math.max(64, step)) bestRow = tr.budget_curve[r];
    }
    var lastRow = tr.budget_curve[tr.budget_curve.length - 1];
    if (STATE.contGeom === 'annulus') {
      setFooterStory(
        'Co-oriented charts eliminate false bridges across thin parallel gaps (0 IC vs. ' + lastRow.gp_ic + ' for GP-Straddle at B=' + lastRow.budget + ').',
        'On the thin annulus, inner and outer rings sit 0.05 apart with opposite normal vectors. Nearest-neighbor baselines draw red cross-gap edges that corrupt homology. Algorithm 1 restricts local PCA and stitching strictly to co-oriented crossing chords, closing both rings cleanly.',
        'Verified Thin-Annulus Curve (B=' + lastRow.budget + ')',
        [
          { name: 'Alg. 1 Hausdorff d_H', valText: lastRow.frontier_dH.toFixed(4), pct: Math.min(100, (lastRow.frontier_dH / 0.12) * 100), cls: '' },
          { name: 'GP-Straddle Hausdorff d_H', valText: lastRow.gp_dH.toFixed(4), pct: Math.min(100, (lastRow.gp_dH / 0.12) * 100), cls: 'warn' },
          { name: 'Alg. 1 Component Recall (CR)', valText: (lastRow.frontier_cr * 100).toFixed(0) + '%', pct: lastRow.frontier_cr * 100, cls: '' },
          { name: 'GP-Straddle Component Recall', valText: (lastRow.gp_cr * 100).toFixed(0) + '%', pct: lastRow.gp_cr * 100, cls: 'danger' }
        ]
      );
    } else {
      setFooterStory(
        'Periodic global discovery finds the tiny 0.64%-area secondary island while local continuation traces the main ellipse.',
        'Pure local continuation from a single seed gets trapped on the large ellipse and misses the disconnected upper-right island. Algorithm 1 reserves a small global discovery quota that detects the rare component and immediately switches to local chart continuation around both islands.',
        'Verified Unequal-Pair Curve (B=' + lastRow.budget + ')',
        [
          { name: 'Alg. 1 Hausdorff d_H', valText: lastRow.frontier_dH.toFixed(4), pct: Math.min(100, (lastRow.frontier_dH / 0.15) * 100), cls: '' },
          { name: 'Static PCC Hausdorff d_H', valText: lastRow.pcc_dH.toFixed(4), pct: Math.min(100, (lastRow.pcc_dH / 0.15) * 100), cls: 'warn' },
          { name: 'Alg. 1 Component Recall (CR)', valText: (lastRow.frontier_cr * 100).toFixed(0) + '%', pct: lastRow.frontier_cr * 100, cls: '' },
          { name: 'Alg. 1 Incorrect Bridges (IC)', valText: String(lastRow.frontier_ic), pct: Math.max(2, lastRow.frontier_ic * 5), cls: '' }
        ]
      );
    }
  }

  // =========================================================================
  // TAB 2: LIVE HOPF-BAUTIN PARAMETER PLANE + RK4 PHASE PORTRAIT
  // =========================================================================
  function initBautinParticles() {
    var list = [];
    var rings = [0.18, 0.42, 0.68, 0.96, 1.24, 1.44];
    for (var rIdx = 0; rIdx < rings.length; rIdx++) {
      var n = 4 + rIdx;
      for (var k = 0; k < n; k++) {
        var ang = (k / n) * Math.PI * 2 + rIdx * 0.45;
        list.push({
          r: rings[rIdx],
          th: ang,
          r0: rings[rIdx],
          th0: ang,
          trail: [],
          age: Math.random() * 120
        });
      }
    }
    STATE.bautinParticles = list;
  }

  function stepBautinParticles(dt) {
    var a = STATE.bautinA;
    var b = STATE.bautinB;
    var drdt = function (r) { return r * (a + b * r * r - r * r * r * r); };
    for (var i = 0; i < STATE.bautinParticles.length; i++) {
      var p = STATE.bautinParticles[i];
      // RK4 radial integration
      var r = p.r;
      var k1 = drdt(r);
      var k2 = drdt(Math.max(0, r + 0.5 * dt * k1));
      var k3 = drdt(Math.max(0, r + 0.5 * dt * k2));
      var k4 = drdt(Math.max(0, r + dt * k3));
      p.r = Math.max(0.004, Math.min(1.55, r + (dt / 6) * (k1 + 2 * k2 + 2 * k3 + k4)));
      p.th += 1.55 * dt;
      p.age += 1;
      p.trail.push([p.r * Math.cos(p.th), p.r * Math.sin(p.th)]);
      if (p.trail.length > 26) p.trail.shift();
      if (p.age > 170) {
        p.r = p.r0;
        p.th = p.th0;
        p.trail = [];
        p.age = 0;
      }
    }
  }

  function drawBautinTab() {
    var cP = document.getElementById('cv-bautin-param');
    var cS = document.getElementById('cv-bautin-state');
    if (!cP || !cS) return;
    var P = setupCanvas(cP);
    var S = setupCanvas(cS);

    // Left: (b, alpha) parameter plane
    var ctx = P.ctx, w = P.w, h = P.h;
    var padL = 44, padR = 16, padT = 18, padB = 34;
    var pw = w - padL - padR, ph = h - padT - padB;
    var bMin = -1.0, bMax = 1.3, aMin = -0.40, aMax = 0.35;
    var toX = function (bv) { return padL + ((bv - bMin) / (bMax - bMin)) * pw; };
    var toY = function (av) { return padT + ((aMax - av) / (aMax - aMin)) * ph; };

    ctx.clearRect(0, 0, w, h);
    // Shading regions
    ctx.fillStyle = '#dff2ee'; // Cycle only (alpha > 0)
    ctx.fillRect(padL, padT, pw, toY(0) - padT);
    ctx.fillStyle = '#ecf1f7'; // Rest only (alpha < 0)
    ctx.fillRect(padL, toY(0), pw, padT + ph - toY(0));

    // Coexistence wedge: b > 0 and -b^2/4 < alpha < 0
    ctx.fillStyle = '#f8e2c4';
    ctx.beginPath();
    ctx.moveTo(toX(0), toY(0));
    for (var bi = 0; bi <= 60; bi++) {
      var bv = (bi / 60) * bMax;
      var af = Math.max(aMin, -0.25 * bv * bv);
      ctx.lineTo(toX(bv), toY(af));
    }
    ctx.lineTo(toX(bMax), toY(0));
    ctx.closePath();
    ctx.fill();

    // Exact basin contours pi_rest = 0.10, 0.25 on R=1.5
    var Rrad = 1.5;
    var pContours = [0.10, 0.25];
    ctx.strokeStyle = COLORS.purple;
    ctx.lineWidth = 1.4;
    for (var cIdx = 0; cIdx < pContours.length; cIdx++) {
      var ps = pContours[cIdx];
      ctx.setLineDash(cIdx === 0 ? [5, 3] : [2, 3]);
      ctx.beginPath();
      var started = false;
      for (var k = 0; k <= 80; k++) {
        var bVal = 2 * Rrad * Rrad * ps + (k / 80) * (bMax - 2 * Rrad * Rrad * ps);
        if (bVal > bMax) break;
        var aVal = Math.pow(Rrad, 4) * ps * ps - bVal * Rrad * Rrad * ps;
        if (aVal <= 0 && aVal >= -0.25 * bVal * bVal && aVal >= aMin) {
          if (!started) { ctx.moveTo(toX(bVal), toY(aVal)); started = true; }
          else ctx.lineTo(toX(bVal), toY(aVal));
        }
      }
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Hopf line (alpha=0)
    ctx.strokeStyle = COLORS.blue;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(toX(bMin), toY(0));
    ctx.lineTo(toX(bMax), toY(0));
    ctx.stroke();

    // Fold curve (alpha=-b^2/4, b>=0)
    ctx.strokeStyle = COLORS.orange;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (var fi = 0; fi <= 70; fi++) {
      var bF = (fi / 70) * bMax;
      var aF = -0.25 * bF * bF;
      if (aF < aMin) break;
      if (fi === 0) ctx.moveTo(toX(bF), toY(aF));
      else ctx.lineTo(toX(bF), toY(aF));
    }
    ctx.stroke();

    // Bautin origin (0,0)
    ctx.fillStyle = COLORS.ink;
    ctx.beginPath();
    ctx.arc(toX(0), toY(0), 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Labels
    ctx.font = '600 11px Inter, sans-serif';
    ctx.fillStyle = '#0f766e'; ctx.fillText('Cycle only', toX(-0.88), toY(0.24));
    ctx.fillStyle = '#334155'; ctx.fillText('Rest only', toX(-0.88), toY(-0.26));
    ctx.fillStyle = '#9a3412'; ctx.fillText('Coexistence', toX(0.60), toY(-0.08));
    ctx.fillStyle = COLORS.muted;
    ctx.fillText('b', padL + pw * 0.5, h - 8);
    ctx.fillText('alpha', 6, padT + 12);

    // Current selected crosshair
    var cx = toX(STATE.bautinB), cy = toY(STATE.bautinA);
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.moveTo(cx, padT); ctx.lineTo(cx, padT + ph); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(padL, cy); ctx.lineTo(padL + pw, cy); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = COLORS.red;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, 6.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Right: State-space phase portrait
    var sctx = S.ctx, sw = S.w, sh = S.h;
    var scx = sw * 0.5, scy = sh * 0.5;
    var sScale = Math.min(sw, sh) * 0.29;
    sctx.clearRect(0, 0, sw, sh);

    // Disk of radius R=1.5
    sctx.fillStyle = '#fbfcfd';
    sctx.beginPath(); sctx.arc(scx, scy, 1.5 * sScale, 0, Math.PI * 2); sctx.fill();
    sctx.strokeStyle = '#e2e8f0';
    sctx.lineWidth = 1;
    sctx.stroke();
    sctx.beginPath();
    sctx.moveTo(scx - 1.55 * sScale, scy); sctx.lineTo(scx + 1.55 * sScale, scy);
    sctx.moveTo(scx, scy - 1.55 * sScale); sctx.lineTo(scx, scy + 1.55 * sScale);
    sctx.stroke();

    var a = STATE.bautinA, b = STATE.bautinB;
    var disc = b * b + 4 * a;
    var rPlus = null, rMinus = null;
    if (disc >= 0) {
      var rp2 = 0.5 * (b + Math.sqrt(disc));
      var rm2 = 0.5 * (b - Math.sqrt(disc));
      if (rp2 > 0) rPlus = Math.sqrt(rp2);
      if (rm2 > 0) rMinus = Math.sqrt(rm2);
    }

    // Shade rest basin if rMinus exists
    if (rMinus !== null) {
      sctx.fillStyle = 'rgba(37, 99, 235, 0.10)';
      sctx.beginPath(); sctx.arc(scx, scy, rMinus * sScale, 0, Math.PI * 2); sctx.fill();
    } else if (a < 0) {
      sctx.fillStyle = 'rgba(37, 99, 235, 0.08)';
      sctx.beginPath(); sctx.arc(scx, scy, 1.5 * sScale, 0, Math.PI * 2); sctx.fill();
    }

    // Animated RK4 particle trails
    for (var pi = 0; pi < STATE.bautinParticles.length; pi++) {
      var pt = STATE.bautinParticles[pi];
      if (pt.trail.length > 1) {
        sctx.strokeStyle = (rMinus !== null && pt.r < rMinus) || (a < 0 && rPlus === null)
          ? 'rgba(37, 99, 235, 0.48)' : 'rgba(13, 148, 136, 0.52)';
        sctx.lineWidth = 1.4;
        sctx.beginPath();
        for (var ti = 0; ti < pt.trail.length; ti++) {
          var tx = scx + pt.trail[ti][0] * sScale;
          var ty = scy - pt.trail[ti][1] * sScale;
          if (ti === 0) sctx.moveTo(tx, ty);
          else sctx.lineTo(tx, ty);
        }
        sctx.stroke();
      }
      var last = pt.trail[pt.trail.length - 1];
      if (last) {
        sctx.fillStyle = COLORS.ink;
        sctx.beginPath();
        sctx.arc(scx + last[0] * sScale, scy - last[1] * sScale, 2.2, 0, Math.PI * 2);
        sctx.fill();
      }
    }

    // Draw invariant cycles
    if (rPlus !== null) {
      sctx.strokeStyle = COLORS.teal;
      sctx.lineWidth = 2.6;
      sctx.beginPath(); sctx.arc(scx, scy, rPlus * sScale, 0, Math.PI * 2); sctx.stroke();
    }
    if (rMinus !== null) {
      sctx.strokeStyle = COLORS.red;
      sctx.lineWidth = 2.0;
      sctx.setLineDash([5, 4]);
      sctx.beginPath(); sctx.arc(scx, scy, rMinus * sScale, 0, Math.PI * 2); sctx.stroke();
      sctx.setLineDash([]);
    }
    // Origin stability marker
    sctx.beginPath();
    sctx.arc(scx, scy, 5.2, 0, Math.PI * 2);
    if (a <= 0) {
      sctx.fillStyle = COLORS.blue; sctx.fill();
    } else {
      sctx.fillStyle = '#ffffff'; sctx.fill();
      sctx.strokeStyle = COLORS.red; sctx.lineWidth = 2; sctx.stroke();
    }

    var piRest = a > 0 ? 0.0 : (rMinus !== null ? Math.min(1, (rMinus * rMinus) / (Rrad * Rrad)) : 1.0);
    var regimeName = a > 0 ? 'Limit Cycle Only' : (rMinus !== null ? 'Bistable Coexistence' : 'Rest State Only');

    var bReg = document.getElementById('bautin-regime-badge');
    var bBas = document.getElementById('bautin-basin-readout');
    if (bReg) bReg.textContent = regimeName;
    if (bBas) bBas.textContent = 'pi_rest = ' + piRest.toFixed(3);
    var vB = document.getElementById('val-bautin-b');
    var vA = document.getElementById('val-bautin-a');
    if (vB) vB.textContent = b.toFixed(2);
    if (vA) vA.textContent = a.toFixed(2);

    if (STATE.activeTab === 'bautin') {
      setFooterStory(
        'Regime: ' + regimeName + ' (b=' + b.toFixed(2) + ', alpha=' + a.toFixed(2) + ', rest basin fraction ' + (piRest * 100).toFixed(1) + '%).',
        'Inside the bistable wedge (b > 0, -b^2/4 < alpha < 0), an unstable dashed cycle r_- separates initial conditions collapsing to rest (blue) from those spiraling onto the stable limit cycle r_+ (teal). Because single-trajectory probing depends on initial conditions, Frontier formalizes both regime boundaries and continuous rest-basin contours.',
        'Live Bautin Invariants (R = 1.5)',
        [
          { name: 'Rest Basin Fraction pi_rest', valText: (piRest * 100).toFixed(1) + '%', pct: piRest * 100, cls: '' },
          { name: 'Cycle Basin Fraction (1 - pi_rest)', valText: ((1 - piRest) * 100).toFixed(1) + '%', pct: (1 - piRest) * 100, cls: 'warn' },
          { name: 'Attracting Cycle r_+', valText: rPlus !== null ? rPlus.toFixed(3) : 'None', pct: rPlus !== null ? Math.min(100, (rPlus / 1.4) * 100) : 2, cls: '' },
          { name: 'Repelling Cycle r_-', valText: rMinus !== null ? rMinus.toFixed(3) : 'None', pct: rMinus !== null ? Math.min(100, (rMinus / 1.4) * 100) : 2, cls: 'danger' }
        ]
      );
    }
  }

  // =========================================================================
  // TAB 3: DRIVEN-FHN ARNOLD TONGUES & CORRELATED GP EDGE SCORE
  // =========================================================================
  function drawFhnGpTab() {
    if (!STATE.data) return;
    var cF = document.getElementById('cv-fhn-map');
    var cG = document.getElementById('cv-gp-corr');
    if (!cF || !cG) return;
    var F = setupCanvas(cF);
    var G = setupCanvas(cG);

    // Left: Driven-FHN 28x28 map
    var ctx = F.ctx, w = F.w, h = F.h;
    var padL = 36, padR = 14, padT = 14, padB = 42;
    var pw = w - padL - padR, ph = h - padT - padB;
    var grid = STATE.data.driven_fhn.grid;
    var N = grid.length;
    var cw = pw / N, ch = ph / N;
    ctx.clearRect(0, 0, w, h);

    for (var i = 0; i < N; i++) {
      for (var j = 0; j < N; j++) {
        ctx.fillStyle = FHN_COLORS[grid[i][j]] || '#e8eff7';
        ctx.fillRect(padL + i * cw, padT + (N - 1 - j) * ch, cw + 0.6, ch + 0.6);
      }
    }
    var toX = function (x) { return padL + x * pw; };
    var toY = function (y) { return padT + (1 - y) * ph; };

    var pts = STATE.fhnMode === 'alg1'
      ? STATE.data.driven_fhn.alg1_crossings
      : STATE.data.driven_fhn.sobol_crossings;

    if (STATE.fhnMode === 'alg1') {
      ctx.strokeStyle = COLORS.teal;
      ctx.lineWidth = 1.6;
      for (var a = 0; a < pts.length; a++) {
        for (var b = a + 1; b < pts.length; b++) {
          if (Math.hypot(pts[a][0] - pts[b][0], pts[a][1] - pts[b][1]) < 0.075) {
            ctx.beginPath();
            ctx.moveTo(toX(pts[a][0]), toY(pts[a][1]));
            ctx.lineTo(toX(pts[b][0]), toY(pts[b][1]));
            ctx.stroke();
          }
        }
      }
    }
    for (var k = 0; k < pts.length; k++) {
      ctx.fillStyle = STATE.fhnMode === 'alg1' ? COLORS.teal : COLORS.orange;
      ctx.strokeStyle = COLORS.ink;
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.arc(toX(pts[k][0]), toY(pts[k][1]), STATE.fhnMode === 'alg1' ? 3.5 : 2.3, 0, Math.PI * 2);
      ctx.fill();
      if (STATE.fhnMode === 'alg1') ctx.stroke();
    }

    // Legend swatches along bottom
    ctx.font = '500 10px Inter, sans-serif';
    var lx = padL;
    for (var s = 0; s < FHN_NAMES.length; s++) {
      ctx.fillStyle = FHN_COLORS[s];
      ctx.fillRect(lx, h - 18, 10, 10);
      ctx.strokeStyle = '#94a3b8';
      ctx.strokeRect(lx, h - 18, 10, 10);
      ctx.fillStyle = COLORS.ink;
      ctx.fillText(FHN_NAMES[s], lx + 13, h - 9);
      lx += ctx.measureText(FHN_NAMES[s]).width + 24;
    }

    // Right: Correlated GP orthant probability arccos(rho)/pi
    var gctx = G.ctx, gw = G.w, gh = G.h;
    var gpL = 46, gpR = 18, gpT = 18, gpB = 34;
    var gpw = gw - gpL - gpR, gph = gh - gpT - gpB;
    var gX = function (r) { return gpL + ((r + 1) / 2) * gpw; };
    var gY = function (p) { return gpT + (1 - p) * gph; };

    gctx.clearRect(0, 0, gw, gh);
    gctx.strokeStyle = '#e2e8f0';
    gctx.lineWidth = 1;
    for (var gi = 0; gi <= 4; gi++) {
      var gy = gpT + (gi / 4) * gph;
      gctx.beginPath(); gctx.moveTo(gpL, gy); gctx.lineTo(gpL + gpw, gy); gctx.stroke();
    }

    // Independent 0.50 line
    gctx.strokeStyle = COLORS.muted;
    gctx.lineWidth = 1.6;
    gctx.setLineDash([6, 4]);
    gctx.beginPath(); gctx.moveTo(gpL, gY(0.5)); gctx.lineTo(gpL + gpw, gY(0.5)); gctx.stroke();
    gctx.setLineDash([]);

    // Exact Sheppard curve arccos(rho)/pi
    gctx.strokeStyle = COLORS.teal;
    gctx.lineWidth = 2.6;
    gctx.beginPath();
    for (var ri = 0; ri <= 120; ri++) {
      var rv = -0.99 + (ri / 120) * 1.98;
      var pv = Math.acos(rv) / Math.PI;
      if (ri === 0) gctx.moveTo(gX(rv), gY(pv));
      else gctx.lineTo(gX(rv), gY(pv));
    }
    gctx.stroke();

    // Live rho marker
    var curP = Math.acos(STATE.gpRho) / Math.PI;
    var mx = gX(STATE.gpRho), my = gY(curP);
    gctx.strokeStyle = COLORS.red;
    gctx.lineWidth = 1.4;
    gctx.setLineDash([3, 3]);
    gctx.beginPath(); gctx.moveTo(mx, gY(0.5)); gctx.lineTo(mx, my); gctx.stroke();
    gctx.setLineDash([]);
    gctx.fillStyle = COLORS.red;
    gctx.beginPath(); gctx.arc(mx, my, 5.5, 0, Math.PI * 2); gctx.fill();

    gctx.font = '600 11px Inter, sans-serif';
    gctx.fillStyle = COLORS.ink;
    gctx.fillText('Exact GP: ' + (curP * 100).toFixed(1) + '%', Math.min(gw - 125, mx + 8), Math.max(gpT + 14, my - 8));
    gctx.fillStyle = COLORS.muted;
    gctx.fillText('Independent approx. (50%)', gpL + 8, gY(0.5) - 6);
    gctx.fillText('Endpoint GP correlation rho', gpL + gpw * 0.34, gh - 8);

    var rBadge = document.getElementById('gp-rho-badge');
    var rVal = document.getElementById('val-gp-rho');
    if (rBadge) rBadge.textContent = 'rho = ' + STATE.gpRho.toFixed(2) + ' -> ' + (curP * 100).toFixed(1) + '% vs 50.0%';
    if (rVal) rVal.textContent = STATE.gpRho.toFixed(2);

    var e1 = STATE.data.e1_gp;
    if (STATE.activeTab === 'fhn-gp') {
      setFooterStory(
        'Correlated GP edge scoring cuts wasted high-correlation draws by 21% (' + e1.indep_high_rho_draws.toFixed(2) + ' -> ' + e1.corr_high_rho_draws.toFixed(2) + ') while FHN keeps 95.7% precision.',
        'Treating nearby GP endpoints as independent assigns a 50% crossing probability even when rho = 0.90, where the exact Sheppard orthant probability arccos(rho)/pi is only 14.4%. On Driven-FHN, co-oriented continuation achieves BP = 0.957 cleanly across Arnold-tongue junctions without false cross-tongue edges.',
        'Verified E1 GP Ablation (64 Paired Runs)',
        [
          { name: 'Exact Sheppard P(crossing | rho)', valText: (curP * 100).toFixed(1) + '%', pct: curP * 100, cls: '' },
          { name: 'Naive Independent P(crossing)', valText: '50.0%', pct: 50, cls: 'warn' },
          { name: 'Correlated GP High-rho Draws', valText: e1.corr_high_rho_draws.toFixed(2), pct: (e1.corr_high_rho_draws / 6) * 100, cls: '' },
          { name: 'Independent GP High-rho Draws', valText: e1.indep_high_rho_draws.toFixed(2), pct: (e1.indep_high_rho_draws / 6) * 100, cls: 'danger' }
        ]
      );
    }
  }

  // =========================================================================
  // TAB 4: QUANTUM METRIC COUNTEREXAMPLE & INTERACTIVE 3D BLOCH SPHERE
  // =========================================================================
  function project3D(x, y, z, yaw, pitch, cx, cy, scale) {
    var cyaw = Math.cos(yaw), syaw = Math.sin(yaw);
    var x1 = x * cyaw - y * syaw;
    var y1 = x * syaw + y * cyaw;
    var cp = Math.cos(pitch), sp = Math.sin(pitch);
    var y2 = y1 * cp - z * sp;
    var z2 = y1 * sp + z * cp;
    return { x: cx + x1 * scale, y: cy - z2 * scale, depth: y2 };
  }

  function drawQuantumGeomTab() {
    var cQ = document.getElementById('cv-qm-avoided');
    var cB = document.getElementById('cv-bloch-3d');
    if (!cQ || !cB) return;
    var Q = setupCanvas(cQ);
    var B = setupCanvas(cB);

    // Left: Two stacked sub-charts (top: energies E_+/-, bottom: Fubini-Study G_ll)
    var ctx = Q.ctx, w = Q.w, h = Q.h;
    var padL = 44, padR = 16, padT = 16, padB = 30;
    var pw = w - padL - padR;
    var midY = h * 0.48;
    var topH = midY - padT - 12;
    var botTop = midY + 12;
    var botH = h - padB - botTop;
    var delta = STATE.qmDelta;

    ctx.clearRect(0, 0, w, h);
    var toX = function (lam) { return padL + ((lam + 1) / 2) * pw; };

    // Top sub-chart: E_+/- = +/- sqrt(lam^2 + delta^2)
    var toYE = function (e) { return padT + ((1.2 - e) / 2.4) * topH; };
    ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 1;
    ctx.strokeRect(padL, padT, pw, topH);
    ctx.beginPath(); ctx.moveTo(toX(0), padT); ctx.lineTo(toX(0), padT + topH); ctx.stroke();

    ctx.strokeStyle = COLORS.blue; ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (var i = 0; i <= 100; i++) {
      var lam = -1 + (i / 100) * 2;
      var ep = Math.sqrt(lam * lam + delta * delta);
      if (i === 0) ctx.moveTo(toX(lam), toYE(ep)); else ctx.lineTo(toX(lam), toYE(ep));
    }
    ctx.stroke();

    ctx.strokeStyle = COLORS.teal; ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (var j = 0; j <= 100; j++) {
      var lam2 = -1 + (j / 100) * 2;
      var em = -Math.sqrt(lam2 * lam2 + delta * delta);
      if (j === 0) ctx.moveTo(toX(lam2), toYE(em)); else ctx.lineTo(toX(lam2), toYE(em));
    }
    ctx.stroke();

    ctx.font = '600 10.5px Inter, sans-serif';
    ctx.fillStyle = COLORS.ink;
    ctx.fillText(delta < 0.005 ? 'Exact level crossing (gap = 0)' : 'Avoided gap 2*Delta = ' + (2 * delta).toFixed(2), padL + 8, padT + 14);

    // Bottom sub-chart: Fubini-Study G_ll
    ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 1;
    ctx.strokeRect(padL, botTop, pw, botH);
    var peakG = delta < 0.005 ? 0 : 1 / (4 * delta * delta);
    var gCap = Math.max(8, Math.min(30, peakG * 1.15));
    var toYG = function (g) { return botTop + (1 - Math.min(g, gCap) / gCap) * botH; };

    ctx.strokeStyle = delta < 0.005 ? COLORS.red : COLORS.orange;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (var k = 0; k <= 140; k++) {
      var l3 = -1 + (k / 140) * 2;
      var gVal = delta < 0.005 ? 0 : (delta * delta) / (4 * Math.pow(l3 * l3 + delta * delta, 2));
      if (k === 0) ctx.moveTo(toX(l3), toYG(gVal)); else ctx.lineTo(toX(l3), toYG(gVal));
    }
    ctx.stroke();

    ctx.fillStyle = delta < 0.005 ? COLORS.red : COLORS.orange;
    ctx.fillText(
      delta < 0.005 ? 'Branchwise G_ll === 0 everywhere! (Metric-only misses crossing)' : 'Fubini-Study peak G_ll(0) = ' + peakG.toFixed(1) + ' (NO transition!)',
      padL + 8, botTop + 14
    );
    ctx.fillStyle = COLORS.muted;
    ctx.fillText('Parameter lambda', padL + pw * 0.40, h - 8);

    // Right: Interactive 3D Bloch sphere + measurement histogram
    var bctx = B.ctx, bw = B.w, bh = B.h;
    var bcx = bw * 0.38, bcy = bh * 0.50;
    var rad = Math.min(bw * 0.28, bh * 0.36);
    bctx.clearRect(0, 0, bw, bh);

    // Outer silhouette
    bctx.fillStyle = 'rgba(241, 245, 249, 0.55)';
    bctx.beginPath(); bctx.arc(bcx, bcy, rad, 0, Math.PI * 2); bctx.fill();
    bctx.strokeStyle = '#cbd5e1'; bctx.lineWidth = 1.3; bctx.stroke();

    // Wireframe circles (equator + two meridians)
    var drawCircle3D = function (fn, stroke, dash) {
      bctx.save();
      bctx.strokeStyle = stroke;
      bctx.lineWidth = 1.0;
      if (dash) bctx.setLineDash(dash);
      bctx.beginPath();
      for (var t = 0; t <= 64; t++) {
        var ang = (t / 64) * Math.PI * 2;
        var v = fn(ang);
        var pr = project3D(v[0], v[1], v[2], STATE.blochYaw, STATE.blochPitch, bcx, bcy, rad);
        if (t === 0) bctx.moveTo(pr.x, pr.y); else bctx.lineTo(pr.x, pr.y);
      }
      bctx.stroke();
      bctx.restore();
    };
    drawCircle3D(function (a) { return [Math.cos(a), Math.sin(a), 0]; }, '#94a3b8', [3, 3]);
    drawCircle3D(function (a) { return [Math.cos(a), 0, Math.sin(a)]; }, '#cbd5e1', null);
    drawCircle3D(function (a) { return [0, Math.cos(a), Math.sin(a)]; }, '#cbd5e1', null);

    // Axes X, Y, Z
    var axes = [
      { v: [1.18, 0, 0], lbl: '+X', col: STATE.blochBasis === 'X' ? COLORS.teal : '#94a3b8' },
      { v: [0, 1.18, 0], lbl: '+Y', col: '#94a3b8' },
      { v: [0, 0, 1.18], lbl: '+Z |0>', col: STATE.blochBasis === 'Z' ? COLORS.red : '#94a3b8' }
    ];
    for (var ai = 0; ai < axes.length; ai++) {
      var p0 = project3D(-axes[ai].v[0] * 0.85, -axes[ai].v[1] * 0.85, -axes[ai].v[2] * 0.85, STATE.blochYaw, STATE.blochPitch, bcx, bcy, rad);
      var p1 = project3D(axes[ai].v[0], axes[ai].v[1], axes[ai].v[2], STATE.blochYaw, STATE.blochPitch, bcx, bcy, rad);
      bctx.strokeStyle = axes[ai].col;
      bctx.lineWidth = axes[ai].col === '#94a3b8' ? 1.1 : 2.1;
      bctx.beginPath(); bctx.moveTo(p0.x, p0.y); bctx.lineTo(p1.x, p1.y); bctx.stroke();
      bctx.font = '600 10.5px Inter, sans-serif';
      bctx.fillStyle = axes[ai].col;
      bctx.fillText(axes[ai].lbl, p1.x + 4, p1.y + 3);
    }

    // State vectors |+> = (+1, 0, 0) and |-> = (-1, 0, 0)
    var oPt = project3D(0, 0, 0, STATE.blochYaw, STATE.blochPitch, bcx, bcy, rad);
    var plusPt = project3D(1, 0, 0, STATE.blochYaw, STATE.blochPitch, bcx, bcy, rad);
    var minusPt = project3D(-1, 0, 0, STATE.blochYaw, STATE.blochPitch, bcx, bcy, rad);
    bctx.strokeStyle = COLORS.teal; bctx.lineWidth = 3;
    bctx.beginPath(); bctx.moveTo(oPt.x, oPt.y); bctx.lineTo(plusPt.x, plusPt.y); bctx.stroke();
    bctx.fillStyle = COLORS.teal; bctx.beginPath(); bctx.arc(plusPt.x, plusPt.y, 5, 0, Math.PI * 2); bctx.fill();
    bctx.fillText('|+>', plusPt.x + 6, plusPt.y - 6);

    bctx.strokeStyle = COLORS.orange; bctx.lineWidth = 3;
    bctx.beginPath(); bctx.moveTo(oPt.x, oPt.y); bctx.lineTo(minusPt.x, minusPt.y); bctx.stroke();
    bctx.fillStyle = COLORS.orange; bctx.beginPath(); bctx.arc(minusPt.x, minusPt.y, 5, 0, Math.PI * 2); bctx.fill();
    bctx.fillText('|->', minusPt.x - 22, minusPt.y - 6);

    // Measurement probability readout panel on right side of Bloch canvas
    var rx = bw * 0.72, rw = bw * 0.24, ry = 44;
    bctx.font = '700 10.5px Inter, sans-serif';
    bctx.fillStyle = COLORS.ink;
    bctx.fillText(STATE.blochBasis + '-Basis Readout', rx, ry);
    var pPlus0 = STATE.blochBasis === 'X' ? 1.0 : 0.5;
    var pMinus0 = STATE.blochBasis === 'X' ? 0.0 : 0.5;
    var barRows = [
      { lbl: '|+> P(0)', val: pPlus0, col: COLORS.teal },
      { lbl: '|-> P(0)', val: pMinus0, col: COLORS.orange },
      { lbl: 'TV Dist.', val: Math.abs(pPlus0 - pMinus0), col: STATE.blochBasis === 'X' ? COLORS.blue : COLORS.red }
    ];
    for (var bi = 0; bi < barRows.length; bi++) {
      var by = ry + 26 + bi * 54;
      bctx.font = '600 10px Inter, sans-serif';
      bctx.fillStyle = COLORS.muted;
      bctx.fillText(barRows[bi].lbl + ': ' + (barRows[bi].val * 100).toFixed(0) + '%', rx, by);
      bctx.fillStyle = '#e2e8f0';
      bctx.fillRect(rx, by + 6, rw, 10);
      bctx.fillStyle = barRows[bi].col;
      bctx.fillRect(rx, by + 6, Math.max(2, rw * barRows[bi].val), 10);
    }

    var pkBadge = document.getElementById('qm-peak-badge');
    var blBadge = document.getElementById('bloch-basis-badge');
    var dVal = document.getElementById('val-qm-delta');
    if (pkBadge) {
      pkBadge.textContent = delta < 0.005
        ? 'Exact crossing: Gap = 0, G_ll === 0'
        : 'Gap = ' + (2 * delta).toFixed(2) + ' · Peak G = ' + peakG.toFixed(1);
    }
    if (blBadge) {
      blBadge.textContent = STATE.blochBasis === 'X'
        ? 'Measuring in X-basis (TV = 1.00, 100% resolved)'
        : 'Measuring in Z-basis (TV = 0.00, blind 50/50)';
    }
    if (dVal) dVal.textContent = delta.toFixed(2);

    if (STATE.activeTab === 'quantum-geom') {
      setFooterStory(
        'Fubini-Study peaks regulate step size (not transition truth), while adaptive measurement bases break Z-basis blindness.',
        'Drag Delta down to 0.00: for any Delta > 0 the gap stays open yet G_ll spikes sharply (100% false positives for a naive metric threshold); at Delta = 0 an exact crossing occurs while branchwise G_ll === 0 everywhere! Algorithm 3 uses G_ll strictly to schedule steps while testing gap closure and selecting informative measurement bases.',
        'Verified E3 Controls & E6 Fisher (6Q, S=2048)',
        [
          { name: 'Alg. 3 Avoided-Crossing False Positives', valText: '0.0%', pct: 2, cls: '' },
          { name: 'Alg. 3 Exact-Crossing Recall (Delta=0)', valText: '100%', pct: 100, cls: '' },
          { name: 'Normal-Fisher MAE (6Q Cluster)', valText: '0.0265', pct: 26, cls: '' },
          { name: 'Fixed Z-Blind Sign Accuracy (6Q)', valText: '41.7%', pct: 41.7, cls: 'danger' }
        ]
      );
    }
  }

  // =========================================================================
  // TAB 5: INTERACTIVE 3D QWZ CHERN TRANSITION SURFACES
  // =========================================================================
  function drawQwz3DTab() {
    if (!STATE.data) return;
    var c3 = document.getElementById('cv-qwz-3d');
    var c2 = document.getElementById('cv-qwz-slice');
    if (!c3 || !c2) return;
    var P3 = setupCanvas(c3);
    var P2 = setupCanvas(c2);

    var ctx = P3.ctx, w = P3.w, h = P3.h;
    var cx = w * 0.5, cy = h * 0.52;
    var scale = Math.min(w, h) * 0.34;
    ctx.clearRect(0, 0, w, h);

    // Normalize (tx in [0.35,1.35], ty in [0.35,1.35], m in [-2.7,2.7]) -> [-1,1]^3
    var norm = function (tx, ty, m) {
      return [(tx - 0.85) / 0.5, (ty - 0.85) / 0.5, m / 2.7];
    };
    var proj = function (tx, ty, m) {
      var v = norm(tx, ty, m);
      return project3D(v[0], v[1], v[2], STATE.qwzYaw, STATE.qwzPitch, cx, cy, scale);
    };

    // Build Z-sorted translucent plane quads for the 4 critical planes m = s1*tx + s2*ty
    var quads = [];
    var signs = [
      { s1: -1, s2: -1, col: 'rgba(13, 148, 136, 0.24)', edge: 'rgba(13, 148, 136, 0.45)' },
      { s1: -1, s2: 1, col: 'rgba(37, 99, 235, 0.22)', edge: 'rgba(37, 99, 235, 0.42)' },
      { s1: 1, s2: -1, col: 'rgba(37, 99, 235, 0.22)', edge: 'rgba(37, 99, 235, 0.42)' },
      { s1: 1, s2: 1, col: 'rgba(13, 148, 136, 0.24)', edge: 'rgba(13, 148, 136, 0.45)' }
    ];
    var G = 5;
    for (var s = 0; s < signs.length; s++) {
      var sg = signs[s];
      for (var ix = 0; ix < G; ix++) {
        var tx0 = 0.35 + (ix / G) * 1.0, tx1 = 0.35 + ((ix + 1) / G) * 1.0;
        for (var iy = 0; iy < G; iy++) {
          var ty0 = 0.35 + (iy / G) * 1.0, ty1 = 0.35 + ((iy + 1) / G) * 1.0;
          var p00 = proj(tx0, ty0, sg.s1 * tx0 + sg.s2 * ty0);
          var p10 = proj(tx1, ty0, sg.s1 * tx1 + sg.s2 * ty0);
          var p11 = proj(tx1, ty1, sg.s1 * tx1 + sg.s2 * ty1);
          var p01 = proj(tx0, ty1, sg.s1 * tx0 + sg.s2 * ty1);
          quads.push({
            pts: [p00, p10, p11, p01],
            depth: 0.25 * (p00.depth + p10.depth + p11.depth + p01.depth),
            col: sg.col,
            edge: sg.edge
          });
        }
      }
    }
    quads.sort(function (a, b) { return a.depth - b.depth; });

    // Draw bounding cube back edges
    var corners = [
      proj(0.35, 0.35, -2.7), proj(1.35, 0.35, -2.7), proj(1.35, 1.35, -2.7), proj(0.35, 1.35, -2.7),
      proj(0.35, 0.35, 2.7), proj(1.35, 0.35, 2.7), proj(1.35, 1.35, 2.7), proj(0.35, 1.35, 2.7)
    ];
    var cubeEdges = [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 0.9;
    for (var ce = 0; ce < cubeEdges.length; ce++) {
      var a0 = corners[cubeEdges[ce][0]], a1 = corners[cubeEdges[ce][1]];
      ctx.beginPath(); ctx.moveTo(a0.x, a0.y); ctx.lineTo(a1.x, a1.y); ctx.stroke();
    }

    // Draw Z-sorted critical surfaces
    for (var qi = 0; qi < quads.length; qi++) {
      var q = quads[qi];
      ctx.fillStyle = q.col;
      ctx.strokeStyle = q.edge;
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(q.pts[0].x, q.pts[0].y);
      ctx.lineTo(q.pts[1].x, q.pts[1].y);
      ctx.lineTo(q.pts[2].x, q.pts[2].y);
      ctx.lineTo(q.pts[3].x, q.pts[3].y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Highlight current ty slice frame in amber
    var sl = [
      proj(0.35, STATE.qwzTy, -2.7), proj(1.35, STATE.qwzTy, -2.7),
      proj(1.35, STATE.qwzTy, 2.7), proj(0.35, STATE.qwzTy, 2.7)
    ];
    ctx.strokeStyle = COLORS.orange;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(sl[0].x, sl[0].y); ctx.lineTo(sl[1].x, sl[1].y);
    ctx.lineTo(sl[2].x, sl[2].y); ctx.lineTo(sl[3].x, sl[3].y);
    ctx.closePath(); ctx.stroke();

    // Overlay real Algorithm 1 3D crossing points
    var qpts = STATE.data.qwz_3d.points;
    var qerrs = STATE.data.qwz_3d.plane_errors;
    for (var pi = 0; pi < qpts.length; pi++) {
      var pt3 = proj(qpts[pi][1], qpts[pi][2], qpts[pi][0]);
      var near = Math.abs(qpts[pi][2] - STATE.qwzTy) < 0.12;
      ctx.fillStyle = near ? COLORS.red : (qerrs[pi] < 0.04 ? COLORS.teal : COLORS.purple);
      ctx.beginPath();
      ctx.arc(pt3.x, pt3.y, near ? 3.2 : 2.1, 0, Math.PI * 2);
      ctx.fill();
    }

    // Axis captions
    ctx.font = '600 11px Inter, sans-serif';
    ctx.fillStyle = COLORS.ink;
    ctx.fillText('t_x', corners[1].x + 4, corners[1].y + 10);
    ctx.fillText('t_y', corners[2].x + 4, corners[2].y + 10);
    ctx.fillText('m', corners[4].x - 14, corners[4].y);

    // Right: 2D Chern phase slice (m, tx) at live ty
    var sctx = P2.ctx, sw = P2.w, sh = P2.h;
    var padL = 44, padR = 16, padT = 16, padB = 34;
    var pw = sw - padL - padR, ph = sh - padT - padB;
    var mMin = -2.7, mMax = 2.7, txMin = 0.35, txMax = 1.35;
    var toX = function (mv) { return padL + ((mv - mMin) / (mMax - mMin)) * pw; };
    var toY = function (txv) { return padT + ((txMax - txv) / (txMax - txMin)) * ph; };
    var ty = STATE.qwzTy;

    sctx.clearRect(0, 0, sw, sh);
    // Pixel-grid phase shading (C=+1 rose, C=-1 blue, C=0 light slate)
    var NX = 90, NY = 54;
    var dx = pw / NX, dy = ph / NY;
    for (var gx = 0; gx < NX; gx++) {
      var mv = mMin + ((gx + 0.5) / NX) * (mMax - mMin);
      for (var gy = 0; gy < NY; gy++) {
        var txv = txMax - ((gy + 0.5) / NY) * (txMax - txMin);
        var cVal = 0;
        if (-(txv + ty) < mv && mv < -Math.abs(txv - ty)) cVal = 1;
        else if (Math.abs(txv - ty) < mv && mv < (txv + ty)) cVal = -1;
        sctx.fillStyle = cVal === 1 ? '#f8d8d6' : (cVal === -1 ? '#d9e8f5' : '#f1f5f9');
        sctx.fillRect(padL + gx * dx, padT + gy * dy, dx + 0.7, dy + 0.7);
      }
    }

    // Analytic gap-closing lines m = +/- tx +/- ty
    sctx.strokeStyle = COLORS.ink;
    sctx.lineWidth = 1.4;
    sctx.setLineDash([5, 3]);
    for (var s1 = -1; s1 <= 1; s1 += 2) {
      for (var s2 = -1; s2 <= 1; s2 += 2) {
        sctx.beginPath();
        sctx.moveTo(toX(s1 * txMin + s2 * ty), toY(txMin));
        sctx.lineTo(toX(s1 * txMax + s2 * ty), toY(txMax));
        sctx.stroke();
      }
    }
    sctx.setLineDash([]);

    // Overlay nearby Alg 1 crossings
    for (var k = 0; k < qpts.length; k++) {
      if (Math.abs(qpts[k][2] - ty) < 0.14) {
        sctx.fillStyle = COLORS.teal;
        sctx.strokeStyle = COLORS.ink;
        sctx.lineWidth = 0.6;
        sctx.beginPath();
        sctx.arc(toX(qpts[k][0]), toY(qpts[k][1]), 3.3, 0, Math.PI * 2);
        sctx.fill(); sctx.stroke();
      }
    }

    // Verified FHS Chern checkpoints near ty
    var fhs = STATE.data.qwz_3d.fhs_checks;
    for (var fi = 0; fi < fhs.length; fi++) {
      if (Math.abs(fhs[fi].ty - ty) < 0.18) {
        var fx = toX(fhs[fi].m), fy = toY(fhs[fi].tx);
        sctx.fillStyle = fhs[fi].fhs_C === 1 ? COLORS.red : (fhs[fi].fhs_C === -1 ? COLORS.blue : COLORS.muted);
        sctx.beginPath();
        sctx.moveTo(fx, fy - 6); sctx.lineTo(fx + 6, fy); sctx.lineTo(fx, fy + 6); sctx.lineTo(fx - 6, fy);
        sctx.closePath(); sctx.fill();
      }
    }

    sctx.font = '700 12px Inter, sans-serif';
    sctx.fillStyle = COLORS.red; sctx.fillText('C = +1', toX(-ty - 0.15), toY(0.85));
    sctx.fillStyle = COLORS.blue; sctx.fillText('C = -1', toX(ty - 0.25), toY(0.85));
    sctx.fillStyle = COLORS.muted; sctx.fillText('C = 0', toX(-0.18), toY(0.48));
    sctx.font = '600 11px Inter, sans-serif';
    sctx.fillText('Mass m', padL + pw * 0.44, sh - 8);
    sctx.fillText('t_x', 10, padT + 14);

    var tyB = document.getElementById('qwz-ty-badge');
    var tyV = document.getElementById('val-qwz-ty');
    if (tyB) tyB.textContent = 't_y = ' + ty.toFixed(2) + ' · 9/9 FHS Chern checkpoints verified';
    if (tyV) tyV.textContent = ty.toFixed(2);

    var qm = STATE.data.qwz_3d.metrics;
    if (STATE.activeTab === 'qwz3d') {
      setFooterStory(
        '3D QWZ topological planes localized to median error ' + qm.alg1_plane_err.toFixed(3) + ' (2.5x tighter than static PCC, BP = ' + qm.alg1_bp.toFixed(3) + ').',
        'In 3D (m, t_x, t_y) space, four intersecting gap-closing planes m = +/- t_x +/- t_y separate topological Chern phases C = +1, -1, and trivial C = 0. Drag the 3D view or sweep t_y to inspect how Algorithm 1 localizes the 2D surfaces while FHS Berry plaquettes certify the exact integer invariant in every interior sector.',
        'Verified 3D QWZ Benchmark (B = 1536, 4 seeds)',
        [
          { name: 'Alg. 1 Median Plane Error', valText: qm.alg1_plane_err.toFixed(3), pct: Math.min(100, (qm.alg1_plane_err / 0.08) * 100), cls: '' },
          { name: 'Static PCC Median Plane Error', valText: qm.pcc_plane_err.toFixed(3), pct: Math.min(100, (qm.pcc_plane_err / 0.08) * 100), cls: 'warn' },
          { name: 'Alg. 1 Boundary Precision (BP)', valText: (qm.alg1_bp * 100).toFixed(1) + '%', pct: qm.alg1_bp * 100, cls: '' },
          { name: 'FHS Lattice Chern Certification', valText: '9 / 9 (100%)', pct: 100, cls: '' }
        ]
      );
    }
  }

  // =========================================================================
  // HARDWARE TABLE & CONTROLS WIRING
  // =========================================================================
  function populateHardwareTable(rows) {
    var tbody = document.getElementById('hardware-tbody');
    if (!tbody || !rows) return;
    var trs = [];
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      var tr = el('tr');
      tr.appendChild(el('td', null, r.experiment));
      var idCell = el('td');
      idCell.appendChild(el('code', null, r.job_id));
      tr.appendChild(idCell);
      tr.appendChild(el('td', null, r.qubits));
      tr.appendChild(el('td', null, String(r.circuits)));
      tr.appendChild(el('td', null, r.shots.toLocaleString('en-US')));
      tr.appendChild(el('td', null, r.outcome));
      trs.push(tr);
    }
    tbody.replaceChildren.apply(tbody, trs);
  }

  function switchTab(tabName) {
    STATE.activeTab = tabName;
    var tabs = document.querySelectorAll('[data-lab-tab]');
    for (var i = 0; i < tabs.length; i++) {
      var isCur = tabs[i].getAttribute('data-lab-tab') === tabName;
      tabs[i].setAttribute('aria-selected', isCur ? 'true' : 'false');
    }
    var panels = ['continuation', 'bautin', 'fhn-gp', 'quantum-geom', 'qwz3d'];
    for (var p = 0; p < panels.length; p++) {
      var pnl = document.getElementById('panel-' + panels[p]);
      if (pnl) pnl.hidden = panels[p] !== tabName;
    }
    renderActiveTab();
  }

  function renderActiveTab() {
    if (STATE.activeTab === 'continuation') drawContinuationTab();
    else if (STATE.activeTab === 'bautin') drawBautinTab();
    else if (STATE.activeTab === 'fhn-gp') drawFhnGpTab();
    else if (STATE.activeTab === 'quantum-geom') drawQuantumGeomTab();
    else if (STATE.activeTab === 'qwz3d') drawQwz3DTab();
  }

  function animLoop(ts) {
    if (STATE.activeTab === 'continuation' && STATE.contPlaying && STATE.data) {
      if (ts - STATE.contLastTick > 75) {
        STATE.contLastTick = ts;
        STATE.contStep += 8;
        if (STATE.contStep > 512) STATE.contStep = 24;
        drawContinuationTab();
      }
    } else if (STATE.activeTab === 'bautin') {
      stepBautinParticles(0.032);
      drawBautinTab();
    } else if (STATE.activeTab === 'qwz3d' && STATE.qwzAutoSpin && !STATE.qwzDragging) {
      STATE.qwzYaw += 0.008;
      drawQwz3DTab();
    }
    window.requestAnimationFrame(animLoop);
  }

  function bindEvents() {
    var tabs = document.querySelectorAll('[data-lab-tab]');
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].addEventListener('click', function () {
        switchTab(this.getAttribute('data-lab-tab'));
      });
    }

    // Tab 1 controls
    var btnPlay = document.getElementById('btn-cont-play');
    if (btnPlay) {
      btnPlay.addEventListener('click', function () {
        STATE.contPlaying = !STATE.contPlaying;
        btnPlay.textContent = STATE.contPlaying ? 'Pause Replay' : 'Resume Replay';
      });
    }
    var btnGeom = document.getElementById('btn-cont-geom');
    if (btnGeom) {
      btnGeom.addEventListener('click', function () {
        STATE.contGeom = STATE.contGeom === 'annulus' ? 'unequal_pair' : 'annulus';
        btnGeom.textContent = STATE.contGeom === 'annulus' ? 'Switch: Unequal Pair' : 'Switch: Thin Annulus';
        STATE.contStep = 24;
        drawContinuationTab();
      });
    }
    var rngStep = document.getElementById('rng-cont-step');
    if (rngStep) {
      rngStep.addEventListener('input', function () {
        STATE.contPlaying = false;
        if (btnPlay) btnPlay.textContent = 'Resume Replay';
        STATE.contStep = parseInt(rngStep.value, 10) || 512;
        drawContinuationTab();
      });
    }

    // Tab 2 controls + canvas drag
    var rngB = document.getElementById('rng-bautin-b');
    var rngA = document.getElementById('rng-bautin-a');
    if (rngB) rngB.addEventListener('input', function () { STATE.bautinB = parseFloat(rngB.value); drawBautinTab(); });
    if (rngA) rngA.addEventListener('input', function () { STATE.bautinA = parseFloat(rngA.value); drawBautinTab(); });
    var btnBReset = document.getElementById('btn-bautin-reset');
    if (btnBReset) {
      btnBReset.addEventListener('click', function () {
        STATE.bautinB = 1.0; STATE.bautinA = -0.15;
        if (rngB) rngB.value = '1.00';
        if (rngA) rngA.value = '-0.15';
        initBautinParticles();
        drawBautinTab();
      });
    }
    var cvBP = document.getElementById('cv-bautin-param');
    if (cvBP) {
      var updateBautinFromPtr = function (ev) {
        var rect = cvBP.getBoundingClientRect();
        var x = ev.clientX - rect.left;
        var y = ev.clientY - rect.top;
        var padL = 44, padR = 16, padT = 18, padB = 34;
        var pw = rect.width - padL - padR, ph = rect.height - padT - padB;
        var nb = -1.0 + Math.max(0, Math.min(1, (x - padL) / pw)) * 2.3;
        var na = 0.35 - Math.max(0, Math.min(1, (y - padT) / ph)) * 0.75;
        STATE.bautinB = nb;
        STATE.bautinA = na;
        if (rngB) rngB.value = nb.toFixed(2);
        if (rngA) rngA.value = na.toFixed(2);
        drawBautinTab();
      };
      cvBP.addEventListener('pointerdown', function (e) { STATE.bautinDragging = true; updateBautinFromPtr(e); });
      window.addEventListener('pointermove', function (e) { if (STATE.bautinDragging) updateBautinFromPtr(e); });
      window.addEventListener('pointerup', function () { STATE.bautinDragging = false; });
    }

    // Tab 3 controls
    var rngRho = document.getElementById('rng-gp-rho');
    if (rngRho) rngRho.addEventListener('input', function () { STATE.gpRho = parseFloat(rngRho.value); drawFhnGpTab(); });
    var btnFhn = document.getElementById('btn-fhn-toggle');
    if (btnFhn) {
      btnFhn.addEventListener('click', function () {
        STATE.fhnMode = STATE.fhnMode === 'alg1' ? 'sobol' : 'alg1';
        btnFhn.textContent = STATE.fhnMode === 'alg1' ? 'Overlay: Alg. 1 Frontier' : 'Overlay: Sobol Baseline';
        drawFhnGpTab();
      });
    }

    // Tab 4 controls + Bloch 3D drag
    var rngDelta = document.getElementById('rng-qm-delta');
    if (rngDelta) rngDelta.addEventListener('input', function () { STATE.qmDelta = parseFloat(rngDelta.value); drawQuantumGeomTab(); });
    var btnBasis = document.getElementById('btn-bloch-basis');
    if (btnBasis) {
      btnBasis.addEventListener('click', function () {
        STATE.blochBasis = STATE.blochBasis === 'X' ? 'Z' : 'X';
        drawQuantumGeomTab();
      });
    }
    var cvBloch = document.getElementById('cv-bloch-3d');
    if (cvBloch) {
      cvBloch.addEventListener('pointerdown', function (e) {
        STATE.blochDragging = true; STATE.blochLastX = e.clientX; STATE.blochLastY = e.clientY;
      });
      window.addEventListener('pointermove', function (e) {
        if (!STATE.blochDragging) return;
        STATE.blochYaw += (e.clientX - STATE.blochLastX) * 0.012;
        STATE.blochPitch = Math.max(-1.2, Math.min(1.2, STATE.blochPitch + (e.clientY - STATE.blochLastY) * 0.012));
        STATE.blochLastX = e.clientX; STATE.blochLastY = e.clientY;
        drawQuantumGeomTab();
      });
      window.addEventListener('pointerup', function () { STATE.blochDragging = false; });
    }

    // Tab 5 controls + QWZ 3D drag
    var rngTy = document.getElementById('rng-qwz-ty');
    if (rngTy) rngTy.addEventListener('input', function () { STATE.qwzTy = parseFloat(rngTy.value); drawQwz3DTab(); });
    var btnSpin = document.getElementById('btn-qwz-spin');
    if (btnSpin) {
      btnSpin.addEventListener('click', function () {
        STATE.qwzAutoSpin = !STATE.qwzAutoSpin;
        btnSpin.textContent = STATE.qwzAutoSpin ? 'Pause Auto-Rotate' : 'Resume Auto-Rotate';
      });
    }
    var cvQwz = document.getElementById('cv-qwz-3d');
    if (cvQwz) {
      cvQwz.addEventListener('pointerdown', function (e) {
        STATE.qwzDragging = true; STATE.qwzAutoSpin = false;
        STATE.qwzLastX = e.clientX; STATE.qwzLastY = e.clientY;
      });
      window.addEventListener('pointermove', function (e) {
        if (!STATE.qwzDragging) return;
        STATE.qwzYaw += (e.clientX - STATE.qwzLastX) * 0.012;
        STATE.qwzPitch = Math.max(-1.1, Math.min(1.1, STATE.qwzPitch + (e.clientY - STATE.qwzLastY) * 0.012));
        STATE.qwzLastX = e.clientX; STATE.qwzLastY = e.clientY;
        drawQwz3DTab();
      });
      window.addEventListener('pointerup', function () { STATE.qwzDragging = false; });
    }

    // BibTeX copy
    var btnBib = document.getElementById('copy-bib');
    var codeBib = document.getElementById('bib-code');
    if (btnBib && codeBib) {
      btnBib.addEventListener('click', function () {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(codeBib.textContent || '').then(function () {
            btnBib.textContent = 'Copied!';
            window.setTimeout(function () { btnBib.textContent = 'Copy BibTeX'; }, 1800);
          });
        }
      });
    }

    window.addEventListener('resize', renderActiveTab);
  }

  function init() {
    initBautinParticles();
    bindEvents();

    if (typeof window.renderMathInElement === 'function') {
      window.renderMathInElement(document.body, {
        delimiters: [
          { left: '\\[', right: '\\]', display: true },
          { left: '\\(', right: '\\)', display: false }
        ],
        throwOnError: false
      });
    }

    fetch('data/frontier_live_data.json')
      .then(function (resp) { return resp.json(); })
      .then(function (json) {
        STATE.data = json;
        var kpi = document.getElementById('kpi-configs');
        if (kpi && json.meta && json.meta.total_tacc_configs) {
          kpi.textContent = json.meta.total_tacc_configs.toLocaleString('en-US');
        }
        populateHardwareTable(json.hardware_jobs || []);
        renderActiveTab();
        window.requestAnimationFrame(animLoop);
      })
      .catch(function (err) {
        console.error('Failed to load Frontier live data:', err);
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
