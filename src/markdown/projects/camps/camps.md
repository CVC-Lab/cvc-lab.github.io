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

![Solver trees of the five CAMPS instances: Direct, Krylov, Cascade, Apex, and Ladder](../../../images/projects/camps/solver_trees.png)

**The five solver trees we test.** Shaded bands mark the precision of each node. An adapter (blue outline) sits on the boundary between two precisions and checks the residual on every correction. A cast (dashed) crosses a boundary without a check.

---

### Summary

CAMPS connects linear solvers that run in different floating-point precisions through one reusable component, the adapter. Adapters can be placed at any compatible set of precision boundaries in a solver tree, and each one checks its own progress. On an NVIDIA laptop GPU, CAMPS trees are up to $9.6\times$ faster than an FP64 direct solve on dense systems. On sparse nonsymmetric systems, FP64 GMRES with a tuned restart length is faster on small grids. On a $128^3$ transport problem with uneven coefficients, a CAMPS tree is $2.1$ to $2.4\times$ faster than tuned GMRES. The same tree matches our implementation of the nested solver F3R in time with about $1.3\times$ less peak memory. On 3D Poisson, plain FP64 conjugate gradient is faster than every CAMPS tree.

---

### Abstract

Mixed-precision solvers usually assign a fixed precision to each component. This makes it hard to reuse a lower-precision solver at different depths inside a higher-precision solver. We introduce CAMPS (Composable Adapters for Mixed-Precision Solvers), a framework that uses iterative refinement to connect solvers across precisions. An adapter computes residuals and updates in the precision of its parent and passes each correction solve to a lower-precision child solver. The child can be a direct solver, an iterative solver, or another adapter. The adapter checks every correction and keeps it if the residual does not increase.

We prove three results. Adapters can be placed at any compatible set of precision boundaries in a solver tree. Every output the root solver reports as successful satisfies a backward-error bound set by the stopping tolerance and the root precision. Convergence follows from one sufficient condition per boundary, computed from the leaves to the root.

We test five configurations on dense and sparse systems in 64-bit, 32-bit, and 16-bit arithmetic (FP64, FP32, and FP16). On dense well-conditioned systems, CAMPS is up to $9.6\times$ faster than an FP64 direct solver, including the factorization. On sparse nonsymmetric systems, FP64 GMRES with a tuned restart length is faster on small grids. On a $128^3$ transport problem, CAMPS is $2.1$ to $2.4\times$ faster than this baseline, and lower precision makes the same solver tree $1.8$ to $1.9\times$ faster. Compared with our implementation of the nested solver F3R, CAMPS is as fast and uses about $1.3\times$ less peak memory. Plain conjugate gradient is faster on sparse symmetric positive definite systems. On very ill-conditioned systems, FP32 corrections fail, and the adapter detects this and switches to an FP64 fallback.

---

### How an Adapter Works

An adapter joins a parent that works in a higher precision to a child that works in a lower one. For a system $Ax=b$, each correction has four steps:

1. Compute the residual $r=b-Ax$ in the precision of the parent.
2. Scale $r$ by a power of two and cast it to the precision of the child.
3. Let the child solve $Ad=r$ approximately in its own precision.
4. Cast $d$ back and form $x+d$. Keep the update if the parent residual did not increase.

The child can be an LU factorization, an approximate inverse, CG, FGMRES, a stationary sweep, or another adapter. The same adapter code serves all of them. A solver tree is a nest of such nodes, and the figure above shows the five trees we evaluate.

<iframe src="/projects/camps-3d/index.html?view=trees" title="Interactive 3D view of the five CAMPS solver trees" width="100%" height="600"></iframe>

_The five trees in 3D, with one floor per precision. Follow a residual down to the lowest solver and its correction back up. Turn on "Poor correction" to see an adapter reject one, and choose Ladder to see it switch to its FP64 fallback. The motion shows the order of the steps and not their timing. Drag to turn the view, or [open all five 3D views](/projects/camps-3d/) on one page._

---

### Results at a Glance

![Speedup of the fastest CAMPS tree over the fastest FP64 method on thirteen test problems](../../../images/projects/camps/summary_speedup.png)
_Ratio of the fastest FP64 time to the fastest CAMPS time on each problem. Dense rows count setup and solve. Sparse rows count the solve. On convection-diffusion and transport, FP64 GMRES uses its fastest restart length. The transport row is the median of three problems. A bar that ends to the right of the line means CAMPS is faster._

