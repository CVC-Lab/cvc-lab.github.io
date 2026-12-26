#!/usr/bin/env node
'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const { JSDOM } = require('jsdom')

const ROOT = path.resolve(__dirname, '../static/projects/pd-research-companion')

function flushFrames(queue, win, maxSteps = 200) {
  let steps = 0
  while (queue.length > 0 && steps < maxSteps) {
    const batch = queue.splice(0, queue.length)
    win.__mockNow = (win.__mockNow || 1000000) + 100
    steps += 1
    batch.forEach(cb => cb(win.__mockNow))
  }
}

function loadPage(relHtmlPath) {
  const htmlPath = path.join(ROOT, relHtmlPath)
  const pageDir = path.dirname(htmlPath)
  const html = fs.readFileSync(htmlPath, 'utf8')
  const dom = new JSDOM(html, {
    url: 'http://127.0.0.1:8080/projects/pd-research-companion/' + relHtmlPath,
    runScripts: 'outside-only'
  })

  const errors = []
  const rafQueue = []
  const win = dom.window
  const doc = win.document
  win.__mockNow = 1000000
  win.Date.now = () => win.__mockNow

  win.addEventListener('error', ev => {
    errors.push(ev.error || ev.message || String(ev))
  })
  const origConsoleError = win.console.error.bind(win.console)
  win.console.error = (...args) => {
    errors.push(args.join(' '))
    origConsoleError(...args)
  }

  win.matchMedia = query => ({
    matches: false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {}
  })

  win.IntersectionObserver = class {
    constructor(cb) {
      this._cb = cb
    }
    observe(target) {
      this._cb([{ isIntersecting: true, target }], this)
    }
    unobserve() {}
    disconnect() {}
  }

  win.requestAnimationFrame = cb => {
    rafQueue.push(cb)
    return rafQueue.length
  }
  win.cancelAnimationFrame = () => {}

  if (win.HTMLDialogElement && !win.HTMLDialogElement.prototype.showModal) {
    win.HTMLDialogElement.prototype.showModal = function () {
      this.setAttribute('open', '')
    }
    win.HTMLDialogElement.prototype.close = function () {
      this.removeAttribute('open')
    }
  }

  const ctx = dom.getInternalVMContext()
  const scriptSrcs = Array.from(doc.querySelectorAll('script[src]')).map(s => s.getAttribute('src'))
  scriptSrcs.forEach(src => {
    const scriptFile = path.resolve(pageDir, src)
    const code = fs.readFileSync(scriptFile, 'utf8')
    vm.runInContext(code, ctx, { filename: scriptFile })
  })

  doc.dispatchEvent(new win.Event('DOMContentLoaded', { bubbles: true }))
  flushFrames(rafQueue, win)

  return { dom, win, doc, errors, rafQueue }
}

function assertCommonSecurityAndMotion(pageName, { doc, win, errors }) {
  assert.equal(errors.length, 0, `${pageName}: unexpected runtime errors: ${errors.join('; ')}`)
  const main = doc.querySelector('main')
  assert.ok(main, `${pageName}: missing <main>`)
  assert.ok(!doc.body.textContent.includes('[object '), `${pageName}: unexpected stringified DOM/array object in textContent`)
  const inlineStyled = Array.from(main.querySelectorAll('[style]'))
  assert.equal(
    inlineStyled.length,
    0,
    `${pageName}: disallowed inline style attributes generated in <main>: ${inlineStyled.map(n => n.outerHTML.slice(0, 80)).join(', ')}`
  )

  const toggle = doc.querySelector('[data-motion-toggle]')
  assert.ok(toggle, `${pageName}: missing [data-motion-toggle] button`)
  assert.equal(doc.documentElement.dataset.motion, 'auto', `${pageName}: expected initial motion=auto`)
  toggle.click()
  assert.equal(doc.documentElement.dataset.motion, 'reduced', `${pageName}: motion toggle should set reduced`)
  assert.equal(toggle.getAttribute('aria-pressed'), 'true')
  toggle.click()
  assert.equal(doc.documentElement.dataset.motion, 'auto', `${pageName}: motion toggle should restore auto`)
  assert.equal(toggle.getAttribute('aria-pressed'), 'false')
  assert.equal(errors.length, 0, `${pageName}: motion toggle triggered errors: ${errors.join('; ')}`)

  const figBtn = doc.querySelector('[data-figure-open]')
  if (figBtn) {
    figBtn.click()
    const dlg = doc.querySelector('dialog.figure-dialog')
    assert.ok(dlg && dlg.hasAttribute('open'), `${pageName}: figure dialog did not open`)
    assert.ok(dlg.querySelector('img'), `${pageName}: figure dialog missing <img>`)
    const closeBtn = dlg.querySelector('.dialog-close')
    assert.ok(closeBtn, `${pageName}: figure dialog missing close button`)
    closeBtn.click()
    assert.ok(!dlg.hasAttribute('open'), `${pageName}: figure dialog did not close`)
  }
}

