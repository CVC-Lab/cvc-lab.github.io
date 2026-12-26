"""Five transport simulations, each step solved by CAMPS-Apex, by the same tree in FP64, and by FP64 GMRES.

    python flows.py <name> <grid> <steps> <out.npz>      (from the root of the CAMPS repository)

Backward Euler: (C + dt L) u_new = C u_old + dt f, where C is the heat capacity (1 in all but the chip). At every step the solvers get the same right-hand side,
one after the other, and stop at ||b - M u|| <= 1e-10 ||b||. The residual is recomputed in FP64.
Every solver stores each Krylov vector contiguously. GMRES uses the restart length with the smallest total
time over the first, a middle, and the last step.
"""
import sys, os, time, json
sys.path[:0] = [os.getcwd(), os.path.dirname(os.path.abspath(__file__))]
import numpy as np, torch, scipy.sparse as sp, physics as P, trees as TR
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
C = 1.; loss = 0.; extra = {}
name, g, steps, out = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
if name == "plume":
    vel = [np.zeros((g+1, g, g)), np.ones((g, g+1, g)), np.zeros((g, g, g+1))]; D = 1/20.; time_end = 1.6
    src = lambda k: P.blob(g, (.5, .12, .5 + .22*np.sin(2*np.pi*k/(steps/2))), .04)
if name == "smoke":
    vel = P.room_air(g); D = .004; time_end = .5; still = P.blob(g, (.5, .3, .12), .05); src = lambda k: still
if name == "ground":
    vel = P.darcy(P.rock(g), cg); D = .004; time_end = 1.2; still = P.blob(g, (.5, .12, .55), .05); src = lambda k: still*(k <= steps*.4)
