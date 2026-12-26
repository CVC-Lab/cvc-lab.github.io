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

  const fmt = (value, digits = 2) => (value === null ? 'Unmeasured' : Number(value).toFixed(digits))
  const signed = (value, digits = 2) => (value > 0 ? '+' : '') + fmt(value, digits)
  const age = value =>
    value === null ? '' : value === 0 ? 'Same month' : value + (value === 1 ? ' month earlier' : ' months earlier')

  const labels = ['1. Baseline clinic visit', '2. Held-out model forecasts', '3. Actual follow-up exam']
  const caseLabels = ['Case A · Right-body match', 'Case B · Left-body mirror', 'Case C · Balanced scan', 'Case D · Scan-exam conflict']

  const caseNotes = {
    A: 'Left putamen binding is lower than right (0.62 vs 1.07), while bedside motor symptoms sit slightly heavier on the right side of the body (11 vs 9). Brain scan and physical exam point in the same crossed anatomical direction.',
    B: 'The mirror twin of Case A: right putamen binding is lower than left (0.56 vs 1.26), and bedside motor burden is heavier on the left limbs (6 vs 2). Keeping the algebraic sign keeps these two opposite phenotypes clearly apart.',
    C: 'Left and right putamen binding look almost identical (0.58 vs 0.57), yet the physical exam shows pronounced right-limb symptoms (11 vs 1). Caudate binding (1.19 vs 1.73) is shown alongside as secondary regional context.',
    D: 'Left putamen binding is deeply depleted (0.15 vs 0.76), which normally points toward right-limb symptoms, yet the baseline exam scores slightly higher on the left limbs (12 vs 9). Keeping both signed coordinates leaves this disagreement transparent.'
  }

  const futureNotes = {
    A: 'Twelve months later, this participant\'s left and right limb scores balanced out to 0.000. Adding signed imaging had nudged the forecast to +0.249 (versus +0.106 clinical-only), reminding us that clear baseline concordance does not guarantee a closer one-year point forecast for every individual.',
    B: 'One year later, limb balance remained on the left at -0.500. Including signed putamen asymmetry shifted the held-out forecast from -0.322 (clinical-only) to -0.472, landing very close to the realized exam.',
    C: 'At the 12-month visit, paired limb burden balanced out to 0.000. Signed imaging tempered the clinical forecast modestly (+0.647 down to +0.538), while the separate 90% quantile band spanned the entire [-1.000, +1.000] scale to reflect wide individual uncertainty.',
    D: 'Over the following year, clinical limb dominance shifted across zero to +0.143, aligning with the side suggested by baseline left-putamen depletion. Signed imaging anticipated that positive sign (+0.333), whereas the unsigned magnitude model happened to land closer in absolute distance (+0.006).'
  }

  const p1Provenance = {
    'P1-A': [
      { label: 'Paired limb sum (left / right)', value: '4 / 0 (laterality -1.00)' },
      { label: 'Putamen SBR (left / right)', value: '0.96 / 0.71 (asymmetry -0.150)' },
      { label: 'Medication state at visit', value: 'Unrecorded ON/OFF state (1 exam)' }
    ],
    'P1-B': [
      { label: 'Paired limb sum (left / right)', value: 'OFF 0 / 8 · ON 1 / 7' },
      { label: 'Putamen SBR (left / right)', value: 'Unmeasured before cutoff' },
      { label: 'Same-month exam summary', value: 'Median across OFF and ON exams' }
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

  function humanSourceName(name) {
    if (name === 'CSF alpha-synuclein / NfL') return 'Fluid assays (CSF α-syn / blood NfL)'
    return name
  }

  function humanForecastName(name) {
    if (name === '+ Observation process') return '+ Visit timing flags'
    if (name === 'Full source-time history') return 'Full dated history'
    if (name === 'Hard evidence state') return 'Single worst-domain label'
    if (name === 'Continuous evidence state') return 'Continuous domain profiles'
    return name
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
            h('th', { scope: 'row', textContent: humanSourceName(s.name) }),
            h(
              'td',
              null,
              h('strong', { textContent: s.value === null ? 'Unmeasured' : String(s.value) }),
              h('small', { textContent: [age(s.age), s.role].filter(Boolean).join(' · ') })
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
          ? h('span', { className: 'evidence-missing', textContent: 'Unmeasured' })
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
      h('h3', { textContent: 'Domain rank & measurement freshness' }),
      h(
        'div',
        { className: 'evidence-axis-head' },
        h('span', { textContent: 'Biological domain' }),
        h('span', { textContent: 'Training-fold rank (-1 to +1)' }),
        h('span', { textContent: 'Freshness' })
      ),
      axisRows,
      h('p', {
        className: 'evidence-footnote',
        textContent:
          'Each domain rank places this visit relative to training-fold participants only. Freshness reflects how complete and recent the underlying measurements are under a 24-month half-life.'
      })
    )
  }

  function header(record, paper) {
    return [
      h(
        'div',
        { className: 'evidence-record-title' },
        h('h3', { textContent: paper === 'paper1' ? record.id : 'Case ' + record.id }),
        h('span', { className: 'evidence-motor' }, 'UPDRS-III total ', h('strong', { textContent: fmt(record.motor, 0) }))
      ),
      paper === 'paper1'
        ? h('p', {
            className: 'evidence-record-note',
            textContent:
              'Pre-cutoff pace ' + signed(record.slope, 1) + ' pts/yr across ' + record.visits + ' visits spanning ' + record.span + ' months'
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
        textContent: paper === 'paper1' ? 'Longitudinal UPDRS-III motor trajectory' : 'Longitudinal left-right limb balance'
      }),
      h('div', { className: 'evidence-plot' }),
      h('figcaption', {
        textContent:
          stage === 0
            ? 'Month 0 marks the baseline cutoff; only past visits to the left of the vertical line are visible to the model.'
            : stage === 1
              ? 'Dashed projection shows the out-of-fold model forecast made before revealing the actual follow-up visit.'
              : 'Solid follow-up marker now reveals the actual clinic exam alongside the earlier held-out forecast.'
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
        h('th', { scope: 'row', textContent: humanForecastName(m.name) + (m.separate ? '*' : '') }),
        h('td', null, makeTrackSvg(pct(m.value), refFrac, i === 3)),
        h('td', { textContent: signed(m.value, digits) })
      )
    )

    const futureBox =
      stage === 2
        ? h(
            'div',
            { className: 'evidence-future', 'data-observed': '' },
            'Actual exam at +' + record.gap + ' months: ',
            h('strong', { textContent: signed(record.observed, digits) }),
            paper === 'paper1'
              ? [' pts/yr annualized change', h('br'), 'UPDRS-III motor total moved from ' + fmt(record.motor, 0) + ' to ' + fmt(record.futureMotor, 0)]
              : ' signed laterality units'
          )
        : null

    return [
      h(
        'table',
        { className: 'evidence-forecast' },
        h('caption', {
          textContent: 'Out-of-fold forecasts for ' + (paper === 'paper1' ? 'annualized UPDRS-III change (points/year)' : 'follow-up signed limb laterality')
        }),
        h('tbody', null, rows)
      ),
      paper === 'paper1'
        ? h('p', {
            className: 'evidence-footnote',
            textContent: '*Evaluated as an interpretive summary check alongside our three primary nested ridge blocks.'
          })
        : null,
      h(
        'div',
        { className: 'evidence-uq' },
        h('b', { textContent: record.uq.name + ': ' + signed(record.uq.center, digits) }),
        h('br'),
        '90% prediction band [' + signed(record.uq.low, digits) + ', ' + signed(record.uq.high, digits) + ']',
        h('p', {
          className: 'evidence-footnote',
          textContent: 'Calibrated on a separate participant split to guarantee 90% coverage independently of the linear ridge point estimates above.'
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
        h('div', null, 'Signed putamen A', h('strong', { textContent: signed(record.imaging, 3) })),
        h('div', null, 'Baseline limb laterality', h('strong', { textContent: signed(record.baseline, 3) }))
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
          h('tr', null, h('th', { textContent: 'Recorded at cutoff' }), h('th', { textContent: 'Patient left' }), h('th', { textContent: 'Patient right' }))
        ),
        h(
          'tbody',
          null,
          h('tr', null, h('th', { scope: 'row', textContent: 'Putamen SBR' }), h('td', { textContent: fmt(record.leftSbr) }), h('td', { textContent: fmt(record.rightSbr) })),
          h('tr', null, h('th', { scope: 'row', textContent: '11-item limb sum' }), h('td', { textContent: fmt(record.leftMotor, 0) }), h('td', { textContent: fmt(record.rightMotor, 0) }))
        )
      ),
      region
        ? h(
            'div',
            { className: 'evidence-caudate-context' },
            h('strong', { textContent: 'Caudate SBR context: ' }),
            h('span', { textContent: region.caudate + ' (putamen SBR serves as our prespecified primary striatal predictor).' })
          )
        : null,
      h('p', {
        className: 'evidence-footnote',
        textContent:
          'Reference-atlas outlines orient patient left and patient right so striatal binding and paired limb sums can be compared directly.'
      })
    ]
  }

  function p1Nodes(records, stage) {
    const explanation =
      stage === 0
        ? 'Look at how two people arrive at the clinic with almost identical UPDRS-III motor totals (10 and 11) yet completely different supporting records. P1-A brings a same-month DaT-SPECT scan (right putamen 0.71 < left 0.96, matching left-limb signs) and MoCA 19/30. P1-B has no pre-cutoff DaT-SPECT scan at all, while bringing serum NfL, a 14-month-old GCase assay and an active levodopa log of 1,300 mg/day.'
        : stage === 1
          ? 'Conditioning on dated multimodal history shifts the held-out annualized forecast from +4.4 to +7.3 points/year for P1-A and from +1.8 to +2.5 points/year for P1-B. Notice how wide the 90% conformal bands remain (~48 points/year) so whole trajectories stay covered.'
          : 'When we unblind the follow-up exams, P1-A actually rose at +16.0 points/year (reaching motor total 22 at +9 months) and P1-B rose at +8.0 points/year (reaching 19 at +12 months). Both progressed faster than any linear point forecast expected, illustrating in miniature why small internal variance gains (ΔR² = +0.015) require humble clinical framing.'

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
        { className: 'evidence-verdict', 'aria-label': 'Cohort-wide validation verdicts' },
        h('h3', { textContent: 'How our seven cohort-wide validation gates contextualize these forecasts' }),
        h(
          'dl',
          null,
          h('div', null, h('dt', { textContent: 'Selective error triage' }), h('dd', { textContent: 'ABSTAIN' })),
          h('div', null, h('dt', { textContent: 'Post-2020 calendar stability' }), h('dd', { textContent: 'Unconfirmed' })),
          h('div', null, h('dt', { textContent: 'External PDBP transfer' }), h('dd', { textContent: 'Failed clinical & scan overlap' }))
        ),
        h(
          'p',
          null,
          'These gate verdicts evaluate the forecasting pipeline across the entire cohort rather than grading individual patients. ',
          h('a', { href: '#gate-summary', textContent: 'Explore all seven validation gates below' }),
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
              h('h3', { textContent: 'Dated baseline measurements' }),
              sourceTable(record),
              h('p', {
                className: 'evidence-footnote',
                textContent: 'SAA, MoCA and CSF values provide biological context; they were not inputs to these focused forecasts.'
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
                textContent: 'The endpoint here is signed limb laterality L on [-1, +1], which tracks left-versus-right motor balance rather than overall disease progression.'
              })
            ),
            h('div', null, forecasts(record, 'paper2', stage))
          ]

    const expText =
      stage === 2
        ? futureNotes[record.id]
        : stage === 1
          ? 'Every forecast shown here was generated out-of-fold before revealing this participant\'s follow-up visit. The dashed projection shows the signed-imaging forecast alongside the clinical-only and non-directional models in the table.'
          : 'Preserving both the imaging sign and the physical-exam sign lets clinicians and researchers distinguish mirror-image phenotypes (Cases A and B), symmetric scans (Case C) and genuine scan-exam disagreement (Case D) at a glance.'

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
    const width = Math.max(310, Math.floor(rectW || 430))
    const height = 248
    const left = 46
    const right = width - 18
    const top = 26
    const bottom = 196
    const x = value => left + ((value + 24) / 41) * (right - left)
    const max = paper === 'paper1' ? 30 : 1
    const min = paper === 'paper1' ? 0 : -1
    const clampY = val => Math.max(min, Math.min(max, val))
    const y = value => bottom - ((clampY(value) - min) / (max - min)) * (bottom - top)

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
      svg.append(svgEl('text', { x: x(t), y: bottom + 22, 'text-anchor': 'middle', class: 'svg-axis-label' }, t > 0 ? '+' + t + 'm' : t === 0 ? '0m' : t + 'm'))
    )
    svg.append(svgEl('text', { x: left, y: 15, class: 'svg-axis-title' }, paper === 'paper1' ? 'UPDRS-III motor total' : 'Signed limb laterality L'))
    svg.append(svgEl('text', { x: (left + right) / 2, y: height - 4, 'text-anchor': 'middle', class: 'svg-axis-label' }, 'Months relative to baseline cutoff'))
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

    const last = record.history[record.history.length - 1]
    record.history.forEach(p => {
      const isCutoff = p.month === 0
      if (isCutoff) {
        svg.append(svgEl('circle', { cx: x(p.month).toFixed(1), cy: y(p.value).toFixed(1), r: 8, class: 'svg-cutoff-pulse' }))
      }
      svg.append(svgEl('circle', { cx: x(p.month).toFixed(1), cy: y(p.value).toFixed(1), r: isCutoff ? 4.8 : 3.8, class: isCutoff ? 'svg-cutoff-dot' : 'svg-history-dot' }))
    })

    // Pinned cutoff badge locked onto the Month 0 baseline dot
    const cutX = x(0)
    const cutY = y(last.value)
    const cutBadgeY = cutY < top + 34 ? cutY + 24 : cutY - 18
    svg.append(
      svgEl('line', { x1: cutX.toFixed(1), y1: cutY.toFixed(1), x2: (cutX - 10).toFixed(1), y2: cutBadgeY.toFixed(1), class: 'svg-callout-leader is-teal' }),
      svgEl('rect', { x: (cutX - 66).toFixed(1), y: (cutBadgeY - 9).toFixed(1), width: '62', height: '17', rx: '4', class: 'svg-callout-pill is-teal' }),
      svgEl('text', { x: (cutX - 35).toFixed(1), y: (cutBadgeY + 3).toFixed(1), 'text-anchor': 'middle', class: 'svg-callout-text' }, 'Cutoff ' + fmt(last.value, paper === 'paper1' ? 0 : 2))
    )

    // Compute held-out primary forecast value on the plotted y-scale
    const primaryRateOrVal = record.forecasts && record.forecasts[3] ? record.forecasts[3].value : null
    const predPlotVal = primaryRateOrVal === null
      ? null
      : paper === 'paper1'
        ? record.motor + primaryRateOrVal * (record.gap / 12)
        : primaryRateOrVal

    if (stage >= 1 && predPlotVal !== null) {
      const px = x(record.gap)
      const py = y(predPlotVal)
      svg.append(
        svgEl('line', {
          x1: x(last.month).toFixed(1),
          y1: y(last.value).toFixed(1),
          x2: px.toFixed(1),
          y2: py.toFixed(1),
          class: 'svg-flow-dashed'
        }),
        svgEl('circle', { cx: px.toFixed(1), cy: py.toFixed(1), r: '4.4', class: 'svg-dot-clin' })
      )

      if (stage === 1) {
        const pillY = Math.max(top + 14, Math.min(bottom - 14, py < top + 30 ? py + 22 : py - 18))
        const pillX = Math.min(right - 46, Math.max(cutX + 48, px - 18))
        svg.append(
          svgEl('line', { x1: px.toFixed(1), y1: py.toFixed(1), x2: pillX.toFixed(1), y2: pillY.toFixed(1), class: 'svg-callout-leader' }),
          svgEl('rect', { x: (pillX - 46).toFixed(1), y: (pillY - 9).toFixed(1), width: '92', height: '18', rx: '4', class: 'svg-callout-pill' }),
          svgEl('text', { x: pillX.toFixed(1), y: (pillY + 3.5).toFixed(1), 'text-anchor': 'middle', class: 'svg-callout-text' }, 'Forecast ' + fmt(predPlotVal, paper === 'paper1' ? 1 : 2))
        )
      }
    }

    if (stage === 2) {
      const obsVal = paper === 'paper1' ? record.futureMotor : record.observed
      const ox = x(record.gap)
      const oy = y(obsVal)
      svg.append(
        svgEl('line', {
          x1: x(last.month).toFixed(1),
          y1: y(last.value).toFixed(1),
          x2: ox.toFixed(1),
          y2: oy.toFixed(1),
          class: 'svg-future-connector'
        }),
        svgEl('circle', { cx: ox.toFixed(1), cy: oy.toFixed(1), r: '5.5', class: 'svg-observed-dot' })
      )

      // Pinned non-overlapping callouts for BOTH actual exam and earlier forecast!
      const py = predPlotVal !== null ? y(predPlotVal) : oy + 30
      const actualAbove = oy <= py
      let obsPillY = actualAbove ? oy - 18 : oy + 20
      let predPillY = actualAbove ? py + 20 : py - 18
      obsPillY = Math.max(top + 12, Math.min(bottom - 12, obsPillY))
      predPillY = Math.max(top + 12, Math.min(bottom - 12, predPillY))
      if (Math.abs(obsPillY - predPillY) < 20) {
        if (obsPillY <= predPillY) {
          obsPillY = Math.max(top + 11, obsPillY - 10)
          predPillY = Math.min(bottom - 11, obsPillY + 21)
        } else {
          predPillY = Math.max(top + 11, predPillY - 10)
          obsPillY = Math.min(bottom - 11, predPillY + 21)
        }
      }
      const pillCenter = Math.min(right - 44, Math.max(cutX + 46, ox - 20))
      svg.append(
        svgEl('line', { x1: ox.toFixed(1), y1: oy.toFixed(1), x2: pillCenter.toFixed(1), y2: obsPillY.toFixed(1), class: 'svg-callout-leader is-brick' }),
        svgEl('rect', { x: (pillCenter - 44).toFixed(1), y: (obsPillY - 9).toFixed(1), width: '88', height: '18', rx: '4', class: 'svg-callout-pill is-brick' }),
        svgEl('text', { x: pillCenter.toFixed(1), y: (obsPillY + 3.5).toFixed(1), 'text-anchor': 'middle', class: 'svg-callout-text' }, 'Actual ' + fmt(obsVal, paper === 'paper1' ? 0 : 2))
      )
      if (predPlotVal !== null) {
        svg.append(
          svgEl('line', { x1: ox.toFixed(1), y1: py.toFixed(1), x2: pillCenter.toFixed(1), y2: predPillY.toFixed(1), class: 'svg-callout-leader' }),
          svgEl('rect', { x: (pillCenter - 44).toFixed(1), y: (predPillY - 9).toFixed(1), width: '88', height: '18', rx: '4', class: 'svg-callout-pill' }),
          svgEl('text', { x: pillCenter.toFixed(1), y: (predPillY + 3.5).toFixed(1), 'text-anchor': 'middle', class: 'svg-callout-text' }, 'Forecast ' + fmt(predPlotVal, paper === 'paper1' ? 1 : 2))
        )
      }
    } else if (stage === 0) {
      svg.append(svgEl('text', { x: x(0) + 10, y: top + 18, class: 'svg-hidden-label' }, 'Follow-up locked'))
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
        'aria-label': 'Replay 3-step visit sequence',
        title: 'Replay 3-step visit sequence',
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
        'aria-label': 'Return to baseline visit',
        title: 'Return to baseline visit'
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
      play.setAttribute('aria-label', 'Replay 3-step visit sequence')
      play.title = 'Replay 3-step visit sequence'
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
        'Step 1 (Baseline visit): only exams, scans and fluid tests dated at or before Month 0 are visible; future visits stay locked away.',
        'Step 2 (Held-out forecasts): out-of-fold models project forward without ever having trained on this participant.',
        'Step 3 (Actual follow-up): we unblind the real follow-up examination so you can compare it directly against each forecast.'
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
      play.setAttribute('aria-label', 'Pause visit sequence')
      play.title = 'Pause visit sequence'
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
