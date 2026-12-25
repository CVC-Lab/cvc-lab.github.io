---
title: 'QC PRISM Search'
slug: '/projects/qc-phast-search'
date: '2026-07-24'
---

# QC PRISM Search: Quantum and Classical Query Methods for Finding Rare Dynamical Regimes

**Harsh Milind Tirhekar<sup>1</sup>, Chandrajit Bajaj<sup>1,2</sup>**

<sup>1</sup>Department of Computer Science, College of Natural Sciences, The University of Texas at Austin<br />
<sup>2</sup>Oden Institute for Computational Engineering and Sciences, The University of Texas at Austin

> **New Interactive Companion Page Available:** This paper (v2, unifying and expanding our earlier preprint *QC-PHAST Search*, `arXiv:2607.21995`) now has a full interactive companion page with live rarity/purity explorers, the 55,616-triplet *MaterialsSaddles* blind router, IBM Heron QPU results, and the fault-tolerant reversible ODE / QROM break-even calculator:
>
> **[Open Interactive QC PRISM Search Page &rarr;](/projects/qc-prism-search/)**
>
> **QC PRISM Trilogy:** [Stage 1: Search](/projects/qc-prism-search/) &nbsp;&rarr;&nbsp; [Stage 2: Atlas](/projects/qc-prism-atlas/) &nbsp;&rarr;&nbsp; [Stage 3: Frontier](/projects/qc-prism-frontier/)

[Interactive Project Page](/projects/qc-prism-search/) &nbsp; | &nbsp; [arXiv:2607.21995](https://arxiv.org/abs/2607.21995) &nbsp; | &nbsp; [v1 Paper PDF](/papers/2607.21995v1.pdf)

![QC PRISM Search paper teaser](../../../images/publications/PUB_QC_PRISM_SEARCH.png)

**QC PRISM Search** (*Quantum-Classical Parameter-space Rare-regime Identification, Search, and Mapping*) compares classical and quantum first-hit discovery methods on equal terms inside the same finite candidate library, holding the pool, score rule, acceptance cutoff, exact verifier, and cost accounting fixed across binary labels, smooth scores, explicit equations, and fault-tolerant gate models.

### Highlights of the Expanded Study (arXiv:2607.21995 &amp; npj Quantum Information submission)

- **Four fair feedback and cost regimes (P, S, C, R):** Binary-only access yields a $15.16\times$ classical-to-BBHT query ratio at $M/N = 0.001$; smooth GP scores narrow that margin to $2.24\times$; billed 256-point pilot calibration trims it to $1.36\times$; and $5\%$ static false-positive noise flips the advantage to classical search ($0.29\times$) as purity drops below $2\%$.
- **55,616 real *MaterialsSaddles* transition-state triplets:** Inspecting only a billed 24-query Sobol pilot without task labels, our blind router reaches **93.53%** non-pilot routing accuracy across 750 runs, staying on GP-LCB for aligned battery fast-ion (T1) and oxide catalysis (T2) pools while switching UMA&ndash;DFT mismatch (T3), second-order Morse $k=2$ saddles (T4), and flat ridges (T5) to exact-verifier BBHT.
- **Calibrated 156-qubit IBM Kingston &amp; Marrakesh hardware:** Paired Grover transition-state circuits beat equal-query classical sampling on $5/5$ nonzero-step circuits on both QPUs ($0.370$&ndash;$0.635$ Kingston; $0.321$&ndash;$0.537$ Marrakesh vs. $0.125$&ndash;$0.242$ classical), while six-qubit $ZXZ$ stabilizer readout boosts minimum saddle-prototype separation **$87.93\times$** on Marrakesh and **$34.55\times$** on Kingston over computational-$Z$ readout.
- **Fault-tolerant reversible ODE &amp; QROM resource scaling:** Across 1,104 reversible oracle designs using temporary-AND adders and verified radix-4 Bennett checkpointing, coordinate single-target parity sits at $N^\star \in [10^{16.1}, 10^{18.8}]$, whereas serial unary QROM scales as $\Theta(N^{3/2})$ with no break-even at any pool size.

### Key Figures (v1 Archive)

![QC PRISM regime map](../../../images/projects/qc_phast_search/regime_map.png)

_Regime map showing the scientific target, evidence conditions, and failure modes for finite-pool query search._

![QC PRISM predicate-noise phase diagram](../../../images/projects/qc_phast_search/noise_phase_diagram.png)

_Predicate-only versus BBHT query ratios under false-positive, false-negative, and symmetric noise._

![QC PRISM oracle break-even analysis](../../../images/projects/qc_phast_search/oracle_break_even.png)

_Query-only per-call cost ceiling $\mu^\star$ as oracle and state-preparation costs increase._

### Acknowledgments

This research was supported in part by grants and gifts from the Peter O'Donnell Foundation, The Michael J. Fox Foundation, the Jim Holland-Backcountry Foundation, and the Michael-Connie Rasor Foundation towards curing Parkinson's disease, supporting the QC PRISM Search, Atlas, and Frontier research program. Computational analyses used resources of the Texas Advanced Computing Center (TACC) at The University of Texas at Austin, alongside quantum hardware access provided by IBM Quantum (`ibm_kingston` and `ibm_marrakesh`).

### Citation

```bibtex
@article{tirhekar2026qcprismsearch,
  title   = {QC PRISM Search: Quantum and Classical Query Methods for Finding Rare Dynamical Regimes},
  author  = {Tirhekar, Harsh Milind and Bajaj, Chandrajit},
  journal = {npj Quantum Information (submitted) / arXiv preprint arXiv:2607.21995},
  year    = {2026},
  url     = {https://arxiv.org/abs/2607.21995}
}
```
