"""Closed surfaces for the dense runs: a flapping bird, and two model molecules."""
import numpy as np


def tip_nodes(nu, k=.55):
    """nu + 1 positions from -1 to 1, closer together at the two wing tips and at the body."""
    x = np.linspace(-1, 1, nu + 1); return x - k * np.sin(2 * np.pi * x) / (2 * np.pi)


def bird(t, nu=128, nv=96):
    """Wings, body, head and tail as one closed surface. Rows run from wing tip to wing tip and
    columns run around the section. x along the wind, y up, z along the wings. One wing beat = 1."""
    s = tip_nodes(nu); e = np.abs(s); a = 2 * np.pi * np.arange(nv + 1) / nv; g = lambda w: np.exp(-(e / w) ** 2)
    round_tip = np.sqrt(np.clip(1 - e ** 5, 0, 1))
    lead = -.17 - .10 * np.sin(np.pi * np.clip(e / .9, 0, 1)) + .42 * np.clip(e - .45, 0, 1) ** 1.4
    chord = (.36 - .10 * e) * round_tip
    front = lead + .5 * (.36 - .10 * e) - .5 * chord - .30 * g(.055); back = front + .30 * g(.055) + chord + .42 * g(.085)
    half = .5 * (back - front); mid = .5 * (back + front); thick = .062 * chord + .075 * g(.085)
    beat = 2 * np.pi * t; root = np.clip((e - .05) / .12, 0, 1); root = root ** 2 * (3 - 2 * root)
    bend = root * (.10 + .50 * np.sin(beat) + .45 * e * np.sin(beat - 1.1)) * np.sign(s)
    ds = np.diff(s); mb = .5 * (bend[1:] + bend[:-1]); c = nu // 2
    y = np.concatenate([[0], np.cumsum(np.sin(mb) * ds)]); z = np.concatenate([[0], np.cumsum(np.cos(mb) * ds)])
    y = y - y[c] - .05 * np.sin(beat); z = z - z[c]
    pitch = -.22 * e * np.cos(beat)
    X = half[:, None] * np.cos(a)[None]; Y = thick[:, None] * np.sin(a)[None] * (1 - .35 * np.cos(a)[None])
    X, Y = X * np.cos(pitch)[:, None] - Y * np.sin(pitch)[:, None], X * np.sin(pitch)[:, None] + Y * np.cos(pitch)[:, None]
    P = np.stack([mid[:, None] + X, y[:, None] + Y * np.cos(bend)[:, None], z[:, None] - Y * np.sin(bend)[:, None]], -1)
    P[0], P[-1] = P[0].mean(0), P[-1].mean(0); return P


def cluster(n, size, seed, pocket=None, gap=2.6):
    """Atom centres of a made-up molecule, in angstrom: random, at least `gap` apart, with a pocket left open."""
    r = np.random.default_rng(seed); out = []
    for _ in range(200000):
        p = r.uniform(-1, 1, 3) * size
        if np.sum((p / size) ** 2) > 1 or (pocket is not None and np.linalg.norm(p - pocket[0]) < pocket[1]): continue
        if all(np.linalg.norm(p - q) >= gap for q in out): out.append(p)
        if len(out) == n: break
    return np.array(out)


def blob_surface(atoms, nu, nv, axis=0, rad=2.6, level=1.0):
    """Gaussian surface around the atoms, seen from the origin (one point per direction)."""
    th = np.pi * np.arange(nu + 1) / nu; a = 2 * np.pi * np.arange(nv + 1) / nv
    d = np.stack([np.repeat(-np.cos(th)[:, None], nv + 1, 1), np.sin(th)[:, None] * np.sin(a)[None], np.sin(th)[:, None] * np.cos(a)[None]], -1)
    f = lambda q: np.exp(-1.6 * (((q[..., None, :] - atoms) ** 2).sum(-1) / rad ** 2 - 1)).sum(-1) - level
    r = np.linspace(0, np.abs(atoms).max() * 2 + 6, 240); v = np.stack([f(d * x) for x in r]); k = len(r) - 1 - np.argmax(v[::-1] > 0, 0)
    lo, hi = r[k], r[np.minimum(k + 1, len(r) - 1)]
    for _ in range(40):
        m = .5 * (lo + hi); up = f(d * m[..., None]) > 0; lo, hi = np.where(up, m, lo), np.where(up, hi, m)
    return d * lo[..., None]
