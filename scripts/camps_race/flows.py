"""Three transport simulations, each step solved by CAMPS-Apex, by the same tree in FP64, and by FP64 GMRES.

    python flows.py <name> <grid> <steps> <out.npz>      (from the root of the CAMPS repository)

Backward Euler: (I + dt L) u_new = u_old + dt f. At every step the solvers get the same right-hand side,
one after the other, and stop at ||b - M u|| <= 1e-10 ||b||. The residual is recomputed in FP64.
Every solver stores each Krylov vector contiguously. GMRES uses the restart length with the smallest total
time over the first, a middle, and the last step.
"""
import sys, os, time, json
sys.path[:0] = [os.getcwd(), os.path.dirname(os.path.abspath(__file__))]
import numpy as np, torch, scipy.sparse as sp, physics as P
from experiments import instances as I, matched_controls as MC
from experiments.matrices import Problem
from camps.diagnostics import configure_backend
from camps.gmres import GMRESSolver
from camps.fgmres import FGMRESSolver
GMRESSolver.contiguous_basis = FGMRESSolver.contiguous_basis = True
configure_backend(); DEV = torch.device("cuda"); TOL = 1e-10
T = lambda a: torch.tensor(np.ascontiguousarray(a).reshape(-1), dtype=torch.float64, device=DEV)
def prob(M, spd=False):
    M = M.tocsr(); M.sort_indices(); z = torch.zeros(M.shape[0], dtype=torch.float64, device=DEV)
    return Problem(name="run", kind="sparse", n=M.shape[0], A64=M, b64=z, x_star=z, device=DEV, meta={"spd": spd, "nnz": int(M.nnz)})
def cg(A, b):
    r = I.build_cg64(prob(A, True), tol=1e-12, maxiter=20000, jacobi=True).solver.solve(T(b)); print("pressure", r.status.value, r.iterations, flush=True); return r.correction.cpu().numpy()
name, g, steps, out = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
if name == "plume":
    vel = [np.zeros((g+1, g, g)), np.ones((g, g+1, g)), np.zeros((g, g, g+1))]; D = 1/20.; time_end = 1.6
    src = lambda k: P.blob(g, (.5, .12, .5 + .22*np.sin(2*np.pi*k/(steps/2))), .04)
if name == "smoke":
    vel = P.room_air(g); D = .004; time_end = .5; still = P.blob(g, (.5, .3, .12), .05); src = lambda k: still
if name == "ground":
    vel = P.darcy(P.rock(g), cg); D = .004; time_end = 1.2; still = P.blob(g, (.5, .12, .55), .05); src = lambda k: still*(k <= steps*.4)
dt = time_end/steps; M = (sp.eye(g**3, format="csr") + dt*P.transport(g, vel, D)).tocsr(); p = prob(M)
_csr = torch.sparse_csr_tensor(*[torch.tensor(a, device=DEV) for a in (M.indptr.astype(np.int64), M.indices.astype(np.int64), M.data)], size=M.shape)
def timed(s, b):
    torch.cuda.synchronize(); t = time.perf_counter(); r = s.solve(b); torch.cuda.synchronize(); return (time.perf_counter()-t)*1e3, r
f0 = dt*T(src(1)); tune = {}; apex = I.build_camps_ir_f3r_body(p, TOL, m2=10, m3=5, sweeps=2).solver
u = torch.zeros_like(f0); B = []
for k in range(1, steps+1):
    b = u + dt*T(src(k)); u = apex.solve(b).correction.double()
    if k in (1, steps//2, steps): B.append(b)
for r in (2, 3, 5, 8, 10, 14, 20, 30):
    s = I.build_gmres64_jacobi(p, TOL, r, 4000).solver; timed(s, B[0]); tune[r] = 0.
    for b in B:
        q = [timed(s, b) for _ in range(2)]; tune[r] += min(x[0] for x in q) if q[0][1].status.value == "success" else 1e9
best = min(tune, key=tune.get); print(name, g, "restart", {k: round(v) for k, v in tune.items()}, "->", best, flush=True)
S = {"camps": apex, "tree64": MC.apex(p, mixed=False)["solver"], "gmres64": I.build_gmres64_jacobi(p, TOL, best, 4000).solver}
for s in S.values(): timed(s, f0)
u = torch.zeros_like(f0); ms = {k: [] for k in S}; its = {k: [] for k in S}; resid = {k: [] for k in S}; diff = 0.; F = []; k4 = g//32
for k in range(1, steps+1):
    b = u + dt*T(src(k)); x = {}; order = list(S) if k % 2 else list(S)[::-1]
    for q in order:
        t, r = timed(S[q], b); assert r.status.value == "success", (q, k, r.status); x[q] = r.correction.double(); ms[q].append(t); its[q].append(int(r.iterations)); resid[q].append(float((b - _csr @ x[q]).norm()/b.norm()))
    u = x["camps"]; diff = max(diff, *[float((x[q]-u).norm()/u.norm()) for q in ("tree64", "gmres64")])
    F.append(u.reshape(32, k4, 32, k4, 32, k4).mean((1, 3, 5)).permute(0, 2, 1).cpu().numpy())      # [across, up, along the flow]
F = np.stack(F); meta = dict(name=name, grid=g, steps=steps, D=D, dt=dt, restart=best, tune=tune, ms=ms, its=its, diff=diff, worst={k: max(v) for k, v in resid.items()}, umin=float(F.min()))
np.savez_compressed(out, u=F.astype(np.float32)); json.dump(meta, open(out + ".json", "w"))
med = {k: float(np.median(v)) for k, v in ms.items()}; tot = {k: sum(v)/1e3 for k, v in ms.items()}
print(name, {k: round(v) for k, v in med.items()}, "totals s", {k: round(v, 1) for k, v in tot.items()}, "speedup vs gmres %.2f tree64 %.2f" % (tot["gmres64"]/tot["camps"], tot["tree64"]/tot["camps"]), "diff %.1e" % diff, meta["worst"], {k: (min(v), max(v)) for k, v in its.items()}, "umin %.1e umax %.2e" % (F.min(), F.max()), flush=True)
