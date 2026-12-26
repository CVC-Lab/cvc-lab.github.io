"""Charge on the wires of a chip. The potential is 1 V on one wire and 0 V on the others, once for each wire.

The unknown is the charge density, and the single layer potential must match the voltages (equation of the first kind)."""
import numpy as np, torch, dense as D
F64 = dict(dtype=torch.float64, device=D.DEV)


def bar(mid, half, axis, nu=24, nv=16):
    """Closed bar with a square section along `axis`. Two rows of panels close each end."""
    L, w, h = half; s = np.concatenate([[-1, -1], np.sin(np.linspace(-1, 1, nu - 3) * np.pi / 2) * .35 + .65 * np.linspace(-1, 1, nu - 3), [1, 1]]) * L; f = np.concatenate([[0, .5], np.ones(nu - 3), [.5, 0]])
    k = nv // 4; e = np.linspace(-1, 1, k + 1)[:-1]; o = np.ones(k); y, z = np.concatenate([e, o, -e, -o, [-1]]), np.concatenate([-o, e, o, -e, [-1]])
    P = np.stack([np.repeat(s[:, None], nv + 1, 1), f[:, None] * y * w, f[:, None] * z * h], -1)
    if axis == 1: P = np.stack([-P[..., 1], P[..., 0], P[..., 2]], -1)
    return P + np.array(mid)


def layout(t, per=8, layers=3):
    """Three layers of wires that cross. The wires shift sideways, as in a search over layouts. y is up."""
    rng = np.random.default_rng(4); out = []
    for l in range(layers):
        ph = rng.uniform(0, 2 * np.pi, per); x = (np.arange(per) - (per - 1) / 2) * .82 + .17 * np.sin(2 * np.pi * t + ph)
        for v in x: out.append(bar((0, v, (l - 1) * .95) if l % 2 == 0 else (v, 0, (l - 1) * .95), (3.2, .22, .22), l % 2))
    return [np.stack([P[..., 0], P[..., 2], -P[..., 1]], -1) for P in out]


def points(q, m):
    """m x m integration points on every panel, and their weights."""
    g = (np.arange(m) + .5) / m
    for u in g:
        for v in g:
            yield ((1-u)*(1-v)*q[0] + u*(1-v)*q[1] + u*v*q[2] + (1-u)*v*q[3],
                   torch.linalg.cross((1-v)*(q[1]-q[0]) + v*(q[2]-q[3]), (1-u)*(q[3]-q[0]) + u*(q[2]-q[1])).norm(dim=1)/m**2)


def single_layer(surfaces, near=4., fine=8):
    """Potential at the middle of each panel from a unit charge density on every panel, divided by 4 pi eps.
    Panels closer than `near` panel sizes get fine x fine integration points, and the others get 2 x 2."""
    parts = [D.panel_data(X) for X in surfaces]; q = [torch.cat([p[0][i] for p in parts]) for i in range(4)]; c = sum(q) / 4; N = len(c); S = torch.zeros(N, N, **F64); a = 0.
    dist = lambda y: torch.cdist(c, y, compute_mode="donot_use_mm_for_euclid_dist")
    for y, w in points(q, 2): S += w[None]/dist(y).clamp_min(1e-12)
    size = torch.maximum((q[2]-q[0]).norm(dim=1), (q[3]-q[1]).norm(dim=1)); I, J = (torch.cdist(c.float(), c.float()) < near*size.float()[None]).nonzero(as_tuple=True); v = 0.
    for y, w in points(q, fine): v = v + w[J]/(c[I] - y[J]).norm(dim=1).clamp_min(1e-12); a = a + w
    S[I, J] = v
    # own panel: sum of the exact potentials of the four triangles between the middle and the edges
    own = 0.
    for i in range(4):
        p, o = q[i] - c, q[(i+1) % 4] - c; e = o - p; l = e.norm(dim=1); ok = l > 1e-12; e = e/l.clamp_min(1e-300)[:, None]; x0, x1 = (p*e).sum(1), (o*e).sum(1); h = (p - x0[:, None]*e).norm(dim=1)
        own = own + torch.where(ok, h*(torch.asinh(x1/h.clamp_min(1e-300)) - torch.asinh(x0/h.clamp_min(1e-300))), 0.)
    i = torch.arange(N, device=D.DEV); S[i, i] = own; return S, c, a


def system(surfaces):
    A, c, a = single_layer(surfaces); B = torch.zeros(len(a), len(surfaces), **F64); k = 0
    for j, X in enumerate(surfaces): m = (X.shape[0]-1)*(X.shape[1]-1); B[k:k+m, j] = 1.; k += m
    return A, B, c, a


def signal(t, n, per=8):
    """Voltages: in each layer a pulse steps from wire to wire."""
    return np.concatenate([np.exp(-(((np.arange(per) - per*((t + l/3) % 1) + per/2) % per - per/2)/.7)**2) for l in range(n//per)])