<iframe src="/projects/camps-3d/index.html?view=race" title="Four physical simulations with FP64 and CAMPS side by side at measured speed" width="100%" height="620"></iframe>

_Four simulations, each solved twice. Each side moves ahead when its solver finishes a step, at the speed we measured on the GPU named below. Both sides stop at the same tolerance, and their solutions agree to $2\times10^{-10}$ or better._

These simulations are not in the paper. The fish is a dense problem with 6,144 unknowns, and each time covers factorization and solve but not the assembly of the matrix. The other three are transport problems on a $128^3$ grid with about 2.1 million unknowns. For FP64 GMRES we tried eight restart lengths on the first, a middle, and the last step of each problem and kept the fastest. Over the whole run, CAMPS-Apex is $2.8\times$ faster than GMRES on the swinging plume, $1.7\times$ on the smoke, and $1.2\times$ on the groundwater. The option "against the same tree in FP64" shows how much of the gain comes from low precision, which is about $1.4\times$ here.

CAMPS does not win everywhere. On the $32^3$ and $48^3$ grids of Experiment 4, FP64 GMRES with a tuned restart length is faster than every CAMPS tree, and FP64 CG is faster on the heat equation in Experiment 3.

All timings come from an NVIDIA GeForce RTX 5070 Ti Laptop GPU with PyTorch 2.11 and CUDA 12.8. On this GPU, FP64 arithmetic runs at $1/64$ of the FP32 rate, which favors lower precision. On a datacenter GPU with full-rate FP64, the dense speedups should be smaller. Every method stops when $\|b-Ax\|_2\le10^{-10}\|b\|_2$, checked in FP64. Times are medians of 15 timed solves for dense problems and 10 for sparse problems, after 3 warmup solves.

---

### Experiment 1: Dense, Well-Conditioned Systems

![Entries of a dense test matrix and the singular values of the dense test matrices](../../../images/projects/camps/dense_problem.png)
_The dense test matrices are $A=U\Sigma V^{\mathsf T}$ with random orthogonal $U$ and $V$ and singular values spaced evenly on a log scale. Left: entries of a small example. Right: the singular values for every condition number we use. This experiment uses $\kappa=10^2$._

![Setup and solve time and memory of six methods on dense well-conditioned systems of three sizes](../../../images/projects/camps/dense_wc_time_memory.png)
_Top: setup and solve time. Bottom: memory owned by each solver (operator copies, factors, inverses, and Krylov bases)._

Both FP64 methods spend almost all of their time in the FP64 factorization. CAMPS-Direct replaces it with an FP32 factorization and refines the result in FP64. It is $1.9\times$ faster than the FP64 direct solve at $n=2048$, $4.6\times$ faster at $n=4096$, and $9.6\times$ faster at $n=8192$. CAMPS-Cascade also converges, and its long setup comes from building the inverse that its half-precision child applies. Memory does not drop on this class, because the FP32 child keeps its own copy of the matrix.

| Method ($n=4096$)                    | Setup (ms) | Solve (ms) | Total (ms) | Outer | Relative residual     | Memory (MiB) |
| ------------------------------------ | ---------- | ---------- | ---------- | ----- | --------------------- | ------------ |
| LU$_{64}$ (direct)                   | 121.8      | 2.0        | 123.9      | 1     | $1.0\times10^{-13}$   | 256          |
| FGMRES$_{64}$(LU$_{64}$)             | 121.8      | 4.3        | 126.0      | 1     | $1.1\times10^{-13}$   | 257          |
| CAMPS-Direct [LU$_{32}$]             | 15.3       | 11.4       | **26.7**   | 3     | $8.6\times10^{-13}$   | 256          |
| CAMPS-Krylov [LU$_{32}$]             | 14.5       | 18.4       | 33.0       | 2     | $3.7\times10^{-16}$   | 257          |
| CAMPS-Cascade [INV$_{16}$]           | 458.1      | 23.5       | 481.5      | 1     | $2.6\times10^{-11}$   | 258          |
| CAMPS-Cascade [INV$_{\mathrm{b}16}$] | 458.1      | 39.5       | 497.6      | 1     | $9.2\times10^{-13}$   | 258          |

![Relative residual per iteration of four methods at n = 4096](../../../images/projects/camps/dense_wc_convergence.png)
_Convergence at $n=4096$. Each FP32 correction of CAMPS-Direct cuts the residual by a factor of about $8\times10^{-5}$, so three corrections reach the tolerance._

