# void axpby(size_t n, double a, const double *x, double b, double *y): y = a * x + b * y
# a0 = n, fa0 = a, a1 = x, fa1 = b, a2 = y
axpby:
    vsetvli   t0, a0, e64, m8, ta, ma
    vle64.v   v0, (a1)
    vle64.v   v8, (a2)
    vfmul.vf  v8, v8, fa1               # b * y
    vfmacc.vf v8, fa0, v0               # + a * x
    vse64.v   v8, (a2)
    sh3add    a1, t0, a1
    sh3add    a2, t0, a2
    sub       a0, a0, t0
    bnez      a0, axpby
    ret
