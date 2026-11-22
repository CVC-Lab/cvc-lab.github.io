;(() => {
  'use strict'

  const SVG_NS = 'http://www.w3.org/2000/svg'

  function isReducedMotion() {
    return document.documentElement.dataset.motion === 'reduced'
  }

  function h(tag, attrs, ...children) {
    const node = document.createElement(tag)
    if (attrs) {
      Object.entries(attrs).forEach(([k, v]) => {
        if (v === undefined || v === null || v === false) return
        if (k === 'className') node.className = String(v)
        else if (k === 'textContent') node.textContent = String(v)
        else if (k === 'hidden') node.hidden = Boolean(v)
        else node.setAttribute(k, v === true ? '' : String(v))
      })
    }
    children.flat(Infinity).forEach(child => {
      if (child === null || child === undefined || child === false) return
      node.append(typeof child === 'string' ? document.createTextNode(child) : child)
    })
    return node
  }

  function svgEl(tag, attrs, ...children) {
    const node = document.createElementNS(SVG_NS, tag)
    if (attrs) {
      Object.entries(attrs).forEach(([k, v]) => {
        if (v === undefined || v === null) return
        node.setAttribute(k, String(v))
      })
    }
    children.flat(Infinity).forEach(child => {
      if (child === null || child === undefined || child === false) return
      node.append(typeof child === 'string' ? document.createTextNode(child) : child)
    })
    return node
  }

  function wireTablist(buttons, onSelect) {
    buttons.forEach((btn, i) => {
      btn.addEventListener('click', () => onSelect(i, btn))
      btn.addEventListener('keydown', event => {
        let next
        if (event.key === 'ArrowRight') next = (i + 1) % buttons.length
        if (event.key === 'ArrowLeft') next = (i - 1 + buttons.length) % buttons.length
        if (event.key === 'Home') next = 0
        if (event.key === 'End') next = buttons.length - 1
        if (next === undefined) return
        event.preventDefault()
        buttons[next].focus()
        onSelect(next, buttons[next])
      })
    })
  }

  /* --------------------------------------------------------------------------
   * 1. Animated Numeric Metric Counters
   * ------------------------------------------------------------------------*/
  function initCounters() {
    const nodes = Array.from(document.querySelectorAll('[data-count-target]'))
    if (!nodes.length) return

    function setFormatted(node, val, suffix) {
      const num = Math.round(val).toLocaleString('en-US')
      node.textContent = suffix ? num + suffix : num
    }

    function animateNode(node) {
      if (node.dataset.counted === 'true') return
      node.dataset.counted = 'true'
      const target = Number(node.dataset.countTarget)
      const suffix = node.dataset.countSuffix || ''
      if (!Number.isFinite(target) || isReducedMotion() || typeof requestAnimationFrame !== 'function') {
        setFormatted(node, target, suffix)
        return
      }
      const start = Date.now()
      const duration = 900
      const step = () => {
        const t = Math.min(1, (Date.now() - start) / duration)
        const eased = 1 - Math.pow(1 - t, 3)
        setFormatted(node, target * eased, suffix)
        if (t < 1) requestAnimationFrame(step)
        else setFormatted(node, target, suffix)
      }
      requestAnimationFrame(step)
    }

    if (typeof IntersectionObserver === 'function') {
      const io = new IntersectionObserver(
        entries => {
          entries.forEach(entry => {
            if (entry.isIntersecting) {
              animateNode(entry.target)
              io.unobserve(entry.target)
            }
          })
        },
        { threshold: 0.25 }
      )
      nodes.forEach(n => io.observe(n))
    } else {
      nodes.forEach(animateNode)
    }
  }

  /* --------------------------------------------------------------------------
   * 2. Hub Page: Two-Rail Architecture & Epistemic Spine
   * ------------------------------------------------------------------------*/
  function initProgramArchitecture() {
    const mount = document.querySelector('[data-program-architecture]')
    if (!mount) return

    const layerInfo = {
      all: {
        title: 'All epistemic layers active: observed inputs feed separate spatial and temporal audits',
        body: 'Raw dated observations stay intact on the left, feed two independent evaluations on the right (directionality vs. longitudinal validity), and keep causal mechanism claims marked as open hypotheses.'
      },
      observed: {
        title: 'Observed inputs (t <= t0): dated measurements, missingness and medication state',
        body: 'MDS-UPDRS Part III side sums, bilateral putamen SBR, MoCA, CSF/SAA assays and active LEDD are timestamped at or before the cutoff without leaking follow-up outcomes or imputing unmeasured assays as normal.'
      },
      inferred: {
        title: 'Model inferences: participant-disjoint predictions, concordance estimates and gate verdicts',
        body: 'Paper 2 demonstrates reproducible contralateral correspondence in PPMI (r = 0.676) and S4 (r = 0.551) plus OR = 0.491 side persistence under conflict. Paper 1 clears participant and site splits but fails calendar and PDBP transport gates.'
      },
      hypothesized: {
        title: 'Open biological hypotheses: causal mechanisms and treatment utility remain untested',
        body: 'Neither study establishes individualized treatment selection, molecular disease causation or clinical deployment readiness; future longitudinal and interventional cohorts are required to bridge state coordinates into therapy.'
      }
    }

    let activeLayer = 'all'

    const layers = [
      { id: 'all', label: 'All layers' },
      { id: 'observed', label: 'Observed measurements' },
      { id: 'inferred', label: 'Model inferences' },
      { id: 'hypothesized', label: 'Open hypotheses' }
    ]

    const tabButtons = layers.map((layer, idx) =>
      h('button', {
        className: 'vis-tab',
        type: 'button',
        role: 'tab',
        id: 'epistemic-tab-' + layer.id,
        'aria-controls': 'epistemic-panel',
        'aria-selected': String(idx === 0),
        tabindex: idx === 0 ? '0' : '-1',
        'data-layer': layer.id,
        textContent: layer.label
      })
    )

    const svgHolder = h('div', { className: 'vis-svg-frame' })
    const summaryBox = h('div', { className: 'vis-detail-card', id: 'epistemic-panel', role: 'tabpanel' })
    const summaryTitle = h('strong')
    const summaryBody = h('p')
    summaryBox.append(summaryTitle, summaryBody)

    mount.replaceChildren(
      h('div', { className: 'vis-toolbar', role: 'tablist', 'aria-label': 'Filter by epistemic layer' }, tabButtons),
      svgHolder,
      summaryBox
    )

    function nodeClass(layerName, baseClass) {
      if (activeLayer === 'all') return baseClass
      return activeLayer === layerName ? baseClass + ' is-focused' : baseClass + ' is-dimmed'
    }

    function render() {
      tabButtons.forEach(btn => {
        const isSel = btn.dataset.layer === activeLayer
        btn.setAttribute('aria-selected', String(isSel))
        btn.tabIndex = isSel ? 0 : -1
      })

      const info = layerInfo[activeLayer]
      summaryTitle.textContent = info.title
      summaryBody.textContent = info.body

      const svg = svgEl('svg', {
        viewBox: '0 0 920 390',
        class: 'vis-svg',
        role: 'img',
        'aria-label': 'Diagram connecting dated multimodal inputs to signed dopaminergic direction and sequential validity gates'
      })

      // Column headers
      svg.append(
        svgEl('text', { x: 24, y: 24, class: 'svg-kicker' }, '1. DATED RECORD (t <= t0)'),
        svgEl('text', { x: 350, y: 24, class: 'svg-kicker svg-kicker--brick' }, '2A. SPATIAL DIRECTION RAIL (PAPER 2)'),
        svgEl('text', { x: 350, y: 214, class: 'svg-kicker svg-kicker--teal' }, '2B. VALIDITY-GATE RAIL (PAPER 1)')
      )

      // Flowing connection paths
      const topPath = 'M 250 112 C 300 112, 305 104, 348 104'
      const botPath = 'M 250 264 C 300 264, 305 282, 348 282'
      const bridgePath = 'M 625 178 C 625 196, 625 204, 625 224'

      svg.append(
        svgEl('path', { id: 'hub-rail-a', d: topPath, class: 'svg-flow-wire svg-flow-wire--brick' }),
        svgEl('path', { id: 'hub-rail-b', d: botPath, class: 'svg-flow-wire svg-flow-wire--teal' }),
        svgEl('path', { d: bridgePath, class: 'svg-flow-dashed' })
      )

      // Animated tracer pulses (CSS animated stroke-dashoffset)
      svg.append(
        svgEl('path', { d: topPath, class: 'svg-flow-pulse svg-flow-pulse--brick' }),
        svgEl('path', { d: botPath, class: 'svg-flow-pulse svg-flow-pulse--teal' })
      )

      // Left column: Observed Multimodal Spine
      const leftGroup = svgEl('g', { class: nodeClass('observed', 'epistemic-node') })
      leftGroup.append(svgEl('rect', { x: 24, y: 38, width: 226, height: 326, rx: 8, class: 'svg-panel svg-panel--soft' }))
      const sources = [
        { y: 54, name: 'Clinical motor (MDS-UPDRS III)', meta: '11 paired L/R items + total' },
        { y: 112, name: 'DaT-SPECT Putamen SBR', meta: 'Left & right binding ratios' },
        { y: 170, name: 'Cognition (MoCA)', meta: 'Dated score + slope + age' },
        { y: 228, name: 'CSF, NfL, GCase & SAA', meta: 'Assay context + recency' },
        { y: 286, name: 'LEDD & Exam State', meta: 'Missingness kept explicit' }
      ]
      sources.forEach(s => {
        leftGroup.append(
          svgEl('rect', { x: 38, y: s.y, width: 198, height: 46, rx: 5, class: 'svg-card' }),
          svgEl('circle', { cx: 52, cy: s.y + 18, r: 4, class: 'svg-dot-observed' }),
          svgEl('text', { x: 64, y: s.y + 21, class: 'svg-node-title' }, s.name),
          svgEl('text', { x: 64, y: s.y + 37, class: 'svg-node-sub' }, s.meta)
        )
      })
      leftGroup.append(svgEl('text', { x: 137, y: 350, 'text-anchor': 'middle', class: 'svg-badge-text' }, 'OBSERVED INPUTS ONLY'))
      svg.append(leftGroup)

      // Rail A: Paper 2 (Inferred + Hypothesized box)
      const railAInfer = svgEl('g', { class: nodeClass('inferred', 'epistemic-node') })
      railAInfer.append(
        svgEl('rect', { x: 348, y: 38, width: 374, height: 140, rx: 8, class: 'svg-panel svg-panel--brick' }),
        svgEl('text', { x: 366, y: 63, class: 'svg-node-title' }, 'Signed (R-L)/(R+L) Preserves Contralateral Anatomy'),
        svgEl('text', { x: 366, y: 84, class: 'svg-node-sub' }, 'PPMI (n = 1,367): r = 0.676  |  S4 OFF-state (n = 56): r = 0.551'),
        svgEl('text', { x: 366, y: 104, class: 'svg-node-sub' }, 'Unsigned magnitude collapses signal (r = 0.206 PPMI; 0.058 S4)'),
        svgEl('text', { x: 366, y: 124, class: 'svg-node-sub' }, 'Separates 365 opposite-sign pairs; 12m delta R^2 = +0.018'),
        svgEl('text', { x: 366, y: 144, class: 'svg-node-sub' }, 'Conflict lowers 12m side persistence: OR = 0.491 (95% CI 0.297-0.711)'),
        svgEl('text', { x: 366, y: 165, class: 'svg-badge-text svg-badge-text--teal' }, 'INFERRED ANATOMICAL & LONGITUDINAL EVIDENCE')
      )
      svg.append(railAInfer)

      // Open hypothesis card top-right
      const hypGroup = svgEl('g', { class: nodeClass('hypothesized', 'epistemic-node') })
      hypGroup.append(
        svgEl('rect', { x: 736, y: 38, width: 160, height: 326, rx: 8, class: 'svg-panel svg-panel--hyp' }),
        svgEl('text', { x: 752, y: 66, class: 'svg-node-title' }, 'Open Boundaries'),
        svgEl('text', { x: 752, y: 94, class: 'svg-node-sub' }, 'Causal alpha-synuclein'),
        svgEl('text', { x: 752, y: 112, class: 'svg-node-sub' }, 'propagation path'),
        svgEl('line', { x1: 752, y1: 128, x2: 880, y2: 128, class: 'svg-grid-line' }),
        svgEl('text', { x: 752, y: 152, class: 'svg-node-sub' }, 'Patient-level treatment'),
        svgEl('text', { x: 752, y: 170, class: 'svg-node-sub' }, 'selection & benefit'),
        svgEl('line', { x1: 752, y1: 186, x2: 880, y2: 186, class: 'svg-grid-line' }),
        svgEl('text', { x: 752, y: 210, class: 'svg-node-sub' }, 'Independent prospective'),
        svgEl('text', { x: 752, y: 228, class: 'svg-node-sub' }, 'external multimodal test'),
        svgEl('line', { x1: 752, y1: 244, x2: 880, y2: 244, class: 'svg-grid-line' }),
        svgEl('text', { x: 752, y: 270, class: 'svg-node-sub' }, 'Validated clinical'),
        svgEl('text', { x: 752, y: 288, class: 'svg-node-sub' }, 'digital-twin policy'),
        svgEl('text', { x: 816, y: 348, 'text-anchor': 'middle', class: 'svg-badge-text svg-badge-text--gold' }, 'HYPOTHESIZED / OPEN')
      )
      svg.append(hypGroup)

      // Rail B: Paper 1 Sequential 7 Gates (Inferred)
      const railBInfer = svgEl('g', { class: nodeClass('inferred', 'epistemic-node') })
      railBInfer.append(svgEl('rect', { x: 348, y: 224, width: 374, height: 140, rx: 8, class: 'svg-panel svg-panel--teal' }))
      railBInfer.append(svgEl('text', { x: 366, y: 248, class: 'svg-node-title' }, 'Sequential Claim-Specific Validity Gates (5,404 cutoffs / 1,058 people)'))
      const pills = [
        { label: '1. Time', status: 'PASS', cls: 'pass' },
        { label: '2. People', status: 'PASS', cls: 'pass' },
        { label: '3. Sites', status: 'PASS', cls: 'pass' },
        { label: '4. Size', status: 'INFO', cls: 'warn' },
        { label: '5. 2020+', status: 'FAIL', cls: 'stop' },
        { label: '6. UQ', status: 'ABST', cls: 'warn' },
        { label: '7. PDBP', status: 'FAIL', cls: 'stop' }
      ]
      pills.forEach((p, idx) => {
        const px = 362 + idx * 50
        railBInfer.append(
          svgEl('rect', { x: px, y: 266, width: 44, height: 50, rx: 4, class: 'svg-gate-pill svg-gate-pill--' + p.cls }),
          svgEl('text', { x: px + 22, y: 286, 'text-anchor': 'middle', class: 'svg-pill-title' }, p.label),
          svgEl('text', { x: px + 22, y: 304, 'text-anchor': 'middle', class: 'svg-pill-status svg-pill-status--' + p.cls }, p.status)
        )
      })
      railBInfer.append(
        svgEl('text', { x: 366, y: 334, class: 'svg-node-sub' }, '8,000 synthetic replicates confirm leakage catch (100%) & calendar block (94.75%)'),
        svgEl('text', { x: 366, y: 353, class: 'svg-badge-text svg-badge-text--teal' }, 'INFERRED VALIDITY BOUNDARIES')
      )
      svg.append(railBInfer)

      svgHolder.replaceChildren(svg)
    }

    wireTablist(tabButtons, idx => {
      activeLayer = layers[idx].id
      render()
    })
    render()
  }

  /* --------------------------------------------------------------------------
   * 3. Paper 1: Interactive 7-Gate Decision Pathway & Stress-Test Simulator
   * ------------------------------------------------------------------------*/
  function initGateSimulator() {
    const mount = document.querySelector('[data-gate-simulator]')
    if (!mount) return

    const scenarios = {
      ppmi: {
        label: 'PPMI Benchmark (1,058 / 5,404)',
        summary: 'Real longitudinal cohort: clears internal splits (delta R^2 = +0.015), stays below the 0.020 threshold, fails post-2020 calendar & PDBP transport.',
        naiveRate: null,
        gateRate: null,
        gates: [
          { short: 'Chronology', status: 'PASS', cls: 'pass', q: 'Did every predictor strictly precede follow-up?', metric: 'Future-only spine; 9-15m window', rule: 'Required precondition', verdict: 'Pass: zero post-cutoff leakage.' },
          { short: 'Participant', status: 'PASS', cls: 'pass', q: 'Does internal increment survive participant-held-out folds?', metric: 'delta R^2 = +0.015 (0.006 to 0.025); delta MAE = -0.060', rule: '95% cluster CI > 0', verdict: 'Pass internally (1,058 participants).' },
          { short: 'Site', status: 'PASS', cls: 'pass', q: 'Does signal hold across 52 unseen acquisition sites?', metric: 'n = 951; delta R^2 = +0.015 (0.006 to 0.024)', rule: '52-site held-out check', verdict: 'Pass: not driven by one imaging center.' },
          { short: 'Magnitude', status: 'INFO', cls: 'warn', q: 'Is effect large enough for clinical promotion?', metric: 'delta R^2 = 0.015 < 0.020 gate; 0.060 vs 3-6 pt MCID', rule: 'delta R^2 >= 0.020 & MCID', verdict: 'Information only: below promotion threshold.' },
          { short: 'Calendar', status: 'FAIL', cls: 'stop', q: 'Does frozen biological signal survive 2020-onward enrollees?', metric: 'Pre-2020 -> 442 later: delta R^2 = +0.005 (-0.023 to 0.033)', rule: 'Positive post-2020 CI', verdict: 'Fail: biological increment disappears after 2020.' },
          { short: 'Select. UQ', status: 'ABST', cls: 'warn', q: 'Does source-aware uncertainty rank lower-error cases?', metric: 'Coverage 90.6% (width 47.82); delta AURC = -0.027 -> +0.054', rule: 'Coverage >= 87% + AURC rank', verdict: 'Abstain: valid coverage, unstable error selection.' },
          { short: 'PDBP Ext.', status: 'FAIL', cls: 'stop', q: 'Does model transport externally (n = 77 recal / 156 test)?', metric: 'Clinical MAE 5.882 vs 5.860 ref; 0/139 DaTSCAN overlap', rule: 'Beat mean ref & overlap', verdict: 'Fail: no clinical gain and no imaging cohort overlap.' }
        ]
      },
      nullEffect: {
        label: 'Sim: Null Effect (2,000)',
        summary: 'Zero true source signal across 2,000 synthetic cohorts: strict gates halve false promotion from 0.80% (naive) down to 0.35%.',
        naiveRate: 0.80,
        gateRate: 0.35,
        gates: [
          { short: 'Chronology', status: 'PASS', cls: 'pass', q: 'Time-valid synthetic splits?', metric: '2,000 independent synthetic series', rule: 'Strict causal cutoff', verdict: 'Pass: synthetic generation is future-blind.' },
          { short: 'Participant', status: '0.8%', cls: 'pass', q: 'Naive internal false positive rate?', metric: '0.80% naive spurious promotions', rule: '95% internal CI > 0', verdict: 'Filtered further by full downstream gates.' },
          { short: 'Site', status: 'CHECK', cls: 'pass', q: 'Cross-split consistency enforced?', metric: 'No spurious center confounding', rule: 'Disjoint cohort roles', verdict: 'Check enforced.' },
          { short: 'Magnitude', status: 'NULL', cls: 'warn', q: 'True source-risk effect in DGP?', metric: 'beta = 0.00 across 200-800 participants', rule: 'True null condition', verdict: 'Null regime: any promotion is false discovery.' },
          { short: 'Calendar', status: 'GUARD', cls: 'pass', q: 'Temporal check blocks one-off noise?', metric: 'Reduces naive false promotion by >50%', rule: 'Calendar sign agreement', verdict: 'Additional filter active.' },
          { short: 'Select. UQ', status: '0.35%', cls: 'pass', q: 'Final complete-gate promotion rate?', metric: '0.35% (95% Wilson CI) vs 0.80% naive', rule: 'Nominal <= 0.05 control', verdict: 'Controlled: 99.65% of null cohorts rejected.' },
          { short: 'Outcome', status: 'PASS', cls: 'pass', q: 'Net gate behavior under null?', metric: '7 of 2,000 promoted cleanly bounded', rule: 'False-promotion guardrail', verdict: 'Pass: preserves tight Type-I error control.' }
        ]
      },
      stable: {
        label: 'Sim: Stable Effect (2,000)',
        summary: 'Genuine stable source-risk signal (slopes 0.30, 0.55, 0.80): full complete gate retains 68.6% discovery power without leaking false positives.',
        naiveRate: 71.0,
        gateRate: 68.6,
        gates: [
          { short: 'Chronology', status: 'PASS', cls: 'pass', q: 'Pre-cutoff synthetic timing preserved?', metric: '2,000 cohorts with 2-4 visits', rule: 'Strict chronology', verdict: 'Pass.' },
          { short: 'Participant', status: 'PASS', cls: 'pass', q: 'Disjoint residual, calibration & test splits?', metric: 'Separated participant IDs across all roles', rule: 'Zero ID overlap', verdict: 'Pass.' },
          { short: 'Site', status: 'PASS', cls: 'pass', q: 'Signal invariant across cohorts?', metric: 'Stable generating slope (0.30 / 0.55 / 0.80)', rule: 'Consistent structure', verdict: 'Pass.' },
          { short: 'Magnitude', status: 'SIGNAL', cls: 'pass', q: 'AURC improves over reference?', metric: 'Upper 95% CI favors source-aware UQ', rule: 'AUROC/AURC directional bound', verdict: 'Signal cleared when sample size & SNR permit.' },
          { short: 'Calendar', status: 'PASS', cls: 'pass', q: 'Does effect hold in shifted calendar cohort?', metric: 'Positive effect preserved in temporal test', rule: 'No reversal allowed', verdict: 'Pass.' },
          { short: 'Select. UQ', status: '68.6%', cls: 'pass', q: 'Power retained after all gates?', metric: '68.6% of stable-effect cohorts promoted', rule: 'All 4 criteria met', verdict: 'Promoted cleanly (vs ~31% missed due to finite noise).' },
          { short: 'Outcome', status: 'PROMO', cls: 'pass', q: 'Net benchmark verdict?', metric: 'High power preserved when biology holds', rule: 'Complete gate agreement', verdict: 'Pass: demonstrates sensitivity to real signal.' }
        ]
      },
      leakage: {
        label: 'Sim: Leakage (2,000)',
        summary: 'Deliberate participant-ID reuse across roles inflates naive promotion to 94.7%; explicit ID intersection detection blocks 100% at Gate 2.',
        naiveRate: 94.7,
        gateRate: 0.0,
        gates: [
          { short: 'Chronology', status: 'PASS', cls: 'pass', q: 'Cutoffs still look pre-outcome on paper?', metric: '2,000 cohorts (>=6 visits under leakage)', rule: 'Timestamp ordering', verdict: 'Timestamps alone miss shared participant IDs.' },
          { short: 'Participant', status: 'BLOCK', cls: 'stop', q: 'Does any participant appear across fit, cal & test?', metric: 'Naive rule promotes 94.7% -> Overlap gate catches 100%', rule: 'Intersection == 0 required', verdict: 'Blocked 100%: zero leaked cohorts pass Participant Gate.' },
          { short: 'Site', status: 'STOP', cls: 'stop', q: 'Downstream gates reached?', metric: 'Halted prior to downstream claim promotion', rule: 'Sequential gating', verdict: 'Stopped cleanly.' },
          { short: 'Magnitude', status: 'STOP', cls: 'stop', q: 'Memorized participant residual ignored', metric: 'Apparent AURC gain is pure participant fingerprint', rule: 'Gate aborted', verdict: 'Rejected as overfitting.' },
          { short: 'Calendar', status: 'STOP', cls: 'stop', q: 'Downstream check halted', metric: 'Pipeline halts at Participant check', rule: 'Sequential gating', verdict: 'Blocked.' },
          { short: 'Select. UQ', status: '0.0%', cls: 'stop', q: 'Final full-gate promotion rate?', metric: '0.0% promoted (vs 94.7% naive internal rule)', rule: 'Overlap prohibition', verdict: '100% leakage suppression verified.' },
          { short: 'Outcome', status: 'SAFE', cls: 'pass', q: 'Why this test matters?', metric: 'Repeated clinical visits leak unless grouped', rule: 'Participant-cluster discipline', verdict: 'Safeguard verified across 2,000 replicates.' }
        ]
      },
      reversal: {
        label: 'Sim: Calendar Reversal (2,000)',
        summary: 'Post-cutoff reversal (-1x, -0.5x, 0x effect): naive internal rule promotes 71.1%; calendar check rejects 94.75% (5.25% pass rate remaining).',
        naiveRate: 71.1,
        gateRate: 5.25,
        gates: [
          { short: 'Chronology', status: 'PASS', cls: 'pass', q: 'Baseline timestamps precede follow-up?', metric: 'Yes in both earlier and later cohorts', rule: 'Pre-cutoff timestamps', verdict: 'Pass.' },
          { short: 'Participant', status: 'PASS', cls: 'pass', q: 'No shared participants across folds?', metric: 'Participants separated cleanly across roles', rule: 'Disjoint participant sets', verdict: 'Naive internal rule promotes 71.1% here.' },
          { short: 'Site', status: 'PASS', cls: 'pass', q: 'Internal cross-split check passed?', metric: 'Internal AURC looks favorable before calendar test', rule: 'Internal criterion', verdict: 'Internal performance misleads when regime shifts.' },
          { short: 'Magnitude', status: 'PASS', cls: 'pass', q: 'Internal effect size looks promising', metric: 'Strong internal signal before 2020 boundary', rule: 'Pre-shift estimate', verdict: 'Passes internal threshold.' },
          { short: 'Calendar', status: '94.8%X', cls: 'stop', q: 'Does frozen effect survive regime reversal (-1x/-0.5x/0)?', metric: '94.75% rejected (only 5.25% pass from finite noise)', rule: 'Same sign in temporal test', verdict: 'Caught 94.75% of reversals; empirical safeguard, not infallible.' },
          { short: 'Select. UQ', status: '5.25%', cls: 'stop', q: 'Remaining false promotion rate?', metric: 'Reduced from 71.1% (naive) to 5.25% (95% CI 4.36-6.32%)', rule: 'Temporal direction match', verdict: 'Major reduction in shifted-regime false promotion.' },
          { short: 'Outcome', status: 'GUARD', cls: 'warn', q: 'Key methodological lesson?', metric: '5.25% finite-sample residual pass risk stays nonzero', rule: 'Honest reporting boundary', verdict: 'Safeguard works well, requires external check too.' }
        ]
      }
    }

    let currentKey = 'ppmi'
    let selectedGate = 4
    let pulseTick = 0

    const scenarioKeys = Object.keys(scenarios)
    const tabs = scenarioKeys.map((key, idx) =>
      h('button', {
        className: 'vis-tab',
        type: 'button',
        role: 'tab',
        id: 'gate-scen-' + key,
        'aria-selected': String(idx === 0),
        tabindex: idx === 0 ? '0' : '-1',
        'data-scenario': key,
        textContent: scenarios[key].label
      })
    )

    const replayBtn = h('button', { className: 'vis-btn', type: 'button', textContent: 'Replay gate pulse' })
    const introP = h('p', { className: 'vis-summary-line' })
    const svgBox = h('div', { className: 'vis-svg-frame' })
    const detailCard = h('div', { className: 'vis-detail-card vis-detail-grid' })

    mount.replaceChildren(
      h('div', { className: 'vis-toolbar-row' }, h('div', { className: 'vis-toolbar', role: 'tablist', 'aria-label': 'Select cohort or simulation scenario' }, tabs), replayBtn),
      introP,
      svgBox,
      detailCard
    )

    function render() {
      const sc = scenarios[currentKey]
      introP.textContent = sc.summary
      tabs.forEach(btn => {
        const sel = btn.dataset.scenario === currentKey
        btn.setAttribute('aria-selected', String(sel))
        btn.tabIndex = sel ? 0 : -1
      })

      const gData = sc.gates[selectedGate]
      detailCard.replaceChildren(
        h('div', null, h('strong', { textContent: 'Gate ' + (selectedGate + 1) + ': ' + gData.short + ' [' + gData.status + ']' }), h('p', { textContent: gData.q })),
        h('div', null, h('strong', { textContent: 'Empirical Evidence' }), h('p', { textContent: gData.metric })),
        h('div', null, h('strong', { textContent: 'Decision Rule & Verdict' }), h('p', { textContent: gData.rule + ' — ' + gData.verdict }))
      )

      const height = sc.naiveRate !== null ? 295 : 210
      const svg = svgEl('svg', {
        viewBox: '0 0 920 ' + height,
        class: 'vis-svg',
        role: 'img',
        'aria-label': 'Seven-step validity gate flow for ' + sc.label
      })

      // Connector wires across the 7 horizontal cards
      for (let i = 0; i < 6; i++) {
        const x1 = 114 + i * 130
        const x2 = 144 + i * 130
        const gNext = sc.gates[i + 1]
        const stopped = gNext.cls === 'stop'
        svg.append(
          svgEl('line', {
            x1,
            y1: 92,
            x2,
            y2: 92,
            class: stopped ? 'svg-wire-stop' : 'svg-wire-ok'
          })
        )
        if (!isReducedMotion() && !stopped) {
          svg.append(
            svgEl('line', {
              x1,
              y1: 92,
              x2,
              y2: 92,
              class: 'svg-wire-pulse svg-wire-pulse--delay-' + (i % 3)
            })
          )
        }
      }

      sc.gates.forEach((gate, i) => {
        const cx = 68 + i * 130
        const isSelected = i === selectedGate
        const gEl = svgEl('g', {
          class: 'svg-gate-node' + (isSelected ? ' is-selected' : ''),
          role: 'button',
          tabindex: '0',
          'aria-label': 'Inspect Gate ' + (i + 1) + ' ' + gate.short + ': ' + gate.status
        })
        gEl.append(
          svgEl('rect', {
            x: cx - 50,
            y: 44,
            width: 100,
            height: 96,
            rx: 8,
            class: 'svg-gate-box svg-gate-box--' + gate.cls + (isSelected ? ' is-selected' : '')
          }),
          svgEl('circle', { cx: cx - 32, cy: 62, r: 10, class: 'svg-step-badge svg-step-badge--' + gate.cls }),
          svgEl('text', { x: cx - 32, y: 66, 'text-anchor': 'middle', class: 'svg-step-num' }, String(i + 1)),
          svgEl('text', { x: cx + 4, y: 90, 'text-anchor': 'middle', class: 'svg-node-title' }, gate.short),
          svgEl('rect', { x: cx - 34, y: 106, width: 68, height: 22, rx: 4, class: 'svg-status-chip svg-status-chip--' + gate.cls }),
          svgEl('text', { x: cx, y: 121, 'text-anchor': 'middle', class: 'svg-status-chip-text' }, gate.status)
        )
        const pick = () => {
          selectedGate = i
          render()
        }
        gEl.addEventListener('click', pick)
        gEl.addEventListener('keydown', e => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            pick()
          }
        })
        svg.append(gEl)
      })

      svg.append(svgEl('text', { x: 18, y: 168, class: 'svg-hint-text' }, 'Click any gate node to inspect its empirical evidence, CI, and boundary. (Run pulse #' + pulseTick + ')'))

      // Simulation Naive vs Full Gate Promotion Comparison Bar
      if (sc.naiveRate !== null) {
        const barW = 540
        svg.append(
          svgEl('rect', { x: 18, y: 186, width: 884, height: 92, rx: 8, class: 'svg-panel svg-panel--soft' }),
          svgEl('text', { x: 34, y: 210, class: 'svg-node-title' }, 'Simulation Promotion Comparison (2,000 Replicates)'),
          svgEl('text', { x: 34, y: 236, class: 'svg-node-sub' }, 'Naive internal rule'),
          svgEl('rect', { x: 196, y: 223, width: barW, height: 16, rx: 4, class: 'svg-bar-track' }),
          svgEl('rect', { x: 196, y: 223, width: Math.max(3, (sc.naiveRate / 100) * barW).toFixed(1), height: 16, rx: 4, class: 'svg-bar-naive' }),
          svgEl('text', { x: 748, y: 236, class: 'svg-node-title' }, sc.naiveRate.toFixed(sc.naiveRate < 5 ? 2 : 1) + '%'),
          svgEl('text', { x: 34, y: 264, class: 'svg-node-sub' }, 'Full complete gate'),
          svgEl('rect', { x: 196, y: 251, width: barW, height: 16, rx: 4, class: 'svg-bar-track' }),
          svgEl('rect', { x: 196, y: 251, width: Math.max(3, (sc.gateRate / 100) * barW).toFixed(1), height: 16, rx: 4, class: 'svg-bar-gate' }),
          svgEl('text', { x: 748, y: 264, class: 'svg-node-title' }, sc.gateRate.toFixed(sc.gateRate < 10 ? 2 : 1) + '%')
        )
      }

      svgBox.replaceChildren(svg)
    }

    wireTablist(tabs, idx => {
      currentKey = scenarioKeys[idx]
      selectedGate = currentKey === 'leakage' ? 1 : currentKey === 'reversal' ? 4 : currentKey === 'ppmi' ? 4 : 5
      render()
    })

    replayBtn.addEventListener('click', () => {
      pulseTick += 1
      render()
    })

    render()
  }

  /* --------------------------------------------------------------------------
   * 4. Paper 1: Enrollment-Era Shift & Coverage-vs-Selection Visualizer
   * ------------------------------------------------------------------------*/
  function initEraUqExplorer() {
    const mount = document.querySelector('[data-era-uq-explorer]')
    if (!mount) return

    let view = 'era'
    const viewButtons = [
      { id: 'era', label: 'Enrollment-Era Shift (2019 vs. 2020+)' },
      { id: 'uq', label: 'Coverage vs. Selective Risk (AURC)' }
    ].map((item, idx) =>
      h('button', {
        className: 'vis-tab',
        type: 'button',
        role: 'tab',
        'aria-selected': String(idx === 0),
        tabindex: idx === 0 ? '0' : '-1',
        'data-view': item.id,
        textContent: item.label
      })
    )

    const svgBox = h('div', { className: 'vis-svg-frame' })
    const noteBox = h('div', { className: 'vis-detail-card' })
    mount.replaceChildren(h('div', { className: 'vis-toolbar', role: 'tablist', 'aria-label': 'Select validation diagnostic' }, viewButtons), svgBox, noteBox)

    function render() {
      viewButtons.forEach(btn => {
        const active = btn.dataset.view === view
        btn.setAttribute('aria-selected', String(active))
        btn.tabIndex = active ? 0 : -1
      })

      const svg = svgEl('svg', { viewBox: '0 0 880 310', class: 'vis-svg', role: 'img', 'aria-label': view === 'era' ? 'Enrollment era documentation shift chart' : 'Risk coverage curve comparing clinical and source-aware uncertainty' })

      if (view === 'era') {
        svg.append(
          svgEl('text', { x: 24, y: 26, class: 'svg-kicker svg-kicker--teal' }, 'OPERATIONAL ERA SHIFT: THROUGH 2019 (N = 616) VS. 2020 ONWARD (N = 442)'),
          svgEl('rect', { x: 560, y: 12, width: 12, height: 12, rx: 2, class: 'svg-bar-era-old' }),
          svgEl('text', { x: 578, y: 22, class: 'svg-node-sub' }, 'Through 2019'),
          svgEl('rect', { x: 700, y: 12, width: 12, height: 12, rx: 2, class: 'svg-bar-era-new' }),
          svgEl('text', { x: 718, y: 22, class: 'svg-node-sub' }, '2020 onward')
        )

        const rows = [
          { name: 'MoCA slope recorded', oldVal: 75.3, newVal: 42.0, oldLbl: '75.3%', newLbl: '42.0% (-33.3 pts)' },
          { name: 'Active LEDD recorded', oldVal: 93.3, newVal: 76.5, oldLbl: '93.3%', newLbl: '76.5% (-16.8 pts)' },
          { name: 'DaT-SPECT recorded', oldVal: 97.0, newVal: 98.1, oldLbl: '97.0%', newLbl: '98.1% (+1.1 pts)' },
          { name: 'Prior visits (norm. /6)', oldVal: 81.3, newVal: 52.8, oldLbl: '4.88 visits', newLbl: '3.17 visits (SMD -1.91)' }
        ]
        rows.forEach((row, idx) => {
          const y0 = 56 + idx * 58
          const maxW = 460
          svg.append(
            svgEl('text', { x: 24, y: y0 + 18, class: 'svg-node-title' }, row.name),
            svgEl('rect', { x: 210, y: y0, width: maxW, height: 14, rx: 3, class: 'svg-bar-track' }),
            svgEl('rect', { x: 210, y: y0, width: ((row.oldVal / 100) * maxW).toFixed(1), height: 14, rx: 3, class: 'svg-bar-era-old' }),
            svgEl('text', { x: 682, y: y0 + 11, class: 'svg-node-sub' }, row.oldLbl),
            svgEl('rect', { x: 210, y: y0 + 19, width: maxW, height: 14, rx: 3, class: 'svg-bar-track' }),
            svgEl('rect', { x: 210, y: y0 + 19, width: ((row.newVal / 100) * maxW).toFixed(1), height: 14, rx: 3, class: 'svg-bar-era-new' }),
            svgEl('text', { x: 682, y: y0 + 30, class: 'svg-node-sub svg-node-sub--brick' }, row.newLbl)
          )
        })

        noteBox.replaceChildren(
          h('strong', { textContent: 'Era classifier AUC = 0.978 (95% CI 0.969-0.987): protocol shifts mimic signal' }),
          h('p', {
            textContent:
              'After freezing weights before 1 January 2020, biological values lost statistical support (delta R^2 = +0.005, CI -0.023 to +0.033) while observation-process features alone retained delta R^2 = +0.009 due to post-2020 capture changes.'
          })
        )
      } else {
        svg.append(svgEl('text', { x: 24, y: 26, class: 'svg-kicker svg-kicker--brick' }, 'SELECTIVE RISK CURVES ACROSS RETAINED COHORT FRACTION (50% TO 100%)'))
        const left = 80
        const right = 540
        const top = 48
        const bottom = 250
        const rets = [100, 90, 80, 70, 50]
        const clin = [6.772, 6.637, 6.526, 6.391, 6.207]
        const src = [6.772, 6.614, 6.478, 6.396, 6.129]
        const px = r => left + ((100 - r) / 50) * (right - left)
        const py = m => bottom - ((m - 6.0) / 0.9) * (bottom - top)

        ;[6.1, 6.3, 6.5, 6.7, 6.9].forEach(tick => {
          svg.append(
            svgEl('line', { x1: left, x2: right, y1: py(tick), y2: py(tick), class: 'svg-grid-line' }),
            svgEl('text', { x: left - 10, y: py(tick) + 4, 'text-anchor': 'end', class: 'svg-axis-label' }, tick.toFixed(1))
          )
        })
        rets.forEach(r =>
          svg.append(svgEl('text', { x: px(r), y: bottom + 22, 'text-anchor': 'middle', class: 'svg-axis-label' }, r + '%'))
        )
        svg.append(
          svgEl('text', { x: (left + right) / 2, y: bottom + 44, 'text-anchor': 'middle', class: 'svg-axis-label' }, 'Retained predictions (ordered lowest to highest uncertainty)'),
          svgEl('polyline', { points: rets.map((r, i) => px(r).toFixed(1) + ',' + py(clin[i]).toFixed(1)).join(' '), fill: 'none', class: 'svg-curve-clin' }),
          svgEl('polyline', { points: rets.map((r, i) => px(r).toFixed(1) + ',' + py(src[i]).toFixed(1)).join(' '), fill: 'none', class: 'svg-curve-src' })
        )
        rets.forEach((r, i) => {
          svg.append(
            svgEl('circle', { cx: px(r), cy: py(clin[i]), r: 4, class: 'svg-dot-clin' }),
            svgEl('circle', { cx: px(r), cy: py(src[i]), r: 4, class: 'svg-dot-src' })
          )
        })

        // Right summary box
        svg.append(
          svgEl('rect', { x: 576, y: 48, width: 280, height: 214, rx: 8, class: 'svg-panel svg-panel--soft' }),
          svgEl('text', { x: 594, y: 74, class: 'svg-node-title' }, 'Coverage != Selective Ranking'),
          svgEl('text', { x: 594, y: 102, class: 'svg-node-sub' }, 'Clinical AURC: 6.465'),
          svgEl('text', { x: 594, y: 122, class: 'svg-node-sub' }, 'Source-aware AURC: 6.437'),
          svgEl('text', { x: 594, y: 144, class: 'svg-node-sub svg-node-sub--brick' }, 'Internal delta AURC: -0.027 [-0.092, +0.036]'),
          svgEl('text', { x: 594, y: 164, class: 'svg-node-sub svg-node-sub--brick' }, 'Post-2020 calendar: +0.054 (reversed)'),
          svgEl('line', { x1: 594, y1: 180, x2: 836, y2: 180, class: 'svg-grid-line' }),
          svgEl('text', { x: 594, y: 204, class: 'svg-node-sub' }, '90% participant coverage: 90.6% (row 97.7%)'),
          svgEl('text', { x: 594, y: 224, class: 'svg-node-sub' }, 'Mean interval width: 47.82 pts (5.1x SD)'),
          svgEl('text', { x: 594, y: 246, class: 'svg-badge-text svg-badge-text--gold' }, 'VERDICT: ABSTAIN')
        )

        noteBox.replaceChildren(
          h('strong', { textContent: 'Participant-grouped conformal intervals calibrate width without isolating a low-error group' }),
          h('p', {
            textContent:
              'Intervals cover all cutoffs for 90.6% of participants because they widen to 47.82 MDS-UPDRS III points, while residual uncertainty scores overlap with the clinical baseline internally and reverse sign after 2020.'
          })
        )
      }

      svgBox.replaceChildren(svg)
    }

    wireTablist(viewButtons, idx => {
      view = idx === 0 ? 'era' : 'uq'
      render()
    })
    render()
  }

  /* --------------------------------------------------------------------------
   * 5. Paper 2: Interactive Contralateral Nigrostriatal Pathway Explorer
   * ------------------------------------------------------------------------*/
  function initPathwayExplorer() {
    const mount = document.querySelector('[data-pathway-explorer]')
    if (!mount) return

    const cases = {
      A: {
        label: 'Case A: Concordant (+/+)',
        lPut: 0.62, rPut: 1.07, putSigned: '+0.266',
        lCau: 1.82, rCau: 2.19, cauSigned: '+0.092',
        lMot: 9, rMot: 11, motSigned: '+0.100',
        status: 'CONCORDANT', cls: 'pass',
        affectedBrain: 'left', affectedBody: 'right',
        ridgeSigned: '+0.249', ridgeClin: '+0.106', cqrMed: '+0.170 [-1.000, +0.549]', observed: '0.000',
        summary: 'Lower left putamen binding (0.62 vs 1.07) maps contralaterally across the descending tract to greater right-body motor burden (11 vs 9). At 12 months, clinical balance returned to 0.000.'
      },
      B: {
        label: 'Case B: Mirror (-/-)',
        lPut: 1.26, rPut: 0.56, putSigned: '-0.385',
        lCau: 2.43, rCau: 2.19, cauSigned: '-0.052',
        lMot: 6, rMot: 2, motSigned: '-0.500',
        status: 'MIRROR CONCORDANT', cls: 'pass',
        affectedBrain: 'right', affectedBody: 'left',
        ridgeSigned: '-0.472', ridgeClin: '-0.322', cqrMed: '-0.443 [-1.000, -0.089]', observed: '-0.500',
        summary: 'Lower right putamen binding (0.56 vs 1.26) maps contralaterally to left-body motor burden (6 vs 2). Signed imaging shifted the 12-month forecast to -0.472 near the -0.500 outcome.'
      },
      C: {
        label: 'Case C: Near-Symmetric (Weak DaT)',
        lPut: 0.58, rPut: 0.57, putSigned: '-0.009',
        lCau: 1.19, rCau: 1.73, cauSigned: '+0.185',
        lMot: 1, rMot: 11, motSigned: '+0.833',
        status: 'NEAR-SYMMETRIC PUTAMEN', cls: 'warn',
        affectedBrain: 'none', affectedBody: 'right',
        ridgeSigned: '+0.538', ridgeClin: '+0.647', cqrMed: '+0.603 [-1.000, +1.000]', observed: '0.000',
        summary: 'Putamen binding is nearly balanced (0.58 vs 0.57; |-0.009| <= 0.03) despite marked right-body motor signs (11 vs 1). Positive caudate asymmetry (+0.185) is shown as regional context only.'
      },
      D: {
        label: 'Case D: Conflict (+/-)',
        lPut: 0.15, rPut: 0.76, putSigned: '+0.670',
        lCau: 2.12, rCau: 2.28, cauSigned: '+0.036',
        lMot: 12, rMot: 9, motSigned: '-0.143',
        status: 'DIRECTIONAL CONFLICT', cls: 'stop',
        affectedBrain: 'left', affectedBody: 'left',
        ridgeSigned: '+0.333', ridgeClin: '-0.073', cqrMed: '-0.031 [-1.000, +0.333]', observed: '+0.143',
        summary: 'Severe left putamen loss (0.15 vs 0.76; ratio +0.670) coexists with ipsilateral left-body motor predominance (12 vs 9; -0.143), exposing baseline conflict before follow-up reversed to +0.143.'
      }
    }

    let currentCase = 'A'
    let showCaudate = false
    const caseKeys = Object.keys(cases)

    const caseTabs = caseKeys.map((k, idx) =>
      h('button', {
        className: 'vis-tab',
        type: 'button',
        role: 'tab',
        'aria-selected': String(idx === 0),
        tabindex: idx === 0 ? '0' : '-1',
        'data-path-case': k,
        textContent: cases[k].label
      })
    )
    const caudateBtn = h('button', {
      className: 'vis-btn',
      type: 'button',
      'aria-pressed': 'false',
      textContent: 'Include Caudate Context'
    })

    const layoutGrid = h('div', { className: 'vis-split-layout' })
    const svgFrame = h('div', { className: 'vis-svg-frame' })
    const sideCard = h('div', { className: 'vis-side-panel' })
    layoutGrid.append(svgFrame, sideCard)
    mount.replaceChildren(h('div', { className: 'vis-toolbar-row' }, h('div', { className: 'vis-toolbar', role: 'tablist', 'aria-label': 'Select contralateral pathway case' }, caseTabs), caudateBtn), layoutGrid)

    function render() {
      const c = cases[currentCase]
      caseTabs.forEach(btn => {
        const sel = btn.dataset.pathCase === currentCase
        btn.setAttribute('aria-selected', String(sel))
        btn.tabIndex = sel ? 0 : -1
      })
      caudateBtn.setAttribute('aria-pressed', String(showCaudate))

      const svg = svgEl('svg', { viewBox: '0 0 600 350', class: 'vis-svg', role: 'img', 'aria-label': 'Contralateral pathway schematic for ' + c.label })

      // Brain outline boxes (Left and Right hemispheres)
      svg.append(
        svgEl('text', { x: 300, y: 20, 'text-anchor': 'middle', class: 'svg-kicker svg-kicker--teal' }, 'BRAIN STRIATUM -> DECUSSATING TRACT -> BODY MOTOR SIGN'),
        svgEl('rect', { x: 40, y: 34, width: 220, height: 112, rx: 14, class: 'svg-panel ' + (c.affectedBrain === 'left' ? 'svg-hemi-affected' : 'svg-hemi-normal') }),
        svgEl('rect', { x: 340, y: 34, width: 220, height: 112, rx: 14, class: 'svg-panel ' + (c.affectedBrain === 'right' ? 'svg-hemi-affected' : 'svg-hemi-normal') }),
        svgEl('text', { x: 150, y: 54, 'text-anchor': 'middle', class: 'svg-node-title' }, 'Left Hemisphere (Putamen)'),
        svgEl('text', { x: 450, y: 54, 'text-anchor': 'middle', class: 'svg-node-title' }, 'Right Hemisphere (Putamen)'),
        svgEl('ellipse', { cx: 150, cy: 84, rx: 52, ry: 18, class: c.affectedBrain === 'left' ? 'svg-putamen-low' : 'svg-putamen-ok' }),
        svgEl('ellipse', { cx: 450, cy: 84, rx: 52, ry: 18, class: c.affectedBrain === 'right' ? 'svg-putamen-low' : 'svg-putamen-ok' }),
        svgEl('text', { x: 150, y: 89, 'text-anchor': 'middle', class: 'svg-sbr-val' }, 'SBR ' + c.lPut.toFixed(2)),
        svgEl('text', { x: 450, y: 89, 'text-anchor': 'middle', class: 'svg-sbr-val' }, 'SBR ' + c.rPut.toFixed(2))
      )

      if (showCaudate) {
        svg.append(
          svgEl('text', { x: 150, y: 120, 'text-anchor': 'middle', class: 'svg-node-sub' }, 'Caudate SBR: ' + c.lCau.toFixed(2)),
          svgEl('text', { x: 450, y: 120, 'text-anchor': 'middle', class: 'svg-node-sub' }, 'Caudate SBR: ' + c.rCau.toFixed(2)),
          svgEl('text', { x: 300, y: 122, 'text-anchor': 'middle', class: 'svg-node-sub' }, 'Caudate ratio: ' + c.cauSigned)
        )
      } else {
        svg.append(
          svgEl('text', { x: 150, y: 122, 'text-anchor': 'middle', class: 'svg-node-sub' }, c.affectedBrain === 'left' ? 'Lower binding side' : c.affectedBrain === 'none' ? 'Near-symmetric' : 'Higher binding side'),
          svgEl('text', { x: 450, y: 122, 'text-anchor': 'middle', class: 'svg-node-sub' }, c.affectedBrain === 'right' ? 'Lower binding side' : c.affectedBrain === 'none' ? 'Near-symmetric' : 'Higher binding side')
        )
      }

      svg.append(
        svgEl('rect', { x: 224, y: 132, width: 152, height: 24, rx: 4, class: 'svg-ratio-pill' }),
        svgEl('text', { x: 300, y: 148, 'text-anchor': 'middle', class: 'svg-badge-text' }, 'Putamen Signed: ' + c.putSigned)
      )

      // Crossing contralateral tracts: L Brain -> R Body (right side) & R Brain -> L Body (left side)
      const leftToRightPath = 'M 150 156 C 150 205, 450 185, 450 236'
      const rightToLeftPath = 'M 450 156 C 450 205, 150 185, 150 236'
      const lClass = c.affectedBrain === 'left' ? (c.status === 'DIRECTIONAL CONFLICT' ? 'svg-tract-conflict' : 'svg-tract-active') : 'svg-tract-quiet'
      const rClass = c.affectedBrain === 'right' ? 'svg-tract-active' : 'svg-tract-quiet'

      svg.append(
        svgEl('path', { d: leftToRightPath, class: lClass }),
        svgEl('path', { d: rightToLeftPath, class: rClass })
      )
      if (!isReducedMotion()) {
        if (c.affectedBrain === 'left' || c.affectedBrain === 'none') {
          svg.append(svgEl('path', { d: leftToRightPath, class: c.status === 'DIRECTIONAL CONFLICT' ? 'svg-flow-pulse svg-flow-pulse--brick' : 'svg-flow-pulse svg-flow-pulse--teal' }))
        }
        if (c.affectedBrain === 'right' || c.affectedBrain === 'none') {
          svg.append(svgEl('path', { d: rightToLeftPath, class: 'svg-flow-pulse svg-flow-pulse--teal' }))
        }
      }

      svg.append(
        svgEl('rect', { x: 228, y: 184, width: 144, height: 24, rx: 4, class: 'svg-panel svg-panel--soft' }),
        svgEl('text', { x: 300, y: 200, 'text-anchor': 'middle', class: 'svg-node-sub' }, c.status === 'DIRECTIONAL CONFLICT' ? 'Ipsilateral / Conflicting' : 'Contralateral Crossing')
      )

      // Bottom Body Boxes: Left Body (left box) and Right Body (right box)
      svg.append(
        svgEl('rect', { x: 40, y: 236, width: 220, height: 84, rx: 10, class: 'svg-panel ' + (c.affectedBody === 'left' ? 'svg-body-affected' : 'svg-hemi-normal') }),
        svgEl('rect', { x: 340, y: 236, width: 220, height: 84, rx: 10, class: 'svg-panel ' + (c.affectedBody === 'right' ? 'svg-body-affected' : 'svg-hemi-normal') }),
        svgEl('text', { x: 150, y: 258, 'text-anchor': 'middle', class: 'svg-node-title' }, 'Left Body Motor Sum'),
        svgEl('text', { x: 450, y: 258, 'text-anchor': 'middle', class: 'svg-node-title' }, 'Right Body Motor Sum'),
        svgEl('text', { x: 150, y: 286, 'text-anchor': 'middle', class: 'svg-motor-val' }, String(c.lMot) + ' pts'),
        svgEl('text', { x: 450, y: 286, 'text-anchor': 'middle', class: 'svg-motor-val' }, String(c.rMot) + ' pts'),
        svgEl('text', { x: 150, y: 308, 'text-anchor': 'middle', class: 'svg-node-sub' }, c.affectedBody === 'left' ? 'Greater motor burden' : 'Lower motor burden'),
        svgEl('text', { x: 450, y: 308, 'text-anchor': 'middle', class: 'svg-node-sub' }, c.affectedBody === 'right' ? 'Greater motor burden' : 'Lower motor burden'),
        svgEl('text', { x: 300, y: 340, 'text-anchor': 'middle', class: 'svg-badge-text' }, 'Clinical Laterality (R-L)/(R+L): ' + c.motSigned + '   |   Status: ' + c.status)
      )

      svgFrame.replaceChildren(svg)

      sideCard.replaceChildren(
        h('span', { className: 'vis-pill vis-pill--' + c.cls, textContent: c.status }),
        h('h3', { textContent: c.label }),
        h('p', { className: 'vis-panel-text', textContent: c.summary }),
        h(
          'dl',
          { className: 'vis-kv-list' },
          h('div', null, h('dt', { textContent: 'Observed baseline' }), h('dd', { textContent: 'DaT ' + c.putSigned + ' | Motor ' + c.motSigned })),
          h('div', null, h('dt', { textContent: 'Clinical ridge 12m forecast' }), h('dd', { textContent: c.ridgeClin })),
          h('div', null, h('dt', { textContent: 'Signed-DaT ridge 12m forecast' }), h('dd', { textContent: c.ridgeSigned })),
          h('div', null, h('dt', { textContent: 'Separate CQR median [90%]' }), h('dd', { textContent: c.cqrMed })),
          h('div', null, h('dt', { textContent: 'Observed 12m laterality' }), h('dd', { textContent: c.observed }))
        )
      )
    }

    wireTablist(caseTabs, idx => {
      currentCase = caseKeys[idx]
      render()
    })
    caudateBtn.addEventListener('click', () => {
      showCaudate = !showCaudate
      render()
    })

    render()
  }

  /* --------------------------------------------------------------------------
   * 6. Paper 2: Sign-Collapse Morphing Scatter & Matched-Pairs Visualizer
   * ------------------------------------------------------------------------*/
  function initSignCollapse() {
    const mount = document.querySelector('[data-sign-collapse]')
    if (!mount) return

    // Deterministic seeded points replicating exact published correlation / quadrant behavior + Cases A-D anchors
    function makeCloud(n, r, seedOffset) {
      const pts = []
      let s = 1337 + seedOffset
      const rand = () => {
        s = (s * 1664525 + 1013904223) % 4294967296
        return s / 4294967296
      }
      const gauss = () => {
        const u = Math.max(1e-6, rand())
        const v = rand()
        return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
      }
      for (let i = 0; i < n; i++) {
        const z1 = gauss() * 0.34
        const z2 = gauss() * 0.34
        const sx = Math.max(-0.92, Math.min(0.92, z1))
        const sy = Math.max(-0.95, Math.min(0.95, r * z1 + Math.sqrt(Math.max(0.05, 1 - r * r)) * z2))
        const mean = Math.max(0.25, Math.min(1.6, 0.85 + gauss() * 0.22))
        pts.push({ sx, sy, mean, label: null })
      }
      return pts
    }

    const ppmiPts = makeCloud(64, 0.676, 11).concat([
      { sx: 0.266, sy: 0.1, mean: 0.845, label: 'A' },
      { sx: -0.385, sy: -0.5, mean: 0.91, label: 'B' },
      { sx: -0.009, sy: 0.833, mean: 0.575, label: 'C' },
      { sx: 0.67, sy: -0.143, mean: 0.455, label: 'D' }
    ])
    const s4Pts = makeCloud(34, 0.551, 97)
    const pairsPts = []
    for (let i = 0; i < 18; i++) {
      const magX = 0.12 + (i / 18) * 0.55
      const magY = 0.15 + ((i * 7) % 15) / 22
      const meanVal = 0.65 + (i % 5) * 0.12
      pairsPts.push({ sx: magX, sy: magY, mean: meanVal, label: i === 4 ? 'A*' : null })
      pairsPts.push({ sx: -magX, sy: -magY, mean: meanVal + 0.015, label: i === 4 ? 'B*' : null })
    }

    const datasets = {
      ppmi: {
        label: 'PPMI Discovery (n = 1,367)',
        pts: ppmiPts,
        stats: {
          signed: { r: 'r = 0.676 (P = 1.56e-183)', conc: '82.1% contralateral (1,092 / 1,330)', desc: 'Quadrants I & III separate left-dominant and right-dominant patients cleanly.' },
          unsigned: { r: 'r = 0.206 (attenuated sharply)', conc: 'Mirror pairs fold onto identical points', desc: 'Dropping sign folds negative imaging & motor values across zero, merging Case A and Case B mirror orientations.' },
          mean: { r: 'Delta R^2 = 0.000 over clinical', conc: 'Hemispheric side erased completely', desc: 'Averaging (L + R)/2 retains overall dopaminergic loss but collapses all lateral asymmetry.' }
        }
      },
      s4: {
        label: 'Independent S4 OFF-State (n = 56)',
        pts: s4Pts,
        stats: {
          signed: { r: 'r = 0.551 (95% CI 0.363-0.701)', conc: '75.9% contralateral (41 / 54 non-tied)', desc: 'Exact same sign rule replicates in independent S4 OFF-state cohorts without cohort-specific flipping.' },
          unsigned: { r: 'r = 0.058 (P = 0.672, null)', conc: 'Signal vanishes without direction', desc: 'Once sign is stripped, unsigned asymmetry loses correlation with motor laterality in S4.' },
          mean: { r: 'Undirected scalar only', conc: 'Cannot orient body side', desc: 'Mean bilateral putamen binding indexes severity magnitude without lateral direction.' }
        }
      },
      pairs: {
        label: '365 Opposite-Sign Matched Pairs',
        pts: pairsPts,
        stats: {
          signed: { r: 'Median forecast separation: 0.823', conc: '365 opposite-imaging pairs (281 opp. clinical)', desc: 'Within tight calipers on motor total, mean SBR and asymmetry magnitude, signed coordinates keep mirror pairs distinct.' },
          unsigned: { r: 'Pairs collapse on top of each other', conc: 'Apparent magnitude indistinguishable', desc: 'Unsigned summaries treat +0.35 and -0.35 asymmetries as equal, hiding opposing hemisphere states behind identical scalars.' },
          mean: { r: 'Mean-SBR difference <= 0.10 caliper', conc: 'Clinical prediction separation drops to 0.736', desc: 'Because baseline clinical state already includes laterality, clinical+mean-SBR omits the additional imaging separation.' }
        }
      }
    }

    let currentDs = 'ppmi'
    let currentMode = 'signed'
    let rafId = null

    const dsKeys = Object.keys(datasets)
    const dsTabs = dsKeys.map((k, idx) =>
      h('button', {
        className: 'vis-tab',
        type: 'button',
        role: 'tab',
        'aria-selected': String(idx === 0),
        tabindex: idx === 0 ? '0' : '-1',
        'data-ds': k,
        textContent: datasets[k].label
      })
    )

    const modes = [
      { id: 'signed', label: '1. Signed (R-L)/(R+L)' },
      { id: 'unsigned', label: '2. Unsigned |R-L|/(R+L)' },
      { id: 'mean', label: '3. Bilateral Mean (R+L)/2' }
    ]
    const modeTabs = modes.map((m, idx) =>
      h('button', {
        className: 'vis-btn',
        type: 'button',
        role: 'tab',
        'aria-selected': String(idx === 0),
        'aria-pressed': String(idx === 0),
        'data-mode': m.id,
        textContent: m.label
      })
    )

    const splitGrid = h('div', { className: 'vis-split-layout' })
    const svgBox = h('div', { className: 'vis-svg-frame' })
    const statPanel = h('div', { className: 'vis-side-panel' })
    splitGrid.append(svgBox, statPanel)

    mount.replaceChildren(
      h('div', { className: 'vis-toolbar-row' }, h('div', { className: 'vis-toolbar', role: 'tablist', 'aria-label': 'Select cohort dataset' }, dsTabs), h('div', { className: 'vis-mode-group', role: 'tablist', 'aria-label': 'Select imaging summary representation' }, modeTabs)),
      splitGrid,
      h('p', {
        className: 'evidence-footnote',
        textContent: 'Schematic scatter illustrates published correlations, concordances, Cases A-D landmarks and matched-pair behavior without plotting row-level controlled participant files.'
      })
    )

    const left = 58
    const right = 510
    const top = 30
    const bottom = 285
    const toPxX = val => left + ((val + 1) / 2) * (right - left)
    const toPxY = val => bottom - ((val + 1) / 2) * (bottom - top)

    function targetCoords(pt, mode) {
      if (mode === 'signed') return { x: pt.sx, y: pt.sy }
      if (mode === 'unsigned') return { x: Math.abs(pt.sx) * 1.45 - 0.55, y: Math.abs(pt.sy) * 1.45 - 0.55 }
      return { x: (pt.mean - 0.85) * 1.1, y: 0.0 }
    }

    let renderedDots = []
    let circleEls = []
    let labelEls = []

    function buildSvgScaffold() {
      const ds = datasets[currentDs]
      const svg = svgEl('svg', { viewBox: '0 0 545 325', class: 'vis-svg', role: 'img', 'aria-label': 'Sign collapse scatter plot for ' + ds.label })

      svg.append(
        svgEl('rect', { x: left, y: top, width: right - left, height: bottom - top, class: 'svg-panel svg-panel--soft' }),
        svgEl('line', { x1: left, x2: right, y1: toPxY(0), y2: toPxY(0), class: 'svg-zero-axis' }),
        svgEl('line', { x1: toPxX(0), x2: toPxX(0), y1: top, y2: bottom, class: 'svg-zero-axis' }),
        svgEl('text', { x: (left + right) / 2, y: 316, 'text-anchor': 'middle', class: 'svg-axis-label' }, currentMode === 'signed' ? 'Putamen signed asymmetry (R-L)/(R+L)' : currentMode === 'unsigned' ? 'Unsigned asymmetry magnitude |R-L|/(R+L) [folded]' : 'Centered bilateral mean SBR (R+L)/2 [no direction]'),
        svgEl('text', { x: 18, y: (top + bottom) / 2, transform: 'rotate(-90 18 ' + ((top + bottom) / 2) + ')', 'text-anchor': 'middle', class: 'svg-axis-label' }, currentMode === 'mean' ? 'Collapsed lateral axis' : 'Motor laterality')
      )

      if (currentMode === 'signed') {
        svg.append(
          svgEl('text', { x: right - 10, y: top + 18, 'text-anchor': 'end', class: 'svg-quad-label' }, 'Lower L DaT / R Motor (+)'),
          svgEl('text', { x: left + 10, y: bottom - 10, class: 'svg-quad-label' }, 'Lower R DaT / L Motor (-)')
        )
      }

      renderedDots = ds.pts.map(pt => targetCoords(pt, currentMode))
      circleEls = []
      labelEls = []

      ds.pts.forEach((pt, idx) => {
        const pos = renderedDots[idx]
        const cx = toPxX(pos.x).toFixed(1)
        const cy = toPxY(pos.y).toFixed(1)
        const isAnchor = Boolean(pt.label)
        const cEl = svgEl('circle', {
          cx,
          cy,
          r: isAnchor ? 6.5 : 4.2,
          class: isAnchor ? 'svg-scatter-anchor' : pt.sx * pt.sy >= 0 ? 'svg-scatter-conc' : 'svg-scatter-disc'
        })
        svg.append(cEl)
        circleEls.push(cEl)
        if (isAnchor) {
          const tEl = svgEl('text', { x: Number(cx) + 9, y: Number(cy) - 5, class: 'svg-anchor-lbl' }, pt.label)
          svg.append(tEl)
          labelEls.push({ tEl, idx })
        }
      })

      svgBox.replaceChildren(svg)
    }

    function morphToMode() {
      if (rafId !== null) cancelAnimationFrame(rafId)
      const ds = datasets[currentDs]
      const endPos = ds.pts.map(pt => targetCoords(pt, currentMode))
      if (!renderedDots.length || renderedDots.length !== endPos.length || isReducedMotion() || typeof requestAnimationFrame !== 'function') {
        buildSvgScaffold()
        return
      }
      const startPos = renderedDots.map(p => ({ x: p.x, y: p.y }))
      // Update axis titles right away without destroying circles so positions morph smoothly
      const xAxisText = svgBox.querySelectorAll('text.svg-axis-label')[0]
      if (xAxisText) {
        xAxisText.textContent = currentMode === 'signed' ? 'Putamen signed asymmetry (R-L)/(R+L)' : currentMode === 'unsigned' ? 'Unsigned asymmetry magnitude |R-L|/(R+L) [folded]' : 'Centered bilateral mean SBR (R+L)/2 [no direction]'
      }
      const start = Date.now()
      const duration = 550
      const step = () => {
        const t = Math.min(1, (Date.now() - start) / duration)
        const eased = 1 - Math.pow(1 - t, 3)
        for (let i = 0; i < endPos.length; i++) {
          const nx = startPos[i].x + (endPos[i].x - startPos[i].x) * eased
          const ny = startPos[i].y + (endPos[i].y - startPos[i].y) * eased
          renderedDots[i] = { x: nx, y: ny }
          const cx = toPxX(nx).toFixed(1)
          const cy = toPxY(ny).toFixed(1)
          if (circleEls[i]) {
            circleEls[i].setAttribute('cx', cx)
            circleEls[i].setAttribute('cy', cy)
          }
        }
        labelEls.forEach(item => {
          const p = renderedDots[item.idx]
          item.tEl.setAttribute('x', (toPxX(p.x) + 9).toFixed(1))
          item.tEl.setAttribute('y', (toPxY(p.y) - 5).toFixed(1))
        })
        if (t < 1) rafId = requestAnimationFrame(step)
        else rafId = null
      }
      rafId = requestAnimationFrame(step)
    }

    function updatePanel() {
      const ds = datasets[currentDs]
      const info = ds.stats[currentMode]
      dsTabs.forEach(b => {
        const sel = b.dataset.ds === currentDs
        b.setAttribute('aria-selected', String(sel))
        b.tabIndex = sel ? 0 : -1
      })
      modeTabs.forEach(b => {
        const sel = b.dataset.mode === currentMode
        b.setAttribute('aria-selected', String(sel))
        b.setAttribute('aria-pressed', String(sel))
      })
      statPanel.replaceChildren(
        h('span', { className: 'vis-pill vis-pill--' + (currentMode === 'signed' ? 'pass' : 'stop'), textContent: currentMode.toUpperCase() + ' SUMMARY' }),
        h('h3', { textContent: info.r }),
        h('p', { className: 'vis-panel-text', textContent: info.conc }),
        h('p', { className: 'vis-panel-text', textContent: info.desc })
      )
    }

    wireTablist(dsTabs, idx => {
      currentDs = dsKeys[idx]
      buildSvgScaffold()
      updatePanel()
    })
    wireTablist(modeTabs, idx => {
      currentMode = modes[idx].id
      updatePanel()
      morphToMode()
    })

    buildSvgScaffold()
    updatePanel()
  }

  /* --------------------------------------------------------------------------
   * 7. Paper 2: Directional Disagreement & 11-Assay BH Screen Explorer
   * ------------------------------------------------------------------------*/
  function initDiscordanceExplorer() {
    const mount = document.querySelector('[data-discordance-explorer]')
    if (!mount) return

    let view = 'persistence'
    let cutoff = '0.03'

    const cutoffOr = {
      '0.02': { or: 0.412, lo: 0.198, hi: 0.705, label: 'Threshold 0.02: OR = 0.412 (0.198-0.705)' },
      '0.03': { or: 0.335, lo: 0.152, hi: 0.581, label: 'Threshold 0.03 (Primary): OR = 0.335 (0.152-0.581)' },
      '0.05': { or: 0.242, lo: 0.092, hi: 0.428, label: 'Threshold 0.05: OR = 0.242 (0.092-0.428)' }
    }

    const viewTabs = [
      { id: 'persistence', label: '12m Dominant-Side Persistence (n = 1,204)' },
      { id: 'biomarkers', label: '11 Pre-Landmark Assays (min q = 0.322)' }
    ].map((v, idx) =>
      h('button', {
        className: 'vis-tab',
        type: 'button',
        role: 'tab',
        'aria-selected': String(idx === 0),
        tabindex: idx === 0 ? '0' : '-1',
        'data-disc-view': v.id,
        textContent: v.label
      })
    )

    const cutButtons = ['0.02', '0.03', '0.05'].map(val =>
      h('button', {
        className: 'vis-btn',
        type: 'button',
        'aria-pressed': String(val === '0.03'),
        'data-cutoff': val,
        textContent: 'Asymmetry > ' + val
      })
    )

    const svgFrame = h('div', { className: 'vis-svg-frame' })
    const detailBox = h('div', { className: 'vis-detail-card' })
    const cutWrap = h('div', { className: 'vis-mode-group', 'aria-label': 'Imaging asymmetry cutoff sensitivity' }, cutButtons)

    mount.replaceChildren(
      h('div', { className: 'vis-toolbar-row' }, h('div', { className: 'vis-toolbar', role: 'tablist', 'aria-label': 'Select discordance analysis view' }, viewTabs), cutWrap),
      svgFrame,
      detailBox
    )

    function render() {
      viewTabs.forEach(b => {
        const active = b.dataset.discView === view
        b.setAttribute('aria-selected', String(active))
        b.tabIndex = active ? 0 : -1
      })
      cutWrap.hidden = view !== 'persistence'
      cutButtons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.cutoff === cutoff)))

      const svg = svgEl('svg', { viewBox: '0 0 880 315', class: 'vis-svg', role: 'img', 'aria-label': view === 'persistence' ? 'Dominant side persistence rates and adjusted odds ratios' : 'Benjamini-Hochberg false discovery rate screen across 11 biomarkers' })

      if (view === 'persistence') {
        const activeCut = cutoffOr[cutoff]
        svg.append(
          svgEl('text', { x: 24, y: 26, class: 'svg-kicker svg-kicker--teal' }, 'OBSERVED 12-MONTH SIDE PERSISTENCE'),
          svgEl('text', { x: 460, y: 26, class: 'svg-kicker svg-kicker--brick' }, 'ADJUSTED PERSISTENCE ODDS RATIOS (95% CI)')
        )

        const groups = [
          { name: 'Concordant (n = 893)', pct: 93.8, cls: 'svg-bar-gate' },
          { name: 'Near-symmetric (n = 126)', pct: 77.8, cls: 'svg-bar-warn' },
          { name: 'Discordant (n = 163)', pct: 71.8, cls: 'svg-bar-naive' }
        ]
        groups.forEach((g, idx) => {
          const y0 = 56 + idx * 72
          svg.append(
            svgEl('text', { x: 24, y: y0 + 16, class: 'svg-node-title' }, g.name),
            svgEl('rect', { x: 24, y: y0 + 26, width: 320, height: 18, rx: 4, class: 'svg-bar-track' }),
            svgEl('rect', { x: 24, y: y0 + 26, width: ((g.pct / 100) * 320).toFixed(1), height: 18, rx: 4, class: g.cls }),
            svgEl('text', { x: 356, y: y0 + 40, class: 'svg-node-title' }, g.pct.toFixed(1) + '%')
          )
        })

        // Right Forest Plot (OR 0.0 to 1.2)
        const fx0 = 640
        const fxScale = val => fx0 + (val / 1.2) * 210
        svg.append(svgEl('line', { x1: fxScale(1.0), x2: fxScale(1.0), y1: 42, y2: 274, class: 'svg-cutoff-line' }))
        ;[0, 0.5, 1.0].forEach(t =>
          svg.append(svgEl('text', { x: fxScale(t), y: 294, 'text-anchor': 'middle', class: 'svg-axis-label' }, t.toFixed(1)))
        )

        const forest = [
          { lbl: 'Primary Continuous IQR', or: 0.491, lo: 0.297, hi: 0.711, hl: true },
          { lbl: activeCut.label.split(':')[0], or: activeCut.or, lo: activeCut.lo, hi: activeCut.hi, hl: true },
          { lbl: 'Future ties excluded', or: 0.462, lo: 0.257, hi: 0.703, hl: false },
          { lbl: 'Exact-month pairs', or: 0.425, lo: 0.191, hi: 0.689, hl: false },
          { lbl: '12-36m pooled trajectories', or: 0.629, lo: 0.425, hi: 0.895, hl: false }
        ]
        forest.forEach((f, idx) => {
          const y0 = 64 + idx * 44
          svg.append(
            svgEl('text', { x: 632, y: y0 + 4, 'text-anchor': 'end', class: f.hl ? 'svg-node-title' : 'svg-node-sub' }, f.lbl),
            svgEl('line', { x1: fxScale(f.lo), x2: fxScale(f.hi), y1: y0, y2: y0, class: f.hl ? 'svg-ci-accent' : 'svg-ci-line' }),
            svgEl('circle', { cx: fxScale(f.or), cy: y0, r: f.hl ? 5.5 : 4.2, class: f.hl ? 'svg-scatter-anchor' : 'svg-dot-src' })
          )
        })

        detailBox.replaceChildren(
          h('strong', { textContent: activeCut.label + ' | Primary IQR OR = 0.491 (95% CI 0.297-0.711)' }),
          h('p', {
            textContent:
              'Opposing baseline imaging and clinical signs predict lower 12-month side stability (71.8% vs 93.8%) and slightly higher adjusted prediction error (+0.0212 units/IQR), serving as a longitudinal alignment flag.'
          })
        )
      } else {
        svg.append(
          svgEl('text', { x: 24, y: 26, class: 'svg-kicker svg-kicker--teal' }, 'BENJAMINI-HOCHBERG Q-VALUES ACROSS 11 PRE-LANDMARK MARKERS (LOWER q = STRONGER)'),
          svgEl('line', { x1: 260 + 0.05 * 560, x2: 260 + 0.05 * 560, y1: 40, y2: 286, class: 'svg-cutoff-line' }),
          svgEl('text', { x: 260 + 0.05 * 560 + 6, y: 46, class: 'svg-node-sub svg-node-sub--brick' }, 'FDR q = 0.05 cutoff (none reach significance)')
        )

        const assays = [
          { name: 'SAA (positivity: 77.2% vs 88.8%)', q: 0.322, note: 'P = 0.029, q = 0.322' },
          { name: 'MoCA, NfL, CSF a-syn, AB42 (8 tests)', q: 0.68, note: 'q = 0.44 to 0.88 (NS)' },
          { name: 'p-tau, t-tau, p-tau217, GCase, GFAP', q: 0.94, note: 'q > 0.88 (NS)' }
        ]
        assays.forEach((a, idx) => {
          const y0 = 84 + idx * 66
          svg.append(
            svgEl('text', { x: 24, y: y0 + 16, class: 'svg-node-title' }, a.name),
            svgEl('rect', { x: 260, y: y0 + 2, width: 560, height: 18, rx: 4, class: 'svg-bar-track' }),
            svgEl('rect', { x: 260, y: y0 + 2, width: (a.q * 500).toFixed(1), height: 18, rx: 4, class: 'svg-bar-era-old' }),
            svgEl('text', { x: 268 + a.q * 500, y: y0 + 15, class: 'svg-node-sub' }, a.note)
          )
        })

        detailBox.replaceChildren(
          h('strong', { textContent: 'No Benjamini-Hochberg significant molecular signature (lowest q = 0.322)' }),
          h('p', {
            textContent:
              'Although nominal SAA positivity differed slightly (77.2% of 57 discordant vs 88.8% of 295 concordant; Fisher P = 0.029), all 11 pre-landmark fluid and cognitive markers remained non-significant after multiplicity adjustment.'
          })
        )
      }

      svgFrame.replaceChildren(svg)
    }

    wireTablist(viewTabs, idx => {
      view = idx === 0 ? 'persistence' : 'biomarkers'
      render()
    })
    cutButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        cutoff = btn.dataset.cutoff
        render()
      })
    })
    render()
  }

  document.addEventListener('pd-motion-change', () => {
    initSignCollapse()
    initGateSimulator()
  })

  initCounters()
  initProgramArchitecture()
  initGateSimulator()
  initEraUqExplorer()
  initPathwayExplorer()
  initSignCollapse()
  initDiscordanceExplorer()
})()
