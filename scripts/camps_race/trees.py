"""FP64 and CAMPS solvers for a dense, well-conditioned system. Every time includes the conversion of the matrix."""
import torch
from camps.adapter import CampsAdapter, AdapterConfig
from camps.gmres import GMRESSolver
from camps.fgmres import FGMRESSolver
from experiments import instances as I
from experiments.matrices import Problem
GMRESSolver.contiguous_basis = FGMRESSolver.contiguous_basis = True
TOL = 1e-10
def problem(A, b): return Problem(name="x", kind="dense", n=len(b), A64=A, b64=b, x_star=b, device=b.device, meta={})
def gmres64(p, m=30): return GMRESSolver(I._op(p, torch.float64, {}), tol=TOL, restart=m, maxiter=2000)
def ir(p, low, tol, m=30, J=30):
    """Refinement in FP64 with a GMRES child in `low`."""
    r = {}; return CampsAdapter(I._op(p, torch.float64, r), GMRESSolver(I._op(p, low, r), tol=tol, restart=m, maxiter=m), AdapterConfig(J=J, tau=TOL, scaling="pow2", stag_h=3))


def direct32(p): return I.build_plain_ir_lu32(p, TOL).solver
def lu64(p): return I.build_lu64_direct(p).solver


def block_gmres64(A, B, m=30, tol=TOL, maxit=600):
    """FP64 GMRES on every column of B at the same time. The columns share the products with A and
    nothing else. Returns the solution and the number of products."""
    n, k = B.shape; X = torch.zeros_like(B); nb = B.norm(dim=0); done = 0
    while done < maxit:
        R = B - A @ X; done += 1; beta = R.norm(dim=0)
        if bool((beta <= tol*nb).all()): return X, done
        V = [R/beta.clamp_min(1e-300)]; H = torch.zeros(k, m+1, m, dtype=B.dtype, device=B.device); e = torch.zeros(k, m+1, 1, dtype=B.dtype, device=B.device); e[:, 0, 0] = beta
        for j in range(m):
            W = A @ V[j]; done += 1; Q = torch.stack(V)
            for _ in range(2): h = (Q*W).sum(1); W = W - (Q*h[:, None]).sum(0); H[:, :j+1, j] += h.T
            t = W.norm(dim=0); H[:, j+1, j] = t; V.append(W/t.clamp_min(1e-300))
            q, r = torch.linalg.qr(H[:, :j+2, :j+1], mode="complete"); c = q.mT @ e[:, :j+2]
            if bool((c[:, -1, 0].abs() <= .9*tol*nb).all()): break
        y = torch.linalg.solve_triangular(r[:, :j+1], c[:, :j+1], upper=True); X = X + (torch.stack(V[:j+1])*y[:, :, 0].T[:, None]).sum(0)
    return X, done


def ir_sparse(p, m, tol=1e-4, J=30):
    """Refinement in FP64 with a restarted FP32 GMRES child and diagonal scaling, the FP32 twin of the FP64 GMRES."""
    r = {}; low = I._sparse_op(p, torch.float32, r)
    child = GMRESSolver(low, tol=tol, restart=m, maxiter=4000, preconditioner=I.DiagJacobiSolver(low, low.diagonal))
    return CampsAdapter(I._sparse_op(p, torch.float64, r), child, AdapterConfig(J=J, tau=TOL, scaling="pow2", stag_h=3))
