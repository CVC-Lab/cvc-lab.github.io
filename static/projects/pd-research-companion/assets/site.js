;(() => {
  'use strict'

  const prefersReduced =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  document.documentElement.dataset.motion = prefersReduced ? 'reduced' : 'auto'

  const motionButtons = Array.from(document.querySelectorAll('[data-motion-toggle]'))
  function syncMotionButtons() {
    const isReduced = document.documentElement.dataset.motion === 'reduced'
    motionButtons.forEach(btn => {
      btn.setAttribute('aria-pressed', String(isReduced))
      btn.textContent = isReduced ? 'Animations: Paused' : 'Animations: On'
    })
  }
  syncMotionButtons()

  motionButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const next = document.documentElement.dataset.motion === 'reduced' ? 'auto' : 'reduced'
      document.documentElement.dataset.motion = next
      syncMotionButtons()
      document.dispatchEvent(new CustomEvent('pd-motion-change', { detail: { mode: next } }))
    })
  })

  const tabs = Array.from(document.querySelectorAll('[data-case-target]'))
  const panels = Array.from(document.querySelectorAll('[data-case-panel]'))

  function activateCase(tab) {
    const target = tab.dataset.caseTarget
    tabs.forEach(item => {
      const active = item === tab
      item.setAttribute('aria-selected', String(active))
      item.tabIndex = active ? 0 : -1
    })
    panels.forEach(panel => {
      panel.hidden = panel.id !== target
    })
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => activateCase(tab))
    tab.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
      event.preventDefault()
      let nextIndex = index
      if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length
      if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length
      if (event.key === 'Home') nextIndex = 0
      if (event.key === 'End') nextIndex = tabs.length - 1
      tabs[nextIndex].focus()
      activateCase(tabs[nextIndex])
    })
  })

  const figureButtons = Array.from(document.querySelectorAll('[data-figure-open]'))
  if (!figureButtons.length) return

  const dialog = document.createElement('dialog')
  dialog.className = 'figure-dialog'
  dialog.setAttribute('aria-label', 'Full-resolution scientific figure')

  const toolbar = document.createElement('div')
  toolbar.className = 'dialog-toolbar'

  const dialogTitle = document.createElement('span')
  dialogTitle.className = 'dialog-title'
  dialogTitle.id = 'figure-dialog-title'

  const tools = document.createElement('div')
  tools.className = 'dialog-tools'

  const zoomButton = document.createElement('button')
  zoomButton.className = 'dialog-zoom'
  zoomButton.type = 'button'
  zoomButton.setAttribute('aria-pressed', 'false')
  zoomButton.textContent = 'Actual size'

  const closeButton = document.createElement('button')
  closeButton.className = 'dialog-close'
  closeButton.type = 'button'
  closeButton.setAttribute('aria-label', 'Close full-resolution figure')
  closeButton.textContent = '\u00d7'

  tools.append(zoomButton, closeButton)
  toolbar.append(dialogTitle, tools)

  const dialogCanvas = document.createElement('div')
  dialogCanvas.className = 'dialog-canvas'
  dialogCanvas.setAttribute('role', 'group')
  dialogCanvas.setAttribute('aria-labelledby', 'figure-dialog-title')
  dialogCanvas.tabIndex = 0
  const dialogImage = document.createElement('img')
  dialogImage.alt = ''
  dialogCanvas.append(dialogImage)

  dialog.append(toolbar, dialogCanvas)
  document.body.append(dialog)

  let opener = null

  function openDialog() {
    if (typeof dialog.showModal === 'function') dialog.showModal()
    else dialog.setAttribute('open', '')
    if (typeof dialogCanvas.scrollTo === 'function') dialogCanvas.scrollTo({ top: 0, left: 0 })
    document.body.classList.add('dialog-open')
  }

  function restoreOpener() {
    if (opener && typeof opener.focus === 'function') opener.focus()
    opener = null
  }

  function closeDialog() {
    if (typeof dialog.close === 'function' && dialog.hasAttribute('open')) dialog.close()
    else {
      dialog.removeAttribute('open')
      restoreOpener()
    }
    document.body.classList.remove('dialog-open')
    dialog.classList.remove('figure-dialog--actual')
    dialogImage.removeAttribute('src')
  }

  figureButtons.forEach(button => {
    button.addEventListener('click', () => {
      opener = button
      const source = button.dataset.figureOpen
      const title = button.dataset.figureTitle || 'Scientific figure'
      dialogTitle.textContent = title
      dialogImage.src = source
      dialogImage.alt = title
      dialog.classList.remove('figure-dialog--actual')
      zoomButton.setAttribute('aria-pressed', 'false')
      zoomButton.textContent = 'Actual size'
      openDialog()
      closeButton.focus()
    })
  })

  zoomButton.addEventListener('click', () => {
    const actual = dialog.classList.toggle('figure-dialog--actual')
    zoomButton.setAttribute('aria-pressed', String(actual))
    zoomButton.textContent = actual ? 'Fit to screen' : 'Actual size'
    if (typeof dialogCanvas.scrollTo === 'function') dialogCanvas.scrollTo({ top: 0, left: 0 })
  })

  closeButton.addEventListener('click', closeDialog)
  dialog.addEventListener('click', event => {
    if (event.target === dialog) closeDialog()
  })
  dialog.addEventListener('close', () => {
    document.body.classList.remove('dialog-open')
    dialog.classList.remove('figure-dialog--actual')
    dialogImage.removeAttribute('src')
    restoreOpener()
  })
})()
