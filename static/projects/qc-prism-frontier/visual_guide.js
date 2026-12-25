/* ==========================================================================
   QC PRISM: Universal (i) Figure Notes & Split-Screen Annotated Inspector
   Provides:
   1. Hover / Focus summary popover on every (i) Notes control
   2. Split-Screen Annotated Inspector:
      - Left: Zoomable & pannable high-DPI canvas with numbered callout pins
              and radial focus ring
      - Right: Concise overview and panel-by-panel breakdown linked
               bidirectionally to the pins, with Prev/Next navigation
   3. Figure-specific entries across Search, Atlas, Frontier, and the
      concept guide, with live 60-FPS 3D world-space pin projection on all
      rotatable 3D models.
   Strict CSP 'self' compliant: createElement/Canvas only, zero inline styles.
   ========================================================================== */
(function () {
  "use strict";

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function nearestAngle(cur, target) {
    var twoPi = Math.PI * 2;
    var diff = ((target - cur + Math.PI) % twoPi + twoPi) % twoPi - Math.PI;
    return cur + diff;
  }

  /* ------------------------------------------------------------------------
     1. Interactive Canvas & 3D Stage Notes (23 Entries)
     ------------------------------------------------------------------------ */
  var GUIDES = {
    /* ==================== PAGE 1: QC PRISM SEARCH ==================== */
    "search-3d-stage": {
      live3d: "stage",
      stageMode: "saddle",
      title: "Energy saddle landscape for atomic migration",
      hover: "A migrating ion crosses between two stable sites (blue valleys) over the lowest pass along the dividing ridge (gold saddle).",
      plain: "An ion moving through a battery crystal travels between two stable atomic arrangements by crossing the lowest energy pass on the separating ridge, called a saddle point. The height of that pass governs the migration barrier. When a fast approximate energy model distorts the ridge, it shifts the apparent pass height and introduces misleading candidates that an exact calculation must reject.",
      pins: [
        { x: 0.28, y: 0.62, title: "Stable basins", desc: "The two deep blue valleys represent the equilibrium atomic configurations before and after an ion hop." },
        { x: 0.50, y: 0.48, title: "Index-1 saddle pass", desc: "The gold marker sits at the mountain pass: a maximum along the reaction path and a minimum in transverse directions. Its energy sets the migration barrier." },
        { x: 0.72, y: 0.30, title: "Steric repulsion ridges", desc: "Crowding neighboring atoms pushes the energy steeply upward (warm orange peaks), explaining why higher-order multi-direction saddles carry larger barriers." },
        { x: 0.56, y: 0.54, title: "Reaction pathway and surrogate drift", desc: "The blue particle follows the minimum-energy crossing across the saddle. Enabling the surrogate overlay exposes how approximation errors warp the barrier height." }
      ]
    },
    "search-3d-hopf3d": {
      live3d: "stage",
      stageMode: "hopf3d",
      title: "Curved tipping surface and false-positive decoys in 3D",
      hover: "In three parameters, the onset of spiking forms a thin gold surface; even 5% false positives across the volume outnumber genuine targets.",
      plain: "Across three control parameters, a rare bifurcation threshold forms a thin curved sheet winding through space rather than a compact ball. Genuine target parameters (gold) lie along this narrow sheet. Because the surrounding unmarked volume is far larger, even a 5% false-positive rate (coral) flags dozens of decoys for every genuine hit.",
      pins: [
        { x: 0.48, y: 0.46, title: "Curved bifurcation sheet", desc: "This thin gold surface marks the exact parameter combinations where resting equilibrium loses stability to rhythmic spiking." },
        { x: 0.32, y: 0.66, title: "Unmarked parameter volume", desc: "Gray points fill the bulk of the parameter cube away from the threshold, where binary tests report only misses." },
        { x: 0.68, y: 0.36, title: "False-positive decoys", desc: "When the 5% false-positive overlay is active, coral decoys spread across the ambient box and outnumber the true gold hits on the surface." }
      ]
    },
    "search-hero": {
      title: "A thin bifurcation ribbon inside a neuron parameter library",
      hover: "Most parameters in this 2,000-point FitzHugh-Nagumo library are either resting (blue) or already spiking (coral); only 0.1% lie on the gold tipping curve.",
      plain: "Each dot in this two-parameter map represents a candidate setting of the FitzHugh-Nagumo neuron model. Nearly every point lies either inside the quiet resting region (blue) or inside the sustained spiking region (coral). Catching the exact onset of oscillation requires hitting the narrow gold ribbon, which covers only one part in a thousand of the library.",
      pins: [
        { x: 0.26, y: 0.70, title: "Resting regime (blue)", desc: "Below the threshold curve, perturbations damp back to a steady resting membrane potential." },
        { x: 0.52, y: 0.47, title: "Rare tipping ribbon (gold, 0.1%)", desc: "Only settings along this curved gold band sit near the Hopf stability boundary. Because the target is thin and curved, unguided sampling rarely lands inside it." },
        { x: 0.72, y: 0.26, title: "Sustained spiking regime (coral)", desc: "Above the curve, the neuron fires periodic action potentials continuously." },
        { x: 0.80, y: 0.84, title: "Exact stability readout", desc: "Moving across the plane evaluates the stability score in real time and indicates whether the current parameter lies inside the 0.1% target band." }
      ]
    },
    "search-lab1": {
      title: "False-positive dilution and pilot tail-miss scaling",
      hover: "Left: verified queries needed to locate one rare target. Right: purity drop under false positives and the chance that a small random pilot misses the tail.",
      plain: "Unknown-count quantum search (the Boyer-Brassard-Hoyer-Tapp, or BBHT, algorithm) achieves a quadratic reduction in queries when the membership predicate is exact. Once a fast shortcut introduces static false positives, however, every decoy is amplified on equal footing with genuine targets. At 0.1% rarity, a 5% false-positive rate dilutes flagged items to 1.87% purity, forcing dozens of discarded exact checks per true hit.",
      pins: [
        { x: 0.24, y: 0.36, title: "Query scaling across rarity", desc: "Target fraction shrinks toward the right. Exact quantum search (blue) grows far more slowly than random screening (gray), whereas noisy quantum search (red) rises sharply once false positives dominate." },
        { x: 0.38, y: 0.62, title: "Empirical simulation benchmarks", desc: "Diamond markers come from 875 finite-pool benchmark configurations across seven dynamical systems and closely follow the theoretical scaling laws." },
        { x: 0.74, y: 0.30, title: "True-hit purity cliff", desc: "Purity gives the fraction of flagged candidates that are genuine targets. Once the false-positive rate reaches ten times target rarity, noisy quantum search loses its advantage over random checking." },
        { x: 0.76, y: 0.76, title: "Pilot tail-miss probability", desc: "When a threshold is unknown in advance, a 256-sample random pilot misses a 0.1% rare tail 77.4% of the time; achieving 90% coverage requires about 2,302 draws." }
      ]
    },
    "search-lab2": {
      title: "Pilot-guided routing across 55,616 chemical pathways and IBM Heron runs",
      hover: "Left: a 24-sample pilot chooses automatically between classical surrogate search and exact-verifier search. Right: battery barrier heights by saddle index or live 156-qubit hardware runs.",
      plain: "Screening 55,616 real transition-state pathways from MaterialsSaddles combines a fast machine-learned energy surrogate with an exact verifier. Before committing the search budget, a 24-sample pilot checks whether the surrogate aligns with verified barriers. On well-aligned battery and oxide tasks it routes to classical surrogate search; on misaligned, higher-order saddle, and flat-ridge tasks it switches automatically to exact-verifier search, achieving 93.5% routing accuracy overall.",
      pins: [
        { x: 0.25, y: 0.32, title: "Mean verified evaluations", desc: "Each bar counts all verified evaluations including the 24 upfront pilot samples. The pilot-guided router (dark blue) tracks the best-performing strategy across all five material tasks." },
        { x: 0.34, y: 0.80, title: "Failure of unverified quantum shortcuts", desc: "Feeding unverified surrogate labels directly into quantum search degrades sharply whenever flat ridges or higher-order saddles mislead the proxy." },
        { x: 0.75, y: 0.40, title: "Steric Morse barrier staircase", desc: "Bars count battery pathways by Morse index (number of unstable directions at the pass), while the black curve shows median forward barriers rising from 0.76 eV to 1.50 eV." },
        { x: 0.78, y: 0.76, title: "Superconducting hardware comparison", desc: "The alternative right-hand view displays live Grover search and multi-angle stabilizer measurements collected on 156-qubit IBM Kingston and IBM Marrakesh processors." }
      ]
    },
    "search-lab3": {
      title: "Fault-tolerant gate counts and wall-clock break-even",
      hover: "Left: ratio of fault-tolerant quantum runtime to classical CPU runtime (values below 1 favor quantum). Right: recursive Bennett checkpointing for reversible ODE steps.",
      plain: "A smaller query count translates into faster wall-clock time only after accounting for the cost of executing each reversible quantum check. Evaluating an ordinary differential equation coherently requires uncomputing intermediate scratch registers cleanly, and scanning an unstructured table via serial QROM adds gates linear in pool size. Combining these costs places single-target wall-clock break-even beyond 10\u00b9\u2076 candidates on coordinate formulas, while serial table lookup never reaches parity.",
      pins: [
        { x: 0.22, y: 0.50, title: "Quantum-to-classical runtime ratio", desc: "Curves above the horizontal unity line indicate that a classical CPU finishes earlier in wall-clock seconds. Coordinate-evaluated circuits cross unity only at astronomical library sizes." },
        { x: 0.36, y: 0.30, title: "Serial QROM bottleneck", desc: "Loading an unstructured table of N items on every Grover step causes total runtime to scale as N\u00b7\u221aN, so the red dashed curve turns upward and never reaches break-even." },
        { x: 0.74, y: 0.42, title: "Radix-4 Bennett checkpointing", desc: "Recursive forward-and-backward uncomputation keeps logical qubit memory logarithmic, storing 16,384 time steps inside 23 state registers." },
        { x: 0.78, y: 0.78, title: "Engineering implication", desc: "Structure-aware classical solvers and pilot-guided routing remain far faster for finite tabular libraries, while coherent quantum search belongs to vast formula-defined domains." }
      ]
    },

    /* ==================== PAGE 2: QC PRISM ATLAS ==================== */
    "atlas-3d-stage": {
      live3d: "stage",
      stageMode: "cliff",
      title: "Discontinuous amplitude cliff and witness brackets in 3D",
      hover: "Across a sharp bifurcation, resting equilibrium (blue) jumps abruptly to large oscillations (teal), causing a global smooth GP to ring unless split by gold witness brackets.",
      plain: "At a subcritical or hard-onset bifurcation, the long-time oscillation amplitude jumps abruptly from a flat resting plain (blue) to an elevated periodic plateau (teal). Fitting a single smooth Gaussian process across that vertical step forces the surface to overshoot and ring on the flat side. Anchoring witness brackets (gold) along the base of the cliff isolates each branch cleanly.",
      pins: [
        { x: 0.30, y: 0.64, title: "Resting equilibrium plain", desc: "Parameters on the blue side settle to zero oscillation amplitude. Any predicted bump here is an interpolation artifact caused by smoothing across the jump." },
        { x: 0.50, y: 0.50, title: "Persistent witness brackets", desc: "Each gold chord links one confirmed resting point to one confirmed oscillating point, halving border uncertainty on every corroborated midpoint check." },
        { x: 0.68, y: 0.34, title: "Oscillating plateau", desc: "Beyond the transition boundary, trajectories converge onto sustained large-amplitude limit cycles." },
        { x: 0.52, y: 0.40, title: "Global smooth GP ringing", desc: "Enabling the red overlay illustrates how an unsplit smooth surrogate rings across the discontinuity." }
      ]
    },
    "atlas-3d-torus": {
      live3d: "stage",
      stageMode: "torus",
      title: "Forced neuron phase torus: periodic locking versus chaos",
      hover: "The driven neuron's voltage, recovery variable, and periodic drive phase evolve on a 3D torus, forming either a closed phase-locked loop (teal) or a chaotic orbit (coral).",
      plain: "Because external sinusoidal forcing repeats on a circle, the state of a driven FitzHugh-Nagumo neuron lives in the product space of the two-dimensional phase plane and the drive phase angle, forming a three-dimensional torus. Inside a frequency-locked Arnold tongue, the trajectory winds cleanly and closes after a fixed integer number of drive cycles; inside a chaotic pocket, nearby trajectories diverge and fill a tangle across the torus.",
      pins: [
        { x: 0.50, y: 0.28, title: "Extended phase torus", desc: "The translucent torus combines membrane voltage, recovery state, and the periodic phase angle of the driving signal." },
        { x: 0.32, y: 0.54, title: "Phase-locked closed loop", desc: "The teal orbit repeats identically after three drive periods, corresponding to a corroborated 3:1 Arnold tongue." },
        { x: 0.68, y: 0.56, title: "Chaotic trajectory", desc: "In the chaotic view, the coral orbit fails to close and wanders irregularly, requiring multi-horizon checks to distinguish sustained chaos from slow transients." }
      ]
    },
    "atlas-hero": {
      title: "Critical slowing down near the Brusselator oscillation threshold",
      hover: "Left: Brusselator parameter plane (a, b). Right: live reactant trajectory integrated in real time, revealing slow spiral decay near b = 1 + a\u00b2.",
      plain: "In the chemical Brusselator, the parabola b = 1 + a\u00b2 separates steady chemical equilibrium below from sustained periodic oscillations above. Close to this boundary, the rate at which damped spirals decay approaches zero. A short integration therefore resembles a persistent oscillation unless corroborated over a longer time horizon from a perturbed starting state.",
      pins: [
        { x: 0.24, y: 0.72, title: "Steady equilibrium region", desc: "Below b = 1 + a\u00b2, reactant concentrations relax toward a stable fixed point." },
        { x: 0.32, y: 0.42, title: "Slow-relaxation collar", desc: "Near the Hopf parabola, relaxation time grows rapidly. Atlas labels genuinely undecided points conservatively in gray rather than guessing from a short run." },
        { x: 0.74, y: 0.48, title: "Live reactant trajectory", desc: "The right panel solves the Brusselator differential equations directly in the browser, showing either an inward spiral to equilibrium or a closed limit cycle." },
        { x: 0.78, y: 0.84, title: "Multi-horizon corroboration", desc: "A parameter label is promoted to confirmed evidence only when a standard simulation and a 4x longer shifted-start rerun agree." }
      ]
    },
    "atlas-lab1": {
      title: "Adaptive box partitions and split-invariant witness brackets",
      hover: "Subdividing a mixed box separates opposite-regime samples into distinct uniform child boxes; storing brackets in a separate witness ledger prevents boundary amnesia.",
      plain: "Active space-partitioning methods refine maps by splitting boxes that contain conflicting regime labels. Yet the moment a mixed box is divided, the resting sample falls into one child box and the oscillating sample falls into the other, leaving both children apparently pure and erasing the partition's record of the transition. Maintaining a separate witness ledger outside the box tree keeps every confirmed opposite-regime pair intact and contracts each bracket geometrically by half.",
      pins: [
        { x: 0.25, y: 0.48, title: "Adaptive box partition", desc: "Rectangles divide broad parameter regions efficiently while leaving slow, uncertain boundary collars clearly marked in gray." },
        { x: 0.36, y: 0.34, title: "Contracted witness chords", desc: "Gold segments store corroborated opposite-label pairs outside the spatial tree, halving in width on every corroborated midpoint check." },
        { x: 0.75, y: 0.36, title: "Phase-space portrait", desc: "The upper-right plot traces the live two-dimensional state orbit at the selected control parameter." },
        { x: 0.75, y: 0.78, title: "Time-series waveform", desc: "The lower-right trace separates flat equilibrium, simple periodic spiking, multi-period Arnold tongues, and aperiodic chaos." }
      ]
    },
    "atlas-lab2": {
      title: "Branch-split Gaussian process interpolation across abrupt jumps",
      hover: "Left: amplitude jump across the firing threshold. Right: predicted cycle waveform showing global GP ringing on the resting side versus a flat split-branch fit, plus 2D collar RMSE.",
      plain: "When a dynamical system jumps discontinuously from rest to large-amplitude spiking, fitting a single smooth Gaussian process across training points on both sides induces Gibbs-like ringing on the resting side, fabricating artificial oscillations. Partitioning training samples across a narrowed witness bracket [s-, s+] allows an independent smooth fit on each branch while abstaining explicitly inside the narrow bracket, cutting 2D near-boundary waveform error by 2.44x.",
      pins: [
        { x: 0.22, y: 0.72, title: "Resting-side ringing versus split fit", desc: "Just left of the amber jump interval, the dashed red global GP bends upward while the solid teal branch GP tracks the flat zero-amplitude ground truth." },
        { x: 0.39, y: 0.48, title: "Narrow abstention bracket", desc: "Inside the narrowed bracket [s\u2212, s+], the predictor abstains explicitly instead of averaging incompatible resting and spiking waveforms." },
        { x: 0.74, y: 0.30, title: "Phase-registered cycle prediction", desc: "The upper-right plot compares the true ODE waveform (black), the global GP's artificial bump (red dashed), and our branch-restricted GP (teal)." },
        { x: 0.76, y: 0.78, title: "Two-dimensional near-boundary RMSE", desc: "Across 96 two-dimensional trials near curved borders, branch-aware Gaussian processes cut normalized waveform RMSE to 0.079 versus 0.192 for global GP and 0.252 for Jump GP." }
      ]
    },
    "atlas-lab3": {
      title: "Ten-policy active mapping benchmark across 800 runs",
      hover: "Left: ranked policy performance with 95% bootstrap intervals over 800 matched runs. Right: two-objective Pareto frontier between interior accuracy and boundary recall.",
      plain: "Across five two-dimensional oscillators and 800 matched 256-evaluation runs, global classification specialists such as Jump-GP and BALPI achieve the highest average interior pixel accuracy, yet every policy lacking a split-invariant ledger drops to zero retained witnesses once mixed boxes subdivide. Budgeted Evidence Atlas is the only strategy that preserves contracted border brackets (3.19 overall), nearly halving median bracket width and more than doubling verified boundary recall.",
      pins: [
        { x: 0.26, y: 0.24, title: "Ranked 800-run comparison", desc: "Horizontal bars display means and 95% bootstrap confidence intervals across all ten active mapping policies at a matched 256-run budget." },
        { x: 0.26, y: 0.58, title: "Boundary amnesia across baselines", desc: "All nine competing methods retain zero persistent witness brackets after spatial splits separate opposite-regime points." },
        { x: 0.78, y: 0.30, title: "Interior-versus-boundary Pareto front", desc: "The scatter plot illustrates the inherent trade-off between maximizing broad interior accuracy and concentrating budget on thin transition boundaries." },
        { x: 0.84, y: 0.38, title: "Budgeted Evidence Atlas (star)", desc: "Leads verified boundary recall (0.177 vs. 0.080) and minimizes wasted slow-collar queries (97.5) while maintaining competitive interior accuracy." }
      ]
    },

    /* ==================== PAGE 3: QC PRISM FRONTIER ==================== */
    "frontier-3d-stage": {
      live3d: "stage",
      stageMode: "sheets",
      title: "Co-oriented boundary surfaces across a narrow 3D corridor",
      hover: "Two nested transition walls separated by a thin gap stay distinct when crossings record signed normal orientation (teal outward, violet inward).",
      plain: "In three parameters, transition loci become curved two-dimensional surfaces. When two distinct walls run parallel across a narrow corridor, unoriented proximity graphs link points across the gap rather than along each surface. Recording the signed direction from one regime to the other on every crossing prevents opposite-facing walls from merging.",
      pins: [
        { x: 0.34, y: 0.46, title: "Nested 3D boundary walls", desc: "Concentric transition surfaces separated by a narrow gap model thin bistable corridors and nested oscillatory shells." },
        { x: 0.66, y: 0.44, title: "Signed normal orientations", desc: "Outward teal normals and inward violet normals carry negative inner products across the corridor, blocking false cross-gap links." },
        { x: 0.50, y: 0.52, title: "False cross-gap links", desc: "When the unoriented overlay is active, coral segments bridge directly across the gap whenever inter-wall separation is smaller than along-wall spacing." }
      ]
    },
    "frontier-3d-chern": {
      live3d: "stage",
      stageMode: "chern",
      title: "Intersecting gap-closing planes in the 3D Qi-Wu-Zhang model",
      hover: "Four diagonal planes divide three-dimensional crystal parameter space into topological phases carrying Chern numbers +1, -1, and 0.",
      plain: "In the three-parameter Qi-Wu-Zhang topological insulator, the spectral energy gap closes along four intersecting planes. Crossing any plane alters the material's integer Chern invariant. Frontier localizes crossings along all four planes 4.0x more accurately than static point-cloud continuation, and closed Berry plaquette loops certify the topological phase on superconducting hardware.",
      pins: [
        { x: 0.38, y: 0.42, title: "Four gap-closing planes", desc: "These intersecting planes partition the three-parameter crystal domain into chambers with distinct integer Chern numbers." },
        { x: 0.62, y: 0.54, title: "Localized Frontier crossings", desc: "Teal points mark bisected transitions accumulated along the planes without relying on dense volumetric grids." },
        { x: 0.50, y: 0.34, title: "Berry plaquette loop", desc: "The gold loop traces a four-corner gauge-invariant geometric phase path used to certify topological invariants." }
      ]
    },
    "frontier-hero": {
      title: "Bautin cusp: two bifurcation curves pinching into a narrow bistable wedge",
      hover: "Left: Bautin parameter plane (b, alpha) with a narrow coexistence wedge between the Hopf line and cycle-fold parabola. Right: corresponding state-space attractors.",
      plain: "The generalized Hopf-Bautin oscillator displays three dynamical regimes: global decay to rest, global convergence to a single outer limit cycle, and a narrow wedge between them where rest and oscillation coexist depending on initial conditions. Because the Hopf line and fold parabola meet tangentially at the origin, the corridor width narrows quadratically as b\u00b2 / 4.",
      pins: [
        { x: 0.24, y: 0.48, title: "Tangential bifurcation cusp", desc: "The vertical Hopf line and curved fold-of-cycles parabola meet smoothly at the origin, producing an arbitrarily thin corridor." },
        { x: 0.34, y: 0.36, title: "Bistable coexistence wedge", desc: "Boundaries on opposite sides of this sliver carry opposite crossing orientations, creating a severe stress test for unoriented boundary learners." },
        { x: 0.74, y: 0.46, title: "State-space orbits and separatrix", desc: "Inside the wedge, an unstable dashed cycle divides initial states that spiral inward to rest from those attracted to the outer cycle." },
        { x: 0.78, y: 0.82, title: "Open-front reporting", desc: "Where the wedge becomes narrower than the remaining sampling resolution, Frontier reports an open front rather than closing the curve speculatively." }
      ]
    },
    "frontier-trilogy": {
      title: "Progression from Search to Atlas to Frontier on one three-loop landscape",
      hover: "Compares a single first-hit parameter (Search), adaptive boxes and isolated brackets (Atlas), and connected oriented charts with open fronts (Frontier).",
      plain: "The three QC PRISM studies solve progressively richer tasks on the same underlying parameter landscape. Search verifies a single rare parameter inside a target region. Atlas partitions space into adaptive boxes while retaining isolated opposite-regime brackets. Frontier connects those crossings into oriented manifold charts, discovers small disconnected islands via global exploration segments, and flags unresolved arcs explicitly as open fronts.",
      pins: [
        { x: 0.22, y: 0.50, title: "Outer transition loop", desc: "Search halts at one confirmed hit; Atlas brackets scattered segments; Frontier traces the closed curve continuously." },
        { x: 0.54, y: 0.48, title: "Closely spaced inner wall", desc: "Opposing normal orientations keep the inner loop separated from the outer loop across the narrow corridor." },
        { x: 0.80, y: 0.34, title: "Disconnected rare island", desc: "Covering less than 1% of the domain, this small island is missed by single-seed continuation unless paired with global exploration edges." },
        { x: 0.64, y: 0.74, title: "Explicit open front", desc: "Red dotted arcs identify boundary segments where sampling remains sparse instead of silently bridging across gaps." }
      ]
    },
    "frontier-spaces": {
      title: "Coupled parameter space and physical state-space dynamics",
      hover: "Links control parameters on the left to live trajectories or 2D reaction-diffusion patterns on the right across the driven neuron, Bautin oscillator, and Gray-Scott PDE.",
      plain: "Transition manifolds live in parameter space (left), yet an algorithm can observe them only indirectly by evolving the physical system in state space (right). Each selected parameter drives a live simulation of membrane voltage orbits, competing bistable attractors, or two-dimensional Turing spots and labyrinthine stripes.",
      pins: [
        { x: 0.26, y: 0.48, title: "Parameter domain", desc: "Points on the left represent control settings such as forcing amplitude and frequency, nonlinearity, or chemical feed and kill rates." },
        { x: 0.35, y: 0.62, title: "Localized Frontier crossings", desc: "Teal markers show bisected boundary points separating qualitatively distinct physical behaviors." },
        { x: 0.74, y: 0.45, title: "Live state-space evolution", desc: "The right panel integrates the corresponding ODE or Gray-Scott reaction-diffusion PDE directly in the browser." },
        { x: 0.82, y: 0.86, title: "Initial-condition sensitivity", desc: "Perturbing the initial state tests whether the selected parameter sits inside a monostable or bistable basin." }
      ]
    },
    "frontier-compare": {
      title: "Side-by-side reconstructions at matched query budgets",
      hover: "Left: earlier sample-based method showing red cross-gap errors or missed islands. Right: QC PRISM Frontier on the identical benchmark and budget.",
      plain: "Unoriented sample-based methods such as GP-Straddle, space-filling Sobol grids, and static point-cloud continuation link nearby boundary points purely by Euclidean distance, weaving hundreds of false red bridges across narrow corridors (548 incorrect links on the thin annulus). Single-seed continuation follows only one connected branch and misses separate islands. Frontier combines signed crossing orientation with global exploration segments to achieve zero cross-gap links and complete component discovery.",
      pins: [
        { x: 0.25, y: 0.46, title: "Baseline reconstruction", desc: "Red links highlight incorrect edges connecting points whose nearest true boundary components differ across a narrow gap." },
        { x: 0.75, y: 0.46, title: "Co-oriented Frontier charts", desc: "Crossings link only when their signed chord directions agree (positive inner product), keeping adjacent walls completely separated." },
        { x: 0.25, y: 0.88, title: "Baseline error scorecard", desc: "Reports Hausdorff boundary error, boundary coverage, component recall, and false cross-gap link count for the selected comparator." },
        { x: 0.75, y: 0.88, title: "Frontier performance metrics", desc: "Quantifies Frontier's matching boundary error, coverage, component discovery, and zero cross-gap links at the exact same evaluation budget." }
      ]
    },
    "frontier-replay": {
      title: "Query-by-query reconstruction and edge-splitting safeguards",
      hover: "Left: recorded 512-query sequence building both annular walls with zero cross-gap links. Right: correlated GP sign-flip scoring and hidden third-regime splitting.",
      plain: "This replay traces all 512 evaluations of Algorithm 1 in chronological order as global exploration segments seed both loops and tangent predictor-corrector steps close each curve. Alongside the replay, the right panel illustrates two analytical safeguards: Sheppard's exact arc-cosine identity for correlated endpoint sign flips, and chord splitting when a midpoint uncovers a thin intermediate regime between two outer endpoints.",
      pins: [
        { x: 0.28, y: 0.48, title: "Chronological 512-query trace", desc: "Teal and violet charts grow simultaneously around the inner and outer walls without creating a single cross-gap link." },
        { x: 0.76, y: 0.36, title: "Correlated sign-flip law", desc: "Under a Gaussian-process surrogate with endpoint correlation rho, the exact probability of a sign change across a segment is arccos(rho) / pi." },
        { x: 0.76, y: 0.72, title: "Three-regime chord splitting", desc: "When bisecting an edge between regimes A and B reveals an unexpected middle pocket C, both sub-brackets (A-C and C-B) are preserved and refined." }
      ]
    },
    "frontier-highd": {
      title: "Active-subspace projection in 10 to 50 ambient dimensions",
      hover: "Left: a transition sheet rotated across many coordinates with local gradient arrows spanning its active plane. Right: projected error across 10, 32, and 50 dimensions.",
      plain: "Grids become intractable in tens of parameters, yet physical transitions often vary primarily along a low-dimensional active subspace of combined parameter directions. Frontier estimates this active plane from pilot score gradients and runs continuation inside the projected coordinates, achieving 24.7x lower error than full-space Sobol sampling at d = 10 while degrading gracefully as perpendicular nonlinearities increase up to d = 50.",
      pins: [
        { x: 0.26, y: 0.50, title: "Rotated sheet and gradient vectors", desc: "Even when a transition sheet is tilted obliquely across dozens of ambient axes, orange local gradient arrows lie within the hidden 2D active plane." },
        { x: 0.74, y: 0.36, title: "Error across 10, 32, and 50 dimensions", desc: "Curves track median projected Hausdorff distance as rank-1 orthogonal perturbation strength increases." },
        { x: 0.72, y: 0.72, title: "Graceful perturbation response", desc: "At zero orthogonal perturbation, active-subspace projection reaches 0.0100 error versus 0.2471 for unprojected Sobol sampling, then degrades smoothly as nuisance curvature grows." }
      ]
    },
    "frontier-bloch": {
      title: "Quantum Bloch sphere: adaptive measurement angles and metric regulation",
      hover: "Left: ground-state vector on the 3D Bloch sphere. Right: spectral energy gap stacked above the Fubini-Study quantum metric peak.",
      plain: "Measuring a quantum state along a fixed basis can be completely blind to a transition: two opposite equatorial states produce identical 50/50 statistics under a fixed North-South Z measurement. Quantum Frontier selects measurement axes that maximize Fisher distinguishability along the bracket (reaching 100% sign accuracy versus 43.8% for fixed Z). Meanwhile, near an avoided crossing the state rotates rapidly and creates a sharp Fubini-Study metric peak even though the gap never closes; Frontier uses that peak strictly to regulate continuation step size, avoiding false transition claims.",
      pins: [
        { x: 0.25, y: 0.48, title: "Ground state on the Bloch sphere", desc: "As detuning sweeps across zero, the blue ground-state vector rotates smoothly across the equator when coupling Delta > 0 and jumps discontinuously only when Delta = 0." },
        { x: 0.74, y: 0.28, title: "Spectral energy gap", desc: "A genuine quantum phase transition occurs only when the gap between ground and excited states closes to zero." },
        { x: 0.74, y: 0.68, title: "Fubini-Study metric peak", desc: "This peak rises sharply even at an open avoided crossing. Teal ticks indicate where Quantum Frontier automatically shortens its continuation steps to preserve state overlap." }
      ]
    },
    "frontier-heron": {
      title: "3D Qi-Wu-Zhang phase planes and 156-qubit IBM Heron experiments",
      hover: "Left: 431 Frontier crossings localized across four intersecting 3D topological planes. Right: readout-mitigated results from 150 circuits on IBM Kingston and IBM Fez.",
      plain: "The left panel reconstructs four intersecting gap-closing planes in the three-parameter Qi-Wu-Zhang Chern insulator, where Frontier achieves 4.0x lower plane distance error than static point-cloud continuation while certifying all 9/9 lattice Chern chambers. The right panel reports real superconducting measurements across 150 circuits (243,712 total shots) executed on 156-qubit IBM Kingston and IBM Fez processors.",
      pins: [
        { x: 0.25, y: 0.48, title: "Intersecting 3D topological planes", desc: "Four diagonal gap-closing surfaces partition (m, tx, ty) into topological phases with Chern invariants +1, -1, and 0." },
        { x: 0.74, y: 0.26, title: "Contiguous physical qubit chain", desc: "Zero-SWAP linear qubit layouts paired with XY4 dynamical decoupling minimize two-qubit routing noise on the 156-qubit chips." },
        { x: 0.74, y: 0.66, title: "Mitigated hardware observables", desc: "Hardware measurements match exact predictions across 6-qubit Cluster-Ising stabilizers, 5-qubit Berry plaquettes (4/4 per chip), 1-qubit IQAE, and 4-qubit Grover search." }
      ]
    },
    "frontier-measure": {
      title: "Quantum measurement strategies across matched shot budgets",
      hover: "Compares phase-sign accuracy and observable mean absolute error for five readout strategies at 128, 512, and 2,048 shots.",
      plain: "Fixed Z-basis measurements cannot distinguish sideways symmetry-protected order in the 6-qubit Cluster-Ising chain (43.8% sign accuracy across 32 seeds), and random Pauli shadows distribute shots thinly across irrelevant bases. Normal-projected Fisher selection concentrates measurements onto the optimal distinguishing stabilizer, reaching 100% sign accuracy by 512 shots with low estimation error.",
      pins: [
        { x: 0.26, y: 0.52, title: "Phase-sign accuracy", desc: "Adaptive Fisher selection achieves 100% sign accuracy across 32 held-out seeds where fixed-Z readout remains near random chance (43.8%)." },
        { x: 0.74, y: 0.52, title: "Observable estimation error", desc: "Mean absolute error shrinks steadily as shot counts increase from 128 to 2,048, with Fisher-selected measurements giving the tightest estimates." },
        { x: 0.50, y: 0.22, title: "Held-out evaluation protocol", desc: "Every measurement policy is scored on identical held-out parameter points under matched total shot budgets." }
      ]
    },
    "frontier-topology": {
      title: "Co-oriented persistent homology across narrow corridors",
      hover: "Left: simplicial complex at filtration radius r keeping opposite walls separate. Right: H1 persistence barcode certifying exact loop counts.",
      plain: "Standard Vietoris-Rips and Alpha complexes connect any boundary points closer than diameter 2r, immediately fusing two closely spaced loops into a single filled ring. Restricting edges to co-oriented crossings with agreeing normals preserves the true topology (two components, two closed loops) across all 96 narrow-gap clouds while lossless flag edge collapse removes 90.5% of redundant edges without altering the exact F2 persistence diagram.",
      pins: [
        { x: 0.25, y: 0.48, title: "Co-oriented simplicial filtration", desc: "Teal edges and triangles link neighboring crossings along each wall cleanly, whereas unoriented distance balls introduce red cross-gap fusions." },
        { x: 0.74, y: 0.36, title: "H1 persistence barcode", desc: "Horizontal bars show the birth and death radii of detected loops. Long teal bars aligning with the gray reference bars confirm exact loop recovery." },
        { x: 0.74, y: 0.78, title: "Lossless simplification and zigzag pruning", desc: "Flag edge collapse eliminates 90.5% of redundant simplices with zero bottleneck shift, and dynamic zigzag updates prune temporary Lorenz loops on longer runs." }
      ]
    },
    "frontier-hybrid": {
      title: "Cost-aware multifidelity scheduling across four physical families",
      hover: "Compares frozen zero-shot and warm-prior MAP multifidelity controllers against fixed-fidelity baselines across 768 discovery episodes.",
      plain: "When cheap coarse evaluations coexist with expensive high-fidelity simulations or quantum circuits, Algorithm 4 ranks candidate actions by expected uncertainty reduction per unit cost. Fitted on three benchmark families, the strict frozen zero-shot policy beats Sobol overall while warm-prior online MAP adaptation recovers cross-family shift on the Kerr resonator and leads whole-component recall (0.371).",
      pins: [
        { x: 0.26, y: 0.52, title: "Combined geometric loss", desc: "This loss combines Hausdorff boundary accuracy with a penalty for missed disconnected components; shorter bars indicate stronger overall recovery." },
        { x: 0.50, y: 0.28, title: "Multifidelity controller (teal)", desc: "Allocates cheap evaluations to wide exploration and reserves costly checks strictly for narrow uncertain brackets." },
        { x: 0.76, y: 0.52, title: "Whole-component recall", desc: "Captures small disconnected boundary components that space-filling Sobol sampling overlooks at small budgets." }
      ]
    },
    "frontier-breakeven": {
      title: "Cost break-even for coherent edge search across 180 regimes",
      hover: "Left: expected discovery cost for classical edge screening versus coherent quantum search. Right: 4-qubit Grover edge amplification measured on IBM Heron processors.",
      plain: "When crossing edges on a rare disconnected island occupy a tiny fraction p of candidate segments, coherent amplitude amplification reduces expected discovery checks quadratically, provided state-preparation overhead and per-step noise remain controlled. Across 180 modeled regimes on the left (36.1% overall quantum wins), coherent search lowers total cost whenever rare fractions and overhead permit, complemented by real 4-qubit IBM Kingston and IBM Fez hardware amplification on the right.",
      pins: [
        { x: 0.25, y: 0.50, title: "Modeled discovery cost ratio", desc: "Compares expected total cost of classical screening against noise-aware coherent search across rarity, setup cost, gate noise, and step cost ratio." },
        { x: 0.74, y: 0.44, title: "IBM Heron 4-qubit edge amplification", desc: "One Grover iteration boosts marked-edge detection probability 2.47x on IBM Kingston and 2.04x on IBM Fez (damped below the ideal unitary peak by gate noise), while step k = 2 returns near 1/4 already under ideal unitary rotation sin\u00b2(5\u03c0/6) = 0.25." },
        { x: 0.74, y: 0.80, title: "Selective deployment boundary", desc: "Identifies the exact hardware-cost regimes where coherent search outperforms classical edge screening rather than assuming unconditional advantage." }
      ]
    },
    "frontier-theory3d": {
      live3d: "theory",
      title: "Interactive 3D mathematical guarantees (Propositions 7.4\u20137.10)",
      hover: "Three rotatable 3D models illustrating curved-chart triangulation error, Chern-band warm-start zeros, and two-radii offset homology.",
      plain: "These three interactive scenes visualize the core hypotheses of Section 7. First, affine triangles interpolating exact vertices on a curved sheet halve height error fourfold per mesh doubling (Propositions 7.4\u20137.6). Second, on a rank-one Qi-Wu-Zhang band with Chern number +1 and gap \u2265 2 everywhere, any single continuous trial state hits zero occupied-band overlap at some momentum, requiring a second overlapping chart (Proposition 7.9). Third, counting only homology classes that span two offset radii r = \u03b4 and r + 2\u03b4 recovers exact Betti numbers whenever 4\u03b4 < reach (Proposition 7.10).",
      pins: [
        { x: 0.34, y: 0.45, title: "3D geometric model", desc: "Displays the curved parabolic patch, Brillouin momentum torus, or 3D union of offset balls with live rotation." },
        { x: 0.34, y: 0.86, title: "Parameter scrubber and presets", desc: "Adjusts mesh density n, momentum cut k = (0, 0), or the two certified offset radii." },
        { x: 0.78, y: 0.48, title: "Analytical readouts and scope limits", desc: "Tracks exact analytical quantities alongside the precise boundary conditions under which each proposition applies or refuses to certify." }
      ]
    }
  };

  /* ------------------------------------------------------------------------
     2. Figure-Specific Breakdowns for All 41 Manuscript Gallery Figures
     ------------------------------------------------------------------------ */
  var GALLERY_GUIDES = {
    /* ---------- SEARCH MANUSCRIPT FIGURES (10) ---------- */
    "qcprism_workflow_progression.png": {
      plain: "This overview contrasts the three QC PRISM stages on the same FitzHugh-Nagumo neuron model. The top row progresses from verifying one rare parameter (Search, Panel A), to mapping adaptive boxes and isolated opposite-regime pairs (Atlas, Panel B), to assembling oriented boundary charts with open fronts (Frontier, Panel C). The bottom row (Panels D to F) links those parameter sets to the underlying state-space trajectories.",
      pins: [
        { x: 0.18, y: 0.26, title: "Panel A: Stage 1 (Search)", desc: "Screens a finite parameter library to certify one first-hit point inside the curved tipping target." },
        { x: 0.50, y: 0.26, title: "Panel B: Stage 2 (Atlas)", desc: "Subdivides parameter space into resting, spiking, and undecided boxes while anchoring opposite-label witness pairs across the border." },
        { x: 0.82, y: 0.26, title: "Panel C: Stage 3 (Frontier)", desc: "Continues local crossing brackets into connected oriented curves while leaving sparse gaps marked as open fronts." },
        { x: 0.50, y: 0.75, title: "Panels D to F: Linked state trajectories", desc: "Shows damped resting spirals versus sustained limit-cycle spikes on opposite sides of the transition bracket." }
      ]
    },
    "qcphast_teaser_regime_map.png": {
      plain: "This summary maps when quantum search reduces verified evaluations and when classical structure dominates. Panel A moves from exact binary access (15.16x quantum query lead at 0.1% rarity) to informative scalar scores (2.24x) and 5% false-positive noise (0.29x, favoring classical). Panel B shows how target shape alone shifts the ratio at fixed rarity, and Panel C shows equation-aware classical solvers finishing four analytic systems in roughly one evaluation.",
      pins: [
        { x: 0.24, y: 0.27, title: "Panel A: Access and noise ladder", desc: "Points to the right of unity favor quantum search in verified queries; adding 5% static label noise reverses the advantage to classical search." },
        { x: 0.74, y: 0.27, title: "Panel B: Geometry dependence at 0.1% rarity", desc: "Fragmented checkerboards (5.28x) and curved manifolds (4.13x) favor quantum search, whereas smooth convex balls favor classical surrogates (0.78x)." },
        { x: 0.50, y: 0.75, title: "Panel C: Equation-aware classical baselines", desc: "When closed-form equations and derivatives are available, analytical root-finding solves four of seven systems in 1.00 to 1.29 evaluations." }
      ]
    },
    "pre_search_mechanism_interactome.png": {
      plain: "This architecture diagram traces the eight-stage feedback loop of QC PRISM Search. Control parameters drive hidden dynamical trajectories or atomic energy landscapes (Row I), measurements and exact verifiers filter candidate hits (Row II), and a 24-sample upfront pilot routes each problem either to classical surrogate search or to exact-verifier quantum amplification (Row III).",
      pins: [
        { x: 0.50, y: 0.18, title: "Row I (Boxes 1 to 3): Controls and dynamics", desc: "Parameter libraries modulate differential equations or potential energy surfaces toward attractors, bifurcations, and Morse saddles." },
        { x: 0.55, y: 0.49, title: "Row II (Boxes 4 and 5): Measurements and verifier", desc: "Surrogate scores or three-basis Pauli quantum readouts propose candidates, while every claimed discovery passes through the exact verifier." },
        { x: 0.34, y: 0.80, title: "Box 6: Pilot-only routing diagnostics", desc: "Twenty-four initial evaluations measure rank alignment, local smoothness, and false-positive purity before selecting the search branch." },
        { x: 0.74, y: 0.80, title: "Boxes 7 and 8: Search branches and topology", desc: "Smoothly aligned landscapes route to classical surrogates, while rough or misaligned landscapes switch to exact-verifier quantum search." }
      ]
    },
    "noise_phase_diagram.png": {
      plain: "These heatmaps chart the Classical-to-BBHT query ratio across target rarity p and static error rate eta. Under false-positive noise (Panel A) and symmetric noise (Panel C), parity breaks down near eta / p = 10 as decoy amplification swamps rare targets. By contrast, false-negative noise alone (Panel B) adds no decoys and preserves the quantum query reduction across all tested error levels.",
      pins: [
        { x: 0.26, y: 0.27, title: "Panel A: False-positive survival cliff", desc: "Light cells in the lower left maintain up to a 9.1x query lead, while dark cells past the dashed parity contour fall below random search." },
        { x: 0.74, y: 0.27, title: "Panel B: Benign false-negative noise", desc: "Missing up to 5% of genuine targets slightly shrinks the marked fraction without introducing false decoys, holding ratios between 8.2x and 9.2x." },
        { x: 0.26, y: 0.73, title: "Panel C: Symmetric label noise", desc: "Combined false positives and false negatives follow the same eta / p = 10 cliff governed by false-positive dilution." },
        { x: 0.74, y: 0.73, title: "Regime interpretation key", desc: "Summarizes the purity gating rule used to disable noisy binary amplification whenever false positives approach target rarity." }
      ]
    },
    "qcphast_access_survival.png": {
      plain: "Kaplan-Meier discovery curves trace 5,600 search trials up to a budget cap of 384 verified evaluations. Unknown-count quantum search (solid blue) crosses 90% discovery by evaluation 86 and solves 100% of trials, whereas score-guided classical heuristics climb quickly on easy pools and plateau between 79% and 87% on fragmented or deceptive targets.",
      pins: [
        { x: 0.26, y: 0.26, title: "Unknown-count quantum search (blue)", desc: "Crosses the 90% discovery mark at 86 evaluations and completes 100% of trials well before the 384-query cap." },
        { x: 0.66, y: 0.30, title: "Classical heuristic plateaus", desc: "Cross-Entropy, Subset Simulation, and Gaussian-process policies stall between 79% and 87% when targets break into disconnected regions." },
        { x: 0.56, y: 0.66, title: "Uniform random baseline (gray)", desc: "Unguided random sampling grows linearly and reaches only 32% discovery at 384 evaluations." }
      ]
    },
    "qcphast_geometry_success.png": {
      plain: "Holding target rarity fixed at 0.1%, this benchmark varies only target shape across 2, 8, and 32 ambient dimensions. On smooth convex balls (left), classical surrogates exploit clean gradients for 100% success. On curved manifolds, thin boundary bands, and fragmented checkerboards (right), classical discovery rates fall sharply in 8D and 32D while quantum search remains shape-independent at 100%.",
      pins: [
        { x: 0.50, y: 0.19, title: "Panel A: Two-dimensional space", desc: "In two dimensions, classical heuristics succeed across most shapes apart from the most fragmented checkerboard." },
        { x: 0.50, y: 0.50, title: "Panel B: Eight-dimensional space", desc: "Checkerboard solve rates for classical heuristics drop to 33% to 38% (shaded warning zone) while quantum search stays at 100%." },
        { x: 0.78, y: 0.82, title: "Panel C: Thirty-two-dimensional space", desc: "High-dimensional thin bands and checkerboards reduce classical heuristics to 29% to 41% success at the 384-evaluation cap." }
      ]
    },
    "fhn_search_classical_vs_quantum.png": {
      plain: "This figure evaluates five rare FitzHugh-Nagumo neuron targets requiring full ODE integration (Panel A), illustrates bistable coexistence at identical parameters (Panel B), and presents live 3-qubit and 4-qubit Grover amplification runs on the 156-qubit IBM Kingston processor (Panel C).",
      pins: [
        { x: 0.50, y: 0.25, title: "Panel A: Five ODE neuron targets", desc: "On finite-horizon chaos (M4), exact quantum search solves all 15/15 nonempty pools in 81.4 queries (18x fewer than uniform) while classical heuristics stall." },
        { x: 0.25, y: 0.74, title: "Panel B: Bistable coexistence (M1)", desc: "At identical control parameters, a small initial displacement decays to rest (blue) while a larger perturbation locks into sustained spiking (red)." },
        { x: 0.74, y: 0.74, title: "Panel C: IBM Kingston Grover circuits", desc: "Calibrated hardware runs with dynamical decoupling exceed equal-query classical guessing on every nonzero-step circuit, reaching 2.9x at k = 2." }
      ]
    },
    "oracle_resource_scaling.png": {
      plain: "Converting abstract query counts into fault-tolerant logic gates clarifies real wall-clock scaling. In Panel A, reversible arithmetic overhead keeps classical CPUs faster until coordinate-defined libraries exceed 10\u00b9\u2076 items, whereas serial unary QROM (red) hits a floor of 1.41 million times slower near 241,000 items and diverges upward. Panel B verifies radix-4 Bennett checkpointing, executing thousands of reversible ODE steps in logarithmic qubit memory.",
      pins: [
        { x: 0.26, y: 0.36, title: "Panel A: Serial QROM divergence", desc: "Scanning an unstructured N-item table inside every Grover call produces an N\u00b7\u221aN cost curve that bottoms out at 1.41 million times slower and never reaches parity." },
        { x: 0.28, y: 0.64, title: "Panel A: Coordinate and RK4 circuits", desc: "Formula-evaluated circuits decrease smoothly as 1 / \u221aN, crossing wall-clock parity beyond 10\u00b9\u2076 to 10\u00b9\u2079 candidates." },
        { x: 0.74, y: 0.48, title: "Panel B: Radix-4 Bennett checkpointing", desc: "Recursive forward-and-backward uncomputation fits 4,096 steps into 20 registers and 16,384 steps into 23 registers." }
      ]
    },
    "materials_saddles_routing_morse.png": {
      plain: "Across 55,616 real transition-state pathways in MaterialsSaddles, Panel A shows that a 24-sample blind pilot keeps well-aligned battery and oxide tasks (T1 and T2) on classical GP-LCB while switching misaligned, higher-order, and flat-ridge tasks (T3 to T5) to exact-verifier search, reducing verified queries 2.4x to 4.1x. Panel B documents how battery migration barriers rise systematically with saddle Morse index as local atomic crowding increases.",
      pins: [
        { x: 0.24, y: 0.52, title: "Panel A: Blind pilot routing (T1 to T5)", desc: "Including all 24 upfront pilot samples, the router attains 93.53% accuracy across tasks and cuts evaluations up to 4.1x where surrogates fail." },
        { x: 0.64, y: 0.52, title: "Panel B: Pathway counts by Morse index", desc: "Most battery pathways are standard index-1 passes (k = 1), accompanied by significant populations of multi-direction branching saddles (k >= 2)." },
        { x: 0.86, y: 0.38, title: "Panel B: Rising barrier staircase", desc: "Median forward energy barriers climb steadily from 0.76 eV (k = 0) and 0.95 eV (k = 1) to 1.50 eV for higher-order saddles (k >= 5)." }
      ]
    },
    "materials_saddles_topology_qpu.png": {
      plain: "Panel A tracks incremental battery reaction-network discovery, showing that barrier-guided active search nearly doubles the count of discovered closed ion-migration loops (\u03b2\u2081 = 58.9 versus 31.3) compared with uniform screening. Panel B reports live measurements on 156-qubit IBM Kingston and IBM Marrakesh chips, confirming 5/5 Grover wins over equal-query classical guessing alongside 34.6x to 87.9x stronger saddle separation under three-basis Pauli readout.",
      pins: [
        { x: 0.26, y: 0.50, title: "Panel A: Reaction-graph loop discovery", desc: "Prioritizing low-barrier transition states uncovers nearly twice as many closed transport loops within 500 evaluations as uniform sampling." },
        { x: 0.74, y: 0.30, title: "Panel B: Three-basis Pauli separation", desc: "Measuring multi-angle ZXZ stabilizers raises transition-state classification accuracy to 70.0% versus 25.1% for Z-only readout." },
        { x: 0.74, y: 0.62, title: "Panel B: IBM Kingston and Marrakesh runs", desc: "Readout-mitigated target probabilities on both Heron R2 processors surpass equal-query classical baselines on all five transition-state circuits." }
      ]
    },

    /* ---------- ATLAS MANUSCRIPT FIGURES (10) ---------- */
    "primal_dual_interactome.png": {
      plain: "This schematic outlines the closed-loop architecture of QC PRISM Atlas. Parameter controls drive dynamical trajectories (Row I), multi-horizon integration corroborates behavior without mislabeling slow boundary transients (Row II), and a two-store archive couples adaptive box refinement (Tree A) with a split-invariant witness ledger (W) under a gain-per-second timekeeper (Row III).",
      pins: [
        { x: 0.50, y: 0.18, title: "Row I (Boxes 1 to 3): Controls and state space", desc: "Control parameters shape the vector field governing phase portraits, limit cycles, and forced phase tori." },
        { x: 0.56, y: 0.48, title: "Row II (Boxes 4 and 5): Multi-horizon corroboration", desc: "Labels are corroborated only when fast initial screens agree with 4x longer shifted-start simulations." },
        { x: 0.44, y: 0.76, title: "Boxes 6A and 6B: Two-store evidence archive", desc: "Adaptive Tree A maps broad interiors while decoupled Ledger W preserves opposite-regime brackets across every spatial split." },
        { x: 0.18, y: 0.76, title: "Box 7: Gain-per-second scheduler", desc: "Balances fast screening, long corroboration reruns, and witness bisection according to expected information gain per wall-clock second." }
      ]
    },
    "linked_parameter_map.png": {
      plain: "This 64x64 corroborated reference map (12,288 ODE integrations) resolves twelve distinct dynamical regimes of the periodically driven FitzHugh-Nagumo neuron. A quiet subthreshold strip along low forcing amplitude gives way to a broad 1:1 phase-locked region, diagonal multi-period Arnold tongues (Periods 2 to 10), a verified chaotic wedge, and 10.6% gray slow-relaxation boundary collars.",
      pins: [
        { x: 0.16, y: 0.36, title: "Subthreshold equilibrium strip", desc: "At weak forcing amplitude along the left edge, membrane voltage settles into small subthreshold oscillations without spiking." },
        { x: 0.54, y: 0.22, title: "Broad 1:1 phase-locked sea", desc: "Across the upper interior, the neuron locks into a single regular action potential per forcing cycle." },
        { x: 0.50, y: 0.46, title: "Higher-period Arnold tongues", desc: "Diagonal locking bands pack Period-2 through Period-10 firing ratios tightly side by side." },
        { x: 0.38, y: 0.74, title: "Chaotic wedge and slow collars", desc: "A narrow chaotic pocket sits adjacent to slow-settling gray boundaries where finite-horizon runs remain honestly undecided." }
      ]
    },
    "evidence_architecture.png": {
      plain: "This four-panel figure isolates the structural principles behind Budgeted Evidence Atlas. Panel A shows the withheld Brusselator Hopf boundary. Panel B illustrates how subdividing a mixed box separates opposite-label points into uniform child boxes unless stored in Ledger W. Panel C depicts geometric midpoint halving, and Panel D documents multi-objective rank reversals between interior accuracy and boundary recall.",
      pins: [
        { x: 0.26, y: 0.26, title: "Panel A: Withheld Brusselator control plane", desc: "The analytic parabola b = 1 + a\u00b2 divides damped steady states from sustained oscillations." },
        { x: 0.74, y: 0.26, title: "Panel B: Box tree versus witness ledger", desc: "Splitting a mixed box isolates opposite labels in separate child cells; storing the pair in Ledger W preserves boundary memory." },
        { x: 0.26, y: 0.74, title: "Panel C: Midpoint bisection contraction", desc: "Each corroborated midpoint evaluation halves the chord width while leaving the bracket intact whenever a midpoint stays undecided." },
        { x: 0.74, y: 0.74, title: "Panel D: Multi-objective rank reversals", desc: "Policies that minimize interior classification error can simultaneously drop to zero verified boundary recall." }
      ]
    },
    "local_transition_witness.png": {
      plain: "A local transition witness consists of two corroborated parameters carrying distinct dynamical labels across a parameter chord (Panel A). Along that chord, any continuous stability diagnostic that changes sign between endpoints guarantees at least one genuine transition crossing in the unsampled interior (Panel B).",
      pins: [
        { x: 0.26, y: 0.52, title: "Panel A: Corroborated opposite-regime pair", desc: "Two verified parameter points with opposite labels anchor a witness chord spanning the hidden transition boundary." },
        { x: 0.62, y: 0.68, title: "Panel B: Negative diagnostic endpoint", desc: "At chord coordinate s = 0, the stability score is confirmed negative inside the resting regime." },
        { x: 0.78, y: 0.36, title: "Panel B: Guaranteed interior sign change", desc: "By continuity, a sign change from negative to positive traps at least one crossing strictly between the endpoints." }
      ]
    },
    "multisystem_phase_maps_2d.png": {
      plain: "Corroborated two-dimensional phase maps span all five benchmark oscillators: Driven Pendulum (A), Driven Duffing (B), Driven FitzHugh-Nagumo (C), Coupled 4D Two-Neuron Circuit (D), and the withheld Brusselator (E). Contracted gold witness chords from Budgeted Evidence lock tightly onto each transition boundary, whereas unbudgeted baselines accumulate red X unresolved stalls in slow collars.",
      pins: [
        { x: 0.50, y: 0.20, title: "Panels A and B: Driven Pendulum and Duffing", desc: "Resolves rotational locking, period-doubling boundaries, and chaotic pockets under periodic mechanical forcing." },
        { x: 0.50, y: 0.50, title: "Panels C and D: Driven and coupled neurons", desc: "Captures dense Arnold-tongue networks and synchronous versus out-of-phase firing in four state dimensions." },
        { x: 0.28, y: 0.82, title: "Panel E: Withheld Brusselator transfer", desc: "Without retuning controller weights, contracted witness brackets align directly along the unseen Hopf parabola b = 1 + a\u00b2." }
      ]
    },
    "sampling_sequence.png": {
      plain: "Four snapshots trace adaptive refinement on the withheld Brusselator from 16 queries (Panel A) through 64 (Panel B) and 256 (Panel C) to 1,024 queries (Panel D). Broad uniform interiors remain in large coarse boxes while fine cells and contracted witness brackets concentrate directly along the curved Hopf boundary.",
      pins: [
        { x: 0.26, y: 0.26, title: "Panel A (16 queries): Pilot scan", desc: "Five initial coarse boxes identify the first sign change across the parameter plane." },
        { x: 0.74, y: 0.26, title: "Panel B (64 queries): Initial boundary boxes", desc: "Undecided pink cells straddle the Hopf curve as early witness pairs begin midpoint contraction." },
        { x: 0.26, y: 0.74, title: "Panel C (256 queries): Matched benchmark budget", desc: "Thirteen adaptive boxes resolve both regimes while persistent witness chords pinch along the parabola." },
        { x: 0.74, y: 0.74, title: "Panel D (1,024 queries): Fine boundary tracking", desc: "Thirty-seven boxes hug the entire Hopf curve while leaving deep resting and oscillating interiors unsplit." }
      ]
    },
    "r2_phase_map_spatial.png": {
      plain: "Seed-0 sampling layouts compare Budgeted Evidence directly against BALPI on Driven FHN (Panel A), Jump-GP on Driven Duffing (Panel B), and a 4-qubit Projected Quantum Kernel on the Brusselator (Panel C). Competing policies scatter queries with zero persistent witnesses across box splits, whereas Budgeted Evidence anchors tight gold chords across each boundary.",
      pins: [
        { x: 0.26, y: 0.26, title: "Panel A: Driven FHN versus BALPI", desc: "Budgeted Evidence retains 7 contracted brackets (median width 0.043) along Arnold-tongue walls versus 0 for BALPI." },
        { x: 0.74, y: 0.26, title: "Panel B: Driven Duffing versus Jump-GP", desc: "Focuses refinement along the transition arc (width 0.006) rather than stalling in slow chaotic regions." },
        { x: 0.26, y: 0.74, title: "Panel C: Brusselator versus 4-qubit PQK", desc: "Pinches witness chords to width 0.016 along b = 1 + a\u00b2 compared with 0.156 for unbracketed quantum-kernel scoring." },
        { x: 0.74, y: 0.74, title: "Shared regime and overlay legend", desc: "Identifies regime colors alongside corroborated queries, unresolved slow-collar stalls, and persistent witness chords." }
      ]
    },
    "r2_phase_map_metrics.png": {
      plain: "Quantitative metrics aggregate 800 matched 256-evaluation runs across ten mapping policies and five two-dimensional oscillators with 95% bootstrap confidence intervals. Budgeted Evidence leads verified boundary recall (0.177, 2.2x Tree-LSE) and is the only method with nonzero persistent witnesses (3.19, Panel A), halves median bracket width to 0.064 (Panel B), and exposes the interior-accuracy versus slow-collar trade-off (Panel C).",
      pins: [
        { x: 0.26, y: 0.27, title: "Panel A: Boundary recall and persistent witnesses", desc: "Budgeted Evidence achieves 0.177 recall and 3.19 persistent witnesses while all nine baselines retain 0.00 witnesses after splits." },
        { x: 0.74, y: 0.27, title: "Panel B: Median bracket width", desc: "Contracts opposite-label border brackets to 0.064 versus 0.115 to 0.145 across competing policies." },
        { x: 0.50, y: 0.75, title: "Panel C: Interior accuracy versus unresolved queries", desc: "Jump-GP and BALPI lead global interior classification at the cost of higher unresolved slow-collar query counts." }
      ]
    },
    "boundary_aware_interpolation.png": {
      plain: "This benchmark demonstrates how witness-bracketed branch splitting eliminates spurious waveforms near abrupt transitions. Across a 2D neuron threshold (Panel A), cross-regime blending introduces an artificial voltage bump on the resting side while our branch GP stays flat (Panel B). Along the chord, selective abstention isolates the narrow bracket [s-, s+] (Panel C), cutting 2D near-boundary RMSE by 2.44x across matched budgets (Panel D).",
      pins: [
        { x: 0.26, y: 0.26, title: "Panel A: Parameter plane and witness chord", desc: "Anchors a narrowed witness bracket separating quiet resting settings (blue) from sustained spiking settings (coral)." },
        { x: 0.74, y: 0.26, title: "Panel B: Elimination of resting-side artifacts", desc: "At a quiet query near the jump, global smoothing invents a spurious oscillation while branch-restricted GP matches the flat ground truth." },
        { x: 0.26, y: 0.74, title: "Panel C: Amplitude jump and abstention band", desc: "Fits independent curves on each side of [s-, s+] and abstains inside the unbisected gap rather than blurring regimes." },
        { x: 0.74, y: 0.74, title: "Panel D: 2D near-boundary error scaling", desc: "Reduces normalized collar RMSE to 0.079 at 144 evaluations versus 0.192 for Global GP and 0.252 for Jump GP." }
      ]
    },
    "access_routing.png": {
      plain: "This three-column guide matches dynamical mapping methods to the structural information a simulator exposes. Black-box trajectory simulators with multiple regimes and slow boundary stalls align with Budgeted Evidence Atlas (Column 1); smooth scalar threshold scores suit variance-reduction level-set Gaussian processes (Column 2); explicit equations with Jacobians suit classical numerical continuation (Column 3).",
      pins: [
        { x: 0.18, y: 0.55, title: "Column 1: Trajectory-only simulators", desc: "Budgeted Evidence Atlas handles noisy black-box multi-regime dynamics, slow transients, and discontinuous jumps without equations." },
        { x: 0.50, y: 0.55, title: "Column 2: Smooth scalar score oracles", desc: "Level-set Gaussian-process rules excel when a continuous signed distance score is available without slow-collar stalls." },
        { x: 0.82, y: 0.55, title: "Column 3: Equation-aware continuation", desc: "When closed-form differential equations, Jacobians, and branch seeds are known, AUTO and MatCont trace curves directly." }
      ]
    },

    /* ---------- FRONTIER MANUSCRIPT FIGURES (27) + CONCEPT GUIDE (10) ---------- */
    "fig_intro_trilogy_ladder.png": {
      plain: "Panels A through C place all three stages of QC PRISM on the same parameter landscape. Search verifies a single rare parameter inside a target pocket (Panel A), Atlas splits the domain into boxes and retains isolated opposite-regime brackets (Panel B), and Frontier links co-oriented crossings into connected boundary charts while marking sparse gaps openly as open fronts (Panel C).",
      pins: [
        { x: 0.18, y: 0.54, title: "Panel A: Stage 1 (Search)", desc: "Locates a single verified rare-regime setting inside a candidate library." },
        { x: 0.50, y: 0.54, title: "Panel B: Stage 2 (Atlas)", desc: "Partitions parameter space into boxes and retains isolated opposite-regime witness brackets." },
        { x: 0.82, y: 0.54, title: "Panel C: Stage 3 (Frontier)", desc: "Assembles co-oriented boundary charts, uncovers disconnected islands, and marks unresolved arcs as open fronts." }
      ]
    },
    "fig_intro_dual_and_cooriented.png": {
      plain: "Transitions live in parameter space (Panel A) yet are observed only by integrating the physical system in state space (Panel B). Zooming into a narrow quasiperiodic locking ribbon (Panel C) shows why opposite corridor walls carry opposing signed crossing chords, allowing co-oriented linking to eliminate false cross-gap edges completely (0.00 versus 98.1 for GP-Straddle at B = 2,048, Panel D).",
      pins: [
        { x: 0.26, y: 0.28, title: "Panel A: Driven FitzHugh-Nagumo parameter plane", desc: "Localized Frontier crossings trace the five dynamical regimes across forcing amplitude and frequency." },
        { x: 0.76, y: 0.28, title: "Panel B: Four integrated state-space orbits", desc: "Shows subthreshold response, 1:1 phase locking, quasiperiodic torus motion, and chaotic trajectories at markers 1 to 4." },
        { x: 0.26, y: 0.74, title: "Panel C: Close-up of a narrow locking ribbon", desc: "Opposite walls of the thin quasiperiodic tongue carry opposing signed crossing chords (u\u1d62 \u00b7 u\u2c7c < 0)." },
        { x: 0.76, y: 0.74, title: "Panel D: Co-oriented chart separation", desc: "Requiring aligned crossing chords keeps narrow walls separate (0.00 false links versus 98.1 for GP-Straddle at B = 2,048)." }
      ]
    },
    "physical_loci.png": {
      plain: "Classical and quantum transition loci share sharp local geometry. In the top row (Panels A and B), the Hopf-Bautin oscillator forms a narrow bistable wedge of width b\u00b2 / 4 alongside rest-basin probability contours and state-space separatrices. In the bottom row (Panels C and D), a three-level quantum system contrasts an exact gap-closing transition with an open-gap avoided crossing.",
      pins: [
        { x: 0.26, y: 0.26, title: "Panel A: Bautin wedge and basin contours", desc: "Between the Hopf line and fold parabola, resting and periodic attractors coexist with smoothly varying basin fractions." },
        { x: 0.74, y: 0.26, title: "Panel B: Coexisting attractors and separatrix", desc: "An unstable dashed limit cycle separates initial conditions that decay to rest from those converging to the outer cycle." },
        { x: 0.26, y: 0.74, title: "Panel C: Exact versus avoided quantum crossing", desc: "Solid eigenvalues touch at zero gap, whereas dashed levels veer apart without a ground-state phase transition." },
        { x: 0.74, y: 0.74, title: "Panel D: Excited-state gap contours", desc: "Level sets of the energy gap encircle a central degeneracy point in two quantum control parameters." }
      ]
    },
    "classical_geometry.png": {
      plain: "The four stages of Classical Frontier (Algorithm 1) operate in concert: global exploration segments uncover separate components (Panel A), midpoint bisection contracts brackets while splitting if a third regime appears (Panel B), tangent predictor-corrector steps advance efficiently along each curve (Panel C), and co-oriented chart assembly links compatible neighbors while marking unfinished arcs as open fronts (Panel D).",
      pins: [
        { x: 0.26, y: 0.28, title: "Panel A: Global edge discovery", desc: "Periodic space-filling test chords ensure that disconnected boundary components are eventually intersected." },
        { x: 0.74, y: 0.28, title: "Panel B: Bracket contraction and splitting", desc: "Bisection halves bracket width at every step and spawns two sub-brackets whenever an intermediate regime appears at the midpoint." },
        { x: 0.26, y: 0.74, title: "Panel C: Tangent predictor-corrector step", desc: "Extrapolates along the local boundary tangent and bisects a short perpendicular bracket back onto the curve." },
        { x: 0.74, y: 0.74, title: "Panel D: Co-oriented charts and open front", desc: "Joins only same-orientation crossings into local charts while flagging sparse boundary segments openly in red." }
      ]
    },
    "quantum_geometry.png": {
      plain: "Along a circular constant-gap contour surrounding a quantum degeneracy (Panel A), moving radially alters the energy gap with zero ground-state rotation, whereas moving tangentially rotates the quantum eigenstate rapidly with Fubini-Study arclength metric g(s, s) = 1 / (4 r\u00b2). Panel B confirms that state infidelity grows quadratically along the tangential arc while staying identically zero along the radial ray.",
      pins: [
        { x: 0.26, y: 0.52, title: "Panel A: Anisotropic quantum metric on a gap ring", desc: "Tangential arclength yields g(s, s) = 1 / (4 r\u00b2) while radial steps experience zero state rotation." },
        { x: 0.74, y: 0.36, title: "Panel B: Quadratic tangential infidelity", desc: "State overlap drops as s\u00b2 / 4 along the constant-gap circle, motivating metric-regulated continuation step sizes." },
        { x: 0.74, y: 0.80, title: "Panel B: Zero radial infidelity", desc: "Confirms that metric magnitude governs step sensitivity without certifying whether the spectral gap actually closes." }
      ]
    },
    "fig_c1_planar_benchmarks.png": {
      plain: "Across 1,792 runs spanning eight planar benchmark geometries, Classical Frontier achieves 3.5x to 3.8x lower Hausdorff error at 512 evaluations (Panel A), maintains near-complete whole-component recall across budgets (Panel B), eliminates false cross-gap links completely (0.00 versus 65 to 753 for baselines, Panel C), and leads tolerance attainment (Panel D).",
      pins: [
        { x: 0.26, y: 0.28, title: "Panel A: Hausdorff geometric error", desc: "Algorithm 1 achieves the lowest median boundary error across budgets from 512 to 4,096 evaluations." },
        { x: 0.74, y: 0.28, title: "Panel B: Whole-component recall", desc: "Combining periodic global edges with tangent continuation recovers small and closely nested components reliably." },
        { x: 0.26, y: 0.74, title: "Panel C: False cross-gap connections", desc: "Co-oriented linking maintains 0.00 incorrect connections at 2,048 evaluations compared with 98.1 for GP-Straddle and 753.1 for Cell Subdivision." },
        { x: 0.74, y: 0.74, title: "Panel D: Tolerance attainment rate", desc: "Measures the fraction of runs meeting the strict geometric error target \u03b5 = 0.025 as budget increases." }
      ]
    },
    "fig_c2_classical_odes.png": {
      plain: "On continuous-time ODE benchmarks, Panel A confirms Monte Carlo convergence of Bautin basin-probability boundaries as ensemble size grows, Panel B verifies the Brusselator slow-collar width shrinking as 1 / T with integration horizon, Panel C captures temporary Lorenz preturbulent chaos reclassifying to steady equilibrium at longer horizons, and Panel D compares five-system boundary coverage at 256 evaluations.",
      pins: [
        { x: 0.26, y: 0.28, title: "Panel A: Bautin basin-fraction convergence", desc: "Confidence interval width for rest-basin probability contours contracts at the expected inverse square-root rate." },
        { x: 0.74, y: 0.28, title: "Panel B: Brusselator Hopf-collar scaling", desc: "Extending integration time T shrinks the undecided Hopf strip cleanly from 0.141 down to 0.007." },
        { x: 0.26, y: 0.74, title: "Panel C: Lorenz preturbulent reclassification", desc: "Long-lived chaotic transients seen at T = 80 settle onto stable equilibria by T = 960 across rho in [21, 24]." },
        { x: 0.74, y: 0.74, title: "Panel D: Five-ODE boundary coverage", desc: "Frontier surpasses GP-Straddle and Sobol sampling at equal 256-evaluation budgets across all five dynamical systems." }
      ]
    },
    "fig_c4_3d_and_highd.png": {
      plain: "When a two-dimensional boundary is embedded inside rotated high-dimensional spaces up to d = 32, active-subspace projection from pilot gradients cuts projected Hausdorff error 24.7x relative to unprojected Sobol sampling at d = 10 (0.0100 versus 0.2471, Panel A), maintains near-unit boundary precision under random rotations (1.000 at d = 10 and 0.999 at d = 32, Panel B), and accurately recovers the hidden active plane (Panel C).",
      pins: [
        { x: 0.26, y: 0.28, title: "Panel A: Projected Hausdorff error", desc: "Gradient-covariance projection tracks the oracle subspace closely while unprojected sampling degrades rapidly with ambient dimension d." },
        { x: 0.74, y: 0.28, title: "Panel B: Precision under Haar rotations", desc: "Confirmed bisected crossings maintain 1.000 precision at d = 10 and 0.999 at d = 32 regardless of coordinate rotation." },
        { x: 0.50, y: 0.74, title: "Panel C: Active-subspace estimation error", desc: "Gradient covariance isolates the hidden 2D active plane far more accurately than random-projection or chord-PCA estimates." }
      ]
    },
    "fig_q1_bloch_qgt_iqae.png": {
      plain: "Core Quantum Frontier subroutines scale cleanly near sharp transitions. Panel A shows iterative quantum amplitude estimation (IQAE, log-log slope -1.044) attaining 100% tolerance coverage with 34x fewer state preparations than classical shot averaging (slope -1.990) at precision 0.0025. Panel B shows metric-regulated continuation maintaining minimum state overlap at 0.936 versus 0.694 for uniform stepping at Delta = 0.02, and Panel C benchmarks finite-difference metric error.",
      pins: [
        { x: 0.26, y: 0.28, title: "Panel A: Coherent IQAE query scaling", desc: "Amplitude estimation scales near 1 / \u03b5 (slope -1.044) rather than 1 / \u03b5\u00b2 (-1.990), yielding a 34x preparation savings at \u03b5 = 0.0025 with 100% tolerance attainment." },
        { x: 0.74, y: 0.28, title: "Panel B: Metric-regulated step fidelity", desc: "Shortening steps across high-curvature avoided crossings keeps adjacent state overlap above 0.936 down to Delta = 0.02." },
        { x: 0.50, y: 0.74, title: "Panel C: Quantum metric estimation error", desc: "Compares finite-difference Fubini-Study metric accuracy under standard shot sampling versus coherent amplitude estimation." }
      ]
    },
    "fig_d2_alg2_discovery_breakeven.png": {
      plain: "This analysis characterizes coherent quantum edge search (Algorithm 2) under realistic superconducting noise. Panel A aligns modeled 4-qubit Grover amplification curves with IBM Heron measurements. Panel B compares island-miss probabilities against classical edge screening as target rarity shrinks, and Panel C maps total quantum-to-classical cost across relative per-step execution costs.",
      pins: [
        { x: 0.26, y: 0.28, title: "Panel A: Noisy 4-qubit edge search", desc: "Depolarizing gate noise bounds optimal Grover depth to 1 to 2 iterations, matching measured IBM Heron data." },
        { x: 0.74, y: 0.28, title: "Panel B: Discovery failure probability", desc: "At rare marked fraction p = 0.01, unknown-count quantum search drives miss probability toward zero far earlier than classical edge screening." },
        { x: 0.50, y: 0.74, title: "Panel C: End-to-end cost break-even", desc: "Plots total discovery cost ratio across relative step costs to identify where coherent search pays off." }
      ]
    },
    "fig_p6_heron_hardware_wave2.png": {
      plain: "Real superconducting hardware measurements across 150 circuits (243,712 shots) on 156-qubit IBM Fez and IBM Kingston processors validate all four quantum primitives: 6-qubit Cluster-Ising stabilizers outperforming blind local Z readout (Panel A), coherent 1-qubit IQAE depth tracking (Panel B), 5-qubit topological Berry plaquettes certifying all 8/8 phases across both devices (Panel C), and 4-qubit Grover edge amplification (Panel D).",
      pins: [
        { x: 0.26, y: 0.28, title: "Panel A: 6-qubit Cluster-Ising stabilizers", desc: "Readout-mitigated multi-qubit ZXZ stabilizers cleanly distinguish topological phases on ibm_fez where local-Z expectations remain \u2264 0.056." },
        { x: 0.74, y: 0.28, title: "Panel B: 1-qubit IQAE depth tracking", desc: "Measured probabilities on ibm_fez and ibm_kingston follow the exact sin\u00b2((2k + 1)\u03c6) amplification curve through k = 4." },
        { x: 0.26, y: 0.74, title: "Panel C: 5-qubit QWZ Berry plaquettes", desc: "All four plaquettes on ibm_fez and all four on ibm_kingston (8/8 total) satisfy the phase-certification criterion." },
        { x: 0.74, y: 0.74, title: "Panel D: 4-qubit Grover edge amplification", desc: "A single Grover step amplifies marked crossing-edge detection 2.47x on ibm_kingston and 2.04x on ibm_fez." }
      ]
    },
    "fig_h1_alg1_ablations_alg4_loso.png": {
      plain: "Component ablations and leave-one-system-out transfer tests validate Algorithms 1 and 4 across 768 multifidelity episodes. Removing tangent continuation raises mean Hausdorff error 2.9x (Panel A), Algorithm 4 improves combined geometric and component-recall loss over single-fidelity Sobol (Panel B), and comparing strict frozen zero-shot transfer against warm-prior online MAP adaptation shows how light online updating recovers cross-family shift on the Kerr resonator while leading component recall at 0.371 (Panel C).",
      pins: [
        { x: 0.26, y: 0.28, title: "Panel A: Algorithm 1 ablations", desc: "Disabling tangent continuation increases mean boundary error from 0.029 to 0.084, confirming the central role of local curve-following." },
        { x: 0.74, y: 0.28, title: "Panel B: Multifidelity controller comparison", desc: "Algorithm 4 achieves the lowest combined geometric and component-recall loss across matched budgets." },
        { x: 0.50, y: 0.74, title: "Panel C: Strict frozen vs. warm-prior MAP LOSO transfer", desc: "Strict frozen zero-shot transfer beats Sobol overall while degrading on shifted Kerr optics; warm-prior online MAP adaptation restores Kerr performance and achieves 0.371 mean component recall." }
      ]
    },
    "fig_s_lorenz_and_antiparallel.png": {
      plain: "Four canonical failure modes motivate open-front reporting and signed co-oriented continuation. In the top row, preturbulent Lorenz trajectories at \u03c1 = 23 decay onto a steady equilibrium after long chaotic transients (Panel A), whereas sustained chaos at \u03c1 = 28 persists across all time (Panel B). In the bottom row, opposing normals prevent proximity graphs from pinching a dumbbell neck into two separate loops (Panel C), while higher-order double-beak tangencies are left honestly open rather than closed speculatively (Panel D).",
      pins: [
        { x: 0.26, y: 0.24, title: "Panel A: Preturbulent Lorenz decay (\u03c1 = 23)", desc: "Chaotic transients swirl for more than fifty time units before collapsing abruptly onto the steady fixed point, explaining why longer horizons revise finite-time brackets." },
        { x: 0.74, y: 0.24, title: "Panel B: Sustained Lorenz chaos (\u03c1 = 28)", desc: "Above the critical threshold, trajectories stay aperiodic across all integration horizons." },
        { x: 0.26, y: 0.74, title: "Panel C: Dumbbell neck with antiparallel normals", desc: "Across the pinched neck, opposite sides carry opposing signed normals (u\u2081 \u00b7 u\u2082 = \u22121), blocking proximity linking from splitting one loop into two." },
        { x: 0.74, y: 0.74, title: "Panel D: Double-beak higher-order tangency", desc: "Where two branches share a coincident tangent, Frontier marks the unresolved apex explicitly as an open front instead of inventing a false connection." }
      ]
    },
    "discovery_difficulty.png": {
      plain: "Two canonical planar configurations illustrate why black-box boundary reconstruction becomes difficult. In Panel A, a disconnected rare component covers only 0.64% of the domain and escapes sparse grids or local continuation started elsewhere. In Panel B, two closely spaced boundaries separated by width 0.05 carry opposite crossing directions, causing distance-only linking to bridge across the corridor.",
      pins: [
        { x: 0.26, y: 0.52, title: "Panel A: Rare disconnected island", desc: "Occupying 0.64% of the domain, this pocket requires periodic global search edges or coherent amplification to guarantee discovery." },
        { x: 0.62, y: 0.36, title: "Panel B: Narrow two-wall corridor", desc: "Outer regions on both sides share the same label, hiding the narrow inner strip from coarse uniform probes." },
        { x: 0.78, y: 0.66, title: "Panel B: Opposite crossing normals", desc: "Green signed crossing chords point in opposite directions across the 0.05 gap, distinguishing the two walls." }
      ]
    },
    "fig_reconstruction_difficulty.png": {
      plain: "Four analytical scaling laws quantify the difficulty of our benchmark suite: random point count for 95% discovery of a small island grows as 1 / r\u2082\u00b2 (Panel A), guaranteed offset-homology recovery requires Hausdorff error below one-eighth of the gap (Panel B), the Bautin coexistence corridor narrows quadratically as b\u00b2 / 4 (Panel C), and coherent estimation scales as 1 / z versus 1 / z\u00b2 classically (Panel D).",
      pins: [
        { x: 0.26, y: 0.28, title: "Panel A: Island discovery sample scaling", desc: "Detecting an island of radius 0.015 with 95% probability requires more than 4,200 uniform random evaluations." },
        { x: 0.74, y: 0.28, title: "Panel B: Offset-homology separation margin", desc: "Boundary error below one-eighth of the inter-component gap guarantees exact Betti-number recovery via inclusion-map rank." },
        { x: 0.26, y: 0.74, title: "Panel C: Bautin corridor narrowing", desc: "Halving parameter b narrows the bistable corridor fourfold, testing fine-scale wall separation." },
        { x: 0.74, y: 0.74, title: "Panel D: Classical versus coherent slope scaling", desc: "Shows growing sample reduction near weak crossings when coherent amplitude estimation replaces independent shots." }
      ]
    },
    "fig_s_offset_two_radii.png": {
      plain: "The top row illustrates Proposition 7.10 on 24 unit-circle samples: offset balls at r = 0.14 and r + 2\u03b4 = 0.42 preserve the central hole (Panel A), and the rank of the inclusion map across [r, r + 2\u03b4] filters out short noise bars to recover the exact loop (\u03b2\u2081 = 1, Panel B). The bottom row shows a thin annulus where ordinary Vietoris-Rips bridges the gap to give (\u03b2\u2080, \u03b2\u2081) = (1, 1) (Panel C), while co-oriented Rips (u\u1d62 \u00b7 u\u2c7c > 0.15) keeps both loops cleanly separated with exact (\u03b2\u2080, \u03b2\u2081) = (2, 2) (Panel D).",
      pins: [
        { x: 0.24, y: 0.26, title: "Panel A: Nested Euclidean offsets", desc: "Offset balls at r = 0.14 and r + 2\u03b4 = 0.42 enclose the exact central hole of the unit circle without closing it prematurely." },
        { x: 0.72, y: 0.26, title: "Panel B: H\u2081 barcode and inclusion rank", desc: "Counting only classes persisting from r to r + 2\u03b4 discards short sampling bars and certifies dim im[H\u2081(X^r) \u2192 H\u2081(X^{r+2\u03b4})] = 1." },
        { x: 0.24, y: 0.74, title: "Panel C: Ordinary Rips gap bridging", desc: "At diameter 2r = 0.45, standard unoriented Rips links points across the narrow corridor and collapses two loops into one." },
        { x: 0.74, y: 0.74, title: "Panel D: Co-oriented Rips separation", desc: "Filtering edges by aligned crossing normals (u\u1d62 \u00b7 u\u2c7c > 0.15) eliminates cross-gap links and recovers (\u03b2\u2080, \u03b2\u2081) = (2, 2)." }
      ]
    },
    "fig_s_chern_seed_obstruction.png": {
      plain: "On the Qi-Wu-Zhang topological insulator at mass m = \u22121 (Chern number +1), the energy gap remains at least 2 everywhere on the Brillouin torus, yet seed |0\u27e9 hits exact zero occupied weight at (0, 0) (Panel A) while seed |1\u27e9 peaks at 1.0 there (Panel B). Along the ky = 0 slice (Panel C), switching charts where o\u2081 = o\u2082 = 0.5 keeps occupied overlap at or above 1/2 everywhere, realized by two overlapping charts on the torus (Panel D, Proposition 7.9).",
      pins: [
        { x: 0.30, y: 0.26, title: "Panel A: Seed |0\u27e9 vanishes at (0, 0)", desc: "Even with a uniform gap \u0394 \u2265 2, a single continuous trial state stalls at the momentum origin where o\u2081(0, 0) = 0." },
        { x: 0.72, y: 0.26, title: "Panel B: Complementary seed |1\u27e9", desc: "The orthogonal reference vector attains exact overlap o\u2082(0, 0) = 1 right where the first seed fails." },
        { x: 0.26, y: 0.74, title: "Panel C: Chart switching along ky = 0", desc: "Switching between seeds at o\u2081 = o\u2082 = 0.5 maintains max{o\u2081, o\u2082} \u2265 1/2 across the entire momentum loop." },
        { x: 0.72, y: 0.74, title: "Panel D: Two-chart cover on the torus", desc: "Charts U\u2081 and U\u2082 share a green overlap band (o\u2081, o\u2082 \u2265 0.35) where pure-state continuation hands off smoothly without hitting a zero." }
      ]
    },
    "fig_five_transition_classes.png": {
      plain: "Physical transitions fall into five recurring geometries, each calling for its own localization rule: transverse signed scores use sign bisection (Panel A), multi-regime junctions retain every intervening regime along split chords (Panel B), multistable corridors track binomial confidence brackets on basin probabilities (Panel C), nonseparating spectral touches track gap and eigenstate overlap directly (Panel D), and topological phase transitions combine gap closure with gauge-invariant Berry plaquettes (Panel E).",
      pins: [
        { x: 0.18, y: 0.26, title: "Panel A: Transverse signed score", desc: "A smooth score changes sign across g = 0 with nonzero gradient, so standard bisection halves bracket width at every check." },
        { x: 0.50, y: 0.26, title: "Panel B: Multi-regime junction", desc: "Where three or more regimes meet at a codimension-2 point, splitting chords preserves every intermediate regime." },
        { x: 0.82, y: 0.26, title: "Panel C: Multistable basin contour", desc: "Coexisting attractors make the boundary a probabilistic contour \u03c0_rest = p*, localized via binomial confidence intervals." },
        { x: 0.26, y: 0.74, title: "Panel D: Nonseparating spectral touch", desc: "A nonnegative energy gap touches zero without flipping sign, requiring direct gap and overlap tracking instead of sign bisection." },
        { x: 0.76, y: 0.74, title: "Panel E: Topological phase jump", desc: "Distinct integer Chern invariants are separated by a gap closure and certified around closed Berry plaquette loops." }
      ]
    },
    "fig_topology_filtrations.png": {
      plain: "Across 360 concentric-circle point clouds, standard Alpha and Vietoris-Rips filtrations bridge across narrow gaps as soon as 2r exceeds inter-wall separation (Panel A), collapsing the Betti-1 loop count prematurely (Panel B). Co-oriented Rips preserves exact (\u03b2\u2080, \u03b2\u2081) = (2, 2) topology on all 96 narrow-gap clouds (Panel C) across a broad, stable interval of filtration radii (Panel D).",
      pins: [
        { x: 0.26, y: 0.28, title: "Panel A: Thin annulus at r = 0.05", desc: "Unoriented Rips introduces red cross-sheet edges between opposite walls, whereas co-oriented edges remain strictly along each loop." },
        { x: 0.74, y: 0.28, title: "Panel B: Betti curves across radius", desc: "The co-oriented Betti-1 plateau holds at 2 loops well past the scale where standard Alpha and Rips merge to 1." },
        { x: 0.26, y: 0.74, title: "Panel C: Exact recovery across gap widths", desc: "Co-oriented filtration recovers (2, 2) on 100% of narrow-gap clouds (g \u2264 0.08) where unoriented methods drop to 0%." },
        { x: 0.74, y: 0.74, title: "Panel D: Range of valid filtration radii", desc: "Provides a wide, forgiving radius interval over which exact topological invariants are certified." }
      ]
    },
    "fig_quantum_classical_persistent_homology.png": {
      plain: "Four experiments link Frontier reconstructions to exact F2 persistent homology across 672 runs. Active co-oriented filtration attains 71.9% exact narrow-gap recovery while lossless flag edge collapse trims 90.5% of edges with zero barcode shift (Panel A); exact-diagonalization 6-qubit Cluster-Ising runs recover the SPT loop on 100% of runs with adaptive ZXZ stabilizers versus 0% for fixed-Z readout (Panel B); persistent Hodge Laplacians match Betti counts exactly across all 192 spectral checks (Panel C); and exact F2 zigzag updates prune transient C99 RK4 Lorenz-63 fragments across T = 80, 140, and 260 (Panel D).",
      pins: [
        { x: 0.26, y: 0.28, title: "Panel A: Active co-oriented filtration and edge collapse (384 runs)", desc: "Flag edge collapse simplifies the boundary complex by 90.5% while preserving the exact F2 persistence diagram (zero bottleneck shift) and 71.9% exact narrow-gap recovery." },
        { x: 0.74, y: 0.28, title: "Panel B: Physical 6-qubit Cluster-Ising SPT loop (192 runs)", desc: "Adaptive ZXZ stabilizers reach 100% exact (1, 1) recovery at 524,288 preparations (d_B = 0.0351 IQAE / 0.0345 classical shots) versus 0% recovery (0.1202) for fixed-Z readout." },
        { x: 0.26, y: 0.74, title: "Panel C: Persistent Hodge Laplacian", desc: "Harmonic zero modes match exact Betti numbers across all 192 checks while the smallest positive eigenvalue tracks structural stability." },
        { x: 0.74, y: 0.74, title: "Panel D: Exact F2 Lorenz-63 zigzag pruning (96 runs)", desc: "Across C99 RK4 horizons T = 80, 140, and 260, overturned preturbulent brackets prune transient H\u2080 fragments (non-monotone shift in 78.1% of runs) and drop median d_H from 0.864 to 0.0328." }
      ]
    },
    "fig_phase_space_instability.png": {
      plain: "On a coupled two-mode Hamiltonian system undergoing Krein mode collision, complex-quartet instability develops inside the wedge |u| < 2c (Panel A). Guiding global edge discovery with a resonance-informed proposal mixed with a 25% uniform exploration floor lifts first-hit probability 4.9x at coupling c = 0.002 without losing global coverage (Panel B), while finite-horizon modal amplification quantifies how long trajectories take to reveal the instability strip (Panel C).",
      pins: [
        { x: 0.26, y: 0.26, title: "Panel A: Spectral instability wedge", desc: "Opposite-signature modes collide across |u| < 2c, opening a narrow linear instability corridor in parameter space." },
        { x: 0.74, y: 0.26, title: "Panel B: Fixed-length physics-informed edge mixture", desc: "Combining resonance proximity with a uniform exploration floor (\u03b7 = 0.25) raises crossing discovery 4.9x at c = 0.002 while preserving worst-case coverage." },
        { x: 0.50, y: 0.74, title: "Panel C: Modal amplification", desc: "Tracks the amplifiable fraction across integration horizons T = 50 to 3,200 to calibrate practical detection thresholds." }
      ]
    },
    "fig_phase_space_response.png": {
      plain: "Integrating the variational sensitivity equations alongside the forced Duffing oscillator defines a finite-time trajectory response metric G_T(x) that governs continuation stride automatically. Response-limited stepping keeps the perturbed orbit tight against the anchor trajectory (Panel A), closely matches variational predicted RMS against measured trajectory RMS (Panel B), slashes single-step overshoots from 118/128 (fixed cap) and 55/128 (fixed median) down to 5/128 across 128 directions (Panel C), and lowers closed-loop overshoot rate by 44.6% while raising rebracketing by 20.6% across 576 continuation runs (Panel D).",
      pins: [
        { x: 0.26, y: 0.26, title: "Panel A: Duffing phase portrait", desc: "Compares the anchor orbit against response-limited and fixed-median parameter steps in position-velocity phase space." },
        { x: 0.74, y: 0.26, title: "Panel B: Variational prediction", desc: "Shows measured trajectory RMS closely tracking the linear variational prediction near the target threshold \u03b7 = 0.05." },
        { x: 0.26, y: 0.74, title: "Panel C: 128 matched directions", desc: "Empirical CDF of 1-step trajectory RMS cuts overshoots from 118/128 (fixed cap) and 55/128 (fixed median) to 5/128." },
        { x: 0.74, y: 0.74, title: "Panel D: Closed-loop continuation (576 runs)", desc: "Across four tolerances and two step caps, response-limited stepping cuts paired overshoot rate by 44.6% and boosts rebracketing by 20.6% over fixed-cap stepping." }
      ]
    },
    "fig_c3_gray_scott_pde.png": {
      plain: "This figure studies pattern-forming transitions in the two-dimensional Gray-Scott reaction-diffusion PDE. Panel A maps uniform, spotted, and labyrinth-stripe morphologies across feed and kill rates (F, k). Panel B checks mesh and time-horizon convergence via spatial concentration-field Wasserstein distance, and Panel C shows Algorithm 4 outperforming single-grid baselines at an equal budget of 32 high-fidelity equivalents.",
      pins: [
        { x: 0.18, y: 0.54, title: "Panel A: Pattern morphology atlas", desc: "Maps boundaries separating homogeneous extinction, self-replicating Turing spots, and coral stripe regimes over (F, k)." },
        { x: 0.50, y: 0.54, title: "Panel B: Discretization convergence", desc: "Verifies consistency between coarse 64x64 screens and fine 128x128 PDE solutions across integration horizons." },
        { x: 0.82, y: 0.54, title: "Panel C: Closed-loop multifidelity PDE runs", desc: "Screening coarsely and refining uncertain brackets on fine grids yields superior precision and coverage at matched cost." }
      ]
    },
    "fig_d1_driven_dissipative_kerr.png": {
      plain: "Open-system quantum optical bistability in a driven-dissipative Kerr resonator is governed by a Lindblad master equation. Panel A maps the bistable wedge separating dim low-photon and bright high-photon cavity branches. Panel B reveals critical slowing down as the Liouvillian spectral gap closes across the corridor, and Panel C tracks decay-mode coalescence.",
      pins: [
        { x: 0.18, y: 0.54, title: "Panel A: Low-photon and high-photon branches", desc: "Intracavity photon number jumps sharply across the bistable transition boundaries in detuning and drive strength." },
        { x: 0.50, y: 0.54, title: "Panel B: Liouvillian gap and critical slowing", desc: "The inverse relaxation time plunges sharply inside the bistable wedge as nonlinearity increases." },
        { x: 0.82, y: 0.54, title: "Panel C: Non-Hermitian mode coalescence", desc: "Tracks the real part of decaying Bloch eigenvalues across Rabi drive and dissipation ratio." }
      ]
    },
    "fig_s_driven_fhn_network.png": {
      plain: "On the driven FitzHugh-Nagumo neuron, Frontier concentrates 256 evaluations directly along the branching Arnold-tongue boundaries (Panel A) and zooms cleanly into multi-regime junctions while flagging sub-resolution tongue tips as open fronts (Panel B). By contrast, a matched-budget Sobol grid spends most evaluations inside broad uniform regions (Panel C). Panel D displays four linked state-space phase portraits.",
      pins: [
        { x: 0.26, y: 0.28, title: "Panel A: Crossings in query order", desc: "Algorithm 1 localizes 130 boundary crossings directly along the locking-wedge network within 256 evaluations." },
        { x: 0.74, y: 0.28, title: "Panel B: Arnold-tongue junctions and open fronts", desc: "Separates adjacent locking boundaries while leaving ultra-thin tongue tips honestly open in red." },
        { x: 0.26, y: 0.74, title: "Panel C: Matched-budget Sobol baseline", desc: "Space-filling points scatter uniformly across smooth interiors, leaving thin tongue borders sparsely sampled." },
        { x: 0.74, y: 0.74, title: "Panel D: Four linked phase portraits", desc: "Shows subthreshold response, 1:1 spiking, higher-period locking, and chaotic trajectories at markers 1 to 4." }
      ]
    },
    "fig_s_qwz_3d_surfaces.png": {
      plain: "In the three-parameter Qi-Wu-Zhang Chern insulator, Frontier localizes 431 crossings across four intersecting gap-closing planes (Panel A), certifies all 9/9 topological chambers on the ty = 1 slice using exact lattice Chern invariants (Panel B), and cuts median plane distance error 4.0x relative to static point-cloud continuation (0.0134 versus 0.0540, Panel C).",
      pins: [
        { x: 0.18, y: 0.54, title: "Panel A: Four 3D gap-closing planes", desc: "Localized crossings trace all four planes m = \u00b1tx \u00b1 ty across three crystal parameters." },
        { x: 0.50, y: 0.54, title: "Panel B: Certified Chern chambers", desc: "Exact Fukui-Hatsugai-Suzuki lattice calculations certify all 9/9 topological chambers (+1, -1, and 0)." },
        { x: 0.82, y: 0.54, title: "Panel C: Active Frontier versus static clouds", desc: "Active continuation improves surface localization error from 0.0540 to 0.0134 (4.0x tighter) at matched evaluation budgets." }
      ]
    },
    "fig_s_edge_risk_and_controls.png": {
      plain: "Four targeted ablations verify the core edge and quantum controls. Panel A validates Sheppard's exact arc-cosine sign-flip formula across 64 paired GP runs. Panel B shows three-regime chord splitting raising recall of hidden middle pockets. Panel C confirms 100% phase-sign accuracy under Fisher measurement selection versus 43.8% for fixed Z across 32 seeds, and Panel D stacks an open energy gap above a tall metric peak (0% false alarms for Frontier versus 100% for metric-peak detectors).",
      pins: [
        { x: 0.26, y: 0.28, title: "Panel A: Correlated GP edge scoring", desc: "Empirical sign-change frequencies match the exact bivariate orthant formula arccos(rho) / pi across endpoint correlations." },
        { x: 0.74, y: 0.28, title: "Panel B: Multi-regime chord splitting", desc: "Splitting chords whenever a third regime appears at the midpoint preserves narrow intermediate pockets." },
        { x: 0.26, y: 0.74, title: "Panel C: Adaptive measurement selection", desc: "Normal-projected Fisher stabilizers reach 100% sign accuracy on the 6-qubit Cluster-Ising chain where fixed-Z readout stalls at 43.8% across 32 seeds." },
        { x: 0.74, y: 0.74, title: "Panel D: Gap versus metric peak", desc: "Illustrates why a Fubini-Study metric peak at an open avoided crossing regulates step size without certifying a phase transition." }
      ]
    },
    "fig_s_complexity_ladder_and_baselines.png": {
      plain: "Four stress tests probe Frontier under escalating geometric and dimensional difficulty. As inter-sheet gap shrinks to 0.015, Frontier maintains 0.00 false links while baselines climb past 100 (Panel A). Projected error degrades smoothly under rank-1 orthogonal perturbations up to d = 50 (Panel B). Frontier surpasses static point-cloud continuation by 4.3x in Hausdorff error (Panel C), and open fronts decay cleanly to zero as both annular walls close (Panel D).",
      pins: [
        { x: 0.26, y: 0.28, title: "Panel A: Narrow-gap ladder", desc: "Co-oriented linking keeps false cross-gap links at 0.00 across every gap width from 0.16 down to 0.015." },
        { x: 0.74, y: 0.28, title: "Panel B: Orthogonal perturbations up to d = 50", desc: "Tracks median projected Hausdorff error as perpendicular perturbation strength increases from 0 to 0.80 across d = 10, 32, and 50." },
        { x: 0.26, y: 0.74, title: "Panel C: Active Frontier versus static PCC", desc: "Active bracket refinement yields 4.3x sharper geometric accuracy than static point-cloud continuation across budgets." },
        { x: 0.74, y: 0.74, title: "Panel D: Open-front decay", desc: "The count of unresolved open fronts drops to zero right as both loops of the thin annulus close completely." }
      ]
    },

    /* ---------- VERIFIED CONCEPT GUIDE PLATES (10) ---------- */
    "01_bistability_basin_probabilities.jpg": {
      plain: "Inside a multistable regime, two qualitatively different attractors coexist at the same parameter setting. An unstable inner limit cycle acts as a separatrix in state space, dividing initial conditions that relax to rest from those drawn to the outer oscillation, so the boundary is naturally defined by a smooth basin-probability contour.",
      pins: [
        { x: 0.28, y: 0.52, title: "Multistable parameter wedge", desc: "Parameter settings inside the bistable region admit both resting and oscillating long-time outcomes." },
        { x: 0.72, y: 0.52, title: "State-space separatrix", desc: "The unstable intermediate cycle partitions initial conditions into two competing basins of attraction." }
      ]
    },
    "02_cooriented_crossing_chords.jpg": {
      plain: "When two transition walls run parallel across a narrow corridor, nearest-neighbor distance links opposite walls together. Recording the signed crossing vector from regime A to regime B gives opposing walls a negative dot product (u\u1d62 \u00b7 u\u2c7c < 0), keeping local neighborhoods and chart links strictly on the same sheet.",
      pins: [
        { x: 0.28, y: 0.52, title: "Unoriented distance linking", desc: "Proximity alone bridges points across the thin corridor whenever along-wall spacing exceeds the gap width." },
        { x: 0.72, y: 0.52, title: "Co-oriented chord filter", desc: "Comparing signed crossing directions separates the two walls cleanly before local tangent fitting or chart assembly." }
      ]
    },
    "03_predictor_corrector_continuation.jpg": {
      plain: "Classical Frontier advances along each sheet by local predictor-corrector steps. From an existing crossing, it estimates the local tangent direction, steps forward, opens a short perpendicular bracket across the boundary, bisects to the new crossing, and leaves unfinished tips marked as open fronts.",
      pins: [
        { x: 0.24, y: 0.52, title: "Tangent prediction", desc: "Local co-oriented neighbors estimate the boundary tangent along which the next candidate point is projected." },
        { x: 0.54, y: 0.52, title: "Transverse bracket and bisection", desc: "A short normal chord straddles the sheet and contracts by half at every midpoint evaluation." },
        { x: 0.80, y: 0.52, title: "Chart extension and open fronts", desc: "Accepted crossings join the local chart while unexplored endpoints stay explicitly open." }
      ]
    },
    "04_active_subspaces.jpg": {
      plain: "In ten to fifty ambient parameters, dense sampling becomes impractical, yet many physical transitions depend strongly on only a few linear combinations of controls. Pilot score gradients form a covariance matrix whose top eigenvectors capture that low-dimensional active subspace so continuation can run inside reduced coordinates.",
      pins: [
        { x: 0.28, y: 0.52, title: "Rotated high-dimensional domain", desc: "Transition sensitivity varies sharply across a tilted low-dimensional plane embedded in many ambient parameters." },
        { x: 0.72, y: 0.52, title: "Active-subspace projection", desc: "Leading eigenvectors of the gradient covariance isolate the active coordinates for low-dimensional continuation." }
      ]
    },
    "05_local_charts_and_nerve.jpg": {
      plain: "Each local chart triangulates its crossings in tangent coordinates and lifts them back to parameter space. When assembling global topology from overlapping charts, a pairwise adjacency graph can leave an empty triangle (\u03b2\u2081 = 1) where three charts actually share a common triple overlap, whereas the nerve fills a 2-simplex (\u03b2\u2081 = 0) and captures the true topology.",
      pins: [
        { x: 0.20, y: 0.52, title: "Overlapping local charts", desc: "Three local manifold patches cover a common interior region with a nonempty triple intersection." },
        { x: 0.50, y: 0.52, title: "Pairwise adjacency graph", desc: "Recording only pairwise overlaps creates a hollow triangle that misreports an artificial loop." },
        { x: 0.80, y: 0.52, title: "Nerve simplicial complex", desc: "Including the 2-simplex for the triple overlap fills the triangle and preserves the exact Betti numbers." }
      ]
    },
    "06_two_radii_offset_homology.jpg": {
      plain: "Point-cloud sampling noise creates short-lived loops in a single fixed-radius complex. Under positive geometric reach, comparing two nested offset radii r and r + 2\u03b4 via their inclusion map eliminates every noise feature shorter than 2\u03b4 and recovers the exact homology of the underlying manifold.",
      pins: [
        { x: 0.28, y: 0.52, title: "Nested offset balls", desc: "Growing closed balls from inner radius r to outer radius r + 2\u03b4 surrounds the true manifold while leaving genuine holes open." },
        { x: 0.72, y: 0.52, title: "Inclusion-map persistence cut", desc: "Only homology classes alive across the entire window [r, r + 2\u03b4] survive, certifying true global loops." }
      ]
    },
    "07_adaptive_quantum_measurement.jpg": {
      plain: "A fixed measurement axis can miss a quantum transition entirely: states |+\u27e9 and |\u2212\u27e9 produce identical 50/50 statistics in the Z basis yet separate cleanly in X. Quantum Frontier selects the measurement axis maximizing normal-projected classical Fisher information across the bracket.",
      pins: [
        { x: 0.28, y: 0.52, title: "Blind fixed-basis readout", desc: "Measuring along Z projects orthogonal equatorial states onto identical outcome probabilities." },
        { x: 0.72, y: 0.52, title: "Fisher-selected measurement", desc: "Rotating to the highest-Fisher basis maximizes signal per shot across the transition." }
      ]
    },
    "08_fubini_study_metric.jpg": {
      plain: "Scaling a Hamiltonian radially changes energy eigenvalues without rotating the ground state, whereas changing direction rotates the eigenstate along the Bloch sphere. Because continuation fidelity depends on state overlap, Algorithm 3 shortens its step wherever the measured Fubini-Study metric is large.",
      pins: [
        { x: 0.28, y: 0.52, title: "Radial scaling versus angular rotation", desc: "Purely radial motion leaves the ground-state ray invariant, while transverse motion rotates the state vector." },
        { x: 0.72, y: 0.52, title: "Metric-regulated continuation stride", desc: "Larger Fubini-Study curvature automatically triggers smaller steps to maintain high overlap between consecutive states." }
      ]
    },
    "09_metric_versus_gap.jpg": {
      plain: "A sharp peak in the Fubini-Study metric signals rapid eigenstate rotation, not necessarily a closing spectral gap. Near an avoided crossing the gap stays strictly positive while the metric spikes; at an exact crossing the gap vanishes while the metric vanishes away from the degeneracy. Quantum Frontier therefore uses the metric for step control and direct observables to test gap closure.",
      pins: [
        { x: 0.28, y: 0.52, title: "Avoided crossing: open gap, tall metric", desc: "Rapid state rotation produces a prominent metric peak even though no ground-state phase transition occurs." },
        { x: 0.72, y: 0.52, title: "Exact crossing: vanishing gap", desc: "The energy gap closes to zero while the metric stays identically zero away from the degeneracy point." }
      ]
    },
    "10_global_hausdorff_accuracy.jpg": {
      plain: "The global Hausdorff accuracy of a piecewise-linear chart reconstruction combines three sources: vertex bracket error e, sample spacing along the sheet, and quadratic curvature sag. Choosing the local PCA neighborhood radius balances curvature bias against bracket noise near the optimal scale h \u2248 \u221a(e / K).",
      pins: [
        { x: 0.28, y: 0.52, title: "Three-term Hausdorff bound", desc: "Vertex localization error, mesh fill distance, and local curvature sag together bound surface reconstruction accuracy." },
        { x: 0.72, y: 0.52, title: "Local PCA bandwidth balance", desc: "Too small a neighborhood amplifies vertex noise while too large a neighborhood curves away from the tangent plane." }
      ]
    }
  };

  /* ------------------------------------------------------------------------
     Build Figure Note for Any Manuscript Gallery Card
     ------------------------------------------------------------------------ */
  function extractFilename(src) {
    if (!src) return "";
    var clean = src.split("?")[0].split("#")[0];
    var parts = clean.split("/");
    return parts[parts.length - 1];
  }

  function buildGalleryGuide(cardEl) {
    var tagEl = cardEl.querySelector(".gallery-fig-tag");
    var titleEl = cardEl.querySelector(".gallery-fig-title");
    var descEl = cardEl.querySelector(".gallery-fig-desc");
    var imgEl = cardEl.querySelector("img");

    var tag = tagEl ? tagEl.textContent.trim() : "Figure";
    var title = titleEl ? titleEl.textContent.trim() : "Manuscript Figure";
    var desc = descEl ? descEl.textContent.trim() : "";
    var imgSrc = imgEl ? imgEl.getAttribute("src") : null;
    var fname = extractFilename(imgSrc);
    var bespoke = GALLERY_GUIDES[fname];

    return {
      title: tag + ": " + title,
      hover: desc || (bespoke ? bespoke.plain : "High-resolution figure from the manuscript."),
      plain: bespoke ? bespoke.plain : desc,
      imgSrc: imgSrc,
      imgEl: imgEl,
      pins: bespoke ? bespoke.pins : [
        { x: 0.25, y: 0.35, title: "Primary panel", desc: desc || "Illustrates the physical setup and parameter domain." },
        { x: 0.75, y: 0.35, title: "Comparative panel", desc: "Contrasts competing strategies under matched budgets." },
        { x: 0.50, y: 0.75, title: "Summary region", desc: "Summarizes quantitative scaling across independent benchmark runs." }
      ]
    };
  }

  /* ------------------------------------------------------------------------
     Resolve Scene-Aware 3D Note (Mode 1 vs. Mode 2 & Theory3D Scenes 0..2)
     ------------------------------------------------------------------------ */
  function resolveActiveGuide(baseId, fallbackGuide) {
    if (baseId === "search-3d-stage" || baseId === "atlas-3d-stage" || baseId === "frontier-3d-stage") {
      var c3 = document.getElementById("spatial-3d-canvas");
      var mode = c3 ? c3.getAttribute("data-active-3d-mode") : "";
      if (mode === "hopf3d" && GUIDES["search-3d-hopf3d"]) return GUIDES["search-3d-hopf3d"];
      if (mode === "torus" && GUIDES["atlas-3d-torus"]) return GUIDES["atlas-3d-torus"];
      if (mode === "chern" && GUIDES["frontier-3d-chern"]) return GUIDES["frontier-3d-chern"];
    }
    if (baseId === "frontier-theory3d" && window.QCPrismTheory3D && typeof window.QCPrismTheory3D.getActiveGuide === "function") {
      return window.QCPrismTheory3D.getActiveGuide();
    }
    return fallbackGuide;
  }

  /* ------------------------------------------------------------------------
     Split-Screen Annotated Inspector Modal Singleton + Prev/Next Registry
     ------------------------------------------------------------------------ */
  var orderedStops = [];

  var modalState = {
    dialog: null,
    canvas: null,
    ctx: null,
    titleEl: null,
    plainEl: null,
    pinsListEl: null,
    zoomLbl: null,
    counterLbl: null,
    hintPrimaryEl: null,
    snapshot: null,
    livePins2d: null,
    live3dProvider: null,
    live3dMode: null,
    cam3d: { yaw: -0.62, pitch: 0.44, dist: 3.85, zoom: 1.0 },
    cam3dTarget: { yaw: -0.62, pitch: 0.44, dist: 3.85, zoom: 1.0 },
    guide: null,
    currentStop: null,
    activePin: 0,
    showPins: true,
    zoom: 1.0,
    targetZoom: 1.0,
    panX: 0,
    panY: 0,
    targetPanX: 0,
    targetPanY: 0,
    dragging: false,
    dragMoved: false,
    lastX: 0,
    lastY: 0,
    pinScreenCoords: [],
    loadToken: 0,
    animId: 0
  };

  function stepStop(delta) {
    orderedStops = orderedStops.filter(function (s) {
      return s.container && document.body.contains(s.container);
    });
    if (orderedStops.length < 2) return;
    var curIdx = orderedStops.indexOf(modalState.currentStop);
    if (curIdx < 0) curIdx = 0;
    var nextIdx = (curIdx + delta + orderedStops.length) % orderedStops.length;
    var stop = orderedStops[nextIdx];
    if (stop) {
      openInspector(stop.getGuide(), stop.container, stop);
    }
  }

  function ensureInspectorModal() {
    if (modalState.dialog) return;

    var dlg = el("dialog", "inspector-dialog");
    dlg.id = "visual-inspector-dialog";
    dlg.setAttribute("aria-label", "Annotated Figure View");

    var topbar = el("div", "inspector-topbar");
    var headWrap = el("div", "inspector-heading-wrap");
    var pillRow = el("span", "inspector-pill", "Figure Notes");
    headWrap.appendChild(pillRow);
    var titleEl = el("h3", "inspector-title", "Figure Overview");
    headWrap.appendChild(titleEl);

    var toolbar = el("div", "inspector-toolbar");
    var btnPrev = el("button", "inspector-tool-btn", "\u2190 Prev");
    btnPrev.type = "button";
    btnPrev.setAttribute("aria-label", "Previous figure");
    var btnNext = el("button", "inspector-tool-btn", "Next \u2192");
    btnNext.type = "button";
    btnNext.setAttribute("aria-label", "Next figure");

    var btnZoomOut = el("button", "inspector-tool-btn", "Zoom \u2212");
    btnZoomOut.type = "button";
    var zoomLbl = el("span", "inspector-pill", "100%");
    var btnZoomIn = el("button", "inspector-tool-btn", "Zoom +");
    btnZoomIn.type = "button";
    var btnReset = el("button", "inspector-tool-btn", "Reset");
    btnReset.type = "button";
    var btnTogglePins = el("button", "inspector-tool-btn", "Pins: ON");
    btnTogglePins.type = "button";
    var btnClose = el("button", "inspector-tool-btn close-btn", "Close \u00d7");
    btnClose.type = "button";

    toolbar.appendChild(btnPrev);
    toolbar.appendChild(btnNext);
    toolbar.appendChild(btnZoomOut);
    toolbar.appendChild(zoomLbl);
    toolbar.appendChild(btnZoomIn);
    toolbar.appendChild(btnReset);
    toolbar.appendChild(btnTogglePins);
    toolbar.appendChild(btnClose);

    topbar.appendChild(headWrap);
    topbar.appendChild(toolbar);

    var split = el("div", "inspector-split");

    var leftStage = el("div", "inspector-left-stage");
    var canvas = el("canvas", "inspector-canvas");
    canvas.width = 920;
    canvas.height = 600;
    var hintRow = el("div", "inspector-stage-hint");
    var hintPrimary = el("span", null, "Scroll to zoom \u00b7 Drag to pan");
    hintRow.appendChild(hintPrimary);
    hintRow.appendChild(el("span", null, "\u2190 \u2192 Prev / Next"));
    leftStage.appendChild(canvas);
    leftStage.appendChild(hintRow);

    var rightGuide = el("div", "inspector-right-guide");
    var plainBox = el("div", "inspector-plain-box");
    plainBox.appendChild(el("span", "inspector-plain-label", "Overview"));
    var plainEl = el("p", "inspector-plain-text", "");
    plainBox.appendChild(plainEl);

    var pinsList = el("div", "inspector-pins-list");

    rightGuide.appendChild(plainBox);
    rightGuide.appendChild(pinsList);

    split.appendChild(leftStage);
    split.appendChild(rightGuide);

    dlg.appendChild(topbar);
    dlg.appendChild(split);
    document.body.appendChild(dlg);

    modalState.dialog = dlg;
    modalState.canvas = canvas;
    modalState.ctx = canvas.getContext("2d");
    modalState.titleEl = titleEl;
    modalState.plainEl = plainEl;
    modalState.pinsListEl = pinsList;
    modalState.zoomLbl = zoomLbl;
    modalState.counterLbl = pillRow;
    modalState.hintPrimaryEl = hintPrimary;

    btnPrev.addEventListener("click", function () { stepStop(-1); });
    btnNext.addEventListener("click", function () { stepStop(1); });

    btnZoomIn.addEventListener("click", function () {
      if (modalState.live3dProvider) {
        modalState.cam3dTarget.zoom = clamp(modalState.cam3dTarget.zoom * 1.22, 0.65, 2.2);
      } else {
        modalState.targetZoom = clamp(modalState.targetZoom * 1.3, 1.0, 3.6);
      }
    });
    btnZoomOut.addEventListener("click", function () {
      if (modalState.live3dProvider) {
        modalState.cam3dTarget.zoom = clamp(modalState.cam3dTarget.zoom / 1.22, 0.65, 2.2);
      } else {
        modalState.targetZoom = clamp(modalState.targetZoom / 1.3, 1.0, 3.6);
        if (modalState.targetZoom <= 1.05) {
          modalState.targetPanX = 0;
          modalState.targetPanY = 0;
        }
      }
    });
    btnReset.addEventListener("click", function () {
      if (modalState.live3dProvider && typeof modalState.live3dProvider.getDefaultCamera === "function") {
        var defCam = modalState.live3dProvider.getDefaultCamera();
        modalState.cam3dTarget.yaw = nearestAngle(modalState.cam3d.yaw, defCam.yaw);
        modalState.cam3dTarget.pitch = defCam.pitch;
        modalState.cam3dTarget.dist = defCam.dist || 3.85;
        modalState.cam3dTarget.zoom = defCam.zoom || 1.0;
      } else {
        modalState.targetZoom = 1.0;
        modalState.targetPanX = 0;
        modalState.targetPanY = 0;
      }
    });
    btnTogglePins.addEventListener("click", function () {
      modalState.showPins = !modalState.showPins;
      btnTogglePins.textContent = modalState.showPins ? "Pins: ON" : "Pins: OFF";
    });
    btnClose.addEventListener("click", function () {
      closeInspector();
    });

    dlg.addEventListener("click", function (e) {
      if (e.target === dlg) closeInspector();
    });

    window.addEventListener("keydown", function (e) {
      if (!isDialogOpen()) return;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        stepStop(-1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        stepStop(1);
      }
    });

    canvas.addEventListener("wheel", function (e) {
      e.preventDefault();
      if (modalState.live3dProvider) {
        var f3 = e.deltaY < 0 ? 1.1 : 0.91;
        modalState.cam3dTarget.zoom = clamp(modalState.cam3dTarget.zoom * f3, 0.65, 2.2);
        return;
      }
      var factor = e.deltaY < 0 ? 1.14 : 0.88;
      modalState.targetZoom = clamp(modalState.targetZoom * factor, 1.0, 3.6);
      if (modalState.targetZoom <= 1.03) {
        modalState.targetPanX = 0;
        modalState.targetPanY = 0;
      }
    }, { passive: false });

    canvas.addEventListener("pointerdown", function (e) {
      var rect = canvas.getBoundingClientRect();
      var mx = e.clientX - rect.left;
      var my = e.clientY - rect.top;

      if (modalState.showPins) {
        for (var i = 0; i < modalState.pinScreenCoords.length; i++) {
          var pc = modalState.pinScreenCoords[i];
          var dx = mx - pc.x;
          var dy = my - pc.y;
          var hitBadge = dx * dx + dy * dy <= 21 * 21;
          var hitAnchor = pc.ax !== undefined && ((mx - pc.ax) * (mx - pc.ax) + (my - pc.ay) * (my - pc.ay) <= 15 * 15);
          if (hitBadge || hitAnchor) {
            selectPin(i, true);
            return;
          }
        }
      }

      modalState.dragging = true;
      modalState.dragMoved = false;
      modalState.lastX = e.clientX;
      modalState.lastY = e.clientY;
    });

    window.addEventListener("pointermove", function (e) {
      if (!modalState.dragging) return;
      var dx = e.clientX - modalState.lastX;
      var dy = e.clientY - modalState.lastY;
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) modalState.dragMoved = true;
      modalState.lastX = e.clientX;
      modalState.lastY = e.clientY;

      if (modalState.live3dProvider) {
        var isTheory = modalState.guide && modalState.guide.live3d === "theory";
        var pMin = isTheory ? -1.48 : -0.15;
        var pMax = isTheory ? 1.48 : 1.18;
        modalState.cam3dTarget.yaw += dx * 0.0085;
        modalState.cam3dTarget.pitch = clamp(modalState.cam3dTarget.pitch + dy * 0.0075, pMin, pMax);
        modalState.cam3d.yaw = modalState.cam3dTarget.yaw;
        modalState.cam3d.pitch = modalState.cam3dTarget.pitch;
      } else {
        modalState.targetPanX += dx;
        modalState.targetPanY += dy;
      }
    });

    window.addEventListener("pointerup", function () {
      modalState.dragging = false;
    });
  }

  function selectPin(idx, zoomToPin) {
    modalState.activePin = idx;
    var cards = modalState.pinsListEl.querySelectorAll(".inspector-pin-card");
    cards.forEach(function (c, i) {
      c.classList.toggle("active", i === idx);
    });
    if (zoomToPin && modalState.live3dProvider) {
      var pc = modalState.pinScreenCoords[idx];
      if (pc && pc.idealYaw !== undefined && pc.idealPitch !== undefined) {
        modalState.cam3dTarget.yaw = nearestAngle(modalState.cam3d.yaw, pc.idealYaw);
        modalState.cam3dTarget.pitch = pc.idealPitch;
      }
      return;
    }
    if (zoomToPin && modalState.guide && modalState.guide.pins && modalState.guide.pins[idx]) {
      var pin = modalState.guide.pins[idx];
      var liveOv = modalState.livePins2d && modalState.livePins2d[idx];
      var pxNorm = liveOv ? liveOv.x : pin.x;
      var pyNorm = liveOv ? liveOv.y : pin.y;
      var rect = modalState.canvas.getBoundingClientRect();
      modalState.targetZoom = Math.max(modalState.targetZoom, 1.48);
      modalState.targetPanX = (0.5 - pxNorm) * rect.width * 0.72;
      modalState.targetPanY = (0.5 - pyNorm) * rect.height * 0.72;
    }
  }

  function captureContainerSnapshot(container) {
    var canvases = container.querySelectorAll("canvas");
    if (canvases.length === 0) return { canvas: null, livePins: null };

    var off = document.createElement("canvas");
    if (canvases.length === 1) {
      var c0 = canvases[0];
      off.width = Math.max(640, c0.width || 640);
      off.height = Math.max(380, c0.height || 380);
      var octx = off.getContext("2d");
      octx.fillStyle = "#ffffff";
      octx.fillRect(0, 0, off.width, off.height);
      octx.drawImage(c0, 0, 0, off.width, off.height);
      return { canvas: off, livePins: c0.__livePinCoords || null };
    }

    var leftC = canvases[0];
    var rightC = canvases[1];
    var w1 = Math.max(420, leftC.width || 580);
    var h1 = Math.max(340, leftC.height || 400);
    var w2 = Math.max(420, rightC.width || 580);
    var h2 = Math.max(340, rightC.height || 400);
    var gap = 24;
    off.width = w1 + w2 + gap;
    off.height = Math.max(h1, h2);
    var ctx2 = off.getContext("2d");
    ctx2.fillStyle = "#f8fafc";
    ctx2.fillRect(0, 0, off.width, off.height);
    ctx2.drawImage(leftC, 0, 0, w1, h1);
    ctx2.drawImage(rightC, w1 + gap, 0, w2, h2);

    var livePins = null;
    if (leftC.__livePinCoords && leftC.__livePinCoords.length) {
      livePins = {};
      for (var k = 0; k < leftC.__livePinCoords.length; k++) {
        var lp = leftC.__livePinCoords[k];
        if (lp) {
          livePins[k] = {
            x: (lp.x * w1) / off.width,
            y: (lp.y * h1) / off.height
          };
        }
      }
    }
    return { canvas: off, livePins: livePins };
  }

  function drawLoadedImgToCanvas(imgNode) {
    var off = document.createElement("canvas");
    off.width = imgNode.naturalWidth || 960;
    off.height = imgNode.naturalHeight || 640;
    var octx = off.getContext("2d");
    octx.fillStyle = "#ffffff";
    octx.fillRect(0, 0, off.width, off.height);
    octx.drawImage(imgNode, 0, 0);
    return off;
  }

  function computeBadgeLayout(anchors, w, h) {
    var cx = w * 0.5;
    var cy = h * 0.52;
    var out = [];
    for (var i = 0; i < anchors.length; i++) {
      var a = anchors[i];
      var ax = clamp(a.sx, 18, w - 18);
      var ay = clamp(a.sy, 18, h - 18);
      var dx = ax - cx;
      var dy = ay - cy;
      var dist = Math.hypot(dx, dy);
      var ux = dist > 18 ? dx / dist : 0.72;
      var uy = dist > 18 ? dy / dist : -0.70;
      var bx = clamp(ax + ux * 34, 28, w - 28);
      var by = clamp(ay + uy * 34, 28, h - 28);
      out.push({
        ax: ax,
        ay: ay,
        bx: bx,
        by: by,
        idealYaw: a.idealYaw,
        idealPitch: a.idealPitch
      });
    }
    // Gentle 4-pass pairwise separation so 3D pin badges never overlap
    for (var pass = 0; pass < 4; pass++) {
      for (var p = 0; p < out.length; p++) {
        for (var q = p + 1; q < out.length; q++) {
          var ddx = out[q].bx - out[p].bx;
          var ddy = out[q].by - out[p].by;
          var d = Math.hypot(ddx, ddy);
          var minD = 42;
          if (d < minD) {
            var nx = d > 0.01 ? ddx / d : 1;
            var ny = d > 0.01 ? ddy / d : 0;
            var push = (minD - d) * 0.52;
            out[p].bx = clamp(out[p].bx - nx * push, 28, w - 28);
            out[p].by = clamp(out[p].by - ny * push, 28, h - 28);
            out[q].bx = clamp(out[q].bx + nx * push, 28, w - 28);
            out[q].by = clamp(out[q].by + ny * push, 28, h - 28);
          }
        }
      }
    }
    return out;
  }

  function isDialogOpen() {
    return Boolean(modalState.dialog && (modalState.dialog.open || modalState.dialog.hasAttribute("open")));
  }

  function renderInspectorFrame(now) {
    if (!isDialogOpen()) return;

    var canvas = modalState.canvas;
    var ctx = modalState.ctx;
    var rect = canvas.getBoundingClientRect();
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = Math.max(320, Math.round(rect.width || 920));
    var h = Math.max(240, Math.round(rect.height || 600));
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.fillStyle = "#090d16";
    ctx.fillRect(0, 0, w, h);

    modalState.pinScreenCoords = [];

    if (modalState.live3dProvider && typeof modalState.live3dProvider.renderInto === "function") {
      if (!modalState.dragging) {
        modalState.cam3d.yaw += (modalState.cam3dTarget.yaw - modalState.cam3d.yaw) * 0.16;
        modalState.cam3d.pitch += (modalState.cam3dTarget.pitch - modalState.cam3d.pitch) * 0.16;
      }
      modalState.cam3d.zoom += (modalState.cam3dTarget.zoom - modalState.cam3d.zoom) * 0.18;
      modalState.zoomLbl.textContent = Math.round(modalState.cam3d.zoom * 100) + "%";

      var anchors = modalState.live3dProvider.renderInto(
        ctx,
        w,
        h,
        modalState.cam3d,
        now || performance.now(),
        modalState.activePin,
        modalState.live3dMode
      ) || [];

      var pins3 = (modalState.guide && modalState.guide.pins) ? modalState.guide.pins : [];
      var count = Math.min(anchors.length, pins3.length);
      if (modalState.showPins && count > 0) {
        var layout = computeBadgeLayout(anchors.slice(0, count), w, h);
        var actItem = layout[modalState.activePin] || layout[0];
        var pulse3 = 1 + 0.12 * Math.sin((now || 0) * 0.005);

        // Pulsing halo ring directly on the active 3D world feature
        ctx.beginPath();
        ctx.arc(actItem.ax, actItem.ay, 22 * pulse3, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(250, 204, 21, 0.90)";
        ctx.lineWidth = 2.4;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(actItem.ax, actItem.ay, 10, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(250, 204, 21, 0.25)";
        ctx.fill();

        for (var j = 0; j < layout.length; j++) {
          var item = layout[j];
          var isAct3 = (j === modalState.activePin);
          modalState.pinScreenCoords.push({
            x: item.bx,
            y: item.by,
            ax: item.ax,
            ay: item.ay,
            idealYaw: item.idealYaw,
            idealPitch: item.idealPitch
          });

          // Tethered leader line from true 3D anchor dot to numbered badge
          ctx.beginPath();
          ctx.moveTo(item.ax, item.ay);
          ctx.lineTo(item.bx, item.by);
          ctx.strokeStyle = "rgba(15, 23, 42, 0.65)";
          ctx.lineWidth = 4.0;
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(item.ax, item.ay);
          ctx.lineTo(item.bx, item.by);
          ctx.strokeStyle = isAct3 ? "#facc15" : "#e2e8f0";
          ctx.lineWidth = 2.0;
          ctx.stroke();

          // True 3D feature anchor dot
          ctx.beginPath();
          ctx.arc(item.ax, item.ay, isAct3 ? 5.5 : 4.5, 0, Math.PI * 2);
          ctx.fillStyle = isAct3 ? "#f59e0b" : "#38bdf8";
          ctx.fill();
          ctx.lineWidth = 1.8;
          ctx.strokeStyle = "#ffffff";
          ctx.stroke();

          // Numbered callout badge
          ctx.beginPath();
          ctx.arc(item.bx, item.by, isAct3 ? 16 : 13.5, 0, Math.PI * 2);
          ctx.fillStyle = isAct3 ? "#f59e0b" : "#2563eb";
          ctx.fill();
          ctx.lineWidth = 2.4;
          ctx.strokeStyle = "#ffffff";
          ctx.stroke();

          ctx.fillStyle = isAct3 ? "#0f172a" : "#ffffff";
          ctx.font = "700 12.5px ui-monospace, SFMono-Regular, Menlo, monospace";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(String(j + 1), item.bx, item.by + 0.5);
        }
      }
      ctx.restore();
      return;
    }

    modalState.zoom += (modalState.targetZoom - modalState.zoom) * 0.18;
    modalState.panX += (modalState.targetPanX - modalState.panX) * 0.18;
    modalState.panY += (modalState.targetPanY - modalState.panY) * 0.18;
    modalState.zoomLbl.textContent = Math.round(modalState.zoom * 100) + "%";

    var snap = modalState.snapshot;
    if (!snap) {
      ctx.fillStyle = "#94a3b8";
      ctx.font = "600 13px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Loading figure...", w * 0.5, h * 0.5);
    } else if (snap.width > 0 && snap.height > 0) {
      var fit = Math.min((w - 28) / snap.width, (h - 28) / snap.height);
      var drawW = snap.width * fit * modalState.zoom;
      var drawH = snap.height * fit * modalState.zoom;
      var drawX = (w - drawW) * 0.5 + modalState.panX;
      var drawY = (h - drawH) * 0.5 + modalState.panY;

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(drawX, drawY, drawW, drawH);
      ctx.drawImage(snap, drawX, drawY, drawW, drawH);

      var pins = (modalState.guide && modalState.guide.pins) ? modalState.guide.pins : [];
      if (modalState.showPins && pins.length > 0) {
        var actIdx = modalState.activePin < pins.length ? modalState.activePin : 0;
        var active = pins[actIdx] || pins[0];
        var actOv = modalState.livePins2d && modalState.livePins2d[actIdx];
        var ax = drawX + (actOv ? actOv.x : active.x) * drawW;
        var ay = drawY + (actOv ? actOv.y : active.y) * drawH;

        var spotR = Math.max(75, Math.min(drawW, drawH) * 0.22);
        var grad = ctx.createRadialGradient(ax, ay, spotR * 0.35, ax, ay, Math.max(w, h));
        grad.addColorStop(0, "rgba(2, 6, 23, 0.0)");
        grad.addColorStop(0.28, "rgba(2, 6, 23, 0.16)");
        grad.addColorStop(1, "rgba(2, 6, 23, 0.40)");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);

        var pulse = 1 + 0.08 * Math.sin((now || 0) * 0.005);
        ctx.beginPath();
        ctx.arc(ax, ay, spotR * 0.52 * pulse, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(250, 204, 21, 0.88)";
        ctx.lineWidth = 2.4;
        ctx.stroke();

        for (var i = 0; i < pins.length; i++) {
          var ov = modalState.livePins2d && modalState.livePins2d[i];
          var px = drawX + (ov ? ov.x : pins[i].x) * drawW;
          var py = drawY + (ov ? ov.y : pins[i].y) * drawH;
          modalState.pinScreenCoords.push({ x: px, y: py });
          var isAct = (i === modalState.activePin);

          ctx.beginPath();
          ctx.arc(px, py, isAct ? 16 : 13, 0, Math.PI * 2);
          ctx.fillStyle = isAct ? "#f59e0b" : "#2563eb";
          ctx.fill();
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = "#ffffff";
          ctx.stroke();

          ctx.fillStyle = isAct ? "#0f172a" : "#ffffff";
          ctx.font = "700 12.5px ui-monospace, SFMono-Regular, Menlo, monospace";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(String(i + 1), px, py + 0.5);
        }
      }
    }

    ctx.restore();
  }

  function renderInspectorCanvas(now) {
    if (!isDialogOpen()) return;
    renderInspectorFrame(now);
    modalState.animId = window.requestAnimationFrame(renderInspectorCanvas);
  }

  function openInspector(guide, sourceContainer, stopRef) {
    ensureInspectorModal();
    orderedStops = orderedStops.filter(function (s) {
      return s.container && document.body.contains(s.container);
    });
    modalState.guide = guide;
    modalState.currentStop = stopRef || null;
    var liveIdx = stopRef ? orderedStops.indexOf(stopRef) : -1;
    modalState.activePin = 0;
    modalState.zoom = 1.0;
    modalState.targetZoom = 1.0;
    modalState.panX = 0;
    modalState.panY = 0;
    modalState.targetPanX = 0;
    modalState.targetPanY = 0;
    modalState.snapshot = null;
    modalState.livePins2d = null;
    modalState.live3dProvider = null;
    modalState.live3dMode = null;
    modalState.loadToken += 1;
    var token = modalState.loadToken;

    if (guide.live3d === "stage" && window.QCPrismStage3D) {
      modalState.live3dProvider = window.QCPrismStage3D;
      modalState.live3dMode = guide.stageMode || window.QCPrismStage3D.getMode();
      var initC = window.QCPrismStage3D.getCamera();
      modalState.cam3d = { yaw: initC.yaw, pitch: initC.pitch, dist: initC.dist || 3.85, zoom: initC.zoom || 1.0 };
      modalState.cam3dTarget = { yaw: initC.yaw, pitch: initC.pitch, dist: initC.dist || 3.85, zoom: initC.zoom || 1.0 };
    } else if (guide.live3d === "theory" && window.QCPrismTheory3D) {
      modalState.live3dProvider = window.QCPrismTheory3D;
      modalState.live3dMode = null;
      var initT = window.QCPrismTheory3D.getCamera();
      modalState.cam3d = { yaw: initT.yaw, pitch: initT.pitch, dist: 3.85, zoom: initT.zoom || 1.0 };
      modalState.cam3dTarget = { yaw: initT.yaw, pitch: initT.pitch, dist: 3.85, zoom: initT.zoom || 1.0 };
    }

    if (modalState.hintPrimaryEl) {
      modalState.hintPrimaryEl.textContent = modalState.live3dProvider
        ? "Drag to rotate 3D \u00b7 Scroll to zoom"
        : "Scroll to zoom \u00b7 Drag to pan";
    }

    if (modalState.counterLbl) {
      modalState.counterLbl.textContent = (liveIdx >= 0 && orderedStops.length > 0)
        ? ("Figure " + (liveIdx + 1) + " of " + orderedStops.length)
        : "Figure Notes";
    }
    modalState.titleEl.textContent = guide.title;
    modalState.plainEl.textContent = guide.plain;

    modalState.pinsListEl.replaceChildren();
    var pins = guide.pins || [];
    pins.forEach(function (pin, idx) {
      var card = el("button", "inspector-pin-card" + (idx === 0 ? " active" : ""));
      card.type = "button";
      card.appendChild(el("span", "inspector-pin-num", String(idx + 1)));
      var body = el("span", "inspector-pin-body");
      body.appendChild(el("span", "inspector-pin-heading", pin.title));
      body.appendChild(el("span", "inspector-pin-desc", pin.desc));
      card.appendChild(body);

      card.addEventListener("mouseenter", function () {
        selectPin(idx, false);
      });
      card.addEventListener("click", function () {
        selectPin(idx, true);
      });
      modalState.pinsListEl.appendChild(card);
    });

    if (!modalState.live3dProvider) {
      if (guide.imgEl && guide.imgEl.complete && guide.imgEl.naturalWidth > 0) {
        modalState.snapshot = drawLoadedImgToCanvas(guide.imgEl);
      } else if (guide.imgSrc) {
        var img = new Image();
        img.onload = function () {
          if (modalState.loadToken !== token) return;
          modalState.snapshot = drawLoadedImgToCanvas(img);
        };
        img.src = guide.imgSrc;
      } else if (sourceContainer) {
        var snapRes = captureContainerSnapshot(sourceContainer);
        modalState.snapshot = snapRes.canvas;
        modalState.livePins2d = snapRes.livePins;
      }
    }

    if (typeof modalState.dialog.showModal === "function") {
      if (!modalState.dialog.open) modalState.dialog.showModal();
    } else {
      modalState.dialog.setAttribute("open", "open");
    }

    if (modalState.animId) window.cancelAnimationFrame(modalState.animId);
    renderInspectorFrame(performance.now());
    modalState.animId = window.requestAnimationFrame(renderInspectorCanvas);
  }

  function closeInspector() {
    if (!modalState.dialog) return;
    if (modalState.animId) window.cancelAnimationFrame(modalState.animId);
    if (typeof modalState.dialog.close === "function") {
      modalState.dialog.close();
    } else {
      modalState.dialog.removeAttribute("open");
    }
  }

  window.QCPrismInspector = {
    openGuideId: function (gid) {
      var base = GUIDES[gid];
      if (!base) return false;
      var slot = document.querySelector('[data-guide-target="' + gid + '"]');
      var container = slot ? (slot.closest("figure, .spatial-3d-stage, .deep-dive-drawer") || document.body) : document.body;
      openInspector(resolveActiveGuide(gid, base), container, null);
      return true;
    },
    setCamera3D: function (yaw, pitch, zoom) {
      modalState.cam3d.yaw = yaw;
      modalState.cam3dTarget.yaw = yaw;
      modalState.cam3d.pitch = pitch;
      modalState.cam3dTarget.pitch = pitch;
      if (zoom !== undefined) {
        modalState.cam3d.zoom = zoom;
        modalState.cam3dTarget.zoom = zoom;
      }
      renderInspectorFrame(performance.now());
    },
    selectPin: function (idx, focusPin) {
      selectPin(idx, Boolean(focusPin));
      renderInspectorFrame(performance.now());
    },
    getState: function () {
      return {
        isLive3D: Boolean(modalState.live3dProvider),
        live3dMode: modalState.live3dMode,
        activePin: modalState.activePin,
        cam3d: {
          yaw: modalState.cam3d.yaw,
          pitch: modalState.cam3d.pitch,
          zoom: modalState.cam3d.zoom
        },
        cam3dTarget: {
          yaw: modalState.cam3dTarget.yaw,
          pitch: modalState.cam3dTarget.pitch,
          zoom: modalState.cam3dTarget.zoom
        },
        pinScreenCoords: modalState.pinScreenCoords.slice(),
        livePins2d: modalState.livePins2d,
        hintText: modalState.hintPrimaryEl ? modalState.hintPrimaryEl.textContent : ""
      };
    },
    close: closeInspector
  };

  /* ------------------------------------------------------------------------
     Create an (i) Notes Button + Hover Summary Popover
     ------------------------------------------------------------------------ */
  function buildInfoButtonWidget(getGuideFn, sourceContainer, onDark, stopRef) {
    var initial = getGuideFn();
    var wrap = el("span", "info-guide-wrap");
    var btn = el("button", "info-guide-btn" + (onDark ? " on-dark" : ""));
    btn.type = "button";
    btn.setAttribute("aria-label", "Figure notes: " + initial.title);
    btn.appendChild(el("span", "info-guide-icon", "i"));
    btn.appendChild(el("span", null, "Notes"));

    var hoverCard = el("span", "info-hover-card");
    hoverCard.setAttribute("role", "tooltip");
    hoverCard.appendChild(el("span", "info-hover-kicker", "Figure summary"));
    var hTitleEl = el("span", "info-hover-title", initial.title);
    var hSumEl = el("span", "info-hover-summary", initial.hover);
    hoverCard.appendChild(hTitleEl);
    hoverCard.appendChild(hSumEl);
    hoverCard.appendChild(el("span", "info-hover-cta", "Open annotated view \u2192"));

    function syncHoverText() {
      var g = getGuideFn();
      hTitleEl.textContent = g.title;
      hSumEl.textContent = g.hover;
      btn.setAttribute("aria-label", "Figure notes: " + g.title);
    }

    wrap.addEventListener("mouseenter", syncHoverText);
    btn.addEventListener("focus", syncHoverText);

    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      openInspector(getGuideFn(), sourceContainer, stopRef);
    });

    wrap.appendChild(btn);
    wrap.appendChild(hoverCard);
    return wrap;
  }

  function mountAllVisualGuides() {
    orderedStops = orderedStops.filter(function (s) {
      return s.container && document.body.contains(s.container);
    });

    document.querySelectorAll("[data-guide-target]").forEach(function (slot) {
      if (slot.getAttribute("data-guide-mounted") === "1") return;
      var gid = slot.getAttribute("data-guide-target");
      var baseGuide = GUIDES[gid];
      if (!baseGuide) return;
      var container = slot.closest("figure, .spatial-3d-stage, .deep-dive-drawer") || document.body;
      var onDark = slot.getAttribute("data-guide-theme") === "dark";
      var getGuideFn = function () { return resolveActiveGuide(gid, baseGuide); };
      var stopRef = { getGuide: getGuideFn, container: container };
      orderedStops.push(stopRef);
      slot.appendChild(buildInfoButtonWidget(getGuideFn, container, onDark, stopRef));
      slot.setAttribute("data-guide-mounted", "1");
    });

    document.querySelectorAll(".gallery-card").forEach(function (card) {
      if (card.getAttribute("data-guide-mounted") === "1") return;
      var guide = buildGalleryGuide(card);
      var getGuideFn = function () { return guide; };
      var stopRef = { getGuide: getGuideFn, container: card };
      orderedStops.push(stopRef);

      var bar = el("div", "gallery-card-info-bar");
      bar.appendChild(el("span", "readout-note", "Annotated view"));
      bar.appendChild(buildInfoButtonWidget(getGuideFn, card, false, stopRef));
      card.appendChild(bar);

      card.addEventListener("click", function (e) {
        if (e.target && e.target.closest && e.target.closest(".info-guide-btn")) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        openInspector(guide, card, stopRef);
      }, true);

      card.setAttribute("data-guide-mounted", "1");
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    window.setTimeout(mountAllVisualGuides, 0);

    document.querySelectorAll("[data-gallery-group]").forEach(function (tabBtn) {
      tabBtn.addEventListener("click", function () {
        window.setTimeout(mountAllVisualGuides, 0);
      });
    });
  });
})();
