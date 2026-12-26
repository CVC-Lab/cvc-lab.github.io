Runs behind the side-by-side view of the CAMPS page (`static/projects/camps-3d`, view `race`).

Run from the root of the [CAMPS repository](https://github.com/CVC-Lab/CAMPS) with a CUDA build of PyTorch, one command at a time so that the runs do not disturb each other:

    python <here>/flows.py plume 128 48 <runs>/plume.npz
    python <here>/flows.py smoke 128 48 <runs>/smoke.npz
    python <here>/flows.py ground 128 48 <runs>/ground.npz
    python <here>/flows.py tissue 128 48 <runs>/tissue.npz
    python <here>/flows.py chip 128 48 <runs>/chip.npz
    python <here>/bodies.py bird 40 <runs>/bird.npz
    python <here>/bodies.py dock 40 <runs>/dock.npz
    python <here>/bodies.py heart 40 <runs>/heart.npz
    python <here>/bodies.py wires 40 <runs>/wires.npz
    python <here>/bodies.py swim 40 <runs>/swim.npz
    python <here>/pack.py <runs> <this repository>/static/projects/camps-3d/data

- `flows.py`: five transport problems. At every step CAMPS and FP64 GMRES get the same right-hand side. GMRES uses the fastest of eight restart lengths over the first, a middle, and the last step. CAMPS uses CAMPS-Apex, or one adapter over FP32 GMRES with the fastest of the same restart lengths, whichever is faster. With CAMPS-Apex, the same tree in FP64 runs too. The plume, smoke, and groundwater runs on the page are from before this choice was added and use CAMPS-Apex. CAMPS-Apex does not converge on the chip at 128^3. The page does not show the tissue and the chip. There, FP64 GMRES was 1.2x and 1.3x faster than CAMPS. Every solver stores each Krylov vector contiguously.
- `bodies.py`: dense problems on moving surfaces, with a new matrix in every frame. The bird and the fish are potential flow with source panels and no wake. `dock` is the electric response of water around two made-up molecules, with one right-hand side per charged atom. `heart` is the potential of 64 sources in a beating heart on a breathing chest, with one right-hand side per source. `wires` is the charge on 24 wires, with one right-hand side per wire. Both sides use the fastest solver of a short list that is timed first. The times leave out the assembly of the matrix.
- `dense.py`, `dock.py`, `shapes.py`, `physics.py`, `trees.py`: the panel method, the molecules, the shapes, the transport operators, and the solvers.
- `heart.py`, `wires.py`: the chest and the wires. `check_exact.py` compares them with exact solutions for spheres and with the known capacitance of a cube.
- `check_sphere.py`: compares the panel method with the exact flow past a sphere.