![Total time against the number of right-hand sides for three methods](../../../images/projects/camps/dense_wc_multirhs.png)
_Several right-hand sides at $n=4096$. CAMPS-Direct stays the fastest method at every block size we tested, up to $k=16$._

---

### Experiment 2: Dense, Ill-Conditioned Systems

We keep $n=2048$ and raise the condition number from $10^4$ to $10^{12}$. Classical analysis says that refinement with an FP32 LU child converges while $\kappa u_{32}\lesssim1$, which is up to about $\kappa\approx1.7\times10^7$.

![Outcome of nine methods at six condition numbers](../../../images/projects/camps/dense_ic_outcomes.png)
_How each method ends at each condition number. Trees whose single child is an FP32 LU factorization fail beyond $\kappa=10^7$. The two trees that can switch to an FP64 child converge everywhere._

![Measured residual ratio per correction against the condition number](../../../images/projects/camps/dense_ic_eta.png)
_The adapter measures the residual ratio $\hat\eta$ of every correction. The measured values follow the classical prediction and cross $1$ between $\kappa=10^7$ and $10^8$. Beyond that point the adapter rejects the FP32 correction._

<iframe src="/projects/camps-3d/index.html?view=limit" title="Interactive 3D chart of the measured residual ratio over condition number and precision" width="100%" height="600"></iframe>

_The same limit for three precisions, all at $n=2048$. Each dot is the largest residual ratio in one measured solve, from this experiment and from Experiment 6. The FP32 child fails at $\kappa=10^8$, and the FP16 and BF16 children fail at $\kappa=10^6$. The gray sheet is the rule of thumb $\kappa u$, where $u$ is the unit roundoff of the child._

![Time to finish at two condition numbers and memory of six methods](../../../images/projects/camps/dense_ic_time_memory.png)
_Time to finish on a log scale, and memory owned by each solver. At $\kappa=10^{10}$, CAMPS-Direct stops after 9 ms and reports that a correction was rejected. The FGMRES-wrapped tree runs for 2.5 s to its iteration limit. The fallback tree converges in 34 ms and pays for its second factorization in memory._

Failure is fast and has a stated cause. For $\kappa\ge10^8$, the acceptance test stops CAMPS-Direct at the first correction that raises the residual. With an FP64 LU factorization as a second child, the adapter uses the FP32 child while its corrections pass and switches after the first rejection. It converges at every condition number. For $\kappa\ge10^8$ it needs three corrections and a solve time of 6 to 7 ms.

![Relative residual per iteration of four CAMPS trees at four condition numbers](../../../images/projects/camps/dense_ic_convergence.png)
_Convergence at four condition numbers. A cross marks a solver that stopped without converging._

---

### Experiment 3: Sparse Symmetric Positive Definite Systems

![The Poisson equation on the unit cube and its seven-point stencil](../../../images/projects/camps/poisson_problem.png)
_The 3D Poisson equation and its seven-point stencil. We use grids of $32^3$, $48^3$, and $64^3$ points, up to $n=262{,}144$ unknowns._

![Mid-plane slices of a heat source and the temperature it produces](../../../images/projects/camps/poisson_solution.png)
_A visual example on the $64^3$ test matrix: a heat source and the steady temperature it produces, on the mid-plane of the cube. This picture uses a smooth source so that the solution can be shown. The timed runs use a random manufactured solution on the same matrix._

![Residual on the mid-plane at the start and after each of three corrections](../../../images/projects/camps/poisson_refinement.png)
_The residual of the same problem after each correction of CAMPS-Direct with an FP32 CG child. Each correction lowers the residual by a factor of about $10^{-4}$ everywhere in the domain._

<iframe src="/projects/camps-3d/index.html?view=residual" title="Interactive 3D view of the residual inside the cube after each correction" width="100%" height="600"></iframe>

_The same solve in the whole cube. Step through the corrections, and use the slider to cut into the cube. The view stores the $64^3$ fields on a $32^3$ grid._

![Solve time and peak memory of six methods on three Poisson grids](../../../images/projects/camps/sparse_spd_time_memory.png)
_Top: solve time. Bottom: peak memory measured by the CUDA allocator during one solve._

