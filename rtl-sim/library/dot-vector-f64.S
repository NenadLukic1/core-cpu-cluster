# double dot(const double *x, const double *y, size_t n)
# a0 = x, a1 = y, a2 = n
dot:
    vsetvli      t0, zero, e64, m8, ta, ma
    vmv.v.i      v16, 0                    # one partial sum per element
loop:
    vsetvli      t0, a2, e64, m8, tu, ma
    vle64.v      v0, (a0)
    vle64.v      v8, (a1)
    vfmacc.vv    v16, v0, v8               # sums += x * y
    sh3add       a0, t0, a0
    sh3add       a1, t0, a1
    sub          a2, a2, t0
    bnez         a2, loop
    vsetvli      t0, zero, e64, m8, ta, ma
    vmv.v.i      v0, 0
    vfredusum.vs v0, v16, v0               # add up the partial sums
    vfmv.f.s     fa0, v0
    ret
