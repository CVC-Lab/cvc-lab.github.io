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
   * 2. Hub Page: Two-Rail Architecture & Evidence Layers
   * ------------------------------------------------------------------------*/
  function initProgramArchitecture() {
    const mount = document.querySelector('[data-program-architecture]')
    if (!mount) return

    const layerInfo = {
      all: {
        title: 'How one patient record feeds two complementary studies',
        body: 'Every dated exam, brain scan and fluid test on the left enters two separate evaluations in the middle: Paper 2 asks what keeping left-right brain direction preserves, while Paper 1 tests how far multimodal progression forecasts survive across people, hospitals, calendar eras and outside cohorts. Questions that need future interventional trials stay clearly marked on the right.'
      },
      observed: {
        title: 'Recorded at the clinic visit: dated exams, scans, assays and missingness',
        body: 'We start strictly from what existed at or before the baseline visit: 11 matched right/left MDS-UPDRS Part III motor item pairs, bilateral putamen DaT-SPECT binding, MoCA cognition, CSF and seed-amplification assays, and active levodopa dose. Unmeasured tests stay visibly unmeasured rather than filled in as normal.'
      },
      inferred: {
        title: 'Tested on unseen participants: contralateral alignment and seven validation gates',
        body: 'Paper 2 shows that keeping the algebraic sign reproduces crossed brain-body biology in PPMI (r = 0.676) and OFF-state S4 (r = 0.551) while flagging scan-exam disagreement (12-month side stability OR = 0.491). Paper 1 passes chronology, participant and 52-site checks, then pauses claims at the post-2020 calendar shift, uncertainty ranking and PDBP transfer.'
      },
      hypothesized: {
        title: 'Left open for future prospective and interventional cohorts',
        body: 'Observational registries can test anatomical alignment and forecast reliability, yet they cannot by themselves reveal why alpha-synuclein begins in one hemisphere or which therapy will help an individual patient. Keeping that boundary explicit protects clinical trust.'
      }
    }

    let activeLayer = 'all'

    const layers = [
      { id: 'all', label: 'Complete map' },
      { id: 'observed', label: '1 · Recorded at visit' },
      { id: 'inferred', label: '2 · Tested on held-out people' },
      { id: 'hypothesized', label: '3 · Future clinical questions' }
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
      h('div', { className: 'vis-toolbar', role: 'tablist', 'aria-label': 'Filter by evidence layer' }, tabButtons),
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
        viewBox: '0 0 920 392',
        class: 'vis-svg',
        role: 'img',
        'aria-label': 'Diagram connecting dated clinical, imaging and fluid measurements to Paper 2 signed laterality and Paper 1 validity gates'
      })

      svg.append(
        svgEl('text', { x: 24, y: 24, class: 'svg-kicker' }, 'RECORDED AT OR BEFORE CUTOFF'),
        svgEl('text', { x: 350, y: 24, class: 'svg-kicker svg-kicker--brick' }, 'PAPER 2 · SIGNED LEFT-RIGHT ANATOMY'),
        svgEl('text', { x: 350, y: 214, class: 'svg-kicker svg-kicker--teal' }, 'PAPER 1 · SEQUENTIAL VALIDATION GATES')
      )

      const topPath = 'M 250 112 C 300 112, 305 104, 348 104'
      const botPath = 'M 250 264 C 300 264, 305 282, 348 282'
      const bridgePath = 'M 535 178 C 535 196, 535 204, 535 224'

      svg.append(
        svgEl('path', { id: 'hub-rail-a', d: topPath, class: 'svg-flow-wire svg-flow-wire--brick' }),
        svgEl('path', { id: 'hub-rail-b', d: botPath, class: 'svg-flow-wire svg-flow-wire--teal' }),
        svgEl('path', { d: bridgePath, class: 'svg-flow-dashed' }),
        svgEl('path', { d: topPath, class: 'svg-flow-pulse svg-flow-pulse--brick' }),
        svgEl('path', { d: botPath, class: 'svg-flow-pulse svg-flow-pulse--teal' })
      )

      const leftGroup = svgEl('g', { class: nodeClass('observed', 'epistemic-node') })
      leftGroup.append(svgEl('rect', { x: 24, y: 38, width: 226, height: 328, rx: 8, class: 'svg-panel svg-panel--soft' }))
      const sources = [
        { y: 54, name: 'Bedside motor exam (Part III)', meta: '11 right/left limb pairs + total score' },
        { y: 112, name: 'Putamen DaT-SPECT binding', meta: 'Separate left and right SBR values' },
        { y: 170, name: 'Cognitive screening (MoCA)', meta: 'Score out of 30, prior slope and age' },
        { y: 228, name: 'Fluid & seeding assays', meta: 'CSF, NfL, GCase, SAA + months elapsed' },
        { y: 286, name: 'Medication & ON/OFF state', meta: 'Active levodopa dose; blanks kept visible' }
      ]
      sources.forEach(s => {
        leftGroup.append(
          svgEl('rect', { x: 38, y: s.y, width: 198, height: 46, rx: 5, class: 'svg-card' }),
          svgEl('circle', { cx: 52, cy: s.y + 18, r: 4, class: 'svg-dot-observed' }),
          svgEl('text', { x: 64, y: s.y + 21, class: 'svg-node-title' }, s.name),
          svgEl('text', { x: 64, y: s.y + 37, class: 'svg-node-sub' }, s.meta)
        )
      })
      leftGroup.append(svgEl('text', { x: 137, y: 352, 'text-anchor': 'middle', class: 'svg-badge-text' }, 'DATED PATIENT RECORD'))
      svg.append(leftGroup)

      const railAInfer = svgEl('g', { class: nodeClass('inferred', 'epistemic-node') })
      railAInfer.append(
        svgEl('rect', { x: 348, y: 38, width: 374, height: 140, rx: 8, class: 'svg-panel svg-panel--brick' }),
        svgEl('text', { x: 366, y: 63, class: 'svg-node-title' }, 'Keeping hemisphere sign preserves crossed biology'),
        svgEl('text', { x: 366, y: 84, class: 'svg-node-sub' }, 'Replicates across PPMI (n = 1,367, r = 0.676) & OFF S4 (n = 56, r = 0.551)'),
        svgEl('text', { x: 366, y: 104, class: 'svg-node-sub' }, 'Dropping sign collapses correlation to r = 0.206 and r = 0.058'),
        svgEl('text', { x: 366, y: 124, class: 'svg-node-sub' }, 'Separates 365 mirror-image pairs; 12-month ΔR² = +0.0176 (+0.0135 bounded)'),
        svgEl('text', { x: 366, y: 144, class: 'svg-node-sub' }, 'Baseline scan-exam conflict halves 12-month side stability (OR = 0.491)'),
        svgEl('text', { x: 366, y: 165, class: 'svg-badge-text svg-badge-text--teal' }, 'REPLICATED BIOLOGICAL COORDINATE')
      )
      svg.append(railAInfer)

      const hypGroup = svgEl('g', { class: nodeClass('hypothesized', 'epistemic-node') })
      hypGroup.append(
        svgEl('rect', { x: 736, y: 38, width: 160, height: 328, rx: 8, class: 'svg-panel svg-panel--hyp' }),
        svgEl('text', { x: 752, y: 66, class: 'svg-node-title' }, 'Work ahead'),
        svgEl('text', { x: 752, y: 94, class: 'svg-node-sub' }, 'Why pathology starts'),
        svgEl('text', { x: 752, y: 112, class: 'svg-node-sub' }, 'in one hemisphere first'),
        svgEl('line', { x1: 752, y1: 128, x2: 880, y2: 128, class: 'svg-grid-line' }),
        svgEl('text', { x: 752, y: 152, class: 'svg-node-sub' }, 'Matching therapies to'),
        svgEl('text', { x: 752, y: 170, class: 'svg-node-sub' }, 'individual patients'),
        svgEl('line', { x1: 752, y1: 186, x2: 880, y2: 186, class: 'svg-grid-line' }),
        svgEl('text', { x: 752, y: 210, class: 'svg-node-sub' }, 'External cohorts with'),
        svgEl('text', { x: 752, y: 228, class: 'svg-node-sub' }, 'shared PD DaT-SPECT'),
        svgEl('line', { x1: 752, y1: 244, x2: 880, y2: 244, class: 'svg-grid-line' }),
        svgEl('text', { x: 752, y: 270, class: 'svg-node-sub' }, 'Prospective bedside'),
        svgEl('text', { x: 752, y: 288, class: 'svg-node-sub' }, 'decision trials'),
        svgEl('text', { x: 816, y: 350, 'text-anchor': 'middle', class: 'svg-badge-text svg-badge-text--gold' }, 'NEEDS NEW TRIALS')
      )
      svg.append(hypGroup)

      const railBInfer = svgEl('g', { class: nodeClass('inferred', 'epistemic-node') })
      railBInfer.append(svgEl('rect', { x: 348, y: 224, width: 374, height: 142, rx: 8, class: 'svg-panel svg-panel--teal' }))
      railBInfer.append(svgEl('text', { x: 366, y: 248, class: 'svg-node-title' }, 'Seven sequential gates (5,404 cutoffs across 1,058 people)'))
      const pills = [
        { label: '1. Time', status: 'PASS', cls: 'pass' },
        { label: '2. People', status: 'PASS', cls: 'pass' },
        { label: '3. Sites', status: 'PASS', cls: 'pass' },
        { label: '4. Gain', status: 'SMALL', cls: 'warn' },
        { label: '5. 2020+', status: 'FAIL', cls: 'stop' },
        { label: '6. Triage', status: 'ABSTAIN', cls: 'warn' },
        { label: '7. PDBP', status: 'FAIL', cls: 'stop' }
      ]
      pills.forEach((p, idx) => {
        const px = 360 + idx * 50
        railBInfer.append(
          svgEl('rect', { x: px, y: 264, width: 46, height: 50, rx: 4, class: 'svg-gate-pill svg-gate-pill--' + p.cls }),
          svgEl('text', { x: px + 23, y: 284, 'text-anchor': 'middle', class: 'svg-pill-title' }, p.label),
          svgEl('text', { x: px + 23, y: 302, 'text-anchor': 'middle', class: 'svg-pill-status svg-pill-status--' + p.cls }, p.status)
        )
      })
      railBInfer.append(
        svgEl('text', { x: 366, y: 334, class: 'svg-node-sub' }, '8,000 simulated cohorts: 100% ID-leakage caught; 94.75% era flips blocked'),
        svgEl('text', { x: 366, y: 353, class: 'svg-badge-text svg-badge-text--teal' }, 'TRANSPARENT STOPPING RULES')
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
        label: 'Real PPMI Cohort (1,058 people)',
        summary: 'In PPMI, adding dated DaT-SPECT and MoCA history improves held-out 12-month motor prediction by ΔR² = +0.015. Because that gain sits below our prespecified 0.020 practical bar, fades in participants enrolled from 2020 onward, and lacks matching external DaT-SPECT in PDBP, our gate stops deployment claims cleanly.',
        naiveRate: null,
        gateRate: null,
        gates: [
          { short: 'Chronology', status: 'PASS', cls: 'pass', q: 'Did every input exist before the follow-up period began?', metric: 'All scans, assays and cognitive tests precede the cutoff; follow-up exams sit 9 to 15 months later', rule: 'Strict backward-looking timeline', verdict: 'Zero future data leaked backward into any predictor.' },
          { short: 'Participant', status: 'PASS', cls: 'pass', q: 'Does the multimodal signal hold on people the model never saw?', metric: 'ΔR² = +0.015 (95% CI +0.006 to +0.025); average error drops by 0.060 motor points/year', rule: 'Every visit of a participant stays in one fold', verdict: 'Yes: the internal biological signal is real across 1,058 unseen people.' },
          { short: 'Site', status: 'PASS', cls: 'pass', q: 'Does the gain survive at hospitals excluded from training?', metric: '951 participants across 52 clinical centers: ΔR² = +0.015 (95% CI +0.006 to +0.024)', rule: 'Hold out entire clinical centers together', verdict: 'Yes: scanner habits at a single hospital cannot explain the lift.' },
          { short: 'Effect Size', status: 'SMALL', cls: 'warn', q: 'Is the accuracy gain large enough to matter at the bedside?', metric: 'Pooled ΔR² = 0.015 (below 0.020 bar); 0.060-point MAE reduction vs ~4.6-point clinical change', rule: 'Prespecified ΔR² >= 0.020 and clinically meaningful error drop', verdict: 'Statistically reproducible, yet far too small to guide individual care.' },
          { short: 'Calendar', status: 'FAIL', cls: 'stop', q: 'Does a pre-2020 model keep its added value on 2020+ enrollees?', metric: 'Trained before 2020, tested once on 442 later enrollees: biological ΔR² = +0.005 (-0.023 to +0.033)', rule: '95% interval on later enrollees must clear zero', verdict: 'Protocol and schedule shifts after 2020 blur the small biological lift.' },
          { short: 'Uncertainty', status: 'ABSTAIN', cls: 'warn', q: 'Do narrower prediction bands reliably mark safer forecasts?', metric: '90.6% simultaneous participant coverage (47.82-point width); ΔAURC flipped from -0.027 to +0.054 after 2020', rule: 'Coverage >= 87% plus stable selective error reduction', verdict: 'Bands cover whole trajectories well, yet fail to rank low-error cases.' },
          { short: 'PDBP Cohort', status: 'FAIL', cls: 'stop', q: 'Does the clinical model transfer to the external NINDS PDBP archive?', metric: 'Recalibrated MAE 5.882 vs 5.860 cohort-mean baseline (156 test people); 0 of 139 DaTSCAN rows are idiopathic PD', rule: 'Outperform cohort mean and share compatible imaging', verdict: 'Recalibration fixes slope without beating the mean, and PD DaT-SPECT is absent.' }
        ]
      },
      nullEffect: {
        label: 'Pure Noise Simulation (2,000 runs)',
        summary: 'Across 2,000 synthetic cohorts where biomarkers carry zero true signal, an internal-only rule falsely promotes 0.80% of runs; requiring the complete multi-gate sequence cuts false promotion to 0.35%.',
        naiveRate: 0.80,
        gateRate: 0.35,
        gates: [
          { short: 'Chronology', status: 'PASS', cls: 'pass', q: 'Are synthetic visit histories strictly backward-looking?', metric: '2,000 simulated longitudinal cohorts with dated pre-cutoff markers', rule: 'Inputs locked before follow-up', verdict: 'Timelines are clean by design.' },
          { short: 'Participant', status: '0.80%', cls: 'pass', q: 'How often does chance noise clear an internal participant check?', metric: '16 of 2,000 noise cohorts (0.80%) clear the internal interval by chance', rule: 'Internal 95% CI above zero', verdict: 'Low already, and downstream checks trim chance hits further.' },
          { short: 'Site', status: 'SPLIT', cls: 'pass', q: 'Are fitting, residual, calibration and test people disjoint?', metric: 'Four strictly non-overlapping participant groups in every run', rule: 'Zero shared IDs across roles', verdict: 'Every role stays isolated.' },
          { short: 'Effect Size', status: 'ZERO', cls: 'warn', q: 'What is the true biomarker effect planted in the generator?', metric: 'True slope β = 0.00 across sample sizes of 200, 400 and 800 people', rule: 'True null benchmark', verdict: 'Any promoted cohort in this experiment counts as a false positive.' },
          { short: 'Calendar', status: 'GUARD', cls: 'pass', q: 'Does checking a second enrollment era filter out lucky noise?', metric: 'Cuts remaining chance promotions by more than half', rule: 'Consistent direction in later era', verdict: 'Independent era testing filters out transient noise.' },
          { short: 'Uncertainty', status: '0.35%', cls: 'pass', q: 'How often does the complete gate promote pure noise?', metric: 'Only 7 of 2,000 runs (0.35%) vs 0.80% under an internal-only rule', rule: 'Keep Type I error well below 5%', verdict: '99.65% of pure-noise cohorts are cleanly held back.' },
          { short: 'Verdict', status: 'SAFE', cls: 'pass', q: 'What does the noise benchmark prove?', metric: '0.35% false-promotion rate across 2,000 ADEMP runs', rule: 'Conservative false-discovery control', verdict: 'Sequential gates keep false alarms consistently rare.' }
        ]
      },
      stable: {
        label: 'True Signal Simulation (2,000 runs)',
        summary: 'To verify that our gates are genuinely discerning rather than merely rejecting everything, we planted a real, stable biological signal across 2,000 cohorts (slopes 0.30, 0.55 and 0.80). The full gate promoted 68.6% of them.',
        naiveRate: null,
        gateRate: null,
        gates: [
          { short: 'Chronology', status: 'PASS', cls: 'pass', q: 'Are visit timestamps ordered cleanly before follow-up?', metric: '2,000 longitudinal cohorts with 2 to 4 repeated visits per person', rule: 'Pre-cutoff timestamps', verdict: 'Verified.' },
          { short: 'Participant', status: 'PASS', cls: 'pass', q: 'Are fitting, calibration and test people kept separate?', metric: 'Zero shared participant IDs across any model stage', rule: 'Participant-disjoint splits', verdict: 'Verified.' },
          { short: 'Site', status: 'PASS', cls: 'pass', q: 'Does the planted biological relationship hold across centers?', metric: 'True risk slopes of 0.30, 0.55 and 0.80 planted uniformly', rule: 'Stable underlying biology', verdict: 'Signal is genuinely transportable.' },
          { short: 'Effect Size', status: 'CLEAR', cls: 'pass', q: 'Does source-aware uncertainty improve selective error ranking?', metric: 'Upper 95% bootstrap bound confirms lower selective error (AURC)', rule: 'Directional AURC improvement', verdict: 'Clears the bar whenever sample size supports statistical precision.' },
          { short: 'Calendar', status: 'PASS', cls: 'pass', q: 'Does the biological relationship persist in later enrollees?', metric: 'Later-era direction matches earlier enrollees without reversal', rule: 'Stable sign across calendar eras', verdict: 'Survives temporal evaluation.' },
          { short: 'Uncertainty', status: '68.6%', cls: 'pass', q: 'What fraction of true-signal cohorts pass every single gate?', metric: '1,372 of 2,000 runs (68.6%) promoted cleanly across all sample sizes', rule: 'Pass all sequential checks', verdict: 'High statistical power whenever a transportable signal truly exists.' },
          { short: 'Verdict', status: 'PASS', cls: 'pass', q: 'Why include a positive-signal stress test?', metric: 'Confirms gates reward genuine biology instead of blocking indiscriminately', rule: 'Balanced sensitivity and rigor', verdict: 'Real transportable signals pass through.' }
        ]
      },
      leakage: {
        label: 'ID-Leakage Trap (2,000 runs)',
        summary: 'When repeated visits from the same person slip across fitting, calibration and test splits (a common mistake in longitudinal ML), an internal metric promotes 94.7% of zero-signal cohorts. Step 2 catches 100% of them.',
        naiveRate: 94.7,
        gateRate: 0.0,
        gates: [
          { short: 'Chronology', status: 'PASS', cls: 'pass', q: 'Can row-level date sorting alone detect shared participant IDs?', metric: '2,000 cohorts where every row has valid pre-cutoff dates yet shares participant IDs', rule: 'Timestamp check alone', verdict: 'Clean dates alone cannot spot person-level overlap across splits.' },
          { short: 'Participant', status: 'BLOCK', cls: 'stop', q: 'Does any participant ID appear in more than one modeling role?', metric: 'Naive metric promotes 94.7% via memorization; ID-disjoint check blocks 100%', rule: 'Strict zero participant overlap', verdict: 'Halted immediately: every leaked run is caught at Step 2.' },
          { short: 'Site', status: 'HALT', cls: 'stop', q: 'Do downstream checks run after participant leakage is found?', metric: 'Evaluation stops before downstream metrics can be misreported', rule: 'Sequential gate enforcement', verdict: 'Stopped at Step 2.' },
          { short: 'Effect Size', status: 'HALT', cls: 'stop', q: 'Why did the naive score look so impressive?', metric: 'The model recognized individual baseline fingerprints across visits', rule: 'Artifact of repeated-visit leakage', verdict: 'Spurious gain rejected.' },
          { short: 'Calendar', status: 'HALT', cls: 'stop', q: 'Is temporal testing needed once ID leakage is detected?', metric: 'Pipeline already halted cleanly at participant check', rule: 'Sequential gate enforcement', verdict: 'Blocked.' },
          { short: 'Uncertainty', status: '0.00%', cls: 'stop', q: 'How many leaked runs slip past the complete gate?', metric: '0 of 2,000 runs (0.0%) promoted vs 94.7% naive false promotion', rule: 'Mandatory participant isolation', verdict: '100% protection against repeated-participant leakage.' },
          { short: 'Verdict', status: 'SAFE', cls: 'pass', q: 'What is the practical takeaway for longitudinal cohorts?', metric: 'Random visit-row splits manufacture 94.7% false discoveries', rule: 'Group every visit by participant ID', verdict: 'Participant-level splitting is essential in Parkinson registries.' }
        ]
      },
      reversal: {
        label: 'Era-Shift Reversal (2,000 runs)',
        summary: 'When a biomarker relationship vanishes or reverses in a newer enrollment wave (-1x, -0.5x or 0x), internal cross-validation still promotes 71.1% of cohorts. Our strict calendar gate blocks 94.75% of them.',
        naiveRate: 71.1,
        gateRate: 5.25,
        gates: [
          { short: 'Chronology', status: 'PASS', cls: 'pass', q: 'Are individual visit timelines ordered properly in both eras?', metric: 'Every predictor precedes its 12-month endpoint in both waves', rule: 'Pre-cutoff timestamps', verdict: 'Pass.' },
          { short: 'Participant', status: 'PASS', cls: 'pass', q: 'Are participants isolated cleanly into separate folds?', metric: 'Zero shared IDs; naive internal rule promotes 71.1% based on wave 1', rule: 'Participant-disjoint folds', verdict: 'Internal cross-validation alone misses calendar-era drift.' },
          { short: 'Site', status: 'PASS', cls: 'pass', q: 'Does internal performance look strong before the regime changes?', metric: 'Pre-cutoff internalfolds show convincing error reduction', rule: 'Internal site check', verdict: 'Internal folds reflect the older protocol regime.' },
          { short: 'Effect Size', status: 'PASS', cls: 'pass', q: 'Does the early-era effect clear internal thresholds?', metric: 'Strong pre-shift slope makes internal intervals look persuasive', rule: 'Internal magnitude check', verdict: 'Clears internal bar prior to temporal holdout.' },
          { short: 'Calendar', status: '95% CUT', cls: 'stop', q: 'Does the frozen model hold up on the post-shift enrollment wave?', metric: 'Blocks 94.75% of shifted runs; 5.25% slip through finite-sample noise', rule: 'Must preserve direction after cutoff date', verdict: 'Catches nearly nineteen out of twenty temporal reversals.' },
          { short: 'Uncertainty', status: '5.25%', cls: 'stop', q: 'How far does false promotion drop under regime shift?', metric: 'Cut from 71.1% (internal-only) down to 5.25% (complete gate)', rule: 'Temporal stability requirement', verdict: 'Dramatically reduces false confidence when cohort protocols evolve.' },
          { short: 'Verdict', status: 'GUARD', cls: 'warn', q: 'Why report the remaining 5.25% residual pass rate?', metric: 'Finite follow-up samples cannot guarantee zero error under shift', rule: 'Transparent empirical operating curve', verdict: 'Pair calendar holdouts with external cohort testing whenever possible.' }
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
        h('div', null, h('strong', { textContent: 'Step ' + (selectedGate + 1) + ': ' + gData.short + ' (' + gData.status + ')' }), h('p', { textContent: gData.q })),
        h('div', null, h('strong', { textContent: 'Measured result' }), h('p', { textContent: gData.metric })),
        h('div', null, h('strong', { textContent: 'Decision & why it matters' }), h('p', { textContent: 'Rule: ' + gData.rule + '. ' + gData.verdict }))
      )

      const height = sc.naiveRate !== null ? 295 : 210
      const svg = svgEl('svg', {
        viewBox: '0 0 920 ' + height,
        class: 'vis-svg',
        role: 'img',
        'aria-label': 'Seven-step validity gate flow for ' + sc.label,
        'data-pulse-run': String(pulseTick)
      })

      for (let i = 0; i < 6; i++) {
        const x1 = 118 + i * 130
        const x2 = 148 + i * 130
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
          svgEl('rect', { x: cx - 36, y: 106, width: 72, height: 22, rx: 4, class: 'svg-status-chip svg-status-chip--' + gate.cls }),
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

      svg.append(svgEl('text', { x: 18, y: 168, class: 'svg-hint-text' }, 'Click any numbered checkpoint above to inspect the exact question, empirical measurement and decision rule.'))

      if (sc.naiveRate !== null) {
        const barW = 520
        svg.append(
          svgEl('rect', { x: 18, y: 186, width: 884, height: 92, rx: 8, class: 'svg-panel svg-panel--soft' }),
          svgEl('text', { x: 34, y: 210, class: 'svg-node-title' }, 'Share of 2,000 simulated cohorts promoted'),
          svgEl('text', { x: 34, y: 236, class: 'svg-node-sub' }, 'Internal-only rule'),
          svgEl('rect', { x: 206, y: 223, width: barW, height: 16, rx: 4, class: 'svg-bar-track' }),
          svgEl('rect', { x: 206, y: 223, width: Math.max(3, (sc.naiveRate / 100) * barW).toFixed(1), height: 16, rx: 4, class: 'svg-bar-naive' }),
          svgEl('text', { x: 740, y: 236, class: 'svg-node-title' }, sc.naiveRate.toFixed(sc.naiveRate < 5 ? 2 : 1) + '% promoted'),
          svgEl('text', { x: 34, y: 264, class: 'svg-node-sub' }, 'Complete 7-gate protocol'),
          svgEl('rect', { x: 206, y: 251, width: barW, height: 16, rx: 4, class: 'svg-bar-track' }),
          svgEl('rect', { x: 206, y: 251, width: Math.max(3, (sc.gateRate / 100) * barW).toFixed(1), height: 16, rx: 4, class: 'svg-bar-gate' }),
          svgEl('text', { x: 740, y: 264, class: 'svg-node-title' }, sc.gateRate.toFixed(sc.gateRate < 10 ? 2 : 1) + '% promoted')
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
      { id: 'era', label: 'How Visit Records Shifted After 2020' },
      { id: 'uq', label: 'Interval Coverage vs. Error Ranking' }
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

      const svg = svgEl('svg', { viewBox: '0 0 880 315', class: 'vis-svg', role: 'img', 'aria-label': view === 'era' ? 'Enrollment era documentation shift chart' : 'Selective risk curve comparing clinical and source-aware uncertainty' })

      if (view === 'era') {
        svg.append(
          svgEl('text', { x: 24, y: 26, class: 'svg-kicker svg-kicker--teal' }, 'ENROLLED THROUGH 2019 (N = 616) COMPARED WITH 2020 ONWARD (N = 442)'),
          svgEl('rect', { x: 545, y: 12, width: 12, height: 12, rx: 2, class: 'svg-bar-era-old' }),
          svgEl('text', { x: 563, y: 22, class: 'svg-node-sub' }, 'Through 2019'),
          svgEl('rect', { x: 682, y: 12, width: 12, height: 12, rx: 2, class: 'svg-bar-era-new' }),
          svgEl('text', { x: 700, y: 22, class: 'svg-node-sub' }, '2020 onward')
        )

        const rows = [
          { name: 'Prior MoCA slope recorded', oldVal: 75.3, newVal: 42.0, oldLbl: '75.3% recorded', newLbl: '42.0% (-33.3 pts)' },
          { name: 'Active levodopa dose logged', oldVal: 93.3, newVal: 76.5, oldLbl: '93.3% logged', newLbl: '76.5% (-16.8 pts)' },
          { name: 'Pre-cutoff DaT-SPECT on file', oldVal: 97.0, newVal: 98.1, oldLbl: '97.0% on file', newLbl: '98.1% (+1.1 pts)' },
          { name: 'Prior clinic visits (of 6)', oldVal: 81.3, newVal: 52.8, oldLbl: '4.88 visits avg', newLbl: '3.17 visits (SMD -1.91)' }
        ]
        rows.forEach((row, idx) => {
          const y0 = 56 + idx * 58
          const maxW = 440
          svg.append(
            svgEl('text', { x: 24, y: y0 + 18, class: 'svg-node-title' }, row.name),
            svgEl('rect', { x: 224, y: y0, width: maxW, height: 14, rx: 3, class: 'svg-bar-track' }),
            svgEl('rect', { x: 224, y: y0, width: ((row.oldVal / 100) * maxW).toFixed(1), height: 14, rx: 3, class: 'svg-bar-era-old' }),
            svgEl('text', { x: 676, y: y0 + 11, class: 'svg-node-sub' }, row.oldLbl),
            svgEl('rect', { x: 224, y: y0 + 19, width: maxW, height: 14, rx: 3, class: 'svg-bar-track' }),
            svgEl('rect', { x: 224, y: y0 + 19, width: ((row.newVal / 100) * maxW).toFixed(1), height: 14, rx: 3, class: 'svg-bar-era-new' }),
            svgEl('text', { x: 676, y: y0 + 30, class: 'svg-node-sub svg-node-sub--brick' }, row.newLbl)
          )
        })

        noteBox.replaceChildren(
          h('strong', { textContent: 'Visit timing and completeness alone separate pre-2020 from 2020+ enrollees with AUC = 0.978 (95% CI 0.969 to 0.987)' }),
          h('p', {
            textContent:
              'Participants enrolled from 2020 onward entered with shorter prior visit histories and fewer cognitive slopes or medication logs. When a pre-2020 model was evaluated on those 442 later participants, biological values lost clear precision (ΔR² = +0.005, 95% CI -0.023 to +0.033), whereas indicators of how recently tests were collected retained ΔR² = +0.009.'
          })
        )
      } else {
        svg.append(svgEl('text', { x: 24, y: 26, class: 'svg-kicker svg-kicker--brick' }, 'SELECTIVE PREDICTION ERROR AS LESS-CERTAIN FORECASTS ARE DEFERRED (100% TO 50% KEPT)'))
        const left = 82
        const right = 536
        const top = 50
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
          svg.append(svgEl('text', { x: px(r), y: bottom + 22, 'text-anchor': 'middle', class: 'svg-axis-label' }, r + '% kept'))
        )
        svg.append(
          svgEl('text', { x: 22, y: (top + bottom) / 2, transform: 'rotate(-90 22 ' + ((top + bottom) / 2) + ')', 'text-anchor': 'middle', class: 'svg-axis-label' }, 'MAE (motor pts/yr)'),
          svgEl('text', { x: (left + right) / 2, y: bottom + 44, 'text-anchor': 'middle', class: 'svg-axis-label' }, 'Share of predictions retained (most confident kept first)'),
          svgEl('polyline', { points: rets.map((r, i) => px(r).toFixed(1) + ',' + py(clin[i]).toFixed(1)).join(' '), fill: 'none', class: 'svg-curve-clin' }),
          svgEl('polyline', { points: rets.map((r, i) => px(r).toFixed(1) + ',' + py(src[i]).toFixed(1)).join(' '), fill: 'none', class: 'svg-curve-src' })
        )
        rets.forEach((r, i) => {
          svg.append(
            svgEl('circle', { cx: px(r), cy: py(clin[i]), r: 4.2, class: 'svg-dot-clin' }),
            svgEl('circle', { cx: px(r), cy: py(src[i]), r: 4.2, class: 'svg-dot-src' })
          )
        })

        // Pinned curve callouts locked directly onto the 80% and 50% points (using <line> + <rect> so <polyline> count stays 2)
        const c80x = px(80)
        const c80y = py(clin[2])
        const s50x = px(50)
        const s50y = py(src[4])
        svg.append(
          svgEl('line', { x1: c80x.toFixed(1), y1: c80y.toFixed(1), x2: (c80x + 8).toFixed(1), y2: (c80y - 26).toFixed(1), class: 'svg-callout-leader' }),
          svgEl('rect', { x: (c80x - 42).toFixed(1), y: (c80y - 46).toFixed(1), width: '154', height: '20', rx: '5', class: 'svg-callout-pill' }),
          svgEl('text', { x: (c80x + 35).toFixed(1), y: (c80y - 32).toFixed(1), 'text-anchor': 'middle', class: 'svg-callout-text' }, 'Clinical uncertainty (AURC 6.465)'),
          svgEl('line', { x1: s50x.toFixed(1), y1: s50y.toFixed(1), x2: (s50x - 48).toFixed(1), y2: (s50y + 22).toFixed(1), class: 'svg-callout-leader is-teal' }),
          svgEl('rect', { x: (s50x - 168).toFixed(1), y: (s50y + 14).toFixed(1), width: '164', height: '20', rx: '5', class: 'svg-callout-pill is-teal' }),
          svgEl('text', { x: (s50x - 86).toFixed(1), y: (s50y + 28).toFixed(1), 'text-anchor': 'middle', class: 'svg-callout-text' }, 'Source-aware UQ (AURC 6.437)')
        )

        svg.append(
          svgEl('rect', { x: 572, y: 48, width: 286, height: 214, rx: 8, class: 'svg-panel svg-panel--soft' }),
          svgEl('text', { x: 590, y: 74, class: 'svg-node-title' }, 'Valid Coverage, Unstable Triage'),
          svgEl('text', { x: 590, y: 100, class: 'svg-node-sub' }, 'Clinical-only selective AURC: 6.465'),
          svgEl('text', { x: 590, y: 120, class: 'svg-node-sub' }, 'Source-aware selective AURC: 6.437'),
          svgEl('text', { x: 590, y: 142, class: 'svg-node-sub svg-node-sub--brick' }, 'Internal ΔAURC: -0.027 (95% CI -0.092 to +0.036)'),
          svgEl('text', { x: 590, y: 162, class: 'svg-node-sub svg-node-sub--brick' }, 'Post-2020 ΔAURC: +0.054 (ranking flips sign)'),
          svgEl('line', { x1: 590, y1: 178, x2: 840, y2: 178, class: 'svg-grid-line' }),
          svgEl('text', { x: 590, y: 202, class: 'svg-node-sub' }, 'Whole-patient coverage: 90.6% (97.7% of visits)'),
          svgEl('text', { x: 590, y: 222, class: 'svg-node-sub' }, 'Mean 90% band width: 47.82 pts/yr (5.1x SD)'),
          svgEl('text', { x: 590, y: 246, class: 'svg-badge-text svg-badge-text--gold' }, 'SELECTIVE VERDICT: ABSTAIN')
        )

        noteBox.replaceChildren(
          h('strong', { textContent: 'Prediction bands meet their 90% coverage target while failing to isolate a low-error subgroup' }),
          h('p', {
            textContent:
              'Cluster split-conformal bands cover every follow-up visit for 90.6% of unseen participants because they span 47.82 MDS-UPDRS Part III points per year on average. Narrower bands barely outperform clinical-only triage internally (ΔAURC = -0.027) and reverse direction after 2020 (+0.054), so we explicitly abstain from selective deferral claims.'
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
   * 5. Paper 2: Sign-Collapse Morphing Scatter & Matched-Pairs Visualizer
   *    (With Live Target-Locked Moving Callouts & Dynamic Axis/Region Updates)
   * ------------------------------------------------------------------------*/
  function initSignCollapse() {
    const mount = document.querySelector('[data-sign-collapse]')
    if (!mount) return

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
        pts.push({ sx, sy, mean, label: null, title: null })
      }
      return pts
    }

    const ppmiPts = makeCloud(64, 0.676, 11).concat([
      { sx: 0.266, sy: 0.1, mean: 0.845, label: 'A', title: 'Case A (R-body)' },
      { sx: -0.385, sy: -0.5, mean: 0.91, label: 'B', title: 'Case B (L-body)' },
      { sx: -0.009, sy: 0.833, mean: 0.575, label: 'C', title: 'Case C (even scan)' },
      { sx: 0.67, sy: -0.143, mean: 0.455, label: 'D', title: 'Case D (conflict)' }
    ])
    const s4Pts = makeCloud(34, 0.551, 97).concat([
      { sx: 0.34, sy: 0.42, mean: 0.78, label: 'S4+', title: 'R-limb OFF example' },
      { sx: -0.36, sy: -0.39, mean: 0.81, label: 'S4-', title: 'L-limb OFF example' }
    ])
    const pairsPts = []
    for (let i = 0; i < 18; i++) {
      const magX = 0.12 + (i / 18) * 0.55
      const magY = 0.15 + ((i * 7) % 15) / 22
      const meanVal = 0.65 + (i % 5) * 0.12
      pairsPts.push({ sx: magX, sy: magY, mean: meanVal, label: i === 4 ? 'A*' : null, title: i === 4 ? 'Right-body twin (+)' : null })
      pairsPts.push({ sx: -magX, sy: -magY, mean: meanVal + 0.015, label: i === 4 ? 'B*' : null, title: i === 4 ? 'Left-body twin (-)' : null })
    }

    const datasets = {
      ppmi: {
        label: 'PPMI Discovery (n = 1,367)',
        pts: ppmiPts,
        stats: {
          signed: { r: 'r = 0.676 (P = 1.56e-183)', conc: '82.1% opposite-side agreement (1,092 of 1,330 non-tied)', desc: 'Keeping the algebraic sign places right-limb-dominant (Case A) and left-limb-dominant (Case B) patients in opposite diagonal quadrants, while leaving scan-exam disagreement (Case D) clearly visible.' },
          unsigned: { r: 'r = 0.206 (direction lost)', conc: 'Mirror-image hemispheres fold onto one quadrant', desc: 'Taking the absolute value folds Case B (-0.385, -0.500) across zero into the same positive region as Case A (+0.266, +0.100), erasing which hemisphere lost more dopamine.' },
          mean: { r: 'ΔR² = 0.000 over clinical baseline', conc: 'Left-right body orientation collapses to a flat line', desc: 'Averaging left and right putamen binding summarizes overall tracer loss while discarding every bit of hemisphere-specific direction.' }
        }
      },
      s4: {
        label: 'S4 OFF Replication (n = 56)',
        pts: s4Pts,
        stats: {
          signed: { r: 'r = 0.551 (95% CI 0.363 to 0.701)', conc: '75.9% opposite-side agreement (41 of 54 non-tied)', desc: 'Applying the exact same left-right coordinate in the independent S4 study (examined OFF dopaminergic medication) reproduces crossed striatal-motor biology without retuning.' },
          unsigned: { r: 'r = 0.058 (P = 0.672, null)', conc: 'Statistical alignment vanishes without sign', desc: 'Once hemisphere sign is stripped away in S4, unsigned asymmetry magnitude shows virtually zero linear relationship with limb asymmetry.' },
          mean: { r: 'Bilateral severity summary only', conc: 'Cannot distinguish left- from right-onset PD', desc: 'Bilateral mean SBR tracks overall nigrostriatal reserve rather than which side of the body carries heavier motor symptoms.' }
        }
      },
      pairs: {
        label: '365 Mirror-Image Pairs',
        pts: pairsPts,
        stats: {
          signed: { r: 'Median forecast separation: 0.823', conc: '365 opposite-sign pairs (281 also opposite clinically)', desc: 'Even when two people match tightly on total UPDRS-III, mean putamen SBR and asymmetry size, keeping the sign separates each mirror twin cleanly across zero.' },
          unsigned: { r: 'Mirror twins collapse together', conc: 'Opposite hemispheres share one unsigned score', desc: 'Under |R - L| / (R + L), a patient with +0.35 left-putamen depletion and a twin with -0.35 right-putamen depletion receive identical imaging scores.' },
          mean: { r: 'Matched within ±0.10 mean SBR', conc: 'Signed imaging widens twin separation (0.823 vs 0.736)', desc: 'Because each pair has nearly identical average binding by construction, mean SBR adds zero directional distinction beyond the clinical exam.' }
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

    let cycleTimer = null
    const cycleBtn = h('button', { className: 'vis-btn', type: 'button', 'aria-pressed': 'false', textContent: 'Animate 3-Mode Cycle' })
    function stopCycle() {
      if (cycleTimer !== null) {
        clearInterval(cycleTimer)
        cycleTimer = null
      }
      cycleBtn.setAttribute('aria-pressed', 'false')
      cycleBtn.textContent = 'Animate 3-Mode Cycle'
    }
    function cycleStep() {
      const next = (modes.findIndex(m => m.id === currentMode) + 1) % modes.length
      currentMode = modes[next].id
      updatePanel()
      morphToMode()
    }
    cycleBtn.addEventListener('click', () => {
      if (cycleTimer !== null) {
        stopCycle()
        return
      }
      cycleStep()
      if (isReducedMotion()) return
      cycleBtn.setAttribute('aria-pressed', 'true')
      cycleBtn.textContent = 'Stop 3-Mode Cycle'
      cycleTimer = setInterval(cycleStep, 2400)
    })
    document.addEventListener('pd-motion-change', stopCycle)
    window.addEventListener('pagehide', stopCycle)

    const splitGrid = h('div', { className: 'vis-split-layout' })
    const svgBox = h('div', { className: 'vis-svg-frame' })
    const statPanel = h('div', { className: 'vis-side-panel' })
    splitGrid.append(svgBox, statPanel)

    mount.replaceChildren(
      h('div', { className: 'vis-toolbar-row' }, h('div', { className: 'vis-toolbar', role: 'tablist', 'aria-label': 'Select cohort dataset' }, dsTabs), h('div', { className: 'vis-mode-group', role: 'tablist', 'aria-label': 'Select imaging summary representation' }, modeTabs, cycleBtn)),
      splitGrid,
      h('p', {
        className: 'evidence-footnote',
        textContent: 'Schematic scatter illustrating our published correlations, quadrant concordance rates, outcome-blind Cases A to D and matched mirror pairs without exposing row-level participant identifiers.'
      })
    )

    const left = 58
    const right = 524
    const top = 30
    const bottom = 285
    const toPxX = val => left + ((val + 1) / 2) * (right - left)
    const toPxY = val => bottom - ((val + 1) / 2) * (bottom - top)

    function targetCoords(pt, mode) {
      if (mode === 'signed') return { x: pt.sx, y: pt.sy }
      if (mode === 'unsigned') return { x: Math.abs(pt.sx) * 1.45 - 0.55, y: Math.abs(pt.sy) * 1.45 - 0.55 }
      return { x: (pt.mean - 0.85) * 1.1, y: 0.0 }
    }

    function xAxisCaption(mode) {
      if (mode === 'signed') return 'Putamen signed asymmetry A = (R - L) / (R + L)'
      if (mode === 'unsigned') return 'Unsigned magnitude |R - L| / (R + L) (hemisphere sign erased)'
      return 'Bilateral average binding (R + L) / 2 (direction collapsed)'
    }

    function yAxisCaption(mode) {
      if (mode === 'signed') return 'Signed limb laterality L'
      if (mode === 'unsigned') return 'Unsigned limb magnitude |L|'
      return 'Side distinction collapsed to zero'
    }

    function bannerCaptions(mode) {
      if (mode === 'signed') {
        return {
          topRight: 'Lower left putamen → heavier right limbs (+ / +)',
          botLeft: 'Lower right putamen → heavier left limbs (- / -)'
        }
      }
      if (mode === 'unsigned') {
        return {
          topRight: 'Opposite hemispheres fold into the same unsigned quadrant',
          botLeft: 'Negative values erased when |A| and |L| drop their signs'
        }
      }
      return {
        topRight: 'Averaging left + right putamen erases all limb-side orientation',
        botLeft: 'Every patient collapses onto the horizontal midline'
      }
    }

    let renderedDots = []
    let circleEls = []
    let anchorCallouts = []
    let xAxisEl = null
    let yAxisEl = null
    let topBannerEl = null
    let botBannerEl = null

    // Position pinned callout pills around moving anchor dots with collision avoidance
    function updatePinnedAnchorCallouts() {
      if (!anchorCallouts.length) return
      const placed = anchorCallouts.map((item, k) => {
        const p = renderedDots[item.idx]
        const cx = toPxX(p.x)
        const cy = toPxY(p.y)
        // Push outward away from plot center so callouts stay clear of dense cluster core
        const goLeft = cx > (left + right) * 0.56
        const baseDx = goLeft ? -62 : 62
        const baseDy = (k % 2 === 0 ? -24 : 24)
        return {
          ...item,
          cx,
          cy,
          px: Math.max(left + 56, Math.min(right - 56, cx + baseDx)),
          py: Math.max(top + 32, Math.min(bottom - 28, cy + baseDy))
        }
      })

      // Simple pairwise vertical separation so folded twins (e.g., A & B in Drop Sign / Mean mode) never overlap!
      placed.sort((a, b) => a.py - b.py)
      for (let pass = 0; pass < 3; pass++) {
        for (let i = 0; i < placed.length; i++) {
          for (let j = i + 1; j < placed.length; j++) {
            if (Math.abs(placed[i].px - placed[j].px) < 108 && Math.abs(placed[i].py - placed[j].py) < 23) {
              const mid = (placed[i].py + placed[j].py) / 2
              placed[i].py = Math.max(top + 28, mid - 12.5)
              placed[j].py = Math.min(bottom - 24, mid + 12.5)
            }
          }
        }
      }

      placed.forEach(a => {
        const pillW = 104
        const pillH = 19
        const edgeX = a.px >= a.cx ? a.px - pillW / 2 : a.px + pillW / 2
        a.lineEl.setAttribute('x1', a.cx.toFixed(1))
        a.lineEl.setAttribute('y1', a.cy.toFixed(1))
        a.lineEl.setAttribute('x2', edgeX.toFixed(1))
        a.lineEl.setAttribute('y2', a.py.toFixed(1))
        a.haloEl.setAttribute('cx', a.cx.toFixed(1))
        a.haloEl.setAttribute('cy', a.cy.toFixed(1))
        a.rectEl.setAttribute('x', (a.px - pillW / 2).toFixed(1))
        a.rectEl.setAttribute('y', (a.py - pillH / 2).toFixed(1))
        a.textEl.setAttribute('x', a.px.toFixed(1))
        a.textEl.setAttribute('y', (a.py + 3.5).toFixed(1))
      })
    }

    function syncModeTextElements() {
      if (xAxisEl) xAxisEl.textContent = xAxisCaption(currentMode)
      if (yAxisEl) yAxisEl.textContent = yAxisCaption(currentMode)
      const b = bannerCaptions(currentMode)
      if (topBannerEl) topBannerEl.textContent = b.topRight
      if (botBannerEl) botBannerEl.textContent = b.botLeft
    }

    function buildSvgScaffold() {
      const ds = datasets[currentDs]
      const svg = svgEl('svg', { viewBox: '0 0 555 326', class: 'vis-svg', role: 'img', 'aria-label': 'Sign collapse scatter plot for ' + ds.label })

      const b = bannerCaptions(currentMode)
      xAxisEl = svgEl('text', { x: (left + right) / 2, y: 317, 'text-anchor': 'middle', class: 'svg-axis-label' }, xAxisCaption(currentMode))
      yAxisEl = svgEl('text', { x: 18, y: (top + bottom) / 2, transform: 'rotate(-90 18 ' + ((top + bottom) / 2) + ')', 'text-anchor': 'middle', class: 'svg-axis-label' }, yAxisCaption(currentMode))
      topBannerEl = svgEl('text', { x: right - 10, y: top + 17, 'text-anchor': 'end', class: 'svg-quad-label' }, b.topRight)
      botBannerEl = svgEl('text', { x: left + 10, y: bottom - 9, class: 'svg-quad-label' }, b.botLeft)

      svg.append(
        svgEl('rect', { x: left, y: top, width: right - left, height: bottom - top, class: 'svg-panel svg-panel--soft' }),
        svgEl('line', { x1: left, x2: right, y1: toPxY(0), y2: toPxY(0), class: 'svg-zero-axis' }),
        svgEl('line', { x1: toPxX(0), x2: toPxX(0), y1: top, y2: bottom, class: 'svg-zero-axis' }),
        xAxisEl,
        yAxisEl,
        topBannerEl,
        botBannerEl
      )

      renderedDots = ds.pts.map(pt => targetCoords(pt, currentMode))
      circleEls = []
      anchorCallouts = []

      const calloutLayer = svgEl('g', { class: 'svg-pinned-layer' })

      ds.pts.forEach((pt, idx) => {
        const pos = renderedDots[idx]
        const cx = toPxX(pos.x).toFixed(1)
        const cy = toPxY(pos.y).toFixed(1)
        const isAnchor = Boolean(pt.label)
        const cEl = svgEl('circle', {
          cx,
          cy,
          r: isAnchor ? 6.2 : 4.1,
          class: isAnchor ? 'svg-scatter-anchor' : pt.sx * pt.sy >= 0 ? 'svg-scatter-conc' : 'svg-scatter-disc'
        })
        svg.append(cEl)
        circleEls.push(cEl)
        if (isAnchor) {
          const haloEl = svgEl('circle', { cx, cy, r: '9.5', class: 'svg-anchor-halo' })
          const lineEl = svgEl('line', { x1: cx, y1: cy, x2: cx, y2: cy, class: 'svg-callout-leader is-brick' })
          const rectEl = svgEl('rect', { x: cx, y: cy, width: '104', height: '19', rx: '5', class: 'svg-callout-pill is-brick' })
          const textEl = svgEl('text', { x: cx, y: cy, 'text-anchor': 'middle', class: 'svg-callout-text' }, pt.title || pt.label)
          calloutLayer.append(lineEl, haloEl, rectEl, textEl)
          anchorCallouts.push({ idx, haloEl, lineEl, rectEl, textEl })
        }
      })

      svg.append(calloutLayer)
      updatePinnedAnchorCallouts()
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
      syncModeTextElements()

      const start = Date.now()
      const duration = 560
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
        updatePinnedAnchorCallouts()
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
      stopCycle()
      currentMode = modes[idx].id
      updatePanel()
      morphToMode()
    })

    buildSvgScaffold()
    updatePanel()
  }

  /* --------------------------------------------------------------------------
   * 6. Paper 2: Scan-Exam Disagreement & 11-Biomarker FDR Explorer
   * ------------------------------------------------------------------------*/
  function initDiscordanceExplorer() {
    const mount = document.querySelector('[data-discordance-explorer]')
    if (!mount) return

    let view = 'persistence'
    let cutoff = '0.03'

    const cutoffOr = {
      '0.02': { or: 0.412, lo: 0.198, hi: 0.705, label: 'Cutoff > 0.02: OR = 0.412 (95% CI 0.198 to 0.705)' },
      '0.03': { or: 0.335, lo: 0.152, hi: 0.581, label: 'Cutoff > 0.03 (primary): OR = 0.335 (95% CI 0.152 to 0.581)' },
      '0.05': { or: 0.242, lo: 0.092, hi: 0.428, label: 'Cutoff > 0.05: OR = 0.242 (95% CI 0.092 to 0.428)' }
    }

    const viewTabs = [
      { id: 'persistence', label: '12-Month Dominant-Side Stability (n = 1,204)' },
      { id: 'biomarkers', label: '11 Fluid & Cognitive Biomarker Screen' }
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
        textContent: '|A| > ' + val + (val === '0.03' ? ' (primary)' : '')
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

      const svg = svgEl('svg', { viewBox: '0 0 880 318', class: 'vis-svg', role: 'img', 'aria-label': view === 'persistence' ? 'Dominant side persistence rates and adjusted odds ratios' : 'Benjamini-Hochberg false discovery rate screen across 11 biomarkers' })

      if (view === 'persistence') {
        const activeCut = cutoffOr[cutoff]
        svg.append(
          svgEl('text', { x: 24, y: 26, class: 'svg-kicker svg-kicker--teal' }, 'SHARE KEEPING THE SAME DOMINANT LIMB SIDE AT 12 MONTHS'),
          svgEl('text', { x: 458, y: 26, class: 'svg-kicker svg-kicker--brick' }, 'ADJUSTED ODDS RATIO FOR SIDE STABILITY (95% CI)')
        )

        const groups = [
          { name: 'Scan & exam agree at baseline (n = 893)', pct: 93.8, cls: 'svg-bar-gate' },
          { name: 'Nearly balanced putamen scan (n = 126)', pct: 77.8, cls: 'svg-bar-warn' },
          { name: 'Scan & exam point opposite ways (n = 163)', pct: 71.8, cls: 'svg-bar-naive' }
        ]
        groups.forEach((g, idx) => {
          const y0 = 56 + idx * 72
          svg.append(
            svgEl('text', { x: 24, y: y0 + 16, class: 'svg-node-title' }, g.name),
            svgEl('rect', { x: 24, y: y0 + 26, width: 316, height: 18, rx: 4, class: 'svg-bar-track' }),
            svgEl('rect', { x: 24, y: y0 + 26, width: ((g.pct / 100) * 316).toFixed(1), height: 18, rx: 4, class: g.cls }),
            svgEl('text', { x: 350, y: y0 + 40, class: 'svg-node-title' }, g.pct.toFixed(1) + '%')
          )
        })

        const fx0 = 636
        const fxScale = val => fx0 + (val / 1.2) * 204
        svg.append(
          svgEl('line', { x1: fxScale(1.0), x2: fxScale(1.0), y1: 42, y2: 274, class: 'svg-cutoff-line' }),
          svgEl('text', { x: fxScale(1.0), y: 40, 'text-anchor': 'middle', class: 'svg-node-sub svg-node-sub--brick' }, 'No effect (OR = 1.0)')
        )
        ;[0, 0.5, 1.0].forEach(t =>
          svg.append(svgEl('text', { x: fxScale(t), y: 296, 'text-anchor': 'middle', class: 'svg-axis-label' }, t.toFixed(1)))
        )

        const forest = [
          { lbl: 'Continuous conflict (per IQR)', or: 0.491, lo: 0.297, hi: 0.711, hl: true },
          { lbl: activeCut.label.split(':')[0], or: activeCut.or, lo: activeCut.lo, hi: activeCut.hi, hl: true },
          { lbl: 'Excluding 12m tied exams', or: 0.462, lo: 0.257, hi: 0.703, hl: false },
          { lbl: 'Same-month scan + exam pairs', or: 0.425, lo: 0.191, hi: 0.689, hl: false },
          { lbl: 'Pooled 12-to-36-month visits', or: 0.629, lo: 0.425, hi: 0.895, hl: false }
        ]
        forest.forEach((f, idx) => {
          const y0 = 66 + idx * 43
          const cx = fxScale(f.or)
          svg.append(
            svgEl('text', { x: 626, y: y0 + 4, 'text-anchor': 'end', class: f.hl ? 'svg-node-title' : 'svg-node-sub' }, f.lbl),
            svgEl('line', { x1: fxScale(f.lo), x2: fxScale(f.hi), y1: y0, y2: y0, class: f.hl ? 'svg-ci-accent' : 'svg-ci-line' }),
            svgEl('circle', { cx: cx.toFixed(1), cy: y0, r: f.hl ? 5.5 : 4.2, class: f.hl ? 'svg-scatter-anchor' : 'svg-dot-src' }),
            svgEl('text', { x: (fxScale(f.hi) + 6).toFixed(1), y: y0 + 4, class: 'svg-axis-label' }, f.or.toFixed(2))
          )
        })

        detailBox.replaceChildren(
          h('strong', { textContent: activeCut.label + ' · Continuous conflict OR = 0.491 (95% CI 0.297 to 0.711)' }),
          h('p', {
            textContent:
              'When putamen DaT-SPECT and the bedside motor exam point to opposite hemispheres at baseline (13.5% of landmarks), only 71.8% of participants keep the same dominant limb side one year later compared with 93.8% when scan and exam agree, and 12-month forecast error runs slightly higher (+0.0212 units per IQR).'
          })
        )
      } else {
        const qLineX = 270 + 0.05 * 550
        svg.append(
          svgEl('text', { x: 24, y: 26, class: 'svg-kicker svg-kicker--teal' }, 'BENJAMINI-HOCHBERG ADJUSTED q-VALUES ACROSS 11 PRE-CUTOFF BIOMARKERS'),
          svgEl('line', { x1: qLineX, x2: qLineX, y1: 44, y2: 286, class: 'svg-cutoff-line' }),
          svgEl('text', { x: qLineX + 8, y: 54, class: 'svg-node-sub svg-node-sub--brick' }, 'FDR q = 0.05 discovery threshold (0 of 11 pass)')
        )

        const assays = [
          { name: 'CSF alpha-synuclein SAA positivity', q: 0.322, note: '77.2% positive in conflict (n = 57) vs 88.8% in agreement (n = 295); raw P = 0.029 → adjusted q = 0.322' },
          { name: 'CSF Aβ42, t-tau, p-tau181 & α-synuclein', q: 0.64, note: 'All adjusted q >= 0.322 across cerebrospinal fluid protein assays' },
          { name: 'Serum NfL, plasma GFAP, GCase & MoCA', q: 0.82, note: 'All adjusted q >= 0.322 across neuronal injury, glial, lysosomal and cognitive markers' }
        ]
        assays.forEach((a, idx) => {
          const y0 = 80 + idx * 68
          const tipX = 270 + a.q * 550
          svg.append(
            svgEl('text', { x: 24, y: y0 + 15, class: 'svg-node-title' }, a.name),
            svgEl('rect', { x: 270, y: y0 + 2, width: 550, height: 16, rx: 4, class: 'svg-bar-track' }),
            svgEl('rect', { x: 270, y: y0 + 2, width: (a.q * 550).toFixed(1), height: 16, rx: 4, class: 'svg-bar-era-old' }),
            svgEl('circle', { cx: tipX.toFixed(1), cy: y0 + 10, r: 4.5, class: 'svg-dot-clin' }),
            svgEl('text', { x: 270, y: y0 + 36, class: 'svg-node-sub' }, a.note)
          )
        })

        detailBox.replaceChildren(
          h('strong', { textContent: 'All 11 pre-cutoff fluid and cognitive markers remain above false-discovery control (lowest q = 0.322)' }),
          h('p', {
            textContent:
              'CSF alpha-synuclein seed amplification was nominally slightly lower among disagreeing records (77.2% vs 88.8%, Fisher P = 0.029), yet once we account for testing 11 candidate fluid and cognitive markers together, every adjusted q-value sits at 0.322 or higher. Baseline scan-exam conflict therefore serves as a practical stability flag rather than a resolved molecular subtype.'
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
  initSignCollapse()
  initDiscordanceExplorer()
})()
