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
  assert.ok(pathMount.querySelector('svg').textContent.includes('Caudate SBR:'))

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

  console.log('PASS paper2 jsdom suite')
}

testHub()
testPaper1()
testPaper2()
console.log('ALL JSDOM INTERACTION & SECURITY CHECKS PASSED')