if name == "chip":
    # air = 1. Aluminium stores 2000 times more heat per volume than air and conducts 9000 times better
    metal, w = P.heat_sink(g); solid = np.repeat(metal[:, None], g, 1); PE = 2000.; C0 = np.where(solid, 2000., 1.); D = np.where(solid, 9000., 1.)/PE
    vel = [np.zeros((g+1, g, g)), np.repeat(w[:, None], g+1, 1), np.zeros((g, g, g+1))]; time_end = float(os.environ.get("CHIP_T", 150.))
    X, Y, Z = P.centers(g); core = [((abs(X-a) < .13) & (abs(Y-b) < .13) & (Z < .05)).astype(float) for a, b in ((.27, .27), (.73, .73), (.27, .73), (.73, .27))]
    src = lambda k: sum(c*((k-1)*8//steps % 4 == i or (k-1)*8//steps % 4 == (i+1) % 4 and k > steps//2) for i, c in enumerate(core)); C = T(C0); extra["metal"] = metal
if name == "tissue":
    tubes = P.vessels(); m = P.inside(g, tubes); vel = P.darcy(np.where(m, 1., 2e-4), cg); D = np.where(m, .002, .004); time_end = float(os.environ.get("TISSUE_T", .5)); loss = .3
    inlet = m*P.blob(g, (.5, .05, .5), .04); src = lambda k: inlet*(k <= steps*.35); extra["tubes"] = np.array([np.r_[a, b, r] for a, b, r in tubes])
dt = time_end/steps; M = (sp.diags(np.broadcast_to(1. if name != "chip" else C0.ravel(), g**3) + dt*loss) + dt*P.transport(g, vel, D)).tocsr()
if name == "chip": s0 = float(C0.max()); M = M/s0; C = C/s0; dt = dt/s0          # one scale for the whole system keeps the entries in the FP16 range
p = prob(M)
_csr = torch.sparse_csr_tensor(*[torch.tensor(a, device=DEV) for a in (M.indptr.astype(np.int64), M.indices.astype(np.int64), M.data)], size=M.shape)
def timed(s, b):
    torch.cuda.synchronize(); t = time.perf_counter(); r = s.solve(b); torch.cuda.synchronize(); return (time.perf_counter()-t)*1e3, r
f0 = dt*T(src(1)); tune = {}; apex = I.build_camps_ir_f3r_body(p, TOL, m2=10, m3=5, sweeps=2).solver
RESTARTS = (2, 3, 5, 8, 10, 14, 20, 30)
def tuned(make, B, tag):
    """Total time over the right-hand sides B for every restart length. A failure costs 1e9 ms."""
    t = {}
    for r in RESTARTS:
        s = make(r); timed(s, B[0]); t[r] = 0.
        for b in B:
            q = [timed(s, b) for _ in range(2)]; t[r] += min(x[0] for x in q) if q[0][1].status.value == "success" else 1e9
            if t[r] >= 1e9: break
    print(name, g, tag, {k: round(v) if v < 1e9 else "fails" for k, v in t.items()}, flush=True); return t
G = lambda r: I.build_gmres64_jacobi(p, TOL, r, 4000).solver
# right-hand sides of the first, a middle, and the last step, from a run with a solver that converges here
first = [dt*T(src(1))]; walk = TR.ir_sparse(p, 20) if name in ("chip", "tissue") else apex
u = torch.zeros_like(f0); B = []
for k in range(1, steps+1):
    b = C*u + dt*T(src(k)); q = walk.solve(b); assert q.status.value == "success", (k, q.status); u = q.correction.double()
    if k in (1, steps//2, steps): B.append(b)
tune = tuned(G, B, "FP64 GMRES"); best = min(tune, key=tune.get)
# CAMPS gets the same choice: Apex, or one adapter over FP32 GMRES with any of the restart lengths
t32 = tuned(lambda r: TR.ir_sparse(p, r), B, "CAMPS [GMRES32]"); q = [timed(apex, b) for b in B[:1]*2 + B]; ta = sum(x[0] for x in q[2:]) if all(x[1].status.value == "success" for x in q) else 1e9
b32 = min(t32, key=t32.get); print(name, g, "CAMPS-Apex", round(ta) if ta < 1e9 else "fails", "-> restart", best, "| tree", "apex" if ta <= t32[b32] else f"gmres32 r{b32}", flush=True)
if os.environ.get("TUNE_ONLY"): sys.exit()
tree = "apex" if ta <= t32[b32] else f"gmres32 r{b32}"
S = {"camps": apex, "tree64": MC.apex(p, mixed=False)["solver"]} if tree == "apex" else {"camps": TR.ir_sparse(p, b32)}
S["gmres64"] = G(best)
for s in S.values(): timed(s, f0)
u = torch.zeros_like(f0); ms = {k: [] for k in S}; its = {k: [] for k in S}; resid = {k: [] for k in S}; diff = 0.; F = []; k4 = g//32
for k in range(1, steps+1):
    b = C*u + dt*T(src(k)); x = {}; order = list(S) if k % 2 else list(S)[::-1]
    for q in order:
        t, r = timed(S[q], b); assert r.status.value == "success", (q, k, r.status); x[q] = r.correction.double(); ms[q].append(t); its[q].append(int(r.iterations)); resid[q].append(float((b - _csr @ x[q]).norm()/b.norm()))
    u = x["camps"]; diff = max(diff, *[float((x[q]-u).norm()/u.norm()) for q in S if q != "camps"])
    F.append(u.reshape(32, k4, 32, k4, 32, k4).mean((1, 3, 5)).permute(0, 2, 1).cpu().numpy())      # [across, up, along the flow]
F = np.stack(F); meta = dict(name=name, grid=g, steps=steps, dt=dt, restart=best, tree=tree, tune=tune, tune32=t32, tune_apex=ta, ms=ms, its=its, diff=diff, worst={k: max(v) for k, v in resid.items()}, umin=float(F.min()))
np.savez_compressed(out, u=F.astype(np.float32), **extra); json.dump(meta, open(out + ".json", "w"))
med = {k: float(np.median(v)) for k, v in ms.items()}; tot = {k: sum(v)/1e3 for k, v in ms.items()}
print(name, tree, {k: round(v) for k, v in med.items()}, "totals s", {k: round(v, 1) for k, v in tot.items()}, "speedup", {k: round(v/tot["camps"], 2) for k, v in tot.items()}, "diff %.1e" % diff, meta["worst"], {k: (min(v), max(v)) for k, v in its.items()}, "umin %.1e umax %.2e" % (F.min(), F.max()), flush=True)