function testHub() {
  const ctx = loadPage('index.html')
  const { doc } = ctx
  assertCommonSecurityAndMotion('hub', ctx)

  const arch = doc.querySelector('[data-program-architecture]')
  assert.ok(arch, 'hub: missing [data-program-architecture]')
  const svg = arch.querySelector('svg')
  assert.ok(svg && svg.querySelectorAll('path').length >= 4, 'hub: architecture SVG missing paths')

  const tabs = Array.from(arch.querySelectorAll('[data-layer]'))
  assert.equal(tabs.length, 4, 'hub: expected 4 epistemic tabs')
  tabs.forEach(tab => {
    tab.click()
    assert.equal(tab.getAttribute('aria-selected'), 'true')
    const panelTitle = arch.querySelector('#epistemic-panel strong')
    assert.ok(panelTitle && panelTitle.textContent.length > 5)
    if (tab.dataset.layer !== 'all') {
      assert.ok(arch.querySelector('.epistemic-node.is-focused'), `hub: tab ${tab.dataset.layer} did not focus nodes`)
    }
  })

  const counters = Array.from(doc.querySelectorAll('[data-count-target]'))
  assert.equal(counters.length, 3, 'hub: expected 3 animated counters')
  assert.equal(counters[0].textContent, '5,404')
  assert.equal(counters[1].textContent, '8,000')
  assert.equal(counters[2].textContent, '1,367 + 56')
  const theater = doc.querySelector('[data-multiscale-theater]')
  assert.ok(theater, 'hub: missing [data-multiscale-theater]')
  assert.equal(theater.querySelectorAll('image.svg-stage-img').length, 2, 'hub: theater should embed the 3D body and brain renders')
  const scaleTabs = Array.from(theater.querySelectorAll('[data-scale]'))
  assert.equal(scaleTabs.length, 5, 'hub: expected 5 scale tabs')
  scaleTabs.forEach(tab => {
    tab.click()
    assert.equal(tab.getAttribute('aria-selected'), 'true')
    assert.equal(theater.querySelectorAll('image.svg-stage-img').length, 2)
    assert.ok(theater.querySelector('.vis-side-panel h3').textContent.length > 10)
  })
  scaleTabs[2].click()
  assert.ok(theater.querySelectorAll('.svg-flow-pulse').length >= 2, 'hub: circuit loops should animate')
  scaleTabs[3].click()
  assert.ok(theater.querySelectorAll('.svg-info-card').length >= 5, 'hub: fluid and treatment cards should render')
  const tour = theater.querySelector('.vis-toolbar-row > .vis-btn')
  tour.click()
  assert.equal(tour.getAttribute('aria-pressed'), 'true', 'hub: tour should start')
  tour.click()
  assert.equal(tour.getAttribute('aria-pressed'), 'false', 'hub: tour should pause')
  ctx.win.close()
  console.log('PASS hub jsdom suite')
}

