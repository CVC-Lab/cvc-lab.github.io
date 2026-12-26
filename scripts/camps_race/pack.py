"""Pack the side-by-side runs for the web view.   python pack.py <folder with the runs> <data folder>"""
import sys, os, json, gzip, numpy as np
src, dst = sys.argv[1:3]
def put(name, a):
    with open(f"{dst}/{name}", "wb") as f: f.write(gzip.compress(a.tobytes(), 9, mtime=0))
    print(name, os.path.getsize(f"{dst}/{name}")//1024, "KiB")
TEXT = dict(
    bird="Air flows past a bird that beats its wings. The shape changes in every frame, so every frame needs a new dense matrix with {n:,} unknowns.",
    dock="A small molecule moves into the pocket of a larger one while the atoms vibrate. Every frame solves for the response of the water to each of {rhs} charged atoms.",
    swim="Water flows past a fish that bends as it swims. Every frame needs a new dense matrix with {n:,} unknowns.",
    heart="The heart beats while the lungs fill, so the shape changes in every frame. Every frame solves for {rhs} sources in the heart, and the colors show their combined signal on the skin.",
    wires="The wires of a chip shift as a layout tool would move them. Every frame solves for the charge on {rhs} wires, one wire at a time, and the colors show a signal that steps from wire to wire.",
    chip="Four processor cores switch on and off under a metal heat sink, and air blows between the fins. The tree with an FP16 part does not converge on this problem, so CAMPS uses FP32 GMRES inside.",
    tissue="Blood carries a dose of a drug through branching vessels, and the drug spreads into the tissue around them. CAMPS uses FP32 GMRES inside, which was its fastest tree here.",
    plume="A heat source swings across a steady wind.",
    smoke="Fresh air enters low on the left and leaves high on the right, and it swirls through the room with the smoke.",
    ground="A spill lasts for the first part of the run, and the groundwater carries it through rock of uneven permeability.")
tree = lambda s: "CAMPS, BF16 child" if "b16" in s else "CAMPS, FP16 child" if "16" in s else "CAMPS-Direct"
label = lambda s: "FP64 LU" if s.startswith("lu") else "FP64 GMRES"
rate = lambda s: 1 if 3 < s < 14 else max(1, round(s/9)) if s >= 14 else 1/round(4/s) if s < 2 else 1
have = lambda ks: [k for k in ks if os.path.exists(f"{src}/{k}.npz")]          # runs that are not there are left out
out = {}
for k in have(("bird", "dock", "heart", "wires", "swim")):
    m = json.load(open(f"{src}/{k}.npz.json")); z = np.load(f"{src}/{k}.npz"); V = z["v"]; parts, mesh, col, p0 = [], [], [], 0
    X = [z[f"x{i}"] for i in range(len(z.files) - 1)]; every = np.concatenate([x.reshape(-1, 3) for x in X]); mid = (every.max(0) + every.min(0))/2; size = np.abs(every - mid).max(); q = 30000/size
    signed = k in ("dock", "heart", "wires"); lo, hi = (-1, 1) if signed else (0, 2.5 if k == "bird" else 2.); C = V/np.quantile(np.abs(V[:, :80*64] if k == "heart" else V), dict(dock=.97, heart=.985, wires=.97)[k]) if signed else V
    for x in X:
        nu, nv = x.shape[1] - 1, x.shape[2] - 1; a, b, c, d = x[0, :-1, :-1], x[0, 1:, :-1], x[0, 1:, 1:], x[0, :-1, 1:]; n = np.cross(c-a, d-b); y = (a+b+c+d)/4
        vol = (y*n).sum()                                    # its sign says which way the panels face
        parts.append([nu//2, nv//2, -1 if vol > 0 else 1]); mesh.append(np.rint((x[:, ::2, ::2] - mid)*q).reshape(len(x), -1)); v = C[:, p0:p0+nu*nv].reshape(len(x), nu//2, 2, nv//2, 2).mean((2, 4)); p0 += nu*nv
        col.append(np.rint(255*np.clip((v - lo)/(hi - lo), 0, 1)).reshape(len(x), -1))
    put(f"race_{k}_mesh.bin", np.concatenate(mesh, 1).astype("<i2")); put(f"race_{k}_color.bin", np.concatenate(col, 1).astype(np.uint8))
    out[k] = dict(parts=parts, steps=m["frames"], scale={"wires": 1.35, "heart": 1.42}.get(k, 1.55)/30000, rate=rate(sum(m["ms"]["camps"])/1e3), left=label(m["base"]), right=tree(m["tree"]), text=TEXT[k].format(**m), solvers=[m["base"], m["tree"]], ms={a: [round(t, 2) for t in w] for a, w in m["ms"].items()})
for k in have(("chip", "tissue", "plume", "smoke", "ground")):
    m = json.load(open(f"{src}/{k}.npz.json")); z = np.load(f"{src}/{k}.npz"); u = np.maximum(z["u"], 0)
    put(f"race_{k}.bin", np.rint(255*np.sqrt(np.minimum(u/np.quantile(u, .9999), 1))).astype(np.uint8))
    out[k] = dict(g=u.shape[1], steps=m["steps"], rate=max(1, round(sum(m["ms"]["camps"])/9000)), left="FP64 GMRES", right="CAMPS, FP32 child" if "32" in m.get("tree", "apex") else "CAMPS-Apex", text=TEXT[k], restart=m["restart"], ms={q: [round(t, 1) for t in v] for q, v in m["ms"].items()}, **({"tubes": z["tubes"].round(4).tolist()} if "tubes" in z.files else {}))
json.dump(out, open(f"{dst}/race.json", "w"), indent=1)
