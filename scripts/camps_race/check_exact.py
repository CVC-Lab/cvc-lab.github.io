"""Checks heart.py and wires.py against exact solutions.   python check_exact.py   (from the root of the CAMPS repository)"""
import sys, os
sys.path[:0] = [os.getcwd(), os.path.dirname(os.path.abspath(__file__))]
import numpy as np, torch, heart as H, wires as W
from numpy.polynomial.legendre import legval
# dipole on the axis of a sphere (radius 1, .2 S/m) with a smaller sphere inside (radius .6, .6 S/m), in air
def exact(cos, r0, a=.6, b=1., s1=.6, s2=.2, terms=80):
    co = [0.]
    for n in range(1, terms):
        g = n*r0**(n-1)/(4*np.pi*s1); M = np.array([[a**n, -a**n, -a**(-n-1)], [s1*n*a**(n-1), -s2*n*a**(n-1), s2*(n+1)*a**(-n-2)], [0, n*b**(n-1), -(n+1)*b**(-n-2)]]); d = np.sqrt((M**2).sum(0)); e = np.sqrt(((M/d)**2).sum(1))
        x = np.linalg.solve(M/d/e[:, None], np.array([-g*a**(-n-1), s1*g*(n+1)*a**(-n-2), 0])/e)/d; co.append(x[1]*b**n + x[2]*b**(-n-1))
    return legval(cos, co)
for nu, nv in ((32, 32), (48, 48), (64, 64)):
    X = [H.ellipsoid((0, 0, 0), (1, 1, 1), nu, nv), H.ellipsoid((0, 0, 0), (.6, .6, .6), nu, nv)]; m = nu*nv
    A, b, S, c, n, a, g = H.system(X, [(.2, 0.), (.6, .2)], [[0, .35, 0]], [[0, 1., 0]]); s = torch.linalg.solve(A, b); u = H.potential(S, s, g)[:m, 0]; u = u - (u*a[:m]).sum()/a[:m].sum()
    e = torch.tensor(exact((c[:m, 1]/c[:m].norm(dim=1)).cpu().numpy(), .35), device=u.device); print("heart", 2*m, "error %.2f%%" % (100*float((u-e).norm()/e.norm())), flush=True); del A, S
# capacitance over 4 pi eps: sphere of radius 1 is 1, cube of side 1 is .6606782
for k in (32, 64): A, B, c, a = W.system([H.ellipsoid((0, 0, 0), (1, 1, 1), k, k)]); print("sphere", len(a), "capacitance %.4f, exact 1" % float((torch.linalg.solve(A, B)[:, 0]*a).sum()))
for nu, nv in ((24, 16), (44, 32), (84, 64)): A, B, c, a = W.system([W.bar((0, 0, 0), (.5, .5, .5), 0, nu, nv)]); print("cube", len(a), "capacitance %.4f, exact 0.6607" % float((torch.linalg.solve(A, B)[:, 0]*a).sum()))
