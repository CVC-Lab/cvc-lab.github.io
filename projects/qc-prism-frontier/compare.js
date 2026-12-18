/* ==========================================================================
   QC PRISM Frontier: comparison explorers (Sections 2, 3 and 5a)
   - Coherent search break-even (Algorithm 2 versus classical screening)
   - Controller comparison (Algorithm 4 versus single-fidelity policies)
   - Side-by-side reconstructions: earlier methods versus Frontier
   - Measurement-strategy comparison
   Every number drawn here is read from window.FRONTIER_LIVE_DATA, which is
   exported from the verified result files and from re-runs of the benchmark
   code. DOM-safe: createElement and textContent only, no HTML strings.
   ========================================================================== */
(function () {
  "use strict";

  var COL = {
    bg: "#070d19",
    grid: "#1b2942",
    axis: "#2a3b5c",
    text: "#e2e8f0",
    muted: "#94a3b8",
    teal: "#14b8a6",
    cyan: "#38bdf8",
    amber: "#fbbf24",
    orange: "#f97316",
    coral: "#f43f5e",
    violet: "#a78bfa",
    slate: "#64748b",
    emerald: "#10b981"
  };

  function byId(id) { return document.getElementById(id); }
  function setText(id, txt) { var el = byId(id); if (el) el.textContent = txt; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function fontFam() { return getComputedStyle(document.body).fontFamily || "sans-serif"; }

  function setup(canvas) {
    if (!canvas) return null;
    var dpr = window.devicePixelRatio || 1;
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
    return { ctx: ctx, w: w, h: h };
  }

  function fmt(v, d) {
    if (v === null || v === undefined || !isFinite(v)) return "n/a";
    return Number(v).toFixed(d);
  }

  /* Vertical bar chart. items: [{label, value, color, text}] */
  function drawBars(ctx, box, items, opts) {
    var max = opts.max;
    var x0 = box.x, y0 = box.y, w = box.w, h = box.h;
    ctx.strokeStyle = COL.axis;
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x0, y0 + h); ctx.lineTo(x0 + w, y0 + h); ctx.stroke();
    if (opts.baseline !== undefined) {
      var yb = y0 + h - (opts.baseline / max) * h;
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = COL.muted;
      ctx.beginPath(); ctx.moveTo(x0, yb); ctx.lineTo(x0 + w, yb); ctx.stroke();
      ctx.restore();
      ctx.fillStyle = COL.muted;
      ctx.font = "10.5px " + fontFam();
      ctx.fillText(opts.baselineLabel || "", x0 + 2, yb - 4);
    }
    var n = items.length;
    var slot = w / n;
    var bw = Math.min(54, slot * 0.56);
    for (var i = 0; i < n; i++) {
      var it = items[i];
      var bh = clamp(it.value / max, 0, 1) * (h - 18);
      var bx = x0 + slot * i + (slot - bw) / 2;
      ctx.fillStyle = it.color;
      ctx.fillRect(bx, y0 + h - bh, bw, bh);
      ctx.fillStyle = COL.text;
      ctx.font = "600 11.5px " + fontFam();
      ctx.textAlign = "center";
      ctx.fillText(it.text, bx + bw / 2, y0 + h - bh - 6);
      ctx.fillStyle = COL.muted;
      ctx.font = "10.5px " + fontFam();
      var parts = String(it.label).split("\n");
      for (var k = 0; k < parts.length; k++) {
        ctx.fillText(parts[k], bx + bw / 2, y0 + h + 14 + k * 12);
      }
      ctx.textAlign = "start";
    }
  }

  function panelTitle(ctx, x, y, txt) {
    ctx.fillStyle = COL.text;
    ctx.font = "600 12px " + fontFam();
    ctx.fillText(txt, x, y);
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
    drawBars(ctx, { x: 40, y: 44, w: w - 80, h: h - 96 }, [
      { label: "Classical\nscreening", value: cl, color: COL.slate, text: fmt(cl, 1) },
      { label: "Coherent search\n(Algorithm 2)", value: q, color: rec.quantum_wins ? COL.teal : COL.coral, text: fmt(q, 1) }
    ], { max: max });
    var ratio = rec.net_cost_ratio_q_over_cl;
    setText("be-verdict", rec.quantum_wins ? "coherent search is cheaper" : "classical screening is cheaper");
    setText("be-readout", "cost ratio coherent / classical = " + fmt(ratio, 2) + ", success rate " + fmt(100 * rec.q_success_rate, 0) + "%");
    var recs = DATA.alg2_breakeven.records;
    var wins = recs.filter(function (r) { return r.quantum_wins; }).length;
    setText("be-summary", recs.length + " modeled settings; coherent search wins in " + wins + " (" + fmt(100 * wins / recs.length, 1) + "%)");
  }

  function drawHeronGrover(DATA) {
    var info = setup(byId("paradigm-heron"));
    if (!info) return;
    var ctx = info.ctx, w = info.w, h = info.h;
    var names = ["ibm_fez", "ibm_kingston"];
    var groupW = (w - 60) / 2;
    panelTitle(ctx, 18, 24, "Marked-edge probability after k Grover steps");
    var amp = [];
    names.forEach(function (nm, gi) {
      var suite = DATA.heron_suites[nm];
      if (!suite) return;
      var rows = suite.grover_4q;
      var items = [];
      rows.forEach(function (r) {
        items.push({ label: "k=" + r.k + "\nideal", value: r.ideal, color: COL.cyan, text: fmt(r.ideal, 2) });
        items.push({ label: "k=" + r.k + "\nhardware", value: r.mit, color: COL.teal, text: fmt(r.mit, 2) });
      });
      drawBars(ctx, { x: 30 + gi * (groupW + 0), y: 70, w: groupW - 10, h: h - 124 }, items, { max: 1.05 });
      ctx.fillStyle = COL.muted;
      ctx.font = "600 11px " + fontFam();
      ctx.fillText(nm, 34 + gi * groupW, 56);
      var r0 = rows[0].mit, r1 = rows[1].mit;
      amp.push(nm + " " + fmt(r1 / r0, 2) + "x");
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
    { key: "high_only_sobol", label: "High-fidelity\nSobol", color: COL.slate },
    { key: "fixed_rule", label: "Fixed\nmultifidelity rule", color: COL.violet },
    { key: "alg4_mc", label: "Algorithm 4\nMonte Carlo", color: COL.cyan },
    { key: "alg4_ridge_online", label: "Algorithm 4\nonline ridge", color: COL.teal },
    { key: "alg4_ridge_loso", label: "Algorithm 4\nheld-out family", color: COL.emerald }
  ];

  function drawHybrid(DATA) {
    var info = setup(byId("paradigm-hybrid"));
    if (!info || !DATA.alg4_multifidelity) return;
    var ctx = info.ctx, w = info.w, h = info.h;
    var A = DATA.alg4_multifidelity;
    var famBtns = document.querySelectorAll("[data-hybrid-family]");
    if (hy.view === "time") {
      famBtns.forEach(function (b) { b.disabled = true; });
      setText("hy-title", "Modeled processor time relative to classical screening");
      setText("hy-tag", "higher is faster, averaged over 120 operating regimes");
      var sp = A.speedup;
      var items = [
        { label: "Uniform QPU use\n(no scheduling)", value: sp.uniform_qpu, color: COL.slate, text: fmt(sp.uniform_qpu, 2) + "x" },
        { label: "Algorithm 4 on\nnear-term Heron", value: sp.heron_nisq_alg4, color: COL.teal, text: fmt(sp.heron_nisq_alg4, 2) + "x" },
        { label: "Algorithm 4 with\nfault-tolerant coherent routines", value: sp.fault_tolerant, color: COL.emerald, text: fmt(sp.fault_tolerant, 1) + "x" }
      ];
      drawBars(ctx, { x: 60, y: 40, w: w - 120, h: h - 96 }, items, { max: 15, baseline: 1, baselineLabel: "classical screening = 1" });
      setText("hy-foot-left", "Averages over 120 hybrid operating regimes with the stated resource costs");
      setText("hy-foot-right", "Without scheduling, coherent routines cost more than classical screening in these regimes");
      return;
    }
    famBtns.forEach(function (b) { b.disabled = false; });
    var src = hy.family === "overall" ? A.overall : (A.by_family[hy.family] || A.overall);
    setText("hy-title", "Combined geometric loss and whole-component recall");
    setText("hy-tag", hy.family === "overall" ? "640 episodes" : "family subset");
    var half = (w - 100) / 2;
    panelTitle(ctx, 30, 24, "Combined geometric loss (lower is better)");
    panelTitle(ctx, 70 + half, 24, "Whole-component recall (higher is better)");
    var lossItems = [], crItems = [];
    var maxLoss = 0;
    POLICIES.forEach(function (p) {
      var s = src[p.key];
      if (!s) return;
      maxLoss = Math.max(maxLoss, s.mean_J_loss);
      lossItems.push({ label: p.label, value: s.mean_J_loss, color: p.color, text: fmt(s.mean_J_loss, 3) });
      crItems.push({ label: p.label, value: s.mean_CR, color: p.color, text: fmt(s.mean_CR, 3) });
    });
    drawBars(ctx, { x: 30, y: 40, w: half, h: h - 100 }, lossItems, { max: Math.max(0.8, maxLoss * 1.1) });
    drawBars(ctx, { x: 70 + half, y: 40, w: half, h: h - 100 }, crItems, { max: 0.6 });
    setText("hy-foot-left", "640 episodes on four families; budgets of 24 to 88 high-fidelity-equivalent units");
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
  var WHY_FRONTIER = "Frontier links two crossings only when their signed chords agree in orientation, so sheets on opposite sides of a gap are not joined. It also keeps drawing global edges, so components far from the first crossing are found, and it keeps unresolved collars open in U instead of closing them.";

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
    homogeneous: "rgba(148,163,184,0.16)",
    spots: "rgba(251,191,36,0.40)",
    stripes: "rgba(167,139,250,0.40)",
    other_inhom: "rgba(56,189,248,0.30)",
    bot: "rgba(244,63,94,0.20)",
    unresolved: "rgba(244,63,94,0.20)"
  };

  function drawRecon(canvas, bench, m, isFrontier, DATA) {
    var info = setup(canvas);
    if (!info || !bench || !m) return;
    var ctx = info.ctx, w = info.w, h = info.h;
    var pad = 22;
    var side = Math.min(w, h) - 2 * pad;
    var ox = (w - side) / 2, oy = (h - side) / 2;
    function mp(p) { return [ox + p[0] * side, oy + (1 - p[1]) * side]; }
    ctx.strokeStyle = COL.grid;
    ctx.strokeRect(ox, oy, side, side);

    var isGS = bench.name === "gray_scott";
    var comps = isGS ? [] : bench.ref;

    if (isGS) {
      var g = bench.grid;
      var cell = side / 20;
      for (var gi = 0; gi < g.points.length; gi++) {
        var q = mp(g.points[gi]);
        ctx.fillStyle = GS_COLORS[g.labels[gi]] || "rgba(148,163,184,0.16)";
        ctx.fillRect(q[0] - cell / 2, q[1] - cell / 2, cell, cell);
      }
      ctx.fillStyle = "rgba(226,232,240,0.55)";
      bench.ref[0].forEach(function (p) {
        var q = mp(p);
        ctx.fillRect(q[0] - 1, q[1] - 1, 2, 2);
      });
    } else {
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = "rgba(148,163,184,0.55)";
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
      ctx.strokeStyle = cross ? "rgba(244,63,94,0.85)" : (isFrontier ? "rgba(45,212,191,0.85)" : "rgba(125,211,252,0.55)");
      ctx.lineWidth = cross ? 1.4 : 1.8;
      ctx.beginPath(); ctx.moveTo(pa[0], pa[1]); ctx.lineTo(pb[0], pb[1]); ctx.stroke();
    });
    var palette = [COL.teal, COL.violet, COL.amber, COL.cyan];
    pts.forEach(function (p, i) {
      var q = mp(p);
      ctx.beginPath();
      ctx.arc(q[0], q[1], 2.6, 0, Math.PI * 2);
      ctx.fillStyle = isGS ? COL.amber : palette[compOf[i] % palette.length];
      ctx.fill();
    });
    ctx.fillStyle = COL.muted;
    ctx.font = "10.5px " + fontFam();
    ctx.fillText(pts.length + " crossings, " + m.edges.length + " links", ox + 6, oy + side - 8);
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

  function fillMetrics(id, mm, isGS, other, side) {
    var box = byId(id);
    if (!box) return;
    box.replaceChildren();
    function better(a, b, lower) { return lower ? a < b : a > b; }
    var dH = mm.hausdorff, lc = mm.lc;
    metricCell(box, "Hausdorff d_H", fmt(dH, 4), other && better(dH, other.hausdorff, true) ? "good" : "");
    metricCell(box, "Coverage LC", fmt(lc, 3), other && better(lc, other.lc, false) ? "good" : "");
    if (!isGS) {
      metricCell(box, "Components found", fmt(mm.component_recall, 2), other && better(mm.component_recall, other.component_recall, false) ? "good" : "");
      metricCell(box, "Incorrect links", fmt(mm.incorrect_connections, 0), other && better(mm.incorrect_connections, other.incorrect_connections, true) ? "good" : "");
    } else {
      metricCell(box, "Precision BP", fmt(mm.bp, 3), other && better(mm.bp, other.bp, false) ? "good" : "");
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
    cmpv("d_H", mf.hausdorff, mp.hausdorff, true, 4);
    cmpv("coverage", mf.lc, mp.lc, false, 3);
    if (!isGS) {
      cmpv("components found", mf.component_recall, mp.component_recall, false, 2);
      cmpv("incorrect links", mf.incorrect_connections, mp.incorrect_connections, true, 0);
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
    var badL = drawRecon(byId("compare-prior"), b, pm, false, DATA);
    var badR = drawRecon(byId("compare-frontier"), b, fm, true, DATA);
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
      note = "Pattern map from the 20 by 20 Gray-Scott atlas at 64 queries. The panel shows seed " + b.shown_seed + ", the one whose Frontier d_H is closest to the 12-seed median. Over all 12 seeds the median d_H is " + fmt(z.frontier_med_dH, 3) + " for Frontier and " + fmt(z.zhao_med_dH, 3) + " for single-seed continuation, and mean coverage is " + fmt(z.frontier_mean_lc, 3) + " against " + fmt(z.zhao_mean_lc, 3) + ". The gap is modest on this map.";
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
    var info = setup(byId("measure-canvas"));
    if (!info || !DATA.e6_all_shots) return;
    var ctx = info.ctx, w = info.w, h = info.h;
    var fixedKey = ms.model === "cluster_ising_6q" ? "fixed_z_blind" : "fixed_x_blind";
    var order = [
      { key: fixedKey, label: "Fixed basis", color: COL.slate },
      { key: "random_pauli", label: "Random Pauli", color: COL.violet },
      { key: "shadows", label: "Classical\nshadows", color: COL.cyan },
      { key: "bald_mi", label: "BALD", color: COL.teal },
      { key: "fisher_normal", label: "Normal-Fisher", color: COL.emerald }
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
    var half = (w - 100) / 2;
    panelTitle(ctx, 30, 22, "Sign accuracy (higher is better)");
    panelTitle(ctx, 70 + half, 22, "Mean absolute error (lower is better)");
    drawBars(ctx, { x: 30, y: 34, w: half, h: h - 84 }, accItems, { max: 1.1 });
    drawBars(ctx, { x: 70 + half, y: 34, w: half, h: h - 84 }, errItems, { max: Math.max(0.05, maxErr * 1.15) });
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
