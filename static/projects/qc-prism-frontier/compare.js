/* ==========================================================================
   QC PRISM Frontier: comparison explorers (Sections 2, 3 and 5a)
   - Coherent search break-even (Algorithm 2 versus classical screening)
   - Controller comparison (Algorithm 4 versus single-fidelity policies)
   - Side-by-side reconstructions: earlier methods versus Frontier
   - Measurement-strategy comparison
   Every number drawn here is read from window.FRONTIER_LIVE_DATA, which is
   exported from the verified result files and from re-runs of the benchmark
   code. DOM-safe: createElement and textContent only, no HTML strings.
   Light paper palette; text colors keep at least 4.5:1 contrast on the canvas.
   ========================================================================== */
(function () {
  "use strict";

  var COL = {
    bg: "#fcfcfb",
    grid: "#e2e8f0",
    axis: "#94a3b8",
    text: "#0f172a",
    muted: "#475569",
    teal: "#0f766e",
    tealFill: "#0d9488",
    blue: "#0072b2",
    cyan: "#0284c7",
    amber: "#b45309",
    orange: "#c2410c",
    coral: "#dc2626",
    violet: "#6d28d9",
    slate: "#64748b",
    emerald: "#047857"
  };

  function byId(id) { return document.getElementById(id); }
  function setText(id, txt) { var el = byId(id); if (el) el.textContent = txt; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function fontFam() { return getComputedStyle(document.body).fontFamily || "sans-serif"; }

  var HEIGHT_CLASSES = [
    "canvas-h-300",
    "canvas-h-340",
    "canvas-h-520",
    "canvas-h-560",
    "canvas-h-640"
  ];

  /* Resize the canvas box via CSP-compliant CSS classes and prepare a paper-colored 2D context. */
  function setup(canvas, cssHeight) {
    if (!canvas) return null;
    if (cssHeight !== undefined) {
      for (var hc = 0; hc < HEIGHT_CLASSES.length; hc++) {
        canvas.classList.remove(HEIGHT_CLASSES[hc]);
      }
      if (cssHeight) canvas.classList.add("canvas-h-" + cssHeight);
    }
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var r = canvas.getBoundingClientRect();
    var w = Math.round(r.width) || canvas.width || 400;
    var h = Math.round(r.height) || canvas.height || 300;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    var ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = COL.bg;
    ctx.fillRect(0, 0, w, h);
    ctx.textAlign = "start";
    ctx.textBaseline = "alphabetic";
    return { ctx: ctx, w: w, h: h };
  }

  function fmt(v, d) {
    if (v === null || v === undefined || !isFinite(v)) return "n/a";
    return Number(v).toFixed(d);
  }

  /* Largest font size (down to 9 px) at which every line fits in maxW. */
  function fitFont(ctx, lines, maxW, weight, start) {
    var size = start;
    while (size > 9) {
      ctx.font = weight + " " + size + "px " + fontFam();
      var ok = true;
      for (var i = 0; i < lines.length; i++) {
        if (ctx.measureText(lines[i]).width > maxW) { ok = false; break; }
      }
      if (ok) break;
      size -= 0.5;
    }
    ctx.font = weight + " " + size + "px " + fontFam();
    return size;
  }

  /* Vertical bar chart. items: [{label, value, color, text}]. Bars and the baseline share one scale. */
  function drawBars(ctx, box, items, opts) {
    var max = opts.max;
    var x0 = box.x, y0 = box.y, w = box.w, h = box.h;
    var plotH = h - 20;
    var yBase = y0 + h;

    ctx.lineWidth = 1;
    ctx.strokeStyle = COL.grid;
    for (var g = 1; g <= 4; g++) {
      var gy = yBase - (g / 4) * plotH;
      ctx.beginPath(); ctx.moveTo(x0, gy); ctx.lineTo(x0 + w, gy); ctx.stroke();
    }
    ctx.strokeStyle = COL.axis;
    ctx.beginPath(); ctx.moveTo(x0, yBase); ctx.lineTo(x0 + w, yBase); ctx.stroke();

    if (opts.baseline !== undefined) {
      var yb = yBase - clamp(opts.baseline / max, 0, 1) * plotH;
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = COL.muted;
      ctx.beginPath(); ctx.moveTo(x0, yb); ctx.lineTo(x0 + w, yb); ctx.stroke();
      ctx.restore();
      ctx.fillStyle = COL.muted;
      ctx.font = "10.5px " + fontFam();
      ctx.fillText(opts.baselineLabel || "", x0 + 4, yb - 5);
    }

    var n = items.length;
    var slot = w / n;
    var bw = Math.min(opts.maxBar || 54, slot * 0.56);
    var allLines = [];
    items.forEach(function (it) { String(it.label).split("\n").forEach(function (l) { allLines.push(l); }); });
    var labSize = fitFont(ctx, allLines, slot - 4, "400", 10.5);
    var valSize = fitFont(ctx, items.map(function (it) { return it.text; }), Math.max(bw + 10, slot - 2), "600", 11.5);

    for (var i = 0; i < n; i++) {
      var it = items[i];
      var bh = clamp(it.value / max, 0, 1) * plotH;
      var bx = x0 + slot * i + (slot - bw) / 2;
      ctx.fillStyle = it.color;
      ctx.fillRect(bx, yBase - bh, bw, bh);
      ctx.textAlign = "center";
      ctx.fillStyle = COL.text;
      ctx.font = "600 " + valSize + "px " + fontFam();
      ctx.fillText(it.text, bx + bw / 2, yBase - bh - 5);
      ctx.fillStyle = COL.muted;
      ctx.font = "400 " + labSize + "px " + fontFam();
      var parts = String(it.label).split("\n");
      for (var k = 0; k < parts.length; k++) {
        ctx.fillText(parts[k], bx + bw / 2, yBase + 14 + k * (labSize + 2));
      }
      ctx.textAlign = "start";
    }
  }

  function panelTitle(ctx, x, y, txt) {
    ctx.fillStyle = COL.text;
    ctx.font = "600 12px " + fontFam();
    ctx.textAlign = "start";
    ctx.fillText(txt, x, y);
  }

  function legendRow(ctx, x, y, entries) {
    ctx.font = "10.5px " + fontFam();
    var cx = x;
    entries.forEach(function (e) {
      ctx.fillStyle = e.color;
      ctx.fillRect(cx, y - 8, 10, 10);
      ctx.fillStyle = COL.muted;
      ctx.fillText(e.label, cx + 14, y);
      cx += 14 + ctx.measureText(e.label).width + 14;
    });
  }

  /* ----------------------------------------------------------------------
     Section 2a: coherent search break-even
     ---------------------------------------------------------------------- */
  var be = { pI: 0, bI: 1, nI: 1, rI: 0, ps: [], bs: [], ns: [], rs: [] };

  function uniq(arr) {
    var s = [];
    arr.forEach(function (v) { if (s.indexOf(v) < 0) s.push(v); });
    return s.sort(function (a, b) { return a - b; });
  }

  function pLabel(p) {
    var pct = p * 100;
    return (pct < 1 ? pct.toFixed(2) : pct.toFixed(1)) + "%";
  }

  function findRecord(DATA) {
    var recs = DATA.alg2_breakeven.records;
    for (var i = 0; i < recs.length; i++) {
      var r = recs[i];
      if (r.p_marked === be.ps[be.pI] && r.build_overhead === be.bs[be.bI] &&
          r.noise_per_iter === be.ns[be.nI] && r.c_eval_ratio === be.rs[be.rI]) return r;
    }
    return null;
  }

  function drawBreakeven(DATA) {
    var info = setup(byId("paradigm-breakeven"));
    if (!info) return;
    var ctx = info.ctx, w = info.w, h = info.h;
    var rec = findRecord(DATA);
    setText("be-p-val", pLabel(be.ps[be.pI]));
    setText("be-build-val", String(be.bs[be.bI]));
    setText("be-noise-val", String(be.ns[be.nI]));
    setText("be-ratio-val", String(be.rs[be.rI]));
    if (!rec) return;
    var cl = rec.cl_exp_cost, q = rec.q_mean_cost;
    var max = Math.max(cl, q) * 1.18;
    panelTitle(ctx, 18, 24, "Expected cost in oracle-call units");
    drawBars(ctx, { x: 40, y: 44, w: w - 80, h: h - 100 }, [
      { label: "Classical\nscreening", value: cl, color: COL.slate, text: fmt(cl, 1) },
      { label: "Coherent search\n(Algorithm 2)", value: q, color: rec.quantum_wins ? COL.tealFill : COL.coral, text: fmt(q, 1) }
    ], { max: max });
    var ratio = rec.net_cost_ratio_q_over_cl;
    setText("be-verdict", rec.quantum_wins ? "coherent search is cheaper" : "classical screening is cheaper");
    setText("be-readout", "cost ratio coherent / classical = " + fmt(ratio, 2) + ", success rate " + fmt(100 * rec.q_success_rate, 0) + "%");
    var recs = DATA.alg2_breakeven.records;
    var wins = recs.filter(function (r) { return r.quantum_wins; }).length;
    setText("be-summary", recs.length + " modeled settings; coherent search wins in " + wins + " (" + fmt(100 * wins / recs.length, 1) + "%)");
  }

  /* Four-qubit Grover on IBM Heron: one panel per processor, one pair of bars (ideal, hardware) per k. */
  function drawHeronGrover(DATA) {
    var info = setup(byId("paradigm-heron"));
    if (!info) return;
    var ctx = info.ctx, w = info.w, h = info.h;
    var names = ["ibm_fez", "ibm_kingston"];
    panelTitle(ctx, 18, 22, w < 400 ? "Marked-edge probability vs. k" : "Marked-edge probability after k Grover steps");
    legendRow(ctx, 18, 40, [
      { color: COL.cyan, label: "Ideal" },
      { color: COL.tealFill, label: "Heron hardware" }
    ]);
    var gap = 22;
    var pw = (w - 36 - gap) / 2;
    var amp = [];
    names.forEach(function (nm, gi) {
      var suite = DATA.heron_suites[nm];
      if (!suite) return;
      var rows = suite.grover_4q;
      var px = 18 + gi * (pw + gap);
      ctx.fillStyle = COL.text;
      ctx.font = "600 11px " + fontFam();
      ctx.fillText(nm, px, 64);
      var plotTop = 76, plotH = h - plotTop - 40;
      var yBase = plotTop + plotH;
      ctx.strokeStyle = COL.grid; ctx.lineWidth = 1;
      [0.25, 0.5, 0.75, 1].forEach(function (g) {
        var gy = yBase - g * (plotH - 14);
        ctx.beginPath(); ctx.moveTo(px, gy); ctx.lineTo(px + pw, gy); ctx.stroke();
      });
      ctx.strokeStyle = COL.axis;
      ctx.beginPath(); ctx.moveTo(px, yBase); ctx.lineTo(px + pw, yBase); ctx.stroke();
      var slot = pw / rows.length;
      var bw = Math.min(26, slot * 0.34);
      var valFont = bw < 22 ? 9.5 : 10.5;
      rows.forEach(function (r, i) {
        var cxm = px + slot * i + slot / 2;
        var pair = [{ v: r.ideal, c: COL.cyan, dx: -bw - 1 }, { v: r.mit, c: COL.tealFill, dx: 1 }];
        pair.forEach(function (b) {
          var bh = clamp(b.v, 0, 1) * (plotH - 14);
          ctx.fillStyle = b.c;
          ctx.fillRect(cxm + b.dx, yBase - bh, bw, bh);
          if (bw >= 22 || b.c === COL.tealFill) {
            ctx.fillStyle = COL.text;
            ctx.font = "600 " + valFont + "px " + fontFam();
            ctx.textAlign = "center";
            ctx.fillText(fmt(b.v, 2), cxm + b.dx + bw / 2, yBase - bh - 4);
            ctx.textAlign = "start";
          }
        });
        ctx.fillStyle = COL.muted;
        ctx.font = "10.5px " + fontFam();
        ctx.textAlign = "center";
        ctx.fillText("k = " + r.k, cxm, yBase + 15);
        ctx.textAlign = "start";
      });
      var r0 = rows[0].mit, r1 = rows[1].mit;
      var gain = r1 / r0;
      if (pw >= 190) {
        ctx.fillStyle = COL.teal;
        ctx.font = "600 11px " + fontFam();
        ctx.textAlign = "right";
        ctx.fillText("k = 1: " + fmt(gain, 2) + "x", px + pw, 64);
        ctx.textAlign = "start";
      }
      amp.push(nm + " " + fmt(gain, 2) + "x");
    });
    setText("be-heron-tag", "amplification at k = 1: " + amp.join(", "));
  }

  function initBreakeven(DATA) {
    if (!DATA.alg2_breakeven) return;
    var recs = DATA.alg2_breakeven.records;
    be.ps = uniq(recs.map(function (r) { return r.p_marked; }));
    be.bs = uniq(recs.map(function (r) { return r.build_overhead; }));
    be.ns = uniq(recs.map(function (r) { return r.noise_per_iter; }));
    be.rs = uniq(recs.map(function (r) { return r.c_eval_ratio; }));
    var wire = function (id, key, max) {
      var el = byId(id);
      if (!el) return;
      el.max = String(max);
      el.addEventListener("input", function () {
        be[key] = parseInt(el.value, 10);
        drawBreakeven(DATA);
      });
    };
    wire("be-p-slider", "pI", be.ps.length - 1);
    wire("be-build-slider", "bI", be.bs.length - 1);
    wire("be-noise-slider", "nI", be.ns.length - 1);
    wire("be-ratio-slider", "rI", be.rs.length - 1);
    drawBreakeven(DATA);
    drawHeronGrover(DATA);
  }

  /* ----------------------------------------------------------------------
     Section 2b: multifidelity controller
     ---------------------------------------------------------------------- */
  var hy = { view: "loss", family: "overall" };
  var POLICIES = [
    { key: "high_only_sobol", label: "Sobol\n(high-fid.)", color: COL.slate },
    { key: "fixed_rule", label: "Fixed\nrule", color: COL.violet },
    { key: "alg4_mc", label: "Alg. 4\n(MC)", color: COL.cyan },
    { key: "alg4_ridge_online", label: "Alg. 4\n(online)", color: COL.tealFill },
    { key: "alg4_ridge_loso_frozen", label: "LOSO\n(frozen)", color: COL.amber || "#d97706" },
    { key: "alg4_ridge_loso_map", label: "LOSO\n(MAP)", color: COL.emerald }
  ];

  function drawHybrid(DATA) {
    var canvas = byId("paradigm-hybrid");
    if (!canvas || !DATA.alg4_multifidelity) return;
    var wide = canvas.getBoundingClientRect().width >= 720;
    var stackedView = hy.view !== "time" && !wide;
    var info = setup(canvas, stackedView ? 560 : 340);
    if (!info) return;
    var ctx = info.ctx, w = info.w, h = info.h;
    var A = DATA.alg4_multifidelity;
    var famBtns = document.querySelectorAll("[data-hybrid-family]");
    var famGroup = byId("hybrid-family-group");
    if (famGroup) famGroup.classList.toggle("is-hidden", hy.view === "time");
    if (hy.view === "time") {
      famBtns.forEach(function (b) { b.disabled = true; });
      setText("hy-title", "Modeled processor time relative to classical screening");
      setText("hy-tag", "higher is faster, averaged over 120 operating regimes");
      var sp = A.speedup;
      var narrow = w < 480;
      var items = narrow ? [
        { label: "Uniform\nQPU use", value: sp.uniform_qpu, color: COL.slate, text: fmt(sp.uniform_qpu, 2) + "x" },
        { label: "Alg. 4,\nnear-term\nHeron", value: sp.heron_nisq_alg4, color: COL.tealFill, text: fmt(sp.heron_nisq_alg4, 2) + "x" },
        { label: "Alg. 4,\nfault-tolerant\nroutines", value: sp.fault_tolerant, color: COL.emerald, text: fmt(sp.fault_tolerant, 1) + "x" }
      ] : [
        { label: "Uniform QPU use\n(no scheduling)", value: sp.uniform_qpu, color: COL.slate, text: fmt(sp.uniform_qpu, 2) + "x" },
        { label: "Algorithm 4 on\nnear-term Heron", value: sp.heron_nisq_alg4, color: COL.tealFill, text: fmt(sp.heron_nisq_alg4, 2) + "x" },
        { label: "Algorithm 4 with\nfault-tolerant\ncoherent routines", value: sp.fault_tolerant, color: COL.emerald, text: fmt(sp.fault_tolerant, 1) + "x" }
      ];
      panelTitle(ctx, narrow ? 12 : 60, 22, "Dashed line: classical screening = 1x");
      drawBars(ctx, { x: narrow ? 12 : 60, y: 36, w: narrow ? w - 24 : w - 120, h: h - 104 }, items, { max: 15, baseline: 1, baselineLabel: "", maxBar: 90 });
      setText("hy-foot-left", "Averages over 120 hybrid operating regimes with the stated resource costs");
      setText("hy-foot-right", "Without scheduling, coherent routines cost more than classical screening in these regimes");
      return;
    }
    famBtns.forEach(function (b) { b.disabled = false; });
    var src = hy.family === "overall" ? A.overall : (A.by_family[hy.family] || A.overall);
    setText("hy-title", "Combined geometric loss and whole-component recall");
    setText("hy-tag", hy.family === "overall" ? "768 episodes (6 policies)" : "family subset");
    var lossItems = [], crItems = [];
    var maxLoss = 0;
    POLICIES.forEach(function (p) {
      var s = src[p.key];
      if (!s) return;
      maxLoss = Math.max(maxLoss, s.mean_J_loss);
      lossItems.push({ label: p.label, value: s.mean_J_loss, color: p.color, text: fmt(s.mean_J_loss, 3) });
      crItems.push({ label: p.label, value: s.mean_CR, color: p.color, text: fmt(s.mean_CR, 3) });
    });
    var lossMax = Math.max(0.8, maxLoss * 1.1);
    if (wide) {
      var half = (w - 100) / 2;
      panelTitle(ctx, 30, 24, "Combined geometric loss (lower is better)");
      panelTitle(ctx, 70 + half, 24, "Whole-component recall (higher is better)");
      drawBars(ctx, { x: 30, y: 40, w: half, h: h - 92 }, lossItems, { max: lossMax });
      drawBars(ctx, { x: 70 + half, y: 40, w: half, h: h - 92 }, crItems, { max: 0.6 });
    } else {
      var ph = (h - 40) / 2 - 56;
      panelTitle(ctx, 16, 22, "Combined geometric loss (lower is better)");
      drawBars(ctx, { x: 16, y: 34, w: w - 32, h: ph }, lossItems, { max: lossMax });
      var y2 = 34 + ph + 66;
      panelTitle(ctx, 16, y2 - 12, "Whole-component recall (higher is better)");
      drawBars(ctx, { x: 16, y: y2, w: w - 32, h: ph }, crItems, { max: 0.6 });
    }
    setText("hy-foot-left", "768 episodes on four families; budgets of 24 to 88 high-fidelity-equivalent units");
    setText("hy-foot-right", "Sobol sampling gives the lowest mean Hausdorff distance at small budgets but recovers almost no whole components");
  }

  function initHybrid(DATA) {
    if (!DATA.alg4_multifidelity) return;
    document.querySelectorAll("[data-hybrid-view]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        document.querySelectorAll("[data-hybrid-view]").forEach(function (b) { b.classList.remove("active"); });
        btn.classList.add("active");
        hy.view = btn.getAttribute("data-hybrid-view");
        drawHybrid(DATA);
      });
    });
    document.querySelectorAll("[data-hybrid-family]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        document.querySelectorAll("[data-hybrid-family]").forEach(function (b) { b.classList.remove("active"); });
        btn.classList.add("active");
        hy.family = btn.getAttribute("data-hybrid-family");
        drawHybrid(DATA);
      });
    });
    drawHybrid(DATA);
  }

  /* ----------------------------------------------------------------------
     Section 3: earlier methods versus Frontier on the same benchmark
     ---------------------------------------------------------------------- */
  var cmp = { bench: "annulus_b1024", method: "gp_straddle" };

  var METHOD_LABEL = {
    gp_straddle: "GP-Straddle",
    henderson_pcc: "Static point cloud (Henderson-Nasim)",
    sobol: "Sobol sampling",
    zhao_single_seed: "Single-seed continuation (Zhao-Maffa-Sandstede)"
  };
  var METHOD_SHORT = {
    gp_straddle: "GP-Straddle",
    henderson_pcc: "Static point cloud",
    sobol: "Sobol sampling",
    zhao_single_seed: "Single seed"
  };
  var WHY_PRIOR = {
    gp_straddle: "GP-Straddle spends its queries where the Gaussian-process posterior is uncertain around the boundary, but it treats the points it finds as an unordered cloud. When two sheets are closer than the spacing of those points, nearest-neighbor links join them, even though they belong to different components.",
    henderson_pcc: "Static point-cloud continuation fits tangent charts to a cloud that was sampled once, up front. The samples are not steered toward the boundary, and the charts carry no crossing orientation, so charts from the two sides of a narrow gap overlap and are linked.",
    sobol: "Space-filling samples cover the domain evenly but spend most queries far from the boundary. Links between nearby crossings carry no orientation, so a link across a narrow gap looks the same as a link along a sheet.",
    zhao_single_seed: "Continuing from a single seed follows one connected branch of the boundary. Pieces of the boundary that the path never touches are not found, however long the continuation runs."
  };
  var WHY_FRONTIER = "Frontier links two crossings only when their signed arrows point the same way, so walls on opposite sides of a narrow gap never stick together. It also tests periodic global segments to discover separate islands far from the first seed, and marks unfinished tips honestly as open fronts instead of guessing.";

  function benchData(DATA) { return DATA.side_by_side ? DATA.side_by_side[cmp.bench] : null; }

  function availableMethods(b) {
    return Object.keys(b.methods).filter(function (k) { return k !== "frontier"; });
  }

  function buildMethodPills(DATA) {
    var wrap = byId("cmp-method-group");
    var b = benchData(DATA);
    if (!wrap || !b) return;
    var avail = availableMethods(b);
    if (avail.indexOf(cmp.method) < 0) cmp.method = avail[0];
    wrap.replaceChildren();
    avail.forEach(function (k) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pill-btn" + (k === cmp.method ? " active" : "");
      btn.textContent = METHOD_SHORT[k] || k;
      btn.addEventListener("click", function () {
        cmp.method = k;
        buildMethodPills(DATA);
        drawCompare(DATA);
      });
      wrap.appendChild(btn);
    });
  }

  function nearestComp(pt, comps) {
    var best = -1, bd = Infinity;
    for (var c = 0; c < comps.length; c++) {
      var arr = comps[c];
      for (var i = 0; i < arr.length; i++) {
        var dx = arr[i][0] - pt[0], dy = arr[i][1] - pt[1];
        var d = dx * dx + dy * dy;
        if (d < bd) { bd = d; best = c; }
      }
    }
    return best;
  }

  var GS_COLORS = {
    homogeneous: "rgba(148,163,184,0.18)",
    spots: "rgba(245,158,11,0.38)",
    stripes: "rgba(139,92,246,0.32)",
    other_inhom: "rgba(2,132,199,0.26)",
    bot: "rgba(220,38,38,0.20)",
    unresolved: "rgba(220,38,38,0.20)"
  };

  function drawRecon(canvas, bench, m, isFrontier, DATA) {
    var info = setup(canvas);
    if (!info || !bench || !m) return;
    var ctx = info.ctx, w = info.w, h = info.h;
    var padTop = 36, padSide = 20, padBot = 26;
    var side = Math.max(120, Math.min(w - 2 * padSide, h - padTop - padBot));
    var ox = (w - side) / 2, oy = padTop;
    function mp(p) { return [ox + p[0] * side, oy + (1 - p[1]) * side]; }
    var isGS = bench.name === "gray_scott";
    var comps = isGS ? [] : bench.ref;

    /* legend */
    var okLink = isFrontier ? COL.tealFill : COL.cyan;
    ctx.font = "10.5px " + fontFam();
    var lx = w < 400 ? 8 : ox;
    function legendLine(label, color, dash) {
      ctx.save();
      ctx.strokeStyle = color; ctx.lineWidth = 2;
      if (dash) ctx.setLineDash([4, 3]);
      ctx.beginPath(); ctx.moveTo(lx, 20); ctx.lineTo(lx + 16, 20); ctx.stroke();
      ctx.restore();
      ctx.fillStyle = COL.muted;
      ctx.fillText(label, lx + 20, 24);
      lx += 20 + ctx.measureText(label).width + 12;
    }
    function legendBox(label, color) {
      ctx.fillStyle = color; ctx.fillRect(lx, 14, 12, 10);
      ctx.fillStyle = COL.muted;
      ctx.fillText(label, lx + 16, 24);
      lx += 16 + ctx.measureText(label).width + 12;
    }
    if (isGS) {
      legendBox("Pattern regimes", "rgba(245,158,11,0.45)");
      legendLine("Reference boundary", "rgba(15,23,42,0.6)", false);
    } else {
      legendLine("Boundary", "#475569", true);
      legendLine("Same component", okLink, false);
      legendLine("Cross-gap", COL.coral, false);
    }

    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 1;
    ctx.strokeRect(ox, oy, side, side);

    if (isGS) {
      var g = bench.grid;
      var cell = side / 20;
      for (var gi = 0; gi < g.points.length; gi++) {
        var q = mp(g.points[gi]);
        ctx.fillStyle = GS_COLORS[g.labels[gi]] || "rgba(148,163,184,0.18)";
        ctx.fillRect(q[0] - cell / 2, q[1] - cell / 2, cell, cell);
      }
      ctx.fillStyle = "rgba(15,23,42,0.5)";
      bench.ref[0].forEach(function (p) {
        var q = mp(p);
        ctx.fillRect(q[0] - 1, q[1] - 1, 2, 2);
      });
    } else {
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = "#475569";
      ctx.lineWidth = 1.3;
      comps.forEach(function (curve) {
        ctx.beginPath();
        curve.forEach(function (p, i) {
          var q = mp(p);
          if (i === 0) ctx.moveTo(q[0], q[1]); else ctx.lineTo(q[0], q[1]);
        });
        ctx.closePath();
        ctx.stroke();
      });
      ctx.restore();
    }

    var pts = m.points;
    var compOf = pts.map(function (p) { return isGS ? 0 : nearestComp(p, comps); });
    var bad = 0;
    m.edges.forEach(function (e) {
      var a = pts[e[0]], b = pts[e[1]];
      if (!a || !b) return;
      var cross = !isGS && compOf[e[0]] !== compOf[e[1]];
      if (cross) bad++;
      var pa = mp(a), pb = mp(b);
      ctx.strokeStyle = cross ? "rgba(220,38,38,0.85)" : okLink;
      ctx.globalAlpha = cross ? 1 : 0.8;
      ctx.lineWidth = cross ? 1.4 : 1.8;
      ctx.beginPath(); ctx.moveTo(pa[0], pa[1]); ctx.lineTo(pb[0], pb[1]); ctx.stroke();
      ctx.globalAlpha = 1;
    });
    var palette = [COL.teal, COL.violet, COL.amber, COL.blue];
    pts.forEach(function (p, i) {
      var q = mp(p);
      ctx.beginPath();
      ctx.arc(q[0], q[1], 2.6, 0, Math.PI * 2);
      ctx.fillStyle = isGS ? COL.amber : palette[compOf[i] % palette.length];
      ctx.fill();
    });
    ctx.fillStyle = COL.muted;
    ctx.font = "10.5px " + fontFam();
    ctx.textAlign = "center";
    ctx.fillText(pts.length + " crossings, " + m.edges.length + " links", w / 2, oy + side + 17);
    ctx.textAlign = "start";
    return bad;
  }

  function metricCell(parent, label, value, flag) {
    var d = document.createElement("div");
    d.className = "cmp-metric" + (flag ? " " + flag : "");
    var l = document.createElement("span");
    l.className = "cmp-metric-label";
    l.textContent = label;
    var v = document.createElement("span");
    v.className = "cmp-metric-value";
    v.textContent = value;
    d.appendChild(l);
    d.appendChild(v);
    parent.appendChild(d);
  }

  function fillMetrics(id, mm, isGS, other) {
    var box = byId(id);
    if (!box) return;
    box.replaceChildren();
    function better(a, b, lower) { return lower ? a < b : a > b; }
    var dH = mm.hausdorff, lc = mm.lc;
    metricCell(box, "Boundary error", fmt(dH, 4), other && better(dH, other.hausdorff, true) ? "good" : "");
    metricCell(box, "Border covered", fmt(lc, 3), other && better(lc, other.lc, false) ? "good" : "");
    if (!isGS) {
      metricCell(box, "Islands found", fmt(mm.component_recall, 2), other && better(mm.component_recall, other.component_recall, false) ? "good" : "");
      metricCell(box, "False bridges", fmt(mm.incorrect_connections, 0), other && better(mm.incorrect_connections, other.incorrect_connections, true) ? "good" : "");
    } else {
      metricCell(box, "Border precision", fmt(mm.bp, 3), other && better(mm.bp, other.bp, false) ? "good" : "");
    }
  }

  function summaryLine(mp, mf, isGS) {
    var win = [], lose = [];
    function cmpv(name, a, b, lower, d) {
      if (a === null || b === null) return;
      var eps = Math.pow(10, -d) / 2;
      if (Math.abs(a - b) < eps) return;
      var fWins = lower ? a < b : a > b;
      (fWins ? win : lose).push(name + " " + fmt(a, d) + " versus " + fmt(b, d));
    }
    cmpv("boundary error", mf.hausdorff, mp.hausdorff, true, 4);
    cmpv("border covered", mf.lc, mp.lc, false, 3);
    if (!isGS) {
      cmpv("islands found", mf.component_recall, mp.component_recall, false, 2);
      cmpv("false bridges", mf.incorrect_connections, mp.incorrect_connections, true, 0);
    } else {
      cmpv("precision", mf.bp, mp.bp, false, 3);
    }
    var s = "On this benchmark Frontier is better in " + (win.length ? win.join("; ") : "none of the measures") + ".";
    if (lose.length) s += " The earlier method is better in " + lose.join("; ") + ".";
    return s;
  }

  function drawCompare(DATA) {
    var b = benchData(DATA);
    if (!b) return;
    var pm = b.methods[cmp.method];
    var fm = b.methods.frontier;
    var isGS = b.name === "gray_scott";
    drawRecon(byId("compare-prior"), b, pm, false, DATA);
    drawRecon(byId("compare-frontier"), b, fm, true, DATA);
    setText("cmp-left-title", METHOD_LABEL[cmp.method] || cmp.method);
    if (!isGS) {
      setText("cmp-left-badge", fmt(pm.metrics.incorrect_connections, 0) + " incorrect links");
      setText("cmp-right-badge", fmt(fm.metrics.incorrect_connections, 0) + " incorrect links");
    } else {
      setText("cmp-left-badge", "one connected branch");
      setText("cmp-right-badge", "global reseeding");
    }
    fillMetrics("cmp-left-metrics", pm.metrics, isGS, fm.metrics);
    fillMetrics("cmp-right-metrics", fm.metrics, isGS, pm.metrics);
    setText("cmp-why-prior", WHY_PRIOR[cmp.method] || "");
    setText("cmp-why-frontier", WHY_FRONTIER + " " + summaryLine(pm.metrics, fm.metrics, isGS));
    var note;
    if (isGS) {
      var z = DATA.zhao_gs;
      note = "Interactive preview shows seed " + b.shown_seed + " on the 20 by 20 Gray-Scott atlas at 64 queries. In the paper's 12-seed live 48 by 48 PDE benchmark (T = 1000, 64 evaluations), Frontier lowers median d_H 2.3x (" + fmt(z.frontier_med_dH, 3) + " vs. " + fmt(z.zhao_med_dH, 3) + ") and raises mean boundary coverage from " + fmt(z.zhao_mean_lc, 3) + " to " + fmt(z.frontier_mean_lc, 3) + ".";
    } else {
      note = "One run (seed 0) of the paper's benchmark at " + b.budget + " label queries. Paper tables average over seeds. Green values mark the better of the two methods for each measure. Red links join points whose nearest true component differs.";
    }
    setText("cmp-fine-print", note);
  }

  function initCompare(DATA) {
    if (!DATA.side_by_side) return;
    document.querySelectorAll("[data-cmp-bench]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        document.querySelectorAll("[data-cmp-bench]").forEach(function (x) { x.classList.remove("active"); });
        btn.classList.add("active");
        cmp.bench = btn.getAttribute("data-cmp-bench");
        buildMethodPills(DATA);
        drawCompare(DATA);
      });
    });
    buildMethodPills(DATA);
    drawCompare(DATA);
  }

  /* ----------------------------------------------------------------------
     Section 5a: measurement strategies
     ---------------------------------------------------------------------- */
  var ms = { model: "cluster_ising_6q", shots: 2048 };

  function drawMeasure(DATA) {
    var canvas = byId("measure-canvas");
    if (!canvas || !DATA.e6_all_shots) return;
    var wide = canvas.getBoundingClientRect().width >= 720;
    var info = setup(canvas, wide ? 300 : 520);
    if (!info) return;
    var ctx = info.ctx, w = info.w, h = info.h;
    var fixedKey = ms.model === "cluster_ising_6q" ? "fixed_z_blind" : "fixed_x_blind";
    var order = [
      { key: fixedKey, label: "Fixed\nbasis", color: COL.slate },
      { key: "random_pauli", label: "Random\nPauli", color: COL.violet },
      { key: "shadows", label: "Classical\nshadows", color: COL.cyan },
      { key: "bald_mi", label: "BALD", color: COL.tealFill },
      { key: "fisher_normal", label: "Normal-\nFisher", color: COL.emerald }
    ];
    var accItems = [], errItems = [], maxErr = 0;
    order.forEach(function (o) {
      var row = DATA.e6_all_shots.filter(function (r) {
        return r.model === ms.model && r.policy === o.key && r.shots === ms.shots;
      })[0];
      if (!row) return;
      maxErr = Math.max(maxErr, row.mean_mae);
      accItems.push({ label: o.label, value: row.sign_acc, color: o.color, text: fmt(100 * row.sign_acc, 0) + "%" });
      errItems.push({ label: o.label, value: row.mean_mae, color: o.color, text: fmt(row.mean_mae, 3) });
    });
    var errMax = Math.max(0.05, maxErr * 1.15);
    if (wide) {
      var half = (w - 100) / 2;
      panelTitle(ctx, 30, 22, "Sign accuracy (higher is better)");
      panelTitle(ctx, 70 + half, 22, "Mean absolute error (lower is better)");
      drawBars(ctx, { x: 30, y: 34, w: half, h: h - 84 }, accItems, { max: 1.1 });
      drawBars(ctx, { x: 70 + half, y: 34, w: half, h: h - 84 }, errItems, { max: errMax });
    } else {
      var ph = (h - 40) / 2 - 56;
      panelTitle(ctx, 16, 22, "Sign accuracy (higher is better)");
      drawBars(ctx, { x: 16, y: 34, w: w - 32, h: ph }, accItems, { max: 1.1 });
      var y2 = 34 + ph + 66;
      panelTitle(ctx, 16, y2 - 12, "Mean absolute error (lower is better)");
      drawBars(ctx, { x: 16, y: y2, w: w - 32, h: ph }, errItems, { max: errMax });
    }
    setText("ms-tag", ms.shots + " shots");
    setText("ms-title", (ms.model === "cluster_ising_6q" ? "Six-qubit Cluster-Ising chain" : "Two-level avoided crossing") + ": sign accuracy and error by strategy");
  }

  function initMeasure(DATA) {
    if (!DATA.e6_all_shots) return;
    document.querySelectorAll("[data-ms-model]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        document.querySelectorAll("[data-ms-model]").forEach(function (x) { x.classList.remove("active"); });
        btn.classList.add("active");
        ms.model = btn.getAttribute("data-ms-model");
        drawMeasure(DATA);
      });
    });
    document.querySelectorAll("[data-ms-shots]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        document.querySelectorAll("[data-ms-shots]").forEach(function (x) { x.classList.remove("active"); });
        btn.classList.add("active");
        ms.shots = parseInt(btn.getAttribute("data-ms-shots"), 10);
        drawMeasure(DATA);
      });
    });
    drawMeasure(DATA);
  }

  function redrawAll(DATA) {
    drawBreakeven(DATA);
    drawHeronGrover(DATA);
    drawHybrid(DATA);
    drawCompare(DATA);
    drawMeasure(DATA);
  }

  function start(DATA) {
    initBreakeven(DATA);
    initHybrid(DATA);
    initCompare(DATA);
    initMeasure(DATA);
    if (typeof window.renderMathInElement === "function") {
      window.renderMathInElement(document.body, {
        delimiters: [
          { left: "$$", right: "$$", display: true },
          { left: "$", right: "$", display: false }
        ],
        throwOnError: false
      });
    }
    var pending = null;
    window.addEventListener("resize", function () {
      if (pending) window.clearTimeout(pending);
      pending = window.setTimeout(function () { redrawAll(DATA); }, 120);
    });
    window.FRONTIER_COMPARE_READY = true;
  }

  document.addEventListener("DOMContentLoaded", function () {
    if (window.FRONTIER_LIVE_DATA) start(window.FRONTIER_LIVE_DATA);
  });
})();
