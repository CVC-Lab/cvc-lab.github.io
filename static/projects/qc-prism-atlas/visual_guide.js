/* ==========================================================================
   QC PRISM ,  Universal (i) Hover Quick-Guide & Split-Screen Annotated Inspector
   Provides:
   1. Hover / Focus floating plain-English preview popover on every (i) button
   2. Click -> Full Split-Screen Annotated Visual Inspector:
      - Left: Interactive zoomable & pannable high-DPI figure canvas with
              glowing numbered callout pins (1..4) and animated spotlight ring
      - Right: Step-by-step plain-English walkthrough linked bidirectionally
               to the pins on the zoomed figure
   Strict CSP 'self' compliant: createElement/Canvas only, zero inline style attributes.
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

  /* ------------------------------------------------------------------------
     Plain-English Visual Guides Catalog Across Search, Atlas, and Frontier
     ------------------------------------------------------------------------ */
  var GUIDES = {
    /* ==================== PAGE 1: QC PRISM SEARCH ==================== */
    "search-3d-stage": {
      title: "3D Mountain-Pass (Saddle) & Tipping-Point Landscape",
      hover: "Drag to rotate in 3D. Atoms hop between two deep blue valleys by crossing the glowing gold mountain pass (saddle) in the middle.",
      plain: "Think of a chemical reaction in a battery or catalyst like hiking between two valleys separated by a mountain ridge. Atoms naturally cross at the lowest pass along the ridge, called a saddle point. Finding the lowest passes inside tens of thousands of candidate materials is like finding rare mountain passes in the dark.",
      tryTip: "Click 'Overlay shortcut error' on the 3D stage to see how a fast approximate guess warps the surface and creates false-alarm passes, or switch to 'Spatial Stereo 3D' for side-by-side depth view.",
      pins: [
        { x: 0.28, y: 0.62, title: "Stable Valleys (Start & Finish)", desc: "The deep blue basins on the left and right are comfortable resting arrangements of atoms before and after a hop." },
        { x: 0.50, y: 0.48, title: "The Glowing Gold Saddle Pass", desc: "The bright gold marker sits at the mountain pass: uphill along the reaction path, yet downhill from the steep side walls. Its height sets how fast ions can move." },
        { x: 0.72, y: 0.30, title: "Steep Repulsive Walls", desc: "Pushing atoms too close together drives energy sharply upward (warm orange ridges), explaining why crowded multi-direction saddles have higher barriers." },
        { x: 0.56, y: 0.54, title: "Hopping Particle & Fast Shortcut Drift", desc: "The moving blue sphere traces an ion crossing the pass. When a fast AI shortcut misjudges this height, our 24-sample check spots the mismatch before wasting search steps." }
      ]
    },
    "search-hero": {
      title: "Why Random Screening Misses a Thin Tipping-Point Ribbon",
      hover: "Each dot is one neuron control setting. Blue settings stay quiet, coral settings spike, and only the thin gold curve sits right on the tipping point.",
      plain: "This map shows 2,000 possible control settings for a classic nerve-cell model. Almost the entire box is filled with ordinary quiet settings (blue) or ordinary firing settings (coral). If your goal is to catch the exact tipping point where firing begins, only the hair-thin gold ribbon qualifies (just 1 out of every 1,000 settings).",
      tryTip: "Move your cursor slowly across the gold curve on the main plot to watch the neuron's stability score drop toward zero right as firing turns on.",
      pins: [
        { x: 0.26, y: 0.70, title: "Quiet Resting Zone (Blue)", desc: "In this lower region, small electrical nudges fade back to rest. Testing points here tells a yes/no checker nothing except 'not a hit yet'." },
        { x: 0.52, y: 0.47, title: "The Rare Gold Tipping Ribbon (0.1%)", desc: "Only settings along this curved gold band sit at the threshold between rest and rhythmic firing. Because it curves thinly instead of forming a round bullseye, blind grids miss it." },
        { x: 0.72, y: 0.26, title: "Sustained Spiking Zone (Coral)", desc: "Above the curve, the nerve cell fires a repeating train of spikes on its own." },
        { x: 0.84, y: 0.82, title: "Live Stability Readout", desc: "As you move across the map, we solve the exact stability formula at your cursor and flag whether that setting lands inside the rare target band." }
      ]
    },
    "search-lab1": {
      title: "How False Alarms Drown Out Quantum Search",
      hover: "Left: how many checks it takes to find one rare hit. Right: how quickly false alarms dilute real hits and how often a small pilot misses rare targets.",
      plain: "Quantum search speeds up discovery by boosting every candidate marked 'yes'. That works wonderfully when the 'yes/no' test is 100% accurate. However, if a cheap shortcut mistakenly says 'yes' on 5% of ordinary points, those false alarms outnumber a 0.1% real target by 50-to-1, so quantum search wastes thousands of checks amplifying decoys.",
      tryTip: "Click the '5% false alarms' button above the chart to watch the red curve jump above the gray random-search line.",
      pins: [
        { x: 0.24, y: 0.36, title: "Left Chart: Steps Needed to Find One Hit", desc: "Moving right makes targets rarer. Gray is blind random guessing; blue is exact quantum search (growing much more gently as targets get rare); red shows quantum search slowed down by false alarms." },
        { x: 0.38, y: 0.62, title: "Measured Diamond Benchmarks", desc: "The diamond markers come from 875 real simulation pools across seven dynamical systems, matching the mathematical curves closely." },
        { x: 0.74, y: 0.30, title: "Top-Right: The Purity Cliff", desc: "Shows what share of flagged points are genuinely real hits. Once the false-alarm rate matches target rarity (vertical line at 1), half of all amplified hits are decoys." },
        { x: 0.76, y: 0.76, title: "Bottom-Right: Small Test Samples Miss Rare Tails", desc: "If you test 256 random points first to guess where the top 0.1% cutoff sits, 77% of the time your sample contains zero real targets." }
      ]
    },
    "search-lab2": {
      title: "Testing a Fast Shortcut on 55,616 Materials & Quantum Chips",
      hover: "Left: 24 quick test runs pick the best search strategy automatically. Right: real battery barrier heights or live 156-qubit IBM quantum chip results.",
      plain: "When screening 55,616 chemical pathways, we have a fast AI energy guesser and a slower exact check. Before committing our budget, we run 24 quick test points. If the fast guesser lines up smoothly with the exact check (Tasks T1 & T2), we let classical surrogate search ride that shortcut. When the shortcut disagrees or faces flat ridges (Tasks T3, T4, T5), our rule automatically switches to exact-check search.",
      tryTip: "Switch from 'T1: Battery' to 'T4: Multi-direction saddles' or 'T5: Flat ridges' to see the dark-blue smart router automatically switch strategies and save 3x to 4x in checks.",
      pins: [
        { x: 0.25, y: 0.32, title: "Left Chart: Fewer Checks Is Better", desc: "Each horizontal bar shows the average number of verified checks needed to find a target (including all 24 upfront test checks). Our automatic router (dark blue) tracks the winning strategy on every task." },
        { x: 0.34, y: 0.76, title: "Why Noisy Quantum Search Fails on Bad Shortcuts", desc: "Look at 'Noisy-Proxy BBHT' near the bottom: feeding unverified AI guesses directly into quantum search fails when the shortcut mislabels flat ridges." },
        { x: 0.75, y: 0.38, title: "Right Chart: Real Battery Mountain Passes", desc: "Bars count how many pathways have 1, 2, 3, or more downhill directions at the pass; the black line shows energy barriers climbing higher as atoms crowd together." },
        { x: 0.80, y: 0.74, title: "Switchable Live IBM Quantum Hardware View", desc: "Toggle the top-right tab to 'IBM Quantum Chips' to view real measurements from 156-qubit IBM Kingston and Marrakesh processors." }
      ]
    },
    "search-lab3": {
      title: "Counting Real Clock Seconds Instead of Abstract Steps",
      hover: "Left: total quantum runtime divided by classical CPU runtime (below 1 means quantum is faster). Right: erasing intermediate ODE steps backward.",
      plain: "Saving search steps only saves real clock time if each quantum step runs nearly as fast as a regular computer check. Inside a quantum circuit, running a differential equation forward leaves temporary numbers behind on scratch qubits; to keep quantum waves interfering properly, the circuit must run backward to erase its scratchpad cleanly. Counting every logic gate shows regular CPUs remain much faster until candidate libraries exceed 10^16 items.",
      tryTip: "Open 'Adjust clock speed & CPU cores' and slide CPU cores from 1 to 144 to see how parallel classical computers push the break-even size even further right.",
      pins: [
        { x: 0.22, y: 0.50, title: "Left Chart: Runtime Ratio (Below 1 = Quantum Faster)", desc: "Every curve above the dashed line at 1 means a classical CPU finishes sooner in real seconds. Even optimistic reversible circuits need huge pool sizes (>10^16) to cross below 1." },
        { x: 0.36, y: 0.32, title: "Red Dashed Curve: Sequential Memory Lookup", desc: "If the quantum circuit has to scan an unstructured table of N items one-by-one on every step (serial QROM), it actually slows down as pools grow and never crosses parity." },
        { x: 0.74, y: 0.42, title: "Right Chart: Forward-and-Backward Scratchpad Erasing", desc: "Bennett's recursive checkpointing (teal curve) keeps qubit memory tiny (just 23 registers for 16,384 time steps) by recomputing and erasing 4-step blocks cleanly." },
        { x: 0.78, y: 0.78, title: "Bottom Line for Today's Science", desc: "Use structure-aware classical solvers and smart pilot checks today, while reserving coherent quantum search for huge formula-evaluated spaces without table-lookup bottlenecks." }
      ]
    },

    /* ==================== PAGE 2: QC PRISM ATLAS ==================== */
    "atlas-3d-stage": {
      title: "3D Tipping-Point Cliff & Forced Neuron Phase Torus",
      hover: "Drag to rotate in 3D. See why a sudden jump in oscillation height acts like a vertical cliff where a single smooth surface wobbles into fake ripples.",
      plain: "When a dynamical system crosses a tipping point, its motion can jump abruptly from dead-flat rest (blue plain) up to tall rhythmic oscillations (teal plateau). If you drape a single smooth rubber sheet (global Gaussian process) over a sharp cliff, the sheet bends and wobbles on the flat ground below, predicting fake mini-spikes. Our gold border brackets slice cleanly along the cliff base so each side stays smooth and truthful.",
      tryTip: "Click 'Show global GP wobble' to see the translucent red sheet ripple across the cliff, or switch to '3D Forced Phase Torus' to watch a phase-locked loop wind around a 3D donut.",
      pins: [
        { x: 0.30, y: 0.64, title: "Flat Resting Plain (Blue)", desc: "Settings on this side settle completely to rest (zero oscillation height). Any predicted ripple here is a false alarm caused by blurring across the cliff." },
        { x: 0.50, y: 0.50, title: "Gold Border Brackets Along the Cliff", desc: "Each gold segment locks one confirmed resting point to one confirmed oscillating point, pinching the cliff location tighter by half on every bisection step." },
        { x: 0.68, y: 0.34, title: "Oscillating Plateau (Teal)", desc: "Across the threshold, trajectories lock into large-amplitude rhythmic cycles." },
        { x: 0.52, y: 0.42, title: "Optional Red Wobble Sheet / 3D Torus", desc: "Toggling the overlay reveals how an unsplit smooth model rings across the jump, while the second tab lets you inspect the 3D phase-locked donut in state space." }
      ]
    },
    "atlas-hero": {
      title: "Live Chemical Oscillator Map & Slow-Decay Border Zone",
      hover: "Left: control map (a, b) of the Brusselator chemical reaction. Right: live reactant orbit solved in your browser as you move your cursor.",
      plain: "Move your cursor anywhere on the left map to set two chemical feed rates (a and b), and watch the reaction unfold live on the right. Below the dashed curve, concentrations spiral inward to a steady balance. Above the curve, they pulse forever in a repeating chemical clock. Right near the curve, the spiral slows to a crawl, making short runs easy to misread unless double-checked over a longer time window.",
      tryTip: "Hover just below the dashed parabola vs. well above it to feel how dramatically the spiral decay slows down near the tipping boundary.",
      pins: [
        { x: 0.24, y: 0.72, title: "Left Map: Steady Balance Zone", desc: "Below the curve b = 1 + a^2, chemical concentrations damp down to a quiet steady state." },
        { x: 0.32, y: 0.42, title: "The Hidden Tipping Curve & Gray Slow Zone", desc: "Near the curve, trajectories take a very long time to settle. Our mapper flags uncertain points honestly in gray instead of guessing from a too-short simulation." },
        { x: 0.74, y: 0.48, title: "Right Panel: Live Reactant Motion", desc: "Your browser integrates the real differential equations on the fly, showing whether the chemical concentrations spiral inward to a dot or trace a closed loop." },
        { x: 0.78, y: 0.84, title: "Multi-Horizon Double Check", desc: "In our algorithm, a boundary label is accepted only when a standard run and a 4x longer run from a nudged starting point agree unanimously." }
      ]
    },
    "atlas-lab1": {
      title: "Why Splitting Boxes Erases Borders Without a Separate Notebook",
      hover: "Click anywhere on the left map to run the ODE live, step the query budget from 16 to 1,024, and flip the Witness Ledger switch ON and OFF.",
      plain: "Imagine dividing a map into smaller boxes whenever a box contains two different behaviors. As soon as you slice that mixed box down the middle, the 'resting' point lands in the left child box and the 'spiking' point lands in the right child box. Now both child boxes look uniform, so the box tree forgets where the border was! Keeping confirmed opposite pairs in a separate border notebook (our Witness Ledger) prevents that memory loss.",
      tryTip: "Click the green 'Witness Ledger: ON' button to turn it OFF at budget t = 256: watch all the narrowed gold border brackets vanish when boxes split!",
      pins: [
        { x: 0.25, y: 0.48, title: "Left: Parameter Map & Adaptive Boxes", desc: "White/dark rectangles show how the box tree subdivides parameter space to cover broad regions, while gold segments mark narrowed border brackets stored in the separate ledger." },
        { x: 0.36, y: 0.34, title: "Gold Contracted Border Brackets", desc: "Each bisection cuts a gold bracket's width in half (2^-k). Because brackets live outside the boxes, splitting boxes never deletes them." },
        { x: 0.75, y: 0.36, title: "Top-Right: Live Phase-Space Loop", desc: "Shows the actual state-space loop (for example, voltage vs. recovery current) at whichever parameter point you click or hover." },
        { x: 0.75, y: 0.78, title: "Bottom-Right: Time Waveform", desc: "Plots the signal over time so you can immediately tell flat rest, simple 1:1 rhythmic pulses, multi-beat Arnold-tongue rhythms, and irregular chaos apart." }
      ]
    },
    "atlas-lab2": {
      title: "Stopping Smooth Curves From Predicting Fake Spikes",
      hover: "Left: oscillation height across a sudden jump. Right: predicted pulse shape at your chosen slider position plus 2D near-border error.",
      plain: "Suppose a nerve cell stays completely silent up to current 0.324 and suddenly fires tall spikes above 0.325. If you fit one smooth curve across all points, the curve overshoots and rings near the jump, predicting a fake mini-spike inside the silent zone! By pinching the jump inside a narrow amber bracket and fitting one smooth curve on the silent side and a separate smooth curve on the firing side, silent zones stay flat and accurate.",
      tryTip: "Set the query slider near s = 0.34 (just left of the amber band) and look at the top-right waveform: the dashed red global curve invents a fake bump while our teal branch stays flat!",
      pins: [
        { x: 0.20, y: 0.70, title: "Left Chart: Silent Side vs. Sudden Jump", desc: "Notice how the red dashed global curve dips and wobbles near the jump, whereas the teal split curve lies right on top of the true flat line." },
        { x: 0.30, y: 0.48, title: "Amber Abstention Bracket [s-, s+]", desc: "Inside this narrow unbisected gap (width 2^-k), we honestly say 'transition bracket: run simulator if exact side is needed' instead of blending incompatible waves." },
        { x: 0.74, y: 0.32, title: "Top-Right: True Pulse vs. Fake Ghost Spike", desc: "Compares the exact pulse shape (dark) against the global smooth model (red dashed) and our bracket-split model (teal) at your slider position." },
        { x: 0.76, y: 0.78, title: "Bottom-Right: 2.44x Lower 2D Border Error", desc: "Across 96 two-dimensional runs near curved boundaries, branch splitting cuts waveform error more than in half compared with global and discontinuous GP baselines." }
      ]
    },
    "atlas-lab3": {
      title: "Ten Mapping Strategies Compared Across 800 Runs",
      hover: "Left: ranked performance with 95% confidence bars across 800 runs. Right: the tradeoff between broad interior accuracy and sharp border tracking.",
      plain: "No single algorithm wins every goal at once when simulation budgets are tight. Methods built to classify whole interiors (like Jump-GP and BALPI) score highest on average interior pixels, yet lose every border bracket once boxes split (0.00 retained witnesses). Our Budgeted Evidence Atlas trades a couple percent of interior score to keep 3.19 narrowed border brackets alive and more than double border recall.",
      tryTip: "Click through the metric tabs ('Bracket width', 'Boundary recall', 'Spatial accuracy') to watch how interior specialists and border specialists trade places.",
      pins: [
        { x: 0.26, y: 0.24, title: "Left Chart: Ranked Bar Comparison", desc: "Shows all ten tested methods across five 2D dynamical systems (800 total runs) with 95% bootstrap uncertainty bars." },
        { x: 0.26, y: 0.56, title: "Why Nine Baselines Drop to Zero Witnesses", desc: "Without a split-invariant ledger outside the spatial tree, subdividing mixed cells separates opposite-regime points into separate children." },
        { x: 0.78, y: 0.30, title: "Right Chart: The Two-Goal Pareto Curve", desc: "Up and right is better. The dashed curve connects the best non-dominated methods, illustrating our mathematical proof that interior accuracy and border recall are independent." },
        { x: 0.84, y: 0.36, title: "Gold Star: Budgeted Evidence Atlas", desc: "Occupies the top-right corner of high border recall while keeping competitive interior accuracy and the lowest wasted unresolved runs." }
      ]
    },

    /* ==================== PAGE 3: QC PRISM FRONTIER ==================== */
    "frontier-3d-stage": {
      title: "3D Twin Transition Walls & Intersecting Quantum Topological Planes",
      hover: "Drag to rotate in 3D. See how tracking which way a border faces (teal & violet arrows) prevents nearby walls from being glued together.",
      plain: "In three or more control settings, transition boundaries become curved 3D sheets and intersecting planes. When two boundary walls run side-by-side across a narrow corridor, connecting nearby dots blindly glues the inner wall to the outer wall (red error bridges). Tracking the arrow direction from regime A to regime B on every crossing keeps both walls cleanly separated in 3D.",
      tryTip: "Click 'Show blind proximity bridges' to see the red cross-gap errors appear, or switch to '3D Quantum Chern Planes' to rotate four intersecting topological planes!",
      pins: [
        { x: 0.34, y: 0.46, title: "Outer & Inner 3D Transition Walls", desc: "Two distinct boundary sheets separated by a narrow gap, common around thin bistable wedges and nested oscillatory shells." },
        { x: 0.66, y: 0.44, title: "Signed Crossing Arrows (Teal & Violet)", desc: "Each crossing remembers which side was negative and which side was positive, so an inward-facing wall never links to an outward-facing wall." },
        { x: 0.50, y: 0.52, title: "Red Cross-Gap Error Bridges (When Toggled)", desc: "Standard distance-only methods connect any two points that sit close together, short-circuiting across the corridor." },
        { x: 0.52, y: 0.28, title: "Switchable 3D Quantum Chern Planes & Stereo VR", desc: "Use the top buttons to view the four intersecting Qi-Wu-Zhang quantum phase planes or enter side-by-side Spatial Stereo 3D mode." }
      ]
    },
    "frontier-hero": {
      title: "Where Two Tipping Curves Meet at a Narrow Bistable Wedge",
      hover: "Left: control map (b, alpha) with two meeting transition curves. Right: live state orbits showing quiet rest, two coexisting behaviors, or global pulsing.",
      plain: "As you move your cursor across the left control map, the oscillator on the right switches among three worlds: everything decaying to a quiet dot, everything pulsing on one big loop, or a narrow wedge in between where BOTH behaviors coexist depending on how the system starts. Where the two transition curves touch smoothly on the left, the gap between them becomes razor-thin.",
      tryTip: "Move your cursor into the middle wedge between the two curves on the left to see two different orbits (inner decay and outer cycle) coexist at the exact same control setting!",
      pins: [
        { x: 0.24, y: 0.48, title: "Two Curves Meeting at a Cusp", desc: "The vertical Hopf line and the curved fold of cycles meet tangentially, creating a wedge whose width shrinks quadratically (b^2 / 4)." },
        { x: 0.34, y: 0.36, title: "The Narrow Coexistence Corridor", desc: "Inside this thin sliver, neighboring boundaries face opposite directions, the exact geometry where unoriented samplers accidentally bridge across." },
        { x: 0.74, y: 0.46, title: "Right Panel: State-Space Motion r(t)", desc: "Shows the actual circular limit cycles and inward/outward spirals corresponding to your cursor's exact parameter setting." },
        { x: 0.78, y: 0.82, title: "Honest Open Fronts", desc: "Where a wedge becomes narrower than the remaining query budget can separate, Frontier marks the tip as an open front rather than guessing." }
      ]
    },
    "frontier-trilogy": {
      title: "How Search, Atlas, and Frontier Fit Together on One Map",
      hover: "Click I. Search, II. Atlas, III. Frontier, or Compare All Three to see what each stage of our research program produces on the same three-loop problem.",
      plain: "Our three papers solve three progressively richer questions on the exact same hidden landscape. Part I (Search) finds one verified needle inside a rare region as fast as possible. Part II (Atlas) divides the map into boxes and pins down individual border brackets. Part III (Frontier) links those brackets into smooth, oriented boundary loops, including tiny disconnected islands, while marking unfinished arcs honestly in red.",
      tryTip: "Click 'Step through stages' to watch one single hit grow into a box-and-bracket atlas and finally into connected, oriented boundary curves.",
      pins: [
        { x: 0.22, y: 0.50, title: "Large Outer Transition Loop", desc: "Search stops at one point; Atlas brackets pieces of it; Frontier traces its connected curve around the domain." },
        { x: 0.54, y: 0.48, title: "Closely Nested Inner Wall", desc: "Sits right beside the outer wall to test whether a method accidentally glues opposing boundaries together." },
        { x: 0.80, y: 0.34, title: "Tiny Disconnected Island (<1% Area)", desc: "Single-seed continuation misses this island unless paired with Frontier's periodic global exploration edges." },
        { x: 0.64, y: 0.74, title: "Red Dotted Open Front", desc: "Marks a segment where evidence is still sparse so downstream scientists know exactly where uncertainty remains." }
      ]
    },
    "frontier-spaces": {
      title: "Connecting Control Settings (Left) to Physical Motion & Patterns (Right)",
      hover: "Switch among a driven nerve cell, a bistable oscillator, and a pattern-forming chemical dish. Click any setting on the left to watch it evolve on the right.",
      plain: "A transition boundary is drawn on the control-knob map (left), yet nature never hands us that drawing directly. The only way to discover those curves is to try specific knob settings and watch what the physical system does on the right, whether a neuron locks into a 2-beat rhythm, or a reaction-diffusion dish grows spots versus labyrinth stripes.",
      tryTip: "Click 'Reaction-diffusion (Gray-Scott)' and try the preset buttons to watch a flat chemical dish spontaneously grow dividing spots or stripes live!",
      pins: [
        { x: 0.26, y: 0.48, title: "Left: Parameter Space (The Knobs We Turn)", desc: "Every location represents one choice of physical control parameters, such as drive strength and frequency, or chemical feed and kill rates." },
        { x: 0.35, y: 0.62, title: "Teal Crossings Found by Frontier", desc: "Bisected boundary points traced along the transition curves separating qualitatively different behaviors." },
        { x: 0.74, y: 0.45, title: "Right: State Space (What the System Does)", desc: "Displays the live dynamical simulation at your chosen parameter: neural voltage loops, bistable spirals, or 2D spatial PDE patterns." },
        { x: 0.82, y: 0.86, title: "Perturb Initial State Button", desc: "Nudges the starting state so you can test whether the system settles back to the same attractor or flips to a coexisting one." }
      ]
    },
    "frontier-compare": {
      title: "Head-to-Head: Why Earlier Methods Bridge Gaps While Frontier Stays Clean",
      hover: "Left: reconstruction by an earlier black-box method (red lines = false cross-gap bridges). Right: QC PRISM Frontier on the exact same query budget.",
      plain: "Compare what happens on the exact same benchmark and budget. On the left, earlier black-box methods collect boundary points without recording which direction the regime switch faces; when they connect nearby dots, red lines zig-zag falsely across narrow gaps (548 wrong links on the thin annulus!). On the right, Frontier connects only crossings whose signed arrows point the same way, producing zero false cross-gap links.",
      tryTip: "Try switching the benchmark tab to 'Small island 0.035' or 'Gray-Scott PDE' and click through each comparator on the top right.",
      pins: [
        { x: 0.25, y: 0.48, title: "Left Panel: Earlier Method's Reconstruction", desc: "Red segments highlight incorrect connections that jump across a narrow gap between two separate boundary walls." },
        { x: 0.75, y: 0.48, title: "Right Panel: Frontier's Co-Oriented Charts", desc: "Teal and violet walls stay completely distinct because opposing crossing normals have negative dot product and refuse to merge." },
        { x: 0.25, y: 0.88, title: "Measured Error & False-Link Counters", desc: "Reports exact Hausdorff geometric error, fraction of disconnected components found, and number of false cross-gap bridges." },
        { x: 0.75, y: 0.88, title: "Plain-English Failure & Fix Summary Below", desc: "The two text columns directly underneath explain in everyday words why the selected baseline struggles on that geometry and how Frontier fixes it." }
      ]
    },
    "frontier-highd": {
      title: "Finding a 2D Boundary Hidden Inside 50 Control Knobs",
      hover: "Left: 3D view of a boundary rotated across many axes (orange arrows = steepest change). Right: accuracy across 10, 32, and 50 dimensions.",
      plain: "If a machine has 50 control knobs, testing a grid of just 10 values per knob would take 10^50 simulations, more than atoms in the Earth! Fortunately, real transitions usually depend on just two or three combined directions (like a wind-chill index combining temperature and wind). Frontier measures local slopes at a few test points to discover those active directions automatically, rotating the 50-knob box so the hidden boundary stands right in front of us.",
      tryTip: "Click 'Rotate ambient axes' to scramble the 3D view, then click 'Align to active subspace' to watch Frontier snap the hidden boundary cleanly into view!",
      pins: [
        { x: 0.26, y: 0.50, title: "Left: Scrambled vs. Aligned Subspace View", desc: "Even when the transition sheet is tilted diagonally across dozens of coordinates, all orange slope arrows lie inside the true 2D active plane." },
        { x: 0.74, y: 0.36, title: "Right: Accuracy Across 10, 32, and 50 Knobs", desc: "Plots boundary geometric error (lower is better) as we add extra curved wiggles perpendicular to the main 2D plane." },
        { x: 0.68, y: 0.66, title: "20x Sharper Than Full-Space Sampling at d = 10", desc: "At zero orthogonal wiggle, active-subspace projection reaches 0.0116 error vs. 0.2369 for unprojected Sobol sampling." },
        { x: 0.84, y: 0.44, title: "Graceful Breakdown Check at d = 50", desc: "When perpendicular wiggles grow very large (right side of x-axis), accuracy degrades smoothly rather than failing silently." }
      ]
    },
    "frontier-bloch": {
      title: "Quantum Bloch Sphere: Avoiding Blind Measurements & False Alarm Peaks",
      hover: "Left: 3D quantum state arrow on the Bloch sphere. Right: energy gap (top) and quantum state speed / Fubini-Study metric (bottom).",
      plain: "Measuring a quantum state in the wrong direction is like looking at a coin edge-on and trying to tell heads from tails: two opposite states along the equator look identical (50/50) when measured purely along the north-south Z pole! Meanwhile, when two energy levels veer close without actually touching (an avoided crossing), the state rotates quickly and creates a big 'speed bump' (metric peak) even though no true phase transition occurred. Frontier adapts its measurement angle automatically and uses that speed bump only to take smaller, safer steps.",
      tryTip: "Click 'Fixed Z basis' to see a north-south measurement go blind along the equator, then click 'Set exact crossing (Delta = 0)' to watch a genuine gap-closing transition!",
      pins: [
        { x: 0.25, y: 0.48, title: "Left: 3D Quantum State on the Bloch Sphere", desc: "As detuning sweeps from negative to positive, the quantum ground-state arrow swings across the sphere." },
        { x: 0.74, y: 0.30, title: "Top-Right: Energy Gap Between Quantum Levels", desc: "A true quantum phase crossing happens only when this gap pinches all the way down to zero." },
        { x: 0.74, y: 0.68, title: "Bottom-Right: Quantum Metric Peak (Step Regulator)", desc: "Notice the tall bump even when the energy gap above stays open! Using this bump to shrink step sizes (teal ticks) rather than claim a transition avoids false alarms." },
        { x: 0.80, y: 0.84, title: "100% vs. 41.7% Sign Accuracy", desc: "On our 6-qubit Cluster-Ising chain, adaptive measurement selection reaches 100% phase-sign accuracy vs. 41.7% under fixed-Z readout." }
      ]
    },
    "frontier-heron": {
      title: "3D Topological Insulator Planes & Real 156-Qubit IBM Heron Chips",
      hover: "Left: four intersecting topological phase planes in 3D. Right: real quantum measurements from 150 circuits on IBM Kingston and IBM Fez.",
      plain: "On the left, a 3D quantum material model switches its topological winding number (Chern number) whenever parameters cross one of four intersecting diagonal planes. Frontier pinpoints 431 crossings with 2.7x sharper accuracy than static point clouds. On the right, you can flip through four sets of real quantum-chip experiments (150 circuits, 243,712 total measurements) run on 156-qubit IBM Kingston, Fez, and Marrakesh processors.",
      tryTip: "Click through 'Cluster-Ising', 'Berry plaquettes', '1-qubit IQAE', and '4-qubit Grover' on the top right to inspect real hardware data from IBM Kingston and IBM Fez.",
      pins: [
        { x: 0.25, y: 0.48, title: "Left: Four Intersecting 3D Gap-Closing Planes", desc: "Drag to rotate the 3D crystal parameter box and slide t_y to slice cleanly through the topological chambers (Chern numbers +1, -1, and 0)." },
        { x: 0.74, y: 0.42, title: "Right: Real 156-Qubit IBM Heron Chip Data", desc: "Plots readout-mitigated stabilizer signs, topological Berry phases (4/4 plaquettes certified on each chip), amplitude estimation, and Grover search." },
        { x: 0.76, y: 0.78, title: "Zero-SWAP Physical Qubit Chains", desc: "Circuits were mapped directly onto contiguous superconducting qubits with XY4 dynamical decoupling pulses to suppress idle noise." }
      ]
    },
    "frontier-topology": {
      title: "Counting Disconnected Islands & Closed Loops Without False Merges",
      hover: "Left: growing connection balls around boundary points as scale r increases. Right: persistence barcode counting true closed loops.",
      plain: "Once we have boundary points, how does a computer count how many separate closed loops exist? The standard topological recipe grows balls of radius r around every dot and links dots whose balls touch. Sadly, across a narrow gap, opposite walls touch almost immediately and fuse two loops into one blob! By allowing balls to connect ONLY when their crossing arrows point the same way, Frontier recovers the exact loop count (2 pieces, 2 loops) across the entire range of scales.",
      tryTip: "Switch from 'Co-oriented Frontier' to 'Unoriented Alpha / Rips' and drag the scale slider r slightly right: watch red cross-gap bridges immediately ruin the loop count!",
      pins: [
        { x: 0.25, y: 0.48, title: "Left: Growing Simplicial Connections", desc: "Teal triangles and edges connect neighboring crossings that face the same direction; red edges show false cross-gap fusions under unoriented methods." },
        { x: 0.74, y: 0.35, title: "Right: Persistence Barcode (Loop Lifespans)", desc: "Each horizontal bar tracks one detected loop from the scale r where it forms until the scale where it fills in. Long bars matching the gray reference bars mean exact loop recovery." },
        { x: 0.74, y: 0.75, title: "90.5% Edge Collapse With Zero Barcode Loss", desc: "Removing redundant triangles simplifies the boundary graph by over 90% while mathematically preserving the exact same topological barcode." }
      ]
    },
    "frontier-hybrid": {
      title: "Coordinating Fast Classical Probes & High-Precision Checks Under One Budget",
      hover: "Compares our cost-aware multifidelity scheduler against fixed-budget baselines across 640 discovery episodes and four physical benchmark families.",
      plain: "In real studies we rarely have just one tool: we have cheap coarse simulations alongside expensive high-accuracy simulations or quantum measurements. Our multifidelity controller scores every available action by how much boundary uncertainty it removes per unit cost. Trained on three physical families, its scheduling rule transfers directly to an unseen fourth family without retraining.",
      tryTip: "Click across 'All four families', 'Hopf-Bautin', 'Driven Kerr', and '2D Chern map' to compare geometric error and whole-component discovery.",
      pins: [
        { x: 0.26, y: 0.52, title: "Combined Geometric Loss (Lower Is Better)", desc: "Measures how accurately the boundary curves are positioned while penalizing any missed disconnected boundary components." },
        { x: 0.50, y: 0.28, title: "Teal Cost-Aware Scheduler Bar", desc: "Reserves expensive high-precision or quantum checks strictly for narrow uncertain brackets, beating unscheduled calls and fixed grids." },
        { x: 0.76, y: 0.52, title: "Whole-Component Recall (Higher Is Better)", desc: "Uniform space-filling Sobol points get decent average distance on big loops, yet miss small rare islands unless guided by active multifidelity routing." }
      ]
    }
  };

  /* ------------------------------------------------------------------------
     Build Generic Plain-English Guide for Any Paper Gallery Figure Card
     ------------------------------------------------------------------------ */
  function buildGalleryGuide(cardEl) {
    var tagEl = cardEl.querySelector(".gallery-fig-tag");
    var titleEl = cardEl.querySelector(".gallery-fig-title");
    var descEl = cardEl.querySelector(".gallery-fig-desc");
    var imgEl = cardEl.querySelector("img");

    var tag = tagEl ? tagEl.textContent.trim() : "Paper Figure";
    var title = titleEl ? titleEl.textContent.trim() : "Manuscript Figure";
    var desc = descEl ? descEl.textContent.trim() : "";

    return {
      title: tag + ": " + title,
      hover: desc || "High-resolution figure from our manuscript. Click (i) to zoom and inspect each part in plain English.",
      plain: (desc ? desc + " " : "") + "Use the zoom controls or drag the figure on the left to inspect labels, error bars, and physical regimes up close.",
      tryTip: "Use the mouse wheel or Zoom + button on the top bar to magnify fine axis labels and panel annotations, then drag to pan around the figure.",
      imgSrc: imgEl ? imgEl.getAttribute("src") : null,
      pins: [
        { x: 0.24, y: 0.30, title: "Opening Panel & Physical Setup", desc: "Establishes the parameter domain, physical model, or baseline comparison regime tested in this figure." },
        { x: 0.72, y: 0.32, title: "Comparative Scaling or Hardware Measurements", desc: "Contrasts competing classical, surrogate, and quantum strategies under identical verification and budget rules." },
        { x: 0.50, y: 0.74, title: "Quantitative Takeaway & Confidence Bounds", desc: "Shaded bands and error bars report 95% bootstrap or exact binomial confidence intervals across independent runs." }
      ]
    };
  }

  /* ------------------------------------------------------------------------
     Split-Screen Annotated Inspector Modal Singleton
     ------------------------------------------------------------------------ */
  var modalState = {
    dialog: null,
    canvas: null,
    ctx: null,
    titleEl: null,
    plainEl: null,
    pinsListEl: null,
    tryEl: null,
    zoomLbl: null,
    snapshot: null,
    guide: null,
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
    animId: 0
  };

  function ensureInspectorModal() {
    if (modalState.dialog) return;

    var dlg = el("dialog", "inspector-dialog");
    dlg.id = "visual-inspector-dialog";
    dlg.setAttribute("aria-label", "Annotated Visual Guide");

    var topbar = el("div", "inspector-topbar");
    var headWrap = el("div", "inspector-heading-wrap");
    headWrap.appendChild(el("span", "inspector-pill", "Interactive Visual Guide"));
    var titleEl = el("h3", "inspector-title", "Visual Explanation");
    headWrap.appendChild(titleEl);

    var toolbar = el("div", "inspector-toolbar");
    var btnZoomOut = el("button", "inspector-tool-btn", "Zoom \u2212");
    btnZoomOut.type = "button";
    var zoomLbl = el("span", "inspector-pill", "100%");
    var btnZoomIn = el("button", "inspector-tool-btn", "Zoom +");
    btnZoomIn.type = "button";
    var btnReset = el("button", "inspector-tool-btn", "Reset View");
    btnReset.type = "button";
    var btnTogglePins = el("button", "inspector-tool-btn", "Pins: ON");
    btnTogglePins.type = "button";
    var btnClose = el("button", "inspector-tool-btn close-btn", "Close \u00d7");
    btnClose.type = "button";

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
    hintRow.appendChild(el("span", null, "Click any numbered pin (1\u20134) or scroll to zoom in; drag to pan around."));
    hintRow.appendChild(el("span", null, "Hovering a card on the right spotlights that exact area."));
    leftStage.appendChild(canvas);
    leftStage.appendChild(hintRow);

    var rightGuide = el("div", "inspector-right-guide");
    var plainBox = el("div", "inspector-plain-box");
    plainBox.appendChild(el("span", "inspector-plain-label", "What you are seeing (in plain English)"));
    var plainEl = el("p", "inspector-plain-text", "");
    plainBox.appendChild(plainEl);

    var pinsList = el("div", "inspector-pins-list");
    var tryBox = el("div", "inspector-try-box", "");

    rightGuide.appendChild(plainBox);
    rightGuide.appendChild(pinsList);
    rightGuide.appendChild(tryBox);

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
    modalState.tryEl = tryBox;
    modalState.zoomLbl = zoomLbl;

    btnZoomIn.addEventListener("click", function () {
      modalState.targetZoom = clamp(modalState.targetZoom * 1.3, 1.0, 3.4);
    });
    btnZoomOut.addEventListener("click", function () {
      modalState.targetZoom = clamp(modalState.targetZoom / 1.3, 1.0, 3.4);
      if (modalState.targetZoom <= 1.05) {
        modalState.targetPanX = 0;
        modalState.targetPanY = 0;
      }
    });
    btnReset.addEventListener("click", function () {
      modalState.targetZoom = 1.0;
      modalState.targetPanX = 0;
      modalState.targetPanY = 0;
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

    canvas.addEventListener("wheel", function (e) {
      e.preventDefault();
      modalState.targetZoom = clamp(modalState.targetZoom * (e.deltaY < 0 ? 1.14 : 0.88), 1.0, 3.5);
      if (modalState.targetZoom <= 1.02) {
        modalState.targetPanX = 0;
        modalState.targetPanY = 0;
      }
    }, { passive: false });

    canvas.addEventListener("pointerdown", function (e) {
      modalState.dragging = true;
      modalState.dragMoved = false;
      modalState.lastX = e.clientX;
      modalState.lastY = e.clientY;
    });
    window.addEventListener("pointermove", function (e) {
      if (!modalState.dragging) return;
      var dx = e.clientX - modalState.lastX;
      var dy = e.clientY - modalState.lastY;
      if (Math.abs(dx) + Math.abs(dy) > 3) modalState.dragMoved = true;
      modalState.lastX = e.clientX;
      modalState.lastY = e.clientY;
      modalState.targetPanX += dx;
      modalState.targetPanY += dy;
      modalState.panX = modalState.targetPanX;
      modalState.panY = modalState.targetPanY;
    });
    window.addEventListener("pointerup", function () {
      modalState.dragging = false;
    });

    // Hit-test clicks on numbered pins drawn on the left canvas
    canvas.addEventListener("click", function (e) {
      if (modalState.dragMoved || !modalState.showPins) return;
      var rect = canvas.getBoundingClientRect();
      var mx = e.clientX - rect.left;
      var my = e.clientY - rect.top;
      for (var i = 0; i < modalState.pinScreenCoords.length; i++) {
        var p = modalState.pinScreenCoords[i];
        var d2 = (mx - p.x) * (mx - p.x) + (my - p.y) * (my - p.y);
        if (d2 <= 324) {
          selectPin(i, true);
          break;
        }
      }
    });
  }

  function selectPin(idx, zoomToPin) {
    modalState.activePin = idx;
    var cards = modalState.pinsListEl.querySelectorAll(".inspector-pin-card");
    cards.forEach(function (c, i) {
      c.classList.toggle("active", i === idx);
    });
    if (zoomToPin && modalState.guide && modalState.guide.pins && modalState.guide.pins[idx]) {
      var pin = modalState.guide.pins[idx];
      var rect = modalState.canvas.getBoundingClientRect();
      modalState.targetZoom = Math.max(modalState.targetZoom, 1.48);
      modalState.targetPanX = (0.5 - pin.x) * rect.width * 0.72;
      modalState.targetPanY = (0.5 - pin.y) * rect.height * 0.72;
    }
  }

  function captureContainerSnapshot(container) {
    var canvases = container.querySelectorAll("canvas");
    if (canvases.length === 0) return null;

    var off = document.createElement("canvas");
    if (canvases.length === 1) {
      var c0 = canvases[0];
      off.width = Math.max(640, c0.width || 640);
      off.height = Math.max(380, c0.height || 380);
      var octx = off.getContext("2d");
      octx.fillStyle = "#ffffff";
      octx.fillRect(0, 0, off.width, off.height);
      octx.drawImage(c0, 0, 0, off.width, off.height);
      return off;
    }

    // Dual-panel composite snapshot side-by-side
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
    return off;
  }

  function renderInspectorCanvas(now) {
    if (!modalState.dialog || !modalState.dialog.open) return;

    var canvas = modalState.canvas;
    var ctx = modalState.ctx;
    var rect = canvas.getBoundingClientRect();
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = Math.max(320, Math.round(rect.width));
    var h = Math.max(240, Math.round(rect.height));
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }

    modalState.zoom += (modalState.targetZoom - modalState.zoom) * 0.16;
    modalState.panX += (modalState.targetPanX - modalState.panX) * 0.16;
    modalState.panY += (modalState.targetPanY - modalState.panY) * 0.16;
    modalState.zoomLbl.textContent = Math.round(modalState.zoom * 100) + "%";

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.fillStyle = "#090d16";
    ctx.fillRect(0, 0, w, h);

    var snap = modalState.snapshot;
    modalState.pinScreenCoords = [];

    if (snap && snap.width > 0 && snap.height > 0) {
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
        var active = pins[modalState.activePin] || pins[0];
        var ax = drawX + active.x * drawW;
        var ay = drawY + active.y * drawH;

        // Soft spotlight overlay focusing viewer's eye onto the active annotation area
        var spotR = Math.max(75, Math.min(drawW, drawH) * 0.22);
        var grad = ctx.createRadialGradient(ax, ay, spotR * 0.35, ax, ay, Math.max(w, h));
        grad.addColorStop(0, "rgba(2, 6, 23, 0.0)");
        grad.addColorStop(0.26, "rgba(2, 6, 23, 0.18)");
        grad.addColorStop(1, "rgba(2, 6, 23, 0.42)");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);

        // Pulsing golden spotlight ring around active pin
        var pulse = 1 + 0.08 * Math.sin((now || 0) * 0.005);
        ctx.beginPath();
        ctx.arc(ax, ay, spotR * 0.52 * pulse, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(250, 204, 21, 0.85)";
        ctx.lineWidth = 2.4;
        ctx.stroke();

        // Draw all numbered callout pins (1..4)
        for (var i = 0; i < pins.length; i++) {
          var px = drawX + pins[i].x * drawW;
          var py = drawY + pins[i].y * drawH;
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
    modalState.animId = window.requestAnimationFrame(renderInspectorCanvas);
  }

  function openInspector(guide, sourceContainer) {
    ensureInspectorModal();
    modalState.guide = guide;
    modalState.activePin = 0;
    modalState.zoom = 1.0;
    modalState.targetZoom = 1.0;
    modalState.panX = 0;
    modalState.panY = 0;
    modalState.targetPanX = 0;
    modalState.targetPanY = 0;

    modalState.titleEl.textContent = guide.title;
    modalState.plainEl.textContent = guide.plain;
    modalState.tryEl.textContent = "Try it yourself: " + (guide.tryTip || "Close this guide and move the controls directly on the figure.");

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

    if (guide.imgSrc) {
      var img = new Image();
      img.onload = function () {
        var off = document.createElement("canvas");
        off.width = img.naturalWidth || 900;
        off.height = img.naturalHeight || 600;
        var octx = off.getContext("2d");
        octx.fillStyle = "#ffffff";
        octx.fillRect(0, 0, off.width, off.height);
        octx.drawImage(img, 0, 0);
        modalState.snapshot = off;
      };
      img.src = guide.imgSrc;
    } else if (sourceContainer) {
      modalState.snapshot = captureContainerSnapshot(sourceContainer);
    }

    if (typeof modalState.dialog.showModal === "function") {
      if (!modalState.dialog.open) modalState.dialog.showModal();
    } else {
      modalState.dialog.setAttribute("open", "open");
    }

    if (modalState.animId) window.cancelAnimationFrame(modalState.animId);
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

  /* ------------------------------------------------------------------------
     Create an (i) Button + Hover Glass Popover Widget
     ------------------------------------------------------------------------ */
  function buildInfoButtonWidget(guide, sourceContainer, onDark) {
    var wrap = el("span", "info-guide-wrap");
    var btn = el("button", "info-guide-btn" + (onDark ? " on-dark" : ""));
    btn.type = "button";
    btn.setAttribute("aria-label", "Explain figure: " + guide.title);
    btn.appendChild(el("span", "info-guide-icon", "i"));
    btn.appendChild(el("span", null, "Explain figure"));

    var hoverCard = el("span", "info-hover-card");
    hoverCard.setAttribute("role", "tooltip");
    hoverCard.appendChild(el("span", "info-hover-kicker", "Plain-English Quick Guide"));
    hoverCard.appendChild(el("span", "info-hover-title", guide.title));
    hoverCard.appendChild(el("span", "info-hover-summary", guide.hover));
    hoverCard.appendChild(el("span", "info-hover-cta", "Click (i) to zoom & see numbered annotations \u2192"));

    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      openInspector(guide, sourceContainer);
    });

    wrap.appendChild(btn);
    wrap.appendChild(hoverCard);
    return wrap;
  }

  function mountAllVisualGuides() {
    // 1. Mount onto every interactive figure / 3D stage marked with data-guide-id
    document.querySelectorAll("[data-guide-target]").forEach(function (slot) {
      if (slot.getAttribute("data-guide-mounted") === "1") return;
      var gid = slot.getAttribute("data-guide-target");
      var guide = GUIDES[gid];
      if (!guide) return;
      var container = slot.closest("figure, .spatial-3d-stage, .deep-dive-drawer") || document.body;
      var onDark = slot.getAttribute("data-guide-theme") === "dark";
      slot.appendChild(buildInfoButtonWidget(guide, container, onDark));
      slot.setAttribute("data-guide-mounted", "1");
    });

    // 2. Mount (i) Visual Guide onto every manuscript gallery card
    document.querySelectorAll(".gallery-card").forEach(function (card) {
      if (card.getAttribute("data-guide-mounted") === "1") return;
      var guide = buildGalleryGuide(card);
      var bar = el("div", "gallery-card-info-bar");
      bar.appendChild(el("span", "Readout-note", "Click card for full image"));
      bar.firstChild.className = "readout-note";
      bar.appendChild(buildInfoButtonWidget(guide, card, false));
      card.appendChild(bar);
      card.setAttribute("data-guide-mounted", "1");
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    // Run after main script populates gallery grids
    window.setTimeout(mountAllVisualGuides, 0);
  });
})();
