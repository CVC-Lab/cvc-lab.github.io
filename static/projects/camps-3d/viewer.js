/* CAMPS in 3D: four interactive views, no libraries.
   index.html shows all of them, index.html?view=<name> shows one (used by the project page).
   Data: data/meta.json and data/*.bin, written by the script named in data/README.md. */
;(function () {
  'use strict'

  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const FONT = '"Segoe UI", system-ui, sans-serif'
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

  const el = (tag, cls, text) => {
    const e = document.createElement(tag)
    if (cls) e.className = cls
    if (text !== undefined) e.textContent = text
    return e
  }

  let metaPromise
  const meta = () => (metaPromise ||= fetch('./data/meta.json').then(r => r.json()))
  const bytes = name => fetch(`./data/${name}`).then(r => {
    if (!r.ok) throw new Error(`${name}: ${r.status}`)
    return r.arrayBuffer()
  }).then(b => new Uint8Array(b))

  // ---- camera ------------------------------------------------------------------------------
  // World: x right, y up, z toward the viewer.
  function rotation(cam) {
    const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw)
    const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch)
    return [
      [cy, 0, -sy],
      [-sy * sp, cp, -cy * sp],
      [sy * cp, sp, cy * cp],
    ]
  }

  // ---- shared shell ------------------------------------------------------------------------
  function shell(root, { title, label, cam, gl }) {
    const view = el('section', 'view')
    view.setAttribute('aria-label', title)
    const head = el('header')
    head.append(el('h2', '', title))
    const bar = el('div', 'bar')
    head.append(bar)
    const stage = el('div', 'stage')
    const glCanvas = gl ? el('canvas') : null
    if (glCanvas) {
      glCanvas.setAttribute('aria-hidden', 'true')
      stage.append(glCanvas)
    }
    const canvas = el('canvas', 'top')
    canvas.tabIndex = 0
    canvas.setAttribute('role', 'img')
    canvas.setAttribute('aria-label', `${label} Use the arrow keys to turn the view.`)
    const legend = el('div', 'legend')
    const readout = el('div', 'readout')
    const tip = el('div', 'tip')
    tip.hidden = true
    const zoom = el('div', 'zoom')
    stage.append(canvas, legend, readout, tip, zoom)
    const note = el('p', 'note')
    note.setAttribute('aria-live', 'polite')
    view.append(head, stage, note)
    root.append(view)

    const home = { ...cam }
    const s = {
      view, bar, stage, canvas, glCanvas, legend, readout, tip, note, cam: { ...cam },
      ctx: canvas.getContext('2d'), w: 1, h: 1, f: 1, visible: false, draw: () => {}, tick: null, hover: null,
    }

    let queued = false, last = 0
    const frame = now => {
      queued = false
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0
      last = now
      const moving = s.visible && s.tick ? s.tick(dt) : false
      s.R = rotation(s.cam)
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      s.ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      s.ctx.clearRect(0, 0, s.w, s.h)
      s.draw(s.ctx)
      if (moving) s.redraw()
      else last = 0
    }
    s.redraw = () => {
      if (!queued && s.visible) {
        queued = true
        window.requestAnimationFrame(frame)
      }
    }
    s.project = p => {
      const R = s.R, c = s.cam
      const q = [p[0] - (c.tx || 0), p[1] - (c.ty || 0), p[2]]
      const x = R[0][0] * q[0] + R[0][1] * q[1] + R[0][2] * q[2]
      const y = R[1][0] * q[0] + R[1][1] * q[1] + R[1][2] * q[2]
      const z = R[2][0] * q[0] + R[2][1] * q[1] + R[2][2] * q[2]
      const k = s.f / (c.dist - z)
      return { x: s.w / 2 + x * k, y: s.h / 2 - y * k, z, k }
    }
    const size = () => {
      const r = stage.getBoundingClientRect()
      if (!r.width || !r.height) return
      s.w = r.width
      s.h = r.height
      // fit the scene to both the height and the width of the stage
      s.f = Math.min(s.h * 1.55, s.w * (home.fitW || 1.35))
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      canvas.width = Math.round(s.w * dpr)
      canvas.height = Math.round(s.h * dpr)
      if (glCanvas) {
        const g = Math.min(1.5, dpr)
        glCanvas.width = Math.round(s.w * g)
        glCanvas.height = Math.round(s.h * g)
      }
      s.redraw()
    }
    new ResizeObserver(size).observe(stage)
    new IntersectionObserver(e => {
      s.visible = e[e.length - 1].isIntersecting
      s.redraw()
    }).observe(view)

    // turn, zoom, reset
    let from = null
    const turn = (dx, dy) => {
      s.cam.yaw += dx
      s.cam.pitch = clamp(s.cam.pitch + dy, -0.2, 1.35)
      s.redraw()
    }
    const scale = k => {
      s.cam.dist = clamp(s.cam.dist * k, home.dist * 0.55, home.dist * 1.6)
      s.redraw()
    }
    canvas.addEventListener('pointerdown', e => {
      from = [e.clientX, e.clientY]
      canvas.setPointerCapture(e.pointerId)
      canvas.classList.add('drag')
    })
    canvas.addEventListener('pointermove', e => {
      if (from) {
        turn((e.clientX - from[0]) * -0.008, (e.clientY - from[1]) * 0.008)
        from = [e.clientX, e.clientY]
      } else if (s.hover) {
        const r = canvas.getBoundingClientRect()
        s.hover(e.clientX - r.left, e.clientY - r.top)
      }
    })
    const drop = () => {
      from = null
      canvas.classList.remove('drag')
    }
    canvas.addEventListener('pointerup', e => {
      drop()
      if (s.hover) {
        const r = canvas.getBoundingClientRect()
        s.hover(e.clientX - r.left, e.clientY - r.top)
      }
    })
    canvas.addEventListener('pointercancel', drop)
    canvas.addEventListener('pointerleave', () => {
      if (!from) tip.hidden = true
    })
    // plain scrolling belongs to the page, so the wheel zooms with Ctrl held
    canvas.addEventListener('wheel', e => {
      if (!e.ctrlKey) return
      e.preventDefault()
      scale(e.deltaY > 0 ? 1.08 : 0.93)
    }, { passive: false })
    canvas.addEventListener('keydown', e => {
      const step = { ArrowLeft: [0.12, 0], ArrowRight: [-0.12, 0], ArrowUp: [0, -0.1], ArrowDown: [0, 0.1] }[e.key]
      if (!step) return
      e.preventDefault()
      turn(...step)
    })
    for (const [text, name, run] of [
      ['+', 'Zoom in', () => scale(0.85)],
      ['\u2212', 'Zoom out', () => scale(1.18)],
      ['Reset', 'Reset the view', () => {
        Object.assign(s.cam, { yaw: home.yaw, pitch: home.pitch, dist: home.dist })
        s.redraw()
      }],
    ]) {
      const b = el('button', '', text)
      b.type = 'button'
      b.setAttribute('aria-label', name)
      b.addEventListener('click', run)
      zoom.append(b)
    }
    return s
  }

  // A row of buttons of which one is on.
  function choice(bar, name, items, value, onPick) {
    const g = el('div', 'group')
    g.setAttribute('role', 'group')
    g.setAttribute('aria-label', name)
    const buttons = items.map(([v, text]) => {
      const b = el('button', '', text)
      b.type = 'button'
      b.addEventListener('click', () => {
        set(v)
        onPick(v)
      })
      g.append(b)
      return [v, b]
    })
    const set = v => buttons.forEach(([k, b]) => b.setAttribute('aria-pressed', String(k === v)))
    set(value)
    bar.append(g)
    return set
  }

  function toggle(bar, text, on, onChange) {
    const b = el('button', '', text)
    b.type = 'button'
    b.setAttribute('aria-pressed', String(on))
    b.addEventListener('click', () => {
      on = !on
      b.setAttribute('aria-pressed', String(on))
      onChange(on)
    })
    bar.append(b)
    return v => {
      on = v
      b.setAttribute('aria-pressed', String(v))
    }
  }

  function legendRows(box, rows) {
    box.replaceChildren(...rows.map(([cls, text]) => {
      const d = el('div')
      d.append(el('span', `swatch ${cls}`), el('span', '', text))
      return d
    }))
  }

  const text = (ctx, str, x, y, color, size = 12.5, align = 'center', weight = 400) => {
    ctx.font = `${weight} ${size}px ${FONT}`
    ctx.textAlign = align
    ctx.textBaseline = 'middle'
    ctx.lineWidth = 3.5
    ctx.lineJoin = 'round'
    ctx.strokeStyle = 'rgba(11,18,34,0.85)'
    ctx.strokeText(str, x, y)
    ctx.fillStyle = color
    ctx.fillText(str, x, y)
  }

  const poly = (ctx, pts, fill, stroke, lw = 1) => {
    ctx.beginPath()
    pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)))
    ctx.closePath()
    if (fill) {
      ctx.fillStyle = fill
      ctx.fill()
    }
    if (stroke) {
      ctx.strokeStyle = stroke
      ctx.lineWidth = lw
      ctx.stroke()
    }
  }

  const line = (ctx, a, b, color, lw = 1, dash = []) => {
    ctx.beginPath()
    ctx.setLineDash(dash)
    ctx.moveTo(a.x, a.y)
    ctx.lineTo(b.x, b.y)
    ctx.strokeStyle = color
    ctx.lineWidth = lw
    ctx.stroke()
    ctx.setLineDash([])
  }

  // ---- color map (polynomial fit of matplotlib's inferno) ------------------------------------
  const INFERNO = [
    [0.00021894, 0.001651, -0.01948], [0.10651342, 0.56395644, 3.93271239],
    [11.60249308, -3.97285397, -15.94239411], [-41.70399613, 17.43639888, 44.3541452],
    [77.1629357, -33.40235894, -81.80730926], [-71.31942824, 32.62606426, 73.20951986],
    [25.13112622, -12.24266895, -23.070325],
  ]
  const inferno = t => [0, 1, 2].map(i => clamp(INFERNO.reduceRight((acc, c) => acc * t + c[i], 0), 0, 1))
  const rampUrl = () => {
    const c = el('canvas')
    c.width = 128
    c.height = 1
    const x = c.getContext('2d')
    for (let i = 0; i < 128; i += 1) {
      x.fillStyle = `rgb(${inferno(0.12 + (0.88 * i) / 127).map(v => Math.round(v * 255)).join(',')})`
      x.fillRect(i, 0, 1, 1)
    }
    return c.toDataURL()
  }
  function rampLegend(box, title, left, right) {
    const img = el('img', 'ramp')
    img.src = rampUrl()
    img.alt = ''
    const ends = el('div', 'ends')
    ends.append(el('span', '', left), el('span', '', right))
    box.replaceChildren(el('div', '', title), img, ends)
  }

  // ---- volume renderer (WebGL2 ray casting) --------------------------------------------------
  const VERT = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }`
  const FRAG = `#version 300 es
