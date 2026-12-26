Written by `scripts/build_camps_3d.py`. One byte per grid point, z fastest.

- `poisson_residual.bin`: residual on a 32^3 grid at the start and after 1, 2 and 3 corrections, on a log scale (0 is 10^-14, 255 is 1). Each value is the largest of 2^3 points of the 64^3 solve.
- `poisson_temperature.bin`: the solution, as a share of its peak.
- `wind_steady.bin`: steady solutions for w = 2, 20 and 100 on the 32^3 grid, as the square root of the share of each peak.
- `plume.bin`: 48 time steps of the moving source on a 24^3 grid, averaged from the 48^3 solve, as the square root of the share of the peak.
- `meta.json`: residual norms, and the measured residual ratios from the CAMPS results files.

The files of the side-by-side view are gzip streams written by `scripts/camps_race/pack.py`.

- `race_plume.bin`, `race_smoke.bin`, `race_ground.bin`: 48 steps on a 32^3 grid, averaged from the 128^3 solve, as the square root of the share of the peak.
- `race_<name>_mesh.bin`, `race_<name>_color.bin` for `bird`, `dock`, `heart`, `wires` and `swim`: 40 frames of the surface (16-bit integers), and the flow speed, electric potential or charge on it.
- `race.json`: the measured time of every step and solver, in milliseconds.

`results.json` holds the timings, memory, and theory check of the two chart views. It is written by `scripts/build_camps_results.py` from the result files of the CAMPS code repository.
