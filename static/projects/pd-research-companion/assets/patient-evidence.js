;(() => {
  'use strict'
  const data = window.PD_PATIENT_EVIDENCE
  if (!data) return

  const SVG_NS = 'http://www.w3.org/2000/svg'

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

  const fmt = (value, digits = 2) => (value === null ? 'Not observed' : Number(value).toFixed(digits))
  const signed = (value, digits = 2) => (value > 0 ? '+' : '') + fmt(value, digits)
  const age = value =>
    value === null ? '' : value === 0 ? 'Same month' : value + (value === 1 ? ' month old' : ' months old')

  const labels = ['Measured state', 'Frozen forecasts', 'Observed follow-up']
  const caseLabels = ['A / Right-body', 'B / Left-body', 'C / Near-symmetric', 'D / Disagreement']

  const caseNotes = {
    A: 'Lower left putamen binding accompanies greater right-body motor burden. Imaging and examination resolve the same contralateral orientation.',
    B: 'Lower right putamen binding accompanies greater left-body motor burden, forming the mirror configuration opposite Case A across differing baseline severities.',
    C: 'Putamen binding is nearly balanced (0.58 versus 0.57), while paired motor sums reach 1 versus 11; caudate asymmetry (1.19 versus 1.73) is kept separate as secondary context.',
    D: 'Lower left putamen binding (0.15 versus 0.76) conflicts with greater left-body motor burden (12 versus 9); the disagreement stays explicit without forcing a single subtype label.'
  }

  const futureNotes = {
    A: 'Follow-up paired burden balanced to 0.000. Retaining imaging sign shifted the forecast (+0.249) farther from the observed zero, showing that concordant baseline anatomy does not guarantee better single-case prediction.',
    B: 'Observed side balance remained -0.500. Retaining signed imaging predicted -0.472, closer than the clinical baseline (-0.322), illustrating one favorable case without establishing clinical utility.',
    C: 'Observed side balance reached 0.000. Signed imaging reduced the clinical forecast (+0.647 to +0.538), yet every ridge forecast favored right-body burden while the separate 90% conformal interval spanned [-1.000, +1.000].',
    D: 'Observed laterality reversed to +0.143 (closer to imaging sign). Signed imaging anticipated that positive direction (+0.333), whereas magnitude-only imaging yielded a smaller continuous error (+0.006).'
  }

  const p1Provenance = {
    'P1-A': [
      { label: 'Paired motor (L / R)', value: '4 / 0 (norm. -1.00)' },
      { label: 'Putamen SBR (L / R)', value: '0.96 / 0.71 (ratio -0.150)' },
      { label: 'Exam state at cutoff', value: 'Unknown (1 exam)' }
    ],
    'P1-B': [
      { label: 'Paired motor (L / R)', value: 'OFF 0 / 8; ON 1 / 7' },
      { label: 'Putamen SBR (L / R)', value: 'Not observed in spine' },
      { label: 'Monthly aggregation', value: 'Median across OFF + ON' }
    ]
  }

  const p2Regions = {
    A: { putamen: 'L 0.62 / R 1.07 (+0.266)', caudate: 'L 1.82 / R 2.19 (+0.092)' },
    B: { putamen: 'L 1.26 / R 0.56 (-0.385)', caudate: 'L 2.43 / R 2.19 (-0.052)' },
    C: { putamen: 'L 0.58 / R 0.57 (-0.009)', caudate: 'L 1.19 / R 1.73 (+0.185)' },
    D: { putamen: 'L 0.15 / R 0.76 (+0.670)', caudate: 'L 2.12 / R 2.28 (+0.036)' }
  }

  function makeTrackSvg(fraction, refFraction, isHighlight) {
    const clamped = Math.max(0.06, Math.min(0.94, fraction))
    const xPos = (clamped * 120).toFixed(1)
    const xRef = (refFraction * 120).toFixed(1)
    const barX = Math.min(Number(xRef), Number(xPos)).toFixed(1)
    const barW = Math.max(2, Math.abs(Number(xPos) - Number(xRef))).toFixed(1)
    const dotClass = isHighlight ? 'svg-score-dot svg-score-dot--accent' : 'svg-score-dot'
    const barClass = isHighlight ? 'svg-score-fill svg-score-fill--accent' : 'svg-score-fill'
    return svgEl(
      'svg',
      { class: 'evidence-track-svg', viewBox: '0 0 120 20', 'aria-hidden': 'true' },
      svgEl('line', { x1: 6, y1: 10, x2: 114, y2: 10, class: 'svg-track-rail' }),
      svgEl('line', { x1: xRef, y1: 3, x2: xRef, y2: 17, class: 'svg-track-zero' }),
      svgEl('rect', { x: barX, y: 7, width: barW, height: 6, rx: 3, class: barClass }),
      svgEl('circle', { cx: xPos, cy: 10, r: 4.4, class: dotClass })
    )
  }

  function sourceTable(record) {
    return h(
      'table',
      { className: 'evidence-source-table' },
      h('caption', { className: 'sr-only', textContent: 'Measurements available at cutoff' }),
      h(
        'tbody',
        null,
        record.sources.map(s =>
          h(
            'tr',
            null,
            h('th', { scope: 'row', textContent: s.name }),
            h(
              'td',
              null,
              h('strong', { textContent: s.value === null ? 'Not observed' : String(s.value) }),
              h('small', { textContent: [age(s.age), s.role].filter(Boolean).join(' / ') })
            )
          )
        )
      )
    )
  }

  function axes(record) {
    const axisRows = record.axes.map(a => {
      const scoreCell =
        a.score === null
          ? h('span', { className: 'evidence-missing', textContent: 'Not scored' })
          : h(
              'span',
              { className: 'evidence-axis-cell' },
              makeTrackSvg((a.score + 1) / 2, 0.5, Math.abs(a.score) >= 0.5),
              h('span', { className: 'evidence-score-text', textContent: signed(a.score) })
            )
      const relW = Math.round(Math.max(0, Math.min(1, a.reliability)) * 42)
      const relSvg = svgEl(
        'svg',
        { class: 'evidence-rel-svg', viewBox: '0 0 46 14', 'aria-hidden': 'true' },
        svgEl('rect', { x: 2, y: 5, width: 42, height: 4, rx: 2, class: 'svg-rel-bg' }),
        relW > 0 ? svgEl('rect', { x: 2, y: 5, width: relW, height: 4, rx: 2, class: 'svg-rel-fg' }) : null
      )
      return h(
        'div',
        { className: 'evidence-axis' },
        h('span', { textContent: a.name }),
        scoreCell,
        h('b', { className: 'evidence-rel-num' }, fmt(a.reliability), relSvg)
      )
    })

    return h(
      'div',
      { className: 'evidence-axes' },
      h('h3', { textContent: 'Evidence score and reliability' }),
      h(
        'div',
        { className: 'evidence-axis-head' },
        h('span', { textContent: 'Evidence family' }),
        h('span', { textContent: 'Score (-1 to 1)' }),
        h('span', { textContent: 'Weight' })
      ),
      axisRows,
      h('p', {
        className: 'evidence-footnote',
        textContent:
          'Relative training-fold evidence coordinates with 24-month observation-age half-life; reliability tracks freshness and availability rather than calibrated diagnostic probability.'
      })
    )
  }

  function header(record, paper) {
    return [
      h(
        'div',
        { className: 'evidence-record-title' },
        h('h3', { textContent: paper === 'paper1' ? record.id : 'Case ' + record.id }),
        h('span', { className: 'evidence-motor' }, 'Motor total ', h('strong', { textContent: fmt(record.motor, 0) }))
      ),
      paper === 'paper1'
        ? h('p', {
            className: 'evidence-record-note',
            textContent:
              'Prior slope ' + signed(record.slope, 1) + ' points/year across ' + record.visits + ' visits over ' + record.span + ' months'
          })
        : null
    ]
  }

  function trace(record, paper, stage) {
    return h(
      'figure',
      {
        className: 'evidence-chart',
        'data-history': record.id,
        'data-paper': paper,
        'data-stage': String(stage)
      },
      h('div', {
        className: 'evidence-chart-title',
        textContent: paper === 'paper1' ? 'Measured motor history' : 'Measured side-balance history'
      }),
      h('div', { className: 'evidence-plot' }),
      h('figcaption', {
        textContent:
          'Month 0 marks the cutoff boundary; markers show recorded examinations joined linearly.' +
          (stage < 2 ? ' Follow-up stays masked until evaluation.' : ' Observed follow-up is plotted at its actual month.')
      })
    )
  }

  function forecasts(record, paper, stage) {
    const digits = paper === 'paper1' ? 1 : 3
    const min = paper === 'paper1' ? -10 : -1
    const max = paper === 'paper1' ? 25 : 1
    const refFrac = (0 - min) / (max - min)
    const pct = value => (value - min) / (max - min)

    const rows = record.forecasts.map((m, i) =>
      h(
        'tr',
        { className: i === 3 ? 'evidence-highlight' : undefined },
        h('th', { scope: 'row', textContent: m.name + (m.separate ? '*' : '') }),
        h('td', null, makeTrackSvg(pct(m.value), refFrac, i === 3)),
        h('td', { textContent: signed(m.value, digits) })
      )
    )

    const futureBox =
      stage === 2
        ? h(
            'div',
            { className: 'evidence-future', 'data-observed': '' },
            'Observed at +' + record.gap + ' months: ',
            h('strong', { textContent: signed(record.observed, digits) }),
            paper === 'paper1'
              ? [' points/year', h('br'), 'Motor total ' + fmt(record.motor, 0) + ' to ' + fmt(record.futureMotor, 0)]
              : ' laterality units'
          )
        : null

    return [
      h(
        'table',
        { className: 'evidence-forecast' },
        h('caption', {
          textContent: 'Held-out forecasts / ' + (paper === 'paper1' ? 'motor change, points/year' : 'future signed motor laterality')
        }),
        h('tbody', null, rows)
      ),
      paper === 'paper1'
        ? h('p', {
            className: 'evidence-footnote',
            textContent: '*Separate representation comparison outside the sequential primary model hierarchy.'
          })
        : null,
      h(
        'div',
        { className: 'evidence-uq' },
        h('b', { textContent: record.uq.name + ': ' + signed(record.uq.center, digits) }),
        h('br'),
        '90% interval [' + signed(record.uq.low, digits) + ', ' + signed(record.uq.high, digits) + ']',
        h('p', {
          className: 'evidence-footnote',
          textContent: 'Separate uncertainty-model interval (separate model output rather than a bound on the point forecasts above).'
        })
      ),
      futureBox
    ]
  }

  function provenanceStrip(recordId) {
    const items = p1Provenance[recordId]
    if (!items) return null
    return h(
      'dl',
      { className: 'evidence-provenance' },
      items.map(item =>
        h('div', null, h('dt', { textContent: item.label }), h('dd', { textContent: item.value }))
      )
    )
  }

  function bilateral(record) {
    const region = p2Regions[record.id]
    return [
      h(
        'div',
        { className: 'evidence-signs' },
        h('div', null, 'Signed imaging', h('strong', { textContent: signed(record.imaging, 3) })),
        h('div', null, 'Signed motor laterality', h('strong', { textContent: signed(record.baseline, 3) }))
      ),
      h('img', {
        className: 'evidence-anatomy',
        src: '../assets/images/reference_putamen.png',
        width: 1116,
        height: 540,
        alt: 'Neutral left and right putamen reference-atlas outlines supporting bilateral comparison'
      }),
      h(
        'table',
        { className: 'evidence-bilateral' },
        h('caption', { className: 'sr-only', textContent: 'Actual bilateral measurements' }),
        h(
          'thead',
          null,
          h('tr', null, h('th', { textContent: 'Measured at cutoff' }), h('th', { textContent: 'Patient left' }), h('th', { textContent: 'Patient right' }))
        ),
        h(
          'tbody',
          null,
          h('tr', null, h('th', { scope: 'row', textContent: 'Putamen SBR' }), h('td', { textContent: fmt(record.leftSbr) }), h('td', { textContent: fmt(record.rightSbr) })),
          h('tr', null, h('th', { scope: 'row', textContent: 'Paired motor sum' }), h('td', { textContent: fmt(record.leftMotor, 0) }), h('td', { textContent: fmt(record.rightMotor, 0) }))
        )
      ),
      region
        ? h(
            'div',
            { className: 'evidence-caudate-context' },
            h('strong', { textContent: 'Secondary caudate SBR context: ' }),
            h('span', { textContent: region.caudate + ' (putamen remains the prespecified primary predictor).' })
          )
        : null,
      h('p', {
        className: 'evidence-footnote',
        textContent:
          'Reference geometry orientates left and right regions alongside analyzed SBR tables and 11-domain paired motor sums.'
      })
    ]
  }

  function p1Nodes(records, stage) {
    const explanation =
      stage === 0
        ? 'Comparable baseline motor totals conceal distinct biological evidence: P1-A carries contemporaneous DaT-SPECT (right putamen 0.71 vs left 0.96) and lower MoCA (19), whereas P1-B lacks DaT-SPECT and relies on concurrent NfL alongside a 14-month-old GCase assay and documented active LEDD (1,300 mg/day).'
        : stage === 1
          ? 'Adding full dated source history shifts point predictions from 4.4 to 7.3 pts/yr for P1-A and from 1.8 to 2.5 pts/yr for P1-B, while evidence coordinates improve domain readability without adding incremental accuracy beyond raw dated records.'
          : 'Observed follow-up reached +16.0 pts/yr (total 22 at +9 months) for P1-A and +8.0 pts/yr (total 19 at +12 months) for P1-B. Every linear point model underestimated progression while the cohort-level multimodal increment remained modest (delta R^2 = +0.015) and stopped at calendar and transport gates.'

    return [
      h(
        'div',
        { className: 'evidence-pair' },
        records.map(r =>
          h(
            'article',
            { className: 'evidence-record' },
            header(r, 'paper1'),
            stage === 0 ? [sourceTable(r), provenanceStrip(r.id), axes(r)] : null,
            trace(r, 'paper1', stage),
            stage > 0 ? forecasts(r, 'paper1', stage) : null
          )
        )
      ),
      h('div', { className: 'evidence-explanation' }, h('p', { textContent: explanation })),
      h(
        'aside',
        { className: 'evidence-verdict', 'aria-label': 'Research validity of these forecasts' },
        h('h3', { textContent: 'Measured support remains bounded by cohort-level validity verdicts' }),
        h(
          'dl',
          null,
          h('div', null, h('dt', { textContent: 'Selective uncertainty' }), h('dd', { textContent: 'ABSTAIN' })),
          h('div', null, h('dt', { textContent: 'Later-calendar added value' }), h('dd', { textContent: 'Not established' })),
          h('div', null, h('dt', { textContent: 'External transport' }), h('dd', { textContent: 'Failed promotion' }))
        ),
        h(
          'p',
          null,
          'These are cohort-level tests of the forecasting method; they are not diagnoses or individualized pass/fail clinical verdicts for P1-A and P1-B. ',
          h('a', { href: '#gate-summary', textContent: 'All seven validity gates' }),
          '.'
        )
      )
    ]
  }

  function p2Nodes(record, stage) {
    const gridChildren =
      stage === 0
        ? [
            h('div', null, bilateral(record)),
            h(
              'div',
              null,
              h('h3', { textContent: 'Source evidence at the cutoff' }),
              sourceTable(record),
              h('p', {
                className: 'evidence-footnote',
                textContent: 'SAA, MoCA and CSF annotate biological context; they are not inputs to these focused forecasts.'
              })
            )
          ]
        : [
            h(
              'div',
              null,
              trace(record, 'paper2', stage),
              h('p', {
                className: 'evidence-footnote',
                textContent: 'Target endpoint is bounded continuous signed motor laterality [-1, +1] rather than total MDS-UPDRS III change.'
              })
            ),
            h('div', null, forecasts(record, 'paper2', stage))
          ]

    const expText =
      stage === 2
        ? futureNotes[record.id]
        : stage === 1
          ? 'All forecasts come from participant-held-out folds. Retaining signed putamen asymmetry refines continuous side-balance expectations over clinical history without predicting global worsening.'
          : 'Keeping imaging sign separates mirror-image orientations, weak directional scans and genuine imaging-clinical disagreement without forcing discordant cases into one subtype.'

    return h(
      'article',
      { className: 'evidence-record' },
      header(record, 'paper2'),
      h('p', { className: 'evidence-record-note', textContent: caseNotes[record.id] }),
      h('div', { className: 'evidence-detail-grid' }, gridChildren),
      stage === 0 ? trace(record, 'paper2', stage) : null,
      h('div', { className: 'evidence-explanation' }, h('p', { textContent: expText }))
    )
  }

  function drawHistory(holder, record, paper, stage) {
    const rectW = holder.getBoundingClientRect ? holder.getBoundingClientRect().width : 0
    const width = Math.max(300, Math.floor(rectW || 420))
    const height = 240
    const left = 46
    const right = width - 18
    const top = 24
    const bottom = 192
    const x = value => left + ((value + 24) / 40) * (right - left)
    const max = paper === 'paper1' ? 30 : 1
    const min = paper === 'paper1' ? 0 : -1
    const y = value => bottom - ((value - min) / (max - min)) * (bottom - top)

    const described = record.history.map(p => 'month ' + p.month + ': ' + p.value).join('; ')
    const svg = svgEl('svg', {
      viewBox: '0 0 ' + width + ' ' + height,
      role: 'img',
      'aria-label':
        'Measured history for ' +
        record.id +
        '. ' +
        described +
        (stage === 2
          ? '; follow-up at month ' + record.gap + ': ' + (paper === 'paper1' ? record.futureMotor : record.observed)
          : '. Future hidden.')
    })

    svg.append(svgEl('rect', { x: x(0), y: top, width: right - x(0), height: bottom - top, class: 'svg-future-band' }))
    const yticks = paper === 'paper1' ? [0, 10, 20, 30] : [-1, 0, 1]
    yticks.forEach(t => {
      svg.append(svgEl('line', { x1: left, x2: right, y1: y(t), y2: y(t), class: t === 0 && paper === 'paper2' ? 'svg-zero-axis' : 'svg-grid-line' }))
      svg.append(svgEl('text', { x: left - 10, y: y(t) + 4, 'text-anchor': 'end', class: 'svg-axis-label' }, String(t)))
    })
    ;[-24, -12, 0, 12].forEach(t =>
      svg.append(svgEl('text', { x: x(t), y: bottom + 22, 'text-anchor': 'middle', class: 'svg-axis-label' }, t > 0 ? '+' + t : String(t)))
    )
    svg.append(svgEl('text', { x: left, y: 14, class: 'svg-axis-title' }, paper === 'paper1' ? 'MDS-UPDRS III total' : 'Signed motor laterality'))
    svg.append(svgEl('text', { x: (left + right) / 2, y: height - 4, 'text-anchor': 'middle', class: 'svg-axis-label' }, 'Months from cutoff'))
    svg.append(svgEl('line', { x1: x(0), x2: x(0), y1: top, y2: bottom, class: 'svg-cutoff-line' }))

    if (record.history.length > 1) {
      svg.append(
        svgEl('polyline', {
          points: record.history.map(p => x(p.month).toFixed(1) + ',' + y(p.value).toFixed(1)).join(' '),
          fill: 'none',
          class: 'svg-history-line'
        })
      )
    }

    record.history.forEach(p => {
      const isCutoff = p.month === 0
      if (isCutoff) {
        svg.append(svgEl('circle', { cx: x(p.month).toFixed(1), cy: y(p.value).toFixed(1), r: 8, class: 'svg-cutoff-pulse' }))
      }
      svg.append(svgEl('circle', { cx: x(p.month).toFixed(1), cy: y(p.value).toFixed(1), r: isCutoff ? 4.8 : 3.8, class: isCutoff ? 'svg-cutoff-dot' : 'svg-history-dot' }))
    })

    if (stage === 2) {
      const value = paper === 'paper1' ? record.futureMotor : record.observed
      const last = record.history[record.history.length - 1]
      svg.append(
        svgEl('line', {
          x1: x(last.month).toFixed(1),
          y1: y(last.value).toFixed(1),
          x2: x(record.gap).toFixed(1),
          y2: y(value).toFixed(1),
          class: 'svg-future-connector'
        })
      )
      svg.append(svgEl('circle', { cx: x(record.gap).toFixed(1), cy: y(value).toFixed(1), r: 5.4, class: 'svg-observed-dot' }))
      svg.append(
        svgEl(
          'text',
          { x: (x(record.gap) - 8).toFixed(1), y: Math.max(top + 12, y(value) - 11).toFixed(1), 'text-anchor': 'end', class: 'svg-observed-label' },
          fmt(value, paper === 'paper1' ? 0 : 2)
        )
      )
    } else {
      svg.append(svgEl('text', { x: x(0) + 10, y: top + 18, class: 'svg-hidden-label' }, 'Future hidden'))
    }

    holder.replaceChildren(svg)
  }

  document.querySelectorAll('[data-patient-explorer]').forEach(root => {
    const paper = root.dataset.patientExplorer
    const records = data[paper]
    let stage = 0
    let selected = 0
    let timer = null

    const caseTabsBar =
      paper === 'paper2'
        ? h(
            'div',
            { className: 'evidence-cases', role: 'tablist', 'aria-label': 'Patient record' },
            records.map((r, i) =>
              h('button', {
                className: 'evidence-tab',
                type: 'button',
                role: 'tab',
                id: 'record-' + r.id,
                'aria-controls': 'patient-record-panel',
                'data-record': String(i),
                'aria-selected': String(i === 0),
                tabindex: i === 0 ? '0' : '-1',
                textContent: caseLabels[i]
              })
            )
          )
        : null

    const playImg = h('img', { src: '../assets/icons/play.svg', alt: '' })
    const play = h(
      'button',
      {
        className: 'evidence-icon',
        type: 'button',
        'data-replay': '',
        'aria-label': 'Replay evidence sequence',
        title: 'Replay evidence sequence',
        'aria-pressed': 'false'
      },
      playImg
    )
    const reset = h(
      'button',
      {
        className: 'evidence-icon',
        type: 'button',
        'data-reset': '',
        'aria-label': 'Reset to measured state',
        title: 'Reset to measured state'
      },
      h('img', { src: '../assets/icons/rotate-ccw.svg', alt: '' })
    )

    const controls = h(
      'div',
      { className: 'evidence-controls' },
      h(
        'div',
        { className: 'evidence-stages', role: 'tablist', 'aria-label': 'Evidence stage' },
        labels.map((l, i) =>
          h('button', {
            className: 'evidence-tab',
            type: 'button',
            role: 'tab',
            id: 'stage-' + i,
            'aria-controls': 'evidence-stage-panel',
            'data-stage-index': String(i),
            'aria-selected': String(i === 0),
            tabindex: i === 0 ? '0' : '-1',
            textContent: l
          })
        )
      ),
      h('div', { className: 'evidence-icon-tools' }, play, reset)
    )

    const statusLine = h('p', { className: 'evidence-stage-summary', role: 'status', 'aria-live': 'polite' })
    const stagePanel = h('div', { id: 'evidence-stage-panel', role: 'tabpanel', 'aria-labelledby': 'stage-0', tabindex: '0' })
    const recordWrap =
      paper === 'paper2' ? h('div', { id: 'patient-record-panel', role: 'tabpanel', 'aria-labelledby': 'record-A' }, stagePanel) : stagePanel

    root.replaceChildren(...[caseTabsBar, controls, statusLine, recordWrap].filter(Boolean))

    function stop() {
      clearTimeout(timer)
      timer = null
      play.setAttribute('aria-pressed', 'false')
      play.setAttribute('aria-label', 'Replay evidence sequence')
      play.title = 'Replay evidence sequence'
      playImg.src = '../assets/icons/play.svg'
    }

    function charts() {
      stagePanel.querySelectorAll('[data-history]').forEach(figure => {
        const record = records.find(r => r.id === figure.dataset.history)
        if (record) drawHistory(figure.querySelector('.evidence-plot'), record, paper, stage)
      })
    }

    function render() {
      root.querySelectorAll('[data-stage-index]').forEach((button, i) => {
        button.setAttribute('aria-selected', String(stage === i))
        button.tabIndex = stage === i ? 0 : -1
      })
      root.querySelectorAll('[data-record]').forEach((button, i) => {
        button.setAttribute('aria-selected', String(selected === i))
        button.tabIndex = selected === i ? 0 : -1
      })
      stagePanel.setAttribute('aria-labelledby', 'stage-' + stage)
      if (paper === 'paper2') recordWrap.setAttribute('aria-labelledby', 'record-' + records[selected].id)

      statusLine.textContent = [
        'At the cutoff: only measurements already available. No future examination is shown.',
        'Predictions made without this participant in training. Follow-up remains hidden.',
        'Retrospective evaluation: the later examination is now visible. It was not a model input.'
      ][stage]

      if (paper === 'paper1') stagePanel.replaceChildren(...p1Nodes(records, stage))
      else stagePanel.replaceChildren(p2Nodes(records[selected], stage))

      charts()
    }

    function wireTabs(selector, choose) {
      const tabButtons = Array.from(root.querySelectorAll(selector))
      tabButtons.forEach((button, i) => {
        button.addEventListener('click', () => {
          stop()
          choose(i)
          render()
        })
        button.addEventListener('keydown', event => {
          let next
          if (event.key === 'ArrowRight') next = (i + 1) % tabButtons.length
          if (event.key === 'ArrowLeft') next = (i - 1 + tabButtons.length) % tabButtons.length
          if (event.key === 'Home') next = 0
          if (event.key === 'End') next = tabButtons.length - 1
          if (next === undefined) return
          event.preventDefault()
          tabButtons[next].focus()
          tabButtons[next].click()
        })
      })
    }

    wireTabs('[data-stage-index]', i => {
      stage = i
    })
    wireTabs('[data-record]', i => {
      selected = i
      stage = 0
    })

    reset.addEventListener('click', () => {
      stop()
      stage = 0
      render()
    })

    play.addEventListener('click', () => {
      if (timer !== null) {
        stop()
        return
      }
      if (stage === 2) stage = 0
      render()
      play.setAttribute('aria-pressed', 'true')
      play.setAttribute('aria-label', 'Pause evidence sequence')
      play.title = 'Pause evidence sequence'
      playImg.src = '../assets/icons/pause.svg'
      const delay = document.documentElement.dataset.motion === 'reduced' ? 1800 : 3400
      const advance = () => {
        stage += 1
        render()
        if (stage === 2) stop()
        else timer = setTimeout(advance, delay)
      }
      timer = setTimeout(advance, delay)
    })

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stop()
    })
    window.addEventListener('pagehide', stop)
    if (typeof ResizeObserver === 'function') new ResizeObserver(charts).observe(root)
    render()
  })
})()
