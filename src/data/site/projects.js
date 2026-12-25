/**
 * Project data for the CVC website
 * This file contains all research projects
 */

const perennialLearningTitle =
  'The Physics, Information, and Computation of Perennial Learning: Kolmogorov Complexity, Information Distance and Port-Hamiltonian Thermodynamics'
const triModalGeneTherapyTitle =
  'A Novel Tri-Modal Viral–Ultrasound Gene-Delivery Therapy Protocol for Lysosomal Neurodegeneration via Stochastic Model Optimization with Uncertainty Quantification and Generalizability'
const triModalSensitivityAuditTitle =
  'A Prior-Robust Sensitivity and Factorial-Necessity Analysis of Tri-Modal Viral-Ultrasound Gene Delivery for Lysosomal Neurodegeneration'
const parkinsonsHealthcareAiTitle = "AI4PD: Parkinson's Disease"
const pianoDigitalTwinTitle = 'Piano Digital Twin'
const skiJumperDigitalTwinTitle = 'Ski Jumper Digital Twin'

module.exports = [
  {
    name: 'QC PRISM Frontier',
    description:
      'Stage 3 of QC PRISM: interactive discovery and co-oriented continuation of hidden transition manifolds linking parameter space to physical state space across nonlinear oscillators, chemical Turing patterns, 50-dimensional rotated domains, and 156-qubit superconducting quantum processors.',
    img_name: 'publications/PUB_QC_PRISM_FRONTIER',
    link: '/projects/qc-prism-frontier/',
    tags: ['Dynamical Systems', 'Quantum Computing', 'Scientific ML', 'Continuation'],
    themes: ['AI for Science'],
    date: '2026-12-16',
  },
  {
    name: 'QC PRISM Atlas',
    description:
      'Stage 2 of QC PRISM: budgeted active mapping of dynamical regimes and transition boundaries pairing an adaptive box tree with a split-invariant witness ledger, phase-registered cross-regime waveform interpolation, and an 800-run ten-policy benchmark.',
    img_name: 'publications/PUB_QC_PRISM_ATLAS',
    link: '/projects/qc-prism-atlas/',
    tags: ['Dynamical Systems', 'Active Learning', 'Scientific ML', 'Bifurcations'],
    themes: ['AI for Science'],
    date: '2026-12-14',
  },
  {
    name: 'QC PRISM Search',
    description:
      'Stage 1 of QC PRISM: fair classical-versus-quantum query, noise-purity, and fault-tolerant reversible-oracle benchmarks for first-hit rare-regime discovery across nonlinear oscillators, 55,616 MaterialsSaddles transition states, and 156-qubit IBM Heron processors.',
    img_name: 'publications/PUB_QC_PRISM_SEARCH',
    link: '/projects/qc-prism-search/',
    tags: ['Dynamical Systems', 'Quantum Computing', 'Scientific ML'],
    themes: ['AI for Science'],
    date: '2026-12-12',
  },
  {
    name: 'C-PHAST',
    description:
      'Compositional port-Hamiltonian world models that share learned component energy laws through lossless ports for zero-shot quadruped transfer, power-grid reconfiguration, and real Boston Dynamics Spot causal physics.',
    img_name: 'publications/PUB_CPHAST',
    link: '/projects/cphast/',
    tags: ['World Models', 'Port-Hamiltonian', 'Robotics', 'Scientific ML'],
    themes: ['World Models', 'AI for Science'],
    date: '2026-12-03',
  },
  {
    name: 'CAMPS',
    description:
      'Composable adapters that connect linear solvers across floating-point precisions, with checked corrections and timing and memory results on GPUs.',
    img_name: 'publications/PUB_CAMPS',
    link: '/projects/camps/',
    tags: ['Scientific Computing', 'Numerical Linear Algebra'],
    themes: ['AI for Science'],
    date: '2026-11-26',
  },
  {
    name: 'Motion Code',
    description:
      'Sparse stochastic-process learning for classifying and forecasting noisy time series, with interpretable informative timestamps.',
    img_name: 'publications/PUB_Motion_Code',
    link: '/projects/motion-code/',
    tags: ['Scientific ML', 'Time Series'],
    themes: ['AI for Science'],
    date: '2024-11-25',
  },
  {
    name: 'Gait Twin',
    description:
      'A wearable port-Hamiltonian digital twin of gait, with explicit measurement requirements for recovering walking mechanics.',
    img_name: 'project_tiles/gait_twin',
    link: '/projects/gait-twin/',
    tags: ['Human Motion', 'Wearable Sensing'],
    themes: ['World Models', 'Healthcare AI'],
    date: '2026-11-03',
  },
  {
    name: 'LieSPHGP: Stochastic Port-Hamiltonian Gaussian Processes',
    description:
      'Learning noisy dynamics on Lie groups with structured Gaussian processes, with prediction, control, and interactive results.',
    img_name: 'publications/PUB_LieSPHGP',
    link: 'https://thribhuvanrapolu.github.io/liesphgp/',
    tags: ['Scientific ML', 'Structured Dynamics', 'Control'],
    themes: ['World Models', 'AI for Science'],
    date: '2026-11-07',
  },
  {
    name: 'PD Research Companion',
    description:
      'Two 2026 manuscripts on Parkinson disease: longitudinal validity gates and signed dopaminergic asymmetry, with outcome-blind patient dossiers.',
    img_name: 'projects/pd_research_companion/companion_thumbnail',
    link: '/projects/pd-research-companion/',
    tags: ['Health AI/ML', 'Clinical Imaging'],
    themes: ['Healthcare AI'],
    date: '2026-08-30',
  },
  {
    name: 'MICCAI 2026 Posterior-Aware Motor Phenotyping',
    description:
      'Posterior-aware Bayesian motor-state phenotyping from MDS-UPDRS-III with DaTSCAN, MRI, and BioFIND validation.',
    img_name: 'projects/posterior_aware_pd_phenotyping/miccai_2026_posterior_aware_thumbnail',
    link: '/projects/posterior-aware-pd-phenotyping-miccai/',
    tags: ['Health AI/ML', 'Clinical Imaging'],
    themes: ['Healthcare AI'],
    date: '2026-08-16',
  },
  {
    name: 'DEDRECON',
    description:
      'Real-time anomaly detection for hyperspectral video using encoder-decoder models that fuse spectral and motion cues.',
    img_name: 'projects/Projects_Deep Encoder-Decoder',
    link: '/projects/dedrecon',
    tags: ['Computer Vision', 'Scientific ML'],
    themes: ['AI for Science'],
    date: '2020-09-01',
  },
  {
    name: 'Video Imputation',
    description:
      'Methods for repairing missing or corrupted video frames during streaming, compression, and super-resolution.',
    img_name: 'project_tiles/video_imputation_crop',
    link: '/projects/video-imputation',
    tags: ['Computer Vision'],
    themes: ['AI for Science'],
    date: '2021-11-01',
  },
  {
    name: 'MCE-VAE',
    description:
      'A variational learning framework for discovering stable latent clusters in transformed data.',
    img_name: 'project_tiles/mce_vae',
    link: '/projects/mce-vae',
    tags: ['Scientific ML'],
    themes: ['AI for Science'],
    date: '2021-11-15',
  },
  {
    name: 'Sample Complexity',
    description:
      'Theory and algorithms for reinforcement learning that achieve better performance with fewer samples.',
    img_name: 'project_tiles/sample_complexity_2',
    link: '/projects/sample-complexity',
    tags: ['Reinforcement Learning'],
    themes: ['World Models'],
    date: '2021-09-28',
  },
  {
    name: 'Optimal Control',
    description:
      'Computational methods for solving optimal control problems through Hamiltonian system dynamics.',
    img_name: 'project_tiles/optimal_control_2',
    link: '/projects/optimal-control',
    tags: ['Scientific ML', 'Reinforcement Learning'],
    themes: ['World Models'],
    date: '2020-11-11',
  },
  {
    name: 'Adversarial Cloaking',
    description:
      'Adversarial patches for 3D human meshes that hide people from machine vision systems.',
    img_name: 'project_tiles/adversarial_cloaking_crop',
    link: '/projects/adversarial-cloaking',
    tags: ['Computer Vision', 'Scientific ML'],
    themes: ['AI for Science'],
    date: '2020-09-01',
  },
  {
    name: 'Camera ISP',
    description:
      'Learning-based image signal processing for removing heterogeneous artifacts in camera pipelines.',
    img_name: 'project_tiles/isp_crop',
    link: '/projects/camera-isp',
    tags: ['Computer Vision'],
    themes: ['AI for Science'],
    date: '2020-09-01',
  },
  // {
  //   name: "Dynamic Mode Decomposition",
  //   description:
  //     "Using compressive sensing and variational inference to side-step the traditional DMD analysis",
  //   img_name: "project_tiles/dmd",
  //   link: "/projects/dmd",
  //   tags: ["Scientific ML"],
  //   date: "2021-11-16",
  // },
  {
    name: 'Angstrom',
    description:
      'Multi-resolution geometric data structures for scientific computing and large-scale spatial analysis.',
    img_name: 'project_tiles/angstrom',
    link: '/projects/angstrom',
    tags: ['Scientific ML'],
    themes: ['AI for Science'],
    date: '2020-09-01',
  },
  {
    name: 'Spectre',
    description:
      'Fast spectral and geometric processing with data structures and prediction methods that come with guarantees.',
    img_name: 'project_tiles/spectre_logo',
    link: '/projects/spectre',
    tags: ['Scientific ML'],
    themes: ['AI for Science'],
    date: '2020-09-01',
  },
  {
    name: 'Generative Material Design',
    description: 'Generative models for designing new materials from limited labeled data.',
    img_name: 'project_tiles/generative_material_logo',
    link: '/projects/generative-material-design',
    tags: ['Scientific ML'],
    themes: ['AI for Science'],
    date: '2020-09-01',
  },
  // {
  //   name: "Shape Optimization",
  //   description:
  //     "Inverse generative modeling for stealth and cloaking devices using meta-materials",
  //   img_name: "project_tiles/shape_logo",
  //   link: "/projects/shape-optimization",
  //   tags: ["Scientific ML", "Computer Vision"],
  //   date: "2020-09-01",
  // },
  {
    name: 'Rank-ordered Search-and-Score',
    description:
      'Multi-agent reinforcement learning for finding important regions in gigapixel images quickly.',
    img_name: 'project_tiles/search_n_score',
    link: '/projects/search-n-score',
    tags: ['Reinforcement Learning'],
    themes: ['World Models'],
    date: '2020-09-01',
  },
  {
    name: 'Physics-informed Neural Networks',
    description:
      'Physics-informed neural networks for solving PDEs while respecting governing physical constraints.',
    img_name: 'project_tiles/robust_pinns',
    link: '/projects/robust-pinns',
    tags: ['Scientific ML'],
    themes: ['AI for Science'],
    date: '2021-10-26',
  },
  {
    name: 'Theoretical Bound for OCF Algorithm',
    description: 'Theory for understanding when and why optimal control flow algorithms work.',
    img_name: 'project_tiles/theoretical_bound',
    link: '/projects/theoretical-bound',
    tags: ['Reinforcement Learning'],
    themes: ['World Models'],
    date: '2023-08-07',
  },
  {
    name: 'Real Time Processing of Hyperspectral Video',
    description:
      'Real-time machine learning for analyzing hyperspectral video streams as they are captured.',
    img_name: 'project_tiles/intelligent_ml',
    link: 'https://cvc-lab.github.io/afc-website/',
    tags: ['Computer Vision'],
    themes: ['AI for Science'],
    date: '2023-12-01',
  },
  {
    name: 'Dueling Neural ODEs',
    description: 'Stable neural ODE methods for learning forward and adjoint dynamics together.',
    img_name: 'project_tiles/dueling_neural_odes',
    link: '/projects/neuralode',
    tags: ['Scientific ML'],
    themes: ['AI for Science'],
    date: '2023-11-21',
  },
  {
    name: parkinsonsHealthcareAiTitle,
    description:
      "AI4PD: patient-specific AI for Parkinson's disease. The program hub, with the patient portal, the digital-twin approach, clinician workflow, evidence, and partners.",
    img_name: 'projects/ai4pd/ai4pd-architecture-figure1',
    link: '/projects/ai4pd/',
    tags: ['Healthcare AI'],
    themes: ['Healthcare AI'],
    featuredRank: 3,
    date: '2026-06-12',
  },
  {
    name: 'OC Protein Side-Chain and Folding',
    description: 'Continuous reinforcement learning for protein side-chain packing and folding.',
    img_name: 'project_tiles/protein_sidechain',
    link: '/projects/protein-sidechain',
    tags: ['Reinforcement Learning'],
    themes: ['AI for Science'],
    date: '2024-09-12',
  },
  {
    name: 'Night-time Aerial Material Segmentation',
    description:
      'Night-time aerial material segmentation that combines hyperspectral sensing with RGB imagery.',
    img_name: 'projects/Project_Night-time Aerial',
    link: '/projects/aerial-material-segmentation',
    tags: ['Computer Vision'],
    themes: ['AI for Science'],
    date: '2024-09-12',
  },
  {
    name: 'Dynamic Belief Games',
    description:
      'Decision-making models for rapid response in dynamic and adversarial communication networks.',
    img_name: 'project_tiles/dynamic_belief_games',
    link: '/projects/dynamic-belief-games',
    tags: ['Reinforcement Learning', 'Scientific ML'],
    themes: ['World Models'],
    date: '2025-04-08',
  },
  {
    name: pianoDigitalTwinTitle,
    description:
      'A performer-instrument world model for multimodal piano skill, structured dynamics, and safe personalized training.',
    img_name: 'projects/piano_digital_twin/piano_digital_twin_hero',
    link: '/projects/piano-digital-twin',
    tags: ['Scientific ML', 'Human Motion'],
    themes: ['World Models'],
    date: '2026-07-19',
  },
  {
    name: skiJumperDigitalTwinTitle,
    description:
      'A physics-aware digital twin for phase-dependent ski-jump trajectories, aerodynamic posture, and landing safety.',
    img_name: 'project_tiles/ski_jumper_overview_crop',
    link: '/projects/ski-jumper-digital-twin',
    tags: ['Scientific ML', 'Simulation'],
    themes: ['World Models'],
    date: '2026-07-13',
  },
  {
    name: 'SHASTRA',
    description:
      'Collaborative tools for geometric modeling, simulation, visualization, and design on networked systems.',
    img_name: 'project_tiles/shastra',
    link: '/projects/shastra',
    tags: ['Scientific ML', 'Computer Vision'],
    themes: ['AI for Science'],
    date: '2020-09-01',
  },
  {
    name: 'DiDi: Data Intensive Display Intensive Computing',
    description:
      'Archived CVC project on data-intensive, display-intensive visualization for very large scientific datasets and multi-tiled display environments.',
    img_name: 'project_tiles/angstrom',
    link: 'https://web.archive.org/web/20061118080456/http://cvcweb.ices.utexas.edu:80/cvc/projects/DiDi/index.php',
    tags: ['Scientific ML', 'Computer Vision'],
    themes: ['AI for Science'],
    date: '2004-01-01',
  },
  {
    name: 'VisualEyes',
    description:
      'Archived CVC project on visual environments, domain modeling, auralization, and interrogative visualization for scientific data.',
    img_name: 'project_tiles/shastra',
    link: 'https://web.archive.org/web/20061118080859/http://cvcweb.ices.utexas.edu:80/cvc/projects/VisualEyes/index.php',
    tags: ['Scientific ML', 'Computer Vision'],
    themes: ['AI for Science'],
    date: '2004-01-01',
  },
  {
    name: 'Subsurface Flow Modeling',
    description:
      'Computational models for simulating and visualizing subsurface flow in complex geological formations.',
    img_name: 'projects/Project_Subsurface Flow Modeling',
    link: '/projects/subsurface-modeling',
    tags: ['Reinforcement Learning', 'Scientific ML'],
    themes: ['AI for Science'],
    date: '2024-10-20',
  },
  {
    name: 'GRL-SNAM',
    description:
      'Geometric reinforcement learning for navigation and mapping in unknown environments.',
    img_name: 'projects/Project_GRL-SNAM',
    link: '/projects/grl-snam',
    tags: ['Reinforcement Learning', 'Scientific ML'],
    themes: ['World Models'],
    featuredRank: 2,
    date: '2026-01-01',
  },
  {
    name: 'PHAST',
    description:
      'A Port-Hamiltonian neural architecture for stable long-horizon forecasting in dynamical systems.',
    img_name: 'project_tiles/phast',
    link: '/projects/phast',
    tags: ['Scientific ML'],
    themes: ['World Models'],
    featuredRank: 1,
    date: '2026-02-19',
  },
  {
    name: 'Material-Aware Hamiltonian Risk Fields',
    description:
      'A context-energy term that makes a port-Hamiltonian navigation policy activate evasive maneuvers only when the local scene admits a safer feasible route.',
    img_name: 'projects/Learning Material-Aware Hamiltonian_Thumbnail',
    link: '/projects/material-aware-hamiltonian-risk-fields',
    tags: ['Reinforcement Learning', 'Scientific ML'],
    themes: ['World Models'],
    date: '2026-05-07',
  },
  {
    name: 'Event-Triggered Hamiltonian Optimization',
    description:
      'SHAPE, a port-Hamiltonian optimizer that treats stagnation as a control event to hunt for better minima under a fixed evaluation budget.',
    img_name: 'projects/When Descent Is Too Stable_Thumbnail',
    link: '/projects/event-triggered-hamiltonian-optimization',
    tags: ['Scientific ML'],
    themes: ['AI for Science'],
    date: '2026-05-07',
  },
  {
    name: 'Dynamic Metric Space Maintenance',
    description:
      'A self-balancing dynamic octree giving logarithmic-time updates and queries in evolving metric spaces, without rebuilding as distributions shift.',
    img_name: 'publications/PUB_Rapid Multi-kernel Estimation',
    link: '/projects/dynamic-metric-space-octree',
    tags: ['Scientific ML'],
    themes: ['AI for Science'],
    date: '2025-09-01',
  },
  {
    name: '4DRecons',
    description:
      'Complete textured deforming 3D models from a single RGB-D sequence, using 4D neural implicit surfaces with deformation and topology regularizations.',
    img_name: 'publications/PUB_4drecons',
    link: '/projects/4drecons',
    tags: ['Computer Vision'],
    themes: ['World Models'],
    date: '2024-06-14',
  },
  {
    name: perennialLearningTitle,
    description:
      'Perennial learning framework using Kolmogorov complexity, information distance, and port-Hamiltonian dynamics for safe continual adaptation.',
    img_name: 'publications/PUB_Perennial Learning',
    link: '/projects/perennial-learning-kolmogorov',
    tags: ['Scientific ML'],
    themes: ['World Models', 'AI for Science'],
    date: '2026-04-01',
  },
  {
    name: triModalSensitivityAuditTitle,
    description:
      'A four-part audit of the tri-modal GM2 model: under corrected priors, enzyme kinetics, not BBB entry, dominate, and focused ultrasound is practically negligible by day 365.',
    img_name: 'project_tiles/tri_modal_sensitivity_audit',
    link: '/projects/tri-modal-sensitivity-audit',
    tags: ['Health AI/ML', 'Scientific ML'],
    themes: ['Healthcare AI', 'AI for Science'],
    date: '2026-09-22',
  },
  {
    name: triModalGeneTherapyTitle,
    description:
      'Computationally optimized tri-modal AAV-T4, SP2, and focused ultrasound protocol for lysosomal neurodegeneration with stochastic uncertainty quantification.',
    img_name: 'project_tiles/tri_modal_gene_therapy',
    link: '/projects/tri-modal-gene-therapy',
    tags: ['Health AI/ML', 'Scientific ML'],
    themes: ['Healthcare AI', 'AI for Science'],
    date: '2026-05-19',
  },
  {
    name: 'Scalable Risk-Averse Well-Placement',
    description: 'Scalable risk-aware optimization for choosing well placements in shale fields.',
    img_name: 'publications/PUB_Scalable Risk-Averse',
    link: '/projects/scalable-risk-averse-well-placement',
    tags: ['Scientific ML'],
    themes: ['AI for Science'],
    date: '2026-01-01',
  },
  {
    name: 'Computer Algebra Meets Hamiltonian Geometry',
    description:
      'Symbolic computation for deriving, simplifying, and visualizing Hamiltonian and Lie-Poisson dynamical systems.',
    img_name: 'publications/PUB_Computer Algebra',
    link: '/projects/computer-algebra-hamiltonian-geometry',
    tags: ['Scientific ML'],
    themes: ['AI for Science'],
    date: '2025-11-15',
  },
  {
    name: 'Scalable Robust Bayesian Co-Clustering',
    description:
      'Variational co-clustering for discovering robust row and column structure in noisy, sparse, and high-dimensional data.',
    img_name: 'publications/PUB_Compositional ELBOs',
    link: '/projects/scalable-robust-bayesian-co-clustering',
    tags: ['Scientific ML'],
    themes: ['AI for Science'],
    date: '2024-09-12',
  },
  {
    name: 'Differential and Pointwise Control RL',
    description:
      'Sample-efficient reinforcement learning that combines differential control updates with pointwise trajectory corrections.',
    img_name: 'projects/Project_Differential and Pointwise Control',
    link: '/projects/differential-and-pointwise-control-rl',
    tags: ['Reinforcement Learning', 'Scientific ML'],
    themes: ['World Models'],
    date: '2025-12-01',
  },
]
