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
        title: 'The full picture: what we observe feeds two separate tests',
        body: 'Dated observations on the left feed two independent evaluations on the right, one about direction (Study 2) and one about validity over time (Study 1). Open questions about mechanism and treatment stay clearly marked as open.'
      },
      observed: {
        title: 'What we observe: dated measurements, gaps and medication state',
        body: 'Paired MDS-UPDRS Part III side sums, bilateral putamen SBR, MoCA, CSF and SAA assays, and active LEDD are timestamped at or before the baseline visit. We leave out follow-up outcomes, and we treat an unmeasured assay as missing, never as normal.'
      },
      inferred: {
        title: 'What we test: predictions for unseen participants, concordance and validity verdicts',
        body: 'Study 2 finds a reproducible crossed correspondence in PPMI (r = 0.676) and S4 (r = 0.551), plus lower side stability under conflict (OR = 0.491). Study 1 clears the participant and site checks and stops at the calendar and PDBP transport checks.'
      },
      hypothesized: {
        title: 'Open questions: mechanism and treatment use',
        body: 'Our studies leave individualized treatment selection, molecular causation and clinical readiness for future work. Longitudinal and interventional cohorts will have to carry state coordinates toward therapy.'
      }
    }

    let activeLayer = 'all'

    const layers = [
      { id: 'all', label: 'Full picture' },
      { id: 'observed', label: 'What we observe' },
      { id: 'inferred', label: 'What we test' },
      { id: 'hypothesized', label: 'Open questions' }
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
        svgEl('text', { x: 24, y: 24, class: 'svg-kicker' }, 'OBSERVED AT THE VISIT'),
        svgEl('text', { x: 350, y: 24, class: 'svg-kicker svg-kicker--brick' }, 'STUDY 2 · LEFT-RIGHT BRAIN AND BODY'),
        svgEl('text', { x: 350, y: 214, class: 'svg-kicker svg-kicker--teal' }, 'STUDY 1 · TESTING FORECASTS OVER TIME')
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
        { y: 54, name: 'Clinical motor (MDS-UPDRS III)', meta: '11 left/right item pairs + total' },
        { y: 112, name: 'DaT-SPECT Putamen SBR', meta: 'Left & right binding ratios' },
        { y: 170, name: 'Cognition (MoCA)', meta: 'Score, slope and age' },
        { y: 228, name: 'CSF, NfL, GCase & SAA', meta: 'Assays and how recent they are' },
        { y: 286, name: 'LEDD & Exam State', meta: 'Gaps shown as gaps' }
      ]
      sources.forEach(s => {
        leftGroup.append(
          svgEl('rect', { x: 38, y: s.y, width: 198, height: 46, rx: 5, class: 'svg-card' }),
          svgEl('circle', { cx: 52, cy: s.y + 18, r: 4, class: 'svg-dot-observed' }),
          svgEl('text', { x: 64, y: s.y + 21, class: 'svg-node-title' }, s.name),
          svgEl('text', { x: 64, y: s.y + 37, class: 'svg-node-sub' }, s.meta)
        )
      })
      leftGroup.append(svgEl('text', { x: 137, y: 350, 'text-anchor': 'middle', class: 'svg-badge-text' }, 'WHAT WE MEASURE'))
      svg.append(leftGroup)

      // Rail A: Paper 2 (Inferred + Hypothesized box)
      const railAInfer = svgEl('g', { class: nodeClass('inferred', 'epistemic-node') })
      railAInfer.append(
        svgEl('rect', { x: 348, y: 38, width: 374, height: 140, rx: 8, class: 'svg-panel svg-panel--brick' }),
        svgEl('text', { x: 366, y: 63, class: 'svg-node-title' }, 'Keeping the sign preserves the crossed anatomy'),
        svgEl('text', { x: 366, y: 84, class: 'svg-node-sub' }, 'PPMI (n = 1,367) r = 0.676 · S4 (n = 56) r = 0.551'),
        svgEl('text', { x: 366, y: 104, class: 'svg-node-sub' }, 'Dropping the sign weakens it: r = 0.206 and 0.058'),
        svgEl('text', { x: 366, y: 124, class: 'svg-node-sub' }, 'Tells 365 mirror-image pairs apart; delta R^2 = +0.018'),
        svgEl('text', { x: 366, y: 144, class: 'svg-node-sub' }, 'Scan-exam conflict: 12-month stability OR = 0.491'),
        svgEl('text', { x: 366, y: 165, class: 'svg-badge-text svg-badge-text--teal' }, 'WHAT OUR MODELS SHOW')
      )
      svg.append(railAInfer)

      // Open hypothesis card top-right
      const hypGroup = svgEl('g', { class: nodeClass('hypothesized', 'epistemic-node') })
      hypGroup.append(
        svgEl('rect', { x: 736, y: 38, width: 160, height: 326, rx: 8, class: 'svg-panel svg-panel--hyp' }),
        svgEl('text', { x: 752, y: 66, class: 'svg-node-title' }, 'Open questions'),
        svgEl('text', { x: 752, y: 94, class: 'svg-node-sub' }, 'What drives'),
        svgEl('text', { x: 752, y: 112, class: 'svg-node-sub' }, 'alpha-synuclein spread'),
        svgEl('line', { x1: 752, y1: 128, x2: 880, y2: 128, class: 'svg-grid-line' }),
        svgEl('text', { x: 752, y: 152, class: 'svg-node-sub' }, 'Which treatment helps'),
        svgEl('text', { x: 752, y: 170, class: 'svg-node-sub' }, 'which patient'),
        svgEl('line', { x1: 752, y1: 186, x2: 880, y2: 186, class: 'svg-grid-line' }),
        svgEl('text', { x: 752, y: 210, class: 'svg-node-sub' }, 'Prospective testing in'),
        svgEl('text', { x: 752, y: 228, class: 'svg-node-sub' }, 'an independent cohort'),
        svgEl('line', { x1: 752, y1: 244, x2: 880, y2: 244, class: 'svg-grid-line' }),
        svgEl('text', { x: 752, y: 270, class: 'svg-node-sub' }, 'A clinically validated'),
        svgEl('text', { x: 752, y: 288, class: 'svg-node-sub' }, 'patient simulation'),
        svgEl('text', { x: 816, y: 348, 'text-anchor': 'middle', class: 'svg-badge-text svg-badge-text--gold' }, 'STILL OPEN')
      )
      svg.append(hypGroup)

      // Rail B: Paper 1 Sequential 7 Gates (Inferred)
      const railBInfer = svgEl('g', { class: nodeClass('inferred', 'epistemic-node') })
      railBInfer.append(svgEl('rect', { x: 348, y: 224, width: 374, height: 140, rx: 8, class: 'svg-panel svg-panel--teal' }))
      railBInfer.append(svgEl('text', { x: 366, y: 248, class: 'svg-node-title' }, 'Seven validity checks (5,404 cutoffs, 1,058 people)'))
      const pills = [
        { label: '1. Time', status: 'PASS', cls: 'pass' },
        { label: '2. People', status: 'PASS', cls: 'pass' },
        { label: '3. Sites', status: 'PASS', cls: 'pass' },
        { label: '4. Size', status: 'SMALL', cls: 'warn' },
        { label: '5. 2020+', status: 'FAIL', cls: 'stop' },
        { label: '6. UQ', status: 'HOLD', cls: 'warn' },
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
        svgEl('text', { x: 366, y: 334, class: 'svg-node-sub' }, '8,000 simulated runs: leakage caught 100%, era reversals 94.75%'),
        svgEl('text', { x: 366, y: 353, class: 'svg-badge-text svg-badge-text--teal' }, 'WHERE THE EVIDENCE HOLDS')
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
        label: 'PPMI Cohort (1,058 people)',
        summary: 'In the real PPMI cohort, dated DaT-SPECT and MoCA history add a small internal gain (delta R^2 = +0.015). That gain stays under our 0.020 promotion line, fades in people enrolled after 2020, and does not carry over to PDBP.',
        naiveRate: null,
        gateRate: null,
        gates: [
          { short: 'Chronology', status: 'PASS', cls: 'pass', q: 'Does every predictor come before the follow-up visit?', metric: 'Every model input pre-dates its endpoint, and follow-up falls 9 to 15 months later', rule: 'Required first step', verdict: 'We found no information leaking in from the future.' },
          { short: 'Participant', status: 'PASS', cls: 'pass', q: 'Does the gain hold when each person stays in a single fold?', metric: 'delta R^2 = +0.015 (0.006 to 0.025); delta MAE = -0.060 points', rule: 'The 95% participant-cluster interval stays above zero', verdict: 'Yes, across 1,058 people.' },
          { short: 'Site', status: 'PASS', cls: 'pass', q: 'Does the gain hold at acquisition sites the model never saw?', metric: '951 people across 52 sites; delta R^2 = +0.015 (0.006 to 0.024)', rule: 'Hold out whole sites', verdict: 'Yes, so no single imaging center explains it.' },
          { short: 'Magnitude', status: 'SMALL', cls: 'warn', q: 'Is the gain big enough to matter clinically?', metric: 'delta R^2 = 0.015, below our 0.020 line; the 0.060-point MAE gain sits far under a 3 to 6 point clinical difference', rule: 'delta R^2 of at least 0.020 and a clinically meaningful change', verdict: 'The gain is real, and it is too small to promote.' },
          { short: 'Calendar', status: 'FAIL', cls: 'stop', q: 'Does the frozen model still add value for people enrolled in 2020 or later?', metric: 'Trained before 2020, tested on 442 later participants: delta R^2 = +0.005 (-0.023 to +0.033)', rule: 'The later-era interval has to stay above zero', verdict: 'The added value is no longer visible after 2020.' },
          { short: 'Uncertainty', status: 'ABSTAIN', cls: 'warn', q: 'When the model says it is more certain, is it really less wrong?', metric: '90.6% of participants fully covered at a 47.82-point width; delta AURC moved from -0.027 internally to +0.054 after 2020', rule: 'Coverage of at least 87% plus a reliable error ranking', verdict: 'Coverage is good and the error ranking is unstable, so we abstain.' },
          { short: 'PDBP Cohort', status: 'FAIL', cls: 'stop', q: 'Does a frozen clinical model carry over to an independent cohort (77 calibration and 156 test people)?', metric: 'MAE 5.882 versus 5.860 for the mean reference; 0 of 139 idiopathic PD scans overlap', rule: 'Beat the mean reference and share eligible imaging', verdict: 'No clinical gain and no shared imaging, so this check fails.' }
        ]
      },
      nullEffect: {
        label: 'Pure Noise Test (2,000 runs)',
        summary: 'We simulated 2,000 cohorts in which the source data carry no real signal. A naive internal rule would still promote 0.80% of them, and our complete gate promotes 0.35%.',
        naiveRate: 0.80,
        gateRate: 0.35,
        gates: [
          { short: 'Chronology', status: 'PASS', cls: 'pass', q: 'Are the simulated timelines future-blind?', metric: '2,000 independent synthetic series', rule: 'Strict cutoff before follow-up', verdict: 'Yes, the simulator never peeks ahead.' },
          { short: 'Participant', status: '0.8%', cls: 'pass', q: 'How often would a naive internal rule promote noise?', metric: '0.80% of runs promoted by the naive rule', rule: 'Internal 95% interval above zero', verdict: 'The later checks trim this further.' },
          { short: 'Site', status: 'SPLIT', cls: 'pass', q: 'Are fitting, calibration and test roles kept apart?', metric: 'No center confounding is built in', rule: 'Disjoint roles', verdict: 'Roles stay separate in every run.' },
          { short: 'Magnitude', status: 'NULL', cls: 'warn', q: 'What is the true effect in this simulation?', metric: 'beta = 0.00 with 200, 400 or 800 participants per run', rule: 'True null by construction', verdict: 'Any promotion here is a false discovery.' },
          { short: 'Calendar', status: 'GUARD', cls: 'pass', q: 'Does the calendar check catch one-off noise?', metric: 'It cuts naive false promotion by more than half', rule: 'Same sign in the later era', verdict: 'A second filter that helps.' },
          { short: 'Uncertainty', status: '0.35%', cls: 'pass', q: 'How often does the complete gate promote noise?', metric: '0.35% versus 0.80% for the naive rule', rule: 'Stay at or below the nominal 0.05 level', verdict: 'Controlled: 99.65% of null cohorts are rejected.' },
          { short: 'Outcome', status: 'PASS', cls: 'pass', q: 'What is the net behavior under pure noise?', metric: 'About 7 of 2,000 runs promoted', rule: 'False-promotion guardrail', verdict: 'Error control stays tight.' }
        ]
      },
      stable: {
        label: 'True Signal Test (2,000 runs)',
        summary: 'When a real, stable source signal is present, the complete gate still promotes 68.6% of cohorts, so it stays sensitive to real effects. Source-risk slopes were 0.30, 0.55 or 0.80.',
        naiveRate: null,
        gateRate: null,
        gates: [
          { short: 'Chronology', status: 'PASS', cls: 'pass', q: 'Is the pre-cutoff timing preserved?', metric: '2,000 cohorts with 2 to 4 visits each', rule: 'Strict chronology', verdict: 'Yes.' },
          { short: 'Participant', status: 'PASS', cls: 'pass', q: 'Are residual, calibration and test participants disjoint?', metric: 'Participant IDs never overlap across roles', rule: 'Zero ID overlap', verdict: 'Yes.' },
          { short: 'Site', status: 'PASS', cls: 'pass', q: 'Is the signal consistent across cohorts?', metric: 'Generating slopes of 0.30, 0.55 and 0.80', rule: 'Consistent structure', verdict: 'Yes.' },
          { short: 'Magnitude', status: 'SIGNAL', cls: 'pass', q: 'Does the uncertainty ranking improve on the reference?', metric: 'The upper 95% bound favors source-aware uncertainty', rule: 'Directional AURC bound', verdict: 'The signal clears when sample size and noise level allow it.' },
          { short: 'Calendar', status: 'PASS', cls: 'pass', q: 'Does the effect hold in the shifted-era cohort?', metric: 'The effect keeps its sign in the temporal test', rule: 'No reversal allowed', verdict: 'Yes.' },
          { short: 'Uncertainty', status: '68.6%', cls: 'pass', q: 'How much power remains after every gate?', metric: '68.6% of stable-effect cohorts promoted', rule: 'All four criteria met', verdict: 'Promoted cleanly, with the remaining cohorts missed because of finite-sample noise.' },
          { short: 'Outcome', status: 'PASS', cls: 'pass', q: 'What is the overall verdict?', metric: 'Power stays high when the biology holds', rule: 'Complete gate agreement', verdict: 'The gate responds to real signal.' }
        ]
      },
      leakage: {
        label: 'ID Leakage Test (2,000 runs)',
        summary: 'We deliberately reused participant IDs across roles. A naive rule then promotes 94.7% of cohorts, and our explicit ID-overlap check at Step 2 blocks every one of them.',
        naiveRate: 94.7,
        gateRate: 0.0,
        gates: [
          { short: 'Chronology', status: 'PASS', cls: 'pass', q: 'Do the cutoffs still look clean on paper?', metric: '2,000 cohorts with at least 6 visits under leakage', rule: 'Timestamp ordering', verdict: 'Timestamps alone cannot see shared participant IDs.' },
          { short: 'Participant', status: 'BLOCK', cls: 'stop', q: 'Does any participant appear in fitting, calibration and testing?', metric: 'The naive rule promotes 94.7%; the overlap check catches 100%', rule: 'Overlap must be zero', verdict: 'Blocked: no leaked cohort gets through.' },
          { short: 'Site', status: 'STOP', cls: 'stop', q: 'Do the later checks run?', metric: 'The pipeline halts before any downstream claim', rule: 'Checks run in sequence', verdict: 'Stopped cleanly.' },
          { short: 'Magnitude', status: 'STOP', cls: 'stop', q: 'What happens to the apparent gain?', metric: 'The apparent AURC gain is a participant fingerprint', rule: 'Gate aborted', verdict: 'Rejected as overfitting.' },
          { short: 'Calendar', status: 'STOP', cls: 'stop', q: 'Does the calendar check run?', metric: 'The pipeline already halted at the participant check', rule: 'Checks run in sequence', verdict: 'Blocked.' },
          { short: 'Uncertainty', status: '0.0%', cls: 'stop', q: 'What fraction does the complete gate promote?', metric: '0.0% promoted versus 94.7% for the naive rule', rule: 'No overlap allowed', verdict: 'Leakage suppression is 100% in these runs.' },
          { short: 'Outcome', status: 'SAFE', cls: 'pass', q: 'Why does this test matter?', metric: 'Repeated clinical visits leak unless they are grouped by person', rule: 'Participant-cluster discipline', verdict: 'The safeguard held across 2,000 runs.' }
        ]
      },
      reversal: {
        label: 'Era Reversal Test (2,000 runs)',
        summary: 'When the effect flips after the cutoff (-1x, -0.5x or 0x), the naive internal rule promotes 71.1% of cohorts. Our calendar check rejects 94.75% of them and leaves a 5.25% pass rate.',
        naiveRate: 71.1,
        gateRate: 5.25,
        gates: [
          { short: 'Chronology', status: 'PASS', cls: 'pass', q: 'Do baseline timestamps precede follow-up?', metric: 'Yes in the earlier and the later cohorts', rule: 'Pre-cutoff timestamps', verdict: 'Pass.' },
          { short: 'Participant', status: 'PASS', cls: 'pass', q: 'Are participants kept apart across folds?', metric: 'Participants separate cleanly across roles', rule: 'Disjoint participant sets', verdict: 'The naive rule promotes 71.1% here.' },
          { short: 'Site', status: 'PASS', cls: 'pass', q: 'Does the internal cross-split check pass?', metric: 'Internal AURC looks favorable before the calendar test', rule: 'Internal criterion', verdict: 'Internal results mislead when the regime shifts.' },
          { short: 'Magnitude', status: 'PASS', cls: 'pass', q: 'Does the internal effect look promising?', metric: 'A strong signal before the era boundary', rule: 'Pre-shift estimate', verdict: 'It passes the internal threshold.' },
          { short: 'Calendar', status: '95% CUT', cls: 'stop', q: 'Does the frozen effect survive a reversal?', metric: '94.75% of runs rejected; only 5.25% slip through on finite-sample noise', rule: 'Same sign in the temporal test', verdict: 'We caught 94.75% of reversals. It is an empirical safeguard, and it can still miss some.' },
          { short: 'Uncertainty', status: '5.25%', cls: 'stop', q: 'What false-promotion rate remains?', metric: 'Down from 71.1% for the naive rule to 5.25%', rule: 'Temporal direction match', verdict: 'A large cut in false promotion under shift.' },
          { short: 'Outcome', status: 'GUARD', cls: 'warn', q: 'What is the lesson?', metric: 'The 5.25% residual risk is a finite-sample effect and stays above zero', rule: 'Honest reporting', verdict: 'The safeguard works well, and external checks still matter.' }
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

    const replayBtn = h('button', { className: 'vis-btn', type: 'button', textContent: 'Replay flow animation' })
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
        h('div', null, h('strong', { textContent: 'Step ' + (selectedGate + 1) + ': ' + gData.short + ' (' + gData.status + ')' }), h('p', { textContent: gData.q })),
        h('div', null, h('strong', { textContent: 'What we observed' }), h('p', { textContent: gData.metric })),
        h('div', null, h('strong', { textContent: 'What we concluded' }), h('p', { textContent: 'Our rule: ' + gData.rule + '. ' + gData.verdict }))
      )

      const height = sc.naiveRate !== null ? 295 : 210
      const svg = svgEl('svg', {
        viewBox: '0 0 920 ' + height,
        class: 'vis-svg',
        role: 'img',
        'aria-label': 'Seven-step validity gate flow for ' + sc.label,
        'data-pulse-run': String(pulseTick)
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

      svg.append(svgEl('text', { x: 18, y: 168, class: 'svg-hint-text' }, 'Select any step to see what we tested, the numbers we observed, and what happened next.'))

      // Simulation Naive vs Full Gate Promotion Comparison Bar
      if (sc.naiveRate !== null) {
        const barW = 540
        svg.append(
          svgEl('rect', { x: 18, y: 186, width: 884, height: 92, rx: 8, class: 'svg-panel svg-panel--soft' }),
          svgEl('text', { x: 34, y: 210, class: 'svg-node-title' }, 'How often each rule promotes a cohort (2,000 runs)'),
          svgEl('text', { x: 34, y: 236, class: 'svg-node-sub' }, 'Naive internal rule'),
          svgEl('rect', { x: 196, y: 223, width: barW, height: 16, rx: 4, class: 'svg-bar-track' }),
          svgEl('rect', { x: 196, y: 223, width: Math.max(3, (sc.naiveRate / 100) * barW).toFixed(1), height: 16, rx: 4, class: 'svg-bar-naive' }),
          svgEl('text', { x: 748, y: 236, class: 'svg-node-title' }, sc.naiveRate.toFixed(sc.naiveRate < 5 ? 2 : 1) + '%'),
          svgEl('text', { x: 34, y: 264, class: 'svg-node-sub' }, 'Our complete gate'),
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
      { id: 'era', label: 'Post-2020 Protocol Shift' },
      { id: 'uq', label: 'Interval Width vs. Error Ranking' }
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
          svgEl('text', { x: 24, y: 26, class: 'svg-kicker svg-kicker--teal' }, 'ENROLLED THROUGH 2019 (N = 616) VS. 2020 ONWARD (N = 442)'),
          svgEl('rect', { x: 560, y: 12, width: 12, height: 12, rx: 2, class: 'svg-bar-era-old' }),
          svgEl('text', { x: 578, y: 22, class: 'svg-node-sub' }, 'Through 2019'),
          svgEl('rect', { x: 700, y: 12, width: 12, height: 12, rx: 2, class: 'svg-bar-era-new' }),
          svgEl('text', { x: 718, y: 22, class: 'svg-node-sub' }, '2020 onward')
        )

        const rows = [
          { name: 'MoCA slope on record', oldVal: 75.3, newVal: 42.0, oldLbl: '75.3%', newLbl: '42.0% (-33.3 pts)' },
          { name: 'Active LEDD on record', oldVal: 93.3, newVal: 76.5, oldLbl: '93.3%', newLbl: '76.5% (-16.8 pts)' },
          { name: 'DaT-SPECT on record', oldVal: 97.0, newVal: 98.1, oldLbl: '97.0%', newLbl: '98.1% (+1.1 pts)' },
          { name: 'Prior visits (out of 6)', oldVal: 81.3, newVal: 52.8, oldLbl: '4.88 visits', newLbl: '3.17 visits (SMD -1.91)' }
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
          h('strong', { textContent: 'A simple classifier tells the two eras apart with AUC = 0.978 (95% CI 0.969-0.987)' }),
          h('p', {
            textContent:
              'We froze the model before 1 January 2020. Afterwards the biological values lost their statistical support (delta R^2 = +0.005, CI -0.023 to +0.033), while the features that only describe how records were collected kept delta R^2 = +0.009. That shows how much the way data were captured changed after 2020.'
          })
        )
      } else {
        svg.append(svgEl('text', { x: 24, y: 26, class: 'svg-kicker svg-kicker--brick' }, 'ERROR WHEN WE KEEP ONLY THE MOST CONFIDENT PREDICTIONS (100% TO 50% KEPT)'))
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
          svgEl('text', { x: (left + right) / 2, y: bottom + 44, 'text-anchor': 'middle', class: 'svg-axis-label' }, 'Share of predictions kept (most confident first)'),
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
          svgEl('text', { x: 594, y: 74, class: 'svg-node-title' }, 'Wide Coverage vs. Error Ranking'),
          svgEl('text', { x: 594, y: 102, class: 'svg-node-sub' }, 'Clinical AURC: 6.465'),
          svgEl('text', { x: 594, y: 122, class: 'svg-node-sub' }, 'Source-aware AURC: 6.437'),
          svgEl('text', { x: 594, y: 144, class: 'svg-node-sub svg-node-sub--brick' }, 'Internal delta AURC: -0.027 [-0.092, +0.036]'),
          svgEl('text', { x: 594, y: 164, class: 'svg-node-sub svg-node-sub--brick' }, 'After 2020: +0.054 (direction reverses)'),
          svgEl('line', { x1: 594, y1: 180, x2: 836, y2: 180, class: 'svg-grid-line' }),
          svgEl('text', { x: 594, y: 204, class: 'svg-node-sub' }, 'Participants fully covered: 90.6% (rows 97.7%)'),
          svgEl('text', { x: 594, y: 224, class: 'svg-node-sub' }, 'Average interval width: 47.82 points (5.1x SD)'),
          svgEl('text', { x: 594, y: 246, class: 'svg-badge-text svg-badge-text--gold' }, 'VERDICT: ABSTAIN')
        )

        noteBox.replaceChildren(
          h('strong', { textContent: 'Our intervals reach their coverage target but do not single out a low-error group' }),
          h('p', {
            textContent:
              'For 90.6% of participants the interval covers every cutoff, because it stretches to 47.82 MDS-UPDRS III points. Inside the cohort the uncertainty score ranks errors about as well as the clinical baseline does, and after 2020 the ranking points the other way.'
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
        label: 'Case A · Right-body',
        lPut: 0.62, rPut: 1.07, putSigned: '+0.266',
        lCau: 1.82, rCau: 2.19, cauSigned: '+0.092',
        lMot: 9, rMot: 11, motSigned: '+0.100',
        status: 'CONCORDANT', cls: 'pass',
        affectedBrain: 'left', affectedBody: 'right',
        ridgeSigned: '+0.249', ridgeClin: '+0.106', cqrMed: '+0.170 [-1.000, +0.549]', observed: '0.000',
        summary: 'The left putamen binds less tracer (0.62 versus 1.07), and through the crossed motor pathways that matches heavier signs on the right side of the body (11 versus 9). Twelve months later the balance between the two sides had returned to 0.000.'
      },
      B: {
        label: 'Case B · Left-body',
        lPut: 1.26, rPut: 0.56, putSigned: '-0.385',
        lCau: 2.43, rCau: 2.19, cauSigned: '-0.052',
        lMot: 6, rMot: 2, motSigned: '-0.500',
        status: 'MIRROR CONCORDANT', cls: 'pass',
        affectedBrain: 'right', affectedBody: 'left',
        ridgeSigned: '-0.472', ridgeClin: '-0.322', cqrMed: '-0.443 [-1.000, -0.089]', observed: '-0.500',
        summary: 'The right putamen binds less tracer (0.56 versus 1.26), matching heavier signs on the left side of the body (6 versus 2). Signed imaging moved our 12-month forecast to -0.472, close to the -0.500 we observed.'
      },
      C: {
        label: 'Case C · Balanced scan',
        lPut: 0.58, rPut: 0.57, putSigned: '-0.009',
        lCau: 1.19, rCau: 1.73, cauSigned: '+0.185',
        lMot: 1, rMot: 11, motSigned: '+0.833',
        status: 'NEAR-SYMMETRIC PUTAMEN', cls: 'warn',
        affectedBrain: 'none', affectedBody: 'right',
        ridgeSigned: '+0.538', ridgeClin: '+0.647', cqrMed: '+0.603 [-1.000, +1.000]', observed: '0.000',
        summary: 'Putamen binding is almost even (0.58 versus 0.57), yet the right side of the body carries far more motor burden (11 versus 1). The scan gives little direction here. Caudate asymmetry (+0.185) appears only as extra regional context.'
      },
      D: {
        label: 'Case D · Scan-exam conflict',
        lPut: 0.15, rPut: 0.76, putSigned: '+0.670',
        lCau: 2.12, rCau: 2.28, cauSigned: '+0.036',
        lMot: 12, rMot: 9, motSigned: '-0.143',
        status: 'DIRECTIONAL CONFLICT', cls: 'stop',
        affectedBrain: 'left', affectedBody: 'left',
        ridgeSigned: '+0.333', ridgeClin: '-0.073', cqrMed: '-0.031 [-1.000, +0.333]', observed: '+0.143',
        summary: 'The left putamen is severely depleted (0.15 versus 0.76), yet the left side of the body carries slightly more burden (12 versus 9). Scan and examination disagree about direction, and by follow-up the balance had turned to +0.143.'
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
      textContent: 'Show Caudate SBR Context'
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
        svgEl('text', { x: 300, y: 20, 'text-anchor': 'middle', class: 'svg-kicker svg-kicker--teal' }, 'STRIATAL DOPAMINE (BRAIN)  ->  CROSSING MOTOR TRACT  ->  BODY SYMPTOMS'),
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
        svgEl('text', { x: 300, y: 200, 'text-anchor': 'middle', class: 'svg-node-sub' }, c.status === 'DIRECTIONAL CONFLICT' ? 'Same side (conflict)' : 'Pathway crosses sides')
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
        svgEl('text', { x: 300, y: 340, 'text-anchor': 'middle', class: 'svg-badge-text' }, 'Motor laterality (R-L)/(R+L): ' + c.motSigned + '  ·  ' + c.status)
      )

      svgFrame.replaceChildren(svg)

      sideCard.replaceChildren(
        h('span', { className: 'vis-pill vis-pill--' + c.cls, textContent: c.status }),
        h('h3', { textContent: c.label }),
        h('p', { className: 'vis-panel-text', textContent: c.summary }),
        h(
          'dl',
          { className: 'vis-kv-list' },
          h('div', null, h('dt', { textContent: 'Baseline picture' }), h('dd', { textContent: 'Scan ' + c.putSigned + ' · Exam ' + c.motSigned })),
          h('div', null, h('dt', { textContent: 'Clinical-only forecast at 12 months' }), h('dd', { textContent: c.ridgeClin })),
          h('div', null, h('dt', { textContent: 'Forecast with signed DaT at 12 months' }), h('dd', { textContent: c.ridgeSigned })),
          h('div', null, h('dt', { textContent: 'Separate interval model (median, 90%)' }), h('dd', { textContent: c.cqrMed })),
          h('div', null, h('dt', { textContent: 'What we observed at 12 months' }), h('dd', { textContent: c.observed }))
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
        label: 'PPMI Cohort (n = 1,367)',
        pts: ppmiPts,
        stats: {
          signed: { r: 'r = 0.676 (P = 1.56e-183)', conc: '82.1% contralateral (1,092 of 1,330)', desc: 'Positive and negative asymmetries fall in opposite corners, so left-dominant and right-dominant patients separate cleanly.' },
          unsigned: { r: 'r = 0.206 (weakened sharply)', conc: 'Mirror-image patients land on the same spot', desc: 'Once we drop the sign, negative values fold across zero and Case A and Case B look identical.' },
          mean: { r: 'Delta R^2 = 0.000 over the clinical baseline', conc: 'The side information is gone', desc: 'Averaging left and right still tells us how much dopamine binding is lost overall, and it can no longer say on which side.' }
        }
      },
      s4: {
        label: 'S4 Replication (n = 56)',
        pts: s4Pts,
        stats: {
          signed: { r: 'r = 0.551 (95% CI 0.363-0.701)', conc: '75.9% contralateral (41 of 54 non-tied)', desc: 'The same sign rule replicates in the independent S4 OFF-state cohort with no flipping or retuning.' },
          unsigned: { r: 'r = 0.058 (P = 0.672)', conc: 'The signal disappears without direction', desc: 'Without the sign, asymmetry size no longer tracks motor laterality in S4.' },
          mean: { r: 'A single severity-style number', conc: 'It cannot orient the body side', desc: 'Mean bilateral putamen binding reflects how severe the loss is and carries no left-right direction.' }
        }
      },
      pairs: {
        label: '365 Mirror-Image Pairs',
        pts: pairsPts,
        stats: {
          signed: { r: 'Median forecast separation: 0.823', conc: '365 opposite-imaging pairs (281 also opposite clinically)', desc: 'These pairs match closely on motor total, mean SBR and asymmetry size, and the signed coordinate still keeps each mirror pair apart.' },
          unsigned: { r: 'Pairs collapse onto each other', conc: 'Their asymmetry looks identical', desc: 'An unsigned summary treats +0.35 and -0.35 as the same value, hiding two opposite hemisphere states behind one number.' },
          mean: { r: 'Mean-SBR difference within a 0.10 caliper', conc: 'Clinical-only separation is 0.736 versus 0.823 with signed imaging', desc: 'The clinical baseline already holds laterality, so a model with mean SBR leaves out the extra imaging separation.' }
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
      { id: 'signed', label: 'Keep Sign (R-L)/(R+L)' },
      { id: 'unsigned', label: 'Drop Sign |R-L|/(R+L)' },
      { id: 'mean', label: 'Average Both Sides' }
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
        textContent: 'This schematic redraws our published correlations, concordance rates, the four Case A-D landmarks and the matched-pair behavior. It is an illustration, and no row-level participant data are plotted.'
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
        svgEl('text', { x: (left + right) / 2, y: 316, 'text-anchor': 'middle', class: 'svg-axis-label' }, currentMode === 'signed' ? 'Putamen signed asymmetry (R-L)/(R+L)' : currentMode === 'unsigned' ? 'Asymmetry size |R-L|/(R+L) (sign dropped)' : 'Average binding (R+L)/2 (no direction)'),
        svgEl('text', { x: 18, y: (top + bottom) / 2, transform: 'rotate(-90 18 ' + ((top + bottom) / 2) + ')', 'text-anchor': 'middle', class: 'svg-axis-label' }, currentMode === 'mean' ? 'Side information collapsed' : 'Motor laterality')
      )

      if (currentMode === 'signed') {
        svg.append(
          svgEl('text', { x: right - 10, y: top + 18, 'text-anchor': 'end', class: 'svg-quad-label' }, 'Lower left DaT, heavier right body (+)'),
          svgEl('text', { x: left + 10, y: bottom - 10, class: 'svg-quad-label' }, 'Lower right DaT, heavier left body (-)')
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
        xAxisText.textContent = currentMode === 'signed' ? 'Putamen signed asymmetry (R-L)/(R+L)' : currentMode === 'unsigned' ? 'Asymmetry size |R-L|/(R+L) (sign dropped)' : 'Average binding (R+L)/2 (no direction)'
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
        h('span', { className: 'vis-pill vis-pill--' + (currentMode === 'signed' ? 'pass' : 'stop'), textContent: ({ signed: 'DIRECTION KEPT', unsigned: 'SIGN ERASED', mean: 'SIDES AVERAGED' })[currentMode] }),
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
      '0.02': { or: 0.412, lo: 0.198, hi: 0.705, label: 'Cutoff 0.02: OR = 0.412 (0.198-0.705)' },
      '0.03': { or: 0.335, lo: 0.152, hi: 0.581, label: 'Cutoff 0.03 (primary): OR = 0.335 (0.152-0.581)' },
      '0.05': { or: 0.242, lo: 0.092, hi: 0.428, label: 'Cutoff 0.05: OR = 0.242 (0.092-0.428)' }
    }

    const viewTabs = [
      { id: 'persistence', label: '12-Month Side Stability (n = 1,204)' },
      { id: 'biomarkers', label: '11 Fluid & Cognitive Markers' }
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
        textContent: 'Cutoff > ' + val + (val === '0.03' ? ' (primary)' : '')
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
          svgEl('text', { x: 24, y: 26, class: 'svg-kicker svg-kicker--teal' }, 'DOMINANT SIDE STILL THE SAME AT 12 MONTHS'),
          svgEl('text', { x: 460, y: 26, class: 'svg-kicker svg-kicker--brick' }, 'ODDS OF THE SIDE STAYING THE SAME (95% CI)')
        )

        const groups = [
          { name: 'Scan and exam agree (n = 893)', pct: 93.8, cls: 'svg-bar-gate' },
          { name: 'Nearly balanced scan (n = 126)', pct: 77.8, cls: 'svg-bar-warn' },
          { name: 'Scan and exam disagree (n = 163)', pct: 71.8, cls: 'svg-bar-naive' }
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
          { lbl: 'Primary (per IQR)', or: 0.491, lo: 0.297, hi: 0.711, hl: true },
          { lbl: activeCut.label.split(':')[0], or: activeCut.or, lo: activeCut.lo, hi: activeCut.hi, hl: true },
          { lbl: 'Future ties excluded', or: 0.462, lo: 0.257, hi: 0.703, hl: false },
          { lbl: 'Exact-month pairs', or: 0.425, lo: 0.191, hi: 0.689, hl: false },
          { lbl: 'Pooled 12 to 36 months', or: 0.629, lo: 0.425, hi: 0.895, hl: false }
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
          h('strong', { textContent: activeCut.label + ' · primary OR = 0.491 (95% CI 0.297-0.711)' }),
          h('p', {
            textContent:
              'When the scan and the examination point to opposite sides at baseline, the dominant side is less likely to stay the same a year later (71.8% versus 93.8%), and forecast error runs slightly higher (+0.0212 units per IQR). We read this as a useful flag that the two sources disagree.'
          })
        )
      } else {
        svg.append(
          svgEl('text', { x: 24, y: 26, class: 'svg-kicker svg-kicker--teal' }, 'FALSE-DISCOVERY-ADJUSTED q-VALUES FOR 11 PRE-LANDMARK MARKERS'),
          svgEl('line', { x1: 260 + 0.05 * 560, x2: 260 + 0.05 * 560, y1: 40, y2: 286, class: 'svg-cutoff-line' }),
          svgEl('text', { x: 260 + 0.05 * 560 + 6, y: 46, class: 'svg-node-sub svg-node-sub--brick' }, 'q = 0.05 line: no marker crosses it')
        )

        const assays = [
          { name: 'SAA positivity (77.2% vs 88.8%)', from: 0, to: 0.322, note: 'Lowest q = 0.322 (nominal P = 0.029)' },
          { name: 'The other 10 markers', from: 0.322, to: 1, note: 'Each q sits between 0.322 and 1.0' }
        ]
        assays.forEach((a, idx) => {
          const y0 = 100 + idx * 78
          svg.append(
            svgEl('text', { x: 24, y: y0 + 16, class: 'svg-node-title' }, a.name),
            svgEl('rect', { x: 260, y: y0 + 2, width: 560, height: 18, rx: 4, class: 'svg-bar-track' }),
            svgEl('rect', { x: (260 + a.from * 560).toFixed(1), y: y0 + 2, width: ((a.to - a.from) * 560).toFixed(1), height: 18, rx: 4, class: 'svg-bar-era-old' }),
            svgEl('text', { x: 268, y: y0 + 42, class: 'svg-node-sub' }, a.note)
          )
        })

        detailBox.replaceChildren(
          h('strong', { textContent: 'None of the 11 markers survives multiplicity adjustment (lowest q = 0.322)' }),
          h('p', {
            textContent:
              'SAA positivity differed a little on its own (77.2% of 57 disagreeing records versus 88.8% of 295 agreeing records; Fisher P = 0.029). After adjusting for multiple testing, all 11 pre-landmark fluid and cognitive markers fall short of significance, so we have no molecular explanation for the disagreement.'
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
