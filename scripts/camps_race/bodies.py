"""Dense runs: a swimming fish, a flapping bird, two molecules that meet, a beating heart in a chest, and the wires
of a chip. One new matrix per frame.

    python bodies.py <swim | bird | dock | heart | wires> <frames> <out.npz>      (from the root of the CAMPS repository)

Each time covers everything after the assembly of the FP64 matrix: conversion, factorization, and solve.
Both sides use the fastest of several solvers over three frames. The FP64 solvers are LU (for several
right-hand sides) and GMRES with several restart lengths, with and without diagonal scaling. The bird and
the fish have a constant diagonal, so scaling changes nothing there. The CAMPS trees are one adapter over FP32 LU, or over GMRES in FP32, FP16 or BF16.
"""
import sys, os, time, json
sys.path[:0] = [os.getcwd(), os.path.dirname(os.path.abspath(__file__))]
import numpy as np, torch, physics as P, dense as D, shapes, trees as T, dock, heart, wires
from camps.diagnostics import configure_backend
configure_backend(); name, frames, out = sys.argv[1], int(sys.argv[2]), sys.argv[3]
one = lambda f: lambda A, b: f(T.problem(A, b)).solve(b).correction
many = name in ("dock", "heart", "wires")                              # several right-hand sides
if many:
    base = {"lu64": one(T.lu64), **{f"gmres64 r{m}": (lambda A, b, m=m: T.block_gmres64(A, b, m)[0]) for m in (10, 30, 60)}}
    base.update({f"gmres64 r{m} diagonal": (lambda A, b, m=m: T.block_gmres64(A/A.diagonal(), b, m)[0]/A.diagonal()[:, None]) for m in (30, 60)})
    tree = {"direct [LU32]": one(T.direct32)}
else:
    base = {f"gmres64 r{m}": one(lambda p, m=m: T.gmres64(p, m)) for m in (5, 10, 15, 20, 30)}
    tree = {**{f"direct [GMRES32 {t:.0e}]": one(lambda p, t=t: T.ir(p, torch.float32, t)) for t in (1e-2, 1e-3, 1e-5)},
            "direct [GMRES16]": one(lambda p: T.ir(p, torch.float16, 1e-2)), "direct [GMRESb16]": one(lambda p: T.ir(p, torch.bfloat16, 1e-2))}
SHAPE = dict(swim=(P.fish, 1.7), bird=(shapes.bird, .6)); nu, nv = 128, 96
if name == "dock":
    grids = ((96, 64), (64, 32)); rng = np.random.default_rng(11); pocket = np.array([13., 0, 0])
    A0 = shapes.cluster(170, np.array([13., 11, 11]), 3, (pocket, 7.5)); B0 = shapes.cluster(16, np.array([4.6, 3.6, 3.6]), 5, gap=2.2)
    wave = [(rng.normal(size=q.shape), rng.uniform(0, 2*np.pi, q.shape), rng.integers(1, 4, q.shape)) for q in (A0, B0)]
    # 48 charged atoms in the protein and all 16 atoms of the ligand. The pocket is negative and the ligand positive
    near = np.linalg.norm(A0 - pocket, axis=1); pick = np.concatenate([np.argsort(near)[:14], 14 + rng.permutation(len(A0) - 14)[:34]]); pick[14:] = np.argsort(near)[pick[14:]]
    q = np.concatenate([np.where(np.arange(48) < 14, -.35, rng.choice([-.5, .5], 48)), rng.choice([.1, .35], 16)])
    def scene(k):
        t = k/frames; w = [a + .3*g*np.sin(2*np.pi*f*t + p) for a, (g, p, f) in zip((A0, B0), wave)]
        turn = .9*(1 - np.cos(2*np.pi*t))/2; c, s = np.cos(turn), np.sin(turn); far = np.array([18.2 + 13*(1 + np.cos(2*np.pi*t))/2, 5*(1 + np.cos(2*np.pi*t))/2, 0])
        XA = shapes.blob_surface(w[0], *grids[0]); XB = shapes.blob_surface(w[1], *grids[1]) @ np.array([[c, s, 0], [-s, c, 0], [0, 0, 1]]).T + far
        return [XA, XB], np.concatenate([w[0][pick], w[1] @ np.array([[c, s, 0], [-s, c, 0], [0, 0, 1]]).T + far])
