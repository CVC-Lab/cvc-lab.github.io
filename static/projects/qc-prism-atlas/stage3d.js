/* ==========================================================================
   QC PRISM: Interactive 3D Spatial Physics & Stereoscopic VR Stage
   Pure self-contained 3D perspective & depth-sorted painter/shader renderer
   with smooth drag-to-orbit, scroll-to-zoom, pointer parallax, live particles,
   and Side-by-Side Spatial Stereo 3D View (VR / cross-view depth mode).
   Zero external dependencies; strict CSP 'self' compliant; createElement/Canvas only.
   ========================================================================== */
(function () {
  "use strict";

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function projectPoint(x, y, z, cam, vp) {
    var cy = Math.cos(cam.yaw);
    var sy = Math.sin(cam.yaw);
    var cp = Math.cos(cam.pitch);
    var sp = Math.sin(cam.pitch);

    var x1 = x * cy - z * sy + (cam.eyeOffset || 0);
    var z1 = x * sy + z * cy;
    var y2 = y * cp - z1 * sp;
    var z2 = y * sp + z1 * cp + cam.dist;

    if (z2 < 0.35) z2 = 0.35;
    var scale = (vp.fov * cam.zoom) / z2;
    return {
      sx: vp.cx + x1 * scale,
      sy: vp.cy - y2 * scale,
      depth: z2,
      scale: scale
    };
  }

  function drawQuadList(ctx, quads) {
    quads.sort(function (a, b) {
      return b.depth - a.depth;
    });
    for (var i = 0; i < quads.length; i++) {
      var q = quads[i];
      ctx.beginPath();
      ctx.moveTo(q.p0.sx, q.p0.sy);
      ctx.lineTo(q.p1.sx, q.p1.sy);
      ctx.lineTo(q.p2.sx, q.p2.sy);
      ctx.lineTo(q.p3.sx, q.p3.sy);
      ctx.closePath();
      if (q.fill) {
        ctx.fillStyle = q.fill;
        ctx.fill();
      }
      if (q.stroke) {
        ctx.strokeStyle = q.stroke;
        ctx.lineWidth = q.lw || 0.7;
        ctx.stroke();
      }
    }
  }

  function draw3DAxesBox(ctx, cam, vp, labels) {
    var corners = [
      [-1.3, -0.75, -1.3],
      [1.3, -0.75, -1.3],
      [1.3, -0.75, 1.3],
      [-1.3, -0.75, 1.3]
    ];
    var pts = corners.map(function (c) {
      return projectPoint(c[0], c[1], c[2], cam, vp);
    });
    ctx.save();
    ctx.strokeStyle = "rgba(148, 163, 184, 0.24)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (var i = 0; i < 4; i++) {
      var n = (i + 1) % 4;
      ctx.moveTo(pts[i].sx, pts[i].sy);
      ctx.lineTo(pts[n].sx, pts[n].sy);
    }
    ctx.stroke();

    if (labels) {
      ctx.fillStyle = "rgba(203, 213, 225, 0.82)";
      ctx.font = "600 11px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
      var px = projectPoint(1.42, -0.75, 0, cam, vp);
      var pz = projectPoint(0, -0.75, 1.44, cam, vp);
      var py = projectPoint(-1.32, 0.92, -1.32, cam, vp);
      ctx.fillText(labels.x || "Control X", px.sx - 24, px.sy + 4);
      ctx.fillText(labels.z || "Control Y", pz.sx - 24, pz.sy + 12);
      ctx.fillText(labels.y || "Height", py.sx - 12, py.sy - 6);
    }
    ctx.restore();
  }

  /* ========================================================================
     PAGE 1 (SEARCH):
     Mode 'saddle': 3D Atomistic Mountain-Pass (Saddle) Energy Landscape
     Mode 'hopf3d': 3D Curved FitzHugh-Nagumo Hopf Sheet in (epsilon, b, I)
     ======================================================================== */
  function evalSaddleEnergy(u, v) {
    // Two deep valleys at (-0.82, 0) and (+0.82, 0), index-1 saddle pass at (0, 0), high steric peaks at (0, +-0.95)
    var doubleWell = 0.72 * Math.pow(u * u - 0.72, 2);
    var transverse = 0.88 * v * v + 0.16 * v * v * v * v;
    var stericBump = 0.34 * Math.exp(-3.4 * (u * u + (v - 0.85) * (v - 0.85))) +
                     0.34 * Math.exp(-3.4 * (u * u + (v + 0.85) * (v + 0.85)));
    return doubleWell + transverse + stericBump - 0.48;
  }

  function renderSearchScene(ctx, cam, vp, state, t) {
    draw3DAxesBox(ctx, cam, vp, state.mode === "saddle"
      ? { x: "Reaction path", z: "Side vibration", y: "Energy E" }
      : { x: "Timescale \u03b5", z: "Slope b", y: "Drive current I" });

    var quads = [];
    var N = 26;
    var i, j;

    if (state.mode === "saddle") {
      for (i = 0; i < N; i++) {
        var u0 = -1.25 + (2.5 * i) / N;
        var u1 = -1.25 + (2.5 * (i + 1)) / N;
        for (j = 0; j < N; j++) {
          var v0 = -1.2 + (2.4 * j) / N;
          var v1 = -1.2 + (2.4 * (j + 1)) / N;

          var e00 = clamp(evalSaddleEnergy(u0, v0), -0.65, 1.15);
          var e10 = clamp(evalSaddleEnergy(u1, v0), -0.65, 1.15);
          var e11 = clamp(evalSaddleEnergy(u1, v1), -0.65, 1.15);
          var e01 = clamp(evalSaddleEnergy(u0, v1), -0.65, 1.15);

          var em = 0.25 * (e00 + e10 + e11 + e01);
          var um = 0.5 * (u0 + u1);
          var vm = 0.5 * (v0 + v1);

          var p0 = projectPoint(u0, e00 * 0.78, v0, cam, vp);
          var p1 = projectPoint(u1, e10 * 0.78, v0, cam, vp);
          var p2 = projectPoint(u1, e11 * 0.78, v1, cam, vp);
          var p3 = projectPoint(u0, e01 * 0.78, v1, cam, vp);

          var nearSaddle = Math.exp(-9.0 * (um * um + vm * vm));
          var normH = clamp((em + 0.48) / 1.45, 0, 1);

          var r = Math.round(18 + normH * 195 + nearSaddle * 42);
          var g = Math.round(62 + (1 - Math.abs(normH - 0.45)) * 115 + nearSaddle * 55);
          var b = Math.round(145 + (1 - normH) * 95 - nearSaddle * 75);

          quads.push({
            p0: p0, p1: p1, p2: p2, p3: p3,
            depth: 0.25 * (p0.depth + p1.depth + p2.depth + p3.depth),
            fill: "rgba(" + clamp(r, 0, 255) + "," + clamp(g, 0, 255) + "," + clamp(b, 0, 255) + ",0.84)",
            stroke: nearSaddle > 0.42 ? "rgba(253, 224, 71, 0.65)" : "rgba(148, 163, 184, 0.16)",
            lw: nearSaddle > 0.42 ? 1.1 : 0.55
          });
        }
      }

      // Optional translucent fast-shortcut warped proxy mesh when toggled
      if (state.overlay) {
        for (i = 0; i < N; i += 2) {
          var pu0 = -1.25 + (2.5 * i) / N;
          var pu1 = -1.25 + (2.5 * (i + 2)) / N;
          for (j = 0; j < N; j += 2) {
            var pv0 = -1.2 + (2.4 * j) / N;
            var pv1 = -1.2 + (2.4 * (j + 2)) / N;
            var warp00 = evalSaddleEnergy(pu0, pv0) + 0.26 * Math.sin(2.5 * pu0) * Math.cos(2.1 * pv0) + 0.16;
            var warp10 = evalSaddleEnergy(pu1, pv0) + 0.26 * Math.sin(2.5 * pu1) * Math.cos(2.1 * pv0) + 0.16;
            var warp11 = evalSaddleEnergy(pu1, pv1) + 0.26 * Math.sin(2.5 * pu1) * Math.cos(2.1 * pv1) + 0.16;
            var warp01 = evalSaddleEnergy(pu0, pv1) + 0.26 * Math.sin(2.5 * pu0) * Math.cos(2.1 * pv1) + 0.16;

            var wp0 = projectPoint(pu0, clamp(warp00, -0.6, 1.2) * 0.78, pv0, cam, vp);
            var wp1 = projectPoint(pu1, clamp(warp10, -0.6, 1.2) * 0.78, pv0, cam, vp);
            var wp2 = projectPoint(pu1, clamp(warp11, -0.6, 1.2) * 0.78, pv1, cam, vp);
            var wp3 = projectPoint(pu0, clamp(warp01, -0.6, 1.2) * 0.78, pv1, cam, vp);
            quads.push({
              p0: wp0, p1: wp1, p2: wp2, p3: wp3,
              depth: 0.25 * (wp0.depth + wp1.depth + wp2.depth + wp3.depth) - 0.02,
              fill: "rgba(244, 63, 94, 0.13)",
              stroke: "rgba(251, 113, 133, 0.52)",
              lw: 0.85
            });
          }
        }
      }

      drawQuadList(ctx, quads);

      // Draw animated hopping ions along minimum-energy pathway from valley A (-0.85, 0) over saddle (0, 0) to valley B (+0.85, 0)
      ctx.save();
      ctx.beginPath();
      for (var k = 0; k <= 40; k++) {
        var uu = -0.92 + (1.84 * k) / 40;
        var ee = evalSaddleEnergy(uu, 0) * 0.78 + 0.03;
        var pp = projectPoint(uu, ee, 0, cam, vp);
        if (k === 0) ctx.moveTo(pp.sx, pp.sy);
        else ctx.lineTo(pp.sx, pp.sy);
      }
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // Saddle pass beacon
      var sp = projectPoint(0, evalSaddleEnergy(0, 0) * 0.78 + 0.04, 0, cam, vp);
      var pulse = 6 + 3 * Math.sin(t * 3.4);
      ctx.beginPath();
      ctx.arc(sp.sx, sp.sy, pulse + 5, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(250, 204, 21, 0.24)";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(sp.sx, sp.sy, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = "#facc15";
      ctx.fill();
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Moving ion particle
      var phase = ((t * 0.36) % 1);
      var ionU = -0.88 + 1.76 * (0.5 - 0.5 * Math.cos(phase * Math.PI * 2));
      var ionE = evalSaddleEnergy(ionU, 0) * 0.78 + 0.05;
      var ip = projectPoint(ionU, ionE, 0, cam, vp);
      ctx.beginPath();
      ctx.arc(ip.sx, ip.sy, 6.2, 0, Math.PI * 2);
      ctx.fillStyle = "#38bdf8";
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.fillStyle = "#fef08a";
      ctx.font = "600 11.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
      ctx.fillText("Mountain-pass saddle (k = 1)", sp.sx + 10, sp.sy - 10);
      ctx.restore();
    } else {
      // Mode 'hopf3d': 3D Curved Hopf Tipping Sheet in (epsilon, b, I)
      for (i = 0; i < N; i++) {
        var x0 = -1.2 + (2.4 * i) / N;
        var x1 = -1.2 + (2.4 * (i + 1)) / N;
        for (j = 0; j < N; j++) {
          var z0 = -1.2 + (2.4 * j) / N;
          var z1 = -1.2 + (2.4 * (j + 1)) / N;

          var h00 = 0.48 * Math.sin(1.35 * x0 + 0.6 * z0 * z0) - 0.22 * x0 * z0;
          var h10 = 0.48 * Math.sin(1.35 * x1 + 0.6 * z0 * z0) - 0.22 * x1 * z0;
          var h11 = 0.48 * Math.sin(1.35 * x1 + 0.6 * z1 * z1) - 0.22 * x1 * z1;
          var h01 = 0.48 * Math.sin(1.35 * x0 + 0.6 * z1 * z1) - 0.22 * x0 * z1;

          var q0 = projectPoint(x0, h00, z0, cam, vp);
          var q1 = projectPoint(x1, h10, z0, cam, vp);
          var q2 = projectPoint(x1, h11, z1, cam, vp);
          var q3 = projectPoint(x0, h01, z1, cam, vp);

          quads.push({
            p0: q0, p1: q1, p2: q2, p3: q3,
            depth: 0.25 * (q0.depth + q1.depth + q2.depth + q3.depth),
            fill: "rgba(245, 158, 11, 0.34)",
            stroke: "rgba(253, 224, 71, 0.45)",
            lw: 0.7
          });
        }
      }
      drawQuadList(ctx, quads);

      // Candidate library dots in 3D cube (blue unmarked, bright gold hits on sheet)
      ctx.save();
      for (var m = 0; m < 85; m++) {
        var cx = Math.sin(m * 12.9898) * 1.15;
        var cz = Math.cos(m * 78.233) * 1.15;
        var sheetY = 0.48 * Math.sin(1.35 * cx + 0.6 * cz * cz) - 0.22 * cx * cz;
        var isHit = (m % 17 === 0);
        var isFalseAlarm = !isHit && state.overlay && (m % 3 !== 0);
        var cy3 = isHit ? sheetY : (((m * 0.6180339) % 1) * 1.5 - 0.75);
        var cp = projectPoint(cx, cy3, cz, cam, vp);
        ctx.beginPath();
        ctx.arc(cp.sx, cp.sy, isHit ? 5.6 : (isFalseAlarm ? 4.4 : 2.3), 0, Math.PI * 2);
        ctx.fillStyle = isHit
          ? "#fde047"
          : (isFalseAlarm ? "rgba(251, 113, 133, 0.90)" : "rgba(148, 163, 184, 0.48)");
        ctx.fill();
        if (isHit || isFalseAlarm) {
          ctx.strokeStyle = isHit ? "#ffffff" : "#fecdd3";
          ctx.lineWidth = 1.3;
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  }

  /* ========================================================================
     PAGE 2 (ATLAS):
     Mode 'cliff': 3D Bifurcation Cliff & Ghost-Spike GP Ringing vs Witness Split
     Mode 'torus': 3D Forced Neuron Torus (v, w, drive phase phi in S^1)
     ======================================================================== */
  function renderAtlasScene(ctx, cam, vp, state, t) {
    if (state.mode === "cliff") {
      draw3DAxesBox(ctx, cam, vp, { x: "Current I", z: "Timescale \u03b5", y: "Spike height" });
      var quads = [];
      var N = 26;
      for (var i = 0; i < N; i++) {
        var x0 = -1.25 + (2.5 * i) / N;
        var x1 = -1.25 + (2.5 * (i + 1)) / N;
        for (var j = 0; j < N; j++) {
          var z0 = -1.2 + (2.4 * j) / N;
          var z1 = -1.2 + (2.4 * (j + 1)) / N;
          var xm = 0.5 * (x0 + x1);
          var zm = 0.5 * (z0 + z1);
          var boundaryX = -0.12 + 0.28 * zm * zm - 0.14 * zm;

          var onSpikingSide = xm > boundaryX;
          var hBase = onSpikingSide ? (0.58 + 0.12 * Math.sqrt(Math.max(0, xm - boundaryX))) : -0.58;

          var p0 = projectPoint(x0, hBase, z0, cam, vp);
          var p1 = projectPoint(x1, hBase, z0, cam, vp);
          var p2 = projectPoint(x1, hBase, z1, cam, vp);
          var p3 = projectPoint(x0, hBase, z1, cam, vp);

          var distB = Math.abs(xm - boundaryX);
          var fillCol = distB < 0.075
            ? "rgba(250, 204, 21, 0.78)"
            : (onSpikingSide ? "rgba(20, 184, 166, 0.8)" : "rgba(37, 99, 235, 0.76)");

          quads.push({
            p0: p0, p1: p1, p2: p2, p3: p3,
            depth: 0.25 * (p0.depth + p1.depth + p2.depth + p3.depth),
            fill: fillCol,
            stroke: "rgba(226, 232, 240, 0.18)",
            lw: 0.55
          });

          // Overlay global smooth GP surface ringing when state.overlay is true
          if (state.overlay && distB < 0.55) {
            var s = (xm - boundaryX);
            var sig = 1 / (1 + Math.exp(-7.0 * s));
            var ring = -0.18 * Math.sin(14.0 * s) * Math.exp(-5.0 * s * s);
            var gpY = -0.58 + 1.22 * sig + ring;
            var gp0 = projectPoint(x0, gpY, z0, cam, vp);
            var gp1 = projectPoint(x1, gpY, z0, cam, vp);
            var gp2 = projectPoint(x1, gpY, z1, cam, vp);
            var gp3 = projectPoint(x0, gpY, z1, cam, vp);
            quads.push({
              p0: gp0, p1: gp1, p2: gp2, p3: gp3,
              depth: 0.25 * (gp0.depth + gp1.depth + gp2.depth + gp3.depth) - 0.03,
              fill: "rgba(244, 63, 94, 0.22)",
              stroke: "rgba(251, 113, 133, 0.58)",
              lw: 0.8
            });
          }
        }
      }
      drawQuadList(ctx, quads);

      // Draw gold persistent witness brackets bridging cleanly across the cliff base
      ctx.save();
      for (var w = -3; w <= 3; w++) {
        var wz = w * 0.34;
        var bx = -0.12 + 0.28 * wz * wz - 0.14 * wz;
        var aL = projectPoint(bx - 0.09, -0.56, wz, cam, vp);
        var aR = projectPoint(bx + 0.09, 0.60, wz, cam, vp);
        ctx.beginPath();
        ctx.moveTo(aL.sx, aL.sy);
        ctx.lineTo(aR.sx, aR.sy);
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 2.2;
        ctx.stroke();
        [aL, aR].forEach(function (pt) {
          ctx.beginPath();
          ctx.arc(pt.sx, pt.sy, 4.2, 0, Math.PI * 2);
          ctx.fillStyle = "#facc15";
          ctx.fill();
          ctx.strokeStyle = "#0f172a";
          ctx.lineWidth = 1.2;
          ctx.stroke();
        });
      }
      ctx.restore();
    } else {
      // Mode 'torus': 3D Forced Phase-Space Torus (R^2 x S^1) showing Period-3 lock vs Chaos
      var quadsT = [];
      var NU = 32;
      var NV = 16;
      var Rmaj = 0.88;
      var Rmin = 0.34;
      for (var iu = 0; iu < NU; iu++) {
        var a0 = (iu / NU) * Math.PI * 2;
        var a1 = ((iu + 1) / NU) * Math.PI * 2;
        for (var iv = 0; iv < NV; iv++) {
          var b0 = (iv / NV) * Math.PI * 2;
          var b1 = ((iv + 1) / NV) * Math.PI * 2;

          var tp0 = projectPoint((Rmaj + Rmin * Math.cos(b0)) * Math.cos(a0), Rmin * Math.sin(b0), (Rmaj + Rmin * Math.cos(b0)) * Math.sin(a0), cam, vp);
          var tp1 = projectPoint((Rmaj + Rmin * Math.cos(b0)) * Math.cos(a1), Rmin * Math.sin(b0), (Rmaj + Rmin * Math.cos(b0)) * Math.sin(a1), cam, vp);
          var tp2 = projectPoint((Rmaj + Rmin * Math.cos(b1)) * Math.cos(a1), Rmin * Math.sin(b1), (Rmaj + Rmin * Math.cos(b1)) * Math.sin(a1), cam, vp);
          var tp3 = projectPoint((Rmaj + Rmin * Math.cos(b1)) * Math.cos(a0), Rmin * Math.sin(b1), (Rmaj + Rmin * Math.cos(b1)) * Math.sin(a0), cam, vp);

          quadsT.push({
            p0: tp0, p1: tp1, p2: tp2, p3: tp3,
            depth: 0.25 * (tp0.depth + tp1.depth + tp2.depth + tp3.depth),
            fill: "rgba(30, 58, 138, 0.22)",
            stroke: "rgba(148, 163, 184, 0.16)",
            lw: 0.55
          });
        }
      }
      drawQuadList(ctx, quadsT);

      // Orbit winding around the 3D torus
      ctx.save();
      var steps = state.overlay ? 420 : 260;
      ctx.beginPath();
      for (var sIdx = 0; sIdx <= steps; sIdx++) {
        var phi = (sIdx / steps) * Math.PI * 2 * (state.overlay ? 7 : 3);
        var theta = state.overlay
          ? (phi * 0.417 + 0.55 * Math.sin(phi * 1.73 + t * 0.7))
          : (phi / 3 + t * 0.45);
        var rad = Rmin * (state.overlay ? (1.02 + 0.26 * Math.cos(phi * 2.31)) : 1.03);
        var ox = (Rmaj + rad * Math.cos(theta)) * Math.cos(phi);
        var oy = rad * Math.sin(theta);
        var oz = (Rmaj + rad * Math.cos(theta)) * Math.sin(phi);
        var op = projectPoint(ox, oy, oz, cam, vp);
        if (sIdx === 0) ctx.moveTo(op.sx, op.sy);
        else ctx.lineTo(op.sx, op.sy);
      }
      ctx.strokeStyle = state.overlay ? "#fb7185" : "#2dd4bf";
      ctx.lineWidth = 2.3;
      ctx.stroke();
      ctx.restore();
    }
  }

  /* ========================================================================
     PAGE 3 (FRONTIER):
     Mode 'chern': 3D Intersecting Quantum Topological Planes & Berry Loops
     Mode 'sheets': 3D Narrow-Gap Twin Transition Walls & Co-Oriented Normals
     ======================================================================== */
  function renderFrontierScene(ctx, cam, vp, state, t) {
    if (state.mode === "chern") {
      draw3DAxesBox(ctx, cam, vp, { x: "Hopping tx", z: "Hopping ty", y: "Mass m" });
      var quads = [];
      var signs = [[1, 1, "rgba(45, 212, 191, 0.28)"], [1, -1, "rgba(56, 189, 248, 0.26)"], [-1, 1, "rgba(251, 191, 36, 0.24)"], [-1, -1, "rgba(167, 139, 250, 0.25)"]];
      var G = 10;
      for (var s = 0; s < signs.length; s++) {
        var sx = signs[s][0];
        var sz = signs[s][1];
        var col = signs[s][2];
        for (var i = 0; i < G; i++) {
          var tx0 = 0.08 + (1.08 * i) / G;
          var tx1 = 0.08 + (1.08 * (i + 1)) / G;
          for (var j = 0; j < G; j++) {
            var ty0 = 0.08 + (1.08 * j) / G;
            var ty1 = 0.08 + (1.08 * (j + 1)) / G;

            var m00 = clamp((sx * tx0 + sz * ty0) * 0.52, -0.85, 0.85);
            var m10 = clamp((sx * tx1 + sz * ty0) * 0.52, -0.85, 0.85);
            var m11 = clamp((sx * tx1 + sz * ty1) * 0.52, -0.85, 0.85);
            var m01 = clamp((sx * tx0 + sz * ty1) * 0.52, -0.85, 0.85);

            var p0 = projectPoint(tx0 - 0.55, m00, ty0 - 0.55, cam, vp);
            var p1 = projectPoint(tx1 - 0.55, m10, ty0 - 0.55, cam, vp);
            var p2 = projectPoint(tx1 - 0.55, m11, ty1 - 0.55, cam, vp);
            var p3 = projectPoint(tx0 - 0.55, m01, ty1 - 0.55, cam, vp);

            quads.push({
              p0: p0, p1: p1, p2: p2, p3: p3,
              depth: 0.25 * (p0.depth + p1.depth + p2.depth + p3.depth),
              fill: col,
              stroke: "rgba(226, 232, 240, 0.22)",
              lw: 0.6
            });
          }
        }
      }
      drawQuadList(ctx, quads);

      // Localized Frontier crossings + circulating Berry plaquette loop
      ctx.save();
      for (var k = 0; k < 44; k++) {
        var tx = 0.15 + ((k * 0.37) % 0.95);
        var ty = 0.15 + ((k * 0.61) % 0.95);
        var sg = signs[k % 4];
        var mm = clamp((sg[0] * tx + sg[1] * ty) * 0.52, -0.82, 0.82);
        var cp = projectPoint(tx - 0.55, mm, ty - 0.55, cam, vp);
        ctx.beginPath();
        ctx.arc(cp.sx, cp.sy, 3.3, 0, Math.PI * 2);
        ctx.fillStyle = "#5eead4";
        ctx.fill();
      }

      if (state.overlay) {
        // Animated glowing Berry plaquette loop encircling a topological crossing line
        var plaq = [[-0.22, -0.18], [0.22, -0.18], [0.22, 0.18], [-0.22, 0.18]];
        ctx.beginPath();
        for (var pIdx = 0; pIdx <= 4; pIdx++) {
          var corner = plaq[pIdx % 4];
          var bp = projectPoint(corner[0], 0.42 + 0.04 * Math.sin(t * 2 + pIdx), corner[1], cam, vp);
          if (pIdx === 0) ctx.moveTo(bp.sx, bp.sy);
          else ctx.lineTo(bp.sx, bp.sy);
        }
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
      ctx.restore();
    } else {
      // Mode 'sheets': 3D Narrow-Gap Concentric Transition Walls + Co-Oriented Normals
      draw3DAxesBox(ctx, cam, vp, { x: "Parameter \u03b8\u2081", z: "Parameter \u03b8\u2082", y: "Parameter \u03b8\u2083" });
      var quadsS = [];
      var NA = 28;
      var NH = 8;
      var radii = [
        { r: 0.92, col: "rgba(45, 212, 191, 0.36)", sign: 1 },
        { r: 0.68, col: "rgba(167, 139, 250, 0.38)", sign: -1 }
      ];
      for (var wIdx = 0; wIdx < radii.length; wIdx++) {
        var radW = radii[wIdx].r;
        for (var ia = 0; ia < NA; ia++) {
          var a0 = (ia / NA) * Math.PI * 2;
          var a1 = ((ia + 1) / NA) * Math.PI * 2;
          for (var ih = 0; ih < NH; ih++) {
            var y0 = -0.62 + (1.24 * ih) / NH;
            var y1 = -0.62 + (1.24 * (ih + 1)) / NH;
            var r0 = radW + 0.06 * Math.cos(3 * a0 + y0 * 2);
            var r1 = radW + 0.06 * Math.cos(3 * a1 + y1 * 2);

            var sp0 = projectPoint(r0 * Math.cos(a0), y0, r0 * Math.sin(a0), cam, vp);
            var sp1 = projectPoint(r1 * Math.cos(a1), y0, r1 * Math.sin(a1), cam, vp);
            var sp2 = projectPoint(r1 * Math.cos(a1), y1, r1 * Math.sin(a1), cam, vp);
            var sp3 = projectPoint(r0 * Math.cos(a0), y1, r0 * Math.sin(a0), cam, vp);

            quadsS.push({
              p0: sp0, p1: sp1, p2: sp2, p3: sp3,
              depth: 0.25 * (sp0.depth + sp1.depth + sp2.depth + sp3.depth),
              fill: radii[wIdx].col,
              stroke: "rgba(226, 232, 240, 0.16)",
              lw: 0.5
            });
          }
        }
      }
      drawQuadList(ctx, quadsS);

      // Draw co-oriented normal arrows OR proximity false cross-gap red bridges
      ctx.save();
      for (var nIdx = 0; nIdx < 16; nIdx++) {
        var ang = (nIdx / 16) * Math.PI * 2 + t * 0.12;
        var pOuter = projectPoint(0.94 * Math.cos(ang), 0.12, 0.94 * Math.sin(ang), cam, vp);
        var pInner = projectPoint(0.68 * Math.cos(ang), 0.12, 0.68 * Math.sin(ang), cam, vp);

        if (state.overlay) {
          // False cross-gap proximity bridges in crimson!
          ctx.beginPath();
          ctx.moveTo(pOuter.sx, pOuter.sy);
          ctx.lineTo(pInner.sx, pInner.sy);
          ctx.strokeStyle = "#fb7185";
          ctx.lineWidth = 2.2;
          ctx.stroke();
        } else {
          // Signed outward & inward normal vectors keeping both walls distinct
          var pOutTip = projectPoint(1.12 * Math.cos(ang), 0.12, 1.12 * Math.sin(ang), cam, vp);
          var pInTip = projectPoint(0.50 * Math.cos(ang), 0.12, 0.50 * Math.sin(ang), cam, vp);
          ctx.beginPath();
          ctx.moveTo(pOuter.sx, pOuter.sy);
          ctx.lineTo(pOutTip.sx, pOutTip.sy);
          ctx.strokeStyle = "#5eead4";
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(pInner.sx, pInner.sy);
          ctx.lineTo(pInTip.sx, pInTip.sy);
          ctx.strokeStyle = "#c4b5fd";
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  }

  /* ========================================================================
     EXACT 3D WORLD-SPACE ANCHOR POINTS FOR EVERY STAGE MODE
     Projected live through the active camera so inspector pins stay locked
     to their true 3D features at every rotation angle and zoom level.
     ======================================================================== */
  function get3DPinAnchors(mode, t) {
    if (mode === "saddle") {
      var phase = (t * 0.36) % 1;
      var ionU = -0.88 + 1.76 * (0.5 - 0.5 * Math.cos(phase * Math.PI * 2));
      var ionE = evalSaddleEnergy(ionU, 0) * 0.78 + 0.05;
      var ridgeE = clamp(evalSaddleEnergy(0, 0.85), -0.65, 1.15) * 0.78;
      return [
        { wx: -0.85, wy: evalSaddleEnergy(-0.85, 0) * 0.78, wz: 0.0, idealYaw: -0.58, idealPitch: 0.46 },
        { wx: 0.0, wy: evalSaddleEnergy(0, 0) * 0.78 + 0.04, wz: 0.0, idealYaw: -0.62, idealPitch: 0.44 },
        { wx: 0.0, wy: ridgeE, wz: 0.85, idealYaw: -0.96, idealPitch: 0.50 },
        { wx: ionU, wy: ionE, wz: 0.0, idealYaw: -0.45, idealPitch: 0.42, showOverlay: true }
      ];
    }
    if (mode === "hopf3d") {
      var shY = 0.48 * Math.sin(1.35 * 0.15 + 0.6 * 0.12 * 0.12) - 0.22 * 0.15 * 0.12;
      var mUn = 10;
      var unX = Math.sin(mUn * 12.9898) * 1.15;
      var unZ = Math.cos(mUn * 78.233) * 1.15;
      var unY = ((mUn * 0.6180339) % 1) * 1.5 - 0.75;
      var mFp = 2;
      var fpX = Math.sin(mFp * 12.9898) * 1.15;
      var fpZ = Math.cos(mFp * 78.233) * 1.15;
      var fpY = ((mFp * 0.6180339) % 1) * 1.5 - 0.75;
      return [
        { wx: 0.15, wy: shY, wz: 0.12, idealYaw: -0.55, idealPitch: 0.44 },
        { wx: unX, wy: unY, wz: unZ, idealYaw: -0.24, idealPitch: 0.36 },
        { wx: fpX, wy: fpY, wz: fpZ, idealYaw: -0.88, idealPitch: 0.44, showOverlay: true }
      ];
    }
    if (mode === "cliff") {
      var zOsc = -0.25;
      var bxOsc = -0.12 + 0.28 * zOsc * zOsc - 0.14 * zOsc;
      var yOsc = 0.58 + 0.12 * Math.sqrt(Math.max(0, 0.74 - bxOsc));
      var sRing = -0.16;
      var sigRing = 1 / (1 + Math.exp(-7.0 * sRing));
      var ringWave = -0.18 * Math.sin(14.0 * sRing) * Math.exp(-5.0 * sRing * sRing);
      var yRing = -0.58 + 1.22 * sigRing + ringWave;
      return [
        { wx: -0.82, wy: -0.58, wz: 0.35, idealYaw: -0.58, idealPitch: 0.46 },
        { wx: -0.12, wy: 0.02, wz: 0.0, idealYaw: -0.45, idealPitch: 0.42 },
        { wx: 0.74, wy: yOsc, wz: zOsc, idealYaw: -0.78, idealPitch: 0.48 },
        { wx: -0.28, wy: yRing, wz: 0.0, idealYaw: -0.32, idealPitch: 0.34, showOverlay: true }
      ];
    }
    if (mode === "torus") {
      var Rmaj = 0.88;
      var Rmin = 0.34;
      var phiLock = 1.05;
      var thLock = phiLock / 3 + t * 0.45;
      var rLock = Rmin * 1.03;
      var phiCh = 3.6;
      var thCh = phiCh * 0.417 + 0.55 * Math.sin(phiCh * 1.73 + t * 0.7);
      var rCh = Rmin * (1.02 + 0.26 * Math.cos(phiCh * 2.31));
      return [
        { wx: 0.0, wy: Rmin, wz: -Rmaj, idealYaw: -0.62, idealPitch: 0.52 },
        {
          wx: (Rmaj + rLock * Math.cos(thLock)) * Math.cos(phiLock),
          wy: rLock * Math.sin(thLock),
          wz: (Rmaj + rLock * Math.cos(thLock)) * Math.sin(phiLock),
          idealYaw: -0.48,
          idealPitch: 0.44,
          forceOverlayOff: true
        },
        {
          wx: (Rmaj + rCh * Math.cos(thCh)) * Math.cos(phiCh),
          wy: rCh * Math.sin(thCh),
          wz: (Rmaj + rCh * Math.cos(thCh)) * Math.sin(phiCh),
          idealYaw: -0.95,
          idealPitch: 0.46,
          showOverlay: true
        }
      ];
    }
    if (mode === "sheets") {
      var aWall = 0.65;
      var yWall = 0.24;
      var rWall = 0.92 + 0.06 * Math.cos(3 * aWall + yWall * 2);
      var angNorm = (4 / 16) * Math.PI * 2 + t * 0.12;
      var angGap = t * 0.12;
      return [
        { wx: rWall * Math.cos(aWall), wy: yWall, wz: rWall * Math.sin(aWall), idealYaw: -0.56, idealPitch: 0.42 },
        { wx: 1.08 * Math.cos(angNorm), wy: 0.12, wz: 1.08 * Math.sin(angNorm), idealYaw: -0.84, idealPitch: 0.46, forceOverlayOff: true },
        { wx: 0.81 * Math.cos(angGap), wy: 0.12, wz: 0.81 * Math.sin(angGap), idealYaw: -0.32, idealPitch: 0.54, showOverlay: true }
      ];
    }
    // Mode 'chern': 3D Qi-Wu-Zhang gap-closing planes, crossings, and Berry plaquette loop
    var txPlane = 0.82;
    var tyPlane = 0.26;
    var mPlane = clamp((txPlane - tyPlane) * 0.52, -0.85, 0.85);
    var kDot = 12;
    var txDot = 0.15 + ((kDot * 0.37) % 0.95);
    var tyDot = 0.15 + ((kDot * 0.61) % 0.95);
    var mDot = clamp((txDot + tyDot) * 0.52, -0.82, 0.82);
    var berryY = 0.42 + 0.04 * Math.sin(t * 2 + 1);
    return [
      { wx: txPlane - 0.55, wy: mPlane, wz: tyPlane - 0.55, idealYaw: -0.68, idealPitch: 0.44 },
      { wx: txDot - 0.55, wy: mDot, wz: tyDot - 0.55, idealYaw: -0.42, idealPitch: 0.40 },
      { wx: 0.22, wy: berryY, wz: -0.18, idealYaw: -0.62, idealPitch: 0.54, showOverlay: true }
    ];
  }

  function initSpatial3DStage() {
    var canvas = document.getElementById("spatial-3d-canvas");
    if (!canvas) return;
    var pageKind = canvas.getAttribute("data-stage-page") || "search";
    var ctx = canvas.getContext("2d");
    if (!ctx) return;

    var state = {
      mode: pageKind === "search" ? "saddle" : (pageKind === "atlas" ? "cliff" : "sheets"),
      overlay: false,
      stereo: false,
      autoOrbit: true
    };

    var cam = {
      yaw: -0.62,
      pitch: 0.44,
      dist: 3.85,
      zoom: 1.0,
      eyeOffset: 0
    };

    var dragging = false;
    var lastX = 0;
    var lastY = 0;

    canvas.addEventListener("pointerdown", function (e) {
      dragging = true;
      state.autoOrbit = false;
      lastX = e.clientX;
      lastY = e.clientY;
    });
    window.addEventListener("pointermove", function (e) {
      if (!dragging) return;
      var dx = e.clientX - lastX;
      var dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      cam.yaw += dx * 0.0085;
      cam.pitch = clamp(cam.pitch + dy * 0.007, -0.15, 1.18);
    });
    window.addEventListener("pointerup", function () {
      dragging = false;
    });
    canvas.addEventListener("wheel", function (e) {
      e.preventDefault();
      cam.zoom = clamp(cam.zoom * (e.deltaY < 0 ? 1.08 : 0.93), 0.65, 1.85);
    }, { passive: false });

    var SCENE_META = {
      saddle: {
        btn: "Show surrogate drift",
        caption: "An ion migrating through a battery crystal crosses between two stable sites (blue valleys) over the lowest energy pass on the separating ridge (gold saddle). When an approximate energy model distorts that ridge, it shifts the apparent barrier height and introduces misleading candidates.",
        legend: [["#38bdf8", "Migrating ion"], ["#facc15", "Index-1 saddle pass"], ["#fb7185", "Distorted surrogate surface"]]
      },
      hopf3d: {
        btn: "Show 5% false positives",
        caption: "In three parameters, the onset of oscillation forms a thin curved surface (gold). Because the target set occupies a vanishing slice of the surrounding volume, even a 5% false-positive rate (coral) floods the search pool with decoys that outnumber genuine hits.",
        legend: [["#fde047", "True target surface"], ["#94a3b8", "Unmarked parameters"], ["#fb7185", "False-positive decoys (5%)"]]
      },
      cliff: {
        btn: "Show global GP ringing",
        caption: "Across a discontinuous transition, oscillation amplitude rises sharply from a flat resting regime (blue) to a sustained periodic plateau (teal). Fitting one smooth Gaussian process across this step introduces artificial ripples on the resting side, whereas bracketed splits keep both regimes clean.",
        legend: [["#3b82f6", "Resting regime"], ["#14b8a6", "Oscillating plateau"], ["#facc15", "Witness brackets"]]
      },
      torus: {
        btn: "Show chaotic trajectory",
        caption: "Under periodic forcing, the neuron state and drive phase evolve on a three-dimensional torus. Inside a frequency-locked Arnold tongue the orbit closes cleanly after three drive cycles (teal), whereas inside a chaotic pocket it winds irregularly across the surface (coral).",
        legend: [["#2dd4bf", "Period-3 locked orbit"], ["#fb7185", "Chaotic trajectory"]]
      },
      sheets: {
        btn: "Show unoriented links",
        caption: "Two distinct transition surfaces run close together across a narrow corridor. Recording each crossing's orientation (teal outward normals and violet inward normals) keeps both walls separate where proximity-only linking bridges across the gap.",
        legend: [["#5eead4", "Outer surface & normal"], ["#c4b5fd", "Inner surface & normal"], ["#fb7185", "False cross-gap links"]]
      },
      chern: {
        btn: "Show Berry plaquette loop",
        caption: "In the three-parameter Qi-Wu-Zhang Chern insulator, the spectral gap closes along four intersecting planes that separate phases with distinct topological invariants. Localized crossings (teal) trace these planes, and a closed Berry plaquette loop (gold) certifies the topological phase.",
        legend: [["#5eead4", "Localized crossings"], ["#38bdf8", "Gap-closing planes"], ["#fde047", "Berry plaquette loop"]]
      }
    };

    var overlayBtn = document.getElementById("stage3d-overlay-btn");
    var captionEl = document.querySelector(".stage3d-caption-text");

    function syncSceneChrome() {
      var meta = SCENE_META[state.mode];
      if (!meta) return;
      if (overlayBtn) overlayBtn.textContent = meta.btn;
      if (captionEl) captionEl.textContent = meta.caption;
      canvas.setAttribute("data-active-3d-mode", state.mode);
    }

    document.querySelectorAll("[data-stage3d-mode]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.mode = btn.getAttribute("data-stage3d-mode");
        document.querySelectorAll("[data-stage3d-mode]").forEach(function (b) {
          b.classList.toggle("active", b === btn);
        });
        syncSceneChrome();
      });
    });

    if (overlayBtn) {
      overlayBtn.addEventListener("click", function () {
        state.overlay = !state.overlay;
        overlayBtn.classList.toggle("active", state.overlay);
      });
    }
    syncSceneChrome();

    var stereoBtn = document.getElementById("stage3d-stereo-btn");
    if (stereoBtn) {
      stereoBtn.addEventListener("click", function () {
        state.stereo = !state.stereo;
        stereoBtn.classList.toggle("active", state.stereo);
      });
    }

    var visible = true;
    if ("IntersectionObserver" in window) {
      var obs = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          visible = en.isIntersecting;
        });
      }, { threshold: 0.01 });
      obs.observe(canvas);
    }

    var start = performance.now();

    function drawBackground(targetCtx, w, h) {
      var bg = targetCtx.createRadialGradient(w * 0.5, h * 0.42, 10, w * 0.5, h * 0.5, w * 0.65);
      bg.addColorStop(0, "#132038");
      bg.addColorStop(1, "#070b14");
      targetCtx.fillStyle = bg;
      targetCtx.fillRect(0, 0, w, h);
    }

    function drawLegendStrip(targetCtx, w, mode) {
      var activeMeta = SCENE_META[mode];
      if (!activeMeta || !activeMeta.legend || w < 420) return;
      var leg = activeMeta.legend;
      var ly0 = 14;
      targetCtx.font = "600 11.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
      targetCtx.textAlign = "left";
      targetCtx.textBaseline = "alphabetic";
      for (var li = 0; li < leg.length; li++) {
        var lblTxt = leg[li][1];
        var boxW = targetCtx.measureText(lblTxt).width + 30;
        var by = ly0 + li * 24;
        targetCtx.fillStyle = "rgba(15, 23, 42, 0.78)";
        targetCtx.fillRect(14, by, boxW, 20);
        targetCtx.strokeStyle = "rgba(148, 163, 184, 0.25)";
        targetCtx.lineWidth = 1;
        targetCtx.strokeRect(14, by, boxW, 20);
        targetCtx.beginPath();
        targetCtx.arc(24, by + 10, 4.5, 0, Math.PI * 2);
        targetCtx.fillStyle = leg[li][0];
        targetCtx.fill();
        targetCtx.fillStyle = "#e2e8f0";
        targetCtx.fillText(lblTxt, 34, by + 14);
      }
    }

    function getRendererForMode(mode) {
      if (mode === "saddle" || mode === "hopf3d") return renderSearchScene;
      if (mode === "cliff" || mode === "torus") return renderAtlasScene;
      return renderFrontierScene;
    }

    window.QCPrismStage3D = {
      getPageKind: function () {
        return pageKind;
      },
      getMode: function () {
        return state.mode;
      },
      getCamera: function () {
        return {
          yaw: cam.yaw,
          pitch: cam.pitch,
          dist: cam.dist,
          zoom: cam.zoom
        };
      },
      getDefaultCamera: function () {
        return { yaw: -0.62, pitch: 0.44, dist: 3.85, zoom: 1.0 };
      },
      getPinTargets: function (mode) {
        var useMode = mode || state.mode;
        return get3DPinAnchors(useMode, 0).map(function (a) {
          return { idealYaw: a.idealYaw, idealPitch: a.idealPitch };
        });
      },
      renderInto: function (targetCtx, w, h, camObj, nowMs, activePinIdx, explicitMode) {
        var useMode = explicitMode || state.mode;
        var tSec = ((nowMs || performance.now()) - start) * 0.001;
        var anchors = get3DPinAnchors(useMode, tSec);
        var activeAnchor = anchors[activePinIdx] || null;
        var effOverlay = state.overlay;
        if (useMode === "chern" || useMode === "hopf3d") {
          effOverlay = true;
        }
        if (activeAnchor && activeAnchor.showOverlay) effOverlay = true;
        if (activeAnchor && activeAnchor.forceOverlayOff) effOverlay = false;

        var renderCam = {
          yaw: camObj.yaw,
          pitch: clamp(camObj.pitch, -0.15, 1.18),
          dist: camObj.dist || 3.85,
          zoom: clamp(camObj.zoom || 1.0, 0.65, 2.2),
          eyeOffset: 0
        };
        var vp = {
          cx: w * 0.5,
          cy: h * 0.53,
          fov: Math.min(w, h) * 0.88
        };

        drawBackground(targetCtx, w, h);
        var renderer = getRendererForMode(useMode);
        renderer(targetCtx, renderCam, vp, { mode: useMode, overlay: effOverlay, stereo: false }, tSec);
        drawLegendStrip(targetCtx, w, useMode);

        return anchors.map(function (a) {
          var p = projectPoint(a.wx, a.wy, a.wz, renderCam, vp);
          return {
            sx: p.sx,
            sy: p.sy,
            depth: p.depth,
            idealYaw: a.idealYaw,
            idealPitch: a.idealPitch
          };
        });
      }
    };

    function renderFrame(now) {
      if (visible && !document.hidden) {
        var t = (now - start) * 0.001;
        if (state.autoOrbit && !dragging) {
          cam.yaw += 0.0042;
        }
        var rect = canvas.getBoundingClientRect();
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        var w = Math.max(320, Math.round(rect.width));
        var h = Math.max(240, Math.round(rect.height));
        if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
          canvas.width = w * dpr;
          canvas.height = h * dpr;
        }
        ctx.save();
        ctx.scale(dpr, dpr);
        ctx.clearRect(0, 0, w, h);

        drawBackground(ctx, w, h);

        var renderer = pageKind === "search" ? renderSearchScene
          : (pageKind === "atlas" ? renderAtlasScene : renderFrontierScene);

        if (!state.stereo) {
          cam.eyeOffset = 0;
          renderer(ctx, cam, { cx: w * 0.5, cy: h * 0.53, fov: Math.min(w, h) * 0.92 }, state, t);
        } else {
          // Side-by-Side Stereoscopic Spatial VR View (Left Eye / Right Eye)
          var halfW = w * 0.5;
          ctx.save();
          ctx.beginPath();
          ctx.rect(0, 0, halfW - 1, h);
          ctx.clip();
          cam.eyeOffset = -0.085;
          renderer(ctx, cam, { cx: halfW * 0.5, cy: h * 0.53, fov: Math.min(halfW, h) * 0.92 }, state, t);
          ctx.fillStyle = "rgba(148, 163, 184, 0.75)";
          ctx.font = "600 11px ui-monospace, monospace";
          ctx.fillText("LEFT EYE (Spatial Stereo 3D)", 14, 22);
          ctx.restore();

          ctx.save();
          ctx.beginPath();
          ctx.rect(halfW + 1, 0, halfW - 1, h);
          ctx.clip();
          cam.eyeOffset = 0.085;
          renderer(ctx, cam, { cx: halfW * 1.5, cy: h * 0.53, fov: Math.min(halfW, h) * 0.92 }, state, t);
          ctx.fillStyle = "rgba(148, 163, 184, 0.75)";
          ctx.font = "600 11px ui-monospace, monospace";
          ctx.fillText("RIGHT EYE (Spatial Stereo 3D)", halfW + 14, 22);
          ctx.restore();

          ctx.strokeStyle = "rgba(94, 234, 212, 0.35)";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(halfW, 0);
          ctx.lineTo(halfW, h);
          ctx.stroke();
          cam.eyeOffset = 0;
        }

        if (!state.stereo && w >= 480) {
          drawLegendStrip(ctx, w, state.mode);
        }
        ctx.restore();
      }
      window.requestAnimationFrame(renderFrame);
    }
    window.requestAnimationFrame(renderFrame);
  }

  document.addEventListener("DOMContentLoaded", initSpatial3DStage);
})();
