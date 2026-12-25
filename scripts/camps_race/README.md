Runs behind the side-by-side view of the CAMPS page (`static/projects/camps-3d`, view `race`).

Run from the root of the [CAMPS repository](https://github.com/CVC-Lab/CAMPS) with a CUDA build of PyTorch, one command at a time so that the runs do not disturb each other:

    python <here>/flows.py plume 128 48 <runs>/plume.npz
    python <here>/flows.py smoke 128 48 <runs>/smoke.npz
    python <here>/flows.py ground 128 48 <runs>/ground.npz
    python <here>/swim.py 40 <runs>/swim.npz
    python <here>/pack.py <runs> <this repository>/static/projects/camps-3d/data

- `flows.py`: three transport problems. At every step CAMPS-Apex, the same tree in FP64, and FP64 GMRES get the same right-hand side. GMRES uses the fastest of eight restart lengths over the first, a middle, and the last step. Every solver stores each Krylov vector contiguously.
- `swim.py`: potential flow past a bending body, with source panels and no wake. The body moves, so each frame has a new dense matrix. The times cover factorization and solve.
- `check_sphere.py`: compares the panel method with the exact flow past a sphere.
