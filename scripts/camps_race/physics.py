"""Physical models for the side-by-side runs. Grid arrays are indexed [i, j, k] with k fastest."""
import numpy as np, scipy.sparse as sp, scipy.sparse.linalg as sla


def centers(g):
    t = (np.arange(g) + 0.5) / g
    return np.meshgrid(t, t, t, indexing="ij")


def blob(g, c, w):
    X, Y, Z = centers(g)
    return np.exp(-((X - c[0]) ** 2 + (Y - c[1]) ** 2 + (Z - c[2]) ** 2) / (2 * w ** 2))


def transport(g, vel, D):
    """-div(D grad u) + div(v u) on the unit cube: finite volumes, first-order upwind.
    vel = face velocities (vx[g+1,g,g], vy[g,g+1,g], vz[g,g,g+1]). Clean fluid enters, walls have
    no diffusive flux, and fluid that leaves carries u with it."""
    h = 1.0 / g; idx = np.arange(g ** 3).reshape(g, g, g); R, C, V = [], [], []
    diag = np.zeros((g, g, g))
    for ax, v in enumerate(vel):
        lo = [slice(None)] * 3; hi = [slice(None)] * 3; lo[ax] = slice(0, g - 1); hi[ax] = slice(1, g)
        lo, hi = tuple(lo), tuple(hi); m = [slice(None)] * 3; m[ax] = slice(1, g); f = v[tuple(m)] / h; d = D / h ** 2
        p, q = np.maximum(f, 0), np.minimum(f, 0)          # flux from lo to hi: p*u_lo + q*u_hi
        diag[lo] += p + d; R.append(idx[lo].ravel()); C.append(idx[hi].ravel()); V.append((q - d).ravel())
        diag[hi] += -q + d; R.append(idx[hi].ravel()); C.append(idx[lo].ravel()); V.append((-p - d).ravel())
        a = [slice(None)] * 3; b = [slice(None)] * 3; a[ax] = 0; b[ax] = g - 1; fa = [slice(None)] * 3; fb = [slice(None)] * 3
        fa[ax] = 0; fb[ax] = g
        diag[tuple(a)] += np.maximum(-v[tuple(fa)], 0) / h; diag[tuple(b)] += np.maximum(v[tuple(fb)], 0) / h
    R.append(idx.ravel()); C.append(idx.ravel()); V.append(diag.ravel())
    return sp.csr_matrix((np.concatenate(V), (np.concatenate(R), np.concatenate(C))), shape=(g ** 3,) * 2)


def room_air(g, swirl=26.0):
    """Air enters low on one wall (y = 0) and leaves high on the other (y = 1), with a swirl between.
    Stream function in the (y, z) plane, so the face velocities are discretely divergence-free."""
    t = np.linspace(0, 1, g + 1); psi = np.zeros((g + 1, g + 1))
    psi[0] = np.clip((t - .08) / .17, 0, 1); psi[:, -1] = 1.0; psi[-1] = np.clip((t - .72) / .17, 0, 1)
    m = g - 1; e = np.ones(m); L = sp.diags([-e[1:], 2 * e, -e[1:]], [-1, 0, 1]); I = sp.eye(m)
    b = np.full((m, m), -swirl / g ** 2)
    b[0] += psi[0, 1:-1]; b[-1] += psi[-1, 1:-1]; b[:, 0] += psi[1:-1, 0]; b[:, -1] += psi[1:-1, -1]
    psi[1:-1, 1:-1] = sla.spsolve((sp.kron(L, I) + sp.kron(I, L)).tocsc(), b.ravel()).reshape(m, m)
    vy = np.diff(psi, axis=1) * g; vz = -np.diff(psi, axis=0) * g
    return (np.zeros((g + 1, g, g)), np.broadcast_to(vy, (g, g + 1, g)).copy(), np.broadcast_to(vz, (g, g, g + 1)).copy())


def rock(g, sigma=1.2, corr=.07, seed=7):
    """Log-normal permeability with a correlation length, in cells of the grid."""
    k = np.fft.fftfreq(g, 1.0 / g) * 2 * np.pi; KX, KY, KZ = np.meshgrid(k, k, k, indexing="ij")
    # layers: correlation is three times longer along the flow and across than with depth
    s = np.exp(-.5 * ((KX * corr * 2) ** 2 + (KY * corr * 2.5) ** 2 + (KZ * corr * .8) ** 2) / 2)
    w = np.random.default_rng(seed).standard_normal((g, g, g)); f = np.fft.ifftn(np.fft.fftn(w) * s).real
    return np.exp(sigma * (f - f.mean()) / f.std())