def frame(k):
    """Matrix, right-hand side(s), the surfaces, and a function that turns the solution into colours."""
    if name == "dock":
        X, atoms = scene(k); A, g, S, c, n, a, r, at = dock.system(X, atoms); u = torch.tensor(q, device=D.DEV); assert float(r.min()) > .8
        return A, g, X, lambda x: 4*np.pi*560.7*(dock.surface_potential(S, x, r) @ u)            # in units of kT/e at 298 K
    if name == "heart":
        X, cond, at, d, d0 = heart.scene(k/frames); A, g, S, c, n, a, u = heart.system(X, cond, at, d); w = torch.tensor(heart.beat(k/frames, d0), device=D.DEV)
        return A, g, X, lambda x: heart.potential(S, x, u) @ w
    if name == "wires":
        X = wires.layout(k/frames); A, b, c, a = wires.system(X); w = torch.tensor(wires.signal(k/frames, len(X)), device=D.DEV)
        return A, b, X, lambda x: x @ w
    f, freq = SHAPE[name]; A, b, S, c, n, a, vb, inf = D.system(f, k/frames, nu, nv, freq=freq)
    return A, b, [f(k/frames, nu, nv)], lambda x: D.speed(S, x, c, n, vb, inf, nu, nv)
def timed(f, A, b):
    torch.cuda.synchronize(); t = time.perf_counter(); x = f(A, b); torch.cuda.synchronize(); return (time.perf_counter()-t)*1e3, x.double()
worst = lambda A, x, b: float(((b - A @ x).norm(dim=0)/b.norm(dim=0)).max())
tune = {}; look_only = "LOOK" in os.environ                            # LOOK=1 draws the frames and times nothing
for k in () if look_only else (0, frames//4, frames//2):
    A, b, _, look = frame(k); del look, _; torch.cuda.empty_cache()
    for m, f in {**base, **tree}.items():
        g = [timed(f, A, b) for _ in range(3)]; ok = worst(A, g[-1][1], b) <= 1.01e-10; tune[m] = tune.get(m, 0.) + (min(v[0] for v in g[1:]) if ok else 1e9); del g
    del A, b
B, C = (next(iter(tree)),)*2 if look_only else (min(base, key=tune.get), min(tree, key=tune.get)); base.update(tree if look_only else {}); print(name, {k: round(v/3, 1) if v < 1e8 else "fails" for k, v in tune.items()}, "->", B, "|", C, flush=True)
S = {"camps": tree[C], "fp64": base[B]}; ms = {k: [] for k in S}; bad = {k: 0. for k in S}; diff = 0.; XX, V = None, []
for k in range(frames):
    A, b, X, look = frame(k); x = {}
    for m in (list(S) if k % 2 else list(S)[::-1]):
        t = [];
        for _ in range(1 if look_only else 3): d, x[m] = timed(S[m], A, b); t.append(d)
        ms[m].append(float(np.median(t))); bad[m] = max(bad[m], worst(A, x[m], b)); assert bad[m] <= 1.01e-10, (m, k, bad[m])
    diff = max(diff, float((x["camps"]-x["fp64"]).norm()/x["fp64"].norm())); V.append(look(x["camps"]).cpu().numpy().astype(np.float32)); XX = XX or [[] for _ in X]
    for l, y in zip(XX, X): l.append(y.astype(np.float32))
    rhs = b.shape[1] if many else 1; del A, b, look, x; torch.cuda.empty_cache()
V = np.stack(V); np.savez_compressed(out, v=V, **{f"x{i}": np.stack(l) for i, l in enumerate(XX)})
json.dump(dict(name=name, n=V.shape[1], rhs=rhs, frames=frames, base=B, tree=C, tune=tune, ms=ms, worst=bad, diff=diff), open(out + ".json", "w"))
print(name, "n", V.shape[1], {k: round(float(np.median(v)), 1) for k, v in ms.items()}, "speedup %.2f" % (sum(ms["fp64"])/sum(ms["camps"])), bad, "diff %.1e" % diff, "colours", np.quantile(V, [0, .01, .5, .99, 1]).round(2), flush=True)
