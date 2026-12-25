"""Data for the 3D views in static/projects/camps-3d.

Run from the root of the CAMPS code repository (https://github.com/CVC-Lab/CAMPS) with a CUDA
build of PyTorch:

    python <this file> <this repository>/static/projects/camps-3d/data

The matrices and the solvers are those of the experiments. The right-hand sides are smooth heat
sources, so that the solutions can be drawn. The measured residual ratios come from
results/dense_ic.json and results/placement.json.
"""
import sys, os, json
import numpy as np, torch, scipy.sparse as sp
sys.path.insert(0, os.getcwd())
from experiments import instances as I
from experiments.matrices import Problem, sparse_problem, _convdiff3d_csr
DEV = torch.device("cuda"); TOL = 1e-10; out = {}; meta = {}

def src(g, c, w):
    t = (np.arange(g) + 1.0) / (g + 1.0)
    X, Y, Z = np.meshgrid(t, t, t, indexing="ij")
    return np.exp(-((X-c[0])**2 + (Y-c[1])**2 + (Z-c[2])**2) / (2*w**2))
T = lambda a: torch.tensor(a.reshape(-1), dtype=torch.float64, device=DEV)
def rel(A, x, b):
    r = b - A @ x; return r, float(np.linalg.norm(r) / np.linalg.norm(b))

g = 64; p = sparse_problem("poisson", g, DEV, seed=300 + g); b = src(g, (.5,.5,.5), .07)
res = [np.abs(b)]; norms = [1.0]
for k in (1, 2, 3):
    s = I.build_plain_ir_cg32(p, tol=TOL, ir_max=k).solver.solve(T(b)); x = s.correction.cpu().numpy()
    r, rr = rel(p.A64, x, b.reshape(-1)); res.append(np.abs(r).reshape(g, g, g)); norms.append(rr)
    print("poisson", k, s.status.value, "%.3e" % rr)
out["poisson_u"] = x.reshape(g, g, g); out["poisson_res"] = np.stack(res); meta["poisson_res_norms"] = norms

g = 32; U = []; meta["wind"] = []
for w in (2., 20., 100.):
    p = sparse_problem("convdiff", g, DEV, w=w, seed=400 + g); b = src(g, (.5,.5,.22), .06)
    s = I.build_camps_sparse_hierarchy(p, tol=TOL, restart=30, maxiter=1500, half_dtype=torch.float16).solver.solve(T(b))
    x = s.correction.cpu().numpy(); _, rr = rel(p.A64, x, b.reshape(-1)); U.append(x.reshape(g, g, g))
    meta["wind"].append(dict(w=w, status=s.status.value, outer=int(s.iterations), res=rr)); print(meta["wind"][-1])
out["wind_u"] = np.stack(U)

g, w, lam, spp, per = 48, 20., .05, 48, 5
M = (sp.eye(g**3, format="csr") + lam * _convdiff3d_csr(g, w)).tocsr(); M.sort_indices()
z = torch.zeros(g**3, dtype=torch.float64, device=DEV)
p = Problem(name="plume", kind="sparse", n=g**3, A64=M, b64=z, x_star=z, device=DEV, meta={"spd": False, "nnz": int(M.nnz)})
S = I.build_camps_sparse_hierarchy(p, tol=TOL, restart=30, maxiter=1500, half_dtype=torch.float16).solver
u = z; F = []; R = []; O = []
for k in range(per * spp):
    th = 2*np.pi*((k+1) % spp)/spp; b = u + lam * T(src(g, (.5, .5+.2*np.sin(th), .12), .04)); s = S.solve(b); u = s.correction.to(torch.float64)
    assert s.status.value == "success"
    if k >= (per-1)*spp:
        x = u.cpu().numpy(); R.append(rel(M, x, b.cpu().numpy())[1]); O.append(int(s.iterations)); F.append(x.reshape(g, g, g).astype(np.float32))
out["plume_u"] = np.stack(F); meta["plume_res"] = R; meta["plume_outer"] = O
print("plume", len(F), "max res %.2e" % max(R), "outer", sorted(set(O)))
# ---- pack to 8 bits ----
F, M, repo, dest = out, meta, ".", sys.argv[1]
u8 = lambda a: np.clip(np.rint(a*255), 0, 255).astype(np.uint8)
def blocks(a, k):
    g = a.shape[-1]//k; return a.reshape(*a.shape[:-3], g, k, g, k, g, k)
DEC = 14
r = blocks(F["poisson_res"], 2).max(axis=(-1, -3, -5)); mx = [float(v.max()) for v in F["poisson_res"]]
u8(1 + np.log10(np.maximum(r, 1e-30))/DEC).tofile(dest + "/poisson_residual.bin")
t = blocks(F["poisson_u"], 2).mean(axis=(-1, -3, -5)); u8(t/t.max()).tofile(dest + "/poisson_temperature.bin")
w = F["wind_u"]; u8(np.sqrt(np.maximum(w, 0)/w.max(axis=(1, 2, 3), keepdims=True))).tofile(dest + "/wind_steady.bin")
p = blocks(F["plume_u"], 2).mean(axis=(-1, -3, -5)); u8(np.sqrt(np.maximum(p, 0)/p.max())).tofile(dest + "/plume.bin")
U = dict(FP32=2.0**-24, FP16=2.0**-11, BF16=2.0**-8); lg = lambda v: round(float(np.log10(v)), 4)
load = lambda n: json.load(open(f"{repo}/results/{n}.json"))["records"]
def pts(recs, method):
    d = {}
    for q in recs:
        if q["method"] == method: d.setdefault(q["problem_meta"]["kappa"], q)
    return [dict(logk=round(np.log10(k)), ratio=q["adapter_levels"]["depth0"]["eta_hat_max"], ok=q["converged"]) for k, q in sorted(d.items())]
ic, pl = load("dense_ic"), load("placement")
S = [dict(child="FP32 LU factorization", logu=lg(U["FP32"]), points=pts(ic, "IR64<-32[LU32] (plain IR)")),
     dict(child="FP32 inverse", logu=lg(U["FP32"]), points=pts(pl, "FGMRES64[IR64<-32[INV32]]")),
     dict(child="FP16 inverse", logu=lg(U["FP16"]), points=pts(pl, "FGMRES64[IR64<-16[INV16]]")),
     dict(child="BF16 inverse", logu=lg(U["BF16"]), points=pts(pl, "FGMRES64[IR64<-b16[INVb16]]"))]
meta = dict(poisson=dict(g=32, decades=DEC, max=mx, norms=M["poisson_res_norms"]), wind=dict(g=32, runs=M["wind"]),
            plume=dict(g=24, frames=48, res=M["plume_res"]), limit=dict(formats=[dict(name=k, logu=lg(v)) for k, v in U.items()], series=S))
json.dump(meta, open(dest + "/meta.json", "w"), indent=1)
