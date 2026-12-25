/* ==========================================================================
   QC PRISM Frontier: Interactive 2D/3D Dynamical & Quantum Visual Engine
   DOM-safe: createElement and textContent only, no dynamic code, no external origins
   ========================================================================== */
(function () {
  "use strict";

  var COL = {
    bg: "#fcfcfb",
    panel: "#f8fafc",
    grid: "#e2e8f0",
    text: "#0f172a",
    muted: "#475569",
    teal: "#0f766e",
    cyan: "#0284c7",
    orange: "#c2410c",
    utOrange: "#bf5700",
    amber: "#b45309",
    violet: "#6d28d9",
    coral: "#dc2626",
    emerald: "#047857",
    blue: "#0072b2"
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
    var w = Math.max(260, Math.round(rect.width || canvas.width));
    var h = Math.max(180, Math.round(rect.height || canvas.height));
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    var ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx: ctx, w: w, h: h };
  }

  function pointerNorm(canvas, evt) {
    var rect = canvas.getBoundingClientRect();
    var clientX = evt.touches && evt.touches[0] ? evt.touches[0].clientX : evt.clientX;
    var clientY = evt.touches && evt.touches[0] ? evt.touches[0].clientY : evt.clientY;
    return {
      x: clamp((clientX - rect.left) / Math.max(1, rect.width), 0, 1),
      y: clamp((clientY - rect.top) / Math.max(1, rect.height), 0, 1)
    };
  }

  function project3D(x, y, z, yaw, pitch, cx, cy, scale) {
    var cyaw = Math.cos(yaw), syaw = Math.sin(yaw);
    var cp = Math.cos(pitch), sp = Math.sin(pitch);
    var x1 = x * cyaw - y * syaw;
    var y1 = x * syaw + y * cyaw;
    var z2 = z * cp - y1 * sp;
    var y2 = z * sp + y1 * cp;
    var persp = 4.2 / (4.2 + y2 * 0.48);
    return {
      sx: cx + x1 * scale * persp,
      sy: cy - z2 * scale * persp,
      depth: y2,
      persp: persp
    };
  }

  function drawProbe(ctx, x, y, rOuter, rInner) {
    ctx.beginPath(); ctx.arc(x, y, rOuter, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(245, 158, 11, 0.22)"; ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, rInner + 1.5, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff"; ctx.fill();
    ctx.lineWidth = 2.2; ctx.strokeStyle = "#b45309"; ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, 1.8, 0, Math.PI * 2);
    ctx.fillStyle = "#b45309"; ctx.fill();
  }

  function drawTriad(ctx, yaw, pitch, x, y) {
    var axes = [[1, 0, 0, "x", "#dc2626"], [0, 1, 0, "y", "#047857"], [0, 0, 1, "z", "#0072b2"]];
    var o = project3D(0, 0, 0, yaw, pitch, x, y, 20);
    ctx.save();
    ctx.font = "600 10px " + getComputedStyle(document.body).fontFamily;
    axes.forEach(function (a) {
      var p = project3D(a[0], a[1], a[2], yaw, pitch, x, y, 20);
      ctx.strokeStyle = a[4]; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(o.sx, o.sy); ctx.lineTo(p.sx, p.sy); ctx.stroke();
      ctx.fillStyle = a[4];
      ctx.fillText(a[3], p.sx + (p.sx >= o.sx ? 3 : -9), p.sy + (p.sy >= o.sy ? 9 : -2));
    });
    ctx.restore();
  }

  function heronLegend(ctx, x, py0, items) {
    ctx.font = "10.5px " + getComputedStyle(document.body).fontFamily;
    items.forEach(function (it, i) {
      var yy = py0 - 22 + i * 13;
      ctx.fillStyle = it[0]; ctx.fillRect(x, yy - 8, 9, 9);
      ctx.fillStyle = COL.muted; ctx.fillText(it[1], x + 14, yy);
    });
  }

  function attachOrbit(c, st, pitchLim, onMove) {
    function pt(e) {
      var t = e.touches && e.touches[0] ? e.touches[0] : e;
      return { x: t.clientX, y: t.clientY };
    }
    function down(e) {
      var p = pt(e);
      st.dragging = true; st.snapping = false; st.lastX = p.x; st.lastY = p.y;
      c.classList.add("is-dragging");
    }
    function move(e) {
      if (!st.dragging) return;
      var p = pt(e);
      st.yaw += (p.x - st.lastX) * 0.01;
      st.pitch = clamp(st.pitch + (p.y - st.lastY) * 0.01, -pitchLim, pitchLim);
      st.lastX = p.x; st.lastY = p.y;
      if (onMove) onMove();
    }
    function up() { st.dragging = false; c.classList.remove("is-dragging"); }
    c.addEventListener("mousedown", down);
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", up);
    c.addEventListener("touchstart", down, { passive: true });
    c.addEventListener("touchmove", move, { passive: true });
    c.addEventListener("touchend", up);
  }

  /* ------------------------------------------------------------------------
     HERO LIVE DUAL-SPACE STAGE (Auto-orbiting or Mouse-Driven Bautin Preview)
     ------------------------------------------------------------------------ */
  var heroState = {
    b: 0.78,
    alpha: -0.075,
    hovering: false,
    t: 0,
    particles: []
  };

  for (var hp = 0; hp < 28; hp++) {
    var hr = 0.08 + 1.12 * ((hp + 0.5) / 28);
    var hang = (hp * 2.39996) % (2 * Math.PI);
    heroState.particles.push({ r: hr, ang: hang });
  }

  function initHeroStage() {
    var c = byId("hero-dual-canvas");
    if (!c) return;
    function onMove(e) {
      var p = pointerNorm(c, e);
      if (p.x <= 0.48) {
        heroState.hovering = true;
        var ux = clamp((p.x - 0.06) / 0.39, 0, 1);
        var uy = clamp(1 - (p.y - 0.12) / 0.76, 0, 1);
        heroState.b = -0.8 + ux * 2.0;
        heroState.alpha = -0.36 + uy * 0.68;
      }
    }
    c.addEventListener("mousemove", onMove);
    c.addEventListener("mouseleave", function () { heroState.hovering = false; });
    c.addEventListener("touchmove", onMove, { passive: true });
  }

  function stepAndDrawHero(dt) {
    var c = byId("hero-dual-canvas");
    var info = setupCanvas(c);
    if (!info) return;
    var ctx = info.ctx, w = info.w, h = info.h;
    heroState.t += dt;

    if (!heroState.hovering) {
      heroState.b = 0.35 + 0.72 * Math.cos(heroState.t * 0.48);
      heroState.alpha = -0.06 + 0.21 * Math.sin(heroState.t * 0.63);
    }

    var b = heroState.b, al = heroState.alpha;
    var disc = b * b + 4 * al;
    var inWedge = b > 0 && al < 0 && al > -0.25 * b * b;
    var rPlus = (al >= 0 || inWedge) && disc > 0 ? Math.sqrt(Math.max(0, 0.5 * (b + Math.sqrt(disc)))) : 0;
    var rMinus = inWedge && disc > 0 ? Math.sqrt(Math.max(0, 0.5 * (b - Math.sqrt(disc)))) : 0;

    var regName = inWedge
      ? "Bistable coexistence (rest + outer cycle)"
      : (al >= 0 ? "Self-sustained limit cycle" : "Stable resting equilibrium");
    setText("hero-readout-left", "Parameters (b, \u03b1) = (" + b.toFixed(2) + ", " + al.toFixed(2) + ")");
    setText("hero-readout-right", "State space: " + regName);

    ctx.fillStyle = COL.bg;
    ctx.fillRect(0, 0, w, h);

    // Left panel: Parameter Space [-0.8, 1.2] x [-0.36, 0.32]
    var px0 = w * 0.06, py0 = h * 0.13, pw = w * 0.38, ph = h * 0.74;
    function mapP(bv, av) {
      return {
        x: px0 + ((bv + 0.8) / 2.0) * pw,
        y: py0 + (1 - (av + 0.36) / 0.68) * ph
      };
    }

    // Shade regions
    var pZero = mapP(0, 0);
    ctx.fillStyle = "rgba(20, 184, 166, 0.14)";
    ctx.fillRect(px0, py0, pw, pZero.y - py0);
    ctx.fillStyle = "rgba(59, 130, 246, 0.12)";
    ctx.fillRect(px0, pZero.y, pw, py0 + ph - pZero.y);

    // Coexistence wedge polygon
    ctx.beginPath();
    ctx.moveTo(pZero.x, pZero.y);
    for (var s = 0; s <= 40; s++) {
      var bs = (s / 40) * 1.2;
      var af = Math.max(-0.36, -0.25 * bs * bs);
      var pt = mapP(bs, af);
      ctx.lineTo(pt.x, pt.y);
    }
    ctx.lineTo(px0 + pw, pZero.y);
    ctx.closePath();
    ctx.fillStyle = "rgba(249, 115, 22, 0.22)";
    ctx.fill();

    // Hopf line & Fold curve
    ctx.strokeStyle = COL.cyan;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(px0, pZero.y);
    ctx.lineTo(px0 + pw, pZero.y);
    ctx.stroke();

    ctx.strokeStyle = COL.orange;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (var s2 = 0; s2 <= 40; s2++) {
      var bs2 = (s2 / 40) * 1.2;
      var af2 = -0.25 * bs2 * bs2;
      if (af2 < -0.36) break;
      var pt2 = mapP(bs2, af2);
      if (s2 === 0) ctx.moveTo(pt2.x, pt2.y); else ctx.lineTo(pt2.x, pt2.y);
    }
    ctx.stroke();

    ctx.strokeStyle = COL.grid;
    ctx.lineWidth = 1;
    ctx.strokeRect(px0, py0, pw, ph);

    ctx.fillStyle = COL.text;
    ctx.font = "600 12px " + getComputedStyle(document.body).fontFamily;
    ctx.font = "600 " + (w < 500 ? 10.5 : 12) + "px " + getComputedStyle(document.body).fontFamily;
    ctx.fillText("Parameter space \u0398 (b, \u03b1)", px0, py0 - 10);
    ctx.font = "11px " + getComputedStyle(document.body).fontFamily;
    ctx.fillStyle = "#0f766e";
    ctx.fillText("Limit cycle", px0 + 10, py0 + 20);
    ctx.fillStyle = "#0072b2";
    ctx.fillText("Quiet rest", px0 + 10, py0 + ph - 14);
    ctx.fillStyle = "#9a3412";
    ctx.textAlign = "right";
    ctx.fillText("Bistable", px0 + pw - 6, pZero.y + 15);
    ctx.textAlign = "start";

    var probe = mapP(b, al);

    // Right panel: Physical State Space
    var scx = w * 0.74, scy = h * 0.50, srad = Math.min(w * 0.21, h * 0.37);

    // Golden projection arc from Parameter probe -> State Space center
    ctx.save();
    var grad = ctx.createLinearGradient(probe.x, probe.y, scx - srad, scy);
    grad.addColorStop(0, "rgba(180, 83, 9, 0.8)");
    grad.addColorStop(1, "rgba(15, 118, 110, 0.4)");
    ctx.strokeStyle = grad;
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(probe.x, probe.y);
    ctx.quadraticCurveTo(w * 0.50, Math.min(probe.y, scy) - 34, scx - srad * 0.95, scy);
    ctx.stroke();
    ctx.restore();

    drawProbe(ctx, probe.x, probe.y, 10, 4.5);

    // State space frame
    ctx.fillStyle = COL.text;
    ctx.font = "600 12px " + getComputedStyle(document.body).fontFamily;
    ctx.font = "600 " + (w < 500 ? 10.5 : 12) + "px " + getComputedStyle(document.body).fontFamily;
    ctx.fillText("State space: orbits r(t)", scx - srad, py0 - 10);

    ctx.strokeStyle = COL.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(scx, scy, srad, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(scx - srad, scy); ctx.lineTo(scx + srad, scy);
    ctx.moveTo(scx, scy - srad); ctx.lineTo(scx, scy + srad);
    ctx.stroke();

    var rScale = srad / 1.32;
    if (rPlus > 0.01) {
      ctx.strokeStyle = COL.teal;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(scx, scy, rPlus * rScale, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (rMinus > 0.01) {
      ctx.save();
      ctx.strokeStyle = COL.coral;
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(scx, scy, rMinus * rScale, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Origin stability marker
    ctx.beginPath();
    ctx.arc(scx, scy, 4.5, 0, Math.PI * 2);
    if (al < 0) {
      ctx.fillStyle = COL.blue;
      ctx.fill();
    } else {
      ctx.fillStyle = COL.bg;
      ctx.fill();
      ctx.strokeStyle = COL.coral;
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }

    // Step and draw live state-space particles
    for (var i = 0; i < heroState.particles.length; i++) {
      var ptc = heroState.particles[i];
      var dr = ptc.r * (al + b * ptc.r * ptc.r - Math.pow(ptc.r, 4));
      ptc.r = clamp(ptc.r + dr * dt * 1.4, 0.015, 1.30);
      ptc.ang = (ptc.ang + dt * 2.1) % (Math.PI * 2);
      if (Math.random() < 0.007) {
        ptc.r = 0.05 + Math.random() * 1.22;
      }
      var x = scx + ptc.r * rScale * Math.cos(ptc.ang);
      var y = scy - ptc.r * rScale * Math.sin(ptc.ang);
      var toRest = (al < 0 && (!inWedge || ptc.r < rMinus));
      ctx.beginPath();
      ctx.arc(x, y, 2.7, 0, Math.PI * 2);
      ctx.fillStyle = toRest ? "#0072b2" : "#0d9488";
      ctx.fill();
    }
  }

  /* ------------------------------------------------------------------------
     LAB 1: THREE LIVE LINKED PHYSICAL WORLDS (FHN, BAUTIN, 2D GRAY-SCOTT PDE)
     ------------------------------------------------------------------------ */
  var lab1 = {
    world: "fhn",
    draggingParam: false,
    paintingGS: false,
    // Driven FHN state (u0, u1 in [0,1]^2)
    fhnU0: 0.72,
    fhnU1: 0.14,
    fhnOrbit: null,
    fhnPhaseIdx: 0,
    // Bautin state
    bauB: 0.90,
    bauAlpha: -0.11,
    bauParticles: [],
    // Gray-Scott 2D PDE state (88 x 88 periodic grid)
    gsF: 0.035,
    gsK: 0.060,
    gsN: 88,
    gsU: null,
    gsV: null,
    gsU2: null,
    gsV2: null,
    gsImg: null
  };

  function seedBautinParticles() {
    lab1.bauParticles = [];
    for (var i = 0; i < 44; i++) {
      lab1.bauParticles.push({
        r: 0.04 + 1.24 * ((i + 0.4) / 44),
        ang: (i * 2.39996) % (2 * Math.PI)
      });
    }
  }

  function seedGrayScott() {
    var N = lab1.gsN;
    var size = N * N;
    lab1.gsU = new Float32Array(size);
    lab1.gsV = new Float32Array(size);
    lab1.gsU2 = new Float32Array(size);
    lab1.gsV2 = new Float32Array(size);
    for (var i = 0; i < size; i++) {
      lab1.gsU[i] = 1.0;
      lab1.gsV[i] = 0.0;
    }
    var seeds = [
      [26, 26], [60, 28], [44, 46], [28, 62], [62, 60], [44, 22], [22, 44]
    ];
    for (var s = 0; s < seeds.length; s++) {
      var cx = seeds[s][0], cy = seeds[s][1];
      for (var dy = -4; dy <= 4; dy++) {
        for (var dx = -4; dx <= 4; dx++) {
          var idx = ((cy + dy + N) % N) * N + ((cx + dx + N) % N);
          lab1.gsU[idx] = 0.50 + (Math.random() - 0.5) * 0.08;
          lab1.gsV[idx] = 0.25 + (Math.random() - 0.5) * 0.06;
        }
      }
    }
    // Pre-warm 180 steps so an organic Turing seed is immediately visible
    stepGrayScott(180);
  }

  function stepGrayScott(steps) {
    var N = lab1.gsN;
    var U = lab1.gsU, V = lab1.gsV, U2 = lab1.gsU2, V2 = lab1.gsV2;
    var F = lab1.gsF, k = lab1.gsK;
    var Du = 0.16, Dv = 0.08;
    for (var st = 0; st < steps; st++) {
      for (var y = 0; y < N; y++) {
        var ym = ((y - 1 + N) % N) * N;
        var y0 = y * N;
        var yp = ((y + 1) % N) * N;
        for (var x = 0; x < N; x++) {
          var xm = (x - 1 + N) % N;
          var xp = (x + 1) % N;
          var i = y0 + x;
          var u = U[i], v = V[i];
          var lapU = U[y0 + xm] + U[y0 + xp] + U[ym + x] + U[yp + x] - 4 * u;
          var lapV = V[y0 + xm] + V[y0 + xp] + V[ym + x] + V[yp + x] - 4 * v;
          var uvv = u * v * v;
          var nu = u + (Du * lapU - uvv + F * (1 - u)) * 0.9;
          var nv = v + (Dv * lapV + uvv - (F + k) * v) * 0.9;
          U2[i] = nu < 0 ? 0 : (nu > 1 ? 1 : nu);
          V2[i] = nv < 0 ? 0 : (nv > 1 ? 1 : nv);
        }
      }
      var tmpU = U; U = U2; U2 = tmpU;
      var tmpV = V; V = V2; V2 = tmpV;
    }
    lab1.gsU = U; lab1.gsV = V; lab1.gsU2 = U2; lab1.gsV2 = V2;
  }

  function computeFHNOrbit(u0, u1) {
    var c = 0.05 * u0;
    var f = 0.005 + 0.045 * u1;
    var a = 0.25, b = 1.0, eps = 0.01, Istim = 0.10;
    var Tf = 1.0 / f;
    var spp = Math.max(54, Math.ceil(Tf / 0.26));
    var dt = Tf / spp;
    var twoPiF = 2 * Math.PI * f;
    var v = 0.0, w = 0.0;
    var nDisc = 120, nKeep = 12;
    var tv = [], tw = [], sv = [], sw = [];
    for (var p = 0; p < nDisc + nKeep; p++) {
      for (var s = 0; s < spp; s++) {
        var t0 = (p + s / spp) * Tf;
        var tm = t0 + 0.5 * dt;
        var t1 = t0 + dt;
        var c0 = c * Math.cos(twoPiF * t0);
        var cm = c * Math.cos(twoPiF * tm);
        var c1 = c * Math.cos(twoPiF * t1);

        var k1v = (1 - v) * v * (v - a) - w + Istim + c0;
        var k1w = eps * (v - b * w);
        var vm1 = v + 0.5 * dt * k1v, wm1 = w + 0.5 * dt * k1w;
        var k2v = (1 - vm1) * vm1 * (vm1 - a) - wm1 + Istim + cm;
        var k2w = eps * (vm1 - b * wm1);
        var vm2 = v + 0.5 * dt * k2v, wm2 = w + 0.5 * dt * k2w;
        var k3v = (1 - vm2) * vm2 * (vm2 - a) - wm2 + Istim + cm;
        var k3w = eps * (vm2 - b * wm2);
        var vm3 = v + dt * k3v, wm3 = w + dt * k3w;
        var k4v = (1 - vm3) * vm3 * (vm3 - a) - wm3 + Istim + c1;
        var k4w = eps * (vm3 - b * wm3);

        v += (dt / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);
        w += (dt / 6) * (k1w + 2 * k2w + 2 * k3w + k4w);
        if (p >= nDisc && (s % Math.max(1, Math.floor(spp / 36)) === 0)) {
          tv.push(v);
          tw.push(w);
        }
      }
      if (p >= nDisc) {
        sv.push(v);
        sw.push(w);
      }
    }
    lab1.fhnOrbit = { tv: tv, tw: tw, sv: sv, sw: sw, c: c, f: f };
    lab1.fhnPhaseIdx = 0;
  }

  function buildLab1Presets(DATA) {
    var wrap = byId("lab1-presets");
    if (!wrap) return;
    wrap.replaceChildren();
    var items = [];
    if (lab1.world === "fhn") {
      items = [
        {
          lbl: "Subthreshold rest",
          fn: function () { lab1.fhnU0 = 0.16; lab1.fhnU1 = 0.55; computeFHNOrbit(lab1.fhnU0, lab1.fhnU1); },
          note: "At weak drive (c = 0.008, f = 0.030), membrane voltage oscillates gently below the firing threshold without action-potential spikes (Figure 1D\u2013E, Probe 1)."
        },
        {
          lbl: "1:1 phase-locked",
          fn: function () { lab1.fhnU0 = 0.73; lab1.fhnU1 = 0.13; computeFHNOrbit(lab1.fhnU0, lab1.fhnU1); },
          note: "Inside the wide 1:1 locking region (c = 0.037, f = 0.011), the neuron fires one spike per drive cycle and stroboscopic points collapse onto a single fixed phase (Figure 1D\u2013E, Probe 2)."
        },
        {
          lbl: "Narrow Arnold tongue tip",
          fn: function () { lab1.fhnU0 = 0.62; lab1.fhnU1 = 0.64; computeFHNOrbit(lab1.fhnU0, lab1.fhnU1); },
          note: "At narrow high-frequency tongue tips (c = 0.031, f = 0.034), quasiperiodic tori and locked tongues sit closer than coarse grid steps. Frontier traces the resolved walls and marks undecided tongue tips as open fronts in U (Supp. Figure SM23B)."
        },
        {
          lbl: "Chaotic bursting",
          fn: function () { lab1.fhnU0 = 0.87; lab1.fhnU1 = 0.84; computeFHNOrbit(lab1.fhnU0, lab1.fhnU1); },
          note: "Strong fast forcing (c = 0.044, f = 0.043) breaks the invariant torus into a folded chaotic attractor with scattered stroboscopic points (Figure 1D\u2013E, Probe 4)."
        }
      ];
    } else if (lab1.world === "bautin") {
      items = [
        {
          lbl: "Thin bistable wedge",
          fn: function () { lab1.bauB = 0.52; lab1.bauAlpha = -0.04; seedBautinParticles(); },
          note: "Inside the narrow coexistence wedge (b = 0.52, \u03b1 = \u22120.04, width b\u00b2/4 = 0.068), rest and limit-cycle attractors coexist across the unstable cycle r\u2212. Unoriented samples join the subcritical Hopf line to the fold of cycles, whereas co-oriented chords keep both sheets separate (Figure 2A\u2013B)."
        },
        {
          lbl: "Codim-2 Bautin point (0, 0)",
          fn: function () { lab1.bauB = 0.03; lab1.bauAlpha = -0.005; seedBautinParticles(); },
          note: "Near the codimension-two Bautin organizing center (b \u2248 0, \u03b1 \u2248 0), the Hopf and fold-of-cycles curves meet tangentially and radial relaxation slows as T\u22121. Finite-horizon evaluations abstain (\u22a5) inside this critical collar rather than placing a false boundary (Figure 6B)."
        },
        {
          lbl: "Deep bistable basin",
          fn: function () { lab1.bauB = 0.95; lab1.bauAlpha = -0.11; seedBautinParticles(); },
          note: "At (b = 0.95, \u03b1 = \u22120.11), ensemble trajectories resolve smooth rest-basin probability contours (\u03c0 = 0.10 and 0.25) with inverse square-root Monte Carlo precision (Figure 2A, Figure 6A)."
        },
        {
          lbl: "Global limit cycle",
          fn: function () { lab1.bauB = 0.65; lab1.bauAlpha = 0.20; seedBautinParticles(); },
          note: "For \u03b1 > 0 (b = 0.65, \u03b1 = 0.20), the origin is unstable and every nonzero initial state spirals onto the outer limit cycle r+ (Figure 2B)."
        }
      ];
    } else {
      items = [
        {
          lbl: "Isolated mitosis spots",
          fn: function () { lab1.gsF = 0.029; lab1.gsK = 0.061; seedGrayScott(); },
          note: "Self-dividing Turing spots (F = 0.029, k = 0.061) form a disconnected island separated from labyrinth stripes. Single-seed pattern continuation misses off-branch pockets, whereas periodic global edge discovery seeds them (Supp. Figure SM16)."
        },
        {
          lbl: "Coral labyrinth",
          fn: function () { lab1.gsF = 0.054; lab1.gsK = 0.062; seedGrayScott(); },
          note: "At (F = 0.054, k = 0.062), reaction-diffusion fronts fold into space-filling coral labyrinths. Multifidelity Algorithm 4 screens coarse grids first and refines fine PDE meshes only inside active brackets, reaching Hausdorff error 0.307 vs. 0.371 for Sobol."
        },
        {
          lbl: "Worms and stripes",
          fn: function () { lab1.gsF = 0.039; lab1.gsK = 0.060; seedGrayScott(); },
          note: "Along the narrow stripe corridor (F = 0.039, k = 0.060), co-oriented continuation follows the pattern boundary without wasting fine PDE integrations in the uniform interior."
        },
        {
          lbl: "Homogeneous medium",
          fn: function () { lab1.gsF = 0.068; lab1.gsK = 0.069; seedGrayScott(); },
          note: "Beyond the saddle-node pattern boundary (F = 0.068, k = 0.069), perturbations decay back to the uniform chemical state."
        }
      ];
    }
    items.forEach(function (it) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "pill-btn";
      b.textContent = it.lbl;
      b.addEventListener("click", function () {
        Array.prototype.forEach.call(wrap.children, function (c) { c.classList.remove("active"); });
        b.classList.add("active");
        it.fn();
        updateLab1Headers(DATA);
        if (it.note) setText("lab1-intuition", it.note);
      });
      wrap.appendChild(b);
    });
  }

  function updateLab1Headers(DATA) {
    if (lab1.world === "fhn") {
      setText("lab1-left-title", "Parameter space \u0398: drive amplitude c and frequency f");
      setText("lab1-right-title", "State space: phase orbit (v, w) and voltage v(t)");
      setText("lab1-state-hint", "Phase loop (v, w) with stroboscopic points above, voltage v(t) below");
      var g = DATA.driven_fhn.grid;
      var ix = clamp(Math.round(lab1.fhnU0 * 27), 0, 27);
      var iy = clamp(Math.round(lab1.fhnU1 * 27), 0, 27);
      var names = ["Subthreshold response", "1:1 phase-locked spiking", "Higher-period locking", "Quasiperiodic torus", "Chaos"];
      setText("lab1-regime-badge", names[g[ix][iy]] || "Phase-Locked");
      setText("lab1-param-coords", "Drive amplitude c = " + (0.05 * lab1.fhnU0).toFixed(3) + ", frequency f = " + (0.005 + 0.045 * lab1.fhnU1).toFixed(3));
      setText("lab1-intuition", "In the driven neuron, each point on the left is one choice of drive strength and frequency, and the right panel shows the membrane voltage that choice produces. Wide smooth zones share a single rhythm, while narrow wedge-shaped Arnold tongues pack several rhythms side by side. Frontier traces the resolved borders and marks razor-thin tips honestly as open fronts instead of guessing.");
    } else if (lab1.world === "bautin") {
      setText("lab1-left-title", "Parameter space \u0398: nonlinearity b and growth rate \u03b1");
      setText("lab1-right-title", "State space: 44 particles and the basin separatrix");
      setText("lab1-state-hint", "Forty-four test particles relax toward rest or toward the outer cycle");
      var inW = lab1.bauB > 0 && lab1.bauAlpha < 0 && lab1.bauAlpha > -0.25 * lab1.bauB * lab1.bauB;
      setText("lab1-regime-badge", inW ? "Bistable coexistence (rest and cycle)" : (lab1.bauAlpha >= 0 ? "Global limit cycle" : "Stable rest state"));
      setText("lab1-param-coords", "Nonlinearity b = " + lab1.bauB.toFixed(2) + ", growth \u03b1 = " + lab1.bauAlpha.toFixed(2));
      setText("lab1-intuition", "Inside the orange coexistence wedge the red dashed unstable cycle r\u2212 separates two fates: states inside r\u2212 decay to rest, and states outside it settle on the outer teal limit cycle r+. Frontier traces both the bifurcation curves and the basin-probability contours where the rest-state probability equals a chosen level.");
    } else {
      setText("lab1-left-title", "Parameter space \u0398: feed rate F and kill rate k");
      setText("lab1-right-title", "State space: reaction-diffusion field");
      setText("lab1-state-hint", "Catalyst concentration V in a periodic 88 by 88 dish");
      var mode = lab1.gsF < 0.034 ? "Self-Dividing Turing Spots" : (lab1.gsF < 0.058 && lab1.gsK < 0.065 ? "Coral & Labyrinth Stripes" : "Homogeneous / Damped");
      setText("lab1-regime-badge", mode);
      setText("lab1-param-coords", "Feed rate F = " + lab1.gsF.toFixed(3) + ", kill rate k = " + lab1.gsK.toFixed(3));
      setText("lab1-intuition", "Each test at a chemical feed and kill rate (F, k) evolves a full two-dimensional dish over thousands of steps, making every simulation costly. Our multifidelity controller screens quickly on coarse grids and runs fine grids only inside narrow uncertain brackets, reaching sharper boundary accuracy (0.307 error) than single-grid active learning (0.378) or uniform Sobol points (0.371) at the exact same cost.");
    }
  }

  function initLab1(DATA) {
    seedBautinParticles();
    seedGrayScott();
    computeFHNOrbit(lab1.fhnU0, lab1.fhnU1);
    buildLab1Presets(DATA);
    updateLab1Headers(DATA);

    document.querySelectorAll("[data-lab1-world]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        document.querySelectorAll("[data-lab1-world]").forEach(function (b) { b.classList.remove("active"); });
        btn.classList.add("active");
        lab1.world = btn.getAttribute("data-lab1-world");
        buildLab1Presets(DATA);
        updateLab1Headers(DATA);
      });
    });

    var pc = byId("lab1-param-canvas");
    var sc = byId("lab1-state-canvas");

    function updateFromParamPointer(e) {
      var p = pointerNorm(pc, e);
      var ux = clamp((p.x - 0.09) / 0.84, 0, 1);
      var uy = clamp(1 - (p.y - 0.09) / 0.80, 0, 1);
      if (lab1.world === "fhn") {
        lab1.fhnU0 = ux;
        lab1.fhnU1 = uy;
        computeFHNOrbit(ux, uy);
      } else if (lab1.world === "bautin") {
        lab1.bauB = -1.0 + ux * 2.2;
        lab1.bauAlpha = -0.40 + uy * 0.75;
      } else {
        lab1.gsF = 0.015 + ux * 0.060;
        lab1.gsK = 0.048 + uy * 0.024;
      }
      updateLab1Headers(DATA);
    }

    pc.addEventListener("mousedown", function (e) { lab1.draggingParam = true; updateFromParamPointer(e); });
    window.addEventListener("mouseup", function () { lab1.draggingParam = false; lab1.paintingGS = false; });
    pc.addEventListener("mousemove", function (e) { if (lab1.draggingParam) updateFromParamPointer(e); });
    pc.addEventListener("touchstart", function (e) { lab1.draggingParam = true; updateFromParamPointer(e); }, { passive: true });
    pc.addEventListener("touchmove", function (e) { if (lab1.draggingParam) updateFromParamPointer(e); }, { passive: true });

    function interactStateSpace(e) {
      var p = pointerNorm(sc, e);
      if (lab1.world === "bautin") {
        var dx = (p.x - 0.5) * 2.7;
        var dy = (0.5 - p.y) * 2.7;
        lab1.bauParticles.push({ r: clamp(Math.hypot(dx, dy), 0.02, 1.32), ang: Math.atan2(dy, dx) });
        if (lab1.bauParticles.length > 70) lab1.bauParticles.shift();
      } else if (lab1.world === "grayscott") {
        var N = lab1.gsN;
        var gx = clamp(Math.floor(((p.x - 0.1) / 0.8) * N), 2, N - 3);
        var gy = clamp(Math.floor(((p.y - 0.08) / 0.84) * N), 2, N - 3);
        for (var oy = -2; oy <= 2; oy++) {
          for (var ox = -2; ox <= 2; ox++) {
            var idx = (gy + oy) * N + (gx + ox);
            lab1.gsU[idx] = 0.48;
            lab1.gsV[idx] = 0.28;
          }
        }
      }
    }

    sc.addEventListener("mousedown", function (e) { lab1.paintingGS = true; interactStateSpace(e); });
    sc.addEventListener("mousemove", function (e) { if (lab1.paintingGS && lab1.world === "grayscott") interactStateSpace(e); });

    byId("lab1-perturb-btn").addEventListener("click", function () {
      if (lab1.world === "fhn") computeFHNOrbit(lab1.fhnU0, lab1.fhnU1);
      else if (lab1.world === "bautin") seedBautinParticles();
      else seedGrayScott();
    });
  }

  function drawLab1(DATA, dt) {
    var pInfo = setupCanvas(byId("lab1-param-canvas"));
    var sInfo = setupCanvas(byId("lab1-state-canvas"));
    if (!pInfo || !sInfo) return;
    var pctx = pInfo.ctx, pw = pInfo.w, ph = pInfo.h;
    var sctx = sInfo.ctx, sw = sInfo.w, sh = sInfo.h;

    pctx.fillStyle = COL.bg;
    pctx.fillRect(0, 0, pw, ph);
    sctx.fillStyle = COL.bg;
    sctx.fillRect(0, 0, sw, sh);

    var bx = pw * 0.09, by = ph * 0.09, bw = pw * 0.84, bh = ph * 0.80;

    if (lab1.world === "fhn") {
      // Draw real 28x28 Driven-FHN map
      var grid = DATA.driven_fhn.grid;
      var cols = ["#e2e8f0", "#ccfbf1", "#fef3c7", "#ede9fe", "#ffe4e6"];
      var cw = bw / 28, ch = bh / 28;
      for (var ix = 0; ix < 28; ix++) {
        for (var iy = 0; iy < 28; iy++) {
          pctx.fillStyle = cols[grid[ix][iy]] || cols[0];
          pctx.fillRect(bx + ix * cw, by + (27 - iy) * ch, cw + 0.6, ch + 0.6);
        }
      }
      // Overlay real Alg. 1 Frontier crossings
      var pts = DATA.driven_fhn.alg1_crossings;
      for (var i = 0; i < pts.length; i++) {
        var cx = bx + pts[i][0] * bw;
        var cy = by + (1 - pts[i][1]) * bh;
        pctx.beginPath();
        pctx.arc(cx, cy, 3.2, 0, Math.PI * 2);
        pctx.fillStyle = "#0f766e";
        pctx.fill();
        pctx.strokeStyle = "#ffffff";
        pctx.lineWidth = 0.8;
        pctx.stroke();
      }
      var prX = bx + lab1.fhnU0 * bw, prY = by + (1 - lab1.fhnU1) * bh;
      drawProbe(pctx, prX, prY, 11, 5);

      // Right: Phase portrait (top 65%) + Live scrolling voltage v(t) (bottom 30%)
      var orb = lab1.fhnOrbit;
      if (orb && orb.tv.length > 2) {
        lab1.fhnPhaseIdx = (lab1.fhnPhaseIdx + 2) % orb.tv.length;
        var vmin = -0.35, vmax = 1.08, wmin = 0.04, wmax = 0.28;
        for (var k = 0; k < orb.tv.length; k++) {
          if (orb.tv[k] < vmin) vmin = orb.tv[k] - 0.04;
          if (orb.tv[k] > vmax) vmax = orb.tv[k] + 0.04;
          if (orb.tw[k] < wmin) wmin = orb.tw[k] - 0.01;
          if (orb.tw[k] > wmax) wmax = orb.tw[k] + 0.01;
        }
        var sx0 = sw * 0.10, sy0 = sh * 0.10, sww = sw * 0.83, shh = sh * 0.52;
        sctx.strokeStyle = COL.grid;
        sctx.strokeRect(sx0, sy0, sww, shh);

        // Cubic v-nullcline w = (1-v)v(v-0.25) + 0.10
        sctx.save();
        sctx.strokeStyle = "rgba(71, 85, 105, 0.55)";
        sctx.setLineDash([4, 4]);
        sctx.beginPath();
        for (var ns = 0; ns <= 60; ns++) {
          var vn = vmin + (ns / 60) * (vmax - vmin);
          var wn = (1 - vn) * vn * (vn - 0.25) + 0.10;
          var nx = sx0 + ((vn - vmin) / (vmax - vmin)) * sww;
          var ny = sy0 + (1 - clamp((wn - wmin) / (wmax - wmin), 0, 1)) * shh;
          if (ns === 0) sctx.moveTo(nx, ny); else sctx.lineTo(nx, ny);
        }
        sctx.stroke();
        sctx.restore();

        // Phase trajectory
        sctx.strokeStyle = COL.teal;
        sctx.lineWidth = 2.0;
        sctx.beginPath();
        for (var j = 0; j < orb.tv.length; j++) {
          var ox = sx0 + ((orb.tv[j] - vmin) / (vmax - vmin)) * sww;
          var oy = sy0 + (1 - (orb.tw[j] - wmin) / (wmax - wmin)) * shh;
          if (j === 0) sctx.moveTo(ox, oy); else sctx.lineTo(ox, oy);
        }
        sctx.stroke();

        // Stroboscopic dots
        for (var m = 0; m < orb.sv.length; m++) {
          var mx = sx0 + ((orb.sv[m] - vmin) / (vmax - vmin)) * sww;
          var my = sy0 + (1 - (orb.sw[m] - wmin) / (wmax - wmin)) * shh;
          sctx.beginPath();
          sctx.arc(mx, my, 3.2, 0, Math.PI * 2);
          sctx.fillStyle = "#0f172a";
          sctx.fill();
          sctx.strokeStyle = "#ffffff";
          sctx.lineWidth = 1;
          sctx.stroke();
        }

        // Animated live head along orbit
        var hi = lab1.fhnPhaseIdx;
        var hx = sx0 + ((orb.tv[hi] - vmin) / (vmax - vmin)) * sww;
        var hy = sy0 + (1 - (orb.tw[hi] - wmin) / (wmax - wmin)) * shh;
        sctx.beginPath(); sctx.arc(hx, hy, 5.5, 0, Math.PI * 2);
        sctx.fillStyle = COL.amber; sctx.fill();

        // Bottom strip: Voltage waveform v(t)
        var wx0 = sw * 0.10, wy0 = sh * 0.72, www = sw * 0.83, whh = sh * 0.20;
        sctx.strokeStyle = COL.grid;
        sctx.strokeRect(wx0, wy0, www, whh);
        sctx.strokeStyle = COL.amber;
        sctx.lineWidth = 1.8;
        sctx.beginPath();
        var nWave = Math.min(orb.tv.length, 220);
        for (var q = 0; q < nWave; q++) {
          var idxW = (hi + q) % orb.tv.length;
          var qx = wx0 + (q / (nWave - 1)) * www;
          var qy = wy0 + (1 - (orb.tv[idxW] - vmin) / (vmax - vmin)) * whh;
          if (q === 0) sctx.moveTo(qx, qy); else sctx.lineTo(qx, qy);
        }
        sctx.stroke();
        sctx.fillStyle = COL.muted;
        sctx.font = "11px " + getComputedStyle(document.body).fontFamily;
        sctx.fillText("Phase portrait (v, w) and stroboscopic points", sx0, sy0 - 5);
        sctx.fillText("Membrane voltage v(t)", wx0, wy0 - 5);
      }
    } else if (lab1.world === "bautin") {
      // Bautin parameter plane [-1.0, 1.2] x [-0.40, 0.35]
      function mapB(bv, av) {
        return {
          x: bx + ((bv + 1.0) / 2.2) * bw,
          y: by + (1 - (av + 0.40) / 0.75) * bh
        };
      }
      var z0 = mapB(0, 0);
      pctx.fillStyle = "rgba(20, 184, 166, 0.15)";
      pctx.fillRect(bx, by, bw, z0.y - by);
      pctx.fillStyle = "rgba(59, 130, 246, 0.13)";
      pctx.fillRect(bx, z0.y, bw, by + bh - z0.y);

      pctx.beginPath();
      pctx.moveTo(z0.x, z0.y);
      for (var sb = 0; sb <= 50; sb++) {
        var bval = (sb / 50) * 1.2;
        var aval = Math.max(-0.40, -0.25 * bval * bval);
        var pW = mapB(bval, aval);
        pctx.lineTo(pW.x, pW.y);
      }
      pctx.lineTo(bx + bw, z0.y);
      pctx.closePath();
      pctx.fillStyle = "rgba(249, 115, 22, 0.24)";
      pctx.fill();

      // Basin contour pi_rest = 0.10 on R=1.5
      pctx.save();
      pctx.strokeStyle = COL.violet;
      pctx.setLineDash([5, 4]);
      pctx.lineWidth = 1.8;
      pctx.beginPath();
      var started = false;
      for (var bc = 0.45; bc <= 1.2; bc += 0.02) {
        var ac = Math.pow(1.5, 4) * 0.01 - bc * 2.25 * 0.10;
        if (ac <= 0 && ac >= -0.25 * bc * bc) {
          var pC = mapB(bc, ac);
          if (!started) { pctx.moveTo(pC.x, pC.y); started = true; } else pctx.lineTo(pC.x, pC.y);
        }
      }
      pctx.stroke();
      pctx.restore();

      pctx.strokeStyle = COL.cyan; pctx.lineWidth = 2.4;
      pctx.beginPath(); pctx.moveTo(bx, z0.y); pctx.lineTo(bx + bw, z0.y); pctx.stroke();

      pctx.strokeStyle = COL.orange; pctx.lineWidth = 2.4;
      pctx.beginPath();
      for (var sf = 0; sf <= 50; sf++) {
        var bf = (sf / 50) * 1.2;
        var af = -0.25 * bf * bf;
        if (af < -0.40) break;
        var pf = mapB(bf, af);
        if (sf === 0) pctx.moveTo(pf.x, pf.y); else pctx.lineTo(pf.x, pf.y);
      }
      pctx.stroke();

      pctx.beginPath(); pctx.arc(z0.x, z0.y, 5, 0, Math.PI * 2);
      pctx.fillStyle = "#ffffff"; pctx.fill();
      pctx.strokeStyle = "#0f172a"; pctx.lineWidth = 2; pctx.stroke();

      var pb = mapB(lab1.bauB, lab1.bauAlpha);
      drawProbe(pctx, pb.x, pb.y, 11, 5);

      // Right: 44-particle live state-space swarm
      var scx = sw * 0.5, scy = sh * 0.5, rad = Math.min(sw, sh) * 0.39;
      var b2 = lab1.bauB, a2 = lab1.bauAlpha;
      var disc2 = b2 * b2 + 4 * a2;
      var inW2 = b2 > 0 && a2 < 0 && a2 > -0.25 * b2 * b2;
      var rp2 = (a2 >= 0 || inW2) && disc2 > 0 ? Math.sqrt(Math.max(0, 0.5 * (b2 + Math.sqrt(disc2)))) : 0;
      var rm2 = inW2 && disc2 > 0 ? Math.sqrt(Math.max(0, 0.5 * (b2 - Math.sqrt(disc2)))) : 0;
      var rSc = rad / 1.35;

      sctx.strokeStyle = COL.grid;
      sctx.beginPath(); sctx.arc(scx, scy, rad, 0, Math.PI * 2); sctx.stroke();
      sctx.beginPath(); sctx.moveTo(scx - rad, scy); sctx.lineTo(scx + rad, scy);
      sctx.moveTo(scx, scy - rad); sctx.lineTo(scx, scy + rad); sctx.stroke();

      if (rp2 > 0.01) {
        sctx.strokeStyle = COL.teal; sctx.lineWidth = 2.6;
        sctx.beginPath(); sctx.arc(scx, scy, rp2 * rSc, 0, Math.PI * 2); sctx.stroke();
      }
      if (rm2 > 0.01) {
        sctx.save(); sctx.strokeStyle = COL.coral; sctx.setLineDash([6, 4]); sctx.lineWidth = 2.0;
        sctx.beginPath(); sctx.arc(scx, scy, rm2 * rSc, 0, Math.PI * 2); sctx.stroke(); sctx.restore();
      }

      for (var pi = 0; pi < lab1.bauParticles.length; pi++) {
        var part = lab1.bauParticles[pi];
        var dr2 = part.r * (a2 + b2 * part.r * part.r - Math.pow(part.r, 4));
        part.r = clamp(part.r + dr2 * dt * 1.4, 0.012, 1.34);
        part.ang = (part.ang + dt * 2.0) % (Math.PI * 2);
        var px = scx + part.r * rSc * Math.cos(part.ang);
        var py = scy - part.r * rSc * Math.sin(part.ang);
        var restBasin = (a2 < 0 && (!inW2 || part.r < rm2));
        sctx.beginPath(); sctx.arc(px, py, 3.2, 0, Math.PI * 2);
        sctx.fillStyle = restBasin ? "#0072b2" : "#0d9488";
        sctx.fill();
      }
    } else {
      // World C: Live 2D Gray-Scott Reaction-Diffusion Dish
      // Left: (F, k) in [0.015, 0.075] x [0.048, 0.072]
      function mapGS(Fv, kv) {
        return {
          x: bx + ((Fv - 0.015) / 0.060) * bw,
          y: by + (1 - (kv - 0.048) / 0.024) * bh
        };
      }
      // Draw Pearson Turing instability region smoothly
      pctx.fillStyle = "#f1f5f9";
      pctx.fillRect(bx, by, bw, bh);

      pctx.beginPath();
      var band = [
        [0.018, 0.051], [0.028, 0.056], [0.040, 0.060], [0.056, 0.062], [0.064, 0.061],
        [0.058, 0.066], [0.042, 0.065], [0.028, 0.063], [0.018, 0.057]
      ];
      for (var bi = 0; bi < band.length; bi++) {
        var bp = mapGS(band[bi][0], band[bi][1]);
        if (bi === 0) pctx.moveTo(bp.x, bp.y); else pctx.lineTo(bp.x, bp.y);
      }
      pctx.closePath();
      pctx.fillStyle = "rgba(20, 184, 166, 0.24)";
      pctx.fill();
      pctx.strokeStyle = COL.teal;
      pctx.lineWidth = 2.2;
      pctx.stroke();

      // Spot vs Stripe internal transition curve
      pctx.save();
      pctx.strokeStyle = COL.orange;
      pctx.setLineDash([5, 4]);
      pctx.lineWidth = 2.0;
      pctx.beginPath();
      var sep = [[0.022, 0.055], [0.034, 0.060], [0.048, 0.063], [0.060, 0.0635]];
      for (var si = 0; si < sep.length; si++) {
        var sp = mapGS(sep[si][0], sep[si][1]);
        if (si === 0) pctx.moveTo(sp.x, sp.y); else pctx.lineTo(sp.x, sp.y);
      }
      pctx.stroke();
      pctx.restore();

      pctx.fillStyle = "#0f766e";
      pctx.font = "11px " + getComputedStyle(document.body).fontFamily;
      pctx.fillText("Turing pattern band (spots and stripes)", bx + 14, by + 24);
      pctx.fillStyle = COL.muted;
      pctx.fillText("Uniform chemical state (1, 0)", bx + 14, by + bh - 16);

      var pgs = mapGS(lab1.gsF, lab1.gsK);
      drawProbe(pctx, pgs.x, pgs.y, 11, 5);

      // Step 2D PDE 12 substeps per frame and render vivid Turing field
      stepGrayScott(12);
      var N = lab1.gsN;
      if (!lab1.gsOff) {
        lab1.gsOff = document.createElement("canvas");
        lab1.gsOff.width = N;
        lab1.gsOff.height = N;
      }
      var octx = lab1.gsOff.getContext("2d");
      var imgData = octx.createImageData(N, N);
      var d = imgData.data;
      var V = lab1.gsV;
      for (var idx = 0; idx < N * N; idx++) {
        var val = clamp(V[idx] * 2.85, 0, 1);
        var p4 = idx * 4;
        // Rich deep-ocean -> luminous teal -> warm burnt-orange peak palette
        d[p4] = Math.round(9 + val * val * 235);
        d[p4 + 1] = Math.round(16 + Math.sin(val * Math.PI * 0.85) * 188);
        d[p4 + 2] = Math.round(32 + val * 165 * (1 - 0.5 * val));
        d[p4 + 3] = 255;
      }
      octx.putImageData(imgData, 0, 0);
      var dSize = Math.min(sw * 0.80, sh * 0.82);
      var dx0 = (sw - dSize) * 0.5, dy0 = (sh - dSize) * 0.5;
      sctx.imageSmoothingEnabled = true;
      sctx.drawImage(lab1.gsOff, dx0, dy0, dSize, dSize);
      sctx.strokeStyle = COL.teal;
      sctx.lineWidth = 1.5;
      sctx.strokeRect(dx0, dy0, dSize, dSize);
    }

    pctx.strokeStyle = COL.grid;
    pctx.lineWidth = 1;
    pctx.strokeRect(bx, by, bw, bh);
  }

  /* ------------------------------------------------------------------------
     LAB 2: SEARCH -> ATLAS -> FRONTIER TRILOGY VISUALIZER
     ------------------------------------------------------------------------ */
  var lab2 = { stage: "3", animTimer: null };

  function drawTrilogyPanel(ctx, x0, y0, w, h, stg, showTitle) {
    ctx.save();
    ctx.strokeStyle = "#cbd5e1";
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(x0, y0, w, h);
    ctx.strokeRect(x0, y0, w, h);

    var loops = [
      { cx: 0.30, cy: 0.48, r: 0.19 },
      { cx: 0.71, cy: 0.68, r: 0.135 },
      { cx: 0.79, cy: 0.25, r: 0.075 }
    ];
    function mp(ux, uy) {
      return { x: x0 + ux * w, y: y0 + (1 - uy) * h };
    }
    var rScale = Math.min(w, h);

    if (stg === 2) {
      // Adaptive quadtree grid lines
      ctx.strokeStyle = "rgba(100,116,139,0.28)";
      ctx.lineWidth = 1;
      [0.25, 0.5, 0.75].forEach(function (g) {
        var p1 = mp(g, 0), p2 = mp(g, 1);
        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
        var q1 = mp(0, g), q2 = mp(1, g);
        ctx.beginPath(); ctx.moveTo(q1.x, q1.y); ctx.lineTo(q2.x, q2.y); ctx.stroke();
      });
      [0.125, 0.375].forEach(function (g) {
        var p1 = mp(g, 0.25), p2 = mp(g, 0.75);
        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
        var q1 = mp(0, g + 0.25), q2 = mp(0.5, g + 0.25);
        ctx.beginPath(); ctx.moveTo(q1.x, q1.y); ctx.lineTo(q2.x, q2.y); ctx.stroke();
      });
    }

    // Unknown true curves (dashed)
    ctx.save();
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = "rgba(71,85,105,0.55)";
    ctx.lineWidth = 1.4;
    loops.forEach(function (L) {
      var c = mp(L.cx, L.cy);
      ctx.beginPath();
      ctx.arc(c.x, c.y, L.r * rScale, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.restore();

    if (stg === 1) {
      // Scattered queries + one golden star hit
      for (var i = 0; i < 28; i++) {
        var qx = ((i * 0.618034) % 1) * 0.88 + 0.06;
        var qy = ((i * 0.381966 + 0.17) % 1) * 0.84 + 0.08;
        var qp = mp(qx, qy);
        ctx.beginPath(); ctx.arc(qp.x, qp.y, 2.8, 0, Math.PI * 2);
        ctx.fillStyle = "#64748b"; ctx.fill();
      }
      var hit = mp(0.30, 0.48);
      ctx.beginPath(); ctx.arc(hit.x, hit.y, 13, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(251,191,36,0.25)"; ctx.fill();
      ctx.beginPath(); ctx.arc(hit.x, hit.y, 6, 0, Math.PI * 2);
      ctx.fillStyle = COL.amber; ctx.fill();
    } else if (stg === 2) {
      // Isolated witness brackets on main loop only
      [0.3, 1.35, 2.6, 3.9, 5.2].forEach(function (ang) {
        var pIn = mp(0.30 + 0.14 * Math.cos(ang), 0.48 + 0.14 * Math.sin(ang));
        var pOut = mp(0.30 + 0.24 * Math.cos(ang), 0.48 + 0.24 * Math.sin(ang));
        ctx.strokeStyle = COL.orange; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(pIn.x, pIn.y); ctx.lineTo(pOut.x, pOut.y); ctx.stroke();
        ctx.beginPath(); ctx.arc(pIn.x, pIn.y, 3.5, 0, Math.PI * 2); ctx.fillStyle = COL.blue; ctx.fill();
        ctx.beginPath(); ctx.arc(pOut.x, pOut.y, 3.5, 0, Math.PI * 2); ctx.fillStyle = COL.orange; ctx.fill();
      });
    } else {
      // Stage 3: Frontier overlapping co-oriented charts + discovered small island + open front U
      var c0 = mp(loops[0].cx, loops[0].cy);
      var chartCols = [COL.teal, COL.violet, COL.cyan];
      for (var ch = 0; ch < 3; ch++) {
        var a0 = ch * (2 * Math.PI / 3) - 0.12;
        var a1 = (ch + 1) * (2 * Math.PI / 3) + 0.12;
        ctx.strokeStyle = chartCols[ch];
        ctx.lineWidth = 6;
        ctx.globalAlpha = 0.25;
        ctx.beginPath(); ctx.arc(c0.x, c0.y, loops[0].r * rScale, a0, a1); ctx.stroke();
        ctx.globalAlpha = 1.0;
        ctx.lineWidth = 2.3;
        ctx.beginPath(); ctx.arc(c0.x, c0.y, loops[0].r * rScale, a0, a1); ctx.stroke();
      }
      // Oriented normal ticks
      for (var na = 0; na < 6; na++) {
        var angN = na * (Math.PI / 3) + 0.3;
        var rad0 = loops[0].r * rScale;
        var nx0 = c0.x + rad0 * Math.cos(angN), ny0 = c0.y + rad0 * Math.sin(angN);
        var nx1 = c0.x + (rad0 + 13) * Math.cos(angN), ny1 = c0.y + (rad0 + 13) * Math.sin(angN);
        ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(nx0, ny0); ctx.lineTo(nx1, ny1); ctx.stroke();
      }
      // Discovered tiny island closed
      var c2 = mp(loops[2].cx, loops[2].cy);
      ctx.strokeStyle = COL.emerald; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(c2.x, c2.y, loops[2].r * rScale, 0, Math.PI * 2); ctx.stroke();

      // Upper-right loop with honest open unresolved front U
      var c1 = mp(loops[1].cx, loops[1].cy);
      ctx.strokeStyle = COL.cyan; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(c1.x, c1.y, loops[1].r * rScale, 0.45, Math.PI * 2 - 0.45); ctx.stroke();
      ctx.save();
      ctx.strokeStyle = COL.coral; ctx.setLineDash([4, 4]); ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(c1.x, c1.y, loops[1].r * rScale, -0.45, 0.45); ctx.stroke();
      ctx.restore();
    }

    if (showTitle) {
      var titles = {
        1: "1. Search: one rare-regime target",
        2: "2. Atlas: boxes and crossings",
        3: "3. Frontier: charts and open fronts"
      };
      ctx.fillStyle = COL.text;
      ctx.font = "600 " + (w < 300 ? 11 : 12) + "px " + getComputedStyle(document.body).fontFamily;
      ctx.fillText(titles[stg], x0 + 12, y0 + 22);
    }
    ctx.restore();
  }

  function drawLab2() {
    var lc = byId("lab2-trilogy-canvas");
    var narrow = lc.getBoundingClientRect().width < 560;
    lc.classList.toggle("canvas-h-640", Boolean(narrow && lab2.stage === "all"));
    var info = setupCanvas(lc);
    if (!info) return;
    var ctx = info.ctx, w = info.w, h = info.h;
    ctx.fillStyle = COL.bg;
    ctx.fillRect(0, 0, w, h);

    if (lab2.stage === "all" && narrow) {
      var ph = (h - 12 * 4) / 3;
      for (var s2 = 1; s2 <= 3; s2++) {
        drawTrilogyPanel(ctx, 16, 12 + (s2 - 1) * (ph + 12), w - 32, ph, s2, true);
      }
    } else if (lab2.stage === "all") {
      var pad = 16;
      var pw = (w - pad * 4) / 3;
      for (var s = 1; s <= 3; s++) {
        drawTrilogyPanel(ctx, pad + (s - 1) * (pw + pad), 12, pw, h - 24, s, true);
      }
    } else {
      drawTrilogyPanel(ctx, 18, 12, w - 36, h - 24, parseInt(lab2.stage, 10), true);
    }
  }

  function initLab2() {
    document.querySelectorAll("[data-lab2-stage]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        document.querySelectorAll("[data-lab2-stage]").forEach(function (b) { b.classList.remove("active"); });
        btn.classList.add("active");
        lab2.stage = btn.getAttribute("data-lab2-stage");
        var titles = {
          "1": "Stage 1: Search returns one parameter inside a rare regime",
          "2": "Stage 2: Atlas returns boxes and isolated crossing witnesses",
          "3": "Stage 3: Frontier returns connected charts and open fronts",
          "all": "Search, Atlas, and Frontier side by side"
        };
        setText("lab2-canvas-title", titles[lab2.stage]);
        drawLab2();
      });
    });

    byId("lab2-animate-btn").addEventListener("click", function () {
      var seq = ["1", "2", "3", "all"];
      var idx = 0;
      if (lab2.animTimer) clearInterval(lab2.animTimer);
      lab2.animTimer = setInterval(function () {
        var st = seq[idx];
        var targetBtn = document.querySelector('[data-lab2-stage="' + st + '"]');
        if (targetBtn) targetBtn.click();
        idx++;
        if (idx >= seq.length) clearInterval(lab2.animTimer);
      }, 1150);
    });
  }

  /* ------------------------------------------------------------------------
     LAB 3: REAL TACC CONTINUATION REPLAY + SHEPPARD GP & SPLITTING INSPECTOR
     ------------------------------------------------------------------------ */
  var lab3 = {
    geom: "annulus",
    budget: 512,
    view: "frontier",
    playing: false,
    micro: "gp",
    rho: 0.90,
    splitStep: 4
  };

  function drawLab3(DATA) {
    var rInfo = setupCanvas(byId("lab3-replay-canvas"));
    var mInfo = setupCanvas(byId("lab3-micro-canvas"));
    if (!rInfo || !mInfo) return;

    // 1. Left canvas: Real TACC query-order trace
    var ctx = rInfo.ctx, w = rInfo.w, h = rInfo.h;
    ctx.fillStyle = COL.bg;
    ctx.fillRect(0, 0, w, h);

    var pad = 28;
    var side = Math.min(w - pad * 2, h - pad * 2);
    var ox = (w - side) * 0.5, oy = (h - side) * 0.5;
    function mp(ux, uy) {
      return { x: ox + ux * side, y: oy + (1 - uy) * side };
    }

    ctx.strokeStyle = COL.grid;
    ctx.strokeRect(ox, oy, side, side);

    // True reference geometry (dashed)
    ctx.save();
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = "rgba(71,85,105,0.55)";
    ctx.lineWidth = 1.5;
    if (lab3.geom === "annulus") {
      var cA = mp(0.5, 0.5);
      ctx.beginPath(); ctx.arc(cA.x, cA.y, 0.34 * side, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(cA.x, cA.y, 0.25 * side, 0, Math.PI * 2); ctx.stroke();
    } else {
      var cL1 = mp(0.35, 0.52), cL2 = mp(0.76, 0.30);
      ctx.beginPath(); ctx.arc(cL1.x, cL1.y, 0.22 * side, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(cL2.x, cL2.y, 0.08 * side, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();

    var tr = DATA.animation_traces[lab3.geom];
    var nShow = Math.min(lab3.budget, tr.samples_x.length);
    for (var i = 0; i < nShow; i++) {
      var sp = mp(tr.samples_x[i][0], tr.samples_x[i][1]);
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 2.0, 0, Math.PI * 2);
      ctx.fillStyle = tr.samples_l[i] > 0 ? "rgba(194,65,12,0.45)" : "rgba(2,132,199,0.40)";
      ctx.fill();
    }

    var frac = lab3.budget / 512;
    var nCr = Math.max(1, Math.round(tr.crossings.length * frac));
    var crPts = tr.crossings.slice(0, nCr);

    // Connect co-oriented crossings on same wall cleanly
    for (var a = 0; a < crPts.length; a++) {
      var pa = crPts[a];
      var wallA = lab3.geom === "annulus"
        ? (Math.hypot(pa[0] - 0.5, pa[1] - 0.5) > 0.295 ? 1 : 0)
        : (Math.hypot(pa[0] - 0.35, pa[1] - 0.52) < 0.30 ? 1 : 0);
      for (var b = a + 1; b < crPts.length; b++) {
        var pb = crPts[b];
        var wallB = lab3.geom === "annulus"
          ? (Math.hypot(pb[0] - 0.5, pb[1] - 0.5) > 0.295 ? 1 : 0)
          : (Math.hypot(pb[0] - 0.35, pb[1] - 0.52) < 0.30 ? 1 : 0);
        if (wallA === wallB && Math.hypot(pa[0] - pb[0], pa[1] - pb[1]) < 0.095) {
          var mpa = mp(pa[0], pa[1]), mpb = mp(pb[0], pb[1]);
          ctx.strokeStyle = wallA === 1 ? COL.teal : COL.violet;
          ctx.lineWidth = 2.3;
          ctx.beginPath(); ctx.moveTo(mpa.x, mpa.y); ctx.lineTo(mpb.x, mpb.y); ctx.stroke();
        }
      }
    }

    for (var cIdx = 0; cIdx < crPts.length; cIdx++) {
      var pc = crPts[cIdx];
      var outer = lab3.geom === "annulus"
        ? (Math.hypot(pc[0] - 0.5, pc[1] - 0.5) > 0.295)
        : (Math.hypot(pc[0] - 0.35, pc[1] - 0.52) < 0.30);
      var mpc = mp(pc[0], pc[1]);
      ctx.beginPath(); ctx.arc(mpc.x, mpc.y, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = outer ? "#0f766e" : "#6d28d9";
      ctx.fill();
    }

    // Optional overlay: GP-Straddle false cross-gap bridges
    if (lab3.view === "compare" && tr.gp_crossings) {
      var nGp = Math.max(2, Math.round(tr.gp_crossings.length * frac));
      var gpPts = tr.gp_crossings.slice(0, nGp);
      var wrongCount = 0;
      for (var g1 = 0; g1 < gpPts.length; g1++) {
        var p1 = gpPts[g1];
        var w1 = Math.hypot(p1[0] - 0.5, p1[1] - 0.5) > 0.295 ? 1 : 0;
        for (var g2 = g1 + 1; g2 < gpPts.length; g2++) {
          var p2 = gpPts[g2];
          var w2 = Math.hypot(p2[0] - 0.5, p2[1] - 0.5) > 0.295 ? 1 : 0;
          if (w1 !== w2 && Math.hypot(p1[0] - p2[0], p1[1] - p2[1]) < 0.125) {
            var mp1 = mp(p1[0], p1[1]), mp2 = mp(p2[0], p2[1]);
            ctx.strokeStyle = "rgba(220, 38, 38, 0.75)";
            ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.moveTo(mp1.x, mp1.y); ctx.lineTo(mp2.x, mp2.y); ctx.stroke();
            wrongCount++;
          }
        }
      }
      setText("lab3-ic-badge", "GP-Straddle incorrect links shown: " + wrongCount + " (Frontier: 0)");
    } else {
      setText("lab3-ic-badge", "Frontier incorrect links: 0");
    }

    // Update live stats from closest budget_curve entry
    var bc = tr.budget_curve;
    var bestRow = bc[0];
    for (var r = 0; r < bc.length; r++) {
      if (Math.abs(bc[r].budget - lab3.budget) <= Math.abs(bestRow.budget - lab3.budget)) bestRow = bc[r];
    }
    setText("lab3-progress-lbl", "Evaluated " + lab3.budget + " / 512 queries");
    setText("lab3-stat-dh", bestRow.frontier_dH.toFixed(4));
    setText("lab3-stat-cr", bestRow.frontier_cr.toFixed(2));
    setText("lab3-stat-ic", bestRow.frontier_ic.toFixed(2));
    setText("lab3-stat-open", String(bestRow.frontier_open_fronts));

    // 2. Right canvas: Micro-Mechanic Safeguard Inspector (E1 Correlated GP or E2 3-Regime Split)
    var mctx = mInfo.ctx, mw = mInfo.w, mh = mInfo.h;
    mctx.fillStyle = COL.bg;
    mctx.fillRect(0, 0, mw, mh);

    if (lab3.micro === "gp") {
      var gx0 = 52, gy0 = 36, gw = mw - 76, gh = mh - 110;
      mctx.strokeStyle = COL.grid;
      mctx.strokeRect(gx0, gy0, gw, gh);

      // Independent 0.50 line
      var yHalf = gy0 + 0.5 * gh;
      mctx.save();
      mctx.strokeStyle = COL.muted;
      mctx.setLineDash([5, 4]);
      mctx.lineWidth = 1.6;
      mctx.beginPath(); mctx.moveTo(gx0, yHalf); mctx.lineTo(gx0 + gw, yHalf); mctx.stroke();
      mctx.restore();

      // Exact Sheppard arccos(rho)/pi curve
      mctx.strokeStyle = COL.teal;
      mctx.lineWidth = 2.6;
      mctx.beginPath();
      for (var k = 0; k <= 100; k++) {
        var rv = -0.99 + (k / 100) * 1.98;
        var pv = Math.acos(rv) / Math.PI;
        var xk = gx0 + ((rv + 1) / 2) * gw;
        var yk = gy0 + (1 - pv) * gh;
        if (k === 0) mctx.moveTo(xk, yk); else mctx.lineTo(xk, yk);
      }
      mctx.stroke();

      var pExact = Math.acos(clamp(lab3.rho, -0.999, 0.999)) / Math.PI;
      var xp = gx0 + ((lab3.rho + 1) / 2) * gw;
      var yp = gy0 + (1 - pExact) * gh;

      // Red wasted gap bar between 0.50 and exact probability
      mctx.strokeStyle = COL.coral;
      mctx.lineWidth = 2.2;
      mctx.beginPath(); mctx.moveTo(xp, yHalf); mctx.lineTo(xp, yp); mctx.stroke();
      mctx.beginPath(); mctx.arc(xp, yp, 6, 0, Math.PI * 2);
      mctx.fillStyle = COL.amber; mctx.fill();

      mctx.fillStyle = COL.text;
      mctx.font = "600 12px " + getComputedStyle(document.body).fontFamily;
      mctx.fillText("Opposite-sign probability arccos(\u03c1)/\u03c0", gx0 - 10, 22);
      mctx.font = "11px " + getComputedStyle(document.body).fontFamily;
      mctx.fillStyle = "#0f766e";
      mctx.fillText("High-\u03c1 wasted draws cut by 21%", gx0, gy0 + gh + 28);
      mctx.fillText("(" + DATA.e1_gp.indep_high_rho_draws.toFixed(2) + " to " + DATA.e1_gp.corr_high_rho_draws.toFixed(2) + " per run)", gx0, gy0 + gh + 42);
      mctx.fillStyle = COL.muted;
      mctx.textAlign = "right";
      mctx.fillText("naive: 0.50", gx0 + gw - 4, yHalf - 6);
      mctx.textAlign = "start";
      mctx.fillStyle = COL.muted;
      mctx.fillText("\u03c1 = -1.0", gx0, gy0 + gh + 14);
      mctx.fillText("\u03c1 = 0.0", gx0 + gw * 0.48, gy0 + gh + 14);
      mctx.fillText("\u03c1 = +1.0", gx0 + gw - 42, gy0 + gh + 14);
    } else {
      // E2: Multi-regime a -> c -> b bisection & coverage bars
      mctx.fillStyle = COL.text;
      mctx.font = "600 12px " + getComputedStyle(document.body).fontFamily;
      mctx.fillText("Chord a to c to b: both pieces are kept", 24, 24);

      var sx = 32, sy = 48, sw2 = mw - 64, shBar = 28;
      // True underlying 3-phase bar: Blue [0..0.38], Violet [0.38..0.66], Orange [0.66..1.0]
      mctx.fillStyle = "rgba(59,130,246,0.35)"; mctx.fillRect(sx, sy, sw2 * 0.38, shBar);
      mctx.fillStyle = "rgba(139,92,246,0.34)"; mctx.fillRect(sx + sw2 * 0.38, sy, sw2 * 0.28, shBar);
      mctx.fillStyle = "rgba(249,115,22,0.38)"; mctx.fillRect(sx + sw2 * 0.66, sy, sw2 * 0.34, shBar);
      mctx.strokeStyle = "#475569"; mctx.strokeRect(sx, sy, sw2, shBar);

      mctx.font = "11px " + getComputedStyle(document.body).fontFamily;
      mctx.fillStyle = "#0072b2"; mctx.fillText("Regime a", sx + 12, sy + 18);
      mctx.fillStyle = "#5b21b6"; mctx.fillText("Regime c", sx + sw2 * 0.43, sy + 18);
      mctx.fillStyle = "#9a3412"; mctx.fillText("Regime b", sx + sw2 * 0.74, sy + 18);

      // Show active brackets at bisection depth splitStep (0..4)
      var st = lab3.splitStep;
      var yBr = sy + 52;
      mctx.fillStyle = COL.emerald;
      mctx.fillText("Both [a, c] and [c, b] stay queued (depth k = " + st + ")", sx, yBr - 8);
      var wLeft = 0.5 / Math.pow(2, Math.max(0, st - 1));
      var c1x = sx + sw2 * (0.38 - wLeft * 0.35), c1y = sx + sw2 * (0.38 + wLeft * 0.35);
      var c2x = sx + sw2 * (0.66 - wLeft * 0.35), c2y = sx + sw2 * (0.66 + wLeft * 0.35);
      mctx.strokeStyle = COL.teal; mctx.lineWidth = 3.2;
      mctx.beginPath(); mctx.moveTo(c1x, yBr + 8); mctx.lineTo(c1y, yBr + 8); mctx.stroke();
      mctx.strokeStyle = COL.amber; mctx.lineWidth = 3.2;
      mctx.beginPath(); mctx.moveTo(c2x, yBr + 8); mctx.lineTo(c2y, yBr + 8); mctx.stroke();

      mctx.fillStyle = "#475569"; mctx.fillRect(sx, 150, 9, 9);
      mctx.fillStyle = COL.muted; mctx.fillText("Single branch", sx + 14, 158);
      mctx.fillStyle = COL.teal; mctx.fillRect(sx + 110, 150, 9, 9);
      mctx.fillStyle = COL.muted; mctx.fillText("Both subsegments kept", sx + 124, 158);
      // Plot real E2 locus coverage bars below
      var rows = DATA.e2_splitting;
      var by0 = 175, bh2 = mh - 220;
      rows.forEach(function (row, idx) {
        var bx0 = 46 + idx * ((mw - 76) / 3);
        var bwBar = 28;
        var h1 = row.single_lc * bh2;
        var h2 = row.preserve_lc * bh2;
        mctx.fillStyle = "#475569";
        mctx.fillRect(bx0, by0 + bh2 - h1, bwBar, h1);
        mctx.fillStyle = COL.teal;
        mctx.fillRect(bx0 + bwBar + 6, by0 + bh2 - h2, bwBar, h2);
        mctx.fillStyle = COL.text;
        mctx.fillText(row.preserve_lc.toFixed(2), bx0 + bwBar + 6, by0 + bh2 - h2 - 6);
        mctx.fillStyle = COL.muted;
        mctx.fillText(row.single_lc.toFixed(2), bx0, by0 + bh2 - h1 - 6);
        var shortName = row.system.indexOf("bautin") >= 0 ? "Bautin" : (row.system.indexOf("qwz") >= 0 ? "QWZ (+0.20)" : "Pocket (+0.44)");
        mctx.fillText(shortName, bx0 - 4, by0 + bh2 + 16);
      });
    }
  }

  function initLab3(DATA) {
    document.querySelectorAll("[data-lab3-geom]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        document.querySelectorAll("[data-lab3-geom]").forEach(function (b) { b.classList.remove("active"); });
        btn.classList.add("active");
        lab3.geom = btn.getAttribute("data-lab3-geom");
        drawLab3(DATA);
      });
    });

    document.querySelectorAll("[data-lab3-view]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        document.querySelectorAll("[data-lab3-view]").forEach(function (b) { b.classList.remove("active"); });
        btn.classList.add("active");
        lab3.view = btn.getAttribute("data-lab3-view");
        drawLab3(DATA);
      });
    });

    var sl = byId("lab3-budget-slider");
    sl.addEventListener("input", function () {
      lab3.budget = parseInt(sl.value, 10);
      setText("lab3-budget-val", String(lab3.budget));
      drawLab3(DATA);
    });

    var playBtn = byId("lab3-play-btn");
    playBtn.addEventListener("click", function () {
      lab3.playing = !lab3.playing;
      playBtn.textContent = lab3.playing ? "\u23f8 Pause Replay" : "\u25b6 Play Query Replay";
      if (lab3.playing && lab3.budget >= 512) {
        lab3.budget = 32;
        sl.value = "32";
      }
    });

    var mSlider = byId("lab3-micro-slider");
    document.querySelectorAll("[data-lab3-micro]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        document.querySelectorAll("[data-lab3-micro]").forEach(function (b) { b.classList.remove("active"); });
        btn.classList.add("active");
        lab3.micro = btn.getAttribute("data-lab3-micro");
        if (lab3.micro === "gp") {
          setText("lab3-micro-slider-lbl", "Correlation \u03c1:");
          mSlider.min = "-95"; mSlider.max = "98"; mSlider.value = String(Math.round(lab3.rho * 100));
          setText("lab3-micro-val", lab3.rho.toFixed(2));
        } else {
          setText("lab3-micro-slider-lbl", "Bisection step k:");
          mSlider.min = "0"; mSlider.max = "4"; mSlider.value = String(lab3.splitStep);
          setText("lab3-micro-val", String(lab3.splitStep));
          setText("lab3-micro-note", "Both subsegments retained (+0.44 coverage)");
        }
        drawLab3(DATA);
      });
    });

    mSlider.addEventListener("input", function () {
      if (lab3.micro === "gp") {
        lab3.rho = parseInt(mSlider.value, 10) / 100;
        setText("lab3-micro-val", lab3.rho.toFixed(2));
        var pEx = (100 * Math.acos(clamp(lab3.rho, -0.999, 0.999)) / Math.PI).toFixed(1);
        setText("lab3-micro-note", "Exact sign-flip: " + pEx + "% (naive: 50.0%)");
      } else {
        lab3.splitStep = parseInt(mSlider.value, 10);
        setText("lab3-micro-val", String(lab3.splitStep));
      }
      drawLab3(DATA);
    });
  }

  /* ------------------------------------------------------------------------
     LAB 4: 50D ACTIVE-SUBSPACE 3D ROTATED CUBE & E4B NUISANCE EXPLORER
     ------------------------------------------------------------------------ */
  var lab4 = {
    yaw: 0.78,
    pitch: 0.52,
    targetYaw: 0.78,
    targetPitch: 0.52,
    snapping: false,
    dragging: false,
    lastX: 0,
    lastY: 0,
    dim: 10,
    epsNuis: 0.25
  };

  function initLab4(DATA) {
    var c = byId("lab4-subspace-canvas");
    attachOrbit(c, lab4, 1.35, function () {
      setText("lab4-angle-lbl", "Projection: manual angle, the ambient axes are mixed");
      drawLab4(DATA);
    });

    byId("lab4-align-btn").addEventListener("click", function () {
      lab4.targetYaw = 0.0;
      lab4.targetPitch = 1.52;
      lab4.snapping = true;
      setText("lab4-angle-lbl", "Aligned to the hidden 2D active directions (projection error \u2264 10\u207b\u2076)");
    });

    byId("lab4-scramble-btn").addEventListener("click", function () {
      lab4.targetYaw = (Math.random() - 0.5) * 2.6;
      lab4.targetPitch = (Math.random() - 0.5) * 1.6;
      lab4.snapping = true;
      setText("lab4-angle-lbl", "Random SO(d) rotation: the boundary is tilted across the ambient axes");
    });

    document.querySelectorAll("[data-lab4-dim]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        document.querySelectorAll("[data-lab4-dim]").forEach(function (b) { b.classList.remove("active"); });
        btn.classList.add("active");
        lab4.dim = parseInt(btn.getAttribute("data-lab4-dim"), 10);
        drawLab4(DATA);
      });
    });

    var nSl = byId("lab4-nuis-slider");
    nSl.addEventListener("input", function () {
      lab4.epsNuis = parseInt(nSl.value, 10) / 100;
      setText("lab4-nuis-val", lab4.epsNuis.toFixed(2));
      drawLab4(DATA);
    });
  }

  function drawLab4(DATA) {
    if (lab4.snapping) {
      lab4.yaw += (lab4.targetYaw - lab4.yaw) * 0.14;
      lab4.pitch += (lab4.targetPitch - lab4.pitch) * 0.14;
      if (Math.abs(lab4.yaw - lab4.targetYaw) + Math.abs(lab4.pitch - lab4.targetPitch) < 0.004) {
        lab4.yaw = lab4.targetYaw; lab4.pitch = lab4.targetPitch; lab4.snapping = false;
      }
    }

    var sInfo = setupCanvas(byId("lab4-subspace-canvas"));
    var nInfo = setupCanvas(byId("lab4-nuisance-canvas"));
    if (!sInfo || !nInfo) return;

    // Left: 3D Cube containing cylindrical/extruded transition ribbon along z (nuisance direction)
    var ctx = sInfo.ctx, w = sInfo.w, h = sInfo.h;
    ctx.fillStyle = COL.bg;
    ctx.fillRect(0, 0, w, h);
    var cx = w * 0.5, cy = h * 0.52, sc = Math.min(w, h) * 0.30;

    // Cube wireframe
    var verts = [
      [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
      [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]
    ];
    var edges = [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];
    ctx.strokeStyle = "rgba(71,85,105,0.40)";
    ctx.lineWidth = 1.1;
    edges.forEach(function (e) {
      var p1 = project3D(verts[e[0]][0], verts[e[0]][1], verts[e[0]][2], lab4.yaw, lab4.pitch, cx, cy, sc);
      var p2 = project3D(verts[e[1]][0], verts[e[1]][1], verts[e[1]][2], lab4.yaw, lab4.pitch, cx, cy, sc);
      ctx.beginPath(); ctx.moveTo(p1.sx, p1.sy); ctx.lineTo(p2.sx, p2.sy); ctx.stroke();
    });

    // Transition sheet extruded along nuisance z in [-0.85, 0.85], warped by epsNuis
    for (var zi = -4; zi <= 4; zi++) {
      var zv = (zi / 4) * 0.82;
      var warp = lab4.epsNuis * 0.22 * Math.sin(zv * Math.PI);
      ctx.strokeStyle = zi === 0 ? "#0f766e" : "rgba(15, 118, 110, 0.45)";
      ctx.lineWidth = zi === 0 ? 2.6 : 1.3;
      ctx.beginPath();
      for (var ti = 0; ti <= 48; ti++) {
        var ang = (ti / 48) * Math.PI * 2;
        var rx = (0.56 + warp) * Math.cos(ang);
        var ry = (0.42 - warp * 0.6) * Math.sin(ang);
        var pr = project3D(rx, zv, ry, lab4.yaw, lab4.pitch, cx, cy, sc);
        if (ti === 0) ctx.moveTo(pr.sx, pr.sy); else ctx.lineTo(pr.sx, pr.sy);
      }
      ctx.stroke();
    }

    // Directional gradient arrows lying inside active plane
    for (var gi = 0; gi < 8; gi++) {
      var ga = gi * (Math.PI / 4);
      var gx = 0.56 * Math.cos(ga), gz = 0.42 * Math.sin(ga);
      var g0 = project3D(gx, 0, gz, lab4.yaw, lab4.pitch, cx, cy, sc);
      var g1 = project3D(gx * 1.32, 0, gz * 1.32, lab4.yaw, lab4.pitch, cx, cy, sc);
      ctx.strokeStyle = COL.amber; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(g0.sx, g0.sy); ctx.lineTo(g1.sx, g1.sy); ctx.stroke();
      ctx.beginPath(); ctx.arc(g1.sx, g1.sy, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = COL.amber; ctx.fill();
    }

    drawTriad(ctx, lab4.yaw, lab4.pitch, 40, h - 46);

    // Export live projected 3D anchor coordinate for Inspector pins
    var lab4Canvas = byId("lab4-subspace-canvas");
    if (lab4Canvas) {
      var pGradTip = project3D(0.56 * 1.18, 0, 0.42 * 1.18, lab4.yaw, lab4.pitch, cx, cy, sc);
      lab4Canvas.__livePinCoords = [
        { x: clamp(pGradTip.sx / w, 0.08, 0.92), y: clamp(pGradTip.sy / h, 0.08, 0.92) }
      ];
    }

    // Right: Verified E4B high-d nuisance curves (d = 10, 32, 50)
    var nctx = nInfo.ctx, nw = nInfo.w, nh = nInfo.h;
    nctx.fillStyle = COL.bg;
    nctx.fillRect(0, 0, nw, nh);
    var px = 56, py = 34, pw = nw - 82, ph = nh - 78;
    nctx.strokeStyle = COL.grid;
    nctx.strokeRect(px, py, pw, ph);

    var rows = DATA.e4_nuisance_d50 || [];
    var dimSpecs = [
      { d: 10, col: COL.blue, lbl: "d = 10" },
      { d: 32, col: COL.teal, lbl: "d = 32" },
      { d: 50, col: COL.violet, lbl: "d = 50" }
    ];
    dimSpecs.forEach(function (sp, sIdx) {
      var pts = rows.filter(function (r) { return r.d === sp.d; }).sort(function (a, b) { return a.eps_nuis - b.eps_nuis; });
      if (!pts.length) return;
      nctx.strokeStyle = sp.col;
      nctx.lineWidth = lab4.dim === sp.d ? 3.0 : 1.6;
      nctx.beginPath();
      pts.forEach(function (pt, idx) {
        var x = px + (pt.eps_nuis / 0.80) * pw;
        var y = py + (1 - clamp(pt.med_dH / 0.11, 0, 1)) * ph;
        if (idx === 0) nctx.moveTo(x, y); else nctx.lineTo(x, y);
      });
      nctx.stroke();
      pts.forEach(function (pt) {
        var x = px + (pt.eps_nuis / 0.80) * pw;
        var y = py + (1 - clamp(pt.med_dH / 0.11, 0, 1)) * ph;
        nctx.beginPath(); nctx.arc(x, y, lab4.dim === sp.d ? 4.5 : 3.0, 0, Math.PI * 2);
        nctx.fillStyle = sp.col; nctx.fill();
      });
      nctx.fillStyle = sp.col;
      nctx.font = "600 11px " + getComputedStyle(document.body).fontFamily;
      nctx.fillText(sp.lbl, px + 14 + sIdx * 72, py + 20);
    });

    // Highlight vertical cursor at current epsNuis
    var curX = px + (lab4.epsNuis / 0.80) * pw;
    nctx.save();
    nctx.strokeStyle = COL.amber;
    nctx.setLineDash([4, 4]);
    nctx.beginPath(); nctx.moveTo(curX, py); nctx.lineTo(curX, py + ph); nctx.stroke();
    nctx.restore();

    var selRows = rows.filter(function (r) { return r.d === lab4.dim; });
    if (selRows.length) {
      var near = selRows[0];
      selRows.forEach(function (r) {
        if (Math.abs(r.eps_nuis - lab4.epsNuis) < Math.abs(near.eps_nuis - lab4.epsNuis)) near = r;
      });
      setText("lab4-dh-badge", "d = " + lab4.dim + ", \u03b5 = " + near.eps_nuis.toFixed(2) + " \u00b7 error " + near.med_dH.toFixed(3));
    }

    nctx.fillStyle = COL.muted;
    nctx.font = "11px " + getComputedStyle(document.body).fontFamily;
    nctx.textAlign = "center";
    nctx.fillText("Perturbation \u03b5 (0 to 0.80)", px + pw / 2, py + ph + 24);
    nctx.textAlign = "start";
  }

  /* ------------------------------------------------------------------------
     LAB 5: 3D QUANTUM BLOCH SPHERE, BASIS BLINDNESS & FUBINI-STUDY METRIC
     ------------------------------------------------------------------------ */
  var lab5 = {
    lam: 0.0,
    delta: 0.10,
    basis: "fisher",
    yaw: -0.55,
    pitch: 0.34,
    dragging: false,
    lastX: 0,
    lastY: 0
  };

  function initLab5(DATA) {
    var c = byId("lab5-bloch-canvas");
    attachOrbit(c, lab5, 1.3, function () { drawLab5(DATA); });

    var mc = byId("lab5-metric-canvas");
    var scrubbing = false;
    function scrubTo(e) {
      var t = e.touches && e.touches[0] ? e.touches[0] : e;
      var r = mc.getBoundingClientRect();
      var u = clamp((t.clientX - r.left - 54) / Math.max(1, r.width - 78), 0, 1);
      var v = Math.round((-1 + 2 * u) * 50) * 2;
      lab5.lam = v / 100;
      byId("lab5-lambda-slider").value = String(v);
      setText("lab5-lambda-val", lab5.lam.toFixed(2));
      drawLab5(DATA);
    }
    mc.addEventListener("mousedown", function (e) { scrubbing = true; scrubTo(e); });
    window.addEventListener("mousemove", function (e) { if (scrubbing) scrubTo(e); });
    window.addEventListener("mouseup", function () { scrubbing = false; });
    mc.addEventListener("touchstart", function (e) { scrubbing = true; scrubTo(e); }, { passive: true });
    mc.addEventListener("touchmove", function (e) { if (scrubbing) scrubTo(e); }, { passive: true });
    mc.addEventListener("touchend", function () { scrubbing = false; });

    var lSl = byId("lab5-lambda-slider");
    var dSl = byId("lab5-delta-slider");
    lSl.addEventListener("input", function () {
      lab5.lam = parseInt(lSl.value, 10) / 100;
      setText("lab5-lambda-val", lab5.lam.toFixed(2));
      drawLab5(DATA);
    });
    dSl.addEventListener("input", function () {
      lab5.delta = parseInt(dSl.value, 10) / 100;
      setText("lab5-delta-val", lab5.delta.toFixed(2));
      drawLab5(DATA);
    });

    document.querySelectorAll("[data-lab5-basis]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        document.querySelectorAll("[data-lab5-basis]").forEach(function (b) { b.classList.remove("active"); });
        btn.classList.add("active");
        lab5.basis = btn.getAttribute("data-lab5-basis");
        drawLab5(DATA);
      });
    });

    byId("lab5-zero-btn").addEventListener("click", function () {
      lab5.delta = 0.0;
      dSl.value = "0";
      setText("lab5-delta-val", "0.00");
      drawLab5(DATA);
    });
  }

  function drawLab5(DATA) {
    var bInfo = setupCanvas(byId("lab5-bloch-canvas"));
    var mInfo = setupCanvas(byId("lab5-metric-canvas"));
    if (!bInfo || !mInfo) return;

    var ctx = bInfo.ctx, w = bInfo.w, h = bInfo.h;
    ctx.fillStyle = COL.bg;
    ctx.fillRect(0, 0, w, h);

    // 3D Bloch Sphere in top 68%
    var cx = w * 0.48, cy = h * 0.37, rad = Math.min(w, h) * 0.27;
    var sphGrad = ctx.createRadialGradient(cx - rad * 0.3, cy - rad * 0.3, rad * 0.1, cx, cy, rad);
    sphGrad.addColorStop(0, "rgba(2, 132, 199, 0.07)");
    sphGrad.addColorStop(1, "rgba(15, 23, 42, 0.11)");
    ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fillStyle = sphGrad; ctx.fill();
    ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1.3; ctx.stroke();

    // Great circles (equator + meridian)
    [0, 1].forEach(function (mode) {
      ctx.strokeStyle = "rgba(100,116,139,0.45)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (var s = 0; s <= 64; s++) {
        var a = (s / 64) * Math.PI * 2;
        var p = mode === 0
          ? project3D(Math.cos(a), Math.sin(a), 0, lab5.yaw, lab5.pitch, cx, cy, rad)
          : project3D(Math.cos(a), 0, Math.sin(a), lab5.yaw, lab5.pitch, cx, cy, rad);
        if (s === 0) ctx.moveTo(p.sx, p.sy); else ctx.lineTo(p.sx, p.sy);
      }
      ctx.stroke();
    });

    // Ground state Bloch vector of H = lam * sigma_z + delta * sigma_x -> r = (-delta, 0, -lam) / norm
    var norm = Math.hypot(lab5.lam, lab5.delta);
    var rx = norm > 1e-6 ? -lab5.delta / norm : 0;
    var rz = norm > 1e-6 ? -lab5.lam / norm : (lab5.lam >= 0 ? -1 : 1);

    var pO = project3D(0, 0, 0, lab5.yaw, lab5.pitch, cx, cy, rad);
    var pVec = project3D(rx, 0, rz, lab5.yaw, lab5.pitch, cx, cy, rad);
    var pNorth = project3D(0, 0, 1, lab5.yaw, lab5.pitch, cx, cy, rad);
    var pSouth = project3D(0, 0, -1, lab5.yaw, lab5.pitch, cx, cy, rad);
    var pPlus = project3D(1, 0, 0, lab5.yaw, lab5.pitch, cx, cy, rad);
    var pMinus = project3D(-1, 0, 0, lab5.yaw, lab5.pitch, cx, cy, rad);

    ctx.fillStyle = COL.muted;
    ctx.font = "11px " + getComputedStyle(document.body).fontFamily;
    ctx.fillText("|0\u27e9 (+Z)", pNorth.sx + 6, pNorth.sy - 4);
    ctx.fillText("|1\u27e9 (-Z)", pSouth.sx + 6, pSouth.sy + 12);
    ctx.fillStyle = "#0f766e";
    ctx.fillText("|+\u27e9 (+X)", pPlus.sx + 5, pPlus.sy);
    ctx.fillText("|-\u27e9 (-X)", pMinus.sx - 48, pMinus.sy);

    ctx.strokeStyle = COL.amber;
    ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.moveTo(pO.sx, pO.sy); ctx.lineTo(pVec.sx, pVec.sy); ctx.stroke();
    ctx.beginPath(); ctx.arc(pVec.sx, pVec.sy, 6, 0, Math.PI * 2);
    ctx.fillStyle = COL.amber; ctx.fill();
    drawTriad(ctx, lab5.yaw, lab5.pitch, 36, 40);

    // Export live projected 3D Bloch ground-state vector tip for Inspector pins
    var lab5Canvas = byId("lab5-bloch-canvas");
    if (lab5Canvas) {
      lab5Canvas.__livePinCoords = [
        { x: clamp(pVec.sx / w, 0.08, 0.92), y: clamp(pVec.sy / h, 0.08, 0.72) }
      ];
    }

    // Bottom 26%: Live Born outcome probability bars under selected measurement basis
    var pUp = lab5.basis === "zblind" ? 0.5 * (1 + rz) : 0.5 * (1 + rx);
    var pDn = 1 - pUp;
    var by0 = h * 0.74, bwMax = Math.min(w * 0.62, w - 150);
    ctx.fillStyle = COL.text;
    ctx.font = "600 11.5px " + getComputedStyle(document.body).fontFamily;
    var bTitle = lab5.basis === "zblind"
      ? "Fixed Z basis: outcome probabilities"
      : "Adaptive X basis: outcome probabilities";
    ctx.fillText(bTitle, 24, by0);

    var lbl0 = lab5.basis === "zblind" ? "P(0 | Z)" : "P(+ | X)";
    var lbl1 = lab5.basis === "zblind" ? "P(1 | Z)" : "P(- | X)";
    ctx.fillStyle = COL.muted;
    ctx.fillText(lbl0, 24, by0 + 24);
    ctx.fillText(lbl1, 24, by0 + 48);

    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(92, by0 + 12, bwMax, 15);
    ctx.fillRect(92, by0 + 36, bwMax, 15);

    ctx.fillStyle = lab5.basis === "zblind" ? COL.coral : COL.teal;
    ctx.fillRect(92, by0 + 12, bwMax * pUp, 15);
    ctx.fillStyle = lab5.basis === "zblind" ? "#ef4444" : COL.cyan;
    ctx.fillRect(92, by0 + 36, bwMax * pDn, 15);

    ctx.fillStyle = COL.text;
    ctx.fillText((100 * pUp).toFixed(1) + "%", 98 + bwMax, by0 + 24);
    ctx.fillText((100 * pDn).toFixed(1) + "%", 98 + bwMax, by0 + 48);

    setText("lab5-bloch-readout", "Bloch state r = (" + rx.toFixed(2) + ", 0, " + rz.toFixed(2) + ") at \u03bb=" + lab5.lam.toFixed(2) + ", \u0394=" + lab5.delta.toFixed(2));

    // Right Canvas: Stacked Energy Gap (top) + Fubini-Study Metric G_ll (bottom)
    var mctx = mInfo.ctx, mw = mInfo.w, mh = mInfo.h;
    mctx.fillStyle = COL.bg;
    mctx.fillRect(0, 0, mw, mh);

    var mx0 = 54, mwPlot = mw - 78;
    var ty0 = 26, thPlot = mh * 0.36;
    var gy0 = mh * 0.51, ghPlot = mh * 0.37;

    mctx.strokeStyle = COL.grid;
    mctx.strokeRect(mx0, ty0, mwPlot, thPlot);
    mctx.strokeRect(mx0, gy0, mwPlot, ghPlot);

    // Top: Energy eigenvalues E_+/- = +/- sqrt(lam^2 + delta^2)
    var midE = ty0 + thPlot * 0.5;
    [1, -1].forEach(function (sgn) {
      mctx.strokeStyle = sgn > 0 ? COL.cyan : COL.teal;
      mctx.lineWidth = 2.3;
      mctx.beginPath();
      for (var k = 0; k <= 100; k++) {
        var lv = -1 + (k / 100) * 2;
        var ev = sgn * Math.hypot(lv, lab5.delta);
        var x = mx0 + (k / 100) * mwPlot;
        var y = midE - (ev / 1.35) * (thPlot * 0.45);
        if (k === 0) mctx.moveTo(x, y); else mctx.lineTo(x, y);
      }
      mctx.stroke();
    });

    // Bottom: Fubini-Study metric G_ll = delta^2 / (4 (lam^2 + delta^2)^2)
    mctx.strokeStyle = lab5.delta < 0.005 ? COL.coral : COL.amber;
    mctx.lineWidth = 2.4;
    mctx.beginPath();
    for (var k2 = 0; k2 <= 120; k2++) {
      var lv2 = -1 + (k2 / 120) * 2;
      var gval = lab5.delta < 0.005 ? 0 : (lab5.delta * lab5.delta) / (4 * Math.pow(lv2 * lv2 + lab5.delta * lab5.delta, 2));
      var x2 = mx0 + (k2 / 120) * mwPlot;
      var y2 = gy0 + ghPlot - clamp(gval / 28.0, 0, 1) * (ghPlot - 10);
      if (k2 === 0) mctx.moveTo(x2, y2); else mctx.lineTo(x2, y2);
    }
    mctx.stroke();

    // Adaptive Fubini-Study continuation step ticks along bottom
    var curL = -1.0;
    while (curL <= 1.001) {
      var tx = mx0 + ((curL + 1) / 2) * mwPlot;
      mctx.strokeStyle = COL.teal;
      mctx.lineWidth = 1.5;
      mctx.beginPath(); mctx.moveTo(tx, gy0 + ghPlot); mctx.lineTo(tx, gy0 + ghPlot + 8); mctx.stroke();
      var gLoc = lab5.delta < 0.005 ? 0 : (lab5.delta * lab5.delta) / (4 * Math.pow(curL * curL + lab5.delta * lab5.delta, 2));
      var step = Math.min(0.18, 0.22 / Math.sqrt(gLoc + 1.4));
      curL += step;
    }

    // Current lambda vertical cursor
    var cxLam = mx0 + ((lab5.lam + 1) / 2) * mwPlot;
    mctx.save();
    mctx.strokeStyle = "rgba(15,23,42,0.45)";
    mctx.setLineDash([4, 4]);
    mctx.beginPath(); mctx.moveTo(cxLam, ty0); mctx.lineTo(cxLam, gy0 + ghPlot); mctx.stroke();
    mctx.restore();

    mctx.fillStyle = COL.text;
    mctx.font = "11px " + getComputedStyle(document.body).fontFamily;
    mctx.fillText("Bands E\u00b1(\u03bb), gap 2\u0394 = " + (2 * lab5.delta).toFixed(2), mx0 + 8, ty0 + 16);
    mctx.fillText("Metric G\u03bb\u03bb(\u03bb) with step ticks", mx0 + 8, gy0 + 16);

    if (lab5.delta < 0.005) {
      setText("lab5-trap-badge", "Exact crossing (\u0394 = 0): metric is 0 for \u03bb \u2260 0 and undefined at \u03bb = 0");
    } else {
      setText("lab5-trap-badge", "Avoided crossing: gap open (2\u0394 = " + (2 * lab5.delta).toFixed(2) + "), no false alarm");
    }
  }

  /* ------------------------------------------------------------------------
     LAB 6: 3D QWZ TOPOLOGICAL PLANES & 156-QUBIT IBM HERON HARDWARE EXPLORER
     ------------------------------------------------------------------------ */
  var lab6 = {
    yaw: -0.92,
    pitch: 0.34,
    dragging: false,
    lastX: 0,
    lastY: 0,
    tySlice: 1.00,
    qpu: "ibm_kingston",
    exp: "cluster",
    cloud: "alg1"
  };

  function initLab6(DATA) {
    var c = byId("lab6-qwz-canvas");
    attachOrbit(c, lab6, 1.25, function () { drawLab6(DATA); });

    var tySl = byId("lab6-ty-slider");
    tySl.addEventListener("input", function () {
      lab6.tySlice = parseInt(tySl.value, 10) / 100;
      setText("lab6-ty-val", lab6.tySlice.toFixed(2));
      drawLab6(DATA);
    });

    document.querySelectorAll("[data-lab6-cloud]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        document.querySelectorAll("[data-lab6-cloud]").forEach(function (b) { b.classList.remove("active"); });
        btn.classList.add("active");
        lab6.cloud = btn.getAttribute("data-lab6-cloud");
        drawLab6(DATA);
      });
    });

    document.querySelectorAll("[data-lab6-qpu]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        document.querySelectorAll("[data-lab6-qpu]").forEach(function (b) { b.classList.remove("active"); });
        btn.classList.add("active");
        lab6.qpu = btn.getAttribute("data-lab6-qpu");
        drawLab6(DATA);
      });
    });

    document.querySelectorAll("[data-lab6-exp]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        document.querySelectorAll("[data-lab6-exp]").forEach(function (b) { b.classList.remove("active"); });
        btn.classList.add("active");
        lab6.exp = btn.getAttribute("data-lab6-exp");
        drawLab6(DATA);
      });
    });

    // Populate verified hardware ledger table safely with createElement
    var tbody = byId("hw-ledger-tbody");
    if (tbody && DATA.hardware_jobs) {
      tbody.replaceChildren();
      DATA.hardware_jobs.forEach(function (row) {
        var tr = document.createElement("tr");
        [row.experiment, row.job_id, row.qubits, String(row.circuits), row.shots.toLocaleString(), row.outcome].forEach(function (val, idx) {
          var td = document.createElement("td");
          if (idx === 1) td.className = "hw-job-code";
          td.textContent = val;
          tr.appendChild(td);
        });
        tbody.appendChild(tr);
      });
    }
  }

  function drawLab6(DATA) {
    var qInfo = setupCanvas(byId("lab6-qwz-canvas"));
    var hInfo = setupCanvas(byId("lab6-heron-canvas"));
    if (!qInfo || !hInfo) return;

    // 1. Left: 3D QWZ gap-closing planes m = +/- tx +/- ty + 2D Chern slice inset
    var ctx = qInfo.ctx, w = qInfo.w, h = qInfo.h;
    ctx.fillStyle = COL.bg;
    ctx.fillRect(0, 0, w, h);

    var cx = w * 0.37, cy = h * 0.53, sc = Math.min(w, h) * 0.25;
    function norm3(tx, ty, m) {
      return {
        x: (tx - 0.85) / 0.55,
        y: (ty - 0.85) / 0.55,
        z: m / 2.7
      };
    }

    var signs = [[-1, -1, COL.teal], [-1, 1, COL.blue], [1, -1, COL.cyan], [1, 1, COL.violet]];
    signs.forEach(function (sg) {
      var corners = [[0.35, 0.35], [1.35, 0.35], [1.35, 1.35], [0.35, 1.35]];
      ctx.beginPath();
      corners.forEach(function (c, i) {
        var mv = sg[0] * c[0] + sg[1] * c[1];
        var n = norm3(c[0], c[1], mv);
        var p = project3D(n.x, n.y, n.z, lab6.yaw, lab6.pitch, cx, cy, sc);
        if (i === 0) ctx.moveTo(p.sx, p.sy); else ctx.lineTo(p.sx, p.sy);
      });
      ctx.closePath();
      ctx.fillStyle = "rgba(20, 184, 166, 0.14)";
      ctx.fill();
      ctx.strokeStyle = sg[2];
      ctx.lineWidth = 1.2;
      ctx.stroke();
    });

    // Crossings in (m, tx, ty): Algorithm 1 or the static point-cloud baseline
    var usePcc = lab6.cloud === "pcc" && DATA.qwz_3d_pcc && DATA.qwz_3d_pcc.points;
    var pts3 = usePcc ? DATA.qwz_3d_pcc.points : DATA.qwz_3d.points;
    if (usePcc) {
      var pe = DATA.qwz_3d.metrics ? DATA.qwz_3d.metrics.pcc_plane_err : 0.0540;
      setText("lab6-cloud-tag", "Static point cloud");
      setText("lab6-cloud-foot", pts3.length + " static-cloud points, median plane error " + pe.toFixed(4));
    } else {
      var ae = DATA.qwz_3d.metrics ? DATA.qwz_3d.metrics.alg1_plane_err : 0.0134;
      setText("lab6-cloud-tag", "Frontier crossings");
      setText("lab6-cloud-foot", pts3.length + " Frontier crossings, median plane error " + ae.toFixed(4));
    }
    for (var i = 0; i < pts3.length; i++) {
      var mVal = pts3[i][0], txVal = pts3[i][1], tyVal = pts3[i][2];
      var nearSlice = Math.abs(tyVal - lab6.tySlice) < 0.12;
      var npt = norm3(txVal, tyVal, mVal);
      var pr = project3D(npt.x, npt.y, npt.z, lab6.yaw, lab6.pitch, cx, cy, sc);
      ctx.beginPath();
      ctx.arc(pr.sx, pr.sy, nearSlice ? 3.2 : 1.9, 0, Math.PI * 2);
      ctx.fillStyle = nearSlice ? COL.amber : "#0f766e";
      ctx.fill();
    }

    drawTriad(ctx, lab6.yaw, lab6.pitch, 40, h - 46);

    // Export live projected 3D QWZ gap-closing plane anchor for Inspector pins
    var lab6Canvas = byId("lab6-qwz-canvas");
    if (lab6Canvas) {
      var nAnchor = norm3(0.95, lab6.tySlice, 0.95 - lab6.tySlice);
      var pAnchor = project3D(nAnchor.x, nAnchor.y, nAnchor.z, lab6.yaw, lab6.pitch, cx, cy, sc);
      lab6Canvas.__livePinCoords = [
        { x: clamp(pAnchor.sx / w, 0.08, 0.62), y: clamp(pAnchor.sy / h, 0.10, 0.90) }
      ];
    }

    // Right inset on Left Canvas: Live 2D (m, tx) Chern phase slice at ty = lab6.tySlice
    var ix0 = w * 0.67, iy0 = 34, iw = w * 0.29, ih = h - 72;
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(ix0, iy0, iw, ih);
    var ty = lab6.tySlice;
    for (var py = 0; py < 44; py++) {
      var txS = 0.35 + (1 - py / 43) * 1.0;
      for (var px = 0; px < 44; px++) {
        var mS = -2.7 + (px / 43) * 5.4;
        var C = 0;
        if (mS > -(txS + ty) && mS < -Math.abs(txS - ty)) C = 1;
        else if (mS > Math.abs(txS - ty) && mS < (txS + ty)) C = -1;
        if (C !== 0) {
          ctx.fillStyle = C === 1 ? "rgba(220, 38, 38, 0.28)" : "rgba(2, 132, 199, 0.28)";
          ctx.fillRect(ix0 + (px / 44) * iw, iy0 + (py / 44) * ih, iw / 42, ih / 42);
        }
      }
    }
    ctx.strokeStyle = COL.amber;
    ctx.strokeRect(ix0, iy0, iw, ih);
    ctx.fillStyle = COL.text;
    ctx.font = "600 11px " + getComputedStyle(document.body).fontFamily;
    ctx.fillText("Slice ty = " + ty.toFixed(2), ix0 + 2, iy0 - 8);
    ctx.fillStyle = "#991b1b"; ctx.fillText("C=+1", ix0 + 10, iy0 + ih * 0.45);
    ctx.fillStyle = "#075985"; ctx.fillText("C=-1", ix0 + iw - 38, iy0 + ih * 0.45);
    ctx.fillStyle = COL.muted; ctx.fillText("C=0", ix0 + iw * 0.40, iy0 + ih - 12);

    // 2. Right Canvas: Live 156-Qubit IBM Heron Processor Chain & Verified Circuit Data
    var hctx = hInfo.ctx, hw = hInfo.w, hh = hInfo.h;
    hctx.fillStyle = COL.bg;
    hctx.fillRect(0, 0, hw, hh);

    var suite = DATA.heron_suites[lab6.qpu];
    setText("lab6-job-tag", "Job: " + suite.job_id.slice(0, 12) + "...");
    setText("lab6-chain-lbl", "Zero-SWAP physical " + suite.backend + " chain: qubits [" + suite.layout6.join(" - ") + "]");

    // Top 26%: Stylized 156-Qubit Heron heavy-hex chip strip highlighting active zero-SWAP chain
    var chipY = 18, chipH = 74;
    hctx.fillStyle = "#f8fafc";
    hctx.strokeStyle = "#cbd5e1";
    hctx.fillRect(20, chipY, hw - 40, chipH);
    hctx.strokeRect(20, chipY, hw - 40, chipH);

    hctx.fillStyle = COL.muted;
    hctx.font = "600 11px " + getComputedStyle(document.body).fontFamily;
    hctx.fillText("IBM Heron r2, active qubit chain", 32, chipY + 18);

    var nActive = lab6.exp === "cluster" ? 6 : (lab6.exp === "berry" ? 5 : (lab6.exp === "grover" ? 4 : 1));
    for (var q = 0; q < 6; q++) {
      var qx = 58 + q * ((hw - 130) / 5);
      var qy = chipY + 48;
      if (q < 5) {
        hctx.strokeStyle = q < nActive - 1 ? COL.utOrange : "#cbd5e1";
        hctx.lineWidth = q < nActive - 1 ? 3.2 : 1.4;
        hctx.beginPath(); hctx.moveTo(qx, qy); hctx.lineTo(qx + (hw - 130) / 5, qy); hctx.stroke();
      }
      hctx.beginPath(); hctx.arc(qx, qy, 13, 0, Math.PI * 2);
      hctx.fillStyle = q < nActive ? "#e6f6f3" : "#f1f5f9";
      hctx.fill();
      hctx.strokeStyle = q < nActive ? COL.teal : "#94a3b8";
      hctx.lineWidth = 2;
      hctx.stroke();
      hctx.fillStyle = q < nActive ? "#0f766e" : "#475569";
      hctx.font = "700 10.5px " + getComputedStyle(document.body).fontFamily;
      hctx.fillText("q" + suite.layout6[q], qx - 10, qy + 4);
    }

    // Bottom 68%: Plot actual verified hardware bars for the chosen experiment
    var py0 = 132, phPlot = hh - 176, px0 = 48, pwPlot = hw - 76;
    hctx.strokeStyle = COL.grid;
    hctx.strokeRect(px0, py0, pwPlot, phPlot);

    if (lab6.exp === "cluster") {
      setText("lab6-hw-title", "IBM Heron 156-Qubit Chip: 6-Qubit Stabilizers vs. Blind Local Readings");
      var rowsC = suite.cluster_6q;
      rowsC.forEach(function (r, idx) {
        var gx = px0 + 16 + idx * ((pwPlot - 24) / rowsC.length);
        var bwB = 14;
        var vStab = clamp((r.mit_mK + 0.2) / 1.25, 0, 1);
        var vZ = clamp((r.mit_z_blind + 0.2) / 1.25, 0, 1);
        hctx.fillStyle = COL.teal;
        hctx.fillRect(gx, py0 + phPlot - vStab * (phPlot - 26), bwB, vStab * (phPlot - 26));
        hctx.fillStyle = COL.coral;
        hctx.fillRect(gx + bwB + 4, py0 + phPlot - vZ * (phPlot - 26), bwB, vZ * (phPlot - 26));
        hctx.fillStyle = COL.muted;
        hctx.font = "10px " + getComputedStyle(document.body).fontFamily;
      });
      var slotC = (pwPlot - 24) / rowsC.length;
      var ABBR = { "Paramagnet-X": "Para-X", "Near-Boundary": "Near" };
      var runs = [];
      rowsC.forEach(function (r, idx) {
        var nm = r.phase.replace("Cluster-", "");
        if (runs.length && runs[runs.length - 1].nm === nm) runs[runs.length - 1].n++;
        else runs.push({ nm: nm, i: idx, n: 1 });
      });
      hctx.fillStyle = COL.muted;
      hctx.font = "10px " + getComputedStyle(document.body).fontFamily;
      hctx.textAlign = "center";
      runs.forEach(function (rn) {
        var label = hw < 420 ? (ABBR[rn.nm] || rn.nm) : rn.nm;
        hctx.fillText(label, px0 + 32 + (rn.i + (rn.n - 1) / 2) * slotC, py0 + phPlot + 15);
      });
      hctx.textAlign = "start";
      heronLegend(hctx, px0, py0, [[COL.teal, "Mitigated stabilizer mK (100% phase ID)"], [COL.coral, "Local-Z magnetization (\u2264 0.056, blind)"]]);
    } else if (lab6.exp === "berry") {
      setText("lab6-hw-title", "IBM Heron 156-Qubit Chip: 5-Qubit Topological Phase Loops (4 of 4 Certified)");
      var rowsB = suite.berry_5q;
      rowsB.forEach(function (r, idx) {
        var gx = px0 + 26 + idx * ((pwPlot - 40) / rowsB.length);
        var bwB = 22;
        var hEx = Math.min(1, Math.abs(r.exact_rad) / 0.45) * (phPlot - 36);
        var hMit = Math.min(1, Math.abs(r.mit_rad) / 0.45) * (phPlot - 36);
        hctx.fillStyle = COL.cyan;
        hctx.fillRect(gx, py0 + phPlot - hEx, bwB, hEx);
        hctx.fillStyle = COL.emerald;
        hctx.fillRect(gx + bwB + 5, py0 + phPlot - hMit, bwB, hMit);
        hctx.fillStyle = COL.text;
        hctx.font = "10px " + getComputedStyle(document.body).fontFamily;
        hctx.fillText("err " + r.err_rad.toFixed(3), gx, py0 + phPlot - Math.max(hEx, hMit) - 6);
        hctx.fillStyle = COL.muted;
        hctx.textAlign = "center";
        hctx.fillText("m=" + r.m, gx + bwB + 2, py0 + phPlot + 14);
        hctx.fillText("(C=" + r.chern + ")", gx + bwB + 2, py0 + phPlot + 26);
        hctx.textAlign = "start";
      });
      heronLegend(hctx, px0, py0, [[COL.cyan, "Exact |arg Tr(P0 P1 P2 P3)| (rad)"], [COL.emerald, "Heron hardware phase (4/4 certified)"]]);
    } else if (lab6.exp === "iqae") {
      setText("lab6-hw-title", "IBM Heron 156-Qubit Chip: Coherent Signal Amplification (k = 0 to 4)");
      var rowsI = suite.iqae_1q;
      rowsI.forEach(function (r, idx) {
        var gx = px0 + 22 + idx * ((pwPlot - 36) / rowsI.length);
        var bwB = 18;
        var hId = r.ideal * (phPlot - 34);
        var hMit = r.mit * (phPlot - 34);
        hctx.fillStyle = COL.cyan;
        hctx.fillRect(gx, py0 + phPlot - hId, bwB, hId);
        hctx.fillStyle = COL.amber;
        hctx.fillRect(gx + bwB + 4, py0 + phPlot - hMit, bwB, hMit);
        hctx.fillStyle = COL.muted;
        hctx.font = "10.5px " + getComputedStyle(document.body).fontFamily;
        hctx.fillText("k = " + r.k, gx + 4, py0 + phPlot + 15);
      });
      heronLegend(hctx, px0, py0, [[COL.cyan, "Exact sin\u00b2((2k+1)\u03c6)"], [COL.amber, "Readout-mitigated Heron P(1)"]]);
    } else {
      setText("lab6-hw-title", "IBM Heron 156-Qubit Chip: 4-Qubit Coherent Crossing-Edge Boost");
      var rowsG = suite.grover_4q;
      rowsG.forEach(function (r, idx) {
        var gx = px0 + 44 + idx * ((pwPlot - 72) / rowsG.length);
        var bwB = 26;
        var hId = r.ideal * (phPlot - 34);
        var hMit = r.mit * (phPlot - 34);
        hctx.fillStyle = COL.cyan;
        hctx.fillRect(gx, py0 + phPlot - hId, bwB, hId);
        hctx.fillStyle = COL.teal;
        hctx.fillRect(gx + bwB + 6, py0 + phPlot - hMit, bwB, hMit);
        hctx.fillStyle = COL.text;
        hctx.font = "10.5px " + getComputedStyle(document.body).fontFamily;
        hctx.fillText(r.mit.toFixed(3), gx + bwB + 4, py0 + phPlot - hMit - 6);
        hctx.fillStyle = COL.muted;
        hctx.textAlign = "center";
        hctx.fillText("k = " + r.k, gx + bwB + 3, py0 + phPlot + 15);
        hctx.textAlign = "start";
      });
      heronLegend(hctx, px0, py0, [[COL.cyan, "Ideal marked-edge probability"], [COL.teal, "Mitigated Heron hardware (2.47\u00d7 at k = 1)"]]);
    }
  }

  /* ------------------------------------------------------------------------
     PUBLICATION FIGURE GALLERY & NATIVE LIGHTBOX MODAL
     ------------------------------------------------------------------------ */
  var GALLERY_ITEMS = [
    {
      group: "main", tag: "Main Figure 1",
      title: "From rare-regime search to manifold continuation",
      desc: "The three stages of QC PRISM side by side: finding one verified seed in Search, isolating box witnesses in Atlas, and linking co-oriented charts with explicit open fronts in Frontier.",
      src: "./images/figures/fig_intro_trilogy_ladder.png"
    },
    {
      group: "main", tag: "Main Figure 2",
      title: "Driven FitzHugh-Nagumo regimes, orbits, and co-oriented walls",
      desc: "The five-regime parameter plane paired with four integrated state-space orbits, a close-up of a narrow quasiperiodic ribbon, and how signed crossing chords stop proximity graphs from bridging across thin gaps.",
      src: "./images/figures/fig_intro_dual_and_cooriented.png"
    },
    {
      group: "main", tag: "Main Figure 3",
      title: "Bautin basins and three-level quantum crossings",
      desc: "The Hopf-Bautin bistable wedge with rest-basin contours and phase portraits, next to an exact crossing and an avoided crossing in a three-level system.",
      src: "./images/figures/physical_loci.png"
    },
    {
      group: "main", tag: "Main Figure 4",
      title: "The four stages of Classical Frontier",
      desc: "Global edge discovery, bracket contraction by bisection, one predictor-corrector step, and co-oriented chart assembly with an open front.",
      src: "./images/figures/classical_geometry.png"
    },
    {
      group: "main", tag: "Main Figure 5",
      title: "Quantum metric near avoided and exact crossings",
      desc: "The Fubini-Study arclength metric g(s, s) = 1 / (4 r\u00b2), the quadratic infidelity it predicts, and why a metric peak alone does not certify a transition.",
      src: "./images/figures/quantum_geometry.png"
    },
    {
      group: "main", tag: "Main Figure 6",
      title: "Planar benchmarks and cross-gap links",
      desc: "Across 1,792 runs on eight geometries, Algorithm 1 gives 3.5 to 3.8 times lower Hausdorff error at B = 512 and no incorrect cross-gap links at B = 2048.",
      src: "./images/figures/fig_c1_planar_benchmarks.png"
    },
    {
      group: "main", tag: "Main Figure 7",
      title: "Classical ODE collars and preturbulent reclassification",
      desc: "Bautin basin-probability scaling, the Brusselator Hopf collar shrinking with the integration horizon, and Lorenz-63 reclassifications at longer horizons.",
      src: "./images/figures/fig_c2_classical_odes.png"
    },
    {
      group: "main", tag: "Main Figure 8",
      title: "Active subspaces in rotated high-dimensional domains",
      desc: "At d = 10 the median projected Hausdorff distance is 0.0100 with the gradient-covariance projection and 0.2471 for full-dimensional Sobol (24.7x tighter); boundary precision stays 1.000 at d = 10 and 0.999 at d = 32.",
      src: "./images/figures/fig_c4_3d_and_highd.png"
    },
    {
      group: "main", tag: "Main Figure 9",
      title: "Crossing localization and metric-regulated steps",
      desc: "Iterative amplitude estimation attains 100% tolerance coverage across all targets with 34 times fewer preparations at \u03b5 = 0.0025 (log-log slope -1.044 vs. -1.990), and metric-regulated stepping keeps minimum overlap at 0.936 against 0.694 at \u0394 = 0.02.",
      src: "./images/figures/fig_q1_bloch_qgt_iqae.png"
    },
    {
      group: "main", tag: "Main Figure 10",
      title: "Four-qubit coherent edge search and break-even map",
      desc: "Grover amplification of a marked edge under the Heron noise model, and the modeled cost ratio of coherent search to classical screening.",
      src: "./images/figures/fig_d2_alg2_discovery_breakeven.png"
    },
    {
      group: "main", tag: "Main Figure 11",
      title: "Measurements on IBM Heron processors",
      desc: "Six-qubit Cluster-Ising stabilizers, one-qubit IQAE, five-qubit Berry plaquettes (8 of 8 certified), and four-qubit Grover edge search.",
      src: "./images/figures/fig_p6_heron_hardware_wave2.png"
    },
    {
      group: "main", tag: "Main Figure 12",
      title: "Algorithm 1 ablations and Algorithm 4 transfer",
      desc: "Removing tangent continuation raises mean Hausdorff error 2.9 times (0.029 to 0.084); across 768 multifidelity episodes, strict frozen zero-shot LOSO beats Sobol overall while warm-prior online MAP adaptation recovers Kerr shift and leads component recall (0.371).",
      src: "./images/figures/fig_h1_alg1_ablations_alg4_loso.png"
    },
    {
      group: "supp", tag: "Supp. Figure SM1",
      title: "Lorenz preturbulence, antiparallel necks, and double-beak tangency",
      desc: "Preturbulent Lorenz trajectories that decay after long transients versus sustained chaos, paired with antiparallel dumbbell necks and higher-order double-beak tangencies left honestly open.",
      src: "./images/figures/fig_s_lorenz_and_antiparallel.png"
    },
    {
      group: "supp", tag: "Supp. Figure SM2",
      title: "Two benchmark geometries behind the difficulty analysis",
      desc: "A rare component covering 0.64% of the domain, and two boundaries separated by a gap of width 0.05 with opposite crossing directions.",
      src: "./images/figures/discovery_difficulty.png"
    },
    {
      group: "supp", tag: "Supp. Figure SM3",
      title: "Why reconstruction gets harder: rarity, gap width, resolution",
      desc: "Analytical scalings for component discovery, the offset-homology tolerance, the Bautin collar, and Hopf-collar decay.",
      src: "./images/figures/fig_reconstruction_difficulty.png"
    },
    {
      group: "supp", tag: "Supp. Figure SM12",
      title: "Two-radii offset homology and co-oriented Rips separation",
      desc: "Offset balls at r = 0.14 and r + 2\u03b4 = 0.42 recover exact loop homology via the inclusion map (Proposition 7.10), while co-oriented Rips keeps both circles of a thin annulus separate where ordinary Rips merges them.",
      src: "./images/figures/fig_s_offset_two_radii.png"
    },
    {
      group: "supp", tag: "Supp. Figure SM13",
      title: "Topological warm-start obstruction on a rank-one Chern band",
      desc: "Exact Qi-Wu-Zhang (m = -1, C = +1) occupied weights for seeds |0\u27e9 and |1\u27e9, showing the exact zero at (0, 0) and how switching charts inside the overlap collar keeps overlap at or above 1/2 everywhere (Proposition 7.9).",
      src: "./images/figures/fig_s_chern_seed_obstruction.png"
    },
    {
      group: "supp", tag: "Supp. Figure SM14",
      title: "Co-oriented vs. proximity persistent homology across narrow gaps",
      desc: "Across 360 concentric-circle clouds, co-oriented Rips recovers (\u03b2\u2080, \u03b2\u2081) = (2, 2) on all 96 narrow-gap clouds (g \u2264 0.08) where ordinary Alpha and Vietoris-Rips merge the two loops.",
      src: "./images/figures/fig_topology_filtrations.png"
    },
    {
      group: "supp", tag: "Supp. Figure SM15",
      title: "Active, 6-qubit Cluster-Ising, and Lorenz-63 persistent homology (672 runs)",
      desc: "Active co-oriented filtrations with 90.5% lossless flag edge collapse (71.9% exact recovery), physical 6-qubit Cluster-Ising SPT loops (100% exact recovery vs. 0% fixed-Z), persistent Hodge Laplacian spectra, and exact F\u2082 Lorenz-63 zigzag persistence.",
      src: "./images/figures/fig_quantum_classical_persistent_homology.png"
    },
    {
      group: "supp", tag: "Supp. Figure SM16",
      title: "Coupled Hamiltonian mode collision and physics-informed edge discovery",
      desc: "Complex-quartet instability strip |u| < 2c, resonance-guided edge mixtures with uniform floor \u03b7 = 0.25 (+4.9x hit rate at c = 0.002), and finite-horizon modal amplification scaling.",
      src: "./images/figures/fig_phase_space_instability.png"
    },
    {
      group: "supp", tag: "Supp. Figure SM17",
      title: "Forced Duffing variational trajectory response and 576 closed-loop runs",
      desc: "Finite-time trajectory response metric G_T(x) cutting single-step Duffing overshoots from 55/128 to 5/128, and 576 closed-loop boundary continuation runs reducing overshoot rate by 44.6% and raising rebracketing by 20.6%.",
      src: "./images/figures/fig_phase_space_response.png"
    },
    {
      group: "supp", tag: "Supp. Figure SM18",
      title: "Two-dimensional Gray-Scott pattern map",
      desc: "Pattern morphologies over feed and kill rates, convergence checks, and multifidelity acquisition at equal cost.",
      src: "./images/figures/fig_c3_gray_scott_pde.png"
    },
    {
      group: "supp", tag: "Supp. Figure SM21",
      title: "Driven-dissipative Kerr resonator",
      desc: "Low-photon and high-photon branches of the bistable resonator, and the Liouvillian gap that sets metastable lifetimes.",
      src: "./images/figures/fig_d1_driven_dissipative_kerr.png"
    },
    {
      group: "supp", tag: "Supp. Figure SM23",
      title: "Five physical transition classes and their localization primitives",
      desc: "Transverse signed scores, multi-regime junctions, multistable basin contours, nonseparating spectral touches, and topological Chern jumps paired directly with the localization rule each geometry requires.",
      src: "./images/figures/fig_five_transition_classes.png"
    },
    {
      group: "supp", tag: "Supp. Figure SM24",
      title: "Driven FitzHugh-Nagumo transition network",
      desc: "Algorithm 1 crossings in query order, narrow Arnold tongues, open fronts, and four integrated phase portraits.",
      src: "./images/figures/fig_s_driven_fhn_network.png"
    },
    {
      group: "supp", tag: "Supp. Figure SM25",
      title: "Qi-Wu-Zhang gap-closing planes in three parameters",
      desc: "431 crossings evaluated via FHS Chern plaquettes with median plane distance 0.0134 against 0.0540 for static point-cloud continuation (4.0x tighter), and 9 of 9 exact lattice Chern checks.",
      src: "./images/figures/fig_s_qwz_3d_surfaces.png"
    },
    {
      group: "supp", tag: "Supp. Figure SM26",
      title: "Edge scoring, splitting, Fisher selection, and metric controls",
      desc: "Sheppard's orthant identity for correlated edge scores, multi-regime splitting, Fisher sign accuracy, and the energy gap stacked against the metric.",
      src: "./images/figures/fig_s_edge_risk_and_controls.png"
    },
    {
      group: "supp", tag: "Supp. Figure SM27",
      title: "Narrow-gap ladder, d up to 50 perturbation, open fronts",
      desc: "Incorrect links across shrinking gaps, rank-one orthogonal perturbations up to d = 50, the static point-cloud comparison, and the decay of open fronts.",
      src: "./images/figures/fig_s_complexity_ladder_and_baselines.png"
    },
    {
      group: "concepts", tag: "Concept 1",
      title: "Bistability and basin probabilities",
      desc: "Inside a multistable region, an unstable inner cycle separates initial states that relax to rest from those drawn to an outer oscillation, turning the boundary into a smooth basin-probability contour.",
      src: "./images/concepts/01_bistability_basin_probabilities.jpg"
    },
    {
      group: "concepts", tag: "Concept 2",
      title: "Co-oriented crossing chords across thin gaps",
      desc: "Opposite walls of a narrow corridor carry antiparallel crossing normals (u\u1d62 \u00b7 u\u2c7c < 0). Requiring aligned chords before linking points keeps both sheets separate for local PCA and chart assembly.",
      src: "./images/concepts/02_cooriented_crossing_chords.jpg"
    },
    {
      group: "concepts", tag: "Concept 3",
      title: "Predictor-corrector chart continuation",
      desc: "From a localized crossing, Algorithm 1 steps along the estimated tangent plane, places a short transverse bracket across the sheet, bisects to the next crossing, and extends overlapping charts up to open fronts.",
      src: "./images/concepts/03_predictor_corrector_continuation.jpg"
    },
    {
      group: "concepts", tag: "Concept 4",
      title: "Active subspaces in high-dimensional parameter spaces",
      desc: "When transition sensitivity varies strongly along only a few linear combinations of parameters, leading eigenvectors of the gradient covariance isolate that active subspace so continuation runs in reduced coordinates.",
      src: "./images/concepts/04_active_subspaces.jpg"
    },
    {
      group: "concepts", tag: "Concept 5",
      title: "Local manifold charts, adjacency graphs, and the nerve",
      desc: "Each chart triangulates projected crossings and lifts them back to the manifold. Where three charts share a triple overlap, the pairwise adjacency graph shows an empty triangle (\u03b2\u2081 = 1) whereas the nerve fills a 2-simplex (\u03b2\u2081 = 0).",
      src: "./images/concepts/05_local_charts_and_nerve.jpg"
    },
    {
      group: "concepts", tag: "Concept 6",
      title: "Persistent homology from two offset radii",
      desc: "Under positive geometric reach, counting only homology classes that survive from radius r to r + 2\u03b4 removes short sampling noise bars and recovers the exact Betti numbers of the true manifold.",
      src: "./images/concepts/06_two_radii_offset_homology.jpg"
    },
    {
      group: "concepts", tag: "Concept 7",
      title: "Adaptive quantum measurement basis selection",
      desc: "Orthogonal quantum states such as |+\u27e9 and |\u2212\u27e9 look identical in the Z basis yet separate completely in X. Normal-projected classical Fisher information picks the basis with the highest sensitivity per shot across the boundary.",
      src: "./images/concepts/07_adaptive_quantum_measurement.jpg"
    },
    {
      group: "concepts", tag: "Concept 8",
      title: "Fubini-Study geometry regulates continuation steps",
      desc: "Scaling a Hamiltonian radially leaves its eigenstates unchanged, whereas rotating its direction turns the state on the Bloch sphere. Algorithm 3 shrinks step length where the measured Fubini-Study metric is large.",
      src: "./images/concepts/08_fubini_study_metric.jpg"
    },
    {
      group: "concepts", tag: "Concept 9",
      title: "Why quantum geometry is not a gap detector",
      desc: "At an avoided crossing the energy gap stays strictly open while the quantum metric peaks sharply; at an exact crossing the gap vanishes while the metric stays zero away from the degeneracy. Metric controls stride while observables test gap closure.",
      src: "./images/concepts/09_metric_versus_gap.jpg"
    },
    {
      group: "concepts", tag: "Concept 10",
      title: "Global Hausdorff accuracy and the PCA bandwidth balance",
      desc: "Triangulation error balances three geometric terms: vertex bracket uncertainty e, sample fill distance, and quadratic curvature sag. Local tangent error similarly trades curvature bias against bracket noise at h \u2248 \u221a(e/K).",
      src: "./images/concepts/10_global_hausdorff_accuracy.jpg"
    }
  ];

  function initGalleryAndBib() {
    var grid = byId("figure-gallery-grid");
    var dlg = byId("fig-lightbox");
    var current = { group: "all", index: 0 };

    function visibleItems() {
      return GALLERY_ITEMS.filter(function (it) { return current.group === "all" || it.group === current.group; });
    }

    function showInViewer(i) {
      var list = visibleItems();
      if (!list.length) return;
      current.index = (i + list.length) % list.length;
      var item = list[current.index];
      setText("lightbox-title", item.tag + " \u00b7 " + item.title);
      setText("lightbox-caption", item.desc);
      var lImg = byId("lightbox-img");
      if (lImg) { lImg.src = item.src; lImg.alt = item.title; }
    }

    function renderGrid() {
      if (!grid) return;
      grid.replaceChildren();
      visibleItems().forEach(function (item, i) {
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
          showInViewer(i);
          if (dlg && typeof dlg.showModal === "function") dlg.showModal();
        });
        grid.appendChild(card);
      });
    }
    renderGrid();

    document.querySelectorAll("[data-gallery-group]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        document.querySelectorAll("[data-gallery-group]").forEach(function (b) { b.classList.remove("active"); });
        btn.classList.add("active");
        current.group = btn.getAttribute("data-gallery-group");
        renderGrid();
      });
    });

    var closeBtn = byId("lightbox-close");
    if (closeBtn && dlg) {
      closeBtn.addEventListener("click", function () { dlg.close(); });
      dlg.addEventListener("click", function (e) {
        if (e.target === dlg) dlg.close();
      });
    }
    var prevBtn = byId("lightbox-prev");
    var nextBtn = byId("lightbox-next");
    if (prevBtn) prevBtn.addEventListener("click", function () { showInViewer(current.index - 1); });
    if (nextBtn) nextBtn.addEventListener("click", function () { showInViewer(current.index + 1); });
    if (dlg) {
      dlg.addEventListener("keydown", function (e) {
        if (e.key === "ArrowLeft") { e.preventDefault(); showInViewer(current.index - 1); }
        if (e.key === "ArrowRight") { e.preventDefault(); showInViewer(current.index + 1); }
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

  /* Highlight the chapter link whose section is currently in view. */
  function initScrollSpy() {
    if (!("IntersectionObserver" in window)) return;
    var parentOf = { trilogy: "spaces", anatomy: "prior", lab5: "quantum", lab6: "quantum", citation: "gallery" };
    var links = {};
    document.querySelectorAll(".rail-link").forEach(function (a) {
      links[(a.getAttribute("href") || "").replace("#", "")] = a;
    });
    function activate(id) {
      var key = parentOf[id] || id;
      if (!links[key]) return;
      Object.keys(links).forEach(function (k) { links[k].classList.remove("active"); });
      links[key].classList.add("active");
    }
    var ids = ["overview", "spaces", "trilogy", "modes", "prior", "anatomy", "highd", "quantum", "lab5", "lab6", "topology", "gallery", "citation"];
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) activate(en.target.id); });
    }, { rootMargin: "-30% 0px -60% 0px" });
    ids.forEach(function (id) {
      var el = byId(id);
      if (el) obs.observe(el);
    });
  }

  /* ------------------------------------------------------------------------
     MAIN BOOTSTRAP & 60-FPS ANIMATION LOOP
     ------------------------------------------------------------------------ */
  function startApp(DATA) {
    if (DATA.meta) {
      setText("stat-heron", DATA.meta.total_heron_circuits + " quantum circuits");
    }

    initHeroStage();
    initLab1(DATA);
    initLab2();
    initLab3(DATA);
    initLab4(DATA);
    initLab5(DATA);
    initLab6(DATA);
    initGalleryAndBib();
    initScrollSpy();

    drawLab2();
    drawLab3(DATA);
    drawLab4(DATA);
    drawLab5(DATA);
    drawLab6(DATA);

    if (typeof window.renderMathInElement === "function") {
      window.renderMathInElement(document.body, {
        delimiters: [
          { left: "$$", right: "$$", display: true },
          { left: "$", right: "$", display: false }
        ],
        throwOnError: false
      });
    }

    var lastTime = performance.now();
    var replayAcc = 0;
    var vis = { hero: true, lab1: true };
    var reduced = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    if ("IntersectionObserver" in window) {
      var visObs = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.target.id === "hero-dual-canvas") vis.hero = en.isIntersecting;
          if (en.target.id === "lab1-param-canvas") vis.lab1 = en.isIntersecting;
        });
      }, { threshold: 0.01 });
      ["hero-dual-canvas", "lab1-param-canvas"].forEach(function (id) {
        var el = byId(id);
        if (el) visObs.observe(el);
      });
    }
    function frame(now) {
      var elapsed = now - lastTime;
      if (reduced && elapsed < 250) { window.requestAnimationFrame(frame); return; }
      var dt = Math.min(0.05, Math.max(0.005, elapsed / 1000));
      lastTime = now;

      if (!document.hidden) {
        if (vis.hero) stepAndDrawHero(dt);
        if (vis.lab1) drawLab1(DATA, dt);
      }
      if (lab4.snapping) drawLab4(DATA);

      if (lab3.playing) {
        replayAcc += dt;
        if (replayAcc >= 0.055) {
          replayAcc = 0;
          lab3.budget = Math.min(512, lab3.budget + 8);
          var sl = byId("lab3-budget-slider");
          if (sl) sl.value = String(lab3.budget);
          setText("lab3-budget-val", String(lab3.budget));
          drawLab3(DATA);
          if (lab3.budget >= 512) {
            lab3.playing = false;
            setText("lab3-play-btn", "\u25b6 Play Query Replay");
          }
        }
      }
      window.requestAnimationFrame(frame);
    }
    window.requestAnimationFrame(frame);

    window.addEventListener("resize", function () {
      drawLab2();
      drawLab3(DATA);
      drawLab4(DATA);
      drawLab5(DATA);
      drawLab6(DATA);
    });
    document.querySelectorAll("details").forEach(function (d) {
      d.addEventListener("toggle", function () {
        if (d.open) window.dispatchEvent(new Event("resize"));
      });
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    if (window.FRONTIER_LIVE_DATA) {
      startApp(window.FRONTIER_LIVE_DATA);
    } else {
      fetch("./data/frontier_live_data.json")
        .then(function (r) { return r.json(); })
        .then(startApp);
    }
  });
})();