CG$_{64}$ is the fastest method on this class, and no CAMPS tree beats it. Every CAMPS tree converges with every correction accepted, and ends at a smaller residual and forward error than CG$_{64}$. CAMPS-Direct peaks at 20.0 MiB on the $64^3$ grid against 14.7 MiB for CG$_{64}$. The trees with FGMRES levels store Krylov bases and need 147 to 211 MiB.

| Method ($64^3$)                 | Solve (ms) | Outer | Matvecs (FP64 / FP32 / FP16) | Peak (MiB) | Forward error        |
| ------------------------------- | ---------- | ----- | ---------------------------- | ---------- | -------------------- |
| CG$_{64}$                       | **97.5**   | 236   | 237 / 0 / 0                  | 14.7       | $4.3\times10^{-9}$   |
| CG$_{64}$(Jacobi$_{64}$)        | 154.2      | 236   | 473 / 0 / 0                  | 18.7       | $4.3\times10^{-9}$   |
| FGMRES$_{64}$(Jacobi$_{64}$)    | 1439.7     | 383   | 781 / 0 / 0                  | 194.7      | $8.1\times10^{-8}$   |
| CAMPS-Direct [CG$_{32}$]        | 217.9      | 3     | 5 / 693 / 0                  | 20.0       | $5.0\times10^{-11}$  |
| CAMPS-Krylov [CG$_{32}$]        | 319.0      | 2     | 13 / 1012 / 0                | 147.0      | $2.6\times10^{-15}$  |
| CAMPS-Cascade [Jacobi$_{16}$]   | 1584.4     | 2     | 13 / 102 / 1518              | 210.5      | $8.8\times10^{-16}$  |

![Residual against cumulative CG iterations for FP64 CG and for CAMPS-Direct](../../../images/projects/camps/sparse_spd_history.png)
_Where CAMPS-Direct loses time at $64^3$. Its three corrections take 345 inner CG iterations against 236 for one CG$_{64}$ solve, and an FP32 iteration is not cheaper on this problem. CAMPS pays off when the FP64 work it replaces is expensive, and a CG iteration here is cheap._

#### Time-Dependent Example: A Moving Heat Source

<video autoplay muted loop playsinline controls width="800" poster="../../../images/projects/camps/heat_transient.jpg" src="../../../images/projects/camps/heat_transient.mp4" aria-label="Temperature on the mid-plane of the cube as a heat source moves on a circle, beside the relative residual of each time step"></video>

_The heat equation $u_t=\Delta u+f$ on the $64^3$ grid, with a source that moves on a circle. Backward Euler turns each time step into one linear system $(I+\lambda A)\,u^{k+1}=u^{k}+\lambda f^{k+1}$, where $A$ is the Poisson matrix of this experiment and $\lambda=\Delta t/h^2=2$. CAMPS-Direct with an FP32 CG child solves every step. Left: the temperature on the mid-plane. Right: the relative residual of each step, recomputed in FP64._

This example is not in the paper. Each frame is one time step, and all 120 steps converge in three corrections with a relative residual between $3.5\times10^{-13}$ and $7.7\times10^{-13}$. The timing agrees with the steady case above. The median step takes 57.9 ms with CAMPS-Direct and 21.4 ms with CG$_{64}$, and the peak memory is 20.0 MiB against 14.0 MiB.

---

### Experiment 4: Sparse Nonsymmetric Systems

![The convection-diffusion equation on the unit cube and its upwind seven-point stencil](../../../images/projects/camps/convdiff_problem.png)
_The 3D convection-diffusion equation and its seven-point stencil. The wind strength $w$ sets how strongly the flow dominates, and a larger $w$ makes the matrix more nonsymmetric._

![Mid-plane slices of a heat source and of the temperature for three wind strengths](../../../images/projects/camps/convdiff_solution.png)
_A visual example on the $32^3$ test matrices: the same heat source carried by the flow at the three wind strengths we test, solved with CAMPS-Cascade. As in Experiment 3, the picture uses a smooth source and the timed runs use a random manufactured solution._

<iframe src="/projects/camps-3d/index.html?view=wind" title="Interactive 3D view of heat carried by the wind" width="100%" height="600"></iframe>

_The same problems in the whole cube. "Moving source" plays the time-dependent example at the end of this section, stored on a $24^3$ grid._

![Solve time and peak memory of four methods on four convection-diffusion problems](../../../images/projects/camps/sparse_nsy_time_memory.png)
_Top: solve time. Bottom: peak memory measured during one solve. GMRES and FGMRES restart every 30 steps here._

