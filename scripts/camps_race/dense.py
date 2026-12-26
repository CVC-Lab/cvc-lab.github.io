"""Source panels on a closed body. Builds the dense system and the surface speed."""
import numpy as np, torch, physics as P
DEV = torch.device("cuda")
def corners(X):
    return [torch.tensor(q.reshape(-1, 3), device=DEV) for q in (X[:-1, :-1], X[1:, :-1], X[1:, 1:], X[:-1, 1:])]
def panel_data(X):
    """Corners, normals and areas of the panels of one closed surface."""
    c, n, a = [torch.tensor(q, device=DEV) for q in P.panels(X)]; return corners(X), n, a
def influence(X, m=4):
    q, n, a = panel_data(X); K, S, c, n, A = influence_of([q], [n], [a], m)
    i = torch.arange(len(A), device=DEV); K[i, i] = .5                 # flat panel: jump term, no own normal velocity
    return K, S, c, n, A
def influence_of(q, n, a, m=4):
    """K[i, j], S[i, j] = normal velocity and potential at the middle of panel i from a unit source on panel j.
    q, n, a = corners, normals and areas, one entry for each closed surface. The diagonal of K is left to the caller."""
    q = [torch.cat([p[i] for p in q]) for i in range(4)]; n = torch.cat(n); N = len(n)
    # target at the area centroid
    g = (torch.arange(m, dtype=torch.float64) + .5) / m; W = []; Y = []
    for u in g:
        for v in g:
            y = (1-u)*(1-v)*q[0] + u*(1-v)*q[1] + u*v*q[2] + (1-u)*v*q[3]
            du = (1-v)*(q[1]-q[0]) + v*(q[2]-q[3]); dv = (1-u)*(q[3]-q[0]) + u*(q[2]-q[1]); Y.append(y); W.append(torch.linalg.cross(du, dv).norm(dim=1)/m**2)
    A = sum(W); c = sum(w[:, None]*y for w, y in zip(W, Y))/A[:, None]
    S = torch.zeros(N, N, dtype=torch.float64, device=DEV); K = torch.zeros_like(S)
    for w, y in zip(W, Y):
        r = torch.cdist(c, y, compute_mode="donot_use_mm_for_euclid_dist").clamp_min(1e-14); k = w[None]/(4*np.pi*r); S -= k
        K += k/r**2*((c*n).sum(1, keepdim=True) - n @ y.T)          # n_i . (c_i - y_j)
    return K, S, c, n, A
def system(shape, t, nu, nv, freq=0., dt=1e-4, **kw):
    K, S, c, n, a = influence(shape(t, nu, nv, **kw)); mid = lambda s: sum(corners(shape(s, nu, nv, **kw)))/4
    vb = freq*(mid(t+dt) - mid(t-dt))/(2*dt); inf = torch.tensor([1., 0, 0], dtype=torch.float64, device=DEV)
    return K, ((vb - inf)*n).sum(-1), S, c, n, a, vb, inf
def speed(S, s, c, n, vb, inf, nu, nv):
    """Speed of the water along the skin, from differences of the potential between neighbouring panels."""
    f = (c @ inf + S @ s).reshape(nu, nv); x = c.reshape(nu, nv, 3); n = n.reshape(nu, nv, 3); half = nv//2
    ext = lambda q: torch.cat([q[:1].roll(half, 1), q, q[-1:].roll(half, 1)])      # step over the nose and the tail
    e, X = ext(f), ext(x); fu, xu = e[2:] - e[:-2], X[2:] - X[:-2]
    fv, xv = f.roll(-1, 1) - f.roll(1, 1), x.roll(-1, 1) - x.roll(1, 1)
    t = lambda q: q - (q*n).sum(-1, keepdim=True)*n
    xu, xv = t(xu), t(xv); g11, g12, g22 = (xu*xu).sum(-1), (xu*xv).sum(-1), (xv*xv).sum(-1); det = g11*g22 - g12**2
    grad = ((g22*fu - g12*fv)/det)[..., None]*xu + ((g11*fv - g12*fu)/det)[..., None]*xv
    return (grad - t(vb.reshape(nu, nv, 3))).norm(dim=-1).reshape(-1)
