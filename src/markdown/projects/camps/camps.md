---
title: 'CAMPS'
slug: '/projects/camps'
date: '2026-11-26'
---

# CAMPS: Composable Adapters for Mixed-Precision Solvers

**Kevin Li<sup>1</sup>, [Chandrajit Bajaj](https://www.cs.utexas.edu/~bajaj/)<sup>2</sup>**

<sup>1</sup>Department of Electrical and Computer Engineering, The University of Texas at Austin<br />
<sup>2</sup>Department of Computer Science, The University of Texas at Austin

[Paper](https://arxiv.org/pdf/2611.33703) &nbsp; | &nbsp; [arXiv](https://arxiv.org/abs/2611.33703) &nbsp; | &nbsp; [Code](https://github.com/CVC-Lab/CAMPS)

---

<nav class="page-tabs" aria-label="Sections of this page">
<a href="#how-it-works">How It Works</a>
<a href="#each-correction-shrinks-the-residual">Corrections</a>
<a href="#stacked-adapters-multiply-their-gains">Stacking</a>
<a href="#when-low-precision-fails-the-adapter-notices">When It Fails</a>
<a href="#side-by-side-at-measured-speed">Simulations</a>
<a href="#all-results">Results</a>
<a href="#bibtex">Cite</a>
</nav>

### How It Works

**Do the hard work in low precision, and check every step in high precision.**

Simulations spend much of their time solving large linear systems $Ax=b$. Low precision (FP32 or FP16) can be fast, but it rounds more. High precision (FP64) is accurate, but it can be slow. CAMPS connects solvers in different precisions through one reusable part, the **adapter**. We call the result a solver tree.

<iframe src="/projects/camps-3d/index.html?view=trees" title="Interactive 3D view of the five CAMPS solver trees" width="100%" height="600"></iframe>

_Each floor is a precision, and each box is a solver or an adapter. The residual $b-Ax$ measures how far we are from the solution. It travels down to a low-precision solver, and a correction travels back up. The adapter keeps the correction if the residual did not grow. Turn on "Poor correction" to see one rejected._

---

### Each Correction Shrinks the Residual

A low-precision solver cannot reach an accurate answer in one try. It can still remove most of the residual that is left. We repeat this and compute each new residual in FP64, so the answer becomes accurate after a few corrections.

<iframe src="/projects/camps-3d/index.html?view=residual" title="Interactive 3D view of the residual inside a cube after each correction" width="100%" height="560"></iframe>

_A heat source inside a cube, solved with an FP32 solver. Bright colors mark a large residual. Each correction makes it about 10,000 times smaller._

---

### Stacked Adapters Multiply Their Gains

An adapter can be the child of another adapter, so one tree can pass from FP64 to FP32 to FP16. We prove how much the whole tree gains from the gains at each boundary. This chart compares our proven limit with measurements.

<iframe src="/projects/camps-3d/index.html?view=theory" title="Interactive chart of the measured residual against the number of inner corrections, with the proven limit" width="100%" height="500"></iframe>

_Two adapters, one inside the other. We weaken the lowest solver on purpose, so each of its corrections halves the residual._

---

### When Low Precision Fails, the Adapter Notices

The condition number $\kappa$ says how strongly a problem amplifies rounding errors. When it is too large for the low precision, a correction can make the residual larger. The adapter measures this ratio at every step, so it can reject the correction and switch to an FP64 child.

<iframe src="/projects/camps-3d/index.html?view=limit" title="Interactive 3D chart of the measured residual ratio over condition number and precision" width="100%" height="580"></iframe>

_Harder problems lie to the right, and red dots are solves that failed. With an FP64 fallback child, the problems that stop FP32 converge._

---

### Side by Side at Measured Speed

Each step of these simulations needs a new linear solve. The left side uses FP64 alone, and the right side uses CAMPS. Each side moves ahead when its solver finishes a step. We chose problems that suit CAMPS. It is not always faster, and [All Results](#all-results) shows where FP64 wins.

<iframe src="/projects/camps-3d/index.html?view=race" title="Eight physical simulations with FP64 and CAMPS side by side at measured speed" width="100%" height="680"></iframe>

_Both sides solve the same equations to the same tolerance on a laptop GPU. These simulations are not in the paper._

---

### All Results

CAMPS helps most when the FP64 work it replaces is expensive. A large dense FP64 factorization is slow on a laptop GPU, so CAMPS wins there by up to $9.6\times$. FP64 conjugate gradient on Poisson is already cheap, so it stays faster. Datacenter GPUs run FP64 much faster, and most of the gain disappears.

<iframe src="/projects/camps-3d/index.html?view=results" title="Interactive chart of time and memory for every problem and GPU" width="100%" height="850"></iframe>

_Fastest FP64 method against fastest CAMPS tree. GMRES uses its best restart length. Pick a GPU or a problem to see every method._

<details>
<summary>How we measured</summary>

- Every method stops when $\|b-Ax\|_2\le10^{-10}\|b\|_2$, checked in FP64.
- Times are medians of repeated solves after warmup. Dense times include the factorization, and sparse times cover the solve.
- The laptop GPU is an NVIDIA GeForce RTX 5070 Ti, where FP64 runs at $1/64$ of the FP32 rate. This favors low precision.
- The transport bars are medians of three problems. F3R is our implementation of a published nested solver.
- The bird, the fish, the molecules, the heart, and the wires are dense problems with 8,192 to 12,288 unknowns. Their times leave out the assembly of the matrix, which is the same for both sides. FP64 and CAMPS each use the fastest solver we tried.
- The other simulations run on a $128^3$ grid, and GMRES uses the fastest of eight restart lengths.
- The flow around the bird and the fish has no wake or lift, and the molecules, the chest, and the wire layout are made up. All are models for testing solvers.
- The [code repository](https://github.com/CVC-Lab/CAMPS) has the raw results, the seeds, and the command behind every number.

</details>

---

### BibTeX

```bibtex
@article{li2026camps,
  title   = {CAMPS: Composable Adapters for Mixed-Precision Solvers},
  author  = {Li, Kevin and Bajaj, Chandrajit},
  journal = {arXiv preprint arXiv:2611.33703},
  year    = {2026},
  url     = {https://arxiv.org/abs/2611.33703}
}
```

---

### People

- Kevin Li
- [Chandrajit Bajaj](https://www.cs.utexas.edu/~bajaj/)
