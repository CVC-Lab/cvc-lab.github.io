/* ============================================================================
 * Interactive 3D Allen Human Reference Atlas WebGL Explorer
 * CVC Lab / Oden Institute, The University of Texas at Austin
 * Zero external CDNs · Strict CSP (script-src 'self') · Safe DOM APIs only
 * ============================================================================ */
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
    children.flat(Infinity).forEach(c => {
      if (c === null || c === undefined || c === false) return
      node.append(typeof c === 'string' ? document.createTextNode(c) : c)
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
    children.flat(Infinity).forEach(c => {
      if (c === null || c === undefined || c === false) return
      node.append(typeof c === 'string' ? document.createTextNode(c) : c)
    })
    return node
  }

  /* ---- Plain-English Neuroanatomy Knowledge Base ---- */
  const ANATOMY_INFO = {
    putamen_L: {
      name: 'Left Putamen',
      short: 'L Putamen',
      group: 'striatum',
      role: 'Primary motor input hub of the left basal ganglia',
      plain: 'Receives dense dopamine fibers from the left substantia nigra and regulates smooth movement on the RIGHT side of the body. In Parkinson disease, posterior putamen dopamine loss typically begins asymmetrically (Marek et al., 2018; Scherfler et al., 2012).',
      measure: 'Measured directly by 123I-ioflupane DaT-SPECT specific binding ratio (S_L). Lower S_L makes signed asymmetry A = (S_R - S_L)/(S_R + S_L) positive, matching heavier right-body symptoms.',
      citation: 'Scherfler et al. (2012) Brain; Marek et al. (2018) Ann Clin Transl Neurol; Ozawa et al. (2026) Brain.'
    },
    putamen_R: {
      name: 'Right Putamen',
      short: 'R Putamen',
      group: 'striatum',
      role: 'Primary motor input hub of the right basal ganglia',
      plain: 'Receives dopamine projections from the right substantia nigra and coordinates voluntary movement on the LEFT side of the body. Keeping left and right putamen separate preserves mirror-image patient phenotypes that magnitude-only averages erase.',
      measure: 'Measured directly by DaT-SPECT specific binding ratio (S_R). Lower S_R makes signed asymmetry A negative, matching heavier left-body motor burden (L < 0).',
      citation: 'Fiorenzato et al. (2021) Neurology; Honhar et al. (2024) Mov Disord; Dzialas et al. (2025) Brain.'
    },
    caudate_L: {
      name: 'Caudate Nucleus (L / R)',
      short: 'Caudate',
      group: 'striatum',
      role: 'Associative and executive striatal nucleus',
      plain: 'Connects with prefrontal associative cortex to support cognitive flexibility and executive control. Dopamine loss usually affects the posterior putamen first before progressing into the caudate head.',
      measure: 'Secondary DaT-SPECT region tested in both PPMI and S4 (S4 OFF caudate r = 0.664; adding signed caudate to putamen lifted 12-month OOF Delta R^2 to 0.0198).',
      citation: 'Ozawa et al. (2026) Brain (left-putamen, right-putamen & bilateral-caudate SuStaIn paths).'
    },
    nigra_L: {
      name: 'Substantia Nigra (L / R)',
      short: 'Substantia Nigra',
      group: 'nigra',
      role: 'Midbrain source of nigrostriatal dopamine neurons',
      plain: 'Pigmented dopamine-producing neurons in the substantia nigra pars compacta send long ipsilateral axons upward to the putamen and caudate. Progressive loss of these neurons causes the striatal transporter drop seen on DaT-SPECT.',
      measure: 'Not directly quantified by clinical DaT-SPECT SBR; shown here as the anatomical origin of the schematic nigrostriatal projections to the striatum.',
      citation: 'Bloem, Okun & Klein (2021) Lancet; Morbelli et al. (2020) Eur J Nucl Med Mol Imaging.'
    },
    gpi_L: {
      name: 'Globus Pallidus Internus (GPi)',
      short: 'GPi',
      group: 'loop',
      role: 'Main inhibitory output gate of the basal ganglia',
      plain: 'Integrates direct ("go") and indirect ("no-go") striatal pathways and sends calibrated inhibition to the motor thalamus. Dopamine loss tilts this balance toward excessive inhibition, producing bradykinesia and rigidity.',
      measure: 'Anatomical reference structure showing how striatal dopamine imbalance propagates into cortical motor output.',
      citation: 'Lenglet et al. (2012) PLoS ONE (7T human basal ganglia connectome).'
    },
    thalamus_L: {
      name: 'Motor & Associative Thalamus (VA/VL/MD)',
      short: 'Thalamus',
      group: 'loop',
      role: 'Subcortical relay back to frontal and motor cortex',
      plain: 'Ventral anterior (VA) and ventral lateral (VL) nuclei relay basal-ganglia motor signals back up to the precentral gyrus, while the mediodorsal (MD) nucleus links the caudate with prefrontal associative regions.',
      measure: 'Reference circuit hub connecting striatal imaging findings to cortical and limb motor signs.',
      citation: 'Lenglet et al. (2012) PLoS ONE; Ding et al. (2020) Allen Human Reference Atlas.'
    },
    motor_L: {
      name: 'Primary Motor Cortex (Precentral Gyrus)',
      short: 'Motor Cortex',
      group: 'cortex',
      role: 'Origin of crossed corticospinal motor commands',
      plain: 'Upper motor neurons descend from the precentral gyrus and cross the midline in the brainstem (pyramidal decussation). That midline crossing explains why left-brain putamen depletion drives right-side limb slowness, rigidity and tremor.',
      measure: 'Bedside motor output is quantified across 11 matched right- and left-body MDS-UPDRS Part III item pairs (Goetz et al., 2008).',
      citation: 'Goetz et al. (2008) Mov Disord; Postuma et al. (2015) Mov Disord.'
    }
  }

  /* ---- Real Patient & Study Presets ---- */
  const PRESETS = {
    A: {
      id: 'A',
      label: 'Case A · R-Body Concordant',
      tag: 'Concordant (+ / +)',
      tone: 'teal',
      leftSbr: 0.62,
      rightSbr: 1.07,
      aVal: 0.266,
      lVal: 0.100,
      motorL: 9,
      motorR: 11,
      total: 31,
      missingDat: false,
      summary: 'Lower LEFT putamen binding (0.62 vs 1.07, A = +0.266) matches heavier RIGHT-body motor burden (11 vs 9, L0 = +0.100). Mirror twin of Case B that unsigned models erase.'
    },
    B: {
      id: 'B',
      label: 'Case B · Mirror L-Body',
      tag: 'Concordant (- / -)',
      tone: 'teal',
      leftSbr: 1.26,
      rightSbr: 0.56,
      aVal: -0.385,
      lVal: -0.500,
      motorL: 6,
      motorR: 2,
      total: 12,
      missingDat: false,
      summary: 'Lower RIGHT putamen binding (0.56 vs 1.26, A = -0.385) matches heavier LEFT-body signs (6 vs 2, L0 = -0.500). Signed imaging shifted the 12-month forecast to -0.472 (realized -0.500).'
    },
    C: {
      id: 'C',
      label: 'Case C · Balanced Scan',
      tag: 'Near-Symmetric Scan',
      tone: 'amber',
      leftSbr: 0.58,
      rightSbr: 0.57,
      aVal: -0.009,
      lVal: 0.833,
      motorL: 1,
      motorR: 11,
      total: 17,
      missingDat: false,
      summary: 'Nearly equal bilateral putamen loss (0.58 vs 0.57, A = -0.009) despite strongly right-lateralized exam (L0 = +0.833). One year later, symptoms became tied (L12 = 0.000).'
    },
    D: {
      id: 'D',
      label: 'Case D · Scan-Exam Conflict',
      tag: 'Opposing Signs (+ / -)',
      tone: 'brick',
      leftSbr: 0.15,
      rightSbr: 0.76,
      aVal: 0.670,
      lVal: -0.143,
      motorL: 12,
      motorR: 9,
      total: 27,
      missingDat: false,
      summary: 'Severe LEFT putamen depletion (0.15 vs 0.76, A = +0.670) opposes left-heavier exam (L0 = -0.143), echoing Scherfler et al. (2012). Across PPMI, opposing signs halve 12-month side persistence (OR = 0.491).'
    },
    P1A: {
      id: 'P1A',
      label: 'P1-A · DaT + MoCA Observed',
      tag: 'Paper 1 · Complete Imaging',
      tone: 'teal',
      leftSbr: 0.96,
      rightSbr: 0.71,
      aVal: -0.150,
      lVal: -1.000,
      motorL: 4,
      motorR: 0,
      total: 10,
      missingDat: false,
      summary: 'Motor total 10 with same-month DaT-SPECT (right putamen 0.71 < left 0.96, matching 4 left-body motor points) and MoCA 19/30, without fluid assays or LEDD log.'
    },
    P1B: {
      id: 'P1B',
      label: 'P1-B · DaT-SPECT Missing',
      tag: 'Paper 1 · Unmeasured Scan',
      tone: 'amber',
      leftSbr: null,
      rightSbr: null,
      aVal: 0.0,
      lVal: 0.875,
      motorL: 0.5,
      motorR: 7.5,
      total: 11,
      missingDat: true,
      summary: 'Almost identical motor total (11) with right-sided signs, MoCA 25/30, active LEDD 1,300 mg/day, NfL and 14-month-old GCase, yet NO pre-cutoff DaT-SPECT scan. Missing stays neutral, never imputed as normal.'
    }
  }

  /* ---- 3D Math Helpers ---- */
  function mat4Mul(a, b) {
    const o = new Float32Array(16)
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 4; r++) {
        o[c * 4 + r] =
          a[0 * 4 + r] * b[c * 4 + 0] +
          a[1 * 4 + r] * b[c * 4 + 1] +
          a[2 * 4 + r] * b[c * 4 + 2] +
          a[3 * 4 + r] * b[c * 4 + 3]
      }
    }
    return o
  }

  function mat4Perspective(fovRad, aspect, near, far) {
    const f = 1 / Math.tan(fovRad / 2)
    const nf = 1 / (near - far)
    return new Float32Array([
      f / aspect, 0, 0, 0,
      0, f, 0, 0,
      0, 0, (far + near) * nf, -1,
      0, 0, 2 * far * near * nf, 0
    ])
  }

  function mat4RotY(rad) {
    const c = Math.cos(rad)
    const s = Math.sin(rad)
    return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1])
  }

  function mat4RotX(rad) {
    const c = Math.cos(rad)
    const s = Math.sin(rad)
    return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1])
  }

  function mat4Translate(x, y, z) {
    return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1])
  }

  function transformPoint(m, p) {
    const x = p[0], y = p[1], z = p[2]
    const w = m[3] * x + m[7] * y + m[11] * z + m[15]
    return [
      (m[0] * x + m[4] * y + m[8] * z + m[12]) / (w || 1),
      (m[1] * x + m[5] * y + m[9] * z + m[13]) / (w || 1),
      (m[2] * x + m[6] * y + m[10] * z + m[14]) / (w || 1),
      w
    ]
  }

  function computeMeshBuffers(structObj, scale) {
    const rawV = structObj.v
    const rawT = structObj.t
    const nV = rawV.length / 3
    const pos = new Float32Array(rawV.length)
    const norm = new Float32Array(rawV.length)
    for (let i = 0; i < rawV.length; i++) pos[i] = rawV[i] / scale
    const idx = new Uint16Array(rawT.length)
    for (let i = 0; i < rawT.length; i += 3) {
      const i0 = rawT[i], i1 = rawT[i + 1], i2 = rawT[i + 2]
      idx[i] = i0; idx[i + 1] = i1; idx[i + 2] = i2
      const ax = pos[i0 * 3], ay = pos[i0 * 3 + 1], az = pos[i0 * 3 + 2]
      const bx = pos[i1 * 3] - ax, by = pos[i1 * 3 + 1] - ay, bz = pos[i1 * 3 + 2] - az
      const cx = pos[i2 * 3] - ax, cy = pos[i2 * 3 + 1] - ay, cz = pos[i2 * 3 + 2] - az
      const nx = by * cz - bz * cy
      const ny = bz * cx - bx * cz
      const nz = bx * cy - by * cx
      norm[i0 * 3] += nx; norm[i0 * 3 + 1] += ny; norm[i0 * 3 + 2] += nz
      norm[i1 * 3] += nx; norm[i1 * 3 + 1] += ny; norm[i1 * 3 + 2] += nz
      norm[i2 * 3] += nx; norm[i2 * 3 + 1] += ny; norm[i2 * 3 + 2] += nz
    }
    for (let i = 0; i < nV; i++) {
      const nx = norm[i * 3], ny = norm[i * 3 + 1], nz = norm[i * 3 + 2]
      const len = Math.hypot(nx, ny, nz) || 1
      norm[i * 3] = nx / len; norm[i * 3 + 1] = ny / len; norm[i * 3 + 2] = nz / len
    }
    return { pos, norm, idx, centroid: structObj.c.slice() }
  }

  function sampleQuadratic3D(p0, p1, p2, steps) {
    const pts = []
    for (let i = 0; i <= steps; i++) {
      const t = i / steps
      const u = 1 - t
      pts.push([
        u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0],
        u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1],
        u * u * p0[2] + 2 * u * t * p1[2] + t * t * p2[2]
      ])
    }
    return pts
  }

  function lerpColor(c1, c2, t) {
    const k = Math.max(0, Math.min(1, t))
    return [
      c1[0] + (c2[0] - c1[0]) * k,
      c1[1] + (c2[1] - c1[1]) * k,
      c1[2] + (c2[2] - c1[2]) * k
    ]
  }

  /* ---- WebGL Renderer Class ---- */
  function createWebGLRenderer(canvas, meshes) {
    if (typeof window.WebGLRenderingContext === 'undefined') return null
    let gl = null
    try {
      gl = canvas.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: false })
    } catch (_) {
      gl = null
    }
    if (!gl) return null

    const vsSrc = `
      attribute vec3 aPos;
      attribute vec3 aNorm;
      uniform mat4 uMVP;
      uniform mat4 uModelView;
      varying vec3 vNorm;
      varying vec3 vViewPos;
      varying vec3 vObjPos;
      void main() {
        vec4 mv = uModelView * vec4(aPos, 1.0);
        vViewPos = -mv.xyz;
        vNorm = normalize(mat3(uModelView) * aNorm);
        vObjPos = aPos;
        gl_Position = uMVP * vec4(aPos, 1.0);
      }
    `
    const fsSrc = `
      precision mediump float;
      uniform vec3 uColor;
      uniform float uAlpha;
      uniform float uEmissive;
      uniform float uRim;
      uniform float uClipZ;
      varying vec3 vNorm;
      varying vec3 vViewPos;
      varying vec3 vObjPos;
      void main() {
        if (vObjPos.z > uClipZ) discard;
        vec3 N = normalize(gl_FrontFacing ? vNorm : -vNorm);
        vec3 V = normalize(vViewPos);
        vec3 L1 = normalize(vec3(0.55, 0.72, 0.85));
        vec3 L2 = normalize(vec3(-0.65, -0.30, 0.45));
        float d1 = max(dot(N, L1), 0.0);
        float d2 = max(dot(N, L2), 0.0) * 0.35;
        vec3 H = normalize(L1 + V);
        float spec = pow(max(dot(N, H), 0.0), 28.0) * 0.38;
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.4);
        vec3 col = uColor * (0.28 + 0.72 * (d1 + d2)) + vec3(spec) + uColor * uEmissive;
        col += vec3(0.85, 0.94, 1.0) * fresnel * uRim;
        float alpha = clamp(uAlpha + fresnel * uRim * 0.42, 0.0, 1.0);
        gl_FragColor = vec4(col, alpha);
      }
    `

    function compile(type, src) {
      const sh = gl.createShader(type)
      gl.shaderSource(sh, src)
      gl.compileShader(sh)
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) return null
      return sh
    }
    const vs = compile(gl.VERTEX_SHADER, vsSrc)
    const fs = compile(gl.FRAGMENT_SHADER, fsSrc)
    if (!vs || !fs) return null
    const prog = gl.createProgram()
    gl.attachShader(prog, vs)
    gl.attachShader(prog, fs)
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null

    const loc = {
      aPos: gl.getAttribLocation(prog, 'aPos'),
      aNorm: gl.getAttribLocation(prog, 'aNorm'),
      uMVP: gl.getUniformLocation(prog, 'uMVP'),
      uModelView: gl.getUniformLocation(prog, 'uModelView'),
      uColor: gl.getUniformLocation(prog, 'uColor'),
      uAlpha: gl.getUniformLocation(prog, 'uAlpha'),
      uEmissive: gl.getUniformLocation(prog, 'uEmissive'),
      uRim: gl.getUniformLocation(prog, 'uRim'),
      uClipZ: gl.getUniformLocation(prog, 'uClipZ')
    }

    const gpuMeshes = {}
    Object.entries(meshes).forEach(([k, m]) => {
      const vb = gl.createBuffer()
      gl.bindBuffer(gl.ARRAY_BUFFER, vb)
      gl.bufferData(gl.ARRAY_BUFFER, m.pos, gl.STATIC_DRAW)
      const nb = gl.createBuffer()
      gl.bindBuffer(gl.ARRAY_BUFFER, nb)
      gl.bufferData(gl.ARRAY_BUFFER, m.norm, gl.STATIC_DRAW)
      const ib = gl.createBuffer()
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib)
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.idx, gl.STATIC_DRAW)
      gpuMeshes[k] = { vb, nb, ib, count: m.idx.length }
    })

    return {
      render(mv, mvp, drawList) {
        const w = canvas.width
        const hgt = canvas.height
        gl.viewport(0, 0, w, hgt)
        gl.clearColor(0, 0, 0, 0)
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
        gl.useProgram(prog)
        gl.uniformMatrix4fv(loc.uMVP, false, mvp)
        gl.uniformMatrix4fv(loc.uModelView, false, mv)
        gl.enable(gl.DEPTH_TEST)
        gl.enable(gl.BLEND)
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)

        drawList.forEach(item => {
          const gm = gpuMeshes[item.key]
          if (!gm) return
          gl.depthMask(item.transparent ? false : true)
          gl.bindBuffer(gl.ARRAY_BUFFER, gm.vb)
          gl.enableVertexAttribArray(loc.aPos)
          gl.vertexAttribPointer(loc.aPos, 3, gl.FLOAT, false, 0, 0)
          gl.bindBuffer(gl.ARRAY_BUFFER, gm.nb)
          gl.enableVertexAttribArray(loc.aNorm)
          gl.vertexAttribPointer(loc.aNorm, 3, gl.FLOAT, false, 0, 0)
          gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gm.ib)
          gl.uniform3fv(loc.uColor, item.color)
          gl.uniform1f(loc.uAlpha, item.alpha)
          gl.uniform1f(loc.uEmissive, item.emissive || 0)
          gl.uniform1f(loc.uRim, item.rim || 0.25)
          gl.uniform1f(loc.uClipZ, item.clipZ !== undefined ? item.clipZ : 2.0)
          gl.drawElements(gl.TRIANGLES, gm.count, gl.UNSIGNED_SHORT, 0)
        })
        gl.depthMask(true)
      }
    }
  }

  /* ---- Main Mount Initializer ---- */
  function initBrainWebGLExplorer(mount) {
    const atlas = window.ALLEN_BRAIN_3D
    if (!atlas || !atlas.structures) return

    const mode = mount.dataset.brainMode || 'hub'
    const defaultPreset = mode === 'paper1' ? 'P1A' : 'A'

    const meshes = {}
    Object.entries(atlas.structures).forEach(([k, s]) => {
      meshes[k] = computeMeshBuffers(s, atlas.scale || 1000)
    })

    const state = {
      yaw: 0.36,
      pitch: 0.16,
      zoom: 2.85,
      autoRotate: !isReducedMotion(),
      showCortex: true,
      showCircuits: true,
      showLabels: true,
      clipZ: 1.25,
      signMode: 'signed', // 'signed' | 'unsigned'
      asymmetryA: PRESETS[defaultPreset].aVal,
      motorL: PRESETS[defaultPreset].lVal,
      missingDat: PRESETS[defaultPreset].missingDat,
      activePreset: defaultPreset,
      selectedStructure: 'putamen_L',
      pulsePhase: 0
    }

    const CAMERA_PRESETS = [
      { id: 'oblique', label: '3D Oblique', yaw: 0.36, pitch: 0.16, zoom: 2.85 },
      { id: 'coronal', label: 'Coronal (Front)', yaw: 0.0, pitch: 0.04, zoom: 2.75 },
      { id: 'axial', label: 'Axial (Top)', yaw: 0.0, pitch: 1.38, zoom: 2.80 },
      { id: 'sagittal', label: 'Sagittal (Left)', yaw: -1.52, pitch: 0.06, zoom: 2.85 }
    ]

    /* ---- Build DOM Strictly via createElement (Safe DOM APIs only) ---- */
    mount.replaceChildren()
    mount.classList.add('brain3d-root')

    // Top control ribbon: presets + sign toggle
    const presetRow = h('div', { className: 'brain3d-preset-bar', role: 'tablist', 'aria-label': 'Real patient and anatomical presets' })
    const presetKeys = mode === 'paper1' ? ['P1A', 'P1B', 'A', 'D'] : ['A', 'B', 'C', 'D', 'P1A', 'P1B']
    const presetButtons = {}
    presetKeys.forEach(pk => {
      const p = PRESETS[pk]
      const btn = h('button', {
        type: 'button',
        className: 'brain3d-chip',
        role: 'tab',
        'aria-selected': String(pk === state.activePreset),
        'data-brain-preset': pk,
        textContent: p.label
      })
      btn.addEventListener('click', () => applyPreset(pk))
      presetButtons[pk] = btn
      presetRow.append(btn)
    })

    // Stage container: WebGL canvas + SVG interactive HUD overlay (zero inline styles!)
    const canvas = h('canvas', {
      className: 'brain3d-canvas',
      width: '720',
      height: '460',
      'aria-label': 'Interactive 3D Allen Human Reference Atlas brain viewer showing putamen, caudate, substantia nigra, thalamus and motor cortex'
    })
    const overlay = svgEl('svg', {
      class: 'brain3d-overlay',
      viewBox: '0 0 720 460',
      role: 'img',
      'aria-label': 'Interactive 3D anatomical annotations and nigrostriatal pathway overlay'
    })

    const stageWrap = h('div', { className: 'brain3d-stage-wrap' }, canvas, overlay)

    // Camera & Layer toolbar below stage
    const camGroup = h('div', { className: 'brain3d-tool-group', 'aria-label': 'Camera view presets' })
    CAMERA_PRESETS.forEach(cp => {
      const b = h('button', {
        type: 'button',
        className: 'brain3d-tool-btn',
        'data-cam': cp.id,
        textContent: cp.label
      })
      b.addEventListener('click', () => {
        state.yaw = cp.yaw
        state.pitch = cp.pitch
        state.zoom = cp.zoom
        state.autoRotate = false
        syncToolbar()
        drawFrame()
      })
      camGroup.append(b)
    })

    const btnRotate = h('button', { type: 'button', className: 'brain3d-tool-btn', 'data-toggle': 'rotate', 'aria-pressed': String(state.autoRotate), textContent: 'Orbit' })
    const btnCortex = h('button', { type: 'button', className: 'brain3d-tool-btn', 'data-toggle': 'cortex', 'aria-pressed': String(state.showCortex), textContent: 'Glass Cortex' })
    const btnCircuits = h('button', { type: 'button', className: 'brain3d-tool-btn', 'data-toggle': 'circuits', 'aria-pressed': String(state.showCircuits), textContent: 'Pathways' })
    const btnLabels = h('button', { type: 'button', className: 'brain3d-tool-btn', 'data-toggle': 'labels', 'aria-pressed': String(state.showLabels), textContent: '3D Pins' })

    btnRotate.addEventListener('click', () => { state.autoRotate = !state.autoRotate; syncToolbar() })
    btnCortex.addEventListener('click', () => { state.showCortex = !state.showCortex; syncToolbar(); drawFrame() })
    btnCircuits.addEventListener('click', () => { state.showCircuits = !state.showCircuits; syncToolbar(); drawFrame() })
    btnLabels.addEventListener('click', () => { state.showLabels = !state.showLabels; syncToolbar(); drawFrame() })

    const layerGroup = h('div', { className: 'brain3d-tool-group', 'aria-label': 'Display layers' }, btnRotate, btnCortex, btnCircuits, btnLabels)
    const toolbar = h('div', { className: 'brain3d-toolbar' }, camGroup, layerGroup)

    // Interactive Asymmetry & Slice Sliders + Keep/Drop Sign Toggle
    const btnKeepSign = h('button', { type: 'button', className: 'brain3d-mode-btn', 'aria-pressed': 'true', 'data-sign-mode': 'signed', textContent: 'Keep Sign (A)' })
    const btnDropSign = h('button', { type: 'button', className: 'brain3d-mode-btn', 'aria-pressed': 'false', 'data-sign-mode': 'unsigned', textContent: 'Drop Sign (|A|)' })
    btnKeepSign.addEventListener('click', () => { state.signMode = 'signed'; syncSignButtons(); updateReadouts(); drawFrame() })
    btnDropSign.addEventListener('click', () => { state.signMode = 'unsigned'; syncSignButtons(); updateReadouts(); drawFrame() })
    const signSwitch = h('div', { className: 'brain3d-sign-switch', role: 'group', 'aria-label': 'Imaging representation mode' }, btnKeepSign, btnDropSign)

    const asymOut = h('output', { className: 'brain3d-out', textContent: '+0.27' })
    const asymSlider = h('input', {
      type: 'range',
      min: '-0.70',
      max: '0.70',
      step: '0.01',
      value: String(state.asymmetryA),
      'aria-label': 'Signed putamen asymmetry A from negative 0.70 to positive 0.70'
    })
    asymSlider.addEventListener('input', () => {
      state.asymmetryA = Number(asymSlider.value)
      state.missingDat = false
      state.motorL = Math.max(-1, Math.min(1, state.asymmetryA * 1.45))
      state.activePreset = null
      Object.values(presetButtons).forEach(b => b.setAttribute('aria-selected', 'false'))
      updateReadouts()
      drawFrame()
    })

    const sliceOut = h('output', { className: 'brain3d-out', textContent: 'Full' })
    const sliceSlider = h('input', {
      type: 'range',
      min: '-0.40',
      max: '1.25',
      step: '0.05',
      value: String(state.clipZ),
      'aria-label': 'Coronal 3D depth slicer plane'
    })
    sliceSlider.addEventListener('input', () => {
      state.clipZ = Number(sliceSlider.value)
      sliceOut.textContent = state.clipZ >= 1.15 ? 'Full' : 'Z ' + state.clipZ.toFixed(2)
      drawFrame()
    })

    const controlsBox = h(
      'div',
      { className: 'brain3d-controls' },
      h('div', { className: 'brain3d-control-head' }, h('strong', { textContent: 'Interactive Striatal Signal & Coronal Slicer' }), signSwitch),
      h('label', { className: 'brain3d-slider-row' }, h('span', { textContent: 'Putamen asymmetry A' }), asymSlider, asymOut),
      h('label', { className: 'brain3d-slider-row' }, h('span', { textContent: '3D Coronal slab slice' }), sliceSlider, sliceOut)
    )

    const leftCol = h('div', { className: 'brain3d-left' }, stageWrap, toolbar, controlsBox)

    /* ---- Right Inspector Panel: Live Biological Readout + Clickable Structure Explainer ---- */
    const statusBadge = h('span', { className: 'brain3d-badge' })
    const readoutHeadline = h('h3', { className: 'brain3d-panel-title' })
    const readoutSummary = h('p', { className: 'brain3d-panel-body' })
    const kpiGrid = h('div', { className: 'brain3d-kpi-grid' })

    const structTabs = h('div', { className: 'brain3d-struct-tabs', role: 'tablist', 'aria-label': 'Inspect 3D brain structures' })
    const structButtons = {}
    Object.entries(ANATOMY_INFO).forEach(([key, info]) => {
      const b = h('button', {
        type: 'button',
        className: 'brain3d-struct-btn',
        role: 'tab',
        'aria-selected': String(key === state.selectedStructure),
        'data-struct': key,
        textContent: info.short
      })
      b.addEventListener('click', () => selectStructure(key))
      structButtons[key] = b
      structTabs.append(b)
    })

    const structTitle = h('h4', { className: 'brain3d-struct-title' })
    const structRole = h('p', { className: 'brain3d-struct-role' })
    const structPlain = h('p', { className: 'brain3d-struct-text' })
    const structMeasure = h('p', { className: 'brain3d-struct-measure' })
    const structCite = h('p', { className: 'brain3d-struct-cite' })
    const structCard = h('div', { className: 'brain3d-struct-card' }, structTitle, structRole, structPlain, structMeasure, structCite)

    const attrib = h('p', {
      className: 'brain3d-attrib',
      textContent: 'Real 3D reference meshes from NIH 3D Human Reference Atlas (3DPX-020960 v1 · Allen Human Reference Atlas 3D 2020, CC BY 4.0). Drag to rotate; click any pin or structure button to inspect.'
    })

    const rightCol = h(
      'div',
      { className: 'brain3d-panel' },
      statusBadge,
      readoutHeadline,
      readoutSummary,
      kpiGrid,
      h('p', { className: 'brain3d-subhead', textContent: 'Click a 3D brain structure to inspect' }),
      structTabs,
      structCard,
      attrib
    )

    const grid = h('div', { className: 'brain3d-grid' }, leftCol, rightCol)
    mount.append(presetRow, grid)

    /* ---- Pointer Orbit & Wheel Zoom ---- */
    let dragging = false
    let lastX = 0
    let lastY = 0
    stageWrap.addEventListener('pointerdown', ev => {
      if (ev.target && ev.target.closest && ev.target.closest('.brain3d-pin')) return
      dragging = true
      lastX = ev.clientX
      lastY = ev.clientY
      state.autoRotate = false
      syncToolbar()
    })
    window.addEventListener('pointermove', ev => {
      if (!dragging) return
      const dx = ev.clientX - lastX
      const dy = ev.clientY - lastY
      lastX = ev.clientX
      lastY = ev.clientY
      state.yaw += dx * 0.0085
      state.pitch = Math.max(-1.45, Math.min(1.45, state.pitch + dy * 0.0085))
      drawFrame()
    })
    window.addEventListener('pointerup', () => { dragging = false })
    stageWrap.addEventListener('wheel', ev => {
      ev.preventDefault()
      state.zoom = Math.max(1.85, Math.min(4.2, state.zoom + ev.deltaY * 0.002))
      drawFrame()
    }, { passive: false })

    function syncToolbar() {
      btnRotate.setAttribute('aria-pressed', String(state.autoRotate))
      btnCortex.setAttribute('aria-pressed', String(state.showCortex))
      btnCircuits.setAttribute('aria-pressed', String(state.showCircuits))
      btnLabels.setAttribute('aria-pressed', String(state.showLabels))
    }

    function syncSignButtons() {
      btnKeepSign.setAttribute('aria-pressed', String(state.signMode === 'signed'))
      btnDropSign.setAttribute('aria-pressed', String(state.signMode === 'unsigned'))
    }

    function applyPreset(pk) {
      const p = PRESETS[pk]
      if (!p) return
      state.activePreset = pk
      state.asymmetryA = p.aVal
      state.motorL = p.lVal
      state.missingDat = p.missingDat
      asymSlider.value = String(p.aVal)
      Object.entries(presetButtons).forEach(([k, b]) => b.setAttribute('aria-selected', String(k === pk)))
      if (p.aVal > 0.03) selectStructure('putamen_L')
      else if (p.aVal < -0.03) selectStructure('putamen_R')
      updateReadouts()
      drawFrame()
    }

    function selectStructure(key) {
      if (!ANATOMY_INFO[key]) return
      state.selectedStructure = key
      Object.entries(structButtons).forEach(([k, b]) => b.setAttribute('aria-selected', String(k === key)))
      const info = ANATOMY_INFO[key]
      structTitle.textContent = info.name
      structRole.textContent = info.role
      structPlain.textContent = info.plain
      structMeasure.textContent = 'In our studies: ' + info.measure
      structCite.textContent = 'Literature: ' + info.citation
      drawFrame()
    }

    function makeKpi(label, value, tone) {
      return h(
        'div',
        { className: 'brain3d-kpi' + (tone ? ' is-' + tone : '') },
        h('span', { className: 'brain3d-kpi-label', textContent: label }),
        h('strong', { className: 'brain3d-kpi-val', textContent: value })
      )
    }

    function updateReadouts() {
      const A = state.asymmetryA
      const absA = Math.abs(A)
      const signed = state.signMode === 'signed'
      asymOut.textContent = state.missingDat ? 'Missing' : (signed ? (A >= 0 ? '+' : '') + A.toFixed(2) : '|' + absA.toFixed(2) + '|')

      const p = state.activePreset ? PRESETS[state.activePreset] : null
      if (state.missingDat) {
        statusBadge.className = 'brain3d-badge is-amber'
        statusBadge.textContent = 'DaT-SPECT UNMEASURED · NO IMAGING LOCALIZATION'
        readoutHeadline.textContent = 'Case P1-B: Missing scan stays neutral'
        readoutSummary.textContent = p.summary
        kpiGrid.replaceChildren(
          makeKpi('Putamen SBR', 'Missing', 'amber'),
          makeKpi('Motor Side (L0)', '+0.875 (Right)', 'teal'),
          makeKpi('Fluid / Meds', 'NfL + GCase · 1,300 mg', 'neutral')
        )
        return
      }

      if (!signed) {
        statusBadge.className = 'brain3d-badge is-brick'
        statusBadge.textContent = 'SIGN DROPPED · HEMISPHERE IDENTITY ERASED'
        readoutHeadline.textContent = 'Unsigned |A| = ' + absA.toFixed(3) + ' cannot tell left from right'
        readoutSummary.textContent = 'Dropping the sign merges mirror-image patients (like Cases A and B) into one indistinguishable number, cutting PPMI alignment from r = 0.676 to 0.206 and erasing S4 replication (0.551 to 0.058).'
        kpiGrid.replaceChildren(
          makeKpi('Unsigned |A|', absA.toFixed(3), 'brick'),
          makeKpi('PPMI Corr', 'r = 0.206 (from 0.676)', 'brick'),
          makeKpi('S4 OFF Corr', 'r = 0.058 (P = 0.672)', 'brick')
        )
        return
      }

      if (p) {
        statusBadge.className = 'brain3d-badge is-' + p.tone
        statusBadge.textContent = p.tag.toUpperCase()
        readoutHeadline.textContent = p.label
        readoutSummary.textContent = p.summary
        kpiGrid.replaceChildren(
          makeKpi('Signed Putamen A', (A >= 0 ? '+' : '') + A.toFixed(3), p.tone),
          makeKpi('Motor Laterality L0', (p.lVal >= 0 ? '+' : '') + p.lVal.toFixed(3), p.tone),
          makeKpi('Putamen SBR (L / R)', p.leftSbr.toFixed(2) + ' / ' + p.rightSbr.toFixed(2), 'neutral')
        )
      } else {
        const sideText = Math.abs(A) <= 0.03
          ? 'Near-symmetric bilateral putamen binding'
          : A > 0
            ? 'Lower LEFT putamen -> heavier RIGHT body'
            : 'Lower RIGHT putamen -> heavier LEFT body'
        statusBadge.className = 'brain3d-badge is-teal'
        statusBadge.textContent = 'SIGNED CONTRALATERAL RULE ACTIVE'
        readoutHeadline.textContent = sideText
        readoutSummary.textContent = 'Because corticospinal fibers cross the midline, lower dopamine-transporter binding in one putamen aligns with heavier motor signs on the opposite limbs (PPMI r = 0.676; S4 OFF r = 0.551).'
        kpiGrid.replaceChildren(
          makeKpi('Signed Putamen A', (A >= 0 ? '+' : '') + A.toFixed(3), 'teal'),
          makeKpi('Expected Body Side', Math.abs(A) <= 0.03 ? 'Balanced' : (A > 0 ? 'Right-heavier' : 'Left-heavier'), 'teal'),
          makeKpi('PPMI / S4 Sign Corr', '0.676 / 0.551', 'neutral')
        )
      }
    }

    const renderer = createWebGLRenderer(canvas, meshes)

    function computeStructureVisuals() {
      const A = state.asymmetryA
      const signed = state.signMode === 'signed'
      const depletedCol = [0.85, 0.29, 0.24] // Crimson / clinical rust
      const healthyCol = [0.09, 0.64, 0.58]  // Dopaminergic teal
      const neutralCol = [0.54, 0.60, 0.65]  // Neutral slate
      const highlightBoost = key => (state.selectedStructure === key ? 0.34 : 0.0)

      let putLCol = neutralCol
      let putRCol = neutralCol
      if (!state.missingDat) {
        if (signed) {
          const strength = Math.min(1, Math.abs(A) / 0.45)
          if (A > 0.02) {
            putLCol = lerpColor(healthyCol, depletedCol, 0.35 + 0.65 * strength)
            putRCol = healthyCol
          } else if (A < -0.02) {
            putRCol = lerpColor(healthyCol, depletedCol, 0.35 + 0.65 * strength)
            putLCol = healthyCol
          } else {
            putLCol = [0.76, 0.58, 0.22]
            putRCol = [0.76, 0.58, 0.22]
          }
        } else {
          // Unsigned mode collapses both hemispheres to ambiguous uniform amber-gray
          const mag = Math.min(1, Math.abs(A) / 0.45)
          const uCol = lerpColor([0.52, 0.57, 0.62], [0.75, 0.56, 0.24], mag)
          putLCol = uCol
          putRCol = uCol
        }
      }

      const list = []
      // Opaque deep nuclei first
      list.push(
        { key: 'putamen_L', color: putLCol, alpha: 0.96, emissive: 0.14 + highlightBoost('putamen_L'), rim: 0.35, clipZ: state.clipZ },
        { key: 'putamen_R', color: putRCol, alpha: 0.96, emissive: 0.14 + highlightBoost('putamen_R'), rim: 0.35, clipZ: state.clipZ },
        { key: 'caudate_L', color: [0.22, 0.54, 0.72], alpha: 0.88, emissive: 0.06 + highlightBoost('caudate_L'), rim: 0.25, clipZ: state.clipZ },
        { key: 'caudate_R', color: [0.22, 0.54, 0.72], alpha: 0.88, emissive: 0.06 + highlightBoost('caudate_L'), rim: 0.25, clipZ: state.clipZ },
        { key: 'nigra_L', color: [0.88, 0.44, 0.14], alpha: 0.98, emissive: 0.22 + highlightBoost('nigra_L'), rim: 0.30, clipZ: state.clipZ },
        { key: 'nigra_R', color: [0.88, 0.44, 0.14], alpha: 0.98, emissive: 0.22 + highlightBoost('nigra_L'), rim: 0.30, clipZ: state.clipZ },
        { key: 'gpi_L', color: [0.58, 0.42, 0.68], alpha: 0.84, emissive: 0.08 + highlightBoost('gpi_L'), rim: 0.22, clipZ: state.clipZ },
        { key: 'gpi_R', color: [0.58, 0.42, 0.68], alpha: 0.84, emissive: 0.08 + highlightBoost('gpi_L'), rim: 0.22, clipZ: state.clipZ },
        { key: 'thalamus_L', color: [0.46, 0.56, 0.72], alpha: 0.65, emissive: 0.05 + highlightBoost('thalamus_L'), rim: 0.20, clipZ: state.clipZ },
        { key: 'thalamus_R', color: [0.46, 0.56, 0.72], alpha: 0.65, emissive: 0.05 + highlightBoost('thalamus_L'), rim: 0.20, clipZ: state.clipZ }
      )
      if (state.showCircuits) {
        list.push(
          { key: 'motor_L', color: [0.15, 0.60, 0.56], alpha: 0.34, emissive: 0.08 + highlightBoost('motor_L'), rim: 0.32, transparent: true, clipZ: state.clipZ },
          { key: 'motor_R', color: [0.15, 0.60, 0.56], alpha: 0.34, emissive: 0.08 + highlightBoost('motor_L'), rim: 0.32, transparent: true, clipZ: state.clipZ }
        )
      }
      if (state.showCortex) {
        list.push(
          { key: 'cortex_L', color: [0.70, 0.80, 0.88], alpha: 0.14, emissive: 0.02, rim: 0.55, transparent: true, clipZ: state.clipZ },
          { key: 'cortex_R', color: [0.70, 0.80, 0.88], alpha: 0.14, emissive: 0.02, rim: 0.55, transparent: true, clipZ: state.clipZ }
        )
      }
      return list
    }

    function projectToScreen(mvp, p3) {
      const ndc = transformPoint(mvp, p3)
      return {
        x: (ndc[0] * 0.5 + 0.5) * 720,
        y: (0.5 - ndc[1] * 0.5) * 460,
        z: ndc[2],
        visible: ndc[3] > 0.1
      }
    }

    function drawOverlay(mvp) {
      overlay.replaceChildren()

      // Fallback silhouette when WebGL is absent (e.g., headless JSDOM tests)
      if (!renderer) {
        ;['cortex_L', 'cortex_R', 'putamen_L', 'putamen_R', 'caudate_L', 'caudate_R', 'nigra_L', 'nigra_R'].forEach(k => {
          const m = meshes[k]
          if (!m) return
          const scr = projectToScreen(mvp, m.centroid)
          const r = k.startsWith('cortex') ? 105 : k.startsWith('putamen') ? 26 : k.startsWith('caudate') ? 18 : 11
          overlay.append(svgEl('circle', {
            cx: scr.x.toFixed(1),
            cy: scr.y.toFixed(1),
            r: String(r),
            class: 'brain3d-fallback-mesh is-' + k.split('_')[0]
          }))
        })
      }

      // Orientation compass: PATIENT RIGHT (+X) vs PATIENT LEFT (-X)
      const rEdge = projectToScreen(mvp, [0.88, 0.0, 0.0])
      const lEdge = projectToScreen(mvp, [-0.88, 0.0, 0.0])
      overlay.append(
        svgEl('text', { x: Math.max(46, Math.min(674, rEdge.x)).toFixed(1), y: '28', class: 'brain3d-compass', 'text-anchor': 'middle' }, 'PATIENT RIGHT'),
        svgEl('text', { x: Math.max(46, Math.min(674, lEdge.x)).toFixed(1), y: '28', class: 'brain3d-compass', 'text-anchor': 'middle' }, 'PATIENT LEFT')
      )

      // Animated 3D Nigrostriatal + Basal Ganglia Circuit Paths projected from real centroids
      if (state.showCircuits) {
        const paths = [
          { from: meshes.nigra_L.centroid, ctrl: [-0.24, -0.05, 0.16], to: meshes.putamen_L.centroid, side: 'L', kind: 'nigro' },
          { from: meshes.nigra_R.centroid, ctrl: [0.26, -0.05, 0.15], to: meshes.putamen_R.centroid, side: 'R', kind: 'nigro' },
          { from: meshes.putamen_L.centroid, ctrl: [-0.14, 0.04, 0.07], to: meshes.thalamus_L.centroid, side: 'L', kind: 'loop' },
          { from: meshes.thalamus_L.centroid, ctrl: [-0.28, 0.34, -0.03], to: meshes.motor_L.centroid, side: 'L', kind: 'loop' },
          { from: meshes.putamen_R.centroid, ctrl: [0.16, 0.04, 0.06], to: meshes.thalamus_R.centroid, side: 'R', kind: 'loop' },
          { from: meshes.thalamus_R.centroid, ctrl: [0.30, 0.34, -0.04], to: meshes.motor_R.centroid, side: 'R', kind: 'loop' }
        ]
        paths.forEach(tr => {
          const pts3 = sampleQuadratic3D(tr.from, tr.ctrl, tr.to, 14)
          const d = pts3
            .map((p, i) => {
              const s = projectToScreen(mvp, p)
              return (i === 0 ? 'M ' : 'L ') + s.x.toFixed(1) + ' ' + s.y.toFixed(1)
            })
            .join(' ')
          const depleted =
            !state.missingDat &&
            state.signMode === 'signed' &&
            ((tr.side === 'L' && state.asymmetryA > 0.03) || (tr.side === 'R' && state.asymmetryA < -0.03))
          overlay.append(svgEl('path', {
            d,
            class: 'brain3d-tract is-' + tr.kind + (depleted ? ' is-depleted' : '')
          }))
          // Moving dopaminergic / motor-loop action-potential bead
          if (!isReducedMotion()) {
            const speed = depleted ? 0.45 : 1.0
            const idx = Math.floor(((state.pulsePhase * speed) % 1) * (pts3.length - 1))
            const bead = projectToScreen(mvp, pts3[idx])
            overlay.append(svgEl('circle', {
              cx: bead.x.toFixed(1),
              cy: bead.y.toFixed(1),
              r: tr.kind === 'nigro' ? '4.2' : '3.2',
              class: 'brain3d-bead is-' + tr.kind + (depleted ? ' is-depleted' : '')
            }))
          }
        })
      }

      // Clickable 3D Anatomical Hotspot Pins
      if (state.showLabels) {
        const pins = [
          { key: 'putamen_L', pt: meshes.putamen_L.centroid, ox: -54, oy: 18 },
          { key: 'putamen_R', pt: meshes.putamen_R.centroid, ox: 54, oy: 18 },
          { key: 'caudate_L', pt: meshes.caudate_L.centroid, ox: -58, oy: -28 },
          { key: 'nigra_L', pt: meshes.nigra_L.centroid, ox: -56, oy: 34 },
          { key: 'thalamus_L', pt: meshes.thalamus_L.centroid, ox: 64, oy: -24 },
          { key: 'motor_L', pt: meshes.motor_L.centroid, ox: -62, oy: -24 }
        ]
        pins.forEach(pin => {
          const s = projectToScreen(mvp, pin.pt)
          if (!s.visible) return
          const active = state.selectedStructure === pin.key
          const lx = Math.max(58, Math.min(662, s.x + pin.ox))
          const ly = Math.max(46, Math.min(436, s.y + pin.oy))
          const g = svgEl('g', {
            class: 'brain3d-pin' + (active ? ' is-active' : ''),
            role: 'button',
            tabindex: '0',
            'data-pin': pin.key,
            'aria-label': 'Inspect ' + ANATOMY_INFO[pin.key].name
          })
          g.append(
            svgEl('line', { x1: s.x.toFixed(1), y1: s.y.toFixed(1), x2: lx.toFixed(1), y2: ly.toFixed(1), class: 'brain3d-pin-line' }),
            svgEl('circle', { cx: s.x.toFixed(1), cy: s.y.toFixed(1), r: active ? '6.5' : '4.8', class: 'brain3d-pin-dot' }),
            svgEl('rect', { x: (lx - 48).toFixed(1), y: (ly - 12).toFixed(1), width: '96', height: '22', rx: '11', class: 'brain3d-pin-pill' }),
            svgEl('text', { x: lx.toFixed(1), y: (ly + 3).toFixed(1), class: 'brain3d-pin-text', 'text-anchor': 'middle' }, ANATOMY_INFO[pin.key].short)
          )
          g.addEventListener('click', () => selectStructure(pin.key))
          g.addEventListener('keydown', ev => {
            if (ev.key === 'Enter' || ev.key === ' ') {
              ev.preventDefault()
              selectStructure(pin.key)
            }
          })
          overlay.append(g)
        })
      }

      // Bottom contralateral readout bar inside SVG
      const barText = state.missingDat
        ? 'DaT-SPECT unmeasured · Anatomical hemispheres shown neutrally'
        : state.signMode === 'unsigned'
          ? 'Sign dropped: |A| = ' + Math.abs(state.asymmetryA).toFixed(3) + ' (hemisphere identity erased)'
          : 'Contralateral rule: A = ' + (state.asymmetryA >= 0 ? '+' : '') + state.asymmetryA.toFixed(3) +
            ' · ' + (Math.abs(state.asymmetryA) <= 0.03 ? 'Near-symmetric striatum' : state.asymmetryA > 0 ? 'Left putamen lower -> Right limbs heavier' : 'Right putamen lower -> Left limbs heavier')
      overlay.append(
        svgEl('rect', { x: '16', y: '422', width: '688', height: '26', rx: '6', class: 'brain3d-hud-bar' }),
        svgEl('text', { x: '360', y: '439', class: 'brain3d-hud-text', 'text-anchor': 'middle' }, barText)
      )
    }

    function drawFrame() {
      const aspect = 720 / 460
      const proj = mat4Perspective((40 * Math.PI) / 180, aspect, 0.1, 20)
      const view = mat4Translate(0, -0.02, -state.zoom)
      const rot = mat4Mul(mat4RotX(state.pitch), mat4RotY(state.yaw))
      const mv = mat4Mul(view, rot)
      const mvp = mat4Mul(proj, mv)
      if (renderer) renderer.render(mv, mvp, computeStructureVisuals())
      drawOverlay(mvp)
    }

    // Smooth animation loop respecting global Pause Animations button
    let rafId = 0
    function tick() {
      if (!isReducedMotion()) {
        if (state.autoRotate) state.yaw += 0.0055
        state.pulsePhase = (state.pulsePhase + 0.014) % 1
        drawFrame()
      }
      rafId = window.requestAnimationFrame(tick)
    }

    document.addEventListener('pd-motion-change', () => {
      if (isReducedMotion()) {
        state.autoRotate = false
        syncToolbar()
      }
      drawFrame()
    })

    // Initialize state and first render
    selectStructure(state.selectedStructure)
    applyPreset(defaultPreset)
    syncToolbar()
    syncSignButtons()
    drawFrame()
    if (typeof window.requestAnimationFrame === 'function') {
      rafId = window.requestAnimationFrame(tick)
    }
    return () => window.cancelAnimationFrame(rafId)
  }

  /* ---- Interactive Plain-English Glossary & One-Click Copy BibTeX ---- */
  function initCitationTools() {
    document.querySelectorAll('[data-copy-bibtex]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-copy-bibtex')
        const pre = id ? document.getElementById(id) : null
        if (!pre) return
        const text = pre.textContent || ''
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          navigator.clipboard.writeText(text).then(() => {
            const orig = btn.textContent
            btn.textContent = 'Copied BibTeX'
            window.setTimeout(() => { btn.textContent = orig }, 1800)
          }).catch(() => {})
        }
      })
    })
  }

  function boot() {
    document.querySelectorAll('[data-brain-webgl]').forEach(initBrainWebGLExplorer)
    initCitationTools()
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot)
  else boot()
})()
