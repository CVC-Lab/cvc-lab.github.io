"""Water past a swimming fish: one dense system per frame, solved with FP64 LU and with CAMPS-Direct [LU32].

    python swim.py <frames> <out.npz>      (from the root of the CAMPS repository)

Each time covers factorization and solve, and not the assembly of the matrix, which is the same for both."""
import sys, os, time, json
sys.path[:0] = [os.getcwd(), os.path.dirname(os.path.abspath(__file__))]
import numpy as np, torch, physics as P, dense as D
from experiments import instances as I
from experiments.matrices import Problem
from camps.diagnostics import configure_backend
configure_backend(); nu, nv, frames, out = 96, 64, int(sys.argv[1]), sys.argv[2]
B = {"camps": lambda p: I.build_plain_ir_lu32(p, 1e-10), "lu64": lambda p: I.build_lu64_direct(p)}
def timed(f, A, b):
    p = Problem(name="x", kind="dense", n=len(b), A64=A.clone(), b64=b, x_star=b, device=D.DEV, meta={}); torch.cuda.synchronize(); t = time.perf_counter(); r = f(p).solver.solve(b); torch.cuda.synchronize()
    return (time.perf_counter()-t)*1e3, r
ms = {k: [] for k in B}; worst = {k: 0. for k in B}; its = {k: set() for k in B}; diff = 0.; X = []; V = []
for k in range(frames):
    A, b, S, c, n, a, vb, inf = D.system(P.fish, k/frames, nu, nv, freq=1.7); x = {}
    if k == 0: [timed(f, A, b) for f in B.values() for _ in range(2)]
    for q, f in (list(B.items()) if k % 2 else list(B.items())[::-1]):
        t = []
        for _ in range(3): d, r = timed(f, A, b); t.append(d)
        assert r.status.value == "success"; ms[q].append(float(np.median(t))); x[q] = r.correction.double(); its[q].add(int(r.iterations)); worst[q] = max(worst[q], float((b-A@x[q]).norm()/b.norm()))
    diff = max(diff, float((x["camps"]-x["lu64"]).norm()/x["lu64"].norm())); v = D.speed(S, x["camps"], c, n, vb, inf, nu, nv)
    V.append(v.reshape(nu, nv).cpu().numpy().astype(np.float32)); X.append(P.fish(k/frames, nu, nv).astype(np.float32)); del A, S
V, X = np.stack(V), np.stack(X); np.savez_compressed(out, v=V, x=X); json.dump(dict(n=nu*nv, frames=frames, ms=ms, worst=worst, its={k: sorted(v) for k, v in its.items()}, diff=diff), open(out + ".json", "w"))
print("swim", nu*nv, {k: round(float(np.median(v)), 1) for k, v in ms.items()}, "speedup %.2f" % (sum(ms["lu64"])/sum(ms["camps"])), worst, its, "diff %.1e" % diff, "speed %.2f..%.2f" % (V.min(), V.max()))