function testPaper1() {
  const ctx = loadPage('pd-validity-gates/index.html')
  const { doc } = ctx
  assertCommonSecurityAndMotion('paper1', ctx)

  const explorer = doc.querySelector('[data-patient-explorer="paper1"]')
  assert.ok(explorer, 'paper1: missing patient explorer')
  assert.equal(explorer.querySelectorAll('.evidence-provenance').length, 2, 'paper1: expected P1-A and P1-B provenance strips')
  assert.ok(explorer.querySelectorAll('.evidence-plot svg').length >= 2, 'paper1: missing history SVGs')
  assert.ok(explorer.querySelectorAll('.evidence-track-svg').length > 0, 'paper1: missing track SVGs')
  assert.ok(explorer.querySelectorAll('.evidence-rel-svg').length > 0, 'paper1: missing reliability SVGs')

  const stageBtns = Array.from(explorer.querySelectorAll('[data-stage-index]'))
  assert.equal(stageBtns.length, 3)
  stageBtns[2].click()
  assert.equal(explorer.querySelectorAll('[data-observed]').length, 2, 'paper1: stage 2 should reveal observed outcomes')
  assert.ok(!doc.body.textContent.includes('[object '), 'paper1: stage 2 rendered stringified object')

  const playBtn = explorer.querySelector('[data-replay]')
  const resetBtn = explorer.querySelector('[data-reset]')
  assert.ok(playBtn && resetBtn, 'paper1: missing player icon buttons')
  playBtn.click()
  assert.equal(playBtn.getAttribute('aria-pressed'), 'true', 'paper1: replay button should activate playback')
  playBtn.click()
  assert.equal(playBtn.getAttribute('aria-pressed'), 'false', 'paper1: second click should pause playback')
  resetBtn.click()
  assert.equal(explorer.querySelectorAll('[data-observed]').length, 0, 'paper1: reset should hide future outcomes')

  const gateMount = doc.querySelector('[data-gate-simulator]')
  assert.ok(gateMount, 'paper1: missing [data-gate-simulator]')
  const scenarios = Array.from(gateMount.querySelectorAll('[data-scenario]'))
  assert.equal(scenarios.length, 5, 'paper1: expected 5 gate simulator scenarios')
  scenarios.forEach(btn => {
    btn.click()
    assert.equal(btn.getAttribute('aria-selected'), 'true')
    assert.equal(gateMount.querySelectorAll('.svg-gate-node').length, 7, `paper1: ${btn.dataset.scenario} should render 7 gates`)
  })
  gateMount.querySelectorAll('.svg-gate-node')[1].dispatchEvent(new ctx.win.MouseEvent('click', { bubbles: true }))
  assert.ok(gateMount.querySelector('.vis-detail-grid strong').textContent.includes('Step 2'))
  gateMount.querySelector('.vis-btn').click()
  assert.equal(gateMount.querySelector('svg').getAttribute('data-pulse-run'), '1', 'paper1: replay should bump the pulse counter')
  assert.ok(!gateMount.querySelector('.svg-hint-text').textContent.includes('pulse #'), 'paper1: no debug counter text in the hint')

  const eraMount = doc.querySelector('[data-era-uq-explorer]')
  assert.ok(eraMount, 'paper1: missing [data-era-uq-explorer]')
  const eraTabs = Array.from(eraMount.querySelectorAll('[data-view]'))
  assert.equal(eraTabs.length, 2)
  eraTabs[1].click()
  assert.ok(eraMount.querySelectorAll('polyline').length === 2, 'paper1: UQ view should render 2 risk curves')
  assert.ok(eraMount.querySelector('.vis-detail-card strong').textContent.includes('coverage target'))
  assert.ok(eraMount.querySelector('.vis-detail-card').textContent.includes('47.82'))
  eraTabs[0].click()
  assert.ok(eraMount.querySelector('.vis-detail-card strong').textContent.includes('0.978'))
  const algo = doc.querySelector('[data-p1-algorithms]')
  assert.ok(algo, 'paper1: missing [data-p1-algorithms]')
  const algoTabs = Array.from(algo.querySelectorAll('[data-algo]'))
  assert.equal(algoTabs.length, 4)
  const range = algo.querySelector('input[type="range"]')
  assert.ok(range, 'paper1: missing age slider')
  range.value = '24'
  range.dispatchEvent(new ctx.win.Event('input', { bubbles: true }))
  assert.equal(algo.querySelector('[data-weight="coord"]').textContent, '50%')
  assert.equal(algo.querySelector('[data-weight="dat"]').textContent, '37%')
  assert.equal(algo.querySelector('[data-weight="moca"]').textContent, '14%')
  algoTabs.forEach(tab => {
    tab.click()
    assert.equal(tab.getAttribute('aria-selected'), 'true')
    assert.ok(algo.querySelector('[data-algo-view] svg'), `paper1: ${tab.dataset.algo} view should draw an SVG`)
  })

  const cascade = doc.querySelector('[data-p1-results-animator]')
  assert.ok(cascade, 'paper1: missing [data-p1-results-animator]')
  const cascadeTabs = Array.from(cascade.querySelectorAll('[data-cascade]'))
  assert.equal(cascadeTabs.length, 4)
  cascadeTabs[2].click()
  assert.ok(cascade.querySelectorAll('.svg-cascade-row.is-shown').length === 3, 'paper1: three intervals should be shown at step 3')
  cascadeTabs[3].click()
  assert.ok(cascade.querySelector('.vis-detail-card strong').textContent.includes('External cohort'))
  const play = cascade.querySelector('.vis-toolbar-row > .vis-btn')
  play.click()
  assert.equal(play.getAttribute('aria-pressed'), 'true', 'paper1: cascade should be playing')
  assert.equal(cascade.querySelectorAll('.svg-cascade-row.is-shown').length, 1, 'paper1: cascade restarts from step 1')
  play.click()
  assert.equal(play.getAttribute('aria-pressed'), 'false')
  ctx.win.close()
  console.log('PASS paper1 jsdom suite')
}

