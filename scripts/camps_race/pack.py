"""Pack the side-by-side runs for the web view.   python pack.py <folder with the runs> <data folder>"""
import sys, os, json, gzip, numpy as np
src, dst = sys.argv[1:3]
def put(name, a):
    with open(f"{dst}/{name}", "wb") as f: f.write(gzip.compress(a.tobytes(), 9, mtime=0))
    print(name, os.path.getsize(f"{dst}/{name}")//1024, "KiB")
TEXT = dict(
    plume="A heat source swings across a steady wind.",
    smoke="Fresh air enters low on the left and leaves high on the right, and it swirls through the room with the smoke.",
    ground="A spill lasts for the first part of the run, and the groundwater carries it through rock of uneven permeability.",
    swim="Water flows past a fish that bends as it swims. The shape changes in every frame, so every frame needs a new dense matrix with 6144 unknowns.")
out = {}
for k in ("plume", "smoke", "ground"):
    m = json.load(open(f"{src}/{k}.npz.json")); u = np.maximum(np.load(f"{src}/{k}.npz")["u"], 0)
    put(f"race_{k}.bin", np.rint(255*np.sqrt(u/u.max())).astype(np.uint8))
    out[k] = dict(g=32, steps=m["steps"], rate=max(1, round(sum(m["ms"]["camps"])/9000)), text=TEXT[k], restart=m["restart"], ms={q: [round(t, 1) for t in v] for q, v in m["ms"].items()})
m = json.load(open(f"{src}/swim.npz.json")); z = np.load(f"{src}/swim.npz"); X, V = z["x"], z["v"]; q = 20000
a, b, c, d = X[0, :-1, :-1], X[0, 1:, :-1], X[0, 1:, 1:], X[0, :-1, 1:]; n = np.cross(c-a, d-b); mid = (a+b+c+d)/4
axis = np.stack([mid[..., 0], mid[..., 1]*0, mid[..., 2].mean(1, keepdims=True).repeat(mid.shape[1], 1)], -1)
top = float(np.ceil(V.max()*10)/10); put("race_swim_mesh.bin", np.rint(X[:, ::2, ::2]*q).astype("<i2"))
v = V.reshape(len(V), V.shape[1]//2, 2, V.shape[2]//2, 2).mean((2, 4)); put("race_swim_speed.bin", np.rint(255*v/top).astype(np.uint8))
out["swim"] = dict(nu=v.shape[1], nv=v.shape[2], steps=len(V), rate=1, scale=2.7/q, top=top, front=-1 if ((mid-axis)*n).sum() > 0 else 1, text=TEXT["swim"], ms={k: [round(t, 2) for t in w] for k, w in m["ms"].items()})
json.dump(out, open(f"{dst}/race.json", "w"), indent=1)
