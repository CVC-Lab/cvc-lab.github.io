import sys, os
sys.path[:0] = [os.path.dirname(os.path.abspath(__file__))]
import torch, physics as P, dense as D
for nu, nv in ((32, 32), (64, 64), (96, 64)):
    A, b, S, c, n, a, vb, inf = D.system(P.ball, 0., nu, nv); s = torch.linalg.solve(A, b); v = D.speed(S, s, c, n, vb, inf, nu, nv)
    ex = 1.5*torch.sqrt(1 - (c[:, 0]/c.norm(dim=1))**2); e = (v-ex).abs(); print("ball", len(b), "max %.4f  mean err %.4f  worst %.3f  net flux %.1e" % (v.max(), e.mean(), e.max(), (s*a).sum())); del S
for nu, nv in ((64, 64), (96, 64)):
    for t in (0., .3):
        A, b, S, c, n, a, vb, inf = D.system(P.fish, t, nu, nv, freq=1.7); s = torch.linalg.solve(A, b); v = D.speed(S, s, c, n, vb, inf, nu, nv)
        print("fish", len(b), "speed %.3f..%.3f median %.3f  99%% %.3f net flux %.1e cond %s" % (v.min(), v.max(), v.median(), v.quantile(.99), (s*a).sum()/a.sum(), "%.1f" % torch.linalg.cond(A) if nu == 64 else "-")); del S