function testPaper2() {
  const ctx = loadPage('pd-signed-laterality/index.html')
  const { doc, win, rafQueue } = ctx
  assertCommonSecurityAndMotion('paper2', ctx)

  const explorer = doc.querySelector('[data-patient-explorer="paper2"]')
  assert.ok(explorer, 'paper2: missing patient explorer')
  assert.ok(explorer.querySelector('.evidence-caudate-context'), 'paper2: expected secondary caudate context block')
  const caseTabs = Array.from(explorer.querySelectorAll('[data-record]'))
  assert.equal(caseTabs.length, 4)
  caseTabs[3].click()
  assert.ok(explorer.textContent.includes('Case D'))
  assert.ok(explorer.querySelector('.evidence-caudate-context'), 'paper2: expected secondary caudate context block on Case D')
  const p2Stages = Array.from(explorer.querySelectorAll('[data-stage-index]'))
  assert.equal(p2Stages.length, 3)
  p2Stages[2].click()
  assert.equal(explorer.querySelectorAll('[data-observed]').length, 1, 'paper2: stage 2 should reveal observed follow-up')
  assert.ok(!doc.body.textContent.includes('[object '), 'paper2: unexpected stringified object after interactions')

  const pathMount = doc.querySelector('[data-pathway-explorer]')
  assert.ok(pathMount, 'paper2: missing [data-pathway-explorer]')
  const pTabs = Array.from(pathMount.querySelectorAll('[data-path-case]'))
  assert.equal(pTabs.length, 4)
  pTabs[3].click()
  assert.ok(pathMount.querySelector('.vis-side-panel').textContent.includes('DIRECTIONAL CONFLICT'))
  const cauBtn = pathMount.querySelector('.vis-btn')
  cauBtn.click()
  assert.equal(cauBtn.getAttribute('aria-pressed'), 'true')
  assert.ok(pathMount.querySelector('svg').textContent.includes('Caudate '))
  const expectedRenders = { A: ['body_R.png', 'brain_L.png'], B: ['body_L.png', 'brain_R.png'], C: ['body_R.png', 'brain_neutral.png'], D: ['body_L.png', 'brain_L.png'] }
  pTabs.forEach(tab => {
    tab.click()
    const files = Array.from(pathMount.querySelectorAll('image[data-render]')).map(n => n.getAttribute('data-render'))
    assert.deepEqual(files, expectedRenders[tab.dataset.pathCase], `paper2: wrong 3D renders for case ${tab.dataset.pathCase}`)
    assert.equal(pathMount.querySelectorAll('.svg-butterfly-row').length, 11, 'paper2: expected 11 paired examination items')
    assert.ok(pathMount.querySelector('svg').textContent.includes('PATIENT RIGHT'))
  })

  const collapseMount = doc.querySelector('[data-sign-collapse]')
  assert.ok(collapseMount, 'paper2: missing [data-sign-collapse]')
  const dsTabs = Array.from(collapseMount.querySelectorAll('[data-ds]'))
  const modeBtns = Array.from(collapseMount.querySelectorAll('[data-mode]'))
  assert.equal(dsTabs.length, 3)
  assert.equal(modeBtns.length, 3)
  assert.ok(collapseMount.querySelectorAll('svg circle').length > 20)
  modeBtns[1].click()
  flushFrames(rafQueue, win)
  assert.equal(modeBtns[1].getAttribute('aria-pressed'), 'true')
  assert.ok(collapseMount.querySelector('.vis-side-panel').textContent.includes('SIGN ERASED'))
  dsTabs[1].click()
  assert.ok(collapseMount.querySelector('.vis-side-panel').textContent.includes('S4'))

  const discMount = doc.querySelector('[data-discordance-explorer]')
  assert.ok(discMount, 'paper2: missing [data-discordance-explorer]')
  const dViews = Array.from(discMount.querySelectorAll('[data-disc-view]'))
  const cuts = Array.from(discMount.querySelectorAll('[data-cutoff]'))
  assert.equal(dViews.length, 2)
  assert.equal(cuts.length, 3)
  cuts[2].click()
  assert.ok(discMount.querySelector('.vis-detail-card strong').textContent.includes('0.05'))
  dViews[1].click()
  assert.ok(discMount.querySelector('.vis-detail-card strong').textContent.includes('0.322'))

  // Legacy case tabs also present and interactive
  const legacyTabs = Array.from(doc.querySelectorAll('[data-case-target]'))
  assert.equal(legacyTabs.length, 4)
  legacyTabs[2].click()
  assert.equal(legacyTabs[2].getAttribute('aria-selected'), 'true')

  const cycleBtn = Array.from(collapseMount.querySelectorAll('.vis-btn')).find(b => b.textContent.includes('3-Mode Cycle'))
  assert.ok(cycleBtn, 'paper2: missing the 3-mode cycle button')
  cycleBtn.click()
  assert.equal(cycleBtn.getAttribute('aria-pressed'), 'true')
  assert.equal(modeBtns[2].getAttribute('aria-pressed'), 'true', 'paper2: cycle should advance the representation')
  cycleBtn.click()
  assert.equal(cycleBtn.getAttribute('aria-pressed'), 'false')

  const lab = doc.querySelector('[data-p2-algorithms]')
  assert.ok(lab, 'paper2: missing [data-p2-algorithms]')
  const readout = key => lab.querySelector(`[data-readout="${key}"]`).textContent
  assert.equal(readout('imaging-signed'), '+0.266')
  const unsignedBefore = readout('imaging-unsigned')
  const meanBefore = readout('imaging-mean')
  lab.querySelector('[data-swap]').click()
  assert.equal(readout('imaging-signed'), '-0.266', 'paper2: swapping hemispheres should flip the signed coordinate')
  assert.equal(readout('imaging-unsigned'), unsignedBefore, 'paper2: unsigned asymmetry should not change under a swap')
  assert.equal(readout('imaging-mean'), meanBefore, 'paper2: mean binding should not change under a swap')
  assert.ok(readout('motor-signed').startsWith('-'))
  lab.querySelector('[data-preset="D"]').click()
  assert.equal(readout('imaging-signed'), '+0.670')
  assert.equal(readout('motor-signed'), '-0.143')
  const sliderL = lab.querySelector('input[type="range"]')
  sliderL.value = '1.5'
  sliderL.dispatchEvent(new ctx.win.Event('input', { bubbles: true }))
  assert.ok(readout('imaging-signed').startsWith('-'), 'paper2: a higher left value should give a negative signed coordinate')
  const labTabs = Array.from(lab.querySelectorAll('[data-algo]'))
  assert.equal(labTabs.length, 4)
  labTabs.forEach(tab => {
    tab.click()
    assert.equal(tab.getAttribute('aria-selected'), 'true')
    assert.ok(lab.querySelector('[data-algo-view] svg'), `paper2: ${tab.dataset.algo} view should draw an SVG`)
  })
  assert.ok(!doc.body.textContent.includes('[object '))
  // Verify interactive 3D Allen Brain Explorer on Paper 2
  const brain3d = doc.querySelector('[data-brain-webgl]')
  assert.ok(brain3d, 'paper2: missing [data-brain-webgl] 3D explorer')
  assert.ok(brain3d.querySelector('canvas.brain3d-canvas'), 'paper2: missing 3D WebGL canvas')
  assert.ok(brain3d.querySelectorAll('.brain3d-pin').length >= 6, 'paper2: expected clickable 3D anatomical pins')
  const dropBtn = brain3d.querySelector('[data-sign-mode="unsigned"]')
  assert.ok(dropBtn, 'paper2: missing Drop Sign toggle')
  dropBtn.click()
  assert.ok(brain3d.textContent.includes('SIGN DROPPED'), 'paper2: Drop Sign toggle should update readout')
  brain3d.querySelector('[data-sign-mode="signed"]').click()
  brain3d.querySelector('[data-brain-preset="D"]').click()
  assert.ok(brain3d.textContent.includes('+0.670'), 'paper2: Case D preset should load +0.670 asymmetry')
  brain3d.querySelector('[data-struct="nigra_L"]').click()
  assert.ok(brain3d.querySelector('.brain3d-struct-title').textContent.includes('Substantia Nigra'))

  // Verify 3D pin target-lock and zero pill overlap across all camera angles and drag orbits
  function assertPinsLockedAndNonOverlapping(angleLabel) {
    const pins = Array.from(brain3d.querySelectorAll('.brain3d-pin'))
    assert.ok(pins.length >= 6, `paper2 (${angleLabel}): expected >= 6 active pins`)
    const boxes = []
    pins.forEach(pin => {
      const dot = pin.querySelector('.brain3d-pin-dot')
      const line = pin.querySelector('.brain3d-pin-line')
      const pill = pin.querySelector('.brain3d-pin-pill')
      assert.ok(dot && line && pill, `paper2 (${angleLabel}): missing pin sub-elements`)
      const d = line.getAttribute('d') || ''
      const m = d.match(/^M\s+([-\d.]+)\s+([-\d.]+)\s+L\s+[-\d.]+\s+[-\d.]+\s+L\s+([-\d.]+)\s+([-\d.]+)$/)
      assert.ok(m, `paper2 (${angleLabel}): unexpected leader path format: ${d}`)
      const startX = Number(m[1])
      const startY = Number(m[2])
      const endX = Number(m[3])
      const endY = Number(m[4])
      assert.ok(Math.abs(startX - Number(dot.getAttribute('cx'))) < 0.2, `paper2 (${angleLabel}): leader startX drifted from 3D dot`)
      assert.ok(Math.abs(startY - Number(dot.getAttribute('cy'))) < 0.2, `paper2 (${angleLabel}): leader startY drifted from 3D dot`)
      const px = Number(pill.getAttribute('x'))
      const py = Number(pill.getAttribute('y'))
      const pw = Number(pill.getAttribute('width'))
      const ph = Number(pill.getAttribute('height'))
      assert.ok(Math.abs(endX - px) < 0.2 || Math.abs(endX - (px + pw)) < 0.2, `paper2 (${angleLabel}): leader endX detached from pill edge`)
      assert.ok(Math.abs(endY - (py + ph / 2)) < 0.2, `paper2 (${angleLabel}): leader endY detached from pill midpoint`)
      assert.ok(px + pw <= 565, `paper2 (${angleLabel}): pin pill intruded into contralateral body stage`)
      boxes.push({ px, py, pw, ph })
    })
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const xOverlap = boxes[i].px < boxes[j].px + boxes[j].pw && boxes[j].px < boxes[i].px + boxes[i].pw
        const yOverlap = boxes[i].py < boxes[j].py + boxes[j].ph - 1 && boxes[j].py < boxes[i].py + boxes[i].ph - 1
        assert.ok(!(xOverlap && yOverlap), `paper2 (${angleLabel}): 3D annotation pills ${i} and ${j} overlapped`)
      }
    }
  }

  ;['oblique', 'coronal', 'axial', 'sagittal'].forEach(camId => {
    const camBtn = brain3d.querySelector(`[data-cam="${camId}"]`)
    assert.ok(camBtn, `paper2: missing camera button ${camId}`)
    camBtn.click()
    assertPinsLockedAndNonOverlapping(camId)
  })

  // Test 3-year longitudinal horizon scrubber (0m -> 12m -> 24m -> 36m)
  brain3d.querySelector('[data-brain-preset="A"]').click()
  brain3d.querySelector('[data-horizon="12"]').click()
  assert.ok(brain3d.textContent.includes('+0.0507'), 'paper2: +12m horizon should display +0.0507 slope')
  brain3d.querySelector('[data-horizon="24"]').click()
  assert.ok(brain3d.textContent.includes('+0.0370'), 'paper2: +24m horizon should display +0.0370 slope')
  brain3d.querySelector('[data-horizon="36"]').click()
  assert.ok(brain3d.textContent.includes('+0.0242'), 'paper2: +36m horizon should display +0.0242 slope')
  brain3d.querySelector('[data-horizon="0"]').click()

  // Test coronal depth slicer clips anterior pins cleanly so nothing floats in empty space
  const sliceInputs = brain3d.querySelectorAll('input[type="range"]')
  assert.equal(sliceInputs.length, 2, 'paper2: expected asymmetry and coronal slicer sliders')
  sliceInputs[1].value = '-0.25'
  sliceInputs[1].dispatchEvent(new win.Event('input', { bubbles: true }))
  assert.ok(brain3d.querySelectorAll('.brain3d-pin').length < 7, 'paper2: coronal slice should clip anterior pins')
  sliceInputs[1].value = '1.25'
  sliceInputs[1].dispatchEvent(new win.Event('input', { bubbles: true }))
  assert.equal(brain3d.querySelectorAll('.brain3d-pin').length, 7, 'paper2: restoring slice should show all 7 pins')

  // Verify morphing scatter anchor callouts stay target-locked and non-overlapping in Drop Sign mode
  dsTabs[0].click()
  modeBtns[1].click()
  flushFrames(rafQueue, win)
  const scatterPills = Array.from(collapseMount.querySelectorAll('.svg-pinned-layer rect'))
  assert.equal(scatterPills.length, 4, 'paper2: expected 4 pinned anchor callouts in PPMI scatter')
  for (let i = 0; i < scatterPills.length; i++) {
    for (let j = i + 1; j < scatterPills.length; j++) {
      const ax = Number(scatterPills[i].getAttribute('x'))
      const ay = Number(scatterPills[i].getAttribute('y'))
      const bx = Number(scatterPills[j].getAttribute('x'))
      const by = Number(scatterPills[j].getAttribute('y'))
      const overlap = Math.abs(ax - bx) < 102 && Math.abs(ay - by) < 18
      assert.ok(!overlap, `paper2: morphing scatter callouts ${i} and ${j} overlapped in Drop Sign mode`)
    }
  }

  assert.equal(doc.querySelectorAll('main [style]').length, 0, 'paper2: zero inline style attributes after 3D interactions')
  ctx.win.close()
  console.log('PASS paper2 jsdom suite (including 3D WebGL explorer)')
}

testHub()
testPaper1()
testPaper2()
console.log('ALL JSDOM INTERACTION & SECURITY CHECKS PASSED')
