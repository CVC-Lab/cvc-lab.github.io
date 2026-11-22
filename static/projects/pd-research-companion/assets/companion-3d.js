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
   * 1. Hub: multi-scale theater (body, brain, circuits, fluids, methods)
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

    function dot(p, label, dx, dy, cls) {
      const g = svgEl('g')
      g.append(
        svgEl('circle', { cx: p.x, cy: p.y, r: 6, class: 'svg-lm-dot ' + (cls || '') }),
        svgEl('text', { x: p.x + dx, y: p.y + dy, class: 'svg-lm-label', 'text-anchor': dx < 0 ? 'end' : 'start' }, label)
      )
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
        label: '1 · Movement',
        dimBody: false,
        dimBrain: true,
        title: 'What we can see: movement on both sides of the body',
        body: 'A neurologist scores 11 paired items on each side of the body: rigidity in the arm and leg, finger tapping, hand movements, pronation-supination, toe tapping, leg agility, and tremor at rest, in posture and in action. We turn the left and right sums into one signed number, and we record gait and freezing on their own.',
        chips: [['Observed: MDS-UPDRS Part III paired items', 'observed'], ['Observed: gait and freezing items', 'observed']],
        draw(svg) {
          const r = BP('rhand')
          const l = BP('lhand')
          svg.append(rings(r, true), rings(l, false))
          svg.append(
            svgEl('text', { x: r.x - 4, y: r.y + 44, class: 'svg-lm-label', 'text-anchor': 'start' }, 'Right side'),
            svgEl('text', { x: l.x + 4, y: l.y + 44, class: 'svg-lm-label', 'text-anchor': 'end' }, 'Left side')
          )
          const stat = card(280, 60, 440, 150, 'Eleven paired items, one signed number', [
            'Rigidity (arm, leg) · Finger tapping · Hand movements',
            'Pronation-supination · Toe tapping · Leg agility',
            'Postural, kinetic and rest tremor (arm, leg)',
            'Signed laterality = (right sum - left sum) / (right sum + left sum)'
          ])
          svg.append(stat)
        }
      },
      {
        id: 's2',
        label: '2 · Dopamine imaging',
        dimBody: true,
        dimBrain: false,
        title: 'What we can image: dopamine terminals in the striatum',
        body: 'DaT-SPECT shows how many dopamine transporters sit in the putamen and the caudate, the targets of neurons that start in the substantia nigra. We compare the specific-binding ratio (SBR) of the right and left putamen and we keep the sign, so we always know which side binds less.',
        chips: [['Observed: putamen and caudate SBR', 'observed'], ['Inferred: signed asymmetry (R-L)/(R+L)', 'inferred']],
        draw(svg) {
          const n = P('nigra')
          const p = P('putamen')
          const c = P('caudate')
          svg.append(pulsePair(curve(n, p, 0.18), 'brick'), pulsePair(curve(n, c, -0.18), 'brick'))
          svg.append(dot(n, 'Substantia nigra', -12, 20, 'is-brick'), dot(p, 'Putamen', 14, 20, 'is-teal'), dot(c, 'Caudate head', 14, -10, 'is-teal'))
          svg.append(card(266, 330, 330, 92, 'Specific-binding ratio (SBR)', ['Tracer binding in the target region divided by', 'a reference region. Lower binding on one side', 'means fewer dopamine transporters there.']))
        }
      },
      {
        id: 's3',
        label: '3 · Brain circuits',
        dimBody: false,
        dimBrain: false,
        title: 'How the brain talks to the body: two loops and a crossing',
        body: 'The motor loop runs from motor cortex through putamen, internal pallidum and thalamus and back to cortex. A second loop through the caudate head serves associative frontal regions. Motor signs appear on the side opposite to the hemisphere involved. These routes are reference anatomy from a licensed atlas and they are schematics, drawn without patient tractography.',
        chips: [['Reference anatomy: NIH 3D / Allen atlas', 'inferred'], ['Open: which loop drives one patient\'s signs', 'open']],
        draw(svg) {
          const motorKeys = ['motor', 'putamen', 'gpi', 'va', 'motor'].map(P)
          const assocKeys = ['frontal', 'caudate', 'gpi', 'md', 'frontal'].map(P)
          svg.append(pulsePair(loopPath(motorKeys, 0.12), 'teal'), pulsePair(loopPath(assocKeys, -0.12), 'plum', true))
          svg.append(dot(P('motor'), 'Motor cortex', -12, -10, 'is-teal'), dot(P('putamen'), 'Putamen', 12, 18, 'is-teal'), dot(P('gpi'), 'Internal pallidum', 14, 28, 'is-teal'), dot(P('va'), 'VA/VL thalamus', -12, 24, 'is-teal'))
          svg.append(dot(P('frontal'), 'Frontal cortex', 10, -10, 'is-plum'), dot(P('caudate'), 'Caudate head', 14, -8, 'is-plum'), dot(P('md'), 'MD thalamus', -12, -14, 'is-plum'))
          const hand = BP('rhand')
          const n = P('nigra')
          svg.append(pulsePair('M ' + n.x.toFixed(1) + ' ' + n.y.toFixed(1) + ' C ' + n.x.toFixed(1) + ' 400, 160 420, ' + (hand.x + 10).toFixed(1) + ' ' + (hand.y + 12).toFixed(1), 'teal', true))
          svg.append(rings(hand, true))
          svg.append(svgEl('text', { x: 300, y: 438, class: 'svg-lm-label' }, 'The pathway crosses to the opposite side of the body'))
        }
      },
      {
        id: 's4',
        label: '4 · Fluids and treatment',
        dimBody: true,
        dimBrain: true,
        title: 'What fluids and medication add: dated context',
        body: 'Each biomarker keeps its own date, so an older sample counts for less (24-month half-life) and a missing one stays missing. Fluid markers describe biology across the whole brain, and they leave open whether the left or the right putamen is affected.',
        chips: [['Observed: assay values and dates', 'observed'], ['Open: how each marker explains the side', 'open']],
        draw(svg) {
          const items = [
            ['CSF alpha-synuclein and SAA', ['Observed: seeding assay call', 'and CSF protein level'], 'Open: why one side is worse'],
            ['NfL and GFAP', ['Observed: neuronal injury and', 'glial markers in fluid'], 'Open: where the injury sits'],
            ['Amyloid-beta 42 and tau', ['Observed: Abeta42, p-tau, t-tau,', 'p-tau217'], 'Open: link to this patient\'s signs'],
            ['GCase activity', ['Observed: lysosomal enzyme', 'activity in the sample'], 'Open: genotype, treatment response'],
            ['Active LEDD and ON/OFF state', ['Observed: levodopa-equivalent', 'dose and examination state'], 'A blank means unknown, not untreated']
          ]
          items.forEach((it, i) => {
            const x = i % 2 === 0 ? 262 : 504
            const y = 24 + Math.floor(i / 2) * 134
            svg.append(card(x, y, 232, 122, it[0], it[1], { openLine: it[2] }))
          })
          svg.append(card(504, 292, 232, 122, 'Freshness counts', ['Every marker keeps its own date.', 'An older sample counts for less', '(24-month half-life).'], { cls: 'is-soft' }))
        }
      },
      {
        id: 's5',
        label: '5 · Methods and checks',
        dimBody: true,
        dimBrain: true,
        title: 'How we turn the record into a claim: five methods, seven checks',
        body: 'Rank-based evidence coordinates describe each patient. Participant-disjoint ridge models forecast, learned sequence models serve as controls, split conformal and quantile methods express uncertainty, and seven validity gates decide how far a claim may travel.',
        chips: [['Inferred: model-supported results', 'inferred'], ['Open: treatment selection and mechanism', 'open']],
        draw(svg) {
          const steps = [
            ['Evidence coordinates', ['Rank each marker in the training', 'folds, orient it, and weight it', 'by how recent it is']],
            ['Participant-disjoint ridge', ['Forecast future change; each person', 'stays in a single fold, with', '10,000 participant bootstraps']],
            ['Learned-model controls', ['A GRU and a patched network test', 'whether sequence models change', 'the answer']],
            ['Uncertainty', ['Boosted residual scale plus split', 'conformal calibration, then', 'selective risk (AURC)']],
            ['Quantile intervals (Paper 2)', ['Conformalized quantile regression', 'gives a separate 90% interval', 'for signed laterality']],
            ['Seven validity checks', ['Chronology, participants, sites,', 'magnitude, calendar, uncertainty', 'and external transport']]
          ]
          const centers = steps.map((_, i) => ({ x: (i % 2 === 0 ? 262 : 504) + 116, y: 30 + Math.floor(i / 2) * 134 + 60 }))
          svg.append(pulsePair(loopPath(centers, 0), 'teal', true))
          steps.forEach((s, i) => {
            const x = i % 2 === 0 ? 262 : 504
            const y = 30 + Math.floor(i / 2) * 134
            svg.append(card(x, y, 232, 118, s[0], s[1], { badge: i + 1 }))
          })
        }
      }
    ]

    let current = 0
    let timer = null

    const tabs = makeTabs(scales.map(s => ({ id: s.id, label: s.label })), 'scale')
    const tourBtn = h('button', { className: 'vis-btn', type: 'button', 'aria-pressed': 'false', textContent: 'Auto-play tour' })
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
      tourBtn.textContent = 'Auto-play tour'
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
      svg.append(svgEl('text', { x: BODY.x + 118, y: 440, 'text-anchor': 'middle', class: 'svg-lm-label' }, 'Reference body model (not a patient)'))
      s.draw(svg)
      svgFrame.replaceChildren(svg)
      sideCard.replaceChildren(
        h('span', { className: 'vis-pill vis-pill--pass', textContent: 'Scale ' + (current + 1) + ' of ' + scales.length }),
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
      tourBtn.textContent = 'Pause tour'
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
   * 2. Paper 2: brain-to-body pathway with the 11-item motor profile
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
      label: 'Case A · Right-body',
      brainFile: 'brain_L.png',
      bodyFile: 'body_R.png',
      lPut: 0.62, rPut: 1.07, putSigned: '+0.266',
      lCau: 1.82, rCau: 2.19,
      lMot: 9, rMot: 11, motSigned: '+0.100', totalMotor: 31,
      status: 'CONCORDANT', cls: 'pass',
      lowerBrain: 'left', affectedBody: 'right',
      left: [1, 1, 1, 1, 2, 1, 1, 0, 1, 0, 0],
      right: [2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0],
      mapText: ['Lower left putamen binding goes with', 'heavier signs on the right side of the body'],
      phenotype: 'Right-predominant motor signs, with rigidity and rest tremor on the right (arm rigidity 2 versus 1, arm rest tremor 1 versus 0).',
      ridgeSigned: '+0.249', ridgeClin: '+0.106', cqrMed: '+0.170 [-1.000, +0.549]', observed: '0.000',
      summary: 'The left putamen binds less tracer (0.62 versus 1.07), and through the crossed motor pathways that matches heavier signs on the right side of the body (11 versus 9). Twelve months later the balance between the two sides had returned to 0.000.'
    },
    B: {
      label: 'Case B · Left-body',
      brainFile: 'brain_R.png',
      bodyFile: 'body_L.png',
      lPut: 1.26, rPut: 0.56, putSigned: '-0.385',
      lCau: 2.43, rCau: 2.19,
      lMot: 6, rMot: 2, motSigned: '-0.500', totalMotor: 12,
      status: 'MIRROR CONCORDANT', cls: 'pass',
      lowerBrain: 'right', affectedBody: 'left',
      left: [1, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0],
      right: [0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0],
      mapText: ['Lower right putamen binding goes with', 'heavier signs on the left side of the body'],
      phenotype: 'Left-predominant motor signs, with bradykinesia and rigidity on the left (finger tapping, hand movements and pronation-supination each 1 versus 0; arm rigidity 1 versus 0).',
      ridgeSigned: '-0.472', ridgeClin: '-0.322', cqrMed: '-0.443 [-1.000, -0.089]', observed: '-0.500',
      summary: 'The right putamen binds less tracer (0.56 versus 1.26), matching heavier signs on the left side of the body (6 versus 2). Signed imaging moved our 12-month forecast to -0.472, close to the -0.500 we observed.'
    },
    C: {
      label: 'Case C · Balanced scan',
      brainFile: 'brain_neutral.png',
      bodyFile: 'body_R.png',
      lPut: 0.58, rPut: 0.57, putSigned: '-0.009',
      lCau: 1.19, rCau: 1.73,
      lMot: 1, rMot: 11, motSigned: '+0.833', totalMotor: 17,
      status: 'NEAR-SYMMETRIC PUTAMEN', cls: 'warn',
      lowerBrain: 'none', affectedBody: 'right',
      left: [0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0],
      right: [2, 1, 1, 1, 0, 2, 0, 0, 1, 3, 0],
      mapText: ['Nearly equal putamen binding, with heavier', 'signs on the right side of the body'],
      phenotype: 'Right-predominant motor signs with rest tremor and rigidity (arm rest tremor 3 versus 0, arm rigidity 2 versus 0, toe tapping 2 versus 0).',
      ridgeSigned: '+0.538', ridgeClin: '+0.647', cqrMed: '+0.603 [-1.000, +1.000]', observed: '0.000',
      summary: 'Putamen binding is almost even (0.58 versus 0.57), yet the right side of the body carries far more motor burden (11 versus 1). The scan gives little direction here. Caudate asymmetry (+0.185) appears only as extra regional context.'
    },
    D: {
      label: 'Case D · Scan-exam conflict',
      brainFile: 'brain_L.png',
      bodyFile: 'body_L.png',
      lPut: 0.15, rPut: 0.76, putSigned: '+0.670',
      lCau: 2.12, rCau: 2.28,
      lMot: 12, rMot: 9, motSigned: '-0.143', totalMotor: 30,
      status: 'DIRECTIONAL CONFLICT', cls: 'stop',
      lowerBrain: 'left', affectedBody: 'left',
      left: [0, 0, 2, 2, 1, 3, 3, 0, 1, 0, 0],
      right: [2, 0, 1, 1, 0, 2, 2, 0, 1, 0, 0],
      mapText: ['Lower left putamen binding, yet heavier', 'signs on the left side of the body'],
      phenotype: 'Left-predominant bradykinetic signs (toe tapping 3 versus 2, leg agility 3 versus 2, finger tapping and hand movements 2 versus 1), while right arm rigidity is higher (2 versus 0).',
      ridgeSigned: '+0.333', ridgeClin: '-0.073', cqrMed: '-0.031 [-1.000, +0.333]', observed: '+0.143',
      summary: 'The left putamen is severely depleted (0.15 versus 0.76), yet the left side of the body carries slightly more burden (12 versus 9). Scan and examination disagree about direction, and by follow-up the balance had turned to +0.143.'
    }
  }

  function butterflySvg(c) {
    const svg = svgEl('svg', { viewBox: '0 0 420 300', class: 'vis-svg vis-svg--small', role: 'img', 'aria-label': 'Paired MDS-UPDRS Part III item scores for the left and right side of the body' })
    const cx = 290
    const k = 22
    svg.append(
      svgEl('text', { x: cx - 8, y: 14, 'text-anchor': 'end', class: 'svg-kicker svg-kicker--teal' }, 'LEFT BODY'),
      svgEl('text', { x: cx + 8, y: 14, class: 'svg-kicker svg-kicker--brick' }, 'RIGHT BODY')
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
          svgEl('text', { x: cx + r * k + 4, y: y + 10, class: 'svg-node-sub' }, String(r))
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
    const caudateBtn = h('button', { className: 'vis-btn', type: 'button', 'aria-pressed': 'false', textContent: 'Show Caudate SBR Context' })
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
      svg.append(svgEl('text', { x: 442, y: 30, 'text-anchor': 'middle', class: 'svg-kicker svg-kicker--teal' }, 'FRONT VIEW · PATIENT RIGHT ON PAGE LEFT'))

      const expectedBody = c.lowerBrain === 'left' ? 'right' : c.lowerBrain === 'right' ? 'left' : null
      const hand = side => (side === 'right' ? handR : handL)
      if (expectedBody) {
        const start = c.lowerBrain === 'left' ? pL : pR
        const end = hand(expectedBody)
        const d = 'M ' + start.x.toFixed(1) + ' ' + start.y.toFixed(1) + ' C ' + start.x.toFixed(1) + ' ' + (stemY - 20) + ', ' + midX.toFixed(1) + ' ' + (stemY - 30) + ', ' + midX.toFixed(1) + ' ' + stemY.toFixed(1) + ' C ' + midX.toFixed(1) + ' 392, ' + (end.x + (expectedBody === 'right' ? 70 : -70)).toFixed(1) + ' 392, ' + end.x.toFixed(1) + ' ' + (end.y + 14).toFixed(1)
        const conflict = c.status === 'DIRECTIONAL CONFLICT'
        svg.append(svgEl('path', { d, class: conflict ? 'svg-tract-conflict' : 'svg-tract-active' }))
        if (!isReducedMotion()) svg.append(svgEl('path', { d, class: 'svg-flow-pulse svg-flow-pulse--' + (conflict ? 'brick' : 'teal') }))
        svg.append(svgEl('text', { x: midX, y: 366, 'text-anchor': 'middle', class: 'svg-lm-label' }, conflict ? 'Expected crossing' : 'Pathway crosses sides'))
      }
      svg.append(rings(hand(c.affectedBody), c.status === 'DIRECTIONAL CONFLICT' ? 'brick' : 'teal'))
      if (c.status === 'DIRECTIONAL CONFLICT') {
        svg.append(svgEl('text', { x: hand(c.affectedBody).x, y: hand(c.affectedBody).y + 46, 'text-anchor': 'end', class: 'svg-node-sub svg-node-sub--brick' }, 'Observed burden'))
      }

      ;[['R', pR, c.rPut, c.rCau, 'right'], ['L', pL, c.lPut, c.lCau, 'left']].forEach(([letter, p, put, cau, side]) => {
        const lower = c.lowerBrain === side
        const tone = lower ? 'brick' : 'teal'
        svg.append(
          svgEl('line', { x1: p.x, y1: p.y, x2: p.x, y2: p.y - 38, class: 'svg-grid-line' }),
          svgEl('circle', { cx: p.x, cy: p.y, r: 5.5, class: 'svg-lm-dot is-' + tone }),
          svgEl('rect', { x: p.x - 33, y: p.y - 62, width: 66, height: 22, rx: 5, class: 'svg-ratio-pill is-' + tone }),
          svgEl('text', { x: p.x, y: p.y - 47, 'text-anchor': 'middle', class: 'svg-badge-text' }, letter + ' ' + put.toFixed(2))
        )
        if (showCaudate) {
          svg.append(svgEl('text', { x: p.x, y: p.y - 70, 'text-anchor': 'middle', class: 'svg-node-sub' }, 'caud ' + cau.toFixed(2)))
        }
      })

      svg.append(
        svgEl('text', { x: 24, y: 440, class: 'svg-lm-label' }, 'PATIENT RIGHT'),
        svgEl('text', { x: 232, y: 440, 'text-anchor': 'end', class: 'svg-lm-label' }, 'PATIENT LEFT')
      )
      textLines(262, 368, c.mapText, 'svg-node-title', 17).forEach(t => svg.append(t))
      textLines(262, 410, ['Putamen SBR: right ' + c.rPut.toFixed(2) + ', left ' + c.lPut.toFixed(2) + ' (signed ' + c.putSigned + ')', 'Motor sums: right ' + c.rMot + ', left ' + c.lMot + ' (signed ' + c.motSigned + ')'], 'svg-node-sub', 15).forEach(t => svg.append(t))

      stageFrame.replaceChildren(svg)

      sideCard.replaceChildren(
        h('span', { className: 'vis-pill vis-pill--' + c.cls, textContent: c.status }),
        h('h3', { textContent: c.label }),
        h('p', { className: 'vis-panel-text', textContent: c.summary }),
        h('h4', { className: 'vis-subhead', textContent: 'The eleven paired examination items (total motor score ' + c.totalMotor + ')' }),
        h('div', { className: 'vis-svg-frame vis-svg-frame--plain' }, butterflySvg(c)),
        h('p', { className: 'vis-panel-text', textContent: c.phenotype + ' This describes the examination, and we assign no formal disease subtype.' }),
        h(
          'dl',
          { className: 'vis-kv-list' },
          h('div', null, h('dt', { textContent: 'Clinical-only forecast at 12 months' }), h('dd', { textContent: c.ridgeClin })),
          h('div', null, h('dt', { textContent: 'Forecast with signed DaT at 12 months' }), h('dd', { textContent: c.ridgeSigned })),
          h('div', null, h('dt', { textContent: 'Separate interval model (median, 90%)' }), h('dd', { textContent: c.cqrMed })),
          h('div', null, h('dt', { textContent: 'What we observed at 12 months' }), h('dd', { textContent: c.observed }))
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
   * 3. Paper 1: algorithms and mathematical techniques
   * ------------------------------------------------------------------------*/
  function initP1Algorithms() {
    const mount = document.querySelector('[data-p1-algorithms]')
    if (!mount) return

    const tabsDef = [
      { id: 'coords', label: '1 · Freshness and evidence coordinates' },
      { id: 'models', label: '2 · Ridge forecasts and learned controls' },
      { id: 'uq', label: '3 · Split conformal uncertainty' },
      { id: 'pdbp', label: '4 · External cohort check' }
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
      const x0 = 60
      const x1 = 400
      const y0 = 30
      const y1 = 240
      const xOf = a => x0 + (a / 48) * (x1 - x0)
      const yOf = w => y1 - w * (y1 - y0)
      const pts = fn => {
        const out = []
        for (let a = 0; a <= 48; a += 2) out.push(xOf(a).toFixed(1) + ',' + yOf(fn(a)).toFixed(1))
        return out.join(' ')
      }
      const steps = [
        ['1 · Rank in the training fold', 'F(x) = ({below + above} / 2 + 1/2) / (n + 1)'],
        ['2 · Orient so that more evidence is higher', 'e = d x (2F - 1), a score between -1 and +1'],
        ['3 · Weight by freshness and average', 'w = exp[-ln(2) x age / 24] within 0 to 48 months']
      ]

      function buildSvg() {
        const svg = svgEl('svg', { viewBox: '0 0 760 300', class: 'vis-svg', role: 'img', 'aria-label': 'Freshness weights falling with the age of a measurement, and the three steps that build an evidence coordinate' })
        ;[0, 0.25, 0.5, 0.75, 1].forEach(w => {
          svg.append(svgEl('line', { x1: x0, x2: x1, y1: yOf(w), y2: yOf(w), class: 'svg-grid-line' }), svgEl('text', { x: x0 - 8, y: yOf(w) + 4, 'text-anchor': 'end', class: 'svg-axis-label' }, w.toFixed(2)))
        })
        ;[0, 12, 24, 36, 48].forEach(a => svg.append(svgEl('text', { x: xOf(a), y: y1 + 20, 'text-anchor': 'middle', class: 'svg-axis-label' }, String(a))))
        svg.append(
          svgEl('text', { x: (x0 + x1) / 2, y: y1 + 40, 'text-anchor': 'middle', class: 'svg-axis-label' }, 'Age of the measurement (months)'),
          svgEl('text', { x: x0, y: 18, class: 'svg-kicker svg-kicker--teal' }, 'WEIGHT KEPT BY AN AGING MEASUREMENT'),
          svgEl('polyline', { points: pts(wCoord), fill: 'none', class: 'svg-curve-src' }),
          svgEl('polyline', { points: pts(wDat), fill: 'none', class: 'svg-curve-clin' }),
          svgEl('polyline', { points: pts(wMoca), fill: 'none', class: 'svg-curve-moca' }),
          svgEl('line', { x1: xOf(age), x2: xOf(age), y1: y0, y2: y1, class: 'svg-cutoff-line' })
        )
        ;[[wCoord, 'svg-dot-src'], [wDat, 'svg-dot-clin'], [wMoca, 'svg-dot-moca']].forEach(([fn, cls]) => svg.append(svgEl('circle', { cx: xOf(age), cy: yOf(fn(age)), r: 5, class: cls })))
        svg.append(
          svgEl('text', { x: 316, y: 52, class: 'svg-node-sub svg-node-sub--brick' }, 'Evidence coordinate (24-month half-life)'),
          svgEl('text', { x: 316, y: 68, class: 'svg-node-sub' }, 'DaT-SPECT in the uncertainty model'),
          svgEl('text', { x: 316, y: 84, class: 'svg-node-sub svg-node-sub--teal' }, 'MoCA in the uncertainty model')
        )
        steps.forEach((s, i) => svg.append(card(440, 20 + i * 92, 310, 80, s[0], [s[1]])))
        svg.append(svgEl('text', { x: 440, y: 296, class: 'svg-node-sub' }, 'Four axes: dopaminergic, injury/glial, cognitive, lysosomal'))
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
      const sl = rangeRow('Age of the measurement (months)', 0, 48, 1, age, value => {
        age = value
        refresh()
      })
      const readout = h(
        'dl',
        { className: 'vis-kv-list' },
        h('div', null, h('dt', { textContent: 'Weight in an evidence coordinate' }), weightNodes.coord),
        h('div', null, h('dt', { textContent: 'Weight of DaT-SPECT in the uncertainty model' }), weightNodes.dat),
        h('div', null, h('dt', { textContent: 'Weight of MoCA in the uncertainty model' }), weightNodes.moca)
      )
      refresh()
      const note = h('p', { className: 'vis-panel-text', textContent: 'At 14 months, the age of the GCase assay in patient P1-B, a measurement keeps about two thirds of its weight in an evidence coordinate. Reliability for each axis is the capped sum of these weights, so it never exceeds 1.' })
      const axisChips = h('div', { className: 'vis-chip-row' }, [chip('Dopaminergic: lower putamen SBR', 'observed'), chip('Injury/glial: NfL, GFAP', 'observed'), chip('Cognitive: MoCA, CSF Abeta42, p-tau', 'observed'), chip('Lysosomal: GCase activity', 'observed')])
      return h('div', { 'data-algo-view': 'coords' }, h('div', { className: 'vis-slider-grid' }, sl.row), frame, readout, note, axisChips)
    }

    function modelsView() {
      const svg = svgEl('svg', { viewBox: '0 0 760 300', class: 'vis-svg', role: 'img', 'aria-label': 'Three modeling lanes: participant-disjoint ridge regression and two learned-model controls' })
      const lane = (y, title, sub) => {
        svg.append(svgEl('text', { x: 20, y: y + 22, class: 'svg-node-title' }, title), ...textLines(20, y + 42, sub, 'svg-node-sub', 15))
      }
      lane(20, 'Participant-disjoint ridge', ['5 folds, alpha = 10,', '10,000 participant bootstraps'])
      ;[['Clinical trajectory', 'and context'], ['+ Dated source', 'values (DaT, MoCA)'], ['+ Observation process', '(ages, availability)']].forEach((c, i) => {
        svg.append(card(250 + i * 150, 14, 140, 66, c[0], [c[1]], { cls: i === 2 ? 'is-soft' : '' }))
        if (i < 2) svg.append(svgEl('line', { x1: 392 + i * 150, x2: 398 + i * 150, y1: 47, y2: 47, class: 'svg-wire-ok' }))
      })
      svg.append(svgEl('text', { x: 706, y: 40, 'text-anchor': 'middle', class: 'svg-badge-text svg-badge-text--teal' }, 'delta R^2'), svgEl('text', { x: 706, y: 60, 'text-anchor': 'middle', class: 'svg-badge-text' }, '+0.015'))
      lane(110, 'Partial-view GRU', ['A control that sees', 'sequences instead of snapshots'])
      svg.append(card(250, 104, 440, 66, '64-unit GRU over 96-month sequences', ['Whole sources are masked together: values, availability and ages, with sMAE reported']))
      lane(200, 'Patched contextual network', ['A second control with', 'attention to time patches'])
      svg.append(card(250, 194, 440, 66, 'Patch lengths 8, 16, 32 · 50 seeds', ['Trained on people first seen before 2020, then evaluated once on the 442 later participants']))
      svg.append(svgEl('text', { x: 20, y: 290, class: 'svg-node-sub' }, 'No feature selection touched a test outcome; every row of a participant stays in one fold.'))
      return h('div', { 'data-algo-view': 'models' }, h('div', { className: 'vis-svg-frame' }, svg), h('p', { className: 'vis-panel-text', textContent: 'We built three nested ridge blocks and asked whether each added block helps held-out participants. The learned sequence models are controls that test whether more flexible methods change the answer.' }))
    }

    function uqView() {
      const svg = svgEl('svg', { viewBox: '0 0 760 300', class: 'vis-svg', role: 'img', 'aria-label': 'Four disjoint participant roles and the three steps of source-aware selective uncertainty' })
      svg.append(svgEl('text', { x: 40, y: 22, class: 'svg-kicker svg-kicker--teal' }, 'FOUR DISJOINT GROUPS OF PEOPLE IN EACH FOLD'))
      const roles = [['Mean model', 507, 'svg-bar-gate'], ['Residual scale', 170, 'svg-bar-era-new'], ['Calibration', 170, 'svg-bar-warn'], ['Held-out test', 212, 'svg-bar-naive']]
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
        card(40, 108, 216, 120, 'Boosted residual scale', ['Histogram gradient boosting:', '160 trees, 7 leaves, rate 0.05', 'Inputs: |m-d|, |m-q| and a motor-vs-DaT', 'velocity mismatch']),
        card(272, 108, 216, 120, 'Split conformal calibration', ['The 90th percentile of each person\'s', 'largest scaled residual sets the', 'interval width, aimed at coverage of', 'the whole history']),
        card(504, 108, 216, 120, 'Selective risk (AURC)', ['Keep the most confident 50% to 100%', 'of predictions; 5,000 bootstraps;', 'coverage had to reach 0.87 or more', 'and no reversal after 2020'])
      )
      svg.append(svgEl('text', { x: 40, y: 256, class: 'svg-badge-text svg-badge-text--teal' }, 'Result: 90.6% of participants fully covered, at a mean width of 47.82 points'), svgEl('text', { x: 40, y: 276, class: 'svg-node-sub svg-node-sub--brick' }, 'Yet the uncertainty score did not single out a low-error group, so our verdict is ABSTAIN'))
      return h('div', { 'data-algo-view': 'uq' }, h('div', { className: 'vis-svg-frame' }, svg), h('p', { className: 'vis-panel-text', textContent: 'Here m, d and q are severity proxies for motor score, DaT-SPECT and MoCA on a 0 to 1 scale. Their disagreements tell the uncertainty model when the sources point in different directions.' }))
    }

    function pdbpView() {
      const svg = svgEl('svg', { viewBox: '0 0 760 300', class: 'vis-svg', role: 'img', 'aria-label': 'PDBP clinical transport design and imaging overlap check' })
      svg.append(svgEl('text', { x: 40, y: 22, class: 'svg-kicker svg-kicker--teal' }, 'CLINICAL TRANSPORT TO PDBP'))
      svg.append(
        card(40, 36, 200, 100, 'Frozen PPMI model', ['Six harmonized motor', 'variables: total, signed and', 'absolute laterality, gait,', 'freezing, bradykinesia']),
        card(280, 36, 190, 100, 'Linear recalibration', ['77 PDBP people calibrate', 'the intercept and slope']),
        card(510, 36, 210, 100, 'Untouched test', ['156 PDBP people', 'MAE 5.882 versus 5.860 for', 'the calibration-mean reference'])
      )
      svg.append(svgEl('line', { x1: 240, x2: 280, y1: 86, y2: 86, class: 'svg-wire-ok' }), svgEl('line', { x1: 470, x2: 510, y1: 86, y2: 86, class: 'svg-wire-ok' }))
      svg.append(svgEl('text', { x: 40, y: 172, class: 'svg-kicker svg-kicker--brick' }, 'CAN WE TEST THE MULTIMODAL MODEL TOO?'))
      svg.append(svgEl('rect', { x: 40, y: 186, width: 680, height: 22, rx: 4, class: 'svg-bar-track' }), svgEl('rect', { x: 40, y: 186, width: 4, height: 22, rx: 2, class: 'svg-bar-naive' }))
      svg.append(svgEl('text', { x: 40, y: 232, class: 'svg-node-title' }, '0 of 139 idiopathic PD participants have an eligible DaT-SPECT scan, diagnosis and timed motor examination together'), svgEl('text', { x: 40, y: 254, class: 'svg-node-sub' }, 'So we report a failed transport and an interoperability gap, and external multimodal validation remains future work.'))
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
   * 4. Paper 1: animated validation cascade
   * ------------------------------------------------------------------------*/
  function initP1ResultsAnimator() {
    const mount = document.querySelector('[data-p1-results-animator]')
    if (!mount) return

    const steps = [
      { id: 'participants', label: '1 · Participants', name: 'Participant-disjoint folds', n: '1,058 people · 5,404 cutoffs', est: 0.0154, lo: 0.0058, hi: 0.0253, text: 'Every person stays in one fold. The internal gain is small and its interval stays above zero, so this check passes while the effect stays under our 0.020 promotion line.' },
      { id: 'sites', label: '2 · Sites', name: 'Held-out sites', n: '951 people · 52 sites', est: 0.015, lo: 0.006, hi: 0.024, text: 'Whole acquisition sites are held out. A similarly small gain survives, so no single imaging center explains it.' },
      { id: 'calendar', label: '3 · After 2020', name: 'Strict calendar holdout', n: '442 later participants', est: 0.0054, lo: -0.0231, hi: 0.0332, text: 'We froze the model before 2020 and tested it on later participants. The interval now includes zero, so the added value is no longer established.' },
      { id: 'pdbp', label: '4 · PDBP', name: 'External cohort', n: '156 test people', est: null, lo: null, hi: null, text: 'In PDBP the clinical model fell from R-squared 0.134 internally to -0.077 under raw transport and reached 0.005 after recalibration. The recalibrated MAE minus the mean reference was +0.022 points per year (95% interval -0.202 to +0.245).' }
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
      const x0 = 330
      const scale = 400 / 0.07
      const xOf = v => x0 + (v + 0.03) * scale
      const svg = svgEl('svg', { viewBox: '0 0 760 250', class: 'vis-svg', role: 'img', 'aria-label': 'Gain in R-squared over the clinical reference with 95% intervals for three validation steps' })
      svg.append(svgEl('text', { x: 24, y: 20, class: 'svg-kicker svg-kicker--teal' }, 'GAIN IN R-SQUARED OVER THE CLINICAL REFERENCE (95% INTERVAL)'))
      ;[-0.02, -0.01, 0, 0.01, 0.02, 0.03].forEach(v => svg.append(svgEl('line', { x1: xOf(v), x2: xOf(v), y1: 34, y2: 176, class: v === 0 ? 'svg-zero-axis' : 'svg-grid-line' }), svgEl('text', { x: xOf(v), y: 194, 'text-anchor': 'middle', class: 'svg-axis-label' }, (v > 0 ? '+' : '') + v.toFixed(2))))
      svg.append(svgEl('line', { x1: xOf(0.02), x2: xOf(0.02), y1: 34, y2: 176, class: 'svg-cutoff-line' }), svgEl('text', { x: xOf(0.02) + 6, y: 46, class: 'svg-node-sub svg-node-sub--brick' }, 'Promotion line 0.020'))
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
      if (step === 3) svg.append(card(24, 200, 712, 44, 'PDBP external cohort', ['R-squared 0.134 internal, -0.077 raw transport, 0.005 recalibrated; MAE difference +0.022 [-0.202, +0.245]']))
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
   * 5. Paper 2: algorithms and mathematical techniques
   * ------------------------------------------------------------------------*/
  function initP2Algorithms() {
    const mount = document.querySelector('[data-p2-algorithms]')
    if (!mount) return

    const tabsDef = [
      { id: 'swap', label: '1 · Signed coordinate lab' },
      { id: 'hierarchy', label: '2 · Four matched models' },
      { id: 'cqr', label: '3 · Quantile intervals' },
      { id: 'audit', label: '4 · Matching and multiplicity' }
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
        const svg = svgEl('svg', { viewBox: '0 0 560 240', class: 'vis-svg', role: 'img', 'aria-label': 'Signed asymmetry, unsigned asymmetry and mean binding for the chosen left and right values' })
        const rows = [
          ['Signed imaging (R-L)/(R+L)', imgS, -1, 1, 'svg-bar-gate'],
          ['Unsigned |R-L|/(R+L)', imgU, 0, 1, 'svg-bar-warn'],
          ['Mean binding (R+L)/2', imgM, 0, 2.5, 'svg-bar-era-old'],
          ['Signed motor laterality', motS, -1, 1, 'svg-bar-naive']
        ]
        rows.forEach((r, i) => {
          const y = 28 + i * 52
          const xa = 230
          const xb = 540
          const xOf = v => xa + ((v - r[2]) / (r[3] - r[2])) * (xb - xa)
          const zero = xOf(Math.max(r[2], Math.min(0, r[3])))
          const x = xOf(r[1])
          svg.append(
            svgEl('text', { x: 10, y: y + 14, class: 'svg-node-title' }, r[0]),
            svgEl('rect', { x: xa, y, width: xb - xa, height: 20, rx: 4, class: 'svg-bar-track' }),
            svgEl('rect', { x: Math.min(zero, x), y, width: Math.max(2, Math.abs(x - zero)), height: 20, rx: 4, class: r[4] }),
            svgEl('line', { x1: zero, x2: zero, y1: y - 3, y2: y + 23, class: 'svg-zero-axis' }),
            svgEl('text', { x: xa, y: y + 36, class: 'svg-axis-label' }, String(r[2])),
            svgEl('text', { x: xb, y: y + 36, 'text-anchor': 'end', class: 'svg-axis-label' }, String(r[3]))
          )
        })
        frame.replaceChildren(svg)
        readout.replaceChildren(
          h('div', null, h('dt', { textContent: 'Signed imaging asymmetry' }), h('dd', { 'data-readout': 'imaging-signed', textContent: fmt(imgS, 3) })),
          h('div', null, h('dt', { textContent: 'Unsigned asymmetry' }), h('dd', { 'data-readout': 'imaging-unsigned', textContent: imgU.toFixed(3) })),
          h('div', null, h('dt', { textContent: 'Mean putamen binding' }), h('dd', { 'data-readout': 'imaging-mean', textContent: imgM.toFixed(3) })),
          h('div', null, h('dt', { textContent: 'Signed motor laterality' }), h('dd', { 'data-readout': 'motor-signed', textContent: fmt(motS, 3) }))
        )
        const agree = Math.abs(imgS) < 0.03 ? 'near-symmetric scan' : motS === 0 ? 'no clinical side' : imgS * motS > 0 ? 'scan and examination agree' : 'scan and examination disagree'
        verdict.textContent = (imgS > 0 ? 'Positive imaging means relatively lower left putamen binding. ' : imgS < 0 ? 'Negative imaging means relatively lower right putamen binding. ' : 'The two putamen values are equal. ') + 'Here we see a ' + agree + '. Swapping left and right flips both signs and leaves the unsigned value and the mean untouched.'
      }

      function setState(next) {
        Object.assign(state, next)
        Object.keys(sliders).forEach(k => {
          sliders[k].input.value = String(state[k])
          sliders[k].output.textContent = String(state[k])
        })
        paint()
      }

      const defs = [['lPut', 'Left putamen SBR', 0.1, 2.5, 0.01], ['rPut', 'Right putamen SBR', 0.1, 2.5, 0.01], ['lMot', 'Left motor sum', 0, 25, 1], ['rMot', 'Right motor sum', 0, 25, 1]]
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
            textContent: 'Case ' + k
          })
        ),
        h('button', { className: 'vis-btn', type: 'button', 'data-swap': '', textContent: 'Swap Left <-> Right' })
      )
      const PRESET = { A: { lPut: 0.62, rPut: 1.07, lMot: 9, rMot: 11 }, B: { lPut: 1.26, rPut: 0.56, lMot: 6, rMot: 2 }, C: { lPut: 0.58, rPut: 0.57, lMot: 1, rMot: 11 }, D: { lPut: 0.15, rPut: 0.76, lMot: 12, rMot: 9 } }
      presets.querySelectorAll('[data-preset]').forEach(btn => btn.addEventListener('click', () => setState(PRESET[btn.dataset.preset])))
      presets.querySelector('[data-swap]').addEventListener('click', () => setState({ lPut: state.rPut, rPut: state.lPut, lMot: state.rMot, rMot: state.lMot }))

      paint()
      return h('div', { 'data-algo-view': 'swap' }, presets, grid, frame, readout, verdict)
    }

    function hierarchyView() {
      const svg = svgEl('svg', { viewBox: '0 0 760 290', class: 'vis-svg', role: 'img', 'aria-label': 'Four matched ridge models and the held-out gain from adding the sign of imaging asymmetry' })
      const models = [['Clinical state', ['Baseline laterality, total motor', 'score, age, sex, duration, ON/OFF,', 'LEDD']], ['+ Overall DaT', ['Adds mean putamen SBR', 'and the scan gap']], ['+ Magnitude only', ['Adds |asymmetry|,', 'the sign is dropped']], ['+ Signed asymmetry', ['Adds (R-L)/(R+L),', 'the sign is kept']]]
      models.forEach((m, i) => {
        svg.append(card(14 + i * 184, 14, 174, 92, m[0], m[1], { cls: i === 3 ? 'is-soft' : '' }))
        if (i < 3) svg.append(svgEl('line', { x1: 188 + i * 184, x2: 198 + i * 184, y1: 60, y2: 60, class: 'svg-wire-ok' }))
      })
      svg.append(svgEl('text', { x: 14, y: 140, class: 'svg-kicker svg-kicker--teal' }, 'HELD-OUT GAIN FROM KEEPING THE SIGN (R-SQUARED)'))
      const xa = 40
      const xb = 720
      const xOf = v => xa + (v / 0.03) * (xb - xa)
      ;[0, 0.005, 0.01, 0.015, 0.02, 0.025, 0.03].forEach(v => svg.append(svgEl('line', { x1: xOf(v), x2: xOf(v), y1: 156, y2: 214, class: v === 0 ? 'svg-zero-axis' : 'svg-grid-line' }), svgEl('text', { x: xOf(v), y: 232, 'text-anchor': 'middle', class: 'svg-axis-label' }, v.toFixed(3))))
      svg.append(
        svgEl('line', { x1: xOf(0.008), x2: xOf(0.027), y1: 186, y2: 186, class: 'svg-ci-line svg-ci-grow' }),
        svgEl('circle', { cx: xOf(0.0176), cy: 186, r: 6.5, class: 'svg-dot-src' }),
        svgEl('text', { x: xOf(0.0176), y: 172, 'text-anchor': 'middle', class: 'svg-node-sub' }, '+0.0176 (95% CI 0.008 to 0.027)'),
        svgEl('circle', { cx: xOf(0.004), cy: 200, r: 4.5, class: 'svg-dot-clin' }),
        svgEl('text', { x: xOf(0.004) + 10, y: 204, class: 'svg-node-sub' }, 'Bounded-link sensitivity: 0.004'),
        svgEl('text', { x: 14, y: 262, class: 'svg-node-sub' }, 'Held-out R-squared across five participant-disjoint folds; paired participant bootstraps resample the held-out people.')
      )
      const chips = h('div', { className: 'vis-chip-row' }, [
        chip('Adjusted slope +0.0507 per 0.1 asymmetry (CI 0.0387 to 0.0626)', 'inferred'),
        chip('10,000 paired bootstraps', 'inferred'),
        chip('1,000 out-of-bag refits', 'inferred'),
        chip('Fractional-logit GLM check', 'inferred'),
        chip('Winsorized r = 0.554 in S4', 'observed'),
        chip('Fisher r-to-z, PPMI vs S4: P = 0.147', 'observed'),
        chip('Binary side accuracy 90.2% vs 89.8%', 'open')
      ])
      return h('div', { 'data-algo-view': 'hierarchy' }, h('div', { className: 'vis-svg-frame' }, svg), chips)
    }

    function cqrView() {
      const svg = svgEl('svg', { viewBox: '0 0 760 300', class: 'vis-svg', role: 'img', 'aria-label': 'Conformalized quantile regression steps and the 90% intervals for Cases A to D' })
      svg.append(
        card(14, 14, 330, 82, '1 · Fit quantile models', ['Gradient-boosted quantiles at 0.05, 0.50, 0.95,', '250 trees, depth 2, learning rate 0.03'], { badge: 1 }),
        card(14, 108, 330, 82, '2 · Score the calibration set', ['s = max{lower - y, y - upper, 0}', 'on 20% of each outer training split'], { badge: 2 }),
        card(14, 202, 330, 82, '3 · Widen to 90% and clip', ['Finite-sample adjustment, then clip', 'to the range -1 to +1'], { badge: 3 })
      )
      const xa = 420
      const xb = 730
      const xOf = v => xa + ((v + 1) / 2) * (xb - xa)
      svg.append(svgEl('text', { x: xa, y: 22, class: 'svg-kicker svg-kicker--teal' }, 'SEPARATE 90% INTERVAL FOR EACH CASE'))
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
      svg.append(svgEl('circle', { cx: xa + 8, cy: 296, r: 4, class: 'svg-dot-clin' }), svgEl('text', { x: xa + 18, y: 300, class: 'svg-node-sub' }, 'Quantile median'), svgEl('circle', { cx: xa + 130, cy: 296, r: 4.5, class: 'svg-scatter-anchor' }), svgEl('text', { x: xa + 140, y: 300, class: 'svg-node-sub' }, 'Observed at 12 months'))
      return h('div', { 'data-algo-view': 'cqr' }, h('div', { className: 'vis-svg-frame' }, svg), h('p', { className: 'vis-panel-text', textContent: 'The interval and median belong to this separate quantile model, and they give no bounds for the ridge forecasts. Case C spans the full range, which shows how little the data narrow that forecast.' }))
    }

    function auditView() {
      const svg = svgEl('svg', { viewBox: '0 0 760 300', class: 'vis-svg', role: 'img', 'aria-label': 'Opposite-sign matched pairs and the multiplicity-controlled marker screen' })
      svg.append(svgEl('text', { x: 20, y: 22, class: 'svg-kicker svg-kicker--teal' }, '730 PEOPLE FORM 365 OPPOSITE-SIGN PAIRS'))
      for (let i = 0; i < 6; i++) {
        const y = 48 + i * 30
        const x1 = 40 + (i % 2) * 14
        svg.append(
          svgEl('line', { x1: x1 + 8, x2: 214 - (i % 2) * 14, y1: y, y2: y, class: 'svg-flow-dashed' }),
          svgEl('circle', { cx: x1, cy: y, r: 7, class: 'svg-scatter-conc' }),
          svgEl('circle', { cx: 222 - (i % 2) * 14, cy: y, r: 7, class: 'svg-scatter-disc' })
        )
      }
      svg.append(svgEl('text', { x: 40, y: 238, class: 'svg-node-sub' }, 'Calipers: motor total within 3 points, mean SBR within 0.10,'), svgEl('text', { x: 40, y: 254, class: 'svg-node-sub' }, '|asymmetry| within 0.05; ties broken with SHA-256.'), svgEl('text', { x: 40, y: 276, class: 'svg-badge-text svg-badge-text--teal' }, '281 pairs also differ clinically · separation 0.736 to 0.823'))
      svg.append(
        card(300, 20, 430, 120, 'Does disagreement predict side stability?', ['Adjusted logistic model, 12 months later:', 'odds ratio 0.491 per IQR (95% CI 0.297 to 0.711), n = 1,178', 'Each bootstrap refits imputation, scaling and the model.']),
        card(300, 156, 430, 120, 'Benjamini-Hochberg over 11 markers', ['CSF, blood, cognitive and SAA markers form one family.', 'SAA positivity: 77.2% of 57 vs 88.8% of 295 (P = 0.029).', 'Lowest adjusted q = 0.322, so no marker passes.'])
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
