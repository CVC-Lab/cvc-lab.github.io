/* ==========================================================================
   QC PRISM: Universal (i) Hover Quick-Guide & Split-Screen Annotated Inspector
   Provides:
   1. Hover / Focus floating plain-English preview popover on every (i) button
   2. Click -> Full Split-Screen Annotated Visual Inspector:
      - Left: Interactive zoomable & pannable high-DPI figure canvas with
              glowing numbered callout pins (1..4) and animated spotlight ring
      - Right: Step-by-step plain-English walkthrough linked bidirectionally
               to the pins on the zoomed figure, plus Prev/Next stepping
   3. 100% Bespoke Figure-Specific Guides across all 64 visuals (zero generic
      boilerplate pins!).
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

  /* ------------------------------------------------------------------------
     1. Interactive Canvas & 3D Stage Guides (23 Bespoke Interactive Guides)
     ------------------------------------------------------------------------ */
  var GUIDES = {
    /* ==================== PAGE 1: QC PRISM SEARCH ==================== */
    "search-3d-stage": {
      title: "3D Mountain-Pass (Saddle) Reaction Landscape",
      hover: "Drag to rotate in 3D. Atoms hop between two deep blue valleys by crossing the glowing gold mountain pass (saddle) in the middle.",
      plain: "Think of an atom moving inside a battery or catalyst like a hiker crossing between two valleys separated by a mountain ridge. Atoms naturally hop across the lowest pass along the ridge, called a saddle point. Finding the lowest passes inside tens of thousands of candidate materials is like finding rare low passes in the dark.",
      tryTip: "Click 'Overlay shortcut drift' on the 3D stage to see how a fast approximate guess warps the barrier height, or switch to '3D Curved Tipping Sheet' and 'Spatial Stereo 3D'.",
      pins: [
        { x: 0.28, y: 0.62, title: "Deep Blue Resting Valleys", desc: "The stable atomic arrangements before and after an ion hops from one crystal pocket to the next." },
        { x: 0.50, y: 0.48, title: "Glowing Gold Saddle Pass", desc: "Uphill along the reaction path yet downhill from the steep side walls. Its height controls how fast ions move." },
        { x: 0.72, y: 0.30, title: "Steep Repulsive Side Ridges", desc: "When neighboring atoms crowd together, energy rises sharply (warm orange peaks), pushing multi-direction saddles higher." },
        { x: 0.56, y: 0.54, title: "Moving Ion & Shortcut Drift Mesh", desc: "The blue sphere traces an ion crossing the pass; toggling the overlay reveals how an unverified AI shortcut warps the true height." }
      ]
    },
    "search-3d-hopf3d": {
      title: "3D Curved Tipping Sheet & False-Alarm Decoys",
      hover: "Only candidates lying right on the thin curved gold sheet trigger firing; gray dots are ordinary settings, and toggling decoys floods the box with red false alarms.",
      plain: "In three control parameters, a rare tipping threshold forms a thin curved sheet winding through space rather than a round ball. Only the bright gold points on the sheet are real targets. When you toggle 'Add 5% false-alarm decoys', dozens of red decoy dots light up across the 3D box, visually showing how a slightly noisy shortcut drowns out rare gold hits.",
      tryTip: "Toggle 'Add 5% false-alarm decoys' on the 3D bar to watch red false alarms outnumber the rare gold hits on the curved sheet.",
      pins: [
        { x: 0.48, y: 0.46, title: "Thin Curved Gold Tipping Sheet", desc: "Marks the exact 3D control surface where quiet equilibrium gives way to rhythmic spiking." },
        { x: 0.32, y: 0.66, title: "Gray Ordinary Settings", desc: "Most of the 3D box is filled with ordinary non-target points far from the threshold." },
        { x: 0.68, y: 0.36, title: "Red False-Alarm Decoys (When Toggled)", desc: "Even a 5% false-alarm rate flags far more red decoys in the surrounding volume than real gold hits on the thin sheet." }
      ]
    },
    "search-hero": {
      title: "Why Random Screening Misses a Thin Tipping-Point Ribbon",
      hover: "Each dot is one neuron control setting. Blue settings stay quiet, coral settings spike, and only the thin gold curve sits right on the tipping point.",
      plain: "This map shows 2,000 possible control settings for a classic nerve-cell model. Almost the entire box is filled with ordinary quiet settings (blue) or ordinary firing settings (coral). If your goal is to catch the exact tipping point where firing begins, only the hair-thin gold ribbon qualifies (just 1 out of every 1,000 settings).",
      tryTip: "Move your cursor slowly across the gold curve on the main plot to watch the neuron's tipping distance drop to zero right as firing turns on.",
      pins: [
        { x: 0.26, y: 0.70, title: "Quiet Resting Zone (Blue Dots)", desc: "In this lower region, small electrical nudges fade back to rest. A yes/no test here only says 'not a hit'." },
        { x: 0.52, y: 0.47, title: "Rare Gold Tipping Ribbon (0.1%)", desc: "Only settings along this curved gold band sit right where firing begins. Because it curves thinly instead of forming a round bullseye, blind grids miss it." },
        { x: 0.72, y: 0.26, title: "Sustained Spiking Zone (Coral Dots)", desc: "Above the curve, the nerve cell fires a repeating train of electrical pulses on its own." },
        { x: 0.80, y: 0.84, title: "Live Cursor Check", desc: "Your browser evaluates the exact stability equation at your cursor and reports whether you landed inside the rare gold band." }
      ]
    },
    "search-lab1": {
      title: "How False Alarms Drown Out Quantum Search",
      hover: "Left: verified checks needed to find one rare hit. Right: how quickly false alarms dilute real hits, and how often a small sample misses rare targets.",
      plain: "Unknown-count quantum search (the Boyer-Brassard-Hoyer-Tapp, or BBHT, algorithm) speeds up discovery by boosting every candidate marked 'yes'. That works wonderfully when the yes/no test has zero false alarms. However, if a cheap shortcut mistakenly says 'yes' on 5% of ordinary points, those false alarms outnumber a 0.1% real target by 50 to 1, forcing thousands of wasted checks.",
      tryTip: "Click the '5% false alarms' button above the chart to watch the red curve jump above the gray random-guessing line.",
      pins: [
        { x: 0.24, y: 0.36, title: "Left Chart: Checks Needed to Find One Hit", desc: "Targets get rarer to the right. Gray is blind random guessing; blue is clean quantum search (growing much more gently); red shows quantum search slowed down by false alarms." },
        { x: 0.38, y: 0.62, title: "Diamonds: 875 Real Simulation Pools", desc: "Measured benchmark runs across seven dynamical systems fall right on top of the analytical curves." },
        { x: 0.74, y: 0.30, title: "Top-Right: Share of Flagged Items That Are Real", desc: "Once the false-alarm rate matches target rarity (ratio = 1), half of all amplified items are decoys; past ratio 10, random guessing beats noisy quantum search." },
        { x: 0.76, y: 0.76, title: "Bottom-Right: Small Test Samples Miss Rare Targets", desc: "Drawing 256 random test points to guess an unknown 0.1% cutoff sees zero real targets 77.4% of the time." }
      ]
    },
    "search-lab2": {
      title: "Testing a Fast Shortcut on 24 Samples Across 55,616 Materials & Quantum Chips",
      hover: "Left: 24 upfront checks pick the best search tool automatically (93.5% accuracy). Right: real battery energy barriers or live 156-qubit IBM quantum chip data.",
      plain: "When screening 55,616 chemical reaction pathways, we have a fast AI energy guesser and a slow exact quantum-chemistry check. Before spending our main budget, we test 24 random points. When the fast guesser lines up smoothly with reality (Tasks 1 & 2), we stay with fast classical surrogate search. When the shortcut breaks down on multi-direction passes or flat ridges (Tasks 3, 4 & 5), our rule switches automatically to exact-check search.",
      tryTip: "Click 'Multi-direction passes' or 'Flat energy ridges' to watch the dark-blue smart router switch strategies automatically and cut checks by 3x to 4x.",
      pins: [
        { x: 0.25, y: 0.32, title: "Left Chart: Average Verified Checks (Shorter = Better)", desc: "Includes all 24 upfront test checks inside the bar length. Our automatic router (dark blue) tracks the winning method on every material challenge." },
        { x: 0.34, y: 0.80, title: "Why Unverified Quantum Search Breaks", desc: "Feeding raw AI guesses straight into quantum search ('Noisy-proxy BBHT') stalls when flat ridges or multi-direction passes fool the shortcut." },
        { x: 0.75, y: 0.40, title: "Right Chart: Crowded Passes Have Higher Barriers", desc: "Bars show how many battery pathways have 1, 2, 3, or more downhill directions; the black line shows energy barriers climbing from 0.76 eV to 1.50 eV." },
        { x: 0.78, y: 0.76, title: "Toggleable Live 156-Qubit IBM Chip Data", desc: "Click 'IBM quantum chip runs' on the top-right toolbar to view real measurements from IBM Kingston and IBM Marrakesh." }
      ]
    },
    "search-lab3": {
      title: "Why Fewer Search Steps Do Not Yet Mean Faster Wall-Clock Seconds",
      hover: "Left: quantum runtime divided by classical CPU runtime (below 1 means quantum finishes sooner). Right: forward-and-backward scratchpad erasing.",
      plain: "Using 18 times fewer search steps only saves real clock time if each quantum step runs nearly as fast as a classical computer check. Because a reversible quantum circuit must step differential equations forward and then run backward to erase temporary scratch qubits cleanly, each quantum check today takes millions of times longer than a fast CPU check, pushing single-target break-even past 10^16 candidates.",
      tryTip: "Click 'Sequential table lookup' to see the red dashed curve bend upward and never catch up, or open the drawer to slide CPU cores from 1 to 144.",
      pins: [
        { x: 0.22, y: 0.50, title: "Left Chart: Clock-Time Ratio (Below 1 = Quantum Faster)", desc: "Every point above the horizontal dashed line at 1 means a classical CPU finishes sooner in real seconds." },
        { x: 0.36, y: 0.30, title: "Red Dashed Curve: Sequential Table Lookup", desc: "Scanning an unstructured list of N items inside every quantum step adds extra gates per item, so it grows slower than classical checking and never crosses 1." },
        { x: 0.74, y: 0.42, title: "Right Chart: Recursive Scratchpad Erasing (Bennett)", desc: "Recomputing and erasing 4-step blocks keeps qubit memory tiny (just 23 registers for 16,384 time steps instead of thousands)." },
        { x: 0.78, y: 0.78, title: "Practical Takeaway", desc: "Use equation-aware and pilot-routed classical search on today's finite tables, and target formula-evaluated spaces for future fault-tolerant quantum search." }
      ]
    },

    /* ==================== PAGE 2: QC PRISM ATLAS ==================== */
    "atlas-3d-stage": {
      title: "3D Tipping-Point Cliff & Gold Border Brackets",
      hover: "Drag to rotate in 3D. When resting behavior (blue plain) jumps abruptly to tall oscillations (teal plateau), a single smooth surface ripples across the cliff.",
      plain: "Across a sudden tipping point, oscillation height jumps like a vertical cliff from dead-flat rest (blue plain) up to large rhythmic pulses (teal plateau). Draping one smooth curve over that cliff forces the surface to bend and wobble on the flat ground below, predicting fake mini-spikes. Our gold border brackets pinch the cliff base so each side is modeled cleanly on its own.",
      tryTip: "Click 'Show smooth-curve wobble' to see the translucent red surface ripple across the cliff, or switch to '3D Forced Neuron Torus'.",
      pins: [
        { x: 0.30, y: 0.64, title: "Flat Resting Plain (Blue)", desc: "Settings here damp completely to rest (zero pulse height). Any predicted bump here is a false alarm caused by blurring across the cliff." },
        { x: 0.50, y: 0.50, title: "Pinched Gold Border Brackets", desc: "Each gold chord locks one confirmed resting point to one confirmed spiking point, cutting border uncertainty in half on every midpoint check." },
        { x: 0.68, y: 0.34, title: "Oscillating Plateau (Teal)", desc: "Across the tipping threshold, trajectories lock into tall repeating cycles." },
        { x: 0.52, y: 0.40, title: "Red Wobble Overlay (When Toggled)", desc: "Shows the Gibbs-like overshoot and ringing produced when one global Gaussian process tries to bridge a sharp jump." }
      ]
    },
    "atlas-3d-torus": {
      title: "3D Forced Neuron Phase Torus (Locked Rhythm vs. Chaos)",
      hover: "Under periodic driving, voltage, recovery, and drive phase wind around a 3D donut (torus): either closing cleanly into a 3-beat loop or tangling chaotically.",
      plain: "When a nerve cell is driven by a repeating external wave, its state lives on a 3D donut (the 2D neuron phase plane wrapped around the circular drive clock). In a stable Arnold tongue, the teal trajectory winds around the donut and closes cleanly after 3 beats; inside a narrow chaotic pocket, toggling the button reveals an irregular coral orbit that never repeats.",
      tryTip: "Click 'Switch to chaotic winding' on the 3D bar to flip between a clean 3:1 phase-locked loop (teal) and sensitive chaos (coral).",
      pins: [
        { x: 0.50, y: 0.28, title: "Translucent 3D Phase-Clock Donut (Torus)", desc: "Combines the neuron's voltage and recovery state with the repeating phase angle of the external drive." },
        { x: 0.32, y: 0.54, title: "Closed Teal Winding Loop (Period-3 Lock)", desc: "Wraps around the torus and meets its own tail smoothly, representing a corroborated multi-beat rhythm." },
        { x: 0.68, y: 0.56, title: "Coral Chaotic Orbit (When Toggled)", desc: "Sensitive trajectories braid irregularly without closing, requiring multi-horizon checks so transient swirls are not misread." }
      ]
    },
    "atlas-hero": {
      title: "Live Chemical Reaction Map & Slow-Settling Border Zone",
      hover: "Left: control map (a, b) of the Brusselator chemical clock. Right: live reactant spiral or closed pulse loop solved in your browser as you move.",
      plain: "Move your cursor anywhere on the left map to set two chemical feed rates (a and b), and watch the reaction unfold live on the right. Below the dashed parabola b = 1 + a^2, concentrations spiral inward to a steady balance. Above it, they pulse forever in a chemical clock. Right near the curve, inward decay slows to a crawl, fooling short simulations unless double-checked over a longer time window.",
      tryTip: "Hover just below the dashed parabola vs. far below it to see how dramatically the inward spiral slows down near the tipping border.",
      pins: [
        { x: 0.24, y: 0.72, title: "Left Map: Steady Balance Region", desc: "Below b = 1 + a^2, chemical concentrations damp down to a quiet equilibrium." },
        { x: 0.32, y: 0.42, title: "Tipping Curve & Slow-Settling Strip", desc: "Near the curve, relaxation time stretches out. Our mapper flags undecided slow points honestly in gray instead of guessing from a brief run." },
        { x: 0.74, y: 0.48, title: "Right Panel: Live Reactant Orbit", desc: "Your browser integrates the real differential equations on the fly via 4th-order Runge-Kutta." },
        { x: 0.78, y: 0.84, title: "4x Longer Double-Check Rule", desc: "A regime label is accepted as corroborated only when a standard run and a 4x longer shifted-start run agree." }
      ]
    },
    "atlas-lab1": {
      title: "Why Splitting Boxes Forgets Borders Without a Separate Border Notebook",
      hover: "Click anywhere on the left map to run the differential equations live, step simulations from 16 to 1,024, and flip the Border Notebook switch ON and OFF.",
      plain: "Suppose a map box holds one resting point and one spiking point, proving a border crosses inside. To zoom in, a box tree slices that box in half: the resting point lands in the left child and the spiking point lands in the right child. Now each child box holds only one label, so both look completely uniform and the box tree forgets where the border was! Storing confirmed opposite pairs in a separate border notebook (our Witness Ledger) keeps every border bracket alive.",
      tryTip: "Click the green 'Border Notebook' button to turn it OFF at 256 runs: watch all the pinched gold border brackets vanish when boxes split!",
      pins: [
        { x: 0.25, y: 0.48, title: "Left: Adaptive Box Tree + Saved Gold Brackets", desc: "Rectangles divide broad interiors while gold chords store confirmed opposite-side pairs outside the box hierarchy." },
        { x: 0.36, y: 0.34, title: "Pinched Gold Border Chords (Width 2^-k)", desc: "Each resolved midpoint check cuts bracket width in half without ever being broken by box subdivisions." },
        { x: 0.75, y: 0.36, title: "Top-Right: Live Phase-Space Orbit", desc: "Displays the state-space trajectory at whichever parameter point you click or hover." },
        { x: 0.75, y: 0.78, title: "Bottom-Right: Time Signal", desc: "Shows flat rest, 1:1 spiking, multi-beat Arnold-tongue rhythms, or chaos over time." }
      ]
    },
    "atlas-lab2": {
      title: "Stopping Smooth Curves From Inventing Fake Spikes in Quiet Zones",
      hover: "Left: pulse height across a sudden jump. Right: predicted pulse waveform at your slider position (red dashed = fake global bump; teal = clean split branch).",
      plain: "When a silent nerve cell suddenly jumps into tall spikes across a threshold, fitting one smooth Gaussian-process curve across all points forces the curve to bend and overshoot near the cliff, inventing a fake mini-spike inside the quiet resting zone! Pinching the jump inside a tiny amber bracket [s-, s+] lets us fit one smooth curve strictly to quiet points and a separate phase-aligned smooth curve strictly to spiking points.",
      tryTip: "Compare 'Quiet side near jump' (watch the red dashed curve invent a fake bump while teal stays flat!), 'Inside border bracket' (honest abstention), and 'Spiking side'.",
      pins: [
        { x: 0.22, y: 0.72, title: "Left Chart: Red Global Wobble vs. Flat Teal Branch", desc: "Just left of the amber jump band, the red dashed global curve bends and rings, whereas our teal split-branch curve stays flat on top of the true black curve." },
        { x: 0.39, y: 0.48, title: "Amber Border Bracket [s-, s+]", desc: "Inside this narrow unbisected gap (width 2^-k), we abstain honestly rather than blending silence and tall spikes into an unphysical hybrid wave." },
        { x: 0.74, y: 0.30, title: "Top-Right: True Signal vs. Fake Ghost Bump", desc: "Shows the exact waveform (black), global smooth curve (red dashed), and our split-branch prediction (teal) at your current slider position." },
        { x: 0.76, y: 0.78, title: "Bottom-Right: 2.44x Lower 2D Near-Border Error", desc: "Across 96 two-dimensional runs near curved boundaries, split-branch Gaussian processes cut prediction error more than in half (0.079 vs. 0.192)." }
      ]
    },
    "atlas-lab3": {
      title: "Ten Mapping Strategies Compared Head-to-Head Across 800 Runs",
      hover: "Left: ranked bars with 95% confidence intervals across 800 runs. Right: two-goal tradeoff curve between broad interior accuracy and sharp border tracking.",
      plain: "Under a tight 256-run simulation budget, interior specialists (like Jump-GP and BALPI) score highest on average interior pixels, yet all nine baseline methods drop to zero saved border brackets once mixed boxes split. Budgeted Evidence Atlas is the only strategy that keeps pinched border brackets alive (3.19 overall), cutting bracket width nearly in half and more than doubling border recall.",
      tryTip: "Click across 'Saved border brackets', 'Bracket width', 'Border recall', and 'Interior accuracy' to see how interior and border goals trade off.",
      pins: [
        { x: 0.26, y: 0.24, title: "Left Chart: Ten Methods With 95% Confidence Bars", desc: "Summarizes 800 matched runs across five 2D oscillators at 256 simulations per run." },
        { x: 0.26, y: 0.58, title: "Nine Baselines Drop to 0.00 Saved Brackets", desc: "Without a separate border notebook outside the spatial partition, box splitting separates opposite-regime endpoints." },
        { x: 0.78, y: 0.30, title: "Right Chart: Two-Goal Pareto Tradeoff", desc: "Up and right is better on both axes; the dashed curve links non-dominated methods." },
        { x: 0.84, y: 0.38, title: "Gold Star: Budgeted Evidence Atlas (Ours)", desc: "More than doubles border recall (0.177 vs. 0.080) with the fewest undecided slow runs (97.5)." }
      ]
    },

    /* ==================== PAGE 3: QC PRISM FRONTIER ==================== */
    "frontier-3d-stage": {
      title: "3D Twin Boundary Walls & Direction-Aware Crossing Arrows",
      hover: "Drag to rotate in 3D. Tracking which way each boundary wall faces (teal & violet arrows) prevents nearby sheets from sticking together.",
      plain: "In three control parameters, transition boundaries form curved 3D walls. When two walls run side by side across a narrow corridor, connecting nearby dots blindly weaves hundreds of false red bridges across the gap. Because every Frontier crossing records which side is negative and which side is positive (teal outward arrows vs. violet inward arrows), opposing walls refuse to merge.",
      tryTip: "Click 'Show blind cross-gap bridges' to see the red proximity errors appear, or switch to '3D Quantum Chern Planes' and 'Spatial Stereo 3D'.",
      pins: [
        { x: 0.34, y: 0.46, title: "Two Separate 3D Boundary Walls", desc: "Concentric transition surfaces separated by a narrow gap, common around thin bistable wedges." },
        { x: 0.66, y: 0.44, title: "Teal & Violet Signed Direction Arrows", desc: "Point consistently from one regime into the other, keeping opposite-facing walls cleanly separated." },
        { x: 0.50, y: 0.52, title: "Red Cross-Gap Bridges (When Toggled)", desc: "Distance-only linking joins points across the corridor whenever gap width is smaller than along-wall spacing." }
      ]
    },
    "frontier-3d-chern": {
      title: "3D Intersecting Quantum Topological Planes & Berry Loop",
      hover: "Four diagonal planes in 3D parameter space separate quantum insulator phases with different topological winding numbers (Chern numbers +1, -1, and 0).",
      plain: "In the three-parameter Qi-Wu-Zhang topological insulator, the quantum energy gap pinches to zero along four intersecting planes in 3D. Crossing any plane flips the material's integer topological winding number. Teal dots show crossings localized by Frontier, and toggling the gold square reveals a closed Berry phase loop encircling a gapless plane.",
      tryTip: "Toggle 'Show gold Berry phase loop' on the 3D bar and drag to inspect how the four topological planes intersect in 3D.",
      pins: [
        { x: 0.38, y: 0.42, title: "Four Intersecting 3D Gap-Closing Planes", desc: "Divide the 3D control cube into topological chambers carrying Chern numbers +1, -1, and 0." },
        { x: 0.62, y: 0.54, title: "Teal Crossings Pinpointed by Frontier", desc: "Bisected onto the planes with 2.7x sharper accuracy than static point-cloud continuation." },
        { x: 0.50, y: 0.34, title: "Gold Berry Phase Plaquette Loop (When Toggled)", desc: "Measures geometric phase around a closed 4-corner loop to certify topological charge on IBM Heron hardware." }
      ]
    },
    "frontier-hero": {
      title: "Where Two Tipping Curves Pinch Into a Razor-Thin Bistable Wedge",
      hover: "Left: control map (b, alpha) where two transition curves meet smoothly. Right: live state orbits showing rest, bistable coexistence, or global pulsing.",
      plain: "Move your cursor across the left control map to switch the oscillator on the right among three worlds: everything decaying to a quiet dot, everything pulsing on one outer loop, or a narrow wedge in between where BOTH behaviors coexist depending on how the system starts. Because the two curves meet tangentially, the gap between them shrinks quadratically (b^2 / 4).",
      tryTip: "Hover inside the narrow middle wedge between the two curves on the left to watch an inner decaying zone and an outer pulsing loop coexist!",
      pins: [
        { x: 0.24, y: 0.48, title: "Two Transition Curves Meeting Smoothly", desc: "The vertical Hopf line and curved cycle-fold parabola meet at (0, 0), creating an ultra-narrow wedge." },
        { x: 0.34, y: 0.36, title: "Narrow Bistable Coexistence Sliver", desc: "Inside this corridor, adjacent borders face opposite ways, causing unoriented methods to bridge falsely across." },
        { x: 0.74, y: 0.46, title: "Right Panel: Live State-Space Orbits", desc: "Shows stable cycles (solid) and basin-dividing separatrices (dashed) updating instantaneously with your cursor." },
        { x: 0.78, y: 0.82, title: "Honest Open Fronts at the Tip", desc: "Where the wedge narrows below remaining budget resolution, Frontier marks an open front instead of guessing." }
      ]
    },
    "frontier-trilogy": {
      title: "How Search, Atlas, and Frontier Build on One Another",
      hover: "Click I. Search, II. Atlas, III. Frontier, or Show all three to compare what each paper produces on the exact same three-loop landscape.",
      plain: "Our three studies answer three progressively richer questions on the same hidden landscape. Part I (Search) finds one verified point inside a rare region. Part II (Atlas) divides space into boxes and saves individual border brackets. Part III (Frontier) connects those brackets into smooth, direction-aware boundary curves, finds tiny separate islands, and marks unfinished gaps honestly in red.",
      tryTip: "Click 'Step through stages' to watch one single point grow into boxes-and-brackets and finally into connected boundary loops.",
      pins: [
        { x: 0.22, y: 0.50, title: "Large Outer Boundary Loop", desc: "Search stops at a single point; Atlas brackets segments; Frontier traces the connected curve around the map." },
        { x: 0.54, y: 0.48, title: "Closely Nested Inner Wall", desc: "Tests whether a method keeps two opposing walls distinct rather than gluing them across the narrow gap." },
        { x: 0.80, y: 0.34, title: "Tiny Separate Island (<1% Area)", desc: "Missed by single-seed continuation unless paired with periodic global exploration segments." },
        { x: 0.64, y: 0.74, title: "Red Dotted Open Front", desc: "Flags an unfinished arc honestly so scientists know exactly where more samples are needed." }
      ]
    },
    "frontier-spaces": {
      title: "Control Settings We Choose (Left) vs. Live Physical Behavior (Right)",
      hover: "Switch among a driven neuron, a bistable oscillator, and a pattern-forming chemical dish. Click any point on the left to watch it evolve live on the right.",
      plain: "Transition boundaries live on the control-knob map (left), yet nature never shows us those curves directly. We only uncover them by choosing settings on the left and watching how the physical system behaves on the right: locking into neural spike rhythms, splitting particles between two attractors, or growing spots and labyrinth stripes across a dish.",
      tryTip: "Click 'Pattern-forming chemical dish' and try the preset pills to watch a 2D reaction-diffusion dish spontaneously grow dividing spots or stripes!",
      pins: [
        { x: 0.26, y: 0.48, title: "Left: Parameter Map (Control Knobs)", desc: "Each location is one choice of drive strength and frequency, nonlinearity, or chemical feed and kill rates." },
        { x: 0.35, y: 0.62, title: "Teal Crossings Traced by Frontier", desc: "Bisected border points separating distinct dynamical behaviors." },
        { x: 0.74, y: 0.45, title: "Right: Live Physical Simulation", desc: "Runs the actual differential or partial differential equations live in your browser." },
        { x: 0.82, y: 0.86, title: "Nudge Starting State Button", desc: "Perturbs initial conditions so you can test whether trajectories return to the same behavior or flip to a second coexisting one." }
      ]
    },
    "frontier-compare": {
      title: "Side-by-Side: Earlier Methods vs. QC PRISM Frontier at Equal Budget",
      hover: "Left: earlier method (red segments = false cross-gap bridges). Right: QC PRISM Frontier on the exact same benchmark and query budget.",
      plain: "On the left, earlier black-box methods collect boundary dots without tracking which direction the regime switch faces; connecting nearby dots weaves hundreds of false red bridges across narrow corridors (548 wrong links on the thin ring!), while single-seed continuation misses separate islands. On the right, Frontier links only same-direction crossings and checks global segments, achieving zero false bridges and 100% island discovery.",
      tryTip: "Click 'Tiny island 0.035' or 'Chemical patterns' and step through each baseline method on the top-right bar.",
      pins: [
        { x: 0.25, y: 0.46, title: "Left: Selected Baseline Reconstruction", desc: "Red segments mark false connections that jump across a narrow gap between two separate boundary walls." },
        { x: 0.75, y: 0.46, title: "Right: Frontier's Direction-Aware Curves", desc: "Opposing crossing arrows refuse to merge, keeping inner and outer walls cleanly separated." },
        { x: 0.25, y: 0.88, title: "Matched Quantitative Scorecards", desc: "Compares boundary geometric error, fraction of border covered, islands found, and false bridges." },
        { x: 0.75, y: 0.88, title: "Plain-English Explanation Cards Below", desc: "Read the two summary boxes directly below the plots for why the baseline struggles and how Frontier fixes it." }
      ]
    },
    "frontier-replay": {
      title: "Step-by-Step Replay of 512 Queries & Built-In Edge Safeguards",
      hover: "Left: scrub or play all 512 queries in exact order. Right: correlated Gaussian-process sign-flip formula and hidden middle-regime chord splitting.",
      plain: "Watch Frontier build two closely spaced boundary walls one query at a time. Early global segments catch both walls; tangent predictor-corrector steps trace swiftly along each curve; and two built-in safeguards on the right prevent mistakes: an exact correlated sign-flip score prioritizes genuinely uncertain brackets, and whenever a midpoint reveals a third unexpected regime C between A and B, the chord splits cleanly into two sub-brackets (A-C and C-B) instead of throwing evidence away.",
      tryTip: "Click 'Play step-by-step' or toggle 'Overlay GP-Straddle errors' on the left, and switch to 'Hidden middle regime' on the right!",
      pins: [
        { x: 0.28, y: 0.48, title: "Left: Recorded 512-Query Construction", desc: "Teal and violet walls grow simultaneously with zero cross-gap links as the budget slider advances from 32 to 512." },
        { x: 0.76, y: 0.36, title: "Right Mode 1: Correlated Sign-Flip Formula", desc: "Accounts for spatial correlation rho between nearby endpoints via Sheppard's arc-cosine law rather than assuming independent points." },
        { x: 0.76, y: 0.72, title: "Right Mode 2: Hidden Middle-Regime Splitting", desc: "If testing the midpoint between regime A and regime B uncovers a thin pocket of regime C, both sub-brackets are saved and refined." }
      ]
    },
    "frontier-highd": {
      title: "Uncovering a 2D Boundary Hidden Inside 10, 32, or 50 Control Knobs",
      hover: "Left: 3D view of a boundary tilted across many axes (orange arrows = steepest local change). Right: geometric error across 10, 32, and 50 knobs.",
      plain: "Testing a grid across 50 control knobs would take more simulations than atoms on Earth. Fortunately, physical transitions usually depend on two or three combined directions. Frontier measures local slopes at a small pilot sample to find those active directions automatically, rotating the 50-knob box so the hidden 2D boundary faces us squarely (20x sharper than unprojected sampling at 10 knobs).",
      tryTip: "Click 'Scramble 3D rotation' to tilt the sheet across axes, then click 'Align to active directions' to snap the hidden boundary cleanly into view!",
      pins: [
        { x: 0.26, y: 0.50, title: "Left: Tilted Sheet & Orange Slope Arrows", desc: "Even when rotated across dozens of coordinates, local change arrows span the hidden 2D active plane." },
        { x: 0.74, y: 0.36, title: "Right: Error Across 10, 32, and 50 Knobs", desc: "Lower is sharper; shows how accuracy responds as we add perpendicular curved wiggles." },
        { x: 0.72, y: 0.72, title: "Smooth, Honest Degradation Under Wiggles", desc: "When perpendicular wiggles grow large toward the right, error rises gradually rather than collapsing silently." }
      ]
    },
    "frontier-bloch": {
      title: "Quantum Bloch Sphere: Smart Measurement Angles vs. Near-Miss Speed Bumps",
      hover: "Left: 3D quantum state arrow on the Bloch sphere. Right: true energy gap (top) stacked above the state-rotation speed bump (bottom).",
      plain: "Measuring an East-vs-West quantum state along the North-South Z axis gives a blind 50/50 coin flip on both sides! Quantum Frontier rotates its measurement angle automatically to maximize distinguishing power (100% vs. 41.7% sign accuracy). Meanwhile, when two energy levels veer close without touching (an avoided crossing), the quantum state rotates fast and creates a tall 'speed bump' (metric peak) even though the energy gap stays open; we use that bump only to take smaller steps, never to claim a fake transition.",
      tryTip: "Click 'Fixed North-South (Z)' to see a blind measurement angle, then click 'True crossing (Delta = 0)' to watch the energy gap actually close!",
      pins: [
        { x: 0.25, y: 0.48, title: "Left: Ground-State Arrow on the 3D Bloch Sphere", desc: "Drag to rotate; shows how the quantum state swings across the equator as detuning sweeps through zero." },
        { x: 0.74, y: 0.28, title: "Top-Right: Quantum Energy Gap", desc: "A genuine quantum phase crossing occurs only when this gap closes to zero." },
        { x: 0.74, y: 0.68, title: "Bottom-Right: State-Rotation Speed Bump (Metric)", desc: "Peaks sharply even at open avoided crossings; teal ticks show smaller steps automatically taken across the peak." }
      ]
    },
    "frontier-heron": {
      title: "3D Topological Insulator Planes & Real 156-Qubit IBM Heron Chip Runs",
      hover: "Left: four intersecting 3D topological phase planes (431 crossings). Right: real measurements from 150 circuits on IBM Kingston and IBM Fez.",
      plain: "On the left, the 3D Qi-Wu-Zhang quantum insulator flips its topological winding number across four diagonal planes; Frontier pinpoints 431 crossings 2.7x more accurately than static point clouds and certifies all 9/9 topological zones. On the right, flip through four real hardware experiments (150 circuits, 243,712 total shots) executed on 156-qubit IBM Kingston and IBM Fez quantum processors.",
      tryTip: "Switch between 'ibm_kingston' and 'ibm_fez' and click 'Cluster-Ising', 'Berry loops', 'Amplitude est.', and 'Grover search' on the top right.",
      pins: [
        { x: 0.25, y: 0.48, title: "Left: Four Intersecting 3D Gap-Closing Planes", desc: "Drag to rotate in 3D or move the slice slider t_y to inspect crossings across topological chambers." },
        { x: 0.74, y: 0.26, title: "Top-Right: Contiguous Physical Qubit Chain", desc: "Shows the exact zero-SWAP superconducting qubit chain used on the 156-qubit IBM Heron chip." },
        { x: 0.74, y: 0.66, title: "Bottom-Right: Mitigated Quantum Chip Measurements", desc: "Compares measured hardware signals against exact theory across stabilizers, Berry loops (4/4 per chip), IQAE, and Grover search." }
      ]
    },
    "frontier-measure": {
      title: "Comparing Five Quantum Measurement Rules Under Matched Shot Budgets",
      hover: "Compares sign accuracy (higher = better) and observable error (lower = better) across 128, 512, and 2,048 quantum measurement shots.",
      plain: "Quantum processor shots are precious. Measuring only along a fixed Z axis misses sideways phase order completely (41.7% sign accuracy on the 6-qubit Cluster-Ising chain), while random Pauli shadows spread shots thinly across unneeded axes. Picking the stabilizing observable with maximum Fisher distinguishing power along the bracket reaches 100% sign accuracy by 512 shots.",
      tryTip: "Step shot budgets from 128 to 512 to 2048 and toggle between the '6-qubit Cluster-Ising chain' and 'Two-level avoided crossing'.",
      pins: [
        { x: 0.26, y: 0.52, title: "Left Bars: Phase-Sign Accuracy (Higher = Better)", desc: "Normal-projected Fisher selection hits 100% accuracy while fixed-Z stays stuck near coin-flip chance on sideways order." },
        { x: 0.74, y: 0.52, title: "Right Bars: Observable Estimation Error (Lower = Better)", desc: "Shows how quickly readout noise shrinks as shot budgets climb from 128 to 2,048 shots." },
        { x: 0.50, y: 0.22, title: "Matched Held-Out Quantum Settings", desc: "Evaluated identically across 12 held-out parameter points on each quantum model." }
      ]
    },
    "frontier-topology": {
      title: "Counting Islands & Closed Loops Without False Cross-Gap Fusions",
      hover: "Left: growing connection triangles at radius r. Right: loop lifespan barcode (long bars matching gray bars = exact topological loop recovery).",
      plain: "To count closed loops from boundary dots, standard topological tools grow discs of radius r around every dot and connect overlapping discs, immediately fusing opposite walls across a narrow gap! By allowing discs to link ONLY when their crossing arrows point the same way, Frontier recovers the exact loop count (2 pieces, 2 closed loops) across all 96 narrow-gap tests while trimming 90.5% of redundant triangles with zero change to the barcode.",
      tryTip: "Switch from 'Direction-aware Frontier' to 'Standard distance-only balls' and drag radius r slightly right: watch red cross-gap bridges ruin the loop count!",
      pins: [
        { x: 0.25, y: 0.48, title: "Left: Simplicial Triangles at Scale r", desc: "Teal links join same-direction crossings cleanly; red links show false cross-gap fusions under distance-only balls." },
        { x: 0.74, y: 0.36, title: "Right: Persistence Barcode (Loop Lifespans)", desc: "Each bar spans the radius range over which a closed loop survives; matching the gray reference bars means exact topology recovery." },
        { x: 0.74, y: 0.78, title: "90.5% Lossless Graph Simplification & Zigzag Pruning", desc: "Collapses redundant triangles without altering any bar, and prunes temporary Lorenz chaos loops on longer runs." }
      ]
    },
    "frontier-hybrid": {
      title: "Coordinating Fast Classical Probes & High-Precision Checks Under One Budget",
      hover: "Compares our cost-aware multifidelity scheduler against fixed policies across 640 runs and four physical benchmark families.",
      plain: "When cheap coarse simulations and expensive high-accuracy checks or quantum circuits are both available, our multifidelity controller scores every candidate action by expected uncertainty reduction per unit cost. Fitted on three physical families, its scheduling rule transfers directly to an unseen fourth family without retraining.",
      tryTip: "Switch between 'Accuracy & islands found' and 'Total compute time', and click across the four physical benchmark families.",
      pins: [
        { x: 0.26, y: 0.52, title: "Combined Geometric Error (Lower = Better)", desc: "Measures boundary positioning sharpness together with penalties for any missed disconnected loops." },
        { x: 0.50, y: 0.28, title: "Teal Cost-Aware Multifidelity Bar", desc: "Spends cheap probes broadly and reserves expensive checks strictly for narrow uncertain brackets." },
        { x: 0.76, y: 0.52, title: "Whole-Island Discovery (Higher = Better)", desc: "Finds rare disconnected components that space-filling Sobol grids miss at small budgets." }
      ]
    },
    "frontier-breakeven": {
      title: "When Coherent Quantum Edge Search Beats Classical Screening (144 Regimes)",
      hover: "Left: expected cost to catch a rare border edge across 144 operating regimes. Right: real 4-qubit Grover crossing-edge boost on IBM Kingston and IBM Fez.",
      plain: "When initial candidate edges rarely cross a tiny hidden island, coherent quantum edge search amplifies marked edges in proportion to the square root of rarity, provided circuit setup overhead and per-step hardware noise stay modest. Slide rarity, setup cost, gate noise, and step cost ratio across 144 modeled settings on the left, paired with our real 4-qubit IBM Heron hardware measurements on the right.",
      tryTip: "Slide 'Step cost ratio' and 'Noise per step' to watch the crossover where classical screening becomes cheaper than coherent quantum search.",
      pins: [
        { x: 0.25, y: 0.50, title: "Left: Expected Discovery Cost Comparison", desc: "Compares classical edge-by-edge screening against noise-aware coherent quantum search at your chosen operating parameters." },
        { x: 0.74, y: 0.44, title: "Right: Real 4-Qubit IBM Heron Grover Boost", desc: "One Grover step lifts marked-edge probability 2.47x on IBM Kingston and 2.04x on IBM Fez before deeper gate noise damps step 2." },
        { x: 0.74, y: 0.80, title: "Honest Hardware Cost Accounting", desc: "Demonstrates why our scheduler triggers quantum edge search selectively rather than assuming unconditional speedup." }
      ]
    }
  };

  /* ------------------------------------------------------------------------
     2. Bespoke Panel-Accurate Guides for All 41 Manuscript Gallery Figures
     Every coordinate verified directly against the rendered PNG panels!
     ------------------------------------------------------------------------ */
  var GALLERY_GUIDES = {
    /* ---------- SEARCH MANUSCRIPT FIGURES (10) ---------- */
    "qcprism_workflow_progression.png": {
      plain: "Shows how our three-paper research program connects on the same nerve-cell model. The top row compares finding one rare point (Panel A: Search), dividing the map into boxes and saved border pairs (Panel B: Atlas), and linking borders into oriented curves (Panel C: Frontier). The bottom row (Panels D-F) shows the matching voltage loops and why blending across a tipping border mixes incompatible behaviors.",
      pins: [
        { x: 0.18, y: 0.26, title: "Panel A: Stage 1 (Search)", desc: "Screens a finite candidate list to verify one first target hit inside the rare curved tipping band." },
        { x: 0.50, y: 0.26, title: "Panel B: Stage 2 (Atlas)", desc: "Subdivides parameter space into resting, spiking, and gray undecided boxes while keeping opposite-side witness pairs." },
        { x: 0.82, y: 0.26, title: "Panel C: Stage 3 (Frontier)", desc: "Continues and links local brackets into oriented boundary curves while marking unfinished gaps openly." },
        { x: 0.50, y: 0.75, title: "Panels D-F: Linked Neuron Waveforms", desc: "Contrasts damped resting spirals against large limit-cycle spikes on opposite ends of a transition bracket." }
      ]
    },
    "qcphast_teaser_regime_map.png": {
      plain: "Summarizes when quantum search leads and when classical structure takes over. Panel A steps from clean yes/no access (15.16x quantum query lead at 0.1% rarity) down to smooth distance hints (2.24x) and 5% label noise (0.29x, where classical wins). Panel B shows how target geometry alone swings performance, and Panel C shows direct equation solvers finishing four analytic systems in ~1 check.",
      pins: [
        { x: 0.24, y: 0.27, title: "Panel A: Access & Noise Ladder", desc: "Points right of the dashed line favor quantum search in verified queries; 5% false-alarm noise flips the advantage left to classical." },
        { x: 0.74, y: 0.27, title: "Panel B: Target Shape Matters", desc: "At identical 0.1% rarity, fragmented checkerboards (5.28x) and curved sheets (4.13x) favor quantum search while smooth balls favor classical surrogates (0.78x)." },
        { x: 0.50, y: 0.75, title: "Panel C: Equation-Aware Classical Solvers", desc: "When differential equations and derivatives are open to inspect, root-finding solves four benchmark systems in 1.00 to 1.29 checks." }
      ]
    },
    "pre_search_mechanism_interactome.png": {
      plain: "Traces the full eight-box loop of QC PRISM Search from top to bottom: physical control settings drive hidden trajectories (Row I), classical simulations or multi-angle 6-qubit measurements get verified by an exact check (Row II), and a 24-sample upfront pilot automatically picks between classical surrogate search and coherent quantum amplification (Row III).",
      pins: [
        { x: 0.50, y: 0.18, title: "Row I (Boxes 1-3): Controls & Hidden Dynamics", desc: "Candidate control settings drive differential equations or atomic energy surfaces toward resting valleys, cycles, or reaction passes." },
        { x: 0.55, y: 0.49, title: "Row II (Boxes 4-5): Measurements & Exact Verifier", desc: "Fast proxy scores or 3-basis Pauli quantum readouts propose candidates, but every claimed hit must pass the exact verifier." },
        { x: 0.34, y: 0.80, title: "Box 6: 24-Sample Upfront Pilot Check", desc: "Tests rank alignment, smoothness, and false-alarm purity on 24 draws before choosing the search engine." },
        { x: 0.74, y: 0.80, title: "Boxes 7-8: Routed Search & Reaction Topology", desc: "Routes smoothly aligned tasks to classical surrogates and rough/unaligned tasks to exact-verifier quantum search." }
      ]
    },
    "noise_phase_diagram.png": {
      plain: "Maps the ratio of classical checks to quantum checks across target rarity (vertical axis) and shortcut error rate (horizontal axis). False alarms in Panels A and C create a sharp purple boundary near error-to-rarity = 10 where decoy amplification makes noisy quantum search slower than random guessing, whereas missed hits alone (Panel B) add zero decoys and preserve the quantum query lead.",
      pins: [
        { x: 0.26, y: 0.27, title: "Panel A: False-Alarm Noise Cliff", desc: "Bright yellow/green cells (bottom-left) show up to 9.1x quantum lead; dark purple cells (right of dashed line) show false alarms overwhelming rare hits." },
        { x: 0.74, y: 0.27, title: "Panel B: Missed Hits Alone Are Benign", desc: "Overlooking up to 5% of true hits slightly shrinks the target pool without introducing false decoys, keeping ratios at 8.2x to 9.2x." },
        { x: 0.26, y: 0.73, title: "Panel C: Combined Two-Way Label Noise", desc: "Follows the same eta/p = 10 parity boundary governed by false alarms." },
        { x: 0.74, y: 0.73, title: "Practical Purity Rule", desc: "Explains why binary quantum amplification should be gated off whenever shortcut false-alarm rates approach target rarity." }
      ]
    },
    "qcphast_access_survival.png": {
      plain: "Follows 5,600 search trials as the check budget grows from 0 to 384. Unknown-count quantum search (solid blue curve) climbs steeply past 90% discovery by check 86 and solves 100% of pools, whereas classical surrogate heuristics (orange, purple, and red curves) jump early on easy smooth pools but stall between 79% and 87% on fragmented or curved targets.",
      pins: [
        { x: 0.26, y: 0.26, title: "Steep Blue Curve: Unknown-Count Quantum Search", desc: "Crosses the 90% discovery threshold by 86 verified checks and reaches 100% completion across all geometries." },
        { x: 0.66, y: 0.30, title: "Classical Surrogates Plateau at 79%-87%", desc: "Cross-Entropy, Subset Simulation, and Gaussian-process rules get stuck when targets split into disconnected pockets or deceptive landscapes." },
        { x: 0.56, y: 0.66, title: "Gray Diagonal: Blind Random Guessing", desc: "Reaches only 32% discovery by the 384-check budget cap." }
      ]
    },
    "qcphast_geometry_success.png": {
      plain: "Holds target rarity fixed at 0.1% while changing only the shape of the hidden target region across 2, 8, and 32 control dimensions. On a single smooth round ball (far left), classical surrogates ride smooth distance hints to 100% success. On thin curved sheets and fragmented checkerboards (right), distance hints turn deceptive in 8D and 32D while quantum search solves 100% regardless of shape.",
      pins: [
        { x: 0.50, y: 0.19, title: "Panel A: 2D Control Space", desc: "In two dimensions, local surrogates still solve most shapes except the most fragmented checkerboard." },
        { x: 0.50, y: 0.50, title: "Panel B: 8D Control Space", desc: "Checkerboard classical solve rates drop to 33%-38% (pink warning zone) while quantum search stays at 100%." },
        { x: 0.78, y: 0.82, title: "Panel C: 32D Curved Bands & Checkerboards", desc: "In 32 dimensions, thin boundary bands and checkerboards drop classical heuristics to 29%-41%, highlighting geometry sensitivity." }
      ]
    },
    "fhn_search_classical_vs_quantum.png": {
      plain: "Tests five rare nerve-cell behaviors generated by full differential-equation trajectories (Panel A), illustrates bistable coexistence where identical control settings either rest or spike depending on the starting nudge (Panel B), and confirms live 3-qubit and 4-qubit Grover amplification on the 156-qubit IBM Kingston processor (Panel C).",
      pins: [
        { x: 0.50, y: 0.25, title: "Panel A: Five Rare Neuron Trajectory Targets", desc: "On M4 finite-horizon chaos, quantum search solves all 15/15 pools in 81.4 checks (18x fewer than uniform random) while surrogates stall." },
        { x: 0.25, y: 0.74, title: "Panel B: Coexisting Rest & Spiking (M1)", desc: "At the exact same neuron parameters, a small nudge damps out (blue) while a larger nudge locks into sustained spikes (red)." },
        { x: 0.74, y: 0.74, title: "Panel C: Live IBM Kingston Grover Hardware", desc: "Calibrated superconducting circuits with dynamical decoupling beat equal-query classical guessing on all nonzero-step runs (up to 2.9x at k = 2)." }
      ]
    },
    "oracle_resource_scaling.png": {
      plain: "Translates abstract query counts into real fault-tolerant logic gates and seconds. Panel A shows that per-call reversible arithmetic keeps regular CPUs faster until pool sizes reach 10^16 to 10^18.8 items, while sequential table lookup (red curve) bends upward and never catches up. Panel B verifies recursive radix-4 Bennett scratchpad erasing, fitting 16,384 time steps into just 23 memory registers.",
      pins: [
        { x: 0.26, y: 0.36, title: "Panel A (Red Curve): Sequential QROM Lookup Floor", desc: "Scanning an unstructured list on every Grover step bottoms out at 1.41 million times slower near N = 241,000 and then grows worse as sqrt(N)." },
        { x: 0.28, y: 0.64, title: "Panel A (Blue & Green): Coordinate Formulas & RK4", desc: "Computing rules directly from coordinates trends downward as 1/sqrt(N), crossing wall-clock parity only beyond 10^16 candidates." },
        { x: 0.74, y: 0.48, title: "Panel B: Recursive Forward-Backward Erasing", desc: "Radix-4 Bennett pebbling keeps logical qubit memory logarithmic (20 to 23 registers) across thousands of time steps." }
      ]
    },
    "materials_saddles_routing_morse.png": {
      plain: "Evaluates 55,616 real atomic transition-state pathways from MaterialsSaddles. Panel A shows our 24-sample upfront pilot routing aligned tasks (T1 Battery, T2 Oxide) to fast classical surrogate search while switching misaligned, multi-direction, and flat-ridge tasks (T3-T5) to exact-check search (2.4x to 4.1x fewer checks). Panel B reveals energy barriers climbing steadily with saddle Morse index as atoms crowd together.",
      pins: [
        { x: 0.24, y: 0.52, title: "Panel A: Automatic 24-Sample Routing (T1-T5)", desc: "Includes all 24 pilot checks; matches classical surrogate search when AI guesses align (T1-T2) and cuts checks up to 4.1x when guesses break (T3-T5)." },
        { x: 0.64, y: 0.52, title: "Panel B (Bars): Population by Saddle Index k", desc: "Counts battery pathways from local minima (k = 0) and standard passes (k = 1) up to high-order multi-direction saddles (k >= 5)." },
        { x: 0.86, y: 0.38, title: "Panel B (Black Curve): Climbing Energy Barriers", desc: "Median migration barriers rise monotonically from 0.76 eV and 0.95 eV up to 1.50 eV as atomic crowding increases." }
      ]
    },
    "materials_saddles_topology_qpu.png": {
      plain: "Connects atomic barrier search to global battery migration networks and real 156-qubit quantum chips. In Panel A, steering checks toward low-barrier passes nearly doubles the number of discovered closed migration loops (58.9 vs. 31.3) compared with uniform sampling. In Panel B, both 156-qubit IBM Heron R2 processors (Kingston and Marrakesh) beat classical guessing on all 5/5 search circuits.",
      pins: [
        { x: 0.26, y: 0.50, title: "Panel A: Faster Discovery of Connected Ion Loops", desc: "Active barrier-guided search uncovers nearly twice as many closed reaction cycles (beta_1 = 58.9 vs. 31.3 at 500 checks) as uniform screening." },
        { x: 0.74, y: 0.30, title: "Panel B (Callout): Multi-Angle Pauli Readout", desc: "Three-angle ZXZ quantum measurements separate distinct saddle classes 34.6x to 87.9x more clearly than Z-only measurements." },
        { x: 0.74, y: 0.62, title: "Panel B (Bars): Live IBM Kingston & Marrakesh Wins", desc: "Readout-mitigated hardware hit probabilities exceed equal-query classical random baselines across all five battery and flat-ridge circuits." }
      ]
    },

    /* ---------- ATLAS MANUSCRIPT FIGURES (10) ---------- */
    "primal_dual_interactome.png": {
      plain: "Shows the complete architecture of QC PRISM Atlas. Control settings drive differential equations (Row I), multi-horizon checks verify trajectories without rushing slow border points (Row II), and our two-memory archive stores broad boxes in Tree A while locking confirmed opposite-side pairs permanently inside Border Notebook W, guided by expected progress per clock second (Row III).",
      pins: [
        { x: 0.50, y: 0.18, title: "Row I (Boxes 1-3): Control Map & Live Dynamics", desc: "Links parameter choices (like forcing strength and frequency) to state-space orbits, phase tori, and relaxation speeds." },
        { x: 0.56, y: 0.48, title: "Row II (Boxes 4-5): Multi-Horizon Verification", desc: "Accepts a behavior label only when a fast screen and a 4x longer shifted-start rerun agree unanimously." },
        { x: 0.44, y: 0.76, title: "Boxes 6A & 6B: Two Separate Memories (A and W)", desc: "Box Tree A maps broad interiors while Border Notebook W keeps opposite-label pairs intact across every spatial split." },
        { x: 0.18, y: 0.76, title: "Box 7: Gain-Per-Second Timekeeper", desc: "Prices quick scans, 4x reruns, and midpoint border pinches by real wall-clock cost." }
      ]
    },
    "linked_parameter_map.png": {
      plain: "A high-resolution 64x64 corroborated map (12,288 trajectory integrations) of the periodically driven FitzHugh-Nagumo neuron across 12 distinct dynamical classes. A quiet blue strip on the left gives way to a wide teal 1:1 spiking sea, diagonal wedge-shaped multi-beat Arnold tongues (Periods 2 through 10), a verified yellow chaotic pocket, and gray slow-settling transition borders.",
      pins: [
        { x: 0.16, y: 0.36, title: "Pin 1: Quiet Subthreshold Strip", desc: "At weak forcing amplitude along the left edge, membrane voltage damps smoothly without firing spikes." },
        { x: 0.54, y: 0.22, title: "Pin 2: Broad 1:1 Phase-Locked Sea", desc: "The neuron fires one clean, repeatable spike on every cycle of the external drive." },
        { x: 0.50, y: 0.46, title: "Pin 3: Diagonal Multi-Beat Arnold Tongues", desc: "Wedge-shaped frequency-locking bands where firing repeats every 2, 3, 4, up to 10 drive cycles." },
        { x: 0.38, y: 0.74, title: "Pin 4: Narrow Chaotic Pocket & Gray Slow Borders", desc: "Verified positive-Lyapunov chaos nestled beside slow undecided border zones (10.6% of grid)." }
      ]
    },
    "evidence_architecture.png": {
      plain: "Illustrates the two core structural discoveries of Atlas. Panel A shows the withheld chemical Brusselator tipping curve. Panel B shows why ordinary box trees forget borders when slicing a mixed box separates opposite points into separate children, whereas Border Notebook W keeps the pair alive. Panel C shows midpoint checks halving bracket width as 2^-k, and Panel D shows why interior and border rankings reverse across methods.",
      pins: [
        { x: 0.26, y: 0.26, title: "Panel A: Unseen Brusselator Tipping Parabola", desc: "Separates stable chemical balance below b = 1 + a^2 from sustained oscillations above." },
        { x: 0.74, y: 0.26, title: "Panel B: How Box Splitting Erases Border Memory", desc: "Cutting a mixed cell puts blue and red points into separate uniform children unless linked permanently inside Ledger W." },
        { x: 0.26, y: 0.74, title: "Panel C: Geometric 2^-k Bracket Pinching", desc: "Every corroborated midpoint label replaces the matching endpoint and cuts border uncertainty width in half." },
        { x: 0.74, y: 0.74, title: "Panel D: Interior vs. Border Rank Reversals", desc: "Policies tuned strictly for map interiors lose border recall, confirming our two-goal tradeoff theorem." }
      ]
    },
    "local_transition_witness.png": {
      plain: "Zooms into a single transition witness bracket. On the left (Panel A), two confirmed points carry opposite dynamical behaviors across a hidden curve in 2D control space. On the right (Panel B), any continuous stability score changing sign from negative at one end to positive at the other mathematically guarantees at least one genuine transition crossing along the connecting segment.",
      pins: [
        { x: 0.26, y: 0.52, title: "Panel A: Confirmed Opposite-Regime Pair", desc: "Anchors one verified blue resting setting and one verified red oscillating setting across the unknown boundary." },
        { x: 0.62, y: 0.68, title: "Panel B (Left End): Negative Stability Side", desc: "Corroborated quiet endpoint at chord coordinate s = 0." },
        { x: 0.78, y: 0.36, title: "Panel B (Zero Crossing): Guaranteed Transition Inside", desc: "By intermediate-value continuity, at least one boundary crossing is trapped inside the unsampled interior segment." }
      ]
    },
    "multisystem_phase_maps_2d.png": {
      plain: "Displays corroborated 2D behavior maps across all five benchmark oscillators: Driven Pendulum (A), Driven Duffing (B), Driven Neuron with 12 Arnold tongues (C), Coupled 4D Two-Neuron Circuit (D), and the withheld Chemical Brusselator (E). Gold-and-charcoal segments show pinched border brackets preserved by our method, contrasted against red X unresolved stalls under unbudgeted baselines.",
      pins: [
        { x: 0.50, y: 0.20, title: "Panels A & B: Driven Pendulum & Duffing", desc: "Captures rotational locking, period-doubling cascades, and chaotic pockets under mechanical forcing." },
        { x: 0.50, y: 0.50, title: "Panels C & D: 2D Driven & 4D Coupled Neurons", desc: "Resolves dense Arnold-tongue staircases and symmetric vs. out-of-phase two-cell firing modes." },
        { x: 0.28, y: 0.82, title: "Panel E: Unseen Brusselator Transfer Test", desc: "With zero retuning of controller weights, gold witness brackets lock tightly onto the analytic parabola b = 1 + a^2." }
      ]
    },
    "sampling_sequence.png": {
      plain: "Watches the Budgeted Evidence Atlas grow step-by-step on the unseen Brusselator from 16 checks (Panel A) to 64 checks (Panel B), 256 checks (Panel C), and 1,024 checks (Panel D). Broad calm interiors stay in large economical boxes while small boxes and pinched witness brackets cluster tightly along the curved tipping parabola b = 1 + a^2.",
      pins: [
        { x: 0.26, y: 0.26, title: "Panel A (16 Runs): Initial Coarse Scan", desc: "Five broad boxes and six quick probes spot the first sign change across the domain." },
        { x: 0.74, y: 0.26, title: "Panel B (64 Runs): First Narrowed Brackets", desc: "Pink unresolved cells straddle the curve as initial opposite-side pairs begin midpoint bisection." },
        { x: 0.26, y: 0.74, title: "Panel C (256 Runs): Matched Benchmark Budget", desc: "Thirteen adaptive boxes cover interiors cleanly while contracted brackets hug the parabola." },
        { x: 0.74, y: 0.74, title: "Panel D (1,024 Runs): Sharp Curved Border", desc: "Thirty-seven boxes trace the entire Hopf boundary without wasting evaluations deep inside uniform zones." }
      ]
    },
    "r2_phase_map_spatial.png": {
      plain: "Compares actual 256-run spatial sampling patterns side-by-side against leading baselines: BALPI on the Driven Neuron (Panel A), Jump-GP on Driven Duffing (Panel B), and a 4-qubit Projected Quantum Kernel on the Brusselator (Panel C). While baselines scatter points with zero retained brackets after box splits, Budgeted Evidence anchors tight gold chords right across the true borders.",
      pins: [
        { x: 0.26, y: 0.26, title: "Panel A: Driven Neuron (Ours vs. BALPI)", desc: "Retains 7 pinched witness chords (width 0.043) along the tongue borders vs. 0 retained brackets for BALPI." },
        { x: 0.74, y: 0.26, title: "Panel B: Driven Duffing (Ours vs. Jump-GP)", desc: "Focuses checks along the bifurcation arc (width 0.006) rather than stalling inside slow chaotic pockets." },
        { x: 0.26, y: 0.74, title: "Panel C: Brusselator (Ours vs. 4-Qubit Quantum Kernel)", desc: "Pinches the parabola to width 0.016 vs. 0.156 for unbracketed quantum-kernel boundary scoring." },
        { x: 0.74, y: 0.74, title: "Shared Overlay Key", desc: "Highlights how all nine comparison policies lose 100% of persistent brackets across spatial splits." }
      ]
    },
    "r2_phase_map_metrics.png": {
      plain: "Summarizes all 800 matched runs (10 methods x 5 systems x 16 seeds) with 95% bootstrap confidence intervals. Budgeted Evidence (red/gold top row) more than doubles verified border recall to 0.177 and is the sole method keeping persistent witnesses alive (3.19, Panel A), cuts median bracket width nearly in half to 0.064 (Panel B), and minimizes wasted undecided slow runs while exposing the interior-vs-border Pareto frontier (Panel C).",
      pins: [
        { x: 0.26, y: 0.27, title: "Panel A: Border Recall & Saved Witnesses", desc: "Reaches 0.177 recall (2.2x closest baseline Tree-LSE at 0.080) and 3.19 retained brackets vs. 0.00 for all nine baselines." },
        { x: 0.74, y: 0.27, title: "Panel B: Tighter Border Bracket Width", desc: "Halves median opposite-label bracket width to 0.064 compared with 0.115-0.145 across competing policies." },
        { x: 0.50, y: 0.75, title: "Panel C: Interior Accuracy vs. Slow-Border Stalls", desc: "Shows Jump-GP and BALPI leading broad interior accuracy while spending far more unresolved queries near slow borders." }
      ]
    },
    "boundary_aware_interpolation.png": {
      plain: "Shows how pinched border brackets stop surrogate models from inventing fake pulses. Across the abrupt neuron firing threshold (Panel A), blending across the border creates an artificial red voltage bump on silent settings while our split-branch curve stays flat (Panel B). Along the 1D jump chord, our predictor abstains inside the narrow amber gap [s-, s+] (Panel C), cutting 2D near-border waveform error 2.44x across budgets (Panel D).",
      pins: [
        { x: 0.26, y: 0.26, title: "Panel A: 2D Neuron Border & Pinched Bracket", desc: "Separates quiet resting settings (blue) from large-amplitude spiking settings (coral) across a narrowed witness chord." },
        { x: 0.74, y: 0.26, title: "Panel B: Fake Ghost Spike Eliminated", desc: "At a quiet test point near the border, cross-regime blending invents a red voltage bump while our split branch overlays the flat black ground truth." },
        { x: 0.26, y: 0.74, title: "Panel C: Amplitude Jump & Amber Abstention Band", desc: "Fits separate smooth curves on each side and abstains honestly inside [s-, s+] rather than blurring across the cliff." },
        { x: 0.74, y: 0.74, title: "Panel D: 2.44x Lower 2D Near-Border Error", desc: "Outperforms Global GP, Jump-GP, Treed-GP, and unrouted quantum kernels across all matched budgets from 48 to 192." }
      ]
    },
    "access_routing.png": {
      plain: "Provides a practical three-column decision guide for scientists choosing a mapping tool. When you only have noisy black-box trajectories with slow undecided borders and multiple behaviors (Column 1), use Budgeted Evidence Atlas. When a simulator gives clean, smooth scalar distance-to-threshold scores (Column 2), use level-set Gaussian processes. When exact differential equations and derivatives are known (Column 3), use classical numerical continuation.",
      pins: [
        { x: 0.18, y: 0.55, title: "Column 1: Trajectory-Only Black-Box Simulators", desc: "Handles multi-regime outcomes, slow border stalls, and abrupt jumps via Budgeted Evidence Atlas." },
        { x: 0.50, y: 0.55, title: "Column 2: Smooth Scalar Threshold Oracles", desc: "When a clean continuous score g(theta) - tau is available without stalls, variance-reduction level-set rules shine." },
        { x: 0.82, y: 0.55, title: "Column 3: Explicit Equations & Jacobians", desc: "When closed-form equations and branch seeds exist, AUTO, MatCont, and predictor-corrector continuation trace curves directly." }
      ]
    },

    /* ---------- FRONTIER MANUSCRIPT FIGURES (21) ---------- */
    "fig_intro_trilogy_progression.png": {
      plain: "Places all three QC PRISM papers on one visual canvas. Panels A-C contrast a single rare hit (Search), boxes plus isolated brackets (Atlas), and connected oriented charts with open fronts (Frontier). Panels D-E connect the driven neuron's Arnold-tongue control map to its state-space voltage loops, and Panel F shows how signed crossing arrows keep two close walls apart (0 false links vs. 256 for GP-Straddle).",
      pins: [
        { x: 0.18, y: 0.25, title: "Panel A: Stage 1 (QC PRISM Search)", desc: "Finds one verified rare-regime parameter inside a candidate pool." },
        { x: 0.50, y: 0.25, title: "Panel B: Stage 2 (QC PRISM Atlas)", desc: "Builds adaptive interior boxes and isolated split-invariant witness brackets." },
        { x: 0.82, y: 0.25, title: "Panel C: Stage 3 (QC PRISM Frontier)", desc: "Connects crossings into oriented boundary manifolds, captures tiny islands, and marks open fronts." },
        { x: 0.82, y: 0.74, title: "Panel F: Direction-Aware Chart Separation", desc: "Prevents opposite walls of a narrow corridor from being glued together (0 vs. 256 false links)." }
      ]
    },
    "physical_loci.png": {
      plain: "Contrasts classical and quantum transition geometries side by side. Top panels (A-B) show the Hopf-Bautin oscillator where two transition curves pinch into a narrow bistable wedge (width b^2 / 4) alongside rest-basin probability contours and state-space cycles. Bottom panels (C-D) show a three-level quantum system contrasting a true gap-closing crossing against an open-gap avoided crossing.",
      pins: [
        { x: 0.26, y: 0.26, title: "Panel A: Bautin Bistable Wedge & Basin Contours", desc: "Between the Hopf line and fold parabola, rest and oscillation coexist with smoothly varying basin fractions." },
        { x: 0.74, y: 0.26, title: "Panel B: State-Space Attractors & Separatrix", desc: "Shows the unstable dashed cycle separating initial states that decay to rest from those joining the outer cycle." },
        { x: 0.26, y: 0.74, title: "Panel C: True Quantum Crossing vs. Avoided Gap", desc: "Solid curves touch cleanly at zero gap, whereas dashed curves veer apart without a ground-state transition." },
        { x: 0.74, y: 0.74, title: "Panel D: 2D Excited-State Gap Contours", desc: "Maps constant-gap rings around a central degeneracy point in two quantum control parameters." }
      ]
    },
    "classical_geometry.png": {
      plain: "Walks step-by-step through Classical Frontier (Algorithm 1). Panel A casts global exploration segments to catch separate boundary islands. Panel B pinches sign-changing brackets in half by midpoint bisection (splitting into two brackets if a third regime appears!). Panel C steps tangentially along the curve and corrects back onto it, and Panel D links co-oriented local charts while marking unfinished gaps in red.",
      pins: [
        { x: 0.26, y: 0.28, title: "Panel A: Global Exploration Segments", desc: "Periodic space-filling test edges guarantee that disconnected rare islands are eventually intersected." },
        { x: 0.74, y: 0.28, title: "Panel B: Midpoint Bisection & 3-Regime Split", desc: "Halves bracket width at every step and preserves both sub-interfaces if an intermediate regime c appears." },
        { x: 0.26, y: 0.74, title: "Panel C: Tangent Predictor-Corrector Continuation", desc: "Predicts forward along the estimated curve tangent and bisects a short perpendicular bracket back onto the border." },
        { x: 0.74, y: 0.74, title: "Panel D: Co-Oriented Charts & Honest Open Front", desc: "Merges neighbors only when crossing normals agree, leaving sparse arcs flagged as red open fronts." }
      ]
    },
    "quantum_geometry.png": {
      plain: "Explains the geometry of quantum state rotation near an energy-gap minimum. Panel A traces a circular ring of constant energy gap around a degeneracy: moving radially changes energy gap with zero state rotation, whereas moving tangentially rotates the quantum state rapidly (g_ss = 1 / 4r^2). Panel B confirms that state overlap drops quadratically along the tangential arc while staying flat radially.",
      pins: [
        { x: 0.26, y: 0.52, title: "Panel A: Constant-Gap Ring & Anisotropic Metric", desc: "Tangential motion rotates the quantum eigenstate rapidly (g_ss = 1 / 4r^2), while radial motion shows g_rr = 0." },
        { x: 0.74, y: 0.36, title: "Panel B (Blue/Orange): Tangential Overlap Drop", desc: "Quantum state infidelity grows quadratically as s^2 / 4 along the constant-gap circle, motivating metric step regulation." },
        { x: 0.74, y: 0.80, title: "Panel B (Flat Line): Zero Radial Overlap Loss", desc: "Proves why state-rotation speed regulates continuation step size cleanly without certifying gap closure on its own." }
      ]
    },
    "fig_c1_planar_benchmarks.png": {
      plain: "Benchmarks Classical Frontier across 1,792 runs on eight challenging 2D boundary geometries (narrow corridors, tiny islands, cusps, and multi-regime junctions). Frontier achieves 3.5x to 3.8x sharper Hausdorff geometric accuracy at 512 checks (Panel A), discovers nearly all disconnected islands across budgets (Panel B), eliminates false cross-gap links completely (0.00 vs. 59-735, Panel C), and leads tolerance attainment (Panel D).",
      pins: [
        { x: 0.26, y: 0.28, title: "Panel A: 3.5x-3.8x Lower Geometric Error", desc: "Tracks sharpest boundary recovery from 512 up to 4,096 evaluations across all eight planar geometries." },
        { x: 0.74, y: 0.28, title: "Panel B: Whole-Island Discovery Recall", desc: "Periodic global exploration plus tangent continuation captures disconnected islands that local samplers miss." },
        { x: 0.26, y: 0.74, title: "Panel C: Zero False Cross-Gap Bridges", desc: "Co-oriented linking keeps mean incorrect connections at 0.00 vs. 98.1 for GP-Straddle and 735.1 for Cell Subdivision." },
        { x: 0.74, y: 0.74, title: "Panel D: Target Precision Attainment", desc: "Shows the share of runs reaching strict geometric tolerance eps_front = 0.025 as budget grows." }
      ]
    },
    "fig_c2_classical_odes.png": {
      plain: "Tests Frontier on real differential-equation transitions where trajectories slow down or switch behavior over time. Panel A shows Bautin basin-fraction contours converging as initial-state ensembles grow. Panel B confirms the Brusselator slow undecided border shrinking cleanly as 1/T with longer runs. Panel C catches temporary Lorenz chaos overturning at longer horizons, and Panel D compares 5-system border coverage.",
      pins: [
        { x: 0.26, y: 0.28, title: "Panel A: Bautin Basin-Probability Accuracy", desc: "Ensemble Monte Carlo estimates of rest-basin boundaries shrink smoothly as 1 / sqrt(n_ic)." },
        { x: 0.74, y: 0.28, title: "Panel B: Brusselator Slow Strip Shrinks as 1/T", desc: "Extending integration horizon T contracts the undecided Hopf collar from 0.141 down to 0.007." },
        { x: 0.26, y: 0.74, title: "Panel C: Lorenz Preturbulent Chaos Reclassified", desc: "Trajectories that look chaotic at T = 80 settle onto steady equilibria by T = 960 across rho in [21, 24]." },
        { x: 0.74, y: 0.74, title: "Panel D: Five-ODE Frontier Coverage", desc: "Outperforms GP-Straddle and uniform Sobol grids at matched 256-evaluation budgets across all five oscillators." }
      ]
    },
    "fig_c4_3d_and_highd.png": {
      plain: "Tests active-subspace discovery when a 2D transition boundary is rotated and hidden inside up to 32 ambient control dimensions. At d = 10, estimating the active plane from pilot score gradients cuts projected boundary error 20x compared with unprojected Sobol sampling (0.0116 vs. 0.2369, Panel A), keeps boundary precision at 100% up to d = 32 under random rotations (Panel B), and accurately recovers the true 2D plane (Panel C).",
      pins: [
        { x: 0.18, y: 0.54, title: "Panel A: 20x Sharper High-D Boundary Error", desc: "Gradient-covariance projection closely tracks oracle-subspace accuracy while full-space sampling degrades rapidly with dimension d." },
        { x: 0.50, y: 0.54, title: "Panel B: 100% Border Precision Under 32D Rotations", desc: "Confirmed bisected brackets remain true boundary crossings regardless of ambient coordinate rotation." },
        { x: 0.82, y: 0.54, title: "Panel C: Subspace Plane Alignment Error", desc: "Gradient covariance pins down the hidden 2D active plane far more sharply than finite-difference or chord-PCA fallbacks." }
      ]
    },
    "fig_q1_bloch_qgt_iqae.png": {
      plain: "Benchmarks the two core subroutines of Quantum Frontier. Panel A shows coherent iterative quantum amplitude estimation (IQAE, slope -1) using 62x fewer state preparations than standard shot averaging (slope -2) at precision 0.0025. Panel B shows metric-regulated continuation steps keeping neighboring quantum state overlap above 0.936 across sharp avoided crossings (vs. 0.694 for uniform steps), and Panel C verifies metric accuracy.",
      pins: [
        { x: 0.18, y: 0.54, title: "Panel A: 62x Fewer State Preparations via IQAE", desc: "Coherent amplitude estimation scales as 1/epsilon instead of classical 1/epsilon^2 shot averaging as target tolerance tightens." },
        { x: 0.50, y: 0.54, title: "Panel B: Safe State Overlap Across Sharp Turns", desc: "Shrinking step sizes when the Fubini-Study metric peaks prevents tracking loss down to gap Delta = 0.02." },
        { x: 0.82, y: 0.54, title: "Panel C: Tangential Quantum Metric Estimation", desc: "Compares finite-difference overlap accuracy under standard shots versus coherent amplitude estimation." }
      ]
    },
    "fig_d2_alg2_discovery_breakeven.png": {
      plain: "Analyzes when coherent quantum edge search (Algorithm 2) speeds up rare-island discovery. Panel A models 4-qubit Grover amplification under realistic IBM Heron gate noise alongside real hardware data. Panel B shows unknown-count quantum search driving miss probability down exponentially faster than classical edge screening, and Panel C maps the exact cost-ratio break-even boundary.",
      pins: [
        { x: 0.18, y: 0.54, title: "Panel A: Noise-Bounded Grover Amplification", desc: "Shows marked-edge probability peaking strongly at 1-2 Grover iterations under superconducting depolarizing noise." },
        { x: 0.50, y: 0.54, title: "Panel B: Rapid Drop in Island-Miss Probability", desc: "At rare marked fraction p = 0.01, coherent search reaches near-zero failure probability in a fraction of classical checks." },
        { x: 0.82, y: 0.54, title: "Panel C: End-to-End Cost Break-Even Curves", desc: "Plots total quantum-to-classical discovery cost across relative per-step execution cost C_eval / C_cl." }
      ]
    },
    "fig_p6_heron_hardware_wave2.png": {
      plain: "Presents real quantum hardware measurements across 150 circuits (243,712 shots) on 156-qubit IBM Fez and IBM Kingston Heron processors. Panel A resolves 6-qubit Cluster-Ising topological order where single-qubit Z readout is blind (<= 0.056). Panel B tracks coherent IQAE amplification up to k = 4. Panel C certifies all 8/8 five-qubit QWZ Berry phase loops (4/4 per chip), and Panel D boosts a 4-qubit marked crossing edge by 2.47x.",
      pins: [
        { x: 0.26, y: 0.28, title: "Panel A: 6-Qubit Cluster-Ising String Stabilizers", desc: "Multi-qubit ZXZ stabilizers cleanly separate SPT and Ising phases on ibm_fez while local-Z bars stay flat near zero." },
        { x: 0.74, y: 0.28, title: "Panel B: Coherent Amplitude Estimation Depth", desc: "Readout-mitigated probabilities on ibm_fez and ibm_kingston follow the exact sin^2((2k+1)phi) oscillation through k = 4." },
        { x: 0.26, y: 0.74, title: "Panel C: 5-Qubit Topological Berry Plaquettes", desc: "All four plaquettes on ibm_fez and all four on ibm_kingston (8/8 total) certify the exact Chern phase signs." },
        { x: 0.74, y: 0.74, title: "Panel D: 4-Qubit Coherent Crossing-Edge Boost", desc: "One Grover iteration amplifies marked-edge probability 2.47x on ibm_kingston and 2.04x on ibm_fez." }
      ]
    },
    "fig_h1_alg1_ablations_alg4_loso.png": {
      plain: "Tests which parts of Frontier matter most and whether our multifidelity scheduler generalizes to new physics. Panel A disables one safeguard at a time, showing tangent continuation (2.9x jump in error when removed) and co-orientation masks are vital. Panels B and C show our cost-aware multifidelity controller (Algorithm 4) beating fixed-fidelity baselines and transferring to held-out physics families without retraining.",
      pins: [
        { x: 0.18, y: 0.54, title: "Panel A: Component Ablation Study", desc: "Removing tangent continuation nearly triples geometric error (0.028 -> 0.080), confirming active curve-following is essential." },
        { x: 0.50, y: 0.54, title: "Panel B: Cost-Aware Scheduler vs. Fixed Policies", desc: "Algorithm 4 achieves lower combined geometric and component loss than Sobol, single-grid Frontier, and ridge baselines." },
        { x: 0.82, y: 0.54, title: "Panel C: Zero-Retraining Transfer Across Physics", desc: "Leave-one-system-out controllers match in-family accuracy across Planar, Bautin, Quantum Chern, and Kerr resonators." }
      ]
    },
    "discovery_difficulty.png": {
      plain: "Illustrates the two fundamental geometric traps in black-box boundary reconstruction. In Panel A, a tiny disconnected regime island covers just 0.64% of the map, easily missed by coarse grids or single-seed continuation starting elsewhere. In Panel B, two separate boundaries run side by side across a narrow 0.05 corridor with opposite crossing arrows, fooling unoriented proximity methods into bridging across.",
      pins: [
        { x: 0.26, y: 0.52, title: "Panel A: Rare Disconnected Island (0.64% Area)", desc: "Requires global exploration segments or coherent edge search so discovery does not depend on a lucky starting seed." },
        { x: 0.62, y: 0.36, title: "Panel B (Top): Same-Label Corridor Trap", desc: "Points outside both walls carry the same outer label, hiding the thin inner strip from coarse probes." },
        { x: 0.78, y: 0.66, title: "Panel B (Arrows): Opposite Crossing Directions", desc: "Tracking green signed arrows distinguishes the left-facing wall from the right-facing wall." }
      ]
    },
    "fig_reconstruction_difficulty.png": {
      plain: "Plots the four exact mathematical scaling laws that explain why our benchmarks get hard. Panel A shows random points needed for 95% confidence climbing as 1/r_2^2 as island radius shrinks. Panel B shows the delta_gap / 8 geometric tolerance needed to guarantee exact loop counts. Panel C shows the Bautin bistable wedge narrowing quadratically as b^2 / 4, and Panel D contrasts 1/z^2 classical shots against 1/z coherent quantum scaling.",
      pins: [
        { x: 0.26, y: 0.28, title: "Panel A: Small-Island Discovery Sample Cost", desc: "Catching an island of radius 0.015 with 95% confidence demands over 4,200 uniform random points." },
        { x: 0.74, y: 0.28, title: "Panel B: 1/8 Gap Margin for Exact Loop Topology", desc: "Guarantees offset homology recovers the true Betti numbers once boundary error sits below one-eighth of gap width." },
        { x: 0.26, y: 0.74, title: "Panel C: Quadratic Wedge Narrowing (b^2 / 4)", desc: "Halving parameter b shrinks the Bautin coexistence corridor fourfold, testing fine-scale wall separation." },
        { x: 0.74, y: 0.74, title: "Panel D: Coherent 1/z vs. Classical 1/z^2 Scaling", desc: "Shows growing sample savings near weak quantum crossings when coherent amplitude estimation is available." }
      ]
    },
    "fig_topology_filtrations.png": {
      plain: "Demonstrates why standard computational topology merges close boundaries and how co-oriented filtration fixes it across 360 point clouds. On a narrow ring (Panel A), standard distance balls draw red cross-gap edges while co-oriented edges stay clean. Panel B shows standard Alpha and Rips loop counts collapsing early as radius r grows, whereas co-oriented Rips holds (beta_0, beta_1) = (2, 2) across a wide radius window (Panels C-D).",
      pins: [
        { x: 0.26, y: 0.28, title: "Panel A: Thin Ring Cross-Gap Fusions Eliminated", desc: "Red dashed cross-sheet edges appear under unoriented Rips at r = 0.05, while blue co-oriented edges stay strictly along each circle." },
        { x: 0.74, y: 0.28, title: "Panel B: Loop Count (Betti Curve) Across Radius r", desc: "Green co-oriented Betti-1 plateau holds flat at 2 loops long after purple/blue unoriented curves drop to 1." },
        { x: 0.26, y: 0.74, title: "Panel C: 100% Recovery Down to Narrowest Gap", desc: "Recovers exact (2, 2) topology on all 96 narrow-gap clouds (g <= 0.08) where standard Alpha and Rips drop to 0%." },
        { x: 0.74, y: 0.74, title: "Panel D: Wide Safe Filtration Window", desc: "Provides a broad, forgiving range of radii r over which exact loop topology is certified." }
      ]
    },
    "fig_quantum_classical_persistent_homology.png": {
      plain: "Connects active boundary discovery to GUDHI persistent homology across 768 runs. Panel A shows active Frontier + co-oriented filtration reaching 71.3% exact narrow-gap loop recovery while collapsing 90.5% of redundant triangles with zero barcode change. Panel B shows Quantum Frontier cutting H_1 loop barcode error 4.0x on a 3-loop quantum map. Panel C tracks persistent Laplacian spectral margins, and Panel D prunes fake Lorenz transient loops via dynamic zigzag updates.",
      pins: [
        { x: 0.26, y: 0.28, title: "Panel A: Active GUDHI Filtration & 90.5% Collapse", desc: "Lossless flag edge collapse trims over 90% of simplex edges with d_B = 0 barcode change." },
        { x: 0.74, y: 0.28, title: "Panel B: 4.0x Sharper Quantum Loop Barcodes", desc: "Quantum Frontier reaches 0.0278 bottleneck error vs. 0.1100 for classical shots + Alpha and 0.1220 for fixed-Z/metric peaks." },
        { x: 0.26, y: 0.74, title: "Panel C: Persistent Combinatorial Laplacian Spectrum", desc: "Tracks harmonic zero modes (exact loop count) together with the smallest positive eigenvalue stability margin." },
        { x: 0.74, y: 0.74, title: "Panel D: Zigzag Pruning of Temporary Chaos Loops", desc: "Longer horizons T = 80 -> 240 -> 960 overturn preturbulent brackets and remove the spurious transient loop (beta_1: 2 -> 1)." }
      ]
    },
    "fig_c3_gray_scott_pde.png": {
      plain: "Maps pattern-forming transitions in the 2D Gray-Scott reaction-diffusion partial differential equation. Panel A displays spots, stripes, coral labyrinths, and uniform states across feed and kill rates (F, k). Panel B verifies grid-discretization convergence across spatial resolutions and time horizons, and Panel C shows our multifidelity scheduler beating single-grid baselines under a matched 32-high-fidelity-equivalent budget.",
      pins: [
        { x: 0.18, y: 0.54, title: "Panel A: 2D Chemical Spot & Stripe Morphology Map", desc: "Charts transitions among uniform rest, self-dividing Turing spots, and labyrinthine stripe patterns over (F, k)." },
        { x: 0.50, y: 0.54, title: "Panel B: PDE Mesh & Time-Horizon Convergence", desc: "Quantifies spectral Wasserstein discrepancy across 64x64 vs. 128x128 grids so coarse probes are properly calibrated." },
        { x: 0.82, y: 0.54, title: "Panel C: Coarse-to-Fine Multifidelity PDE Savings", desc: "Algorithm 4 screens coarsely and refines uncertain brackets on fine meshes, achieving highest precision and coverage at equal cost." }
      ]
    },
    "fig_d1_driven_dissipative_kerr.png": {
      plain: "Maps open-system quantum optical bistability in a driven-dissipative Kerr resonator governed by a Lindblad master equation. Panel A resolves the S-shaped bistable wedge separating dim low-photon and bright high-photon cavity branches. Panel B reveals severe critical slowing down as the Liouvillian spectral gap pinches near the switching threshold, and Panel C tracks non-Hermitian decay-mode coalescence.",
      pins: [
        { x: 0.18, y: 0.54, title: "Panel A: Dim vs. Bright Photon Bistable Wedge", desc: "Maps mean intracavity photon number across detuning and drive, highlighting the hysteretic switching boundaries." },
        { x: 0.50, y: 0.54, title: "Panel B: Liouvillian Gap & Critical Slowing Down", desc: "Metastable switching rates plunge by orders of magnitude inside the bistable corridor as nonlinearity tightens." },
        { x: 0.82, y: 0.54, title: "Panel C: Open-System Decay-Mode Coalescence", desc: "Tracks Liouvillian eigenvalue merging across Rabi drive and dissipation ratio." }
      ]
    },
    "fig_s_driven_fhn_network.png": {
      plain: "Compares Frontier against uniform Sobol sampling on the complex Arnold-tongue transition network of the periodically driven FitzHugh-Nagumo neuron. Panel A colors Frontier crossings by query order as it discovers and traces tongue walls. Panel B zooms into multi-regime junctions and honest red open fronts at razor-thin tongue tips. Panel C shows matched-budget Sobol scattering points inefficiently, and Panel D plots four linked voltage orbits.",
      pins: [
        { x: 0.26, y: 0.28, title: "Panel A: Frontier Crossings in Query Order", desc: "Concentrates 256 evaluations directly along the branching Arnold-tongue boundaries (130 localized crossings)." },
        { x: 0.74, y: 0.28, title: "Panel B: Zoom on Tongue Tips & Open Fronts", desc: "Separates neighboring locking wedges cleanly while marking sub-resolution tips openly in red." },
        { x: 0.26, y: 0.74, title: "Panel C: Matched-Budget Sobol Baseline", desc: "Spends most of its 256 simulations deep inside broad uniform regions, leaving tongue borders poorly resolved." },
        { x: 0.74, y: 0.74, title: "Panel D: Four Linked Neuron Phase Portraits", desc: "Displays subthreshold wobble, 1:1 spiking, period-locked multi-loops, and chaotic attractors at markers 1-4." }
      ]
    },
    "fig_s_qwz_3d_surfaces.png": {
      plain: "Reconstructs 3D topological phase surfaces in the three-parameter Qi-Wu-Zhang Chern insulator. Panel A shows 431 gap-closing crossings localized across four intersecting planes in (m, t_x, t_y). Panel B slices through t_y = 1.0 showing all 9/9 topological zones certified by exact Fukui-Hatsugai-Suzuki lattice Chern invariants (+1, -1, 0), and Panel C shows 2.7x sharper plane accuracy than static point-cloud continuation.",
      pins: [
        { x: 0.18, y: 0.54, title: "Panel A: 431 Crossings on Four 3D Planes", desc: "Traces the tetrahedral network of gapless planes inside three-dimensional crystal parameter space." },
        { x: 0.50, y: 0.54, title: "Panel B: 9/9 Certified Topological Chern Chambers", desc: "Every connected parameter chamber carries its verified integer Chern invariant (+1, -1, or 0)." },
        { x: 0.82, y: 0.54, title: "Panel C: 2.7x Lower Surface Error vs. Static Clouds", desc: "Cuts median plane distance error from 0.0526 (static point-cloud continuation) down to 0.0195 at matched budget." }
      ]
    },
    "fig_s_edge_risk_and_controls.png": {
      plain: "Verifies the four micro-mechanisms that keep Classical and Quantum Frontier reliable. Panel A confirms Sheppard's exact arc-cosine sign-flip formula against empirical Gaussian-process runs. Panel B shows multi-regime chord splitting doubling recall of hidden middle pockets. Panel C shows Fisher adaptive measurement angles hitting 100% sign accuracy vs. 41.7% for fixed Z, and Panel D stacks an open energy gap directly above a tall metric peak (0% false alarms for Frontier vs. 100% for metric-peak detectors).",
      pins: [
        { x: 0.26, y: 0.28, title: "Panel A: Exact Correlated Edge Sign-Flip Law", desc: "Empirical sign-change frequencies overlay Sheppard's analytical arccos(rho)/pi curve across 64 paired runs." },
        { x: 0.74, y: 0.28, title: "Panel B: Catching Hidden Middle Regimes (A-C-B)", desc: "Splitting chords whenever a third regime appears at the midpoint preserves thin intermediate pockets." },
        { x: 0.26, y: 0.74, title: "Panel C: 100% Adaptive-Angle Sign Accuracy", desc: "Normal-projected Fisher stabilizers resolve 6-qubit Cluster-Ising phase signs where fixed-Z shots fail (41.7%)." },
        { x: 0.74, y: 0.74, title: "Panel D: Open Energy Gap Above a Tall Metric Peak", desc: "Shows visually why a metric peak at an avoided crossing must regulate step size rather than declare a phase transition." }
      ]
    },
    "fig_s_complexity_ladder_and_baselines.png": {
      plain: "Stress-tests Frontier as geometric and dimensional difficulty ramp up. Panel A shrinks inter-boundary gap width down to 0.015: Frontier maintains 0.00 false cross-gap links while GP-Straddle and Sobol climb past 100 wrong links. Panel B adds curved orthogonal wiggles in 10, 32, and 50 dimensions. Panel C beats static point-cloud continuation by 4.3x in Hausdorff accuracy, and Panel D tracks open fronts closing smoothly to zero as budget grows.",
      pins: [
        { x: 0.26, y: 0.28, title: "Panel A: Zero False Links Across Shrinking Gaps", desc: "Holds incorrect cross-gap bridges at 0.00 across every gap width from 0.16 down to 0.015." },
        { x: 0.74, y: 0.28, title: "Panel B: Graceful Behavior Up to 50 Dimensions", desc: "Tracks projected boundary error as rank-1 orthogonal perturbations increase from 0 to 0.80 at d = 10, 32, and 50." },
        { x: 0.26, y: 0.74, title: "Panel C: Active Frontier vs. Static Point Clouds", desc: "Active bracket refinement reaches 4.3x sharper accuracy than static point-cloud continuation at matched budgets." },
        { x: 0.74, y: 0.74, title: "Panel D: Open Fronts Decay Cleanly With Budget", desc: "Unfinished open-front count drops monotonically to zero right as both walls of the thin ring close." }
      ]
    }
  };

  /* ------------------------------------------------------------------------
     Build Guide for Any Paper Gallery Figure Card (100% Bespoke Lookup)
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

    var tag = tagEl ? tagEl.textContent.trim() : "Paper Figure";
    var title = titleEl ? titleEl.textContent.trim() : "Manuscript Figure";
    var desc = descEl ? descEl.textContent.trim() : "";
    var imgSrc = imgEl ? imgEl.getAttribute("src") : null;
    var fname = extractFilename(imgSrc);
    var bespoke = GALLERY_GUIDES[fname];

    return {
      title: tag + ": " + title,
      hover: desc || (bespoke ? bespoke.plain : "High-resolution figure from our manuscript. Click to zoom and read plain-English panel notes."),
      plain: bespoke ? bespoke.plain : desc,
      tryTip: "Click any numbered pin (1-4), scroll your mouse wheel or click Zoom + to magnify fine axis labels, drag to pan, or use Prev / Next to browse figures.",
      imgSrc: imgSrc,
      imgEl: imgEl,
      pins: bespoke ? bespoke.pins : [
        { x: 0.25, y: 0.35, title: "Left / Upper Panel", desc: desc || "Shows the primary physical setup and parameter domain." },
        { x: 0.75, y: 0.35, title: "Right / Comparative Panel", desc: "Compares methods under matched evaluation rules." },
        { x: 0.50, y: 0.75, title: "Summary Takeaway", desc: "Use Zoom + and drag-to-pan on the left to inspect detailed labels." }
      ]
    };
  }

  /* ------------------------------------------------------------------------
     Resolve Scene-Aware Guide (e.g., 3D Stage Mode 1 vs. Mode 2)
     ------------------------------------------------------------------------ */
  function resolveActiveGuide(baseId, fallbackGuide) {
    if (baseId === "search-3d-stage" || baseId === "atlas-3d-stage" || baseId === "frontier-3d-stage") {
      var c3 = document.getElementById("spatial-3d-canvas");
      var mode = c3 ? c3.getAttribute("data-active-3d-mode") : "";
      if (mode === "hopf3d" && GUIDES["search-3d-hopf3d"]) return GUIDES["search-3d-hopf3d"];
      if (mode === "torus" && GUIDES["atlas-3d-torus"]) return GUIDES["atlas-3d-torus"];
      if (mode === "chern" && GUIDES["frontier-3d-chern"]) return GUIDES["frontier-3d-chern"];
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
    tryEl: null,
    zoomLbl: null,
    counterLbl: null,
    snapshot: null,
    guide: null,
    stopIndex: -1,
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
    dlg.setAttribute("aria-label", "Annotated Visual Guide");

    var topbar = el("div", "inspector-topbar");
    var headWrap = el("div", "inspector-heading-wrap");
    var pillRow = el("span", "inspector-pill", "Interactive Visual Guide");
    headWrap.appendChild(pillRow);
    var titleEl = el("h3", "inspector-title", "Visual Explanation");
    headWrap.appendChild(titleEl);

    var toolbar = el("div", "inspector-toolbar");
    var btnPrev = el("button", "inspector-tool-btn", "\u2190 Prev");
    btnPrev.type = "button";
    btnPrev.setAttribute("aria-label", "Previous visual guide");
    var btnNext = el("button", "inspector-tool-btn", "Next \u2192");
    btnNext.type = "button";
    btnNext.setAttribute("aria-label", "Next visual guide");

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
    hintRow.appendChild(el("span", null, "Click numbered pins (1-4) or scroll to zoom in; drag to pan around."));
    hintRow.appendChild(el("span", null, "Use \u2190 / \u2192 keys or Prev / Next to step through every visual."));
    leftStage.appendChild(canvas);
    leftStage.appendChild(hintRow);

    var rightGuide = el("div", "inspector-right-guide");
    var plainBox = el("div", "inspector-plain-box");
    plainBox.appendChild(el("span", "inspector-plain-label", "What this figure means (in plain English)"));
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
    modalState.counterLbl = pillRow;

    btnPrev.addEventListener("click", function () { stepStop(-1); });
    btnNext.addEventListener("click", function () { stepStop(1); });

    btnZoomIn.addEventListener("click", function () {
      modalState.targetZoom = clamp(modalState.targetZoom * 1.3, 1.0, 3.6);
    });
    btnZoomOut.addEventListener("click", function () {
      modalState.targetZoom = clamp(modalState.targetZoom / 1.3, 1.0, 3.6);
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

    window.addEventListener("keydown", function (e) {
      if (!modalState.dialog || !modalState.dialog.open) return;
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
          if (dx * dx + dy * dy <= 20 * 20) {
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
      modalState.targetPanX += dx;
      modalState.targetPanY += dy;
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

    modalState.zoom += (modalState.targetZoom - modalState.zoom) * 0.18;
    modalState.panX += (modalState.targetPanX - modalState.panX) * 0.18;
    modalState.panY += (modalState.targetPanY - modalState.panY) * 0.18;
    modalState.zoomLbl.textContent = Math.round(modalState.zoom * 100) + "%";

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.fillStyle = "#090d16";
    ctx.fillRect(0, 0, w, h);

    var snap = modalState.snapshot;
    modalState.pinScreenCoords = [];

    if (!snap) {
      ctx.fillStyle = "#94a3b8";
      ctx.font = "600 13px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Loading high-resolution figure...", w * 0.5, h * 0.5);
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
        var active = pins[modalState.activePin] || pins[0];
        var ax = drawX + active.x * drawW;
        var ay = drawY + active.y * drawH;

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
    modalState.loadToken += 1;
    var token = modalState.loadToken;

    if (modalState.counterLbl) {
      modalState.counterLbl.textContent = (liveIdx >= 0 && orderedStops.length > 0)
        ? ("Visual Guide " + (liveIdx + 1) + " of " + orderedStops.length)
        : "Interactive Visual Guide";
    }
    modalState.titleEl.textContent = guide.title;
    modalState.plainEl.textContent = guide.plain;
    modalState.tryEl.textContent = "Try it yourself: " + (guide.tryTip || "Close this guide and adjust the controls directly on the figure.");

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
  function buildInfoButtonWidget(getGuideFn, sourceContainer, onDark, stopRef) {
    var initial = getGuideFn();
    var wrap = el("span", "info-guide-wrap");
    var btn = el("button", "info-guide-btn" + (onDark ? " on-dark" : ""));
    btn.type = "button";
    btn.setAttribute("aria-label", "Explain figure: " + initial.title);
    btn.appendChild(el("span", "info-guide-icon", "i"));
    btn.appendChild(el("span", null, "Explain figure"));

    var hoverCard = el("span", "info-hover-card");
    hoverCard.setAttribute("role", "tooltip");
    var kickerEl = el("span", "info-hover-kicker", "Plain-English Quick Guide");
    var hTitleEl = el("span", "info-hover-title", initial.title);
    var hSumEl = el("span", "info-hover-summary", initial.hover);
    var ctaEl = el("span", "info-hover-cta", "Click (i) to zoom & see numbered annotations \u2192");
    hoverCard.appendChild(kickerEl);
    hoverCard.appendChild(hTitleEl);
    hoverCard.appendChild(hSumEl);
    hoverCard.appendChild(ctaEl);

    function syncHoverText() {
      var g = getGuideFn();
      hTitleEl.textContent = g.title;
      hSumEl.textContent = g.hover;
      btn.setAttribute("aria-label", "Explain figure: " + g.title);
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

    // 1. Mount onto every interactive figure / 3D stage / deep-dive drawer marked with data-guide-target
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

    // 2. Mount bespoke (i) Visual Guide onto every manuscript gallery card & unify card click!
    document.querySelectorAll(".gallery-card").forEach(function (card) {
      if (card.getAttribute("data-guide-mounted") === "1") return;
      var guide = buildGalleryGuide(card);
      var getGuideFn = function () { return guide; };
      var stopRef = { getGuide: getGuideFn, container: card };
      orderedStops.push(stopRef);

      var bar = el("div", "gallery-card-info-bar");
      bar.appendChild(el("span", "readout-note", "Click anywhere to zoom & read panel notes"));
      bar.appendChild(buildInfoButtonWidget(getGuideFn, card, false, stopRef));
      card.appendChild(bar);

      // Intercept card click in capture phase so clicking the card opens the rich zoomable annotated inspector!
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

    // Re-mount gallery guides if user filters gallery tabs on Frontier ('All' / 'Main' / 'Supplement')
    document.querySelectorAll("[data-gallery-group]").forEach(function (tabBtn) {
      tabBtn.addEventListener("click", function () {
        window.setTimeout(mountAllVisualGuides, 0);
      });
    });
  });
})();