precision highp float; precision highp sampler3D;
uniform sampler3D V; uniform vec2 res; uniform float f, dist, cut, lo, hi, gain, power; uniform mat3 Rt;
out vec4 o;
vec3 cmap(float t){
  ${INFERNO.map((c, i) => `const vec3 c${i} = vec3(${c.map(v => v.toFixed(8)).join(',')});`).join('\n  ')}
  return clamp(c0+t*(c1+t*(c2+t*(c3+t*(c4+t*(c5+t*c6))))), 0., 1.);
}
float val(vec3 p){ return clamp((texture(V, p*.5+.5).r - lo)/(hi - lo), 0., 1.); }
void main(){
  vec2 p = (gl_FragCoord.xy - .5*res)/f;
  vec3 ro = Rt*vec3(0., 0., dist), rd = Rt*normalize(vec3(p, -1.));
  vec3 bmin = vec3(-1.), bmax = vec3(1., 1., cut);
  vec3 t0 = (bmin - ro)/rd, t1 = (bmax - ro)/rd;
  vec3 a = min(t0, t1), b = max(t0, t1);
  float tn = max(max(a.x, a.y), a.z), tf = min(min(b.x, b.y), b.z);
  if (tf <= max(tn, 0.)) { o = vec4(0.); return; }
  vec4 acc = vec4(0.);
  if (cut < .995 && a.z >= max(a.x, a.y) && rd.z < 0.) {
    float v = val(ro + rd*(tn + .001));
    acc = vec4(cmap(.12 + .88*v), 1.)*mix(.25, .96, smoothstep(0., .3, v));
  }
  const int N = 110;
  float dt = (tf - tn)/float(N);
  float j = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233)))*43758.5453);
  for (int i = 0; i < N; i++) {
    float v = val(ro + rd*(tn + dt*(float(i) + j)));
    float al = 1. - exp(-gain*pow(v, power)*dt);
    acc += (1. - acc.a)*vec4(cmap(.12 + .88*v), 1.)*al;
    if (acc.a > .985) break;
  }
  o = acc;
}`

  function volume(s) {
    const gl = s.glCanvas.getContext('webgl2', { premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: false })
    if (!gl) return null
    const prog = gl.createProgram()
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
      const sh = gl.createShader(type)
      gl.shaderSource(sh, src)
      gl.compileShader(sh)
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        window.console.error(gl.getShaderInfoLog(sh))
        return null
      }
      gl.attachShader(prog, sh)
    }
    gl.linkProgram(prog)
    gl.useProgram(prog)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const loc = gl.getAttribLocation(prog, 'a')
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
    const u = {}
    for (const n of ['res', 'f', 'dist', 'cut', 'lo', 'hi', 'gain', 'power', 'Rt']) u[n] = gl.getUniformLocation(prog, n)
    gl.bindTexture(gl.TEXTURE_3D, gl.createTexture())
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, k, gl.CLAMP_TO_EDGE)
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_3D, k, gl.LINEAR)
    return {
      load(data, g) {
        gl.texImage3D(gl.TEXTURE_3D, 0, gl.R8, g, g, g, 0, gl.RED, gl.UNSIGNED_BYTE, data)
      },
      draw({ cut, lo, hi, gain, power = 2.2 }) {
        const W = s.glCanvas.width, H = s.glCanvas.height, R = s.R
        gl.viewport(0, 0, W, H)
        gl.uniform2f(u.res, W, H)
        gl.uniform1f(u.f, (s.f * W) / s.w)
        gl.uniform1f(u.dist, s.cam.dist)
        gl.uniform1f(u.cut, cut)
        gl.uniform1f(u.lo, lo)
        gl.uniform1f(u.hi, hi)
        gl.uniform1f(u.gain, gain)
        gl.uniform1f(u.power, power)
        // columns of R transposed = rows of R
        gl.uniformMatrix3fv(u.Rt, false, [...R[0], ...R[1], ...R[2]])
        gl.drawArrays(gl.TRIANGLES, 0, 3)
      },
    }
  }

  const EDGES = [[0, 1], [1, 3], [3, 2], [2, 0], [4, 5], [5, 7], [7, 6], [6, 4], [0, 4], [1, 5], [2, 6], [3, 7]]
  function cube(s, ctx, cut) {
    const c = []
    for (const z of [-1, 1]) for (const y of [-1, 1]) for (const x of [-1, 1]) c.push(s.project([x, y, z]))
    for (const [a, b] of EDGES) line(ctx, c[a], c[b], 'rgba(170,182,200,0.38)')
    if (cut < 0.995) {
      poly(ctx, [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => s.project([x, y, cut])), null, 'rgba(255,217,184,0.85)', 1.3)
    }
  }

  function cutSlider(s, cut, onInput) {
    const l = el('label', 'slider', 'Cut into the cube')
    const i = el('input')
    i.type = 'range'
    i.min = '0'
    i.max = '100'
    i.value = String(Math.round((1 - cut) * 50))
    i.addEventListener('input', () => onInput(1 - (2 * Number(i.value)) / 100))
    l.append(i)
    s.bar.append(l)
  }

  const noGl = s => {
    s.note.textContent = 'This view needs WebGL 2, which this browser does not offer. The figures on the page show the same results.'
  }
  const failed = s => () => {
    s.note.textContent = 'The data for this view did not load. Please reload the page.'
  }
  const sup = n => String(n).replace(/[-0-9]/g, ch => (ch === '-' ? '\u207b' : '\u2070\u00b9\u00b2\u00b3\u2074\u2075\u2076\u2077\u2078\u2079'[ch]))
  const sci = v => {
    const e = Math.floor(Math.log10(v) + 1e-9)
    return `${(v / 10 ** e).toFixed(1)} \u00d7 10${sup(e)}`
  }

  // ---- view: residual in the cube ------------------------------------------------------------
  function residual(root) {
    const s = shell(root, {
      title: 'The residual inside the cube, one correction at a time',
      label: 'Cube showing the residual of a 3D Poisson solve after each correction.',
      cam: { yaw: 0.6, pitch: 0.36, dist: 6.5 }, gl: true,
    })
    const vol = volume(s)
    if (!vol) return noGl(s)
    const st = { step: 0, same: true, cut: 0 }
    return Promise.all([meta(), bytes('poisson_residual.bin'), bytes('poisson_temperature.bin')]).then(([m, res, temp]) => {
      const { g, decades, max, norms } = m.poisson
      const n = g ** 3
      const apply = () => {
        if (st.step === 'u') {
          vol.load(temp, g)
          rampLegend(s.legend, 'Temperature', 'cold', 'hot')
          s.readout.replaceChildren()
          s.note.textContent = 'The solution: a heat source in the middle of the cube, with the walls held at zero. CAMPS-Direct solves it on a 64\u00b3 grid with an FP32 CG child.'
        } else {
          vol.load(res.subarray(st.step * n, (st.step + 1) * n), g)
          const top = Math.log10(max[st.step])
          rampLegend(s.legend, 'Size of the residual',
            st.same ? `10${sup(-decades)}` : sci(10 ** (top - 3)), st.same ? '1' : sci(max[st.step]))
          s.readout.replaceChildren('relative residual', el('b', '', st.step ? sci(norms[st.step]) : '1'))
          s.note.textContent = st.step === 0
            ? 'Before the first correction, the residual is the heat source itself.'
            : `After ${st.step} correction${st.step > 1 ? 's' : ''}, the residual is ${sci(norms[st.step])} of its starting size. ` +
              (st.same ? 'The colors use one scale for all steps, so the cube goes dark as the solver converges.'
                : 'The colors are rescaled for this step, so you can see where the remaining residual sits.')
        }
        s.redraw()
      }
      choice(s.bar, 'What to show', [[0, 'Start'], [1, 'After 1'], [2, 'After 2'], [3, 'After 3'], ['u', 'Temperature']], 0, v => {
        st.step = v
        apply()
      })
      toggle(s.bar, 'Rescale colors each step', false, on => {
        st.same = !on
        apply()
      })
      cutSlider(s, st.cut, v => {
        st.cut = v
        s.redraw()
      })
      s.draw = ctx => {
        let lo = 0, hi = 1
        if (st.step !== 'u' && !st.same) {
          hi = 1 + Math.log10(max[st.step]) / decades
          lo = hi - 3 / decades
        }
        vol.draw({ cut: st.cut, lo, hi, gain: st.step === 'u' ? 2.2 : 3.2 })
        cube(s, ctx, st.cut)
      }
      apply()
    }).catch(failed(s))
  }

  // ---- view: heat in the wind ----------------------------------------------------------------
  function wind(root) {
    const s = shell(root, {
      title: 'Heat carried by the wind',
      label: 'Cube showing a heat source and the plume that the wind carries away from it.',
      cam: { yaw: 0.5, pitch: 0.34, dist: 6.7 }, gl: true,
    })
    const vol = volume(s)
    if (!vol) return noGl(s)
    const st = { mode: 1, cut: 1, t: 0, play: !still }
    return Promise.all([meta(), bytes('wind_steady.bin')]).then(([m, steady]) => {
      const { g, runs } = m.wind
      const p = m.plume
      let plume = null, shown = -1
      rampLegend(s.legend, 'Share of the peak temperature (square-root scale)', '0', '1')
      const playBox = el('div', 'group')
      const setPlay = toggle(playBox, 'Play', st.play, on => {
        st.play = on
        s.redraw()
      })
      const showFrame = () => {
        const k = Math.floor(st.t) % p.frames
        if (k === shown || !plume) return
        shown = k
        const n = p.g ** 3
        vol.load(plume.subarray(k * n, (k + 1) * n), p.g)
        s.readout.replaceChildren(`time step ${k + 1} of ${p.frames}`, el('b', '', sci(p.res[k])), 'relative residual')
      }
      const apply = () => {
        playBox.hidden = st.mode !== 'swing'
        if (st.mode === 'swing') {
          s.note.textContent = 'The source swings across the wind, and CAMPS-Cascade solves one linear system per time step on a 48\u00b3 grid at w = 20. Every step converges in one outer iteration.'
          shown = -1
          if (plume) showFrame()
          else {
            bytes('plume.bin').then(b => {
              plume = b
              s.redraw()
            }).catch(failed(s))
          }
        } else {
          const r = runs[st.mode], n = g ** 3
          vol.load(steady.subarray(st.mode * n, (st.mode + 1) * n), g)
          s.readout.replaceChildren('relative residual', el('b', '', sci(r.res)))
          s.note.textContent = [
            'A light wind, w = 2. Heat spreads in every direction and drifts a little downstream.',
            'A stronger wind, w = 20. The heat stretches into a plume along the wind.',
            'A strong wind, w = 100. The plume is narrow, and the matrix is the most nonsymmetric of the three.',
          ][st.mode] + ' CAMPS-Cascade solves it on a 32\u00b3 grid with its innermost products in FP16.'
        }
        s.redraw()
      }
      choice(s.bar, 'Wind strength', [[0, 'w = 2'], [1, 'w = 20'], [2, 'w = 100'], ['swing', 'Moving source']], 1, v => {
        st.mode = v
        apply()
      })
      s.bar.append(playBox)
      cutSlider(s, st.cut, v => {
        st.cut = v
        s.redraw()
      })
      s.tick = dt => {
        if (st.mode !== 'swing' || !st.play || !plume) return false
        st.t += dt * 12
        return true
      }
      s.draw = ctx => {
        if (st.mode === 'swing') showFrame()
        // the data store the square root of the temperature, which keeps the faint part visible
        vol.draw({ cut: st.cut, lo: 0.04, hi: 1, gain: 8, power: 1.8 })
        cube(s, ctx, st.cut)
        const a = s.project([-0.55, -1.12, 1]), b = s.project([0.55, -1.12, 1])
        line(ctx, a, b, '#ffd9b8', 2)
        const d = Math.hypot(b.x - a.x, b.y - a.y) || 1, ux = (b.x - a.x) / d, uy = (b.y - a.y) / d
        poly(ctx, [b, { x: b.x - 10 * ux + 5 * uy, y: b.y - 10 * uy - 5 * ux }, { x: b.x - 10 * ux - 5 * uy, y: b.y - 10 * uy + 5 * ux }], '#ffd9b8')
        text(ctx, 'wind', (a.x + b.x) / 2, (a.y + b.y) / 2 + 14, '#ffd9b8')
      }
      setPlay(st.play)
      apply()
    }).catch(failed(s))
  }

  // ---- view: when a child fails --------------------------------------------------------------
  function limit(root) {
    const s = shell(root, {
      title: 'When a low-precision child stops helping',
      label: 'Measured residual ratio of a correction over the condition number and the precision of the child, with the limit at one.',
      cam: { yaw: 0.5, pitch: 0.3, dist: 6.9, ty: -0.13, fitW: 1.2 },
    })
    return meta().then(m => {
      const X = k => ((k - 7) / 5) * 1.7, Y = v => (clamp(v, -6, 2) + 2) / 4, Z = u => -((u + 4.8) / 2.6) * 1.15
      const st = { guide: true, limit: true }
      let dots = []
      legendRows(s.legend, [['c-pass', 'solve converged'], ['c-fail', 'solve failed'], ['c-guide', 'rule of thumb, \u03ba \u00d7 u']])
      s.note.textContent = 'Each dot is a measured solve: the largest residual ratio of any correction in it. Above the plane at 1, a correction makes the residual larger and the adapter rejects it. Lower precision reaches that plane at a smaller condition number. Point at a dot or tap it for its values.'
      toggle(s.bar, 'Limit at 1', true, on => {
        st.limit = on
        s.redraw()
      })
      toggle(s.bar, 'Rule of thumb', true, on => {
        st.guide = on
        s.redraw()
      })
      s.draw = ctx => {
        const P = (k, v, u) => s.project([X(k), Y(v), Z(u)])
        const U = [-7.4, -2.2]
        // floor
        poly(ctx, [P(2, -6, U[0]), P(12, -6, U[0]), P(12, -6, U[1]), P(2, -6, U[1])], 'rgba(148,163,184,0.07)', 'rgba(170,182,200,0.35)')
        for (let k = 4; k < 12; k += 2) line(ctx, P(k, -6, U[0]), P(k, -6, U[1]), 'rgba(170,182,200,0.16)')
        const nearZ = s.project([0, 0, Z(U[0])]).z > s.project([0, 0, Z(U[1])]).z ? U[0] : U[1]
        const nearX = s.project([X(12), 0, 0]).z > s.project([X(2), 0, 0]).z ? 12 : 2
        // labels sit off the front edge, on the side away from the plot
        const e0 = P(2, -6, nearZ), e1 = P(12, -6, nearZ), len = Math.hypot(e1.x - e0.x, e1.y - e0.y) || 1
        let nx = -(e1.y - e0.y) / len, ny = (e1.x - e0.x) / len
        if (ny < 0) [nx, ny] = [-nx, -ny]
        for (let k = 2; k <= 12; k += 2) {
          const a = P(k, -6, nearZ)
          text(ctx, `10${sup(k)}`, a.x + 14 * nx, a.y + 14 * ny, '#aab6c8', 12)
        }
        const c = P(7, -6, nearZ)
        text(ctx, 'condition number \u03ba', c.x + 40 * nx, c.y + 40 * ny, '#e8edf5', 12.5, Math.abs(nx) < 0.15 ? 'center' : nx < 0 ? 'right' : 'left')
        for (const f of m.limit.formats) {
          const a = P(nearX, -6, f.logu)
          line(ctx, P(2, -6, f.logu), P(12, -6, f.logu), 'rgba(170,182,200,0.28)')
          text(ctx, f.name, a.x + (a.x > s.w / 2 ? 10 : -10), a.y + 2, '#e8edf5', 12.5, a.x > s.w / 2 ? 'left' : 'right')
        }
        const ax = [nearX === 12 ? 2 : 12, nearZ]
        line(ctx, P(ax[0], -6, ax[1]), P(ax[0], 2, ax[1]), 'rgba(170,182,200,0.5)')
        const side = P(ax[0], 0, ax[1]).x < s.w / 2 ? -1 : 1
        for (let v = -6; v <= 2; v += 2) {
          const a = P(ax[0], v, ax[1])
          text(ctx, v === 0 ? '1' : `10${sup(v)}`, a.x + side * 8, a.y, '#aab6c8', 12, side < 0 ? 'right' : 'left')
        }
        const t = P(ax[0], 2, ax[1])
        text(ctx, 'residual ratio', t.x, t.y - 14, '#e8edf5')

        // surfaces, limit plane, and dots, far to near
        const items = []
        const quad = (c4, fill, stroke) => {
          const q = c4.map(a => P(...a))
          items.push({ z: (q[0].z + q[1].z + q[2].z + q[3].z) / 4, run: () => poly(ctx, q, fill, stroke, 0.7) })
        }
        const NK = 20, NU = 8
        const kx = i => 2 + (10 * i) / NK, uz = j => U[0] + ((U[1] - U[0]) * j) / NU
        for (let i = 0; i < NK; i += 1) {
          for (let j = 0; j < NU; j += 1) {
            const k0 = kx(i), k1 = kx(i + 1), u0 = uz(j), u1 = uz(j + 1)
            if (st.guide && k0 + u0 < 2) {
              quad([[k0, k0 + u0, u0], [k1, k1 + u0, u0], [k1, k1 + u1, u1], [k0, k0 + u1, u1]], 'rgba(139,154,179,0.13)', 'rgba(139,154,179,0.3)')
            }
            if (st.limit) quad([[k0, 0, u0], [k1, 0, u0], [k1, 0, u1], [k0, 0, u1]], 'rgba(255,190,130,0.15)', null)
          }
        }
        dots = []
        for (const r of m.limit.series) {
          r.points.forEach((d, i) => {
            const a = P(d.logk, Math.log10(d.ratio), r.logu)
            dots.push({ ...a, d, r })
            const foot = P(d.logk, -6, r.logu)
            items.push({ z: a.z - 0.02, run: () => line(ctx, a, foot, 'rgba(232,237,245,0.28)', 1, [2, 3]) })
            if (i) {
              const q = r.points[i - 1], b = P(q.logk, Math.log10(q.ratio), r.logu)
              items.push({ z: (a.z + b.z) / 2, run: () => line(ctx, a, b, 'rgba(232,237,245,0.75)', 1.6) })
            }
            items.push({
              z: a.z + 0.05,
              run: () => {
                ctx.beginPath()
                ctx.arc(a.x, a.y, Math.max(4.5, 0.055 * a.k), 0, 7)
                ctx.fillStyle = d.ok ? '#37c2a4' : '#ff6b6b'
                ctx.fill()
                ctx.lineWidth = 1.5
                ctx.strokeStyle = '#0b1222'
                ctx.stroke()
              },
            })
          })
        }
        items.sort((a, b) => a.z - b.z).forEach(i => i.run())
        if (st.limit) {
          const e = P(nearX, 0, nearZ)
          poly(ctx, [P(2, 0, U[0]), P(12, 0, U[0]), P(12, 0, U[1]), P(2, 0, U[1])], null, 'rgba(255,190,130,0.7)', 1.2)
          text(ctx, 'limit: ratio 1', e.x, e.y - 12, '#ffd9b8')
        }
      }
      s.hover = (x, y) => {
        let best = null, dist = 18
        for (const d of dots) {
          const h = Math.hypot(d.x - x, d.y - y)
          if (h < dist) {
            dist = h
            best = d
          }
        }
        s.tip.hidden = !best
        if (!best) return
        s.tip.replaceChildren(
          el('strong', '', best.r.child), el('br'),
          `\u03ba = 10${sup(best.d.logk)}, largest ratio ${best.d.ratio < 0.01 ? sci(best.d.ratio) : best.d.ratio.toPrecision(2)}`, el('br'),
          best.d.ok ? 'The solve converged.' : 'The solve failed.'
        )
        const w = s.tip.offsetWidth, h = s.tip.offsetHeight
        s.tip.style.left = `${clamp(best.x + 14, 6, s.w - w - 6)}px`
        s.tip.style.top = `${clamp(best.y - h - 12, 6, s.h - h - 6)}px`
      }
      s.redraw()
    }).catch(failed(s))
  }

  // ---- view: solver trees --------------------------------------------------------------------
  const Y64 = 1, Y32 = 0, Y16 = -1
  const solver = (name, y, z = 0, dx = 0) => ({ kind: 'solver', name, y, z, dx })
  const adapter = (name, y) => ({ kind: 'adapter', name, y, z: 0, dx: 0 })
  const TREES = [
    { key: 'Direct', chain: [adapter('Adapter 64\u219032', 0.5), solver('LU or CG in FP32', Y32)] },
    { key: 'Krylov', chain: [solver('FGMRES in FP64', Y64), adapter('Adapter 64\u219032', 0.5), solver('LU, CG, or FGMRES in FP32', Y32)] },
    { key: 'Cascade', chain: [solver('FGMRES in FP64', Y64), adapter('Adapter 64\u219032', 0.5), solver('FGMRES in FP32', Y32), adapter('Adapter 32\u219016', -0.5), solver('FGMRES in FP16', Y16), solver('Jacobi in FP16', Y16, 0.62)] },
    { key: 'Apex', chain: [adapter('Adapter 64\u219032', 0.5), solver('FGMRES in FP32', Y32), { kind: 'cast', name: 'Cast 32\u219016', y: -0.5, z: 0, dx: 0 }, solver('FGMRES in FP16', Y16), solver('Richardson in FP16', Y16, 0.62)] },
    { key: 'Ladder', chain: [{ ...solver('FGMRES in FP64', Y64), left: true }, adapter('Adapter 64\u219032', 0.5), solver('LU in FP32', Y32)], fallback: solver('LU in FP64', Y64, 0.25, 0.68) },
  ]
  const FILL = { [Y64]: [92, 158, 235], [Y32]: [160, 200, 245], [Y16]: [226, 238, 252] }

  // The moves of one correction: where the token goes, what it carries, and a sentence for each.
  function script(tree, bad) {
    const c = tree.chain, last = c.length - 1, ev = []
    const add = (a, b, carry, say, mark) => ev.push({ a, b, carry, say, mark })
    for (let i = 0; i < last; i += 1) {
      const n = c[i]
      add(n, c[i + 1], 'res',
        n.kind === 'adapter' ? 'The adapter computes the residual in the higher precision, scales it, and converts it to the lower one.'
          : n.kind === 'cast' ? 'The cast converts the vector to FP16.'
            : 'The Krylov solver passes a vector to its child.')
    }
    add(c[last], c[last], bad ? 'bad' : 'cor', bad ? 'The lowest solver returns a poor correction.' : 'The lowest solver computes a correction in its own precision.')
    for (let i = last - 1; i >= 0; i -= 1) {
      const n = c[i], carry = bad ? 'bad' : 'cor'
      if (n.kind !== 'adapter') {
        add(c[i + 1], n, carry,
          n.kind === 'cast' ? (bad ? 'The cast has no check, so the poor correction goes through.' : 'The cast converts it back without a check.')
            : bad ? 'The Krylov solver has no check on single corrections. A poor one can slow it down.'
              : 'The Krylov solver combines the correction with its earlier ones.')
        continue
      }
      add(c[i + 1], n, carry, 'The correction returns to the adapter, which recomputes the residual in the higher precision.')
      if (!bad) {
        add(n, n, 'cor', 'The residual did not grow, so the adapter keeps the correction.', 'ok')
        continue
      }
      add(n, n, 'bad', 'The residual grew, so the adapter rejects the correction and keeps its last accepted iterate.', 'no')
      if (!tree.fallback) {
        add(n, n, 'none', 'This tree has no other child to try, so the adapter stops and reports the rejection.', 'no')
        return ev
      }
      add(n, tree.fallback, 'res', 'The adapter switches to its fallback child and sends it the same residual.')
      add(tree.fallback, n, 'cor', 'The FP64 factorization returns a new correction.')
      add(n, n, 'cor', 'The residual went down, so the adapter keeps this correction.', 'ok')
      bad = false
    }
    return ev
  }

  function trees(root) {
    const s = shell(root, {
      title: 'Five solver trees on three precision floors',
      label: 'Five solver trees standing on floors for FP64, FP32, and FP16, with a residual moving down and a correction moving up.',
      cam: { yaw: 0.5, pitch: 0.3, dist: 6.7, tx: 0, ty: -0.1, fitW: 1.75 },
    })
    const st = { i: 2, bad: false, play: !still, k: 0, t: 0 }
    let ev = script(TREES[st.i], st.bad)
    legendRows(s.legend, [['c-res', 'residual, going down'], ['c-cor', 'correction, coming up'], ['c-fail', 'poor correction']])
    const say = () => {
      s.note.textContent = ev[st.k].say
      s.readout.replaceChildren(el('b', '', `CAMPS-${TREES[st.i].key}`), `step ${st.k + 1} of ${ev.length}`)
    }
    const restart = () => {
      ev = script(TREES[st.i], st.bad)
      st.k = 0
      st.t = 0
      say()
      s.redraw()
    }
    choice(s.bar, 'Solver tree', TREES.map((t, i) => [i, t.key]), st.i, i => {
      st.i = i
      restart()
    })
    toggle(s.bar, 'Poor correction', false, on => {
      st.bad = on
      restart()
    })
    const setPlay = toggle(s.bar, 'Play', st.play, on => {
      st.play = on
      s.redraw()
    })
    const next = el('button', '', 'Next step')
    next.type = 'button'
    next.addEventListener('click', () => {
      st.play = false
      setPlay(false)
      st.k = (st.k + 1) % ev.length
      st.t = 1
      say()
      s.redraw()
    })
    s.bar.append(next)
    if (still) st.t = 1

    const xOf = i => (i - 2) * 1.02
    s.tick = dt => {
      const goal = xOf(st.i) * 0.55, gap = goal - s.cam.tx
      s.cam.tx = still || Math.abs(gap) < 0.003 ? goal : s.cam.tx + gap * Math.min(1, dt * 5)
      if (st.play) {
        st.t += dt / 2.6
        if (st.t >= 1.35) {
          st.t = 0
          st.k = (st.k + 1) % ev.length
          say()
        }
      }
      return st.play || s.cam.tx !== goal
    }
    const at = (i, n) => [xOf(i) + n.dx, n.y + 0.09, n.z]

    s.draw = ctx => {
      const e = ev[st.k], now = clamp(st.t, 0, 1), ease = now * now * (3 - 2 * now)
      const items = []
      const W = 3.05
      for (const [y, name] of [[Y16, 'FP16'], [Y32, 'FP32'], [Y64, 'FP64']]) {
        const q = [[-W, y, -0.55], [W, y, -0.55], [W, y, 1], [-W, y, 1]].map(s.project)
        // floors are drawn bottom to top, and the nodes of a floor after the floor itself
        items.push({ z: y * 100 - 50, run: () => {
          poly(ctx, q, 'rgba(109,150,210,0.10)', 'rgba(150,175,215,0.4)')
          const c = q.reduce((a, b) => (b.x < a.x ? b : a))
          text(ctx, name, Math.max(8, c.x + 8), c.x < 0 ? s.project([s.cam.tx - 1.1, y, 1]).y + 12 : c.y - 9, '#aab6c8', 12.5, 'left', 600)
        } })
      }
      const box = (i, n, on) => {
        const [x, y, z] = at(i, n), a = 0.2, h = 0.085, d = 0.16
        const v = (sx, sy, sz) => s.project([x + sx * a, y + sy * h, z + sz * d])
        const R = s.R, faces = []
        for (const [axis, sign] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]) {
          if (R[2][axis] * sign <= 0) continue
          const o = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([p, q]) => {
            const c3 = [p, p, p]
            c3[axis] = sign
            c3[(axis + 1) % 3] = p
            c3[(axis + 2) % 3] = q
            return v(...c3)
          })
          faces.push([o, axis === 1 ? 1 : axis === 0 ? 0.72 : 0.86])
        }
        const busy = on && (e.a === n || e.b === n) && (e.a === e.b || (e.b === n && now > 0.9) || (e.a === n && now < 0.1))
        for (const [o, shade] of faces) {
          const alpha = on ? 1 : 0.16
          if (n.kind === 'solver') {
            poly(ctx, o, `rgba(${FILL[n.y].map(c => Math.round(c * shade)).join(',')},${alpha})`, `rgba(11,18,34,${alpha})`)
          } else {
            if (n.kind === 'cast') ctx.setLineDash([4, 3])
            const mark = busy && e.mark
            const edge = mark === 'ok' ? '#37c2a4' : mark === 'no' ? '#ff6b6b' : n.kind === 'cast' ? '#aab6c8' : '#4da3ff'
            ctx.globalAlpha = on ? 1 : 0.28
            poly(ctx, o, mark === 'ok' ? '#17493f' : mark === 'no' ? '#5a2226' : `rgb(${[24, 38, 66].map(c => Math.round(c * (0.6 + 0.6 * shade))).join(',')})`, edge, mark ? 2.6 : 1.8)
            ctx.globalAlpha = 1
            ctx.setLineDash([])
          }
        }
      }
      TREES.forEach((t, i) => {
        const on = i === st.i
        const links = t.chain.slice(1).map((n, k) => [t.chain[k], n, []])
        if (t.fallback) links.push([t.chain[1], t.fallback, []], [t.chain[0], t.fallback, [4, 4]])
        for (const [a, b, dash] of links) {
          const lowest = Math.min(a.y, b.y)
          items.push({ z: lowest * 100 + 5, run: () => line(ctx, s.project(at(i, a)), s.project(at(i, b)), on ? 'rgba(232,237,245,0.8)' : 'rgba(232,237,245,0.16)', on ? 1.8 : 1, dash) })
        }
        for (const n of t.fallback ? [...t.chain, t.fallback] : t.chain) {
          const c = s.project(at(i, n))
          items.push({ z: n.y * 100 + 20 + c.z, run: () => box(i, n, on) })
        }
      })
      items.sort((a, b) => a.z - b.z).forEach(i => i.run())

      // names: the chosen tree gets a label per node, the others their name
      const t = TREES[st.i], right = s.w > 520
      for (const n of t.fallback ? [...t.chain, t.fallback] : t.chain) {
        const side = n.left ? -1 : 1
        const c = s.project([at(st.i, n)[0] + side * 0.24, at(st.i, n)[1], n.z])
        text(ctx, right ? n.name : n.name.replace(' in ', ', '), c.x + side * 6, c.y, '#ffffff', right ? 13 : 11.5, n.left ? 'right' : 'left', 600)
      }
      TREES.forEach((o, i) => {
        if (i === st.i || !right) return
        const topY = Math.max(...o.chain.map(n => n.y))
        const c = s.project([xOf(i), topY + 0.33, 0])
        text(ctx, o.key, c.x, c.y, 'rgba(170,182,200,0.8)', 12)
      })

      // the token
      if (e.carry !== 'none') {
        const a = at(st.i, e.a), b = at(st.i, e.b)
        const p = s.project([0, 1, 2].map(k => a[k] + (b[k] - a[k]) * ease))
        const color = { res: '#6db3ff', cor: '#f7a24b', bad: '#ff6b6b' }[e.carry]
        const r = Math.max(6, 0.075 * p.k)
        ctx.beginPath()
        ctx.arc(p.x, p.y, r * 1.9, 0, 7)
        ctx.globalAlpha = 0.25
        ctx.fillStyle = color
        ctx.fill()
        ctx.globalAlpha = 1
        ctx.beginPath()
        ctx.arc(p.x, p.y, r, 0, 7)
        ctx.fill()
        ctx.lineWidth = 1.5
        ctx.strokeStyle = '#0b1222'
        ctx.stroke()
      }
    }
    say()
    s.redraw()
  }

  // ---- start ---------------------------------------------------------------------------------
  const VIEWS = { trees, residual, wind, limit }
  const root = document.getElementById('views')
  const one = new URLSearchParams(window.location.search).get('view')
  if (one && Object.hasOwn(VIEWS, one)) {
    document.body.classList.add('embed')
    VIEWS[one](root)
  } else {
    Object.values(VIEWS).forEach(v => v(root))
  }
})()