CAMPS-Cascade stores the matrix in three precisions, places an adapter at both precision boundaries, and does its innermost products in FP16. It is $1.15$ to $1.59\times$ faster than FP64 GMRES and FGMRES when they restart every 30 steps. Its peak memory is higher than that of both baselines, because it keeps three copies of the matrix and a Krylov basis at each level.

| Method ($48^3$, $w=20$)           | Solve (ms), median [IQR] | Outer | Matvecs (FP64 / FP32 / FP16) | Peak (MiB) |
| --------------------------------- | ------------------------ | ----- | ---------------------------- | ---------- |
| GMRES$_{64}$(Jacobi$_{64}$), restart 30 | 757.0 [749, 783]         | 175   | 364 / 0 / 0                  | 55.7       |
| FGMRES$_{64}$(Jacobi$_{64}$), restart 30 | 792.3 [782, 905]         | 175   | 358 / 0 / 0                  | 82.5       |
| CAMPS-Krylov [FGMRES$_{32}$]      | 1224.9 [1157, 1390]      | 2     | 13 / 538 / 0                 | 100.8      |
| CAMPS-Cascade [Jacobi$_{16}$]     | **535.9** [518, 595]     | 1     | 8 / 31 / 403                 | 90.1       |

![Matrix-vector products per precision for four methods](../../../images/projects/camps/sparse_nsy_products.png)
_Where the work goes at $48^3$. The cascade performs most of its matrix-vector products on 16-bit values._

![Relative residual per outer iteration of three methods](../../../images/projects/camps/sparse_nsy_convergence.png)
_Convergence at $48^3$, $w=20$. The cascade reaches the tolerance in one outer iteration._

#### GMRES with a Tuned Restart Length

A restart length of 30 is a poor choice for these problems. We ran FP64 GMRES again with several restart lengths and kept the fastest one for each problem. We also stored the Krylov vectors of every solver one after another in memory, which makes long restarts faster on large grids.

| Problem                   | GMRES$_{64}$, tuned (ms) | CAMPS-Cascade (ms) | CAMPS-Apex (ms) | GMRES$_{64}$ / Apex |
| ------------------------- | ------------------------ | ------------------ | --------------- | ------------------- |
| Conv.-diff. $32^3$, $w=20$  | **85**                 | 272                | 224             | 0.38                |
| Conv.-diff. $48^3$, $w=20$  | **144**                | 550                | 293             | 0.49                |
| Conv.-diff. $128^3$, $w=20$ | 927                    | 2682               | 926             | 1.00                |
| Conv.-diff. $256^3$, $w=20$ | 13310                  | 30095              | 13355           | 1.00                |
| Transport $48^3$          | 307                      | 873                | 299             | 0.90 to 1.04        |
| Transport $96^3$          | 893                      | 1952               | **595**         | 1.40 to 1.67        |
| Transport $128^3$         | 2191                     | 2807               | **1011**        | 2.09 to 2.36        |

_The transport problems have a turning flow and uneven coefficients. Their rows give medians over three problems and the range of the ratios. A ratio above one means that CAMPS-Apex is faster. CAMPS-Apex is described in Experiment 5._

Tuned GMRES is the fastest method on the small convection-diffusion grids, and CAMPS-Cascade is slower than it on every problem in this table. CAMPS-Apex gains as the grid grows and as the problem gets harder. Lower precision is part of the reason. At $128^3$, it makes the same tree about $1.8\times$ faster.

#### Time-Dependent Example: A Swinging Plume

<video autoplay muted loop playsinline controls width="800" poster="../../../images/projects/camps/plume_transient.jpg" src="../../../images/projects/camps/plume_transient.mp4" aria-label="Temperature on the mid-plane of the cube as a heat source swings across the flow, beside the relative residual of each time step"></video>

_Time-dependent convection-diffusion on the $48^3$ grid at $w=20$, with a source that swings across the flow. Each backward Euler step solves $(I+\lambda A_w)\,u^{k+1}=u^{k}+\lambda f^{k+1}$, where $A_w$ is the matrix of this experiment and $\lambda=0.05$, so the flow carries the heat one grid cell per step. CAMPS-Cascade solves every step with its innermost products in FP16._

This example is not in the paper. All 48 steps converge in one outer iteration with a relative residual near $4\times10^{-12}$. The problem is small and easy, and FP64 GMRES is the better choice for it. The median step takes 91 ms with CAMPS-Cascade and 38 ms with GMRES$_{64}$(Jacobi$_{64}$) at its best restart length, which is 2.