def darcy(K, solve):
    """Velocity -K grad p with p = 1 at y = 0, p = 0 at y = 1 and no flow through the other walls."""
    g = K.shape[0]; h = 1.0 / g; idx = np.arange(g ** 3).reshape(g, g, g); diag = np.zeros((g, g, g)); R, C, V, T = [], [], [], []
    for ax in range(3):
        a = np.take(K, range(g - 1), ax); b = np.take(K, range(1, g), ax); t = 2 * a * b / (a + b); T.append(t)
        i = np.take(idx, range(g - 1), ax).ravel(); j = np.take(idx, range(1, g), ax).ravel()
        np.add.at(diag.reshape(-1), i, t.ravel()); np.add.at(diag.reshape(-1), j, t.ravel())
        R += [i, j]; C += [j, i]; V += [-t.ravel()] * 2
    rhs = np.zeros((g, g, g)); diag[:, 0] += 2 * K[:, 0]; diag[:, -1] += 2 * K[:, -1]; rhs[:, 0] = 2 * K[:, 0]
    A = sp.csr_matrix((np.concatenate(V + [diag.ravel()]), (np.concatenate(R + [idx.ravel()]), np.concatenate(C + [idx.ravel()]))), shape=(g ** 3,) * 2)
    p = solve(A, rhs.ravel()).reshape(g, g, g); vel = [np.zeros((g + 1, g, g)), np.zeros((g, g + 1, g)), np.zeros((g, g, g + 1))]
    for ax in range(3):
        m = [slice(None)] * 3; m[ax] = slice(1, g); vel[ax][tuple(m)] = -T[ax] * np.diff(p, axis=ax) / h
    vel[1][:, 0] = 2 * K[:, 0] * (1 - p[:, 0]) / h; vel[1][:, -1] = 2 * K[:, -1] * p[:, -1] / h
    s = vel[1][:, 0].mean(); return [v / s for v in vel]                       # mean speed 1


def divergence(vel):
    return sum(np.diff(v, axis=a) for a, v in enumerate(vel)) * vel[0].shape[1]


# ---- closed body in a stream: source panels ---------------------------------------------------
def fish(t, nu=64, nv=64, amp=.085, waves=1.05):
    """Surface points of a fish-shaped body whose midline carries a travelling wave (one period = 1)."""
    s = .5 * (1 - np.cos(np.pi * np.arange(nu + 1) / nu)); a = 2 * np.pi * np.arange(nv + 1) / nv
    height = .135 * np.sin(np.pi * np.clip(s, 0, 1) ** .62) ** .75 * (1 - .45 * s) + .10 * np.exp(-((s - .93) / .05) ** 2) * np.sqrt(np.clip(1 - s, 0, 1) / .07).clip(0, 1)
    width = .075 * np.sin(np.pi * np.clip(s, 0, 1) ** .55) ** .75 * (1 - .35 * s) + .016 * np.sqrt(np.clip(s * (1 - s), 0, 1)) * 2
    height[[0, -1]] = 0; width[[0, -1]] = 0
    mid = amp * (.12 + .88 * s ** 2) * np.sin(2 * np.pi * (waves * s - t))
    return np.stack([np.repeat(s[:, None], nv + 1, 1) - .5, height[:, None] * np.sin(a)[None], mid[:, None] + width[:, None] * np.cos(a)[None]], -1)


def ball(t, nu=64, nv=64):
    th = np.pi * np.arange(nu + 1) / nu; a = 2 * np.pi * np.arange(nv + 1) / nv
    return np.stack([np.repeat(-np.cos(th)[:, None], nv + 1, 1), np.sin(th)[:, None] * np.sin(a)[None], np.sin(th)[:, None] * np.cos(a)[None]], -1)


def panels(P):
    a, b, c, d = P[:-1, :-1], P[1:, :-1], P[1:, 1:], P[:-1, 1:]
    n = .5 * np.cross(c - a, d - b); area = np.linalg.norm(n, axis=-1); mid = (a + b + c + d) / 4
    n = n / area[..., None]
    if np.sum((mid - mid.mean((0, 1))) * n * area[..., None]) < 0: n = -n
    return mid.reshape(-1, 3), n.reshape(-1, 3), area.ravel()
