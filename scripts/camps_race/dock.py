"""Electric field of two model molecules in water (surface charge method).

Inside the molecules the permittivity is EIN, and outside it is EOUT. The charge s that water places on
the surfaces solves  ((EIN + EOUT) / (2 (EOUT - EIN)) I - K) s = dg/dn,  where g is the potential of the
atoms divided by EIN and K is the normal derivative of the single layer."""
import numpy as np, torch, physics as P, dense as D
EIN, EOUT = 4., 80.
F64 = dict(dtype=torch.float64, device=D.DEV)


def join(surfaces):
    """Influence matrices of several closed surfaces. K uses the outward normal of each."""
    parts = [D.panel_data(X) for X in surfaces]; return D.influence_of(*[[p[i] for p in parts] for i in range(3)])


def system(surfaces, atoms):
    K, S, c, n, a = join(surfaces); N = len(a); at = torch.tensor(atoms, **F64)
    K.neg_(); i = torch.arange(N, device=D.DEV); K[i, i] = 0.          # normal derivative of 1/(4 pi r)
    # flux of each closed surface: the integral of K over a surface at its own points is -1/2 (Gauss)
    k0 = 0
    for X in surfaces:
        m = (X.shape[0] - 1) * (X.shape[1] - 1); b = slice(k0, k0 + m); col = (a[b] @ K[b, b]) / a[b]; K[i[b], i[b]] = -.5 - col; k0 += m
    A = -K; A[i, i] += (EIN + EOUT) / (2 * (EOUT - EIN))
    d = c[:, None] - at[None]; r = d.norm(dim=-1); g = -(d * n[:, None]).sum(-1) / (4 * np.pi * EIN * r ** 3)
    return A, g, S, c, n, a, r, at


def site_potential(s, c, a, at):
    """Potential of the surface charge at the atoms, one column for each right-hand side."""
    return (a[None] / (4 * np.pi * torch.cdist(at, c))) @ s


def surface_potential(S, s, r):
    return 1 / (4 * np.pi * EIN * r) - S @ s
