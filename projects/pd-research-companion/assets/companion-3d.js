;(() => {
  'use strict'

  const SVG_NS = 'http://www.w3.org/2000/svg'
  const isReducedMotion = () => document.documentElement.dataset.motion === 'reduced'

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

  function makeTabs(items, dataName) {
    return items.map((item, idx) =>
      h('button', {
        className: 'vis-tab',
        type: 'button',
        role: 'tab',
        'aria-selected': String(idx === 0),
        tabindex: idx === 0 ? '0' : '-1',
        ['data-' + dataName]: item.id,
        textContent: item.label
      })
    )
  }

  function syncTabs(buttons, dataName, activeId) {
    buttons.forEach(btn => {
      const on = btn.dataset[dataName.replace(/-([a-z])/g, (_, c) => c.toUpperCase())] === activeId
      btn.setAttribute('aria-selected', String(on))
      btn.tabIndex = on ? 0 : -1
    })
  }

  const prefixOf = mount => (mount.dataset.assetPrefix || 'assets/images').replace(/\/$/, '')

  function stageImage(prefix, file, box, cls) {
    return svgEl('image', {
      href: prefix + '/renders/' + file,
      x: box.x,
      y: box.y,
      width: box.w,
      height: box.h,
      preserveAspectRatio: 'xMidYMid meet',
      class: 'svg-stage-img' + (cls ? ' ' + cls : ''),
      'data-render': file,
      'aria-hidden': 'true'
    })
  }

  const pt = (box, lm) => ({ x: box.x + lm[0] * box.w, y: box.y + lm[1] * box.h })

  function curve(a, b, bend) {
    const mx = (a.x + b.x) / 2
    const my = (a.y + b.y) / 2
    const dx = b.x - a.x
    const dy = b.y - a.y
    return 'M ' + a.x.toFixed(1) + ' ' + a.y.toFixed(1) + ' Q ' + (mx - dy * bend).toFixed(1) + ' ' + (my + dx * bend).toFixed(1) + ' ' + b.x.toFixed(1) + ' ' + b.y.toFixed(1)
  }

  function loopPath(points, bend) {
    let d = 'M ' + points[0].x.toFixed(1) + ' ' + points[0].y.toFixed(1)
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1]
      const b = points[i]
      const mx = (a.x + b.x) / 2
      const my = (a.y + b.y) / 2
      const dx = b.x - a.x
      const dy = b.y - a.y
      d += ' Q ' + (mx - dy * bend).toFixed(1) + ' ' + (my + dx * bend).toFixed(1) + ' ' + b.x.toFixed(1) + ' ' + b.y.toFixed(1)
    }
    return d
  }

  function textLines(x, y, lines, cls, lineHeight, anchor) {
    return lines.map((line, i) =>
      svgEl('text', { x, y: y + i * (lineHeight || 15), class: cls || 'svg-node-sub', 'text-anchor': anchor || 'start' }, line)
    )
  }

  function card(x, y, w, hgt, title, lines, opts) {
    const o = opts || {}
    const g = svgEl('g', { class: 'svg-info-card' })
    g.append(
      svgEl('rect', { x, y, width: w, height: hgt, rx: 8, class: 'svg-card ' + (o.cls || '') }),
      svgEl('text', { x: x + 14, y: y + 22, class: 'svg-node-title' }, title)
    )
    const body = lines.slice()
    const openLine = o.openLine
    textLines(x + 14, y + 42, body, 'svg-node-sub', 15).forEach(t => g.append(t))
    if (openLine) {
      g.append(svgEl('text', { x: x + 14, y: y + 42 + body.length * 15, class: 'svg-node-sub svg-node-sub--brick' }, openLine))
    }
    if (o.badge) {
      g.append(
        svgEl('circle', { cx: x + w - 18, cy: y + 18, r: 11, class: 'svg-step-badge svg-step-badge--pass' }),
        svgEl('text', { x: x + w - 18, y: y + 22, 'text-anchor': 'middle', class: 'svg-step-num' }, String(o.badge))
      )
    }
    return g
  }

  // High-contrast target-pinned callout pill anchored directly to anatomical landmark p
  function pinnedCallout(p, label, dx, dy, tone) {
    const pillW = Math.max(88, label.length * 6.4 + 18)
    const pillH = 21
    const cx = p.x + dx
    const cy = p.y + dy
    const edgeX = dx >= 0 ? cx - pillW / 2 : cx + pillW / 2
    const g = svgEl('g', { class: 'svg-pinned-landmark' })
    g.append(
      svgEl('line', { x1: p.x.toFixed(1), y1: p.y.toFixed(1), x2: edgeX.toFixed(1), y2: cy.toFixed(1), class: 'svg-callout-leader' + (tone ? ' is-' + tone : '') }),
      svgEl('circle', { cx: p.x.toFixed(1), cy: p.y.toFixed(1), r: '8.2', class: 'svg-anchor-halo' }),
      svgEl('circle', { cx: p.x.toFixed(1), cy: p.y.toFixed(1), r: '4.8', class: 'svg-lm-dot' + (tone ? ' is-' + tone : '') }),
      svgEl('rect', { x: (cx - pillW / 2).toFixed(1), y: (cy - pillH / 2).toFixed(1), width: pillW.toFixed(1), height: String(pillH), rx: '6', class: 'svg-callout-pill' + (tone ? ' is-' + tone : '') }),
      svgEl('text', { x: cx.toFixed(1), y: (cy + 3.8).toFixed(1), 'text-anchor': 'middle', class: 'svg-callout-text' }, label)
    )
    return g
  }

  function chip(label, kind) {
    return h('span', { className: 'vis-chip vis-chip--' + kind, textContent: label })
  }

  function rangeRow(label, min, max, step, value, onInput) {
    const output = h('output', { textContent: String(value) })
    const input = h('input', { type: 'range', min: String(min), max: String(max), step: String(step), value: String(value), 'aria-label': label })
    input.addEventListener('input', () => {
      output.textContent = input.value
      onInput(Number(input.value))
    })
    const row = h('label', { className: 'vis-range-row' }, h('span', { textContent: label }), input, output)
    return { row, input, output }
  }

  /* --------------------------------------------------------------------------
   * 1. Hub: Multi-Scale Walkthrough (Body, Striatum, Loops, Biofluids, Gates)
   * ------------------------------------------------------------------------*/
  function initMultiscaleTheater() {
    const mount = document.querySelector('[data-multiscale-theater]')
    if (!mount) return
    const prefix = prefixOf(mount)

    const BODY = { x: 14, y: 18, w: 236.4, h: 400 }
    const BRAIN = { x: 244, y: 6, w: 500, h: 437.5 }
    const bodyLm = { head: [0.5, 0.126], rhand: [0.088, 0.566], lhand: [0.912, 0.566] }
    const lm = {
      motor: [0.609, 0.395],
      frontal: [0.725, 0.356],
      caudate: [0.615, 0.495],
      putamen: [0.626, 0.546],
      gpi: [0.59, 0.575],
      va: [0.54, 0.534],
      md: [0.512, 0.555],
      nigra: [0.543, 0.651]
    }
    const P = key => pt(BRAIN, lm[key])
    const BP = key => pt(BODY, bodyLm[key])

    function rings(p, strong) {
      const g = svgEl('g', { class: 'svg-ring-group' })
      ;[9, 16, 23].forEach((r, i) => g.append(svgEl('circle', { cx: p.x, cy: p.y, r, class: 'svg-tremor-ring svg-tremor-ring--d' + i + (strong ? '' : ' is-quiet') })))
      return g
    }

    function pulsePair(d, tone, dashed) {
      const g = svgEl('g')
      g.append(svgEl('path', { d, class: 'svg-flow-wire svg-flow-wire--' + tone + (dashed ? ' is-dashed' : '') }))
      if (!isReducedMotion()) g.append(svgEl('path', { d, class: 'svg-flow-pulse svg-flow-pulse--' + tone }))
      return g
    }

    const scales = [
      {
        id: 's1',
        label: '1 · Bedside Limb Exam',
        dimBody: false,
        dimBrain: true,
        title: 'At the bedside: comparing left and right limbs item by item',
        body: 'During an MDS-UPDRS Part III motor exam, a clinician scores 11 matched movements on both sides of the body: arm and leg stiffness, finger taps, hand opening, wrist rotation, toe taps, leg agility, and resting, postural and action tremor. Keeping the algebraic sign of (Right - Left) / (Right + Left) preserves which side of the body carries heavier symptoms.',
        chips: [['Recorded: 11 matched right/left item pairs', 'observed'], ['Tracked separately: midline gait & posture', 'observed']],
        draw(svg) {
          const r = BP('rhand')
          const l = BP('lhand')
          svg.append(rings(r, true), rings(l, false))
          svg.append(
            pinnedCallout(r, 'Patient right hand (+)', 56, 44, 'teal'),
            pinnedCallout(l, 'Patient left hand (-)', -54, 44, 'brick')
          )
          svg.append(
            card(280, 56, 448, 156, 'How 11 limb pairs become one signed coordinate L', [
              'Stiffness (arm & leg) · Finger taps · Hand opening',
              'Wrist pronation-supination · Toe taps · Leg agility',
              'Resting, postural and kinetic tremor (arm & leg)',
              'Signed laterality L = (Right sum - Left sum) / (Right sum + Left sum)'
            ])
          )
        }
      },
      {
        id: 's2',
        label: '2 · Striatal Imaging',
        dimBody: true,
        dimBrain: false,
        title: 'Inside the striatum: dopamine nerve terminals in each putamen',
        body: 'DaT-SPECT measures dopamine-transporter density in the left and right putamen and caudate, where ascending fibers from the substantia nigra terminate. Instead of averaging both hemispheres together, we keep the signed ratio A = (S_R - S_L) / (S_R + S_L) so lower left-putamen binding stays clearly distinct from lower right-putamen binding.',
        chips: [['Recorded: left & right putamen SBR', 'observed'], ['Computed: signed asymmetry A on [-1, +1]', 'inferred']],
        draw(svg) {
          const n = P('nigra')
          const p = P('putamen')
          const c = P('caudate')
          svg.append(pulsePair(curve(n, p, 0.18), 'brick'), pulsePair(curve(n, c, -0.18), 'brick'))
          svg.append(
            pinnedCallout(c, 'Caudate head (executive)', 106, -34, 'teal'),
            pinnedCallout(p, 'Putamen (primary motor SBR)', 114, 18, 'teal'),
            pinnedCallout(n, 'Substantia nigra (dopamine origin)', -116, 32, 'brick')
          )
          svg.append(
            card(264, 328, 356, 96, 'What Specific Binding Ratio (SBR) means', [
              'Radiotracer uptake in the putamen or caudate relative',
              'to an occipital background region. Lower SBR marks',
              'greater loss of presynaptic dopamine terminals.'
            ])
          )
        }
      },
      {
        id: 's3',
        label: '3 · Crossed Loops',
        dimBody: false,
        dimBrain: false,
        title: 'Why brain and body cross: basal-ganglia loops and brainstem decussation',
        body: 'Signals cycle from primary motor cortex through the putamen, internal pallidum (GPi) and motor thalamus back to cortex, while a parallel loop links prefrontal cortex with the caudate head. Descending motor fibers then cross the midline in the brainstem, explaining why left-putamen loss drives right-arm and right-leg motor signs.',
        chips: [['Reference anatomy: NIH 3D / Allen Atlas', 'inferred'], ['Open: patient-specific tractography', 'open']],
        draw(svg) {
          const motorKeys = ['motor', 'putamen', 'gpi', 'va', 'motor'].map(P)
          const assocKeys = ['frontal', 'caudate', 'gpi', 'md', 'frontal'].map(P)
          svg.append(pulsePair(loopPath(motorKeys, 0.12), 'teal'), pulsePair(loopPath(assocKeys, -0.12), 'plum', true))
          svg.append(
            pinnedCallout(P('motor'), 'Motor cortex', -82, -26, 'teal'),
            pinnedCallout(P('frontal'), 'Prefrontal cortex', 74, -24, 'plum'),
            pinnedCallout(P('caudate'), 'Caudate head', 92, -6, 'plum'),
            pinnedCallout(P('putamen'), 'Putamen', 86, 22, 'teal'),
            pinnedCallout(P('gpi'), 'Internal pallidum (GPi)', 98, 52, 'teal'),
            pinnedCallout(P('va'), 'Motor thalamus', -88, 22, 'teal')
          )
          const hand = BP('rhand')
          const n = P('nigra')
          svg.append(pulsePair('M ' + n.x.toFixed(1) + ' ' + n.y.toFixed(1) + ' C ' + n.x.toFixed(1) + ' 400, 160 420, ' + (hand.x + 10).toFixed(1) + ' ' + (hand.y + 12).toFixed(1), 'teal', true))
          svg.append(rings(hand, true))
          svg.append(
            svgEl('rect', { x: '276', y: '414', width: '344', height: '24', rx: '6', class: 'svg-callout-pill is-teal' }),
            svgEl('text', { x: '448', y: '430', 'text-anchor': 'middle', class: 'svg-callout-text' }, 'Corticospinal fibers cross the midline to opposite limbs')
          )
        }
      },
      {
        id: 's4',
        label: '4 · Biofluids & Meds',
        dimBody: true,
        dimBrain: true,
        title: 'Whole-person biological context: dated fluid markers and medication logs',
        body: 'Cerebrospinal fluid assays, blood markers and levodopa logs carry systemic biological context, yet they arrive on irregular schedules and have no left-or-right hemisphere label. We keep each assay timestamped with a 24-month freshness half-life and never mistake an unrecorded test for a healthy result.',
        chips: [['Recorded: dated assay values & gaps', 'observed'], ['Tested: 0 of 11 explain scan-exam conflict', 'open']],
        draw(svg) {
          const items = [
            ['CSF α-synuclein & SAA', ['Seed-amplification call plus', 'quantitative CSF protein level'], 'Systemic assay (no hemisphere tag)'],
            ['Serum NfL & plasma GFAP', ['Axonal injury and astrocytic', 'activity markers in blood'], 'Tracks systemic injury, not limb side'],
            ['CSF Aβ42 & phosphorylated tau', ['Alzheimer co-pathology screen', '(Aβ42, t-tau, p-tau181)'], 'Paired with MoCA cognitive slope'],
            ['Blood GCase activity', ['Lysosomal glucocerebrosidase', 'enzyme rate before cutoff'], '14 months old in Case P1-B'],
            ['Levodopa dose & ON/OFF exam', ['Active LEDD (mg/day) and', 'medication state at visit'], 'Missing log stays unknown, never zero']
          ]
          items.forEach((it, i) => {
            const x = i % 2 === 0 ? 262 : 504
            const y = 24 + Math.floor(i / 2) * 134
            svg.append(card(x, y, 234, 122, it[0], it[1], { openLine: it[2] }))
          })
          svg.append(card(504, 292, 234, 122, '24-month freshness half-life', ['Every test carries its age in months.', 'Older assays stay informative while', 'receiving proportionally gentler weight.'], { cls: 'is-soft' }))
        }
      },
      {
        id: 's5',
        label: '5 · Models & Gates',
        dimBody: true,
        dimBrain: true,
        title: 'From measurements to honest claims: six modeling & validation building blocks',
        body: 'We summarize multi-domain history with rank-based coordinates, forecast future change with participant-disjoint linear and bounded fractional-logit models, verify against deep sequence controls, calibrate conformal prediction bands, and hold every claim accountable to seven sequential validation gates.',
        chips: [['Tested on unseen people & sites', 'inferred'], ['Explicit stopping verdicts on shift', 'open']],
        draw(svg) {
          const steps = [
            ['Freshness-weighted ranks', ['Rank each marker inside training', 'folds on [-1, +1] and weight by', 'how recently it was measured']],
            ['Participant-disjoint ridge', ['Every visit of a person stays in', 'one fold; 10,000 cluster bootstraps', 'plus bounded fractional-logit checks']],
            ['Deep sequence checks', ['Recurrent (GRU) and time-patch', 'neural networks verify whether', 'nonlinear history changes results']],
            ['Cluster conformal bands', ['Calibrated on separate people so', '90.6% of unseen trajectories fall', 'entirely inside the 90% band']],
            ['Quantile bands (Paper 2)', ['Conformalized quantile regression', 'provides separate 90% bounds on', '12-month signed limb balance']],
            ['Seven sequential gates', ['Chronology, people, 52 sites,', 'practical size, 2020+ era, error', 'triage and external PDBP transfer']]
          ]
          const centers = steps.map((_, i) => ({ x: (i % 2 === 0 ? 262 : 504) + 116, y: 30 + Math.floor(i / 2) * 134 + 60 }))
          svg.append(pulsePair(loopPath(centers, 0), 'teal', true))
          steps.forEach((s, i) => {
            const x = i % 2 === 0 ? 262 : 504
            const y = 30 + Math.floor(i / 2) * 134
            svg.append(card(x, y, 234, 118, s[0], s[1], { badge: i + 1 }))
          })
        }
      }
    ]

    let current = 0
    let timer = null

    const tabs = makeTabs(scales.map(s => ({ id: s.id, label: s.label })), 'scale')
    const tourBtn = h('button', { className: 'vis-btn', type: 'button', 'aria-pressed': 'false', textContent: 'Auto-play 5-scale tour' })
    const svgFrame = h('div', { className: 'vis-svg-frame' })
    const sideCard = h('div', { className: 'vis-side-panel' })
    mount.replaceChildren(
      h('div', { className: 'vis-toolbar-row' }, h('div', { className: 'vis-toolbar', role: 'tablist', 'aria-label': 'Choose a scale of the patient record' }, tabs), tourBtn),
      h('div', { className: 'vis-split-layout vis-split-layout--stage' }, svgFrame, sideCard)
    )

    function stopTour() {
      if (timer !== null) {
        clearInterval(timer)
        timer = null
      }
      tourBtn.setAttribute('aria-pressed', 'false')
      tourBtn.textContent = 'Auto-play 5-scale tour'
    }

    function render() {
      const s = scales[current]
      syncTabs(tabs, 'scale', s.id)
      const svg = svgEl('svg', {
        viewBox: '0 0 760 450',
        class: 'vis-svg vis-svg--stage',
        role: 'img',
        'aria-label': 'Three-dimensional human body and brain reference renders with the ' + s.label + ' layer highlighted'
      })
      svg.append(
        stageImage(prefix, 'body_R.png', BODY, s.dimBody ? 'svg-dim' : ''),
        stageImage(prefix, 'reference_pathways.png', BRAIN, s.dimBrain ? 'svg-dim' : '')
      )
      svg.append(svgEl('text', { x: BODY.x + 118, y: 440, 'text-anchor': 'middle', class: 'svg-lm-label' }, 'Reference atlas silhouette (illustrative)'))
      s.draw(svg)
      svgFrame.replaceChildren(svg)
      sideCard.replaceChildren(
        h('span', { className: 'vis-pill vis-pill--pass', textContent: 'View ' + (current + 1) + ' of ' + scales.length }),
        h('h3', { textContent: s.title }),
        h('p', { className: 'vis-panel-text', textContent: s.body }),
        h('div', { className: 'vis-chip-row' }, s.chips.map(c => chip(c[0], c[1])))
      )
    }

    wireTablist(tabs, idx => {
      stopTour()
      current = idx
      render()
    })

    tourBtn.addEventListener('click', () => {
      if (timer !== null) {
        stopTour()
        return
      }
      if (isReducedMotion()) {
        current = (current + 1) % scales.length
        render()
        return
      }
      tourBtn.setAttribute('aria-pressed', 'true')
      tourBtn.textContent = 'Pause 5-scale tour'
      timer = setInterval(() => {
        current = (current + 1) % scales.length
        render()
      }, 5200)
    })

    document.addEventListener('pd-motion-change', () => {
      if (isReducedMotion()) stopTour()
      render()
    })
    window.addEventListener('pagehide', stopTour)
    render()
  }

  /* --------------------------------------------------------------------------
   * 2. Paper 2: Brain-to-Body Pathway with 11-Item Motor Profile
   * ------------------------------------------------------------------------*/
  const ITEM_NAMES = [
    'Arm rigidity',
    'Leg rigidity',
    'Finger tapping',
    'Hand movements',
    'Pronation/supination',
    'Toe tapping',
    'Leg agility',
    'Postural hand tremor',
    'Kinetic hand tremor',
    'Arm rest tremor',
    'Leg rest tremor'
  ]

  const CASES = {
    A: {
      label: 'Case A · Right-Body Match',
      brainFile: 'brain_L.png',
      bodyFile: 'body_R.png',
      lPut: 0.62, rPut: 1.07, putSigned: '+0.266',
      lCau: 1.82, rCau: 2.19,
      lMot: 9, rMot: 11, motSigned: '+0.100', totalMotor: 31,
      status: 'SCAN & EXAM AGREE', cls: 'pass',
      lowerBrain: 'left', affectedBody: 'right',
      left: [1, 1, 1, 1, 2, 1, 1, 0, 1, 0, 0],
      right: [2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0],
      mapText: ['Lower left putamen binding aligns across', 'the midline with heavier right-limb signs'],
      phenotype: 'Right-sided stiffness and tremor predominate on exam (right arm rigidity 2 vs 1; right resting and postural hand tremor 1 vs 0).',
      ridgeSigned: '+0.249', ridgeClin: '+0.106', cqrMed: '+0.170 [-1.000, +0.549]', observed: '0.000',
      summary: 'Left putamen binding is lower than right (0.62 vs 1.07, A = +0.266), matching heavier right-body symptoms through the crossed motor tract (11 vs 9, baseline laterality +0.100). One year later, both body sides scored equally (0.000), showing why even textbook baseline anatomy cannot guarantee an individual trajectory.'
    },
    B: {
      label: 'Case B · Left-Body Mirror',
      brainFile: 'brain_R.png',
      bodyFile: 'body_L.png',
      lPut: 1.26, rPut: 0.56, putSigned: '-0.385',
      lCau: 2.43, rCau: 2.19,
      lMot: 6, rMot: 2, motSigned: '-0.500', totalMotor: 12,
      status: 'MIRROR AGREEMENT', cls: 'pass',
      lowerBrain: 'right', affectedBody: 'left',
      left: [1, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0],
      right: [0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0],
      mapText: ['Lower right putamen binding aligns across', 'the midline with heavier left-limb signs'],
      phenotype: 'Left-sided slowness and stiffness predominate (left finger taps, hand movements, wrist rotation and arm rigidity each 1 vs 0 on the right).',
      ridgeSigned: '-0.472', ridgeClin: '-0.322', cqrMed: '-0.443 [-1.000, -0.089]', observed: '-0.500',
      summary: 'The mirror twin of Case A: right putamen binding is much lower than left (0.56 vs 1.26, A = -0.385), matching heavier left-limb burden (6 vs 2, baseline laterality -0.500). Keeping the imaging sign pulled the held-out 12-month forecast to -0.472, right beside the actual -0.500 follow-up exam.'
    },
    C: {
      label: 'Case C · Balanced Scan',
      brainFile: 'brain_neutral.png',
      bodyFile: 'body_R.png',
      lPut: 0.58, rPut: 0.57, putSigned: '-0.009',
      lCau: 1.19, rCau: 1.73,
      lMot: 1, rMot: 11, motSigned: '+0.833', totalMotor: 17,
      status: 'NEAR-EVEN PUTAMEN SCAN', cls: 'warn',
      lowerBrain: 'none', affectedBody: 'right',
      left: [0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0],
      right: [2, 1, 1, 1, 0, 2, 0, 0, 1, 3, 0],
      mapText: ['Nearly equal left and right putamen SBR', 'alongside strongly right-sided limb signs'],
      phenotype: 'Pronounced right-sided resting tremor and stiffness (right arm rest tremor 3 vs 0, arm rigidity 2 vs 0, toe tapping 2 vs 0).',
      ridgeSigned: '+0.538', ridgeClin: '+0.647', cqrMed: '+0.603 [-1.000, +1.000]', observed: '0.000',
      summary: 'Left and right putamen binding are almost tied (0.58 vs 0.57, A = -0.009), even though the bedside exam leans sharply to the right (11 vs 1). Signed putamen imaging tempered the clinical forecast slightly (+0.647 to +0.538), and by 12 months limb symptoms balanced out to 0.000.'
    },
    D: {
      label: 'Case D · Scan-Exam Conflict',
      brainFile: 'brain_L.png',
      bodyFile: 'body_L.png',
      lPut: 0.15, rPut: 0.76, putSigned: '+0.670',
      lCau: 2.12, rCau: 2.28,
      lMot: 12, rMot: 9, motSigned: '-0.143', totalMotor: 30,
      status: 'DIRECTIONAL CONFLICT', cls: 'stop',
      lowerBrain: 'left', affectedBody: 'left',
      left: [0, 0, 2, 2, 1, 3, 3, 0, 1, 0, 0],
      right: [2, 0, 1, 1, 0, 2, 2, 0, 1, 0, 0],
      mapText: ['Severe left putamen loss points right,', 'while the baseline exam leans slightly left'],
      phenotype: 'Heavier left-limb bradykinesia (left toe taps and leg agility 3 vs 2; hand movements 2 vs 1), alongside right arm stiffness (2 vs 0).',
      ridgeSigned: '+0.333', ridgeClin: '-0.073', cqrMed: '-0.031 [-1.000, +0.333]', observed: '+0.143',
      summary: 'Left putamen binding is deeply reduced (0.15 vs 0.76, A = +0.670), which normally drives right-limb symptoms, yet the baseline exam scores higher on the left (12 vs 9, baseline laterality -0.143). Twelve months later, clinical dominance flipped to +0.143 toward the scan-indicated side.'
    }
  }

  function butterflySvg(c) {
    const svg = svgEl('svg', { viewBox: '0 0 420 300', class: 'vis-svg vis-svg--small', role: 'img', 'aria-label': 'Paired MDS-UPDRS Part III item scores for the left and right side of the body' })
    const cx = 290
    const k = 22
    svg.append(
      svgEl('text', { x: cx - 8, y: 14, 'text-anchor': 'end', class: 'svg-kicker svg-kicker--teal' }, 'LEFT LIMBS'),
      svgEl('text', { x: cx + 8, y: 14, class: 'svg-kicker svg-kicker--brick' }, 'RIGHT LIMBS')
    )
    ;[-4, -2, 2, 4].forEach(v => svg.append(svgEl('line', { x1: cx + v * k, x2: cx + v * k, y1: 22, y2: 272, class: 'svg-grid-line' })))
    svg.append(svgEl('line', { x1: cx, x2: cx, y1: 22, y2: 272, class: 'svg-zero-axis' }))
    ITEM_NAMES.forEach((name, i) => {
      const y = 34 + i * 23
      const l = c.left[i]
      const r = c.right[i]
      const g = svgEl('g', { class: 'svg-butterfly-row' })
      g.append(svgEl('text', { x: 4, y: y + 10, class: 'svg-node-sub' }, name))
      if (l > 0) {
        g.append(
          svgEl('rect', { x: cx - l * k, y, width: l * k, height: 13, rx: 2, class: 'svg-bar-gate svg-butterfly-left' }),
          svgEl('text', { x: cx - l * k - 4, y: y + 10, 'text-anchor': 'end', class: 'svg-node-sub' }, String(l))
        )
      }
      if (r > 0) {
        g.append(
          svgEl('rect', { x: cx, y, width: r * k, height: 13, rx: 2, class: 'svg-bar-naive svg-butterfly-right' }),
          svgEl('text', { x: cx + r * k + 4, y: y + 10, 'text-anchor': 'start', class: 'svg-node-sub' }, String(r))
        )
      }
      svg.append(g)
    })
    ;[4, 2, 0, 2, 4].forEach((v, i) => svg.append(svgEl('text', { x: cx + (i - 2) * 2 * k, y: 292, 'text-anchor': 'middle', class: 'svg-axis-label' }, String(v))))
    return svg
  }

  function initPathwayExplorer() {
    const mount = document.querySelector('[data-pathway-explorer]')
    if (!mount) return
    const prefix = prefixOf(mount)

    const BODY = { x: 10, y: 22, w: 236.4, h: 400 }
    const BRAIN = { x: 262, y: 44, w: 360, h: 294.5 }
    const LMSET = { put: { L: [0.593, 0.539], R: [0.395, 0.548] }, neutral: { L: [0.601, 0.535], R: [0.438, 0.531] } }
    const handR = pt(BODY, [0.088, 0.566])
    const handL = pt(BODY, [0.912, 0.566])
    const keys = Object.keys(CASES)

    let current = 'A'
    let showCaudate = false

    const tabs = makeTabs(keys.map(k => ({ id: k, label: CASES[k].label })), 'path-case')
    const caudateBtn = h('button', { className: 'vis-btn', type: 'button', 'aria-pressed': 'false', textContent: 'Overlay Caudate SBR' })
    const stageFrame = h('div', { className: 'vis-svg-frame' })
    const sideCard = h('div', { className: 'vis-side-panel' })
    mount.replaceChildren(
      h('div', { className: 'vis-toolbar-row' }, h('div', { className: 'vis-toolbar', role: 'tablist', 'aria-label': 'Select a patient case' }, tabs), caudateBtn),
      h('div', { className: 'vis-split-layout vis-split-layout--stage' }, stageFrame, sideCard)
    )

    function rings(p, tone) {
      const g = svgEl('g')
      ;[9, 16, 23].forEach((r, i) => g.append(svgEl('circle', { cx: p.x, cy: p.y, r, class: 'svg-tremor-ring svg-tremor-ring--d' + i + (tone === 'brick' ? ' is-brick' : '') })))
      return g
    }

    function render() {
      const c = CASES[current]
      syncTabs(tabs, 'path-case', current)
      caudateBtn.setAttribute('aria-pressed', String(showCaudate))

      const lm = c.brainFile === 'brain_neutral.png' ? LMSET.neutral : LMSET.put
      const pL = pt(BRAIN, lm.L)
      const pR = pt(BRAIN, lm.R)
      const midX = BRAIN.x + 0.497 * BRAIN.w
      const stemY = BRAIN.y + 0.74 * BRAIN.h

      const svg = svgEl('svg', {
        viewBox: '0 0 640 450',
        class: 'vis-svg vis-svg--stage',
        role: 'img',
        'aria-label': 'Brain and body schematic for ' + c.label + ': putamen binding on each side and the side of the body with more motor burden'
      })
      svg.append(stageImage(prefix, c.bodyFile, BODY), stageImage(prefix, c.brainFile, BRAIN))
      svg.append(svgEl('text', { x: 442, y: 30, 'text-anchor': 'middle', class: 'svg-kicker svg-kicker--teal' }, 'RADIOLOGICAL FRONT VIEW · PATIENT RIGHT ON VIEWER LEFT'))

      const expectedBody = c.lowerBrain === 'left' ? 'right' : c.lowerBrain === 'right' ? 'left' : null
      const hand = side => (side === 'right' ? handR : handL)
      if (expectedBody) {
        const start = c.lowerBrain === 'left' ? pL : pR
        const end = hand(expectedBody)
        const d = 'M ' + start.x.toFixed(1) + ' ' + start.y.toFixed(1) + ' C ' + start.x.toFixed(1) + ' ' + (stemY - 20) + ', ' + midX.toFixed(1) + ' ' + (stemY - 30) + ', ' + midX.toFixed(1) + ' ' + stemY.toFixed(1) + ' C ' + midX.toFixed(1) + ' 392, ' + (end.x + (expectedBody === 'right' ? 70 : -70)).toFixed(1) + ' 392, ' + end.x.toFixed(1) + ' ' + (end.y + 14).toFixed(1)
        const conflict = c.status === 'DIRECTIONAL CONFLICT'
        svg.append(svgEl('path', { d, class: conflict ? 'svg-tract-conflict' : 'svg-tract-active' }))
        if (!isReducedMotion()) svg.append(svgEl('path', { d, class: 'svg-flow-pulse svg-flow-pulse--' + (conflict ? 'brick' : 'teal') }))
        svg.append(
          svgEl('rect', { x: (midX - 74).toFixed(1), y: (stemY + 6).toFixed(1), width: '148', height: '20', rx: '5', class: 'svg-callout-pill' + (conflict ? ' is-brick' : ' is-teal') }),
          svgEl('text', { x: midX.toFixed(1), y: (stemY + 20).toFixed(1), 'text-anchor': 'middle', class: 'svg-callout-text' }, conflict ? 'Scan expects R crossing' : 'Midline tract crossing')
        )
      }
      svg.append(rings(hand(c.affectedBody), c.status === 'DIRECTIONAL CONFLICT' ? 'brick' : 'teal'))
      if (c.status === 'DIRECTIONAL CONFLICT') {
        const oh = hand(c.affectedBody)
        svg.append(pinnedCallout(oh, 'Exam heavier on left (12 vs 9)', -76, 44, 'brick'))
      }

      ;[['Right', pR, c.rPut, c.rCau, 'right', -48], ['Left', pL, c.lPut, c.lCau, 'left', 48]].forEach(([sideName, p, put, cau, side, xShift]) => {
        const lower = c.lowerBrain === side
        const tone = lower ? 'brick' : 'teal'
        const pillX = p.x + xShift
        const pillY = p.y - 54
        svg.append(
          svgEl('line', { x1: p.x.toFixed(1), y1: p.y.toFixed(1), x2: pillX.toFixed(1), y2: (pillY + 12).toFixed(1), class: 'svg-callout-leader is-' + tone }),
          svgEl('circle', { cx: p.x.toFixed(1), cy: p.y.toFixed(1), r: '8', class: 'svg-anchor-halo' }),
          svgEl('circle', { cx: p.x.toFixed(1), cy: p.y.toFixed(1), r: '5.2', class: 'svg-lm-dot is-' + tone }),
          svgEl('rect', { x: (pillX - 61).toFixed(1), y: (pillY - 11).toFixed(1), width: '122', height: '22', rx: '5', class: 'svg-ratio-pill is-' + tone }),
          svgEl('text', { x: pillX.toFixed(1), y: (pillY + 4).toFixed(1), 'text-anchor': 'middle', class: 'svg-badge-text' }, sideName + ' putamen ' + put.toFixed(2))
        )
        if (showCaudate) {
          svg.append(
            svgEl('rect', { x: (pillX - 52).toFixed(1), y: (pillY - 33).toFixed(1), width: '104', height: '19', rx: '4', class: 'svg-callout-pill' }),
            svgEl('text', { x: pillX.toFixed(1), y: (pillY - 20).toFixed(1), 'text-anchor': 'middle', class: 'svg-callout-text' }, 'Caudate ' + cau.toFixed(2))
          )
        }
      })

      svg.append(
        svgEl('text', { x: 24, y: 440, class: 'svg-lm-label' }, 'PATIENT RIGHT'),
        svgEl('text', { x: 232, y: 440, 'text-anchor': 'end', class: 'svg-lm-label' }, 'PATIENT LEFT')
      )
      textLines(262, 368, c.mapText, 'svg-node-title', 17).forEach(t => svg.append(t))
      textLines(262, 410, ['Putamen SBR: right ' + c.rPut.toFixed(2) + ', left ' + c.lPut.toFixed(2) + ' (signed A = ' + c.putSigned + ')', 'Paired limb sums: right ' + c.rMot + ', left ' + c.lMot + ' (baseline laterality ' + c.motSigned + ')'], 'svg-node-sub', 15).forEach(t => svg.append(t))

      stageFrame.replaceChildren(svg)

      sideCard.replaceChildren(
        h('span', { className: 'vis-pill vis-pill--' + c.cls, textContent: c.status }),
        h('h3', { textContent: c.label }),
        h('p', { className: 'vis-panel-text', textContent: c.summary }),
        h('h4', { className: 'vis-subhead', textContent: 'Item-by-item limb profile (total UPDRS-III score ' + c.totalMotor + ')' }),
        h('div', { className: 'vis-svg-frame vis-svg-frame--plain' }, butterflySvg(c)),
        h('p', { className: 'vis-panel-text', textContent: c.phenotype }),
        h(
          'dl',
          { className: 'vis-kv-list' },
          h('div', null, h('dt', { textContent: 'Clinical-only 12m forecast' }), h('dd', { textContent: c.ridgeClin })),
          h('div', null, h('dt', { textContent: 'Clinical + signed DaT 12m forecast' }), h('dd', { textContent: c.ridgeSigned })),
          h('div', null, h('dt', { textContent: 'Separate quantile band (median, 90%)' }), h('dd', { textContent: c.cqrMed })),
          h('div', null, h('dt', { textContent: 'Actual 12-month follow-up exam' }), h('dd', { textContent: c.observed }))
        )
      )
    }

    wireTablist(tabs, idx => {
      current = keys[idx]
      render()
    })
    caudateBtn.addEventListener('click', () => {
      showCaudate = !showCaudate
      render()
    })
    document.addEventListener('pd-motion-change', render)
    render()
  }

  /* --------------------------------------------------------------------------
   * 3. Paper 1: Algorithms & Validation Mechanics (With Moving Dot Callouts)
   * ------------------------------------------------------------------------*/
  function initP1Algorithms() {
    const mount = document.querySelector('[data-p1-algorithms]')
    if (!mount) return

    const tabsDef = [
      { id: 'coords', label: '1 · Measurement Freshness & Ranks' },
      { id: 'models', label: '2 · Nested Ridge & Sequence Checks' },
      { id: 'uq', label: '3 · Cluster Conformal Uncertainty' },
      { id: 'pdbp', label: '4 · External PDBP Transfer' }
    ]
    let current = 'coords'
    let age = 14

    const tabs = makeTabs(tabsDef, 'algo')
    const body = h('div', { className: 'vis-algo-body' })
    mount.replaceChildren(h('div', { className: 'vis-toolbar', role: 'tablist', 'aria-label': 'Choose a method of Paper 1' }, tabs), body)

    function coordsView() {
      const wCoord = a => Math.exp((-Math.LN2 * a) / 24)
      const wDat = a => Math.exp(-a / 24)
      const wMoca = a => Math.exp(-a / 12)
      const x0 = 58
      const x1 = 384
      const y0 = 32
      const y1 = 242
      const xOf = a => x0 + (a / 48) * (x1 - x0)
      const yOf = w => y1 - w * (y1 - y0)
      const pts = fn => {
        const out = []
        for (let a = 0; a <= 48; a += 2) out.push(xOf(a).toFixed(1) + ',' + yOf(fn(a)).toFixed(1))
        return out.join(' ')
      }
      const steps = [
        ['1 · Rank inside training folds only', 'Mid-rank percentile F(x) prevents test-fold peeking'],
        ['2 · Align biological direction on [-1, +1]', 'Oriented score e = d * (2F - 1) across each domain'],
        ['3 · Weight by months elapsed', '24-month half-life keeps older tests informative']
      ]

      function buildSvg() {
        const svg = svgEl('svg', { viewBox: '0 0 760 302', class: 'vis-svg', role: 'img', 'aria-label': 'Freshness weights falling with the age of a measurement, with live callouts pinned to the moving dots' })
        ;[0, 0.25, 0.5, 0.75, 1].forEach(w => {
          svg.append(svgEl('line', { x1: x0, x2: x1, y1: yOf(w), y2: yOf(w), class: 'svg-grid-line' }), svgEl('text', { x: x0 - 8, y: yOf(w) + 4, 'text-anchor': 'end', class: 'svg-axis-label' }, (w * 100).toFixed(0) + '%'))
        })
        ;[0, 12, 24, 36, 48].forEach(a => svg.append(svgEl('text', { x: xOf(a), y: y1 + 20, 'text-anchor': 'middle', class: 'svg-axis-label' }, a + 'm')))
        svg.append(
          svgEl('text', { x: (x0 + x1) / 2, y: y1 + 40, 'text-anchor': 'middle', class: 'svg-axis-label' }, 'Months since test was collected before cutoff'),
          svgEl('text', { x: x0, y: 18, class: 'svg-kicker svg-kicker--teal' }, 'LIVE FRESHNESS WEIGHT AS A SCAN OR ASSAY AGES'),
          svgEl('polyline', { points: pts(wCoord), fill: 'none', class: 'svg-curve-src' }),
          svgEl('polyline', { points: pts(wDat), fill: 'none', class: 'svg-curve-clin' }),
          svgEl('polyline', { points: pts(wMoca), fill: 'none', class: 'svg-curve-moca' }),
          svgEl('line', { x1: xOf(age), x2: xOf(age), y1: y0, y2: y1, class: 'svg-cutoff-line' })
        )

        // Pin three live callout pills directly to the three moving dots, resolving vertical collisions cleanly!
        const cx = xOf(age)
        const goLeft = age > 26
        const pillW = 138
        const pillX = goLeft ? cx - pillW - 14 : cx + 14
        const anchorEdgeX = goLeft ? pillX + pillW : pillX

        const movingItems = [
          { val: wCoord(age), cy: yOf(wCoord(age)), dotCls: 'svg-dot-src', tone: 'brick', label: 'Domain rank: ' + (wCoord(age) * 100).toFixed(0) + '%' },
          { val: wDat(age), cy: yOf(wDat(age)), dotCls: 'svg-dot-clin', tone: '', label: 'Scan freshness: ' + (wDat(age) * 100).toFixed(0) + '%' },
          { val: wMoca(age), cy: yOf(wMoca(age)), dotCls: 'svg-dot-moca', tone: 'teal', label: 'MoCA freshness: ' + (wMoca(age) * 100).toFixed(0) + '%' }
        ]
        movingItems.sort((a, b) => a.cy - b.cy)
        movingItems[0].slotY = Math.max(y0 + 10, movingItems[0].cy)
        for (let i = 1; i < movingItems.length; i++) {
          movingItems[i].slotY = Math.max(movingItems[i].cy, movingItems[i - 1].slotY + 22)
        }
        if (movingItems[2].slotY > y1 - 8) {
          movingItems[2].slotY = y1 - 8
          for (let i = 1; i >= 0; i--) {
            movingItems[i].slotY = Math.min(movingItems[i].slotY, movingItems[i + 1].slotY - 22)
          }
        }

        movingItems.forEach(item => {
          svg.append(
            svgEl('line', { x1: cx.toFixed(1), y1: item.cy.toFixed(1), x2: anchorEdgeX.toFixed(1), y2: item.slotY.toFixed(1), class: 'svg-callout-leader' + (item.tone ? ' is-' + item.tone : '') }),
            svgEl('circle', { cx: cx.toFixed(1), cy: item.cy.toFixed(1), r: '5.5', class: item.dotCls }),
            svgEl('rect', { x: pillX.toFixed(1), y: (item.slotY - 9.5).toFixed(1), width: String(pillW), height: '19', rx: '5', class: 'svg-callout-pill' + (item.tone ? ' is-' + item.tone : '') }),
            svgEl('text', { x: (pillX + pillW / 2).toFixed(1), y: (item.slotY + 3.5).toFixed(1), 'text-anchor': 'middle', class: 'svg-callout-text' }, item.label)
          )
        })

        steps.forEach((s, i) => svg.append(card(442, 20 + i * 90, 308, 78, s[0], [s[1]])))
        svg.append(svgEl('text', { x: 442, y: 294, class: 'svg-node-sub' }, 'Four domains: dopaminergic, neuronal injury, cognitive, lysosomal'))
        return svg
      }

      const frame = h('div', { className: 'vis-svg-frame' }, buildSvg())
      const weightNodes = {
        coord: h('dd', { 'data-weight': 'coord' }),
        dat: h('dd', { 'data-weight': 'dat' }),
        moca: h('dd', { 'data-weight': 'moca' })
      }
      function refresh() {
        frame.replaceChildren(buildSvg())
        weightNodes.coord.textContent = (wCoord(age) * 100).toFixed(0) + '%'
        weightNodes.dat.textContent = (wDat(age) * 100).toFixed(0) + '%'
        weightNodes.moca.textContent = (wMoca(age) * 100).toFixed(0) + '%'
      }
      const sl = rangeRow('Months since test was collected', 0, 48, 1, age, value => {
        age = value
        refresh()
      })
      const readout = h(
        'dl',
        { className: 'vis-kv-list' },
        h('div', null, h('dt', { textContent: 'Evidence-coordinate weight (24m half-life)' }), weightNodes.coord),
        h('div', null, h('dt', { textContent: 'DaT-SPECT weight in uncertainty model' }), weightNodes.dat),
        h('div', null, h('dt', { textContent: 'MoCA weight in uncertainty model' }), weightNodes.moca)
      )
      refresh()
      const note = h('p', { className: 'vis-panel-text', textContent: 'Each curve shows how strongly an older measurement informs the current visit as months pass. At 14 months (the age of Case P1-B\'s GCase enzyme test), an assay retains 67% of its full domain weight rather than being treated as brand-new or discarded.' })
      const axisChips = h('div', { className: 'vis-chip-row' }, [chip('Dopaminergic: lower putamen SBR', 'observed'), chip('Injury & glial: NfL, GFAP', 'observed'), chip('Cognitive: MoCA, CSF Aβ42, p-tau', 'observed'), chip('Lysosomal: blood GCase activity', 'observed')])
      return h('div', { 'data-algo-view': 'coords' }, h('div', { className: 'vis-slider-grid' }, sl.row), frame, readout, note, axisChips)
    }

    function modelsView() {
      const svg = svgEl('svg', { viewBox: '0 0 760 300', class: 'vis-svg', role: 'img', 'aria-label': 'Three modeling lanes comparing participant-disjoint ridge regression against two deep sequence neural network checks' })
      const lane = (y, title, sub) => {
        svg.append(svgEl('text', { x: 20, y: y + 22, class: 'svg-node-title' }, title), ...textLines(20, y + 42, sub, 'svg-node-sub', 15))
      }
      lane(20, 'Nested linear ridge benchmark', ['5 participant-disjoint folds,', '10,000 cluster bootstraps'])
      ;[['1 · Clinical history', 'Prior motor exams & meds'], ['2 · + Biological values', 'Dated DaT-SPECT & MoCA'], ['3 · + Collection timing', 'Test ages & availability']].forEach((c, i) => {
        svg.append(card(244 + i * 150, 14, 142, 68, c[0], [c[1]], { cls: i === 2 ? 'is-soft' : '' }))
        if (i < 2) svg.append(svgEl('line', { x1: 388 + i * 150, x2: 394 + i * 150, y1: 48, y2: 48, class: 'svg-wire-ok' }))
      })
      svg.append(
        svgEl('text', { x: 716, y: 40, 'text-anchor': 'middle', class: 'svg-badge-text svg-badge-text--teal' }, 'ΔR²'),
        svgEl('text', { x: 716, y: 60, 'text-anchor': 'middle', class: 'svg-badge-text' }, '+0.015')
      )
      lane(112, 'Recurrent sequence check (GRU)', ['Tests whether step-by-step', 'visit memory adds lift'])
      svg.append(card(244, 106, 456, 68, '64-unit gated recurrent network across 96-month timelines', ['Drops entire modalities cleanly (value + age + availability together) to test true source gain']))
      lane(204, 'Time-patch neural check', ['Tests multi-month attention', 'across enrollment eras'])
      svg.append(card(244, 198, 456, 68, 'Multi-scale time patches (8, 16 & 32 months) across 50 random seeds', ['Fitted strictly on pre-2020 enrollees, then tested once on the 442 people enrolled from 2020 onward']))
      svg.append(svgEl('text', { x: 20, y: 290, class: 'svg-node-sub' }, 'Every visit from a participant stays locked inside a single fold; deep sequence networks show the exact same ceiling.' ))
      return h('div', { 'data-algo-view': 'models' }, h('div', { className: 'vis-svg-frame' }, svg), h('p', { className: 'vis-panel-text', textContent: 'Comparing three nested linear blocks against recurrent and time-patch neural networks answers a key reviewer question: the modest +0.015 lift reflects limited prognostic signal in sparse clinic visits rather than an overly simple linear model.' }))
    }

    function uqView() {
      const svg = svgEl('svg', { viewBox: '0 0 760 300', class: 'vis-svg', role: 'img', 'aria-label': 'Four strictly separate participant groups in each fold and the three stages of cluster split-conformal uncertainty' })
      svg.append(svgEl('text', { x: 40, y: 22, class: 'svg-kicker svg-kicker--teal' }, 'FOUR STRICTLY SEPARATE GROUPS OF PARTICIPANTS IN EVERY FOLD'))
      const roles = [['Fit point forecast', 507, 'svg-bar-gate'], ['Fit uncertainty scale', 170, 'svg-bar-era-new'], ['Conformal calibration', 170, 'svg-bar-warn'], ['Untouched test fold', 212, 'svg-bar-naive']]
      const total = roles.reduce((s, r) => s + r[1], 0)
      let x = 40
      roles.forEach((r, i) => {
        const w = (r[1] / total) * 680
        svg.append(
          svgEl('rect', { x, y: 34, width: w - 3, height: 34, rx: 4, class: r[2] + ' svg-role-seg svg-role-seg--d' + i }),
          svgEl('text', { x: x + (w - 3) / 2, y: 56, 'text-anchor': 'middle', class: 'svg-step-num' }, r[0]),
          svgEl('text', { x: x + (w - 3) / 2, y: 86, 'text-anchor': 'middle', class: 'svg-node-sub' }, r[1] + ' people')
        )
        x += w
      })
      svg.append(
        card(40, 108, 216, 120, '1 · Cross-source spread model', ['Gradient-boosted trees estimate', 'expected error from motor, scan', 'and MoCA disagreement plus', 'rate-of-change mismatch']),
        card(272, 108, 216, 120, '2 · Whole-person calibration', ['Takes each calibration person\'s', 'worst scaled error across visits', 'so the 90% band covers entire', 'patient trajectories']),
        card(504, 108, 216, 120, '3 · Selective deferral test', ['Checks whether keeping the', '50% to 90% narrowest bands', 'truly lowers error both internally', 'and after 2020'])
      )
      svg.append(
        svgEl('text', { x: 40, y: 256, class: 'svg-badge-text svg-badge-text--teal' }, 'Coverage succeeds: 90.6% of unseen people have every visit covered (mean band width 47.82 pts/yr)'),
        svgEl('text', { x: 40, y: 276, class: 'svg-node-sub svg-node-sub--brick' }, 'Selective ranking fails to hold after 2020 (ΔAURC flips from -0.027 to +0.054), triggering ABSTAIN')
      )
      return h('div', { 'data-algo-view': 'uq' }, h('div', { className: 'vis-svg-frame' }, svg), h('p', { className: 'vis-panel-text', textContent: 'Splitting every fold into four non-overlapping groups of people guarantees valid 90% trajectory coverage without overfitting, while exposing that valid coverage alone never guarantees useful case-by-case error triage.' }))
    }

    function pdbpView() {
      const svg = svgEl('svg', { viewBox: '0 0 760 300', class: 'vis-svg', role: 'img', 'aria-label': 'External clinical transport from PPMI to NINDS PDBP and multimodal archive overlap check' })
      svg.append(svgEl('text', { x: 40, y: 22, class: 'svg-kicker svg-kicker--teal' }, 'EXTERNAL CLINICAL TRANSFER FROM PPMI TO NINDS PDBP'))
      svg.append(
        card(40, 36, 204, 102, 'Frozen PPMI motor model', ['Six shared motor predictors:', 'UPDRS-III total, signed &', 'unsigned laterality, gait,', 'freezing and bradykinesia']),
        card(278, 36, 194, 102, 'Intercept & slope update', ['77 PDBP participants align', 'baseline scale before any', 'test prediction is scored']),
        card(506, 36, 214, 102, '156 untouched PDBP people', ['Recalibrated MAE: 5.882', 'Cohort-mean baseline: 5.860', '(ΔMAE +0.022 pts/yr)'])
      )
      svg.append(svgEl('line', { x1: 244, x2: 278, y1: 86, y2: 86, class: 'svg-wire-ok' }), svgEl('line', { x1: 472, x2: 506, y1: 86, y2: 86, class: 'svg-wire-ok' }))
      svg.append(svgEl('text', { x: 40, y: 172, class: 'svg-kicker svg-kicker--brick' }, 'WHY MULTIMODAL DaT-SPECT TRANSFER COULD NOT BE CLAIMED IN PDBP'))
      svg.append(svgEl('rect', { x: 40, y: 186, width: 680, height: 22, rx: 4, class: 'svg-bar-track' }), svgEl('rect', { x: 40, y: 186, width: 5, height: 22, rx: 2, class: 'svg-bar-naive' }))
      svg.append(
        svgEl('text', { x: 40, y: 232, class: 'svg-node-title' }, '0 of 139 archived PDBP DaTSCAN rows belong to confirmed idiopathic Parkinson disease with longitudinal follow-up'),
        svgEl('text', { x: 40, y: 254, class: 'svg-node-sub' }, 'A large multi-center repository still needs diagnosis-modality-endpoint overlap on the same people to validate a multimodal model.')
      )
      return h('div', { 'data-algo-view': 'pdbp' }, h('div', { className: 'vis-svg-frame' }, svg))
    }

    function render() {
      syncTabs(tabs, 'algo', current)
      const view = current === 'coords' ? coordsView() : current === 'models' ? modelsView() : current === 'uq' ? uqView() : pdbpView()
      body.replaceChildren(view)
    }

    wireTablist(tabs, idx => {
      current = tabsDef[idx].id
      render()
    })
    render()
  }

  /* --------------------------------------------------------------------------
   * 4. Paper 1: Animated Validation Cascade
   * ------------------------------------------------------------------------*/
  function initP1ResultsAnimator() {
    const mount = document.querySelector('[data-p1-results-animator]')
    if (!mount) return

    const steps = [
      { id: 'participants', label: '1 · Unseen People', name: 'Participant-disjoint folds', n: '1,058 people · 5,404 cutoffs', est: 0.0154, lo: 0.0058, hi: 0.0253, text: 'Keeping all visits of each person in one fold yields ΔR² = +0.0154 (95% CI +0.0058 to +0.0253). The biological signal is genuine, yet its pooled effect sits below our prespecified 0.020 practical promotion bar.' },
      { id: 'sites', label: '2 · Unseen Hospitals', name: '52 held-out clinical sites', n: '951 people · 52 centers', est: 0.015, lo: 0.006, hi: 0.024, text: 'Holding out entire clinical centers leaves the gain unchanged (ΔR² = +0.0150, 95% CI +0.0060 to +0.0240), confirming that local site habits do not drive the internal signal.' },
      { id: 'calendar', label: '3 · 2020+ Enrollees', name: 'Post-2020 calendar holdout', n: '442 later participants', est: 0.0054, lo: -0.0231, hi: 0.0332, text: 'Freezing the model on pre-2020 participants and evaluating on 442 people enrolled from 2020 onward widens the interval across zero (ΔR² = +0.0054, 95% CI -0.0231 to +0.0332).' },
      { id: 'pdbp', label: '4 · External PDBP', name: 'External cohort', n: '156 untouched test people', est: null, lo: null, hi: null, text: 'Transferring the six-variable clinical baseline to NINDS PDBP dropped R² from 0.134 internally to -0.077 raw and 0.005 after recalibration, with MAE 0.022 points/year above the simple cohort mean (95% CI -0.202 to +0.245).' }
    ]
    let step = 0
    let timer = null

    const tabs = makeTabs(steps.map(s => ({ id: s.id, label: s.label })), 'cascade')
    const playBtn = h('button', { className: 'vis-btn', type: 'button', 'aria-pressed': 'false', textContent: 'Play Validation Cascade' })
    const frame = h('div', { className: 'vis-svg-frame' })
    const detail = h('div', { className: 'vis-detail-card' })
    mount.replaceChildren(h('div', { className: 'vis-toolbar-row' }, h('div', { className: 'vis-toolbar', role: 'tablist', 'aria-label': 'Choose a validation step' }, tabs), playBtn), frame, detail)

    function stop() {
      if (timer !== null) {
        clearTimeout(timer)
        timer = null
      }
      playBtn.setAttribute('aria-pressed', 'false')
      playBtn.textContent = 'Play Validation Cascade'
    }

    function render() {
      syncTabs(tabs, 'cascade', steps[step].id)
      const x0 = 326
      const scale = 396 / 0.07
      const xOf = v => x0 + (v + 0.03) * scale
      const svg = svgEl('svg', { viewBox: '0 0 760 254', class: 'vis-svg', role: 'img', 'aria-label': 'Added explained variance ΔR² over the clinical baseline with 95% intervals across progressively stricter checks' })
      svg.append(svgEl('text', { x: 24, y: 20, class: 'svg-kicker svg-kicker--teal' }, 'ADDED EXPLAINED VARIANCE ΔR² OVER CLINICAL HISTORY (95% CLUSTER CI)'))
      ;[-0.02, -0.01, 0, 0.01, 0.02, 0.03].forEach(v => svg.append(svgEl('line', { x1: xOf(v), x2: xOf(v), y1: 34, y2: 176, class: v === 0 ? 'svg-zero-axis' : 'svg-grid-line' }), svgEl('text', { x: xOf(v), y: 194, 'text-anchor': 'middle', class: 'svg-axis-label' }, (v > 0 ? '+' : '') + v.toFixed(2))))
      svg.append(svgEl('line', { x1: xOf(0.02), x2: xOf(0.02), y1: 34, y2: 176, class: 'svg-cutoff-line' }), svgEl('text', { x: xOf(0.02) + 6, y: 46, class: 'svg-node-sub svg-node-sub--brick' }, 'Practical bar (+0.020)'))
      steps.slice(0, 3).forEach((s, i) => {
        const y = 70 + i * 40
        const shown = i <= step
        const active = i === step
        const crosses = s.lo < 0
        const g = svgEl('g', { class: 'svg-cascade-row' + (shown ? ' is-shown' : ' is-hidden') + (active ? ' is-active' : '') })
        g.append(svgEl('text', { x: 24, y: y + 4, class: active ? 'svg-node-title' : 'svg-node-sub' }, s.name), svgEl('text', { x: 24, y: y + 19, class: 'svg-node-sub' }, s.n))
        if (shown) {
          g.append(
            svgEl('line', { x1: xOf(s.lo), x2: xOf(s.hi), y1: y, y2: y, class: (crosses ? 'svg-ci-accent' : 'svg-ci-line') + ' svg-ci-grow' }),
            svgEl('circle', { cx: xOf(s.est), cy: y, r: active ? 6.5 : 4.5, class: crosses ? 'svg-scatter-anchor' : 'svg-dot-src' }),
            svgEl('text', { x: xOf(s.hi) + 8, y: y + 4, class: 'svg-node-sub' }, '+' + s.est.toFixed(4) + ' [' + (s.lo > 0 ? '+' : '') + s.lo.toFixed(4) + ', +' + s.hi.toFixed(4) + ']')
          )
        }
        svg.append(g)
      })
      if (step === 3) svg.append(card(24, 202, 712, 44, 'NINDS PDBP external clinical check', ['Clinical R²: 0.134 internal → -0.077 raw transfer → 0.005 recalibrated (ΔMAE vs mean: +0.022 [-0.202, +0.245])']))
      frame.replaceChildren(svg)
      detail.replaceChildren(h('strong', { textContent: steps[step].label.slice(4) + ': ' + steps[step].name }), h('p', { textContent: steps[step].text }))
    }

    wireTablist(tabs, idx => {
      stop()
      step = idx
      render()
    })

    playBtn.addEventListener('click', () => {
      if (timer !== null) {
        stop()
        return
      }
      step = 0
      render()
      if (isReducedMotion()) {
        step = steps.length - 1
        render()
        return
      }
      playBtn.setAttribute('aria-pressed', 'true')
      playBtn.textContent = 'Pause cascade'
      const advance = () => {
        if (step >= steps.length - 1) {
          stop()
          return
        }
        step += 1
        render()
        timer = setTimeout(advance, 1800)
      }
      timer = setTimeout(advance, 1800)
    })
    window.addEventListener('pagehide', stop)
    document.addEventListener('pd-motion-change', () => {
      if (isReducedMotion()) stop()
    })
    render()
  }

  /* --------------------------------------------------------------------------
   * 5. Paper 2: Signed Coordinate Math Lab & Bounded-Link Hierarchy
   * ------------------------------------------------------------------------*/
  function initP2Algorithms() {
    const mount = document.querySelector('[data-p2-algorithms]')
    if (!mount) return

    const tabsDef = [
      { id: 'swap', label: '1 · Interactive Hemisphere Swap Lab' },
      { id: 'hierarchy', label: '2 · Nested & Bounded-Scale Models' },
      { id: 'cqr', label: '3 · Conformal Quantile Bands' },
      { id: 'audit', label: '4 · Mirror Pairs & 11-Marker Check' }
    ]
    let current = 'swap'
    const state = { lPut: 0.62, rPut: 1.07, lMot: 9, rMot: 11 }

    const tabs = makeTabs(tabsDef, 'algo')
    const body = h('div', { className: 'vis-algo-body' })
    mount.replaceChildren(h('div', { className: 'vis-toolbar', role: 'tablist', 'aria-label': 'Choose a method of Paper 2' }, tabs), body)

    const signed = (r, l) => (r + l > 0 ? (r - l) / (r + l) : 0)
    const fmt = (v, d) => (v > 0 ? '+' : '') + v.toFixed(d)

    function swapView() {
      const sliders = {}
      const frame = h('div', { className: 'vis-svg-frame' })
      const readout = h('dl', { className: 'vis-kv-list' })
      const verdict = h('p', { className: 'vis-panel-text', 'data-readout': 'verdict' })

      function paint() {
        const imgS = signed(state.rPut, state.lPut)
        const motS = signed(state.rMot, state.lMot)
        const imgU = Math.abs(imgS)
        const imgM = (state.rPut + state.lPut) / 2
        const svg = svgEl('svg', { viewBox: '0 0 610 246', class: 'vis-svg', role: 'img', 'aria-label': 'Signed asymmetry, unsigned asymmetry and mean binding bars with live value badges pinned to each moving bar tip' })
        const rows = [
          ['Signed putamen A = (R-L)/(R+L)', imgS, -1, 1, 'svg-bar-gate', fmt(imgS, 3)],
          ['Unsigned size |R-L|/(R+L)', imgU, 0, 1, 'svg-bar-warn', imgU.toFixed(3)],
          ['Bilateral mean (R+L)/2', imgM, 0, 2.5, 'svg-bar-era-old', imgM.toFixed(3)],
          ['Baseline limb laterality', motS, -1, 1, 'svg-bar-naive', fmt(motS, 3)]
        ]
        rows.forEach((r, i) => {
          const y = 26 + i * 54
          const xa = 224
          const xb = 528
          const xOf = v => xa + ((v - r[2]) / (r[3] - r[2])) * (xb - xa)
          const zero = xOf(Math.max(r[2], Math.min(0, r[3])))
          const tipX = xOf(r[1])
          const badgeX = Math.max(xa + 26, Math.min(xb - 26, tipX))
          svg.append(
            svgEl('text', { x: 10, y: y + 14, class: 'svg-node-title' }, r[0]),
            svgEl('rect', { x: xa, y, width: xb - xa, height: 20, rx: 4, class: 'svg-bar-track' }),
            svgEl('rect', { x: Math.min(zero, tipX).toFixed(1), y, width: Math.max(2, Math.abs(tipX - zero)).toFixed(1), height: 20, rx: 4, class: r[4] }),
            svgEl('line', { x1: zero.toFixed(1), x2: zero.toFixed(1), y1: y - 4, y2: y + 24, class: 'svg-zero-axis' }),
            // Target-pinned dot and live numeric badge locked onto the moving bar tip!
            svgEl('circle', { cx: tipX.toFixed(1), cy: y + 10, r: '5', class: 'svg-scatter-anchor' }),
            svgEl('rect', { x: (badgeX - 25).toFixed(1), y: y - 18, width: '50', height: '15', rx: '4', class: 'svg-callout-pill' }),
            svgEl('text', { x: badgeX.toFixed(1), y: y - 7, 'text-anchor': 'middle', class: 'svg-callout-text' }, r[5]),
            svgEl('text', { x: xa, y: y + 34, class: 'svg-axis-label' }, String(r[2])),
            svgEl('text', { x: xb, y: y + 34, 'text-anchor': 'end', class: 'svg-axis-label' }, String(r[3]))
          )
        })
        frame.replaceChildren(svg)
        readout.replaceChildren(
          h('div', null, h('dt', { textContent: 'Signed putamen asymmetry A' }), h('dd', { 'data-readout': 'imaging-signed', textContent: fmt(imgS, 3) })),
          h('div', null, h('dt', { textContent: 'Unsigned asymmetry |A|' }), h('dd', { 'data-readout': 'imaging-unsigned', textContent: imgU.toFixed(3) })),
          h('div', null, h('dt', { textContent: 'Mean putamen binding' }), h('dd', { 'data-readout': 'imaging-mean', textContent: imgM.toFixed(3) })),
          h('div', null, h('dt', { textContent: 'Baseline limb laterality' }), h('dd', { 'data-readout': 'motor-signed', textContent: fmt(motS, 3) }))
        )
        const agree = Math.abs(imgS) < 0.03 ? 'nearly balanced putamen scan' : motS === 0 ? 'balanced limb exam' : imgS * motS > 0 ? 'crossed brain-body match' : 'scan-exam directional conflict'
        verdict.textContent = (imgS > 0 ? 'Positive A means lower left putamen binding (expecting heavier right limbs). ' : imgS < 0 ? 'Negative A means lower right putamen binding (expecting heavier left limbs). ' : 'Left and right putamen binding are equal. ') + 'Current state: ' + agree + '. Swapping left and right hemispheres flips both signed coordinates cleanly across zero, whereas unsigned |A| and bilateral mean binding stay unchanged.'
      }

      function setState(next) {
        Object.assign(state, next)
        Object.keys(sliders).forEach(k => {
          sliders[k].input.value = String(state[k])
          sliders[k].output.textContent = String(state[k])
        })
        paint()
      }

      const defs = [['lPut', 'Left putamen SBR', 0.1, 2.5, 0.01], ['rPut', 'Right putamen SBR', 0.1, 2.5, 0.01], ['lMot', 'Left limb motor sum', 0, 25, 1], ['rMot', 'Right limb motor sum', 0, 25, 1]]
      const grid = h('div', { className: 'vis-slider-grid' })
      defs.forEach(d => {
        sliders[d[0]] = rangeRow(d[1], d[2], d[3], d[4], state[d[0]], value => {
          state[d[0]] = value
          paint()
        })
        grid.append(sliders[d[0]].row)
      })

      const presets = h(
        'div',
        { className: 'vis-toolbar' },
        ['A', 'B', 'C', 'D'].map(k =>
          h('button', {
            className: 'vis-btn',
            type: 'button',
            'data-preset': k,
            textContent: 'Load Case ' + k
          })
        ),
        h('button', { className: 'vis-btn', type: 'button', 'data-swap': '', textContent: 'Swap Left & Right' })
      )
      const PRESET = { A: { lPut: 0.62, rPut: 1.07, lMot: 9, rMot: 11 }, B: { lPut: 1.26, rPut: 0.56, lMot: 6, rMot: 2 }, C: { lPut: 0.58, rPut: 0.57, lMot: 1, rMot: 11 }, D: { lPut: 0.15, rPut: 0.76, lMot: 12, rMot: 9 } }
      presets.querySelectorAll('[data-preset]').forEach(btn => btn.addEventListener('click', () => setState(PRESET[btn.dataset.preset])))
      presets.querySelector('[data-swap]').addEventListener('click', () => setState({ lPut: state.rPut, rPut: state.lPut, lMot: state.rMot, rMot: state.lMot }))

      paint()
      return h('div', { 'data-algo-view': 'swap' }, presets, grid, frame, readout, verdict)
    }

    function hierarchyView() {
      const svg = svgEl('svg', { viewBox: '0 0 760 296', class: 'vis-svg', role: 'img', 'aria-label': 'Four matched longitudinal models and bounded fractional-logit checks for 12-month motor laterality' })
      const models = [
        ['1 · Clinical baseline', ['Baseline limb laterality, total', 'UPDRS-III, age, sex, duration,', 'ON/OFF state and LEDD']],
        ['2 · + Bilateral mean', ['Adds average putamen SBR', 'and scan-to-visit time gap']],
        ['3 · + Unsigned size', ['Adds |R-L|/(R+L) magnitude', 'without hemisphere sign']],
        ['4 · + Signed direction', ['Replaces |A| with signed', 'putamen A = (R-L)/(R+L)']]
      ]
      models.forEach((m, i) => {
        svg.append(card(14 + i * 184, 14, 174, 92, m[0], m[1], { cls: i === 3 ? 'is-soft' : '' }))
        if (i < 3) svg.append(svgEl('line', { x1: 188 + i * 184, x2: 198 + i * 184, y1: 60, y2: 60, class: 'svg-wire-ok' }))
      })
      svg.append(svgEl('text', { x: 14, y: 136, class: 'svg-kicker svg-kicker--teal' }, '12-MONTH HELD-OUT VARIANCE LIFT ΔR² FROM KEEPING HEMISPHERE SIGN (N = 1,204)'))
      const xa = 210
      const xb = 720
      const xOf = v => xa + (v / 0.03) * (xb - xa)
      ;[0, 0.005, 0.01, 0.015, 0.02, 0.025, 0.03].forEach(v => svg.append(svgEl('line', { x1: xOf(v), x2: xOf(v), y1: 150, y2: 228, class: v === 0 ? 'svg-zero-axis' : 'svg-grid-line' }), svgEl('text', { x: xOf(v), y: 244, 'text-anchor': 'middle', class: 'svg-axis-label' }, '+' + v.toFixed(3))))
      svg.append(
        svgEl('text', { x: 200, y: 172, 'text-anchor': 'end', class: 'svg-node-title' }, 'Primary linear ridge'),
        svgEl('line', { x1: xOf(0.0081), x2: xOf(0.0273), y1: 168, y2: 168, class: 'svg-ci-line svg-ci-grow' }),
        svgEl('circle', { cx: xOf(0.0176), cy: 168, r: 6.2, class: 'svg-dot-src' }),
        svgEl('text', { x: xOf(0.0273) + 8, y: 172, class: 'svg-node-sub' }, '+0.0176 [95% CI +0.0081, +0.0273]'),

        svgEl('text', { x: 200, y: 200, 'text-anchor': 'end', class: 'svg-node-title' }, 'Papke-Wooldridge logit'),
        svgEl('line', { x1: xOf(0.0135), x2: xOf(0.0163), y1: 196, y2: 196, class: 'svg-ci-accent' }),
        svgEl('circle', { cx: xOf(0.0135), cy: 196, r: 5.4, class: 'svg-scatter-anchor' }),
        svgEl('circle', { cx: xOf(0.0163), cy: 196, r: 5.0, class: 'svg-dot-clin' }),
        svgEl('text', { x: xOf(0.0163) + 10, y: 200, class: 'svg-node-sub' }, '+0.0135 unpenalized (+0.0163 with L2 penalty on [-1, +1])'),

        svgEl('text', { x: 200, y: 224, 'text-anchor': 'end', class: 'svg-node-sub' }, 'State-matched ON/ON & OFF/OFF'),
        svgEl('circle', { cx: xOf(0.0063), cy: 220, r: 4.5, class: 'svg-dot-clin' }),
        svgEl('text', { x: xOf(0.0063) + 10, y: 224, class: 'svg-node-sub' }, '+0.0063 (n = 688 matched explicit-state visits)'),

        svgEl('text', { x: 14, y: 274, class: 'svg-node-sub' }, 'Because 194 of 1,204 12-month visits are purely unilateral (±1), Papke-Wooldridge fractional logit models [-1, +1] directly without clipped-logit boundary distortion.')
      )
      const chips = h('div', { className: 'vis-chip-row' }, [
        chip('12m slope: +0.0507 per 0.10 A (CI +0.0387 to +0.0626)', 'inferred'),
        chip('24m slope: +0.0370 · 36m slope: +0.0242', 'inferred'),
        chip('Papke-Wooldridge fractional logit: +0.0135 to +0.0163', 'inferred'),
        chip('S4 winsorized r = 0.554 (PPMI vs S4 Fisher P = 0.147)', 'observed'),
        chip('Binary dominant-side accuracy: 90.2% vs 89.8% (null)', 'open')
      ])
      return h('div', { 'data-algo-view': 'hierarchy' }, h('div', { className: 'vis-svg-frame' }, svg), chips)
    }

    function cqrView() {
      const svg = svgEl('svg', { viewBox: '0 0 760 300', class: 'vis-svg', role: 'img', 'aria-label': 'Conformalized quantile regression steps and separate 90% prediction bands for Cases A to D' })
      svg.append(
        card(14, 14, 332, 82, '1 · Fit conditional quantiles', ['Gradient-boosted 5th, 50th and 95th', 'percentiles inside each training split'], { badge: 1 }),
        card(14, 108, 332, 82, '2 · Calibrate on held-out 20%', ['Nonconformity score measures how far', 'calibration people fall outside raw bands'], { badge: 2 }),
        card(14, 202, 332, 82, '3 · Respect [-1, +1] limb bounds', ['Apply finite-sample conformal widening', 'and clip cleanly to valid laterality range'], { badge: 3 })
      )
      const xa = 424
      const xb = 730
      const xOf = v => xa + ((v + 1) / 2) * (xb - xa)
      svg.append(svgEl('text', { x: xa, y: 22, class: 'svg-kicker svg-kicker--teal' }, 'SEPARATE 90% QUANTILE BANDS FOR CASES A TO D'))
      ;[-1, -0.5, 0, 0.5, 1].forEach(v => svg.append(svgEl('line', { x1: xOf(v), x2: xOf(v), y1: 34, y2: 262, class: v === 0 ? 'svg-zero-axis' : 'svg-grid-line' }), svgEl('text', { x: xOf(v), y: 280, 'text-anchor': 'middle', class: 'svg-axis-label' }, String(v))))
      const rows = [['A', -1, 0.549, 0.17, 0], ['B', -1, -0.089, -0.443, -0.5], ['C', -1, 1, 0.603, 0], ['D', -1, 0.333, -0.031, 0.143]]
      rows.forEach((r, i) => {
        const y = 66 + i * 56
        svg.append(
          svgEl('text', { x: xa - 14, y: y + 4, 'text-anchor': 'end', class: 'svg-node-title' }, 'Case ' + r[0]),
          svgEl('line', { x1: xOf(r[1]), x2: xOf(r[2]), y1: y, y2: y, class: 'svg-ci-line svg-ci-grow', 'stroke-opacity': '0.55' }),
          svgEl('circle', { cx: xOf(r[3]), cy: y, r: 5.5, class: 'svg-dot-clin' }),
          svgEl('circle', { cx: xOf(r[4]), cy: y, r: 6, class: 'svg-scatter-anchor' })
        )
      })
      svg.append(
        svgEl('circle', { cx: xa + 8, cy: 295, r: 4, class: 'svg-dot-clin' }),
        svgEl('text', { x: xa + 18, y: 299, class: 'svg-node-sub' }, 'Quantile median'),
        svgEl('circle', { cx: xa + 132, cy: 295, r: 4.5, class: 'svg-scatter-anchor' }),
        svgEl('text', { x: xa + 142, y: 299, class: 'svg-node-sub' }, 'Actual 12-month exam')
      )
      return h('div', { 'data-algo-view': 'cqr' }, h('div', { className: 'vis-svg-frame' }, svg), h('p', { className: 'vis-panel-text', textContent: 'All four actual 12-month follow-up exams fall inside their held-out 90% quantile bands, yet notice Case C: when baseline putamen binding is nearly tied, the 90% band honestly spans the entire [-1, +1] scale.' }))
    }

    function auditView() {
      const svg = svgEl('svg', { viewBox: '0 0 760 300', class: 'vis-svg', role: 'img', 'aria-label': '365 opposite-sign mirror patient pairs and the 11-marker Benjamini-Hochberg false discovery check' })
      svg.append(svgEl('text', { x: 20, y: 22, class: 'svg-kicker svg-kicker--teal' }, '730 PARTICIPANTS FORM 365 MIRROR-IMAGE PAIRS'))
      for (let i = 0; i < 6; i++) {
        const y = 50 + i * 30
        const x1 = 42 + (i % 2) * 14
        const x2 = 220 - (i % 2) * 14
        svg.append(
          svgEl('line', { x1: x1 + 8, x2: x2 - 8, y1: y, y2: y, class: 'svg-flow-dashed' }),
          svgEl('circle', { cx: x1, cy: y, r: 7, class: 'svg-scatter-conc' }),
          svgEl('circle', { cx: x2, cy: y, r: 7, class: 'svg-scatter-disc' })
        )
      }
      svg.append(
        svgEl('text', { x: 42, y: 38, 'text-anchor': 'middle', class: 'svg-axis-label' }, '+A twin'),
        svgEl('text', { x: 214, y: 38, 'text-anchor': 'middle', class: 'svg-axis-label' }, '-A twin'),
        svgEl('text', { x: 24, y: 238, class: 'svg-node-sub' }, 'Matched within 3 UPDRS-III pts, 0.10 mean SBR'),
        svgEl('text', { x: 24, y: 254, class: 'svg-node-sub' }, 'and 0.05 |A|; 281 pairs also opposite on exam.'),
        svgEl('text', { x: 24, y: 276, class: 'svg-badge-text svg-badge-text--teal' }, 'Forecast separation: 0.823 signed vs 0.736 clinical')
      )
      svg.append(
        card(300, 20, 434, 120, 'Side-stability logistic model (n = 1,178)', ['Baseline scan-exam disagreement halves the odds', 'of keeping the same dominant side at 12 months:', 'OR = 0.491 per IQR (95% CI 0.297 to 0.711).']),
        card(300, 156, 434, 120, '11-biomarker false-discovery check', ['Tests CSF α-synuclein, SAA, Aβ42, t-tau, p-tau181,', 'serum NfL, plasma GFAP, GCase and MoCA together.', 'Lowest Benjamini-Hochberg q = 0.322 (0 of 11 pass).'])
      )
      return h('div', { 'data-algo-view': 'audit' }, h('div', { className: 'vis-svg-frame' }, svg))
    }

    function render() {
      syncTabs(tabs, 'algo', current)
      const view = current === 'swap' ? swapView() : current === 'hierarchy' ? hierarchyView() : current === 'cqr' ? cqrView() : auditView()
      body.replaceChildren(view)
    }

    wireTablist(tabs, idx => {
      current = tabsDef[idx].id
      render()
    })
    render()
  }

  initMultiscaleTheater()
  initPathwayExplorer()
  initP1Algorithms()
  initP1ResultsAnimator()
  initP2Algorithms()
})()
