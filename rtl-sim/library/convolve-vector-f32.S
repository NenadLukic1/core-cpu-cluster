# void convolve(const float *x, const float *h, float *y, size_t n, size_t taps)
# y[i] = sum of h[j] * x[i + taps - 1 - j]. a0 = x, a1 = h, a2 = y, a3 = n, a4 = taps
convolve:
    sh2add    a1, a4, a1                # end of h
outer:
    vsetvli   t0, a3, e32, m8, ta, ma
    vmv.v.i   v8, 0                     # the sums of t0 results
    mv        t1, a0
    mv        t2, a1
    mv        t3, a4
tap:
    flw       fa0, -4(t2)               # one tap, from last to first
    vle32.v   v0, (t1)
    addi      t2, t2, -4
    addi      t1, t1, 4
    addi      t3, t3, -1
    vfmacc.vf v8, fa0, v0               # sums += h[j] * x
    bnez      t3, tap
    vse32.v   v8, (a2)
    sh2add    a0, t0, a0
    sh2add    a2, t0, a2
    sub       a3, a3, t0
    bnez      a3, outer
    ret
