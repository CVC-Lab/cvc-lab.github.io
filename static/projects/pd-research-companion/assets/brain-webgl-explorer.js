/* ============================================================================
 * Interactive 3D Allen Human Reference Atlas WebGL Explorer
 * CVC Lab / Oden Institute, The University of Texas at Austin
 * Zero external CDNs · Strict CSP (script-src 'self') · Safe DOM APIs only
 * ============================================================================ */
;(() => {
  'use strict'

  const SVG_NS = 'http://www.w3.org/2000/svg'
  const STAGE_W = 760
  const STAGE_H = 470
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
      pinNote: 'Controls right limbs',
      group: 'striatum',
      radius: 0.14,
      role: 'Main motor input nucleus of the left basal ganglia',
      plain: 'Receives dense dopamine fibers from the left substantia nigra and helps coordinate smooth, effortless movement on the RIGHT side of the body. In early Parkinson disease, dopamine transporter loss usually begins asymmetrically in the posterior putamen.',
      measure: 'Measured directly by DaT-SPECT specific binding ratio (S_L). When S_L drops below S_R, signed asymmetry A = (S_R - S_L)/(S_R + S_L) turns positive and aligns with heavier right-body motor signs.',
      citation: 'Scherfler et al. (2012) Brain; Marek et al. (2018) Ann Clin Transl Neurol; Ozawa et al. (2026) Brain.'
    },
    putamen_R: {
      name: 'Right Putamen',
      short: 'R Putamen',
      pinNote: 'Controls left limbs',
      group: 'striatum',
      radius: 0.14,
      role: 'Main motor input nucleus of the right basal ganglia',
      plain: 'Receives dopamine projections from the right substantia nigra and supports voluntary movement on the LEFT side of the body. Keeping left and right putamen separate preserves mirror-image patient profiles that unsigned averages fold together.',
      measure: 'Measured directly by DaT-SPECT specific binding ratio (S_R). When S_R drops below S_L, signed asymmetry A turns negative and aligns with heavier left-body motor burden.',
      citation: 'Fiorenzato et al. (2021) Neurology; Honhar et al. (2024) Mov Disord; Dzialas et al. (2025) Brain.'
    },
    caudate_L: {
      name: 'Caudate Nucleus',
      short: 'Caudate',
      pinNote: 'Cognitive-executive loop',
      pairR: 'caudate_R',
      group: 'striatum',
      radius: 0.13,
      role: 'Associative and executive striatal nucleus',
      plain: 'Forms an anatomical loop with prefrontal cortex that supports planning, attention switching and cognitive flexibility. Dopamine loss in Parkinson disease typically reaches the caudate head later than the posterior putamen.',
      measure: 'Tracked alongside the putamen in both PPMI and S4 (S4 OFF caudate r = 0.664; adding signed caudate to signed putamen raised 12-month held-out ΔR² to +0.0198).',
      citation: 'Ozawa et al. (2026) Brain; Lenglet et al. (2012) PLoS ONE.'
    },
    nigra_L: {
      name: 'Substantia Nigra',
      short: 'Substantia Nigra',
      pinNote: 'Dopamine cell source',
      pairR: 'nigra_R',
      group: 'nigra',
      radius: 0.08,
      role: 'Midbrain origin of dopamine-producing neurons',
      plain: 'Dopamine neurons in the substantia nigra send long ascending axons up to the putamen and caudate on the same side of the brain. Gradual loss of these cells causes the drop in striatal transporter binding visible on DaT-SPECT.',
      measure: 'Shown here from the Allen Human Reference Atlas to illustrate where the ascending nigrostriatal dopamine fibers originate.',
      citation: 'Bloem, Okun & Klein (2021) Lancet; Morbelli et al. (2020) Eur J Nucl Med Mol Imaging.'
    },
    gpi_L: {
      name: 'Internal Globus Pallidus (GPi)',
      short: 'Internal Pallidum',
      pinNote: 'Basal-ganglia brake',
      pairR: 'gpi_R',
      group: 'loop',
      radius: 0.09,
      role: 'Inhibitory output gate of the motor basal ganglia',
      plain: 'Balances "go" and "brake" signals leaving the striatum before they reach the motor thalamus. When putamen dopamine falls, this output gate brakes the thalamus too strongly, slowing limb movement and increasing muscle stiffness.',
      measure: 'Reference atlas nucleus illustrating how striatal dopamine loss translates into slowed movement on the bedside motor exam.',
      citation: 'Lenglet et al. (2012) PLoS ONE (7T human basal ganglia connectome).'
    },
    thalamus_L: {
      name: 'Motor & Associative Thalamus',
      short: 'Thalamus',
      pinNote: 'Relay up to cortex',
      pairR: 'thalamus_R',
      group: 'loop',
      radius: 0.14,
      role: 'Central relay returning basal-ganglia signals to cortex',
      plain: 'Ventral anterior and ventral lateral thalamic nuclei carry calibrated motor signals back up to the primary motor cortex, closing the cortico-striato-thalamo-cortical loop.',
      measure: 'Reference circuit hub linking deep striatal imaging changes to cortical motor commands.',
      citation: 'Lenglet et al. (2012) PLoS ONE; Ding et al. (2020) Allen Human Reference Atlas.'
    },
    motor_L: {
      name: 'Primary Motor Cortex',
      short: 'Motor Cortex',
      pinNote: 'Sends crossed limb tract',
      pairR: 'motor_R',
      group: 'cortex',
      radius: 0.18,
      role: 'Cortical launchpad for crossed limb-movement commands',
      plain: 'Motor neurons leave the precentral gyrus, travel down into the lower brainstem and physically cross the midline (the pyramidal decussation). That crossing is why left-hemisphere dopamine depletion produces right-arm and right-leg motor signs.',
      measure: 'Its downstream output is scored clinically across 11 matched right- and left-limb MDS-UPDRS Part III items.',
      citation: 'Goetz et al. (2008) Mov Disord; Postuma et al. (2015) Mov Disord.'
    }
  }

  /* ---- Longitudinal Horizon Reference (1,204 PPMI landmarks, Paper 2) ---- */
  const HORIZONS = [
    { months: 0, label: 'Baseline (0m)', slope: null, dr2: null, retain: 1.0, note: 'At the baseline visit, signed putamen asymmetry tracks opposite-side limb burden across PPMI (r = 0.676) and OFF-state S4 (r = 0.551).' },
    { months: 12, label: '+12 Months', slope: '+0.0507', dr2: '+0.0176', retain: 0.80, note: 'One year later across 1,204 PPMI participants, each +0.10 baseline putamen asymmetry predicts +0.0507 motor laterality (ΔR² = +0.0176; fractional logit +0.0135).' },
    { months: 24, label: '+24 Months', slope: '+0.0370', dr2: '+0.0080', retain: 0.62, note: 'At two years (n = 901), baseline striatal direction still tracks limb balance (+0.0370 per 0.10 A; held-out ΔR² = +0.0080) as the less-affected hemisphere begins losing reserve.' },
    { months: 36, label: '+36 Months', slope: '+0.0242', dr2: '+0.0044', retain: 0.46, note: 'By three years (n = 682), the baseline directional slope eases to +0.0242 per 0.10 A (held-out ΔR² = +0.0044) as motor symptoms gradually become more bilateral.' }
  ]

  /* ---- Real Outcome-Blind Patient & Study Presets ---- */
  const PRESETS = {
    A: {
      id: 'A',
      label: 'Case A · Right-Body Match',
      tag: 'Scan & Exam Agree (+ / +)',
      tone: 'teal',
      leftSbr: 0.62,
      rightSbr: 1.07,
      aVal: 0.266,
      lVal: 0.100,
      l12Val: 0.000,
      motorL: 9,
      motorR: 11,
      total: 31,
      missingDat: false,
      summary: 'Lower left putamen binding (0.62 vs 1.07, A = +0.266) pairs naturally with heavier right-limb symptoms (11 vs 9, baseline laterality +0.100). One year later, both body sides balanced out (0.000).'
    },
    B: {
      id: 'B',
      label: 'Case B · Left-Body Mirror',
      tag: 'Mirror Agreement (- / -)',
      tone: 'teal',
      leftSbr: 1.26,
      rightSbr: 0.56,
      aVal: -0.385,
      lVal: -0.500,
      l12Val: -0.500,
      motorL: 6,
      motorR: 2,
      total: 12,
      missingDat: false,
      summary: 'The mirror twin of Case A: lower right putamen binding (0.56 vs 1.26, A = -0.385) pairs with heavier left-limb signs (6 vs 2, baseline laterality -0.500). At 12 months, signed imaging predicted -0.472 beside the actual -0.500 exam.'
    },
    C: {
      id: 'C',
      label: 'Case C · Balanced Scan',
      tag: 'Even Scan, Asymmetric Exam',
      tone: 'amber',
      leftSbr: 0.58,
      rightSbr: 0.57,
      aVal: -0.009,
      lVal: 0.833,
      l12Val: 0.000,
      motorL: 1,
      motorR: 11,
      total: 17,
      missingDat: false,
      summary: 'Left and right putamen binding are nearly identical (0.58 vs 0.57, A = -0.009), even though the bedside exam leans strongly right (11 vs 1, baseline laterality +0.833). By 12 months, both body sides had evened out (0.000).'
    },
    D: {
      id: 'D',
      label: 'Case D · Scan-Exam Conflict',
      tag: 'Opposing Directions (+ / -)',
      tone: 'brick',
      leftSbr: 0.15,
      rightSbr: 0.76,
      aVal: 0.670,
      lVal: -0.143,
      l12Val: 0.143,
      motorL: 12,
      motorR: 9,
      total: 27,
      missingDat: false,
      summary: 'Marked left putamen loss (0.15 vs 0.76, A = +0.670) points toward the right limbs, yet the baseline exam leans slightly left (12 vs 9, baseline laterality -0.143). Across PPMI, such conflict halves 12-month side stability (odds ratio 0.491); by +12 months this patient shifted to +0.143.'
    },
    P1A: {
      id: 'P1A',
      label: 'P1-A · Scan + MoCA Present',
      tag: 'Paper 1 · Localized Scan',
      tone: 'teal',
      leftSbr: 0.96,
      rightSbr: 0.71,
      aVal: -0.150,
      lVal: -1.000,
      l12Val: -0.820,
      motorL: 4,
      motorR: 0,
      total: 10,
      missingDat: false,
      summary: 'Baseline motor score 10 backed by a same-month DaT-SPECT scan (right putamen 0.71 < left 0.96, matching 4 left-body motor points) and MoCA 19/30, with fluid assays unmeasured.'
    },
    P1B: {
      id: 'P1B',
      label: 'P1-B · Scan Unmeasured',
      tag: 'Paper 1 · Missing Imaging',
      tone: 'amber',
      leftSbr: null,
      rightSbr: null,
      aVal: 0.0,
      lVal: 0.875,
      l12Val: 0.750,
      motorL: 0.5,
      motorR: 7.5,
      total: 11,
      missingDat: true,
      summary: 'Nearly identical total motor score (11) with right-limb signs, MoCA 25/30, NfL, a 14-month-old GCase assay and 1,300 mg/day levodopa, yet no DaT-SPECT scan on file. We keep missing imaging neutral rather than pretending it is normal.'
    }
  }

  /* ---- 3D Matrix Math ---- */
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

  function transformVec3(m, p) {
    return [
      m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12],
      m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13],
      m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]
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

  /* ---- Vertical Collision Resolver for Margin-Docked 3D Callouts ---- */
  function resolveVerticalSlots(items, minY, maxY, minGap) {
    if (!items.length) return
    items.sort((a, b) => a.sy - b.sy)
    items[0].slotY = Math.max(minY, Math.min(maxY, items[0].sy))
    for (let i = 1; i < items.length; i++) {
      items[i].slotY = Math.max(items[i].sy, items[i - 1].slotY + minGap)
    }
    if (items[items.length - 1].slotY > maxY) {
      items[items.length - 1].slotY = maxY
      for (let i = items.length - 2; i >= 0; i--) {
        items[i].slotY = Math.min(items[i].slotY, items[i + 1].slotY - minGap)
      }
    }
    for (let i = 0; i < items.length; i++) {
      items[i].slotY = Math.max(minY, Math.min(maxY, items[i].slotY))
    }
  }

  /* ---- WebGL Renderer ---- */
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
        gl.viewport(0, 0, canvas.width, canvas.height)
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
      yaw: 0.34,
      pitch: 0.16,
      zoom: 3.12,
      autoRotate: !isReducedMotion(),
      showCortex: true,
      showCircuits: true,
      showLabels: true,
      clipZ: 1.25,
      signMode: 'signed',
      horizonIdx: 0,
      asymmetryA: PRESETS[defaultPreset].aVal,
      motorL: PRESETS[defaultPreset].lVal,
      missingDat: PRESETS[defaultPreset].missingDat,
      activePreset: defaultPreset,
      selectedStructure: 'putamen_L',
      hoveredStructure: null,
      pulsePhase: 0
    }

    const CAMERA_PRESETS = [
      { id: 'oblique', label: '3D Oblique', yaw: 0.34, pitch: 0.16, zoom: 3.12 },
      { id: 'coronal', label: 'Front (Coronal)', yaw: 0.0, pitch: 0.04, zoom: 3.05 },
      { id: 'axial', label: 'Top (Axial)', yaw: 0.0, pitch: 1.38, zoom: 3.10 },
      { id: 'sagittal', label: 'Side (Sagittal)', yaw: -1.52, pitch: 0.06, zoom: 3.12 }
    ]

    mount.replaceChildren()
    mount.classList.add('brain3d-root')

    // Top preset bar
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

    // Stage container: WebGL canvas + synchronized SVG HUD overlay
    const canvas = h('canvas', {
      className: 'brain3d-canvas',
      width: String(STAGE_W),
      height: String(STAGE_H),
      'aria-label': 'Interactive 3D Allen Human Reference Atlas brain viewer with pinned structure annotations and crossed body motor pathway'
    })
    const overlay = svgEl('svg', {
      class: 'brain3d-overlay',
      viewBox: '0 0 ' + STAGE_W + ' ' + STAGE_H,
      role: 'img',
      'aria-label': 'Pinned 3D anatomical callouts and live crossed brain-to-body motor pathway'
    })

    const stageWrap = h('div', { className: 'brain3d-stage-wrap' }, canvas, overlay)

    // Camera & Layer toolbar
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

    const btnRotate = h('button', { type: 'button', className: 'brain3d-tool-btn', 'data-toggle': 'rotate', 'aria-pressed': String(state.autoRotate), textContent: 'Auto-Orbit' })
    const btnCortex = h('button', { type: 'button', className: 'brain3d-tool-btn', 'data-toggle': 'cortex', 'aria-pressed': String(state.showCortex), textContent: 'Glass Cortex' })
    const btnCircuits = h('button', { type: 'button', className: 'brain3d-tool-btn', 'data-toggle': 'circuits', 'aria-pressed': String(state.showCircuits), textContent: 'Neural Tracts' })
    const btnLabels = h('button', { type: 'button', className: 'brain3d-tool-btn', 'data-toggle': 'labels', 'aria-pressed': String(state.showLabels), textContent: 'Pinned Callouts' })

    btnRotate.addEventListener('click', () => { state.autoRotate = !state.autoRotate; syncToolbar() })
    btnCortex.addEventListener('click', () => { state.showCortex = !state.showCortex; syncToolbar(); drawFrame() })
    btnCircuits.addEventListener('click', () => { state.showCircuits = !state.showCircuits; syncToolbar(); drawFrame() })
    btnLabels.addEventListener('click', () => { state.showLabels = !state.showLabels; syncToolbar(); drawFrame() })

    const layerGroup = h('div', { className: 'brain3d-tool-group', 'aria-label': 'Display layers' }, btnRotate, btnCortex, btnCircuits, btnLabels)
    const toolbar = h('div', { className: 'brain3d-toolbar' }, camGroup, layerGroup)

    // Interactive Sign Toggle + 3-Year Longitudinal Horizon Bar + Sliders
    const btnKeepSign = h('button', { type: 'button', className: 'brain3d-mode-btn', 'aria-pressed': 'true', 'data-sign-mode': 'signed', textContent: 'Keep Sign (A)' })
    const btnDropSign = h('button', { type: 'button', className: 'brain3d-mode-btn', 'aria-pressed': 'false', 'data-sign-mode': 'unsigned', textContent: 'Drop Sign (|A|)' })
    btnKeepSign.addEventListener('click', () => { stopHorizonPlay(); state.signMode = 'signed'; syncSignButtons(); updateReadouts(); drawFrame() })
    btnDropSign.addEventListener('click', () => { stopHorizonPlay(); state.signMode = 'unsigned'; syncSignButtons(); updateReadouts(); drawFrame() })
    const signSwitch = h('div', { className: 'brain3d-sign-switch', role: 'group', 'aria-label': 'Imaging representation mode' }, btnKeepSign, btnDropSign)

    const horizonBtns = HORIZONS.map((hz, idx) => {
      const b = h('button', {
        type: 'button',
        className: 'brain3d-hz-btn',
        'aria-pressed': String(idx === 0),
        'data-horizon': String(hz.months),
        textContent: hz.label
      })
      b.addEventListener('click', () => {
        stopHorizonPlay()
        state.horizonIdx = idx
        syncHorizonButtons()
        updateReadouts()
        drawFrame()
      })
      return b
    })

    let horizonTimer = null
    const btnPlayHorizon = h('button', {
      type: 'button',
      className: 'brain3d-hz-play',
      'aria-pressed': 'false',
      textContent: 'Play 3-Yr Course'
    })
    function stopHorizonPlay() {
      if (horizonTimer !== null) {
        window.clearInterval(horizonTimer)
        horizonTimer = null
      }
      btnPlayHorizon.setAttribute('aria-pressed', 'false')
      btnPlayHorizon.textContent = 'Play 3-Yr Course'
    }
    btnPlayHorizon.addEventListener('click', () => {
      if (horizonTimer !== null) {
        stopHorizonPlay()
        return
      }
      state.horizonIdx = (state.horizonIdx + 1) % HORIZONS.length
      syncHorizonButtons()
      updateReadouts()
      drawFrame()
      if (isReducedMotion()) return
      btnPlayHorizon.setAttribute('aria-pressed', 'true')
      btnPlayHorizon.textContent = 'Pause 3-Yr'
      horizonTimer = window.setInterval(() => {
        state.horizonIdx = (state.horizonIdx + 1) % HORIZONS.length
        syncHorizonButtons()
        updateReadouts()
        drawFrame()
      }, 2300)
    })

    const horizonRow = h(
      'div',
      { className: 'brain3d-horizon-bar', role: 'group', 'aria-label': 'Longitudinal follow-up horizon from baseline to 36 months' },
      h('span', { className: 'brain3d-hz-label', textContent: 'Time horizon:' }),
      ...horizonBtns,
      btnPlayHorizon
    )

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
      stopHorizonPlay()
      state.asymmetryA = Number(asymSlider.value)
      state.missingDat = false
      state.motorL = Math.max(-1, Math.min(1, state.asymmetryA * 1.45))
      state.activePreset = null
      Object.values(presetButtons).forEach(b => b.setAttribute('aria-selected', 'false'))
      updateReadouts()
      drawFrame()
    })

    const sliceOut = h('output', { className: 'brain3d-out', textContent: 'Full brain' })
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
      sliceOut.textContent = state.clipZ >= 1.15 ? 'Full brain' : 'Slice ' + state.clipZ.toFixed(2)
      drawFrame()
    })

    const controlsBox = h(
      'div',
      { className: 'brain3d-controls' },
      h('div', { className: 'brain3d-control-head' }, h('strong', { textContent: 'Striatal Direction, 3-Year Course & Coronal Slicer' }), signSwitch),
      horizonRow,
      h('label', { className: 'brain3d-slider-row' }, h('span', { textContent: 'Putamen asymmetry A' }), asymSlider, asymOut),
      h('label', { className: 'brain3d-slider-row' }, h('span', { textContent: '3D coronal depth slice' }), sliceSlider, sliceOut)
    )

    const leftCol = h('div', { className: 'brain3d-left' }, stageWrap, toolbar, controlsBox)

    /* ---- Right Inspector Panel ---- */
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
      textContent: 'Reference 3D neuroanatomy adapted from the NIH 3D Human Reference Atlas (3DPX-020960 v1 · Allen Human Reference Atlas 3D 2020, CC BY 4.0); illustrates atlas nuclei rather than individual participant scans.'
    })

    const rightCol = h(
      'div',
      { className: 'brain3d-panel' },
      statusBadge,
      readoutHeadline,
      readoutSummary,
      kpiGrid,
      h('p', { className: 'brain3d-subhead', textContent: 'Regional neuroanatomy and how each structure is measured' }),
      structTabs,
      structCard,
      attrib
    )

    const grid = h('div', { className: 'brain3d-grid' }, leftCol, rightCol)
    mount.append(presetRow, grid)

    /* ---- Camera Matrices & 3D Picking ---- */
    function currentMatrices() {
      const aspect = STAGE_W / STAGE_H
      const proj = mat4Perspective((38 * Math.PI) / 180, aspect, 0.1, 20)
      // Shift 3D brain cleanly into the left-center brain zone (x ≈ 286 in 760px stage)
      const view = mat4Translate(-0.48, 0.03, -state.zoom)
      const rot = mat4Mul(mat4RotX(state.pitch), mat4RotY(state.yaw))
      const mv = mat4Mul(view, rot)
      const mvp = mat4Mul(proj, mv)
      return { rot, mv, mvp }
    }

    function projectToScreen(mvp, mv, p3) {
      const ndc = transformPoint(mvp, p3)
      const cam = transformVec3(mv, p3)
      return {
        x: (ndc[0] * 0.5 + 0.5) * STAGE_W,
        y: (0.5 - ndc[1] * 0.5) * STAGE_H,
        z: ndc[2],
        mvZ: cam[2],
        visible: ndc[3] > 0.1
      }
    }

    function pickStructureAtClientPoint(clientX, clientY) {
      const rect = stageWrap.getBoundingClientRect ? stageWrap.getBoundingClientRect() : null
      if (!rect || rect.width <= 0 || rect.height <= 0) return null
      const sx = ((clientX - rect.left) / rect.width) * STAGE_W
      const sy = ((clientY - rect.top) / rect.height) * STAGE_H
      if (sx > 565) return null
      const { mv, mvp } = currentMatrices()
      let bestKey = null
      let bestScore = Infinity
      Object.entries(ANATOMY_INFO).forEach(([infoKey, info]) => {
        const candidates = info.pairR ? [infoKey, info.pairR] : [infoKey]
        candidates.forEach(meshKey => {
          const m = meshes[meshKey]
          if (!m) return
          if (m.centroid[2] > state.clipZ + 0.02) return
          const scr = projectToScreen(mvp, mv, m.centroid)
          if (!scr.visible) return
          const hitRadius = (info.radius || 0.12) * (540 / state.zoom)
          const dist = Math.hypot(sx - scr.x, sy - scr.y)
          if (dist <= hitRadius) {
            // Prefer closer-to-cursor and front-most in camera space
            const score = dist - scr.mvZ * 14
            if (score < bestScore) {
              bestScore = score
              bestKey = infoKey
            }
          }
        })
      })
      return bestKey
    }

    /* ---- Pointer Orbit, Direct 3D Mesh Click Picking & Wheel Zoom ---- */
    let dragging = false
    let downX = 0
    let downY = 0
    let lastX = 0
    let lastY = 0
    let movedDist = 0

    stageWrap.addEventListener('pointerdown', ev => {
      if (ev.target && ev.target.closest && ev.target.closest('.brain3d-pin')) return
      dragging = true
      downX = ev.clientX
      downY = ev.clientY
      lastX = ev.clientX
      lastY = ev.clientY
      movedDist = 0
      state.autoRotate = false
      syncToolbar()
    })

    window.addEventListener('pointermove', ev => {
      if (!dragging) {
        const picked = pickStructureAtClientPoint(ev.clientX, ev.clientY)
        if (picked !== state.hoveredStructure) {
          state.hoveredStructure = picked
          stageWrap.classList.toggle('is-hover-target', Boolean(picked))
          drawFrame()
        }
        return
      }
      const dx = ev.clientX - lastX
      const dy = ev.clientY - lastY
      movedDist += Math.hypot(dx, dy)
      lastX = ev.clientX
      lastY = ev.clientY
      state.yaw += dx * 0.0085
      state.pitch = Math.max(-1.45, Math.min(1.45, state.pitch + dy * 0.0085))
      drawFrame()
    })

    window.addEventListener('pointerup', ev => {
      if (!dragging) return
      dragging = false
      if (movedDist < 6 && Math.hypot(ev.clientX - downX, ev.clientY - downY) < 6) {
        const picked = pickStructureAtClientPoint(ev.clientX, ev.clientY)
        if (picked) selectStructure(picked)
      }
    })

    stageWrap.addEventListener('wheel', ev => {
      ev.preventDefault()
      state.zoom = Math.max(2.15, Math.min(4.3, state.zoom + ev.deltaY * 0.002))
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

    function syncHorizonButtons() {
      horizonBtns.forEach((b, i) => b.setAttribute('aria-pressed', String(i === state.horizonIdx)))
    }

    function effectiveAsymmetry() {
      const hz = HORIZONS[state.horizonIdx]
      return state.asymmetryA * hz.retain
    }

    function effectiveMotorLaterality() {
      const p = state.activePreset ? PRESETS[state.activePreset] : null
      if (state.horizonIdx === 0) return state.motorL
      if (p && state.horizonIdx === 1 && typeof p.l12Val === 'number') return p.l12Val
      const hz = HORIZONS[state.horizonIdx]
      return state.motorL * hz.retain
    }

    function applyPreset(pk) {
      const p = PRESETS[pk]
      if (!p) return
      stopHorizonPlay()
      state.activePreset = pk
      state.horizonIdx = 0
      state.asymmetryA = p.aVal
      state.motorL = p.lVal
      state.missingDat = p.missingDat
      asymSlider.value = String(p.aVal)
      syncHorizonButtons()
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
      structMeasure.textContent = 'How we measure it: ' + info.measure
      structCite.textContent = 'Key studies: ' + info.citation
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
      const hz = HORIZONS[state.horizonIdx]
      asymOut.textContent = state.missingDat ? 'Unmeasured' : (signed ? (A >= 0 ? '+' : '') + A.toFixed(2) : '|' + absA.toFixed(2) + '|')

      const p = state.activePreset ? PRESETS[state.activePreset] : null
      if (state.missingDat) {
        statusBadge.className = 'brain3d-badge is-amber'
        statusBadge.textContent = 'DaT-SPECT UNMEASURED · NO SCAN ASSUMED'
        readoutHeadline.textContent = 'Case P1-B: Missing scan stays neutral'
        readoutSummary.textContent = p ? p.summary : 'No pre-cutoff DaT-SPECT scan is on record.'
        kpiGrid.replaceChildren(
          makeKpi('Putamen SBR', 'Unmeasured', 'amber'),
          makeKpi('Baseline Limb Side', '+0.875 (Right)', 'teal'),
          makeKpi('Fluids & Meds', 'NfL + GCase · 1,300 mg', 'neutral')
        )
        return
      }

      if (!signed) {
        statusBadge.className = 'brain3d-badge is-brick'
        statusBadge.textContent = 'SIGN DROPPED · HEMISPHERE IDENTITY ERASED'
        readoutHeadline.textContent = 'Unsigned |A| = ' + absA.toFixed(3) + ' cannot tell left from right'
        readoutSummary.textContent = 'Once the sign is discarded, mirror-image people (such as Cases A and B) collapse onto the exact same value. Cross-sectional alignment drops from r = 0.676 to 0.206 in PPMI and disappears in OFF-state S4 (0.551 to 0.058).'
        kpiGrid.replaceChildren(
          makeKpi('Unsigned |A|', absA.toFixed(3), 'brick'),
          makeKpi('PPMI Alignment', 'r = 0.206 (from 0.676)', 'brick'),
          makeKpi('S4 OFF Alignment', 'r = 0.058 (P = 0.672)', 'brick')
        )
        return
      }

      if (state.horizonIdx > 0) {
        const curL = effectiveMotorLaterality()
        statusBadge.className = 'brain3d-badge is-teal'
        statusBadge.textContent = ('FOLLOW-UP HORIZON · ' + hz.label).toUpperCase()
        readoutHeadline.textContent = p
          ? (p.label + ' at ' + hz.label)
          : (hz.label + ': gradual bilateral spread')
        readoutSummary.textContent = (p && state.horizonIdx === 1)
          ? ('At +12 months, ' + p.id + ' recorded actual motor laterality ' + (p.l12Val >= 0 ? '+' : '') + p.l12Val.toFixed(3) + '. ' + hz.note)
          : hz.note
        kpiGrid.replaceChildren(
          makeKpi('Baseline Putamen A', (A >= 0 ? '+' : '') + A.toFixed(3), 'teal'),
          makeKpi(hz.label + ' Slope', hz.slope + ' per 0.10 A', 'teal'),
          makeKpi(p && state.horizonIdx === 1 ? 'Actual +12m Exam' : 'Held-Out Lift ΔR²', p && state.horizonIdx === 1 ? ((curL >= 0 ? '+' : '') + curL.toFixed(3)) : hz.dr2, 'neutral')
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
          makeKpi('Baseline Limb Side', (p.lVal >= 0 ? '+' : '') + p.lVal.toFixed(3), p.tone),
          makeKpi('Putamen SBR (L / R)', p.leftSbr.toFixed(2) + ' / ' + p.rightSbr.toFixed(2), 'neutral')
        )
      } else {
        const sideText = Math.abs(A) <= 0.03
          ? 'Nearly balanced left and right putamen binding'
          : A > 0
            ? 'Lower LEFT putamen binding → heavier RIGHT limbs'
            : 'Lower RIGHT putamen binding → heavier LEFT limbs'
        statusBadge.className = 'brain3d-badge is-teal'
        statusBadge.textContent = 'CROSSED ANATOMICAL COORDINATE ACTIVE'
        readoutHeadline.textContent = sideText
        readoutSummary.textContent = 'Because descending motor tracts cross the brainstem midline, lower dopamine-transporter binding in one putamen aligns with heavier stiffness, slowness and tremor on the opposite side of the body (PPMI r = 0.676; S4 OFF r = 0.551).'
        kpiGrid.replaceChildren(
          makeKpi('Signed Putamen A', (A >= 0 ? '+' : '') + A.toFixed(3), 'teal'),
          makeKpi('Expected Limb Side', Math.abs(A) <= 0.03 ? 'Balanced' : (A > 0 ? 'Right limbs' : 'Left limbs'), 'teal'),
          makeKpi('PPMI / S4 Replication', 'r = 0.676 / 0.551', 'neutral')
        )
      }
    }

    const renderer = createWebGLRenderer(canvas, meshes)

    function computeStructureVisuals() {
      const A = effectiveAsymmetry()
      const signed = state.signMode === 'signed'
      const depletedCol = [0.86, 0.28, 0.23]
      const healthyCol = [0.09, 0.64, 0.58]
      const bilateralSpreadCol = [0.76, 0.49, 0.24]
      const neutralCol = [0.54, 0.60, 0.65]
      const boost = key => (state.selectedStructure === key || state.hoveredStructure === key ? 0.34 : 0.0)

      let putLCol = neutralCol
      let putRCol = neutralCol
      if (!state.missingDat) {
        if (signed) {
          const strength = Math.min(1, Math.abs(A) / 0.42)
          const spread = state.horizonIdx * 0.22
          const partnerCol = lerpColor(healthyCol, bilateralSpreadCol, spread)
          if (A > 0.02) {
            putLCol = lerpColor(healthyCol, depletedCol, 0.38 + 0.62 * strength)
            putRCol = partnerCol
          } else if (A < -0.02) {
            putRCol = lerpColor(healthyCol, depletedCol, 0.38 + 0.62 * strength)
            putLCol = partnerCol
          } else {
            putLCol = [0.76, 0.58, 0.22]
            putRCol = [0.76, 0.58, 0.22]
          }
        } else {
          const mag = Math.min(1, Math.abs(A) / 0.45)
          const uCol = lerpColor([0.52, 0.57, 0.62], [0.75, 0.56, 0.24], mag)
          putLCol = uCol
          putRCol = uCol
        }
      }

      const list = [
        { key: 'putamen_L', color: putLCol, alpha: 0.96, emissive: 0.15 + boost('putamen_L'), rim: 0.35, clipZ: state.clipZ },
        { key: 'putamen_R', color: putRCol, alpha: 0.96, emissive: 0.15 + boost('putamen_R'), rim: 0.35, clipZ: state.clipZ },
        { key: 'caudate_L', color: [0.22, 0.54, 0.72], alpha: 0.88, emissive: 0.06 + boost('caudate_L'), rim: 0.25, clipZ: state.clipZ },
        { key: 'caudate_R', color: [0.22, 0.54, 0.72], alpha: 0.88, emissive: 0.06 + boost('caudate_L'), rim: 0.25, clipZ: state.clipZ },
        { key: 'nigra_L', color: [0.88, 0.44, 0.14], alpha: 0.98, emissive: 0.22 + boost('nigra_L'), rim: 0.30, clipZ: state.clipZ },
        { key: 'nigra_R', color: [0.88, 0.44, 0.14], alpha: 0.98, emissive: 0.22 + boost('nigra_L'), rim: 0.30, clipZ: state.clipZ },
        { key: 'gpi_L', color: [0.58, 0.42, 0.68], alpha: 0.85, emissive: 0.08 + boost('gpi_L'), rim: 0.22, clipZ: state.clipZ },
        { key: 'gpi_R', color: [0.58, 0.42, 0.68], alpha: 0.85, emissive: 0.08 + boost('gpi_L'), rim: 0.22, clipZ: state.clipZ },
        { key: 'thalamus_L', color: [0.46, 0.56, 0.72], alpha: 0.65, emissive: 0.05 + boost('thalamus_L'), rim: 0.20, clipZ: state.clipZ },
        { key: 'thalamus_R', color: [0.46, 0.56, 0.72], alpha: 0.65, emissive: 0.05 + boost('thalamus_L'), rim: 0.20, clipZ: state.clipZ }
      ]
      if (state.showCircuits) {
        list.push(
          { key: 'motor_L', color: [0.15, 0.60, 0.56], alpha: 0.36, emissive: 0.09 + boost('motor_L'), rim: 0.32, transparent: true, clipZ: state.clipZ },
          { key: 'motor_R', color: [0.15, 0.60, 0.56], alpha: 0.36, emissive: 0.09 + boost('motor_L'), rim: 0.32, transparent: true, clipZ: state.clipZ }
        )
      }
      if (state.showCortex) {
        list.push(
          { key: 'cortex_L', color: [0.70, 0.80, 0.88], alpha: 0.13, emissive: 0.02, rim: 0.52, transparent: true, clipZ: state.clipZ },
          { key: 'cortex_R', color: [0.70, 0.80, 0.88], alpha: 0.13, emissive: 0.02, rim: 0.52, transparent: true, clipZ: state.clipZ }
        )
      }
      return list
    }

    /* ---- 3D Orientation Rose / Compass Gizmo ---- */
    function drawCompassGizmo(rot, mvp, mv) {
      const gx = 48
      const gy = 38
      const scale = 20
      const axes = [
        { v: [1, 0, 0], lbl: 'R', cls: 'is-lr' },
        { v: [-1, 0, 0], lbl: 'L', cls: 'is-lr' },
        { v: [0, 0, 1], lbl: 'Ant', cls: 'is-ap' }
      ]
      const g = svgEl('g', { class: 'brain3d-gizmo' })
      g.append(svgEl('circle', { cx: String(gx), cy: String(gy), r: '24', class: 'brain3d-gizmo-ring' }))
      axes
        .map(ax => ({ ...ax, rv: transformVec3(rot, ax.v) }))
        .sort((a, b) => a.rv[2] - b.rv[2])
        .forEach(ax => {
          const ex = gx + ax.rv[0] * scale
          const ey = gy - ax.rv[1] * scale
          g.append(
            svgEl('line', { x1: String(gx), y1: String(gy), x2: ex.toFixed(1), y2: ey.toFixed(1), class: 'brain3d-gizmo-axis ' + ax.cls }),
            svgEl('text', { x: (gx + ax.rv[0] * (scale + 7)).toFixed(1), y: (gy - ax.rv[1] * (scale + 7) + 3).toFixed(1), 'text-anchor': 'middle', class: 'brain3d-gizmo-lbl ' + ax.cls }, ax.lbl)
          )
        })
      overlay.append(g)

      // Non-colliding 3D hemisphere orientation banners above the rotating brain
      const rAxis = transformVec3(rot, [1, 0, 0])
      if (Math.abs(rAxis[0]) >= 0.30) {
        const rPt = projectToScreen(mvp, mv, [0.76, 0.72, 0.0])
        const lPt = projectToScreen(mvp, mv, [-0.76, 0.72, 0.0])
        const rx = Math.max(150, Math.min(420, rPt.x))
        const lx = Math.max(150, Math.min(420, lPt.x))
        if (Math.abs(rx - lx) > 95) {
          overlay.append(
            svgEl('text', { x: rx.toFixed(1), y: '22', class: 'brain3d-compass', 'text-anchor': 'middle' }, 'PATIENT RIGHT'),
            svgEl('text', { x: lx.toFixed(1), y: '22', class: 'brain3d-compass', 'text-anchor': 'middle' }, 'PATIENT LEFT')
          )
        }
      } else {
        const fPt = projectToScreen(mvp, mv, [0.0, 0.72, 0.80])
        const bPt = projectToScreen(mvp, mv, [0.0, 0.72, -0.80])
        overlay.append(
          svgEl('text', { x: Math.max(150, Math.min(420, fPt.x)).toFixed(1), y: '22', class: 'brain3d-compass', 'text-anchor': 'middle' }, 'ANTERIOR (FRONT)'),
          svgEl('text', { x: Math.max(150, Math.min(420, bPt.x)).toFixed(1), y: '22', class: 'brain3d-compass', 'text-anchor': 'middle' }, 'POSTERIOR (BACK)')
        )
      }
    }

    /* ---- Synchronized Contralateral Body & Midline Crossing Stage ---- */
    function drawContralateralBodyStage(mvp, mv) {
      const panelX = 572
      const panelY = 12
      const panelW = 176
      const panelH = 400
      const midX = panelX + panelW / 2 // 660
      const decussY = 114

      const A = effectiveAsymmetry()
      const L = effectiveMotorLaterality()
      const signed = state.signMode === 'signed'
      const p = state.activePreset ? PRESETS[state.activePreset] : null
      const isConflict = !state.missingDat && signed && Math.abs(A) > 0.03 && Math.abs(L) > 0.03 && A * L < 0

      // Determine expected body side from scan vs observed body side from exam
      const scanExpects = state.missingDat || !signed || Math.abs(A) <= 0.03 ? 'none' : (A > 0 ? 'right' : 'left')
      const examObserved = Math.abs(L) <= 0.03 ? 'balanced' : (L > 0 ? 'right' : 'left')

      const g = svgEl('g', { class: 'brain3d-body-stage' })
      g.append(
        svgEl('rect', { x: String(panelX), y: String(panelY), width: String(panelW), height: String(panelH), rx: '10', class: 'brain3d-body-panel' }),
        svgEl('text', { x: String(midX), y: String(panelY + 20), 'text-anchor': 'middle', class: 'brain3d-body-kicker' }, 'CROSSED MOTOR PATHWAY'),
        svgEl('text', { x: String(midX), y: String(panelY + 34), 'text-anchor': 'middle', class: 'brain3d-body-sub' }, 'Front view · R limbs on left'),
        svgEl('line', { x1: String(midX), y1: String(panelY + 44), x2: String(midX), y2: String(panelY + 350), class: 'brain3d-body-midline' })
      )

      // Brainstem midline crossing node
      g.append(
        svgEl('rect', { x: String(midX - 54), y: String(decussY - 12), width: '108', height: '22', rx: '11', class: 'brain3d-decuss-pill' }),
        svgEl('text', { x: String(midX), y: String(decussY + 3), 'text-anchor': 'middle', class: 'brain3d-decuss-text' }, 'Midline crossing')
      )

      // Clean anatomical human silhouette (patient facing viewer: Patient Right at x < midX, Patient Left at x > midX)
      const rLimbX = midX - 42 // 618 (Patient Right arm/leg)
      const lLimbX = midX + 42 // 702 (Patient Left arm/leg)
      const rTone = !signed && !state.missingDat
        ? 'ambig'
        : examObserved === 'right'
          ? (isConflict ? 'conflict' : 'active')
          : 'quiet'
      const lTone = !signed && !state.missingDat
        ? 'ambig'
        : examObserved === 'left'
          ? (isConflict ? 'conflict' : 'active')
          : 'quiet'

      // Head & Torso neutral silhouette
      g.append(
        svgEl('circle', { cx: String(midX), cy: '156', r: '15', class: 'brain3d-body-neutral' }),
        svgEl('rect', { x: String(midX - 22), y: '176', width: '44', height: '78', rx: '14', class: 'brain3d-body-neutral' }),
        // Patient Right arm & leg (viewer left)
        svgEl('path', { d: 'M ' + (midX - 22) + ' 184 Q ' + (rLimbX - 4) + ' 208 ' + rLimbX + ' 248', class: 'brain3d-limb is-' + rTone }),
        svgEl('path', { d: 'M ' + (midX - 11) + ' 252 L ' + (midX - 20) + ' 326', class: 'brain3d-limb is-' + rTone }),
        svgEl('circle', { cx: String(rLimbX), cy: '250', r: '6.5', class: 'brain3d-hand is-' + rTone }),
        // Patient Left arm & leg (viewer right)
        svgEl('path', { d: 'M ' + (midX + 22) + ' 184 Q ' + (lLimbX + 4) + ' 208 ' + lLimbX + ' 248', class: 'brain3d-limb is-' + lTone }),
        svgEl('path', { d: 'M ' + (midX + 11) + ' 252 L ' + (midX + 20) + ' 326', class: 'brain3d-limb is-' + lTone }),
        svgEl('circle', { cx: String(lLimbX), cy: '250', r: '6.5', class: 'brain3d-hand is-' + lTone })
      )

      // Pulsing rings on the side carrying heavier clinical motor burden
      if (rTone === 'active' || rTone === 'conflict') {
        const pulseR = isReducedMotion() ? 13 : 10 + (state.pulsePhase * 10)
        g.append(svgEl('circle', { cx: String(rLimbX), cy: '250', r: pulseR.toFixed(1), class: 'brain3d-limb-ring is-' + rTone }))
      }
      if (lTone === 'active' || lTone === 'conflict') {
        const pulseR = isReducedMotion() ? 13 : 10 + (state.pulsePhase * 10)
        g.append(svgEl('circle', { cx: String(lLimbX), cy: '250', r: pulseR.toFixed(1), class: 'brain3d-limb-ring is-' + lTone }))
      }

      // Live descending corticospinal bridge directly from 3D Motor Cortex through Midline Crossing to opposite limbs!
      if (state.showCircuits && scanExpects !== 'none') {
        const srcKey = scanExpects === 'right' ? 'motor_L' : 'motor_R'
        const srcMesh = meshes[srcKey]
        if (srcMesh && srcMesh.centroid[2] <= state.clipZ + 0.02) {
          const mScr = projectToScreen(mvp, mv, srcMesh.centroid)
          const targetX = scanExpects === 'right' ? rLimbX : lLimbX
          const bridgeD =
            'M ' + mScr.x.toFixed(1) + ' ' + mScr.y.toFixed(1) +
            ' C ' + (mScr.x + 90).toFixed(1) + ' ' + Math.min(100, mScr.y - 18).toFixed(1) +
            ', ' + (midX - 38).toFixed(1) + ' ' + (decussY - 26).toFixed(1) +
            ', ' + midX.toFixed(1) + ' ' + decussY.toFixed(1) +
            ' C ' + (midX + (scanExpects === 'right' ? -24 : 24)).toFixed(1) + ' ' + (decussY + 48).toFixed(1) +
            ', ' + targetX.toFixed(1) + ' 204, ' + targetX.toFixed(1) + ' 244'
          g.append(svgEl('path', {
            d: bridgeD,
            class: 'brain3d-corticospinal' + (isConflict ? ' is-conflict' : '')
          }))
          if (!isReducedMotion()) {
            g.append(svgEl('path', {
              d: bridgeD,
              class: 'brain3d-corticospinal-pulse' + (isConflict ? ' is-conflict' : '')
            }))
          }
        }
      }

      // Side labels & motor point readouts beneath limbs
      const rSub = p && state.horizonIdx === 0 ? ('Sum ' + p.motorR) : (rTone === 'active' || rTone === 'conflict' ? 'Heavier' : 'Lighter')
      const lSub = p && state.horizonIdx === 0 ? ('Sum ' + p.motorL) : (lTone === 'active' || lTone === 'conflict' ? 'Heavier' : 'Lighter')
      g.append(
        svgEl('text', { x: String(midX - 42), y: '348', 'text-anchor': 'middle', class: 'brain3d-limb-lbl' }, 'R Limbs'),
        svgEl('text', { x: String(midX - 42), y: '362', 'text-anchor': 'middle', class: 'brain3d-limb-val' }, !signed && !state.missingDat ? '?' : rSub),
        svgEl('text', { x: String(midX + 42), y: '348', 'text-anchor': 'middle', class: 'brain3d-limb-lbl' }, 'L Limbs'),
        svgEl('text', { x: String(midX + 42), y: '362', 'text-anchor': 'middle', class: 'brain3d-limb-val' }, !signed && !state.missingDat ? '?' : lSub)
      )

      // Bottom status pill inside body stage
      const footText = state.missingDat
        ? 'Exam: R limbs heavier'
        : !signed
          ? 'Sign dropped: side lost'
          : isConflict
            ? 'Scan expects R · Exam L'
            : examObserved === 'balanced'
              ? 'Balanced limb burden'
              : (examObserved === 'right' ? 'L brain → R limbs match' : 'R brain → L limbs match')
      g.append(
        svgEl('rect', { x: String(panelX + 10), y: '376', width: String(panelW - 20), height: '24', rx: '6', class: 'brain3d-body-foot' + (isConflict || (!signed && !state.missingDat) ? ' is-warn' : '') }),
        svgEl('text', { x: String(midX), y: '392', 'text-anchor': 'middle', class: 'brain3d-body-foot-text' }, footText)
      )

      overlay.append(g)
    }

    function drawOverlay(rot, mv, mvp) {
      overlay.replaceChildren()

      // Fallback silhouette when WebGL is absent (headless JSDOM tests)
      if (!renderer) {
        ;['cortex_L', 'cortex_R', 'putamen_L', 'putamen_R', 'caudate_L', 'caudate_R', 'nigra_L', 'nigra_R'].forEach(k => {
          const m = meshes[k]
          if (!m || m.centroid[2] > state.clipZ + 0.02) return
          const scr = projectToScreen(mvp, mv, m.centroid)
          const r = k.startsWith('cortex') ? 92 : k.startsWith('putamen') ? 24 : k.startsWith('caudate') ? 16 : 10
          overlay.append(svgEl('circle', {
            cx: scr.x.toFixed(1),
            cy: scr.y.toFixed(1),
            r: String(r),
            class: 'brain3d-fallback-mesh is-' + k.split('_')[0]
          }))
        })
      }

      drawCompassGizmo(rot, mvp, mv)

      // Animated 3D Nigrostriatal + Basal Ganglia Circuit Paths clipped cleanly to state.clipZ
      if (state.showCircuits) {
        const A = effectiveAsymmetry()
        const paths = [
          { from: meshes.nigra_L.centroid, ctrl: [-0.24, -0.05, 0.16], to: meshes.putamen_L.centroid, side: 'L', kind: 'nigro' },
          { from: meshes.nigra_R.centroid, ctrl: [0.26, -0.05, 0.15], to: meshes.putamen_R.centroid, side: 'R', kind: 'nigro' },
          { from: meshes.putamen_L.centroid, ctrl: [-0.14, 0.04, 0.07], to: meshes.thalamus_L.centroid, side: 'L', kind: 'loop' },
          { from: meshes.thalamus_L.centroid, ctrl: [-0.28, 0.34, -0.03], to: meshes.motor_L.centroid, side: 'L', kind: 'loop' },
          { from: meshes.putamen_R.centroid, ctrl: [0.16, 0.04, 0.06], to: meshes.thalamus_R.centroid, side: 'R', kind: 'loop' },
          { from: meshes.thalamus_R.centroid, ctrl: [0.30, 0.34, -0.04], to: meshes.motor_R.centroid, side: 'R', kind: 'loop' }
        ]
        paths.forEach(tr => {
          const pts3 = sampleQuadratic3D(tr.from, tr.ctrl, tr.to, 14).filter(p3 => p3[2] <= state.clipZ + 0.02)
          if (pts3.length < 2) return
          const d = pts3
            .map((p, i) => {
              const s = projectToScreen(mvp, mv, p)
              return (i === 0 ? 'M ' : 'L ') + s.x.toFixed(1) + ' ' + s.y.toFixed(1)
            })
            .join(' ')
          const depleted =
            !state.missingDat &&
            state.signMode === 'signed' &&
            ((tr.side === 'L' && A > 0.03) || (tr.side === 'R' && A < -0.03))
          overlay.append(svgEl('path', {
            d,
            class: 'brain3d-tract is-' + tr.kind + (depleted ? ' is-depleted' : '')
          }))
          if (!isReducedMotion()) {
            const speed = depleted ? 0.45 : 1.0
            const idx = Math.floor(((state.pulsePhase * speed) % 1) * (pts3.length - 1))
            const bead = projectToScreen(mvp, mv, pts3[idx])
            overlay.append(svgEl('circle', {
              cx: bead.x.toFixed(1),
              cy: bead.y.toFixed(1),
              r: tr.kind === 'nigro' ? '4.0' : '3.0',
              class: 'brain3d-bead is-' + tr.kind + (depleted ? ' is-depleted' : '')
            }))
          }
        })
      }

      // Synchronized Contralateral Body & Midline Crossing Stage on right side of HUD
      drawContralateralBodyStage(mvp, mv)

      // Strictly 3D-Locked Anatomical Target Reticles + Collision-Free Margin Callouts
      if (state.showLabels) {
        const brainCenter = projectToScreen(mvp, mv, [0, 0, 0])
        const p = state.activePreset ? PRESETS[state.activePreset] : null
        const A = effectiveAsymmetry()
        const signed = state.signMode === 'signed'

        function pickFrontSide(keyL, keyR) {
          const mL = meshes[keyL]
          const mR = meshes[keyR]
          const sL = projectToScreen(mvp, mv, mL.centroid)
          const sR = projectToScreen(mvp, mv, mR.centroid)
          const clipL = mL.centroid[2] > state.clipZ + 0.02
          const clipR = mR.centroid[2] > state.clipZ + 0.02
          if (clipL && !clipR) return { pt: mR.centroid, scr: sR, sidePrefix: 'R ' }
          if (clipR && !clipL) return { pt: mL.centroid, scr: sL, sidePrefix: 'L ' }
          return sL.mvZ >= sR.mvZ
            ? { pt: mL.centroid, scr: sL, sidePrefix: 'L ' }
            : { pt: mR.centroid, scr: sR, sidePrefix: 'R ' }
        }

        const rawPins = [
          {
            key: 'putamen_L',
            pt: meshes.putamen_L.centroid,
            title: 'Left Putamen',
            sub: state.missingDat
              ? 'No scan on record'
              : !signed
                ? '|A| ' + Math.abs(A).toFixed(2) + ' (no side)'
                : p && state.horizonIdx === 0 && p.leftSbr !== null
                  ? 'SBR ' + p.leftSbr.toFixed(2) + (A > 0.03 ? ' · lower' : '')
                  : (A > 0.03 ? 'Lower binding' : 'Drives right limbs')
          },
          {
            key: 'putamen_R',
            pt: meshes.putamen_R.centroid,
            title: 'Right Putamen',
            sub: state.missingDat
              ? 'No scan on record'
              : !signed
                ? '|A| ' + Math.abs(A).toFixed(2) + ' (no side)'
                : p && state.horizonIdx === 0 && p.rightSbr !== null
                  ? 'SBR ' + p.rightSbr.toFixed(2) + (A < -0.03 ? ' · lower' : '')
                  : (A < -0.03 ? 'Lower binding' : 'Drives left limbs')
          }
        ]

        ;[
          { key: 'caudate_L', r: 'caudate_R', base: 'Caudate', sub: 'Executive loop' },
          { key: 'nigra_L', r: 'nigra_R', base: 'Substantia Nigra', sub: 'Dopamine origin' },
          { key: 'gpi_L', r: 'gpi_R', base: 'Internal Pallidum', sub: 'Output gate (GPi)' },
          { key: 'thalamus_L', r: 'thalamus_R', base: 'Thalamus', sub: 'Relay to cortex' },
          { key: 'motor_L', r: 'motor_R', base: 'Motor Cortex', sub: 'Crosses midline' }
        ].forEach(pair => {
          const chosen = pickFrontSide(pair.key, pair.r)
          rawPins.push({
            key: pair.key,
            pt: chosen.pt,
            title: chosen.sidePrefix + pair.base,
            sub: pair.sub
          })
        })

        const leftRail = []
        const rightRail = []

        rawPins.forEach(pin => {
          if (pin.pt[2] > state.clipZ + 0.02) return
          const s = projectToScreen(mvp, mv, pin.pt)
          if (!s.visible) return
          const item = {
            ...pin,
            sx: s.x,
            sy: s.y,
            mvZ: s.mvZ,
            isBack: s.mvZ < brainCenter.mvZ - 0.16
          }
          if (s.x < brainCenter.x) leftRail.push(item)
          else rightRail.push(item)
        })

        resolveVerticalSlots(leftRail, 76, 392, 42)
        resolveVerticalSlots(rightRail, 56, 392, 42)

        const renderRail = (items, side) => {
          // Draw back-occluded pins first so front pins always sit crisply on top
          const ordered = items.slice().sort((a, b) => a.mvZ - b.mvZ)
          ordered.forEach(item => {
            const active = state.selectedStructure === item.key || state.hoveredStructure === item.key
            const pillW = 124
            const pillH = 32
            const pillX = side === 'left' ? 8 : 436
            const anchorX = side === 'left' ? pillX + pillW : pillX
            const elbowX = side === 'left'
              ? Math.min(item.sx - 8, anchorX + 14)
              : Math.max(item.sx + 8, anchorX - 14)
            const leaderPath =
              'M ' + item.sx.toFixed(1) + ' ' + item.sy.toFixed(1) +
              ' L ' + elbowX.toFixed(1) + ' ' + item.slotY.toFixed(1) +
              ' L ' + anchorX.toFixed(1) + ' ' + item.slotY.toFixed(1)

            const g = svgEl('g', {
              class: 'brain3d-pin' + (active ? ' is-active' : '') + (item.isBack && !active ? ' is-back' : ''),
              role: 'button',
              tabindex: '0',
              'data-pin': item.key,
              'aria-label': 'Inspect ' + ANATOMY_INFO[item.key].name + ': ' + item.sub
            })
            g.append(
              svgEl('path', { d: leaderPath, class: 'brain3d-pin-line' }),
              svgEl('circle', { cx: item.sx.toFixed(1), cy: item.sy.toFixed(1), r: active ? '8.5' : '6.5', class: 'brain3d-pin-halo' }),
              svgEl('circle', { cx: item.sx.toFixed(1), cy: item.sy.toFixed(1), r: active ? '4.2' : '3.3', class: 'brain3d-pin-dot' }),
              svgEl('rect', { x: pillX.toFixed(1), y: (item.slotY - pillH / 2).toFixed(1), width: String(pillW), height: String(pillH), rx: '8', class: 'brain3d-pin-pill' }),
              svgEl('text', { x: (pillX + 9).toFixed(1), y: (item.slotY - 3).toFixed(1), class: 'brain3d-pin-text' }, item.title),
              svgEl('text', { x: (pillX + 9).toFixed(1), y: (item.slotY + 10).toFixed(1), class: 'brain3d-pin-sub' }, item.sub)
            )
            g.addEventListener('click', () => selectStructure(item.key))
            g.addEventListener('keydown', ev => {
              if (ev.key === 'Enter' || ev.key === ' ') {
                ev.preventDefault()
                selectStructure(item.key)
              }
            })
            overlay.append(g)
          })
        }

        renderRail(leftRail, 'left')
        renderRail(rightRail, 'right')
      }

      // Bottom plain-English summary bar across the stage
      const hz = HORIZONS[state.horizonIdx]
      const A = effectiveAsymmetry()
      const barText = state.missingDat
        ? 'DaT-SPECT unmeasured · Brain hemispheres stay neutral while bedside limb signs remain visible on the right'
        : state.signMode === 'unsigned'
          ? 'Sign dropped: |A| = ' + Math.abs(state.asymmetryA).toFixed(3) + ' · Left and right putamen look identical, so limb side cannot be oriented'
          : (hz.months > 0 ? hz.label + ' · ' : 'Baseline · ') +
            'Signed putamen A = ' + (state.asymmetryA >= 0 ? '+' : '') + state.asymmetryA.toFixed(3) +
            ' · ' +
            (Math.abs(A) <= 0.03
              ? 'Nearly equal binding on both sides'
              : A > 0
                ? 'Lower left putamen binding drives right-limb burden across the midline'
                : 'Lower right putamen binding drives left-limb burden across the midline')
      overlay.append(
        svgEl('rect', { x: '10', y: '426', width: '738', height: '32', rx: '7', class: 'brain3d-hud-bar' }),
        svgEl('text', { x: '379', y: '446', class: 'brain3d-hud-text', 'text-anchor': 'middle' }, barText)
      )
    }

    function drawFrame() {
      const { rot, mv, mvp } = currentMatrices()
      if (renderer) renderer.render(mv, mvp, computeStructureVisuals())
      drawOverlay(rot, mv, mvp)
    }

    let rafId = 0
    function tick() {
      if (!isReducedMotion()) {
        if (state.autoRotate) state.yaw += 0.0052
        state.pulsePhase = (state.pulsePhase + 0.014) % 1
        drawFrame()
      }
      rafId = window.requestAnimationFrame(tick)
    }

    document.addEventListener('pd-motion-change', () => {
      if (isReducedMotion()) {
        state.autoRotate = false
        stopHorizonPlay()
        syncToolbar()
      }
      drawFrame()
    })
    window.addEventListener('pagehide', stopHorizonPlay)

    selectStructure(state.selectedStructure)
    applyPreset(defaultPreset)
    syncToolbar()
    syncSignButtons()
    syncHorizonButtons()
    drawFrame()
    if (typeof window.requestAnimationFrame === 'function') {
      rafId = window.requestAnimationFrame(tick)
    }
    return () => {
      stopHorizonPlay()
      window.cancelAnimationFrame(rafId)
    }
  }

  /* ---- One-Click Copy BibTeX ---- */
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
