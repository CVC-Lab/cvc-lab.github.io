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

**Do the hard work in low precision, and check every step in high precision.**

<iframe src="/projects/camps-3d/index.html?view=trees" title="Interactive 3D view of the five CAMPS solver trees" width="100%" height="600"></iframe>

_A residual travels down to a fast low-precision solver, and a correction travels back up. An adapter checks it at every precision boundary. Turn on "Poor correction" to see one rejected._

---

### Each Correction Shrinks the Residual

<iframe src="/projects/camps-3d/index.html?view=residual" title="Interactive 3D view of the residual inside a cube after each correction" width="100%" height="560"></iframe>

_A 3D Poisson problem, solved to FP64 accuracy with an FP32 solver._

---

### Stacked Adapters Multiply Their Gains

<iframe src="/projects/camps-3d/index.html?view=theory" title="Interactive chart of the measured residual against the number of inner corrections, with the proven limit" width="100%" height="500"></iframe>

_Two adapters, one inside the other. We weaken the lowest solver on purpose, so each of its corrections halves the residual._

---

### When Low Precision Fails, the Adapter Notices

<iframe src="/projects/camps-3d/index.html?view=limit" title="Interactive 3D chart of the measured residual ratio over condition number and precision" width="100%" height="580"></iframe>

_Harder problems lie to the right, and red dots are solves that failed. With an FP64 fallback child, the problems that stop FP32 converge._

---

### Side by Side at Measured Speed

<iframe src="/projects/camps-3d/index.html?view=race" title="Four physical simulations with FP64 and CAMPS side by side at measured speed" width="100%" height="620"></iframe>

_Both sides solve the same equations to the same tolerance on a laptop GPU. These simulations are not in the paper._

---

### All Results

<iframe src="/projects/camps-3d/index.html?view=results" title="Interactive chart of time and memory for every problem and GPU" width="100%" height="850"></iframe>

_Fastest FP64 method against fastest CAMPS tree. GMRES uses its best restart length. Pick a GPU or a problem to see every method._

<details>
<summary>How we measured</summary>

- Every method stops when $\|b-Ax\|_2\le10^{-10}\|b\|_2$, checked in FP64.
- Times are medians of repeated solves after warmup. Dense times include the factorization, and sparse times cover the solve.
- The laptop GPU is an NVIDIA GeForce RTX 5070 Ti, where FP64 runs at $1/64$ of the FP32 rate. This favors low precision.
- The transport bars are medians of three problems. F3R is our implementation of a published nested solver.
- In the simulations, the fish times leave out the assembly of the matrix. The other three run on a $128^3$ grid, and GMRES uses the fastest of eight restart lengths.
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
