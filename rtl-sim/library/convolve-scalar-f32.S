# void convolve(const float *x, const float *h, float *y, size_t n, size_t taps)
# y[i] = sum of h[j] * x[i + 7 - j]. a0 = x, a1 = h, a2 = y, a3 = n; taps is always 8 here
convolve:
    sh2add  a3, a3, a2                # end of y
    flw     fa0, 0(a1)                # the 8 taps stay in registers
    flw     fa1, 4(a1)
    flw     fa2, 8(a1)
    flw     fa3, 12(a1)
    flw     fa4, 16(a1)
    flw     fa5, 20(a1)
    flw     fa6, 24(a1)
    flw     fa7, 28(a1)
loop:
    flw     ft0, 0(a0)
    flw     ft1, 4(a0)
    flw     ft2, 8(a0)
    flw     ft3, 12(a0)
    flw     ft4, 16(a0)
    flw     ft5, 20(a0)
    flw     ft6, 24(a0)
    flw     ft7, 28(a0)
    fmul.s  ft8, ft0, fa7
    fmadd.s ft8, ft1, fa6, ft8
    fmadd.s ft8, ft2, fa5, ft8
    fmadd.s ft8, ft3, fa4, ft8
    fmadd.s ft8, ft4, fa3, ft8
    fmadd.s ft8, ft5, fa2, ft8
    fmadd.s ft8, ft6, fa1, ft8
    fmadd.s ft8, ft7, fa0, ft8
    fsw     ft8, 0(a2)
    addi    a0, a0, 4
    addi    a2, a2, 4
    bltu    a2, a3, loop
    ret
