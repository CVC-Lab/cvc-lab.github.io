"""Potential of a beating heart on a breathing chest (surface charge method).

Each surface separates two conductivities. The potential is u = g + (single layer of the charge s), where g is
the potential of the sources in a heart that fills all space. Continuity of the current gives, on every surface,
((si + so) / (2 (so - si)) I - K) s = dg/dn. Outside the chest so = 0. That row has a constant left null vector,
and a rank-one term fixes the total charge."""
import numpy as np, torch, dense as D
from dock import join
F64 = dict(dtype=torch.float64, device=D.DEV)
CHEST, LUNG, HEART = .2, .05, .6                                       # S/m


def system(surfaces, cond, sites, dirs, inner=HEART):
    """surfaces[0] is the outer one. cond = (inside, outside) for each surface. One right-hand side per dipole."""
    K, S, c, n, a = join(surfaces); N = len(a); i = torch.arange(N, device=D.DEV); K.neg_(); K[i, i] = 0.; diag = torch.zeros(N, **F64); k0 = 0; first = None
    for X, (si, so) in zip(surfaces, cond):
        m = (X.shape[0] - 1) * (X.shape[1] - 1); b = slice(k0, k0 + m); first = first or b
        K[i[b], i[b]] = -.5 - (a[b] @ K[b, b]) / a[b]; diag[b] = (si + so) / (2 * (so - si)); k0 += m
    A = -K; A[i, i] += diag; A[first, first] += a[first] / a[first].sum()
    p, e = torch.tensor(sites, **F64), torch.tensor(dirs, **F64); d = c[:, None] - p[None]; r = d.norm(dim=-1); de, dn, ne = (d * e[None]).sum(-1), (d * n[:, None]).sum(-1), n @ e.T
    f = 1 / (4 * np.pi * inner); return A, f * (ne / r ** 3 - 3 * de * dn / r ** 5), S, c, n, a, f * de / r ** 3


def potential(S, s, g): return g - S @ s


def tube(prof, nv, nu):
    """Closed surface from a function of the height t in [0, 1] that returns centre (x, y, z) and half widths (x, z)."""
    th = np.pi * np.arange(nu + 1) / nu; t = (1 - np.cos(th)) / 2; t = .55 * t + .45 * np.arange(nu + 1) / nu; al = 2 * np.pi * np.arange(nv + 1) / nv
    c, w = prof(t); q = lambda v, p: np.sign(v) * np.abs(v) ** p; ca, sa = q(np.cos(al), .85), q(np.sin(al), .85)
    return np.stack([c[0][:, None] + w[0][:, None] * ca, np.repeat(c[1][:, None], nv + 1, 1), c[2][:, None] + w[1][:, None] * sa], -1)


def chest(breath, nu=80, nv=64):
    """Torso from hips to neck. x to the side, y up, z to the front. Units: decimetre."""
    def prof(t):
        y = -3.1 + 6.6 * t; knots = [0, .015, .05, .15, .33, .55, .70, .78, .84, .885, .93, .98, 1]
        wide = np.interp(t, knots, [0, .75, 1.32, 1.62, 1.42, 1.72, 1.98, 1.95, 1.55, .85, .60, .52, 0]); deep = np.interp(t, knots, [0, .5, .85, 1.02, .95, 1.16, 1.18, 1.05, .85, .66, .56, .48, 0])
        soft = lambda v: np.where((t > .06) & (t < .95), np.convolve(np.pad(v, 2, mode="edge"), [.1, .25, .3, .25, .1], "valid"), v); up = np.exp(-((t - .6) / .16) ** 2)
        return (0 * t, y, .10 * up * breath), (soft(wide) * (1 + .035 * breath * up), soft(deep) * (1 + .10 * breath * up))
    return tube(prof, nv, nu)


def ellipsoid(mid, half, nu=32, nv=32, tilt=0., taper=0.):
    th = np.pi * np.arange(nu + 1) / nu; al = 2 * np.pi * np.arange(nv + 1) / nv; y = -np.cos(th)[:, None] * np.ones(nv + 1); w = np.sin(th)[:, None] * (1 + taper * y)
    P = np.stack([w * np.cos(al) * half[0], y * half[1], w * np.sin(al) * half[2]], -1); c, s = np.cos(tilt), np.sin(tilt)
    return P @ np.array([[c, -s, 0], [s, c, 0], [0, 0, 1.]]).T + np.array(mid)


def scene(t, m=64):
    """Surfaces, conductivities, and m dipoles near the wall of the heart that point outward. One beat and one breath = 1."""
    br = (1 - np.cos(2 * np.pi * t)) / 2; sq = 1 - .13 * np.exp(-((t - .42) / .13) ** 2); L = 1 + .10 * br
    heart = lambda f, *g: ellipsoid((.28, .30 - .10 * br, .28), (.47 * sq * f, .60 * sq * f, .45 * sq * f), *g, tilt=.6, taper=.22)
    X = [chest(br), ellipsoid((-1.02, .75, -.05), (.52 * L, 1.02 * L, .66 * L), taper=-.25), ellipsoid((1.17, .82, -.12), (.42 * L, .95 * L, .60 * L), taper=-.25), heart(1.)]
    k = np.arange(m) + .5; y = 1 - 2 * k / m; ph = k * np.pi * (1 + 5 ** .5); w = np.sqrt(1 - y * y); d = np.stack([w * np.cos(ph), y, w * np.sin(ph)], 1)
    c, s = np.cos(.6), np.sin(.6); R = np.array([[c, -s, 0], [s, c, 0], [0, 0, 1.]]).T; p = np.stack([d[:, 0] * (1 + .22 * d[:, 1]) * .47, d[:, 1] * .60, d[:, 2] * (1 + .22 * d[:, 1]) * .45], 1) * .68 * sq
    return X, [(CHEST, 0.), (LUNG, CHEST), (LUNG, CHEST), (HEART, CHEST)], p @ R + np.array((.28, .30 - .10 * br, .28)), d @ R, d


def beat(t, d):
    """Strength of each dipole: excitation runs from the septum over the apex to the base, and recovery follows, wider and weaker."""
    when = .22 + .07 * (d[:, 1] + 1) + .035 * (1 - d[:, 0]); return np.exp(-((t - when) / .035) ** 2) + .38 * np.exp(-((t - .62 - .05 * (1 - d[:, 1])) / .075) ** 2)
