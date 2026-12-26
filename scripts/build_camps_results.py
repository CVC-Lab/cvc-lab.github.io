"""Data for the charts of the CAMPS page (static/projects/camps-3d, views `results` and `theory`).

Run from the root of the CAMPS code repository (https://github.com/CVC-Lab/CAMPS):

    python <this file> <this repository>/static/projects/camps-3d/data

Every number is read from the result files of that repository. On the sparse nonsymmetric problems,
FP64 GMRES has the fastest of the restart lengths we ran. The runs on the datacenter GPUs used one
restart length, so their charts leave those problems out.
"""
import sys, json, statistics as st
OUT = sys.argv[1]
load = lambda f, d="results": json.load(open(f"{d}/{f}.json", encoding="utf-8"))
recs = lambda f, d="results": load(f, d)["records"]
r3 = lambda v: float(f"{v:.4g}")
med = lambda r, k="solve_ms": r[k]["median"]
GPUS = [("RTX 5070 Ti Laptop", "results"), ("A100 PCIe", "results_gpus/ls6_a100"), ("A100 SXM", "results_gpus/modal_a100"),
        ("H100", "results_gpus/modal_h100"), ("B200", "results_gpus/modal_b200")]
CASCADE16 = "FGMRES64[IR64<-32[FGMRES32[IR32<-16["

def dense(d):
    names = [("LU64 (direct)", "FP64 LU", 0), ("FGMRES64(LU64)", "FP64 LU + FGMRES", 0), ("IR64<-32[LU32] (plain IR)", "CAMPS-Direct", 1),
             ("FGMRES64[IR64<-32[LU32]]", "CAMPS-Krylov", 1), (CASCADE16 + "INV16]]]]", "CAMPS-Cascade", 1)]
    out = []
    for n in (2048, 4096, 8192):
        rr = {r["method"]: r for r in recs("dense_wc", d) if r["n"] == n}
        out.append(dict(name=f"n = {n}", rows=[dict(m=b, c=c, ms=r3(med(rr[a], "setup_ms") + med(rr[a])), mem=r3(rr[a]["memory"]["analytic_total_MiB"])) for a, b, c in names if a in rr]))
    return out

def ill(d):
    names = [("LU64 (direct)", "FP64 LU", 0), ("IR64<-32[LU32] (plain IR)", "CAMPS-Direct", 1), ("FGMRES64[IR64<-32[LU32]]", "CAMPS-Krylov", 1),
             ("IR64<-32[LU32 | LU64 fallback]", "CAMPS-Direct + fallback", 1), ("FGMRES64[IR64<-32[LU32|LU64 fb]|dir(LU64)] (ladder)", "CAMPS-Ladder", 1)]
    why = dict(rejected="correction rejected", stagnated="stopped improving", max_steps="hit the iteration limit")
    out = []
    for k in (4, 6, 7, 8, 10, 12):
        # from 1e10 on, the rows with an FP64 LU come from the runs without pivot boosting, as in the paper
        rr = {r["method"]: r for f in ("dense_ic", "dense_ic_noboost") for r in recs(f, d) if r["problem"].endswith(f"k1e+{k:02d}")}
        out.append(dict(name=k, rows=[dict(m=b, c=c, ms=r3(med(rr[a], "setup_ms") + med(rr[a])), mem=r3(rr[a]["memory"]["analytic_total_MiB"]),
                                           **({} if rr[a]["converged"] else dict(bad=why[rr[a]["status"]]))) for a, b, c in names]))
    return out

def poisson(d):
    names = [("CG64", "FP64 CG", 0), ("IR64<-32[CG32(Jacobi32)] (plain IR)", "CAMPS-Direct", 1), ("FGMRES64[IR64<-32[CG32(Jacobi32)]]", "CAMPS-Krylov", 1),
             (CASCADE16 + "FGMRES16(Jacobi16)]]]]", "CAMPS-Cascade", 1)]
    out = []
    for g in (32, 48, 64):
        rr = {r["method"]: r for r in recs("sparse_spd", d) if r["problem"] == f"poisson3d-g{g}"}
        out.append(dict(name=f"{g}³", rows=[dict(m=b, c=c, ms=r3(med(rr[a])), mem=r3(rr[a]["memory"]["measured_solve_peak_MiB"])) for a, b, c in names]))
    return out

def tuned(groups):
    """groups: list of (case name, problems). Medians over the problems of one case."""
    every = sum((recs(f) for f in ("tuned_small", "tuned_large", "tuned_huge", "tuned_transport")), [])
    short = {r["problem"]: r for r in recs("f3r_memory") if r["outer_restart"] == 3}
    out = []
    for name, probs in groups:
        best = []
        for p in probs:
            rr = {r["method"]: r for r in every if r["problem"] == p}
            g = min((r for m, r in rr.items() if m.startswith("gmres64")), key=med)
            f = dict(rr["f3r"], peak_MiB=short[p]["memory"]["measured_solve_peak_MiB"]) if p in short else rr["f3r"]
            best.append([g, f, rr["cascade"], rr["apex"]])
        rows = [dict(m=m, c=c, ms=r3(st.median(med(b[i]) for b in best)), mem=r3(st.median(b[i]["peak_MiB"] for b in best)))
                for i, (m, c) in enumerate((("FP64 GMRES, tuned", 0), ("F3R (our version)", 2), ("CAMPS-Cascade", 1), ("CAMPS-Apex", 1)))]
        ratio = st.median(med(b[0]) / min(med(b[2]), med(b[3])) for b in best)
        out.append(dict(name=name, rows=rows, ratio=r3(ratio)))
    return out

wind = tuned([("32³, w = 2", ["convdiff3d-g32-w2"]), ("32³, w = 20", ["convdiff3d-g32-w20"]), ("32³, w = 100", ["convdiff3d-g32-w100"])]
             + [(f"{g}³", [f"convdiff3d-g{g}-w20"]) for g in (48, 64, 96, 128, 256)])
flow = tuned([(f"{g}³", [f"transport-g{g}-s{s}" for s in (1, 2, 3)]) for g in (48, 64, 96, 128)])
gpus = []
for name, d in GPUS:
    sparse = dict(flow=flow, wind=wind) if d == "results" else {}
    g = dict(name=name, groups=dict(dense=dense(d), **sparse, ill=ill(d), poisson=poisson(d)))
    for cases in g["groups"].values():
        for c in cases:
            ok = lambda k: min(r["ms"] for r in c["rows"] if r["c"] == k and "bad" not in r)
            c.setdefault("ratio", r3(ok(0) / ok(1)))
    gpus.append(g)
theory = [dict(kappa=int(c["kappa"]), rows=[[r["J1"], r3(r["eta_top_meas"]), r3(r["eta_top_bound"])] for r in c["rows"]])
          for c in load("verify_recursion")["cases"] if c["damp"] == 0.5 and not c["adversarial"] and c["kappa"] < 1000]
json.dump(dict(gpus=gpus, theory=theory), open(f"{OUT}/results.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
for g in gpus:
    print(g["name"], {k: [c["ratio"] for c in v] for k, v in g["groups"].items()})
for t in theory: print(t)