---

### Experiment 5: Comparison with F3R

F3R nests three FGMRES solvers in FP64, FP32, and FP16 and ends in Richardson sweeps. Its precision boundaries are plain casts. We rebuilt the F3R algorithm in our own code with the same kernels, matrices, stopping rule, and Jacobi preconditioner as the CAMPS trees, and tuned all nested solvers with the same procedure. CAMPS-Apex keeps the FP32 and FP16 levels of F3R and replaces its outer FP64 FGMRES with an adapter.

![Solve time and peak memory of six methods on two Poisson and two convection-diffusion problems](../../../images/projects/camps/f3r_time_memory.png)
_Top: solve time. Bottom: peak memory measured during one solve. The outer solver of F3R and FGMRES have a restart length of 30 here._

CAMPS-Apex is as fast as our F3R implementation. In this figure, most of the memory of F3R is space that its outer FGMRES reserves for 30 steps, while it finishes in two or three. With an outer restart length of 3, F3R takes the same steps and needs 26 to 28 MiB at $48^3$, against about 21 MiB for CAMPS-Apex. Thus, CAMPS-Apex saves a factor of about $1.3$, because it stores no FP64 Krylov basis. It also checks every correction at its top edge.

| Method                              | Adapter edges | Poisson $32^3$ (ms) | Poisson $48^3$ (ms) | Conv.-diff. $32^3$ (ms) | Conv.-diff. $48^3$ (ms) | Peak, Poisson $48^3$ (MiB) | Peak, conv.-diff. $48^3$ (MiB) |
| ----------------------------------- | ------------- | ------------------- | ------------------- | ----------------------- | ----------------------- | -------------------------- | ------------------------------ |
| FGMRES$_{64}$(Jacobi$_{64}$)        | 0             | 590.5               | 1050.2              | 449.1                   | 601.2                   | 82.5                       | 82.5                           |
| F3R (our implementation)            | 0             | 216.4               | **351.2**           | 233.7                   | 249.9                   | 72.9                       | 72.9                           |
| CAMPS-Apex                          | 1             | **215.8**           | 353.0               | **218.7**               | **233.7**               | **21.7**                   | **21.4**                       |
| Hybrid (adapter top, cast inside)   | 1             | 370.5               | 628.5               | 336.8                   | 542.3                   | 75.9                       | 80.1                           |
| CAMPS-Cascade                       | 2             | 419.5               | 720.1               | 259.2                   | 448.6                   | 76.5                       | 89.2                           |

![Relative residual per outer iteration on Poisson and convection-diffusion at 48 cubed](../../../images/projects/camps/f3r_convergence.png)
_Convergence at $48^3$. On Poisson, the F3R curve lies on the CAMPS-Apex curve._

---

### Experiment 6: Adapter Placement and the Recursive Bound

![Setup and solve time and memory of six adapter placements at two condition numbers](../../../images/projects/camps/placement_time_memory.png)
_One approximate-inverse child moved across six sets of precision boundaries on dense problems with $n=2048$. Every placement converges for $\kappa\le10^4$, including a single edge from FP64 to FP16 and two nested adapters with no Krylov solver between them._

At $\kappa=10^6$ every FP16 and BF16 child fails and the FP32 child converges. Whether a child works depends on $\kappa$ times its own unit roundoff, which is what the bound for each edge predicts.

![Measured top-edge residual ratio against the number of inner corrections](../../../images/projects/camps/verify_recursion.png)
_A check of the recursive convergence theorem on a chain of FP64, FP32, and FP16 adapters. Each extra inner correction multiplies the top-edge factor by the factor of the lower edge, until it levels off at a floor set by $u_{32}$. The measured factors never exceed the bounds wherever the bounds give a usable number. In all 57 configurations, the final backward error of the root is between $0.43\,u_{64}$ and $0.88\,u_{64}$._

---

### Reproducibility

The code, raw results, operation counts per precision, environment records, and seeds are in the [CAMPS repository](https://github.com/CVC-Lab/CAMPS). Its file `REPRODUCIBILITY.md` links every result file to the command that produced it. Reruns on the same GPU reproduce iteration counts, acceptance decisions, and residuals bit for bit. The full verification suite also passed on an NVIDIA A100 node of the Lonestar6 system at the Texas Advanced Computing Center.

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
