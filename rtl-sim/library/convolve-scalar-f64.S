# void convolve(const double *x, const double *h, double *y, size_t n, size_t taps)
# y[i] = sum of h[j] * x[i + 7 - j]. a0 = x, a1 = h, a2 = y, a3 = n; taps is always 8 here
convolve:
    sh3add  a3, a3, a2                # end of y
    fld     fa0, 0(a1)                # the 8 taps stay in registers
    fld     fa1, 8(a1)
    fld     fa2, 16(a1)
    fld     fa3, 24(a1)
    fld     fa4, 32(a1)
    fld     fa5, 40(a1)
    fld     fa6, 48(a1)
    fld     fa7, 56(a1)
loop:
    fld     ft0, 0(a0)
    fld     ft1, 8(a0)
    fld     ft2, 16(a0)
    fld     ft3, 24(a0)
    fld     ft4, 32(a0)
    fld     ft5, 40(a0)
    fld     ft6, 48(a0)
    fld     ft7, 56(a0)
    fmul.d  ft8, ft0, fa7
    fmadd.d ft8, ft1, fa6, ft8
    fmadd.d ft8, ft2, fa5, ft8
    fmadd.d ft8, ft3, fa4, ft8
    fmadd.d ft8, ft4, fa3, ft8
    fmadd.d ft8, ft5, fa2, ft8
    fmadd.d ft8, ft6, fa1, ft8
    fmadd.d ft8, ft7, fa0, ft8
    fsd     ft8, 0(a2)
    addi    a0, a0, 8
    addi    a2, a2, 8
    bltu    a2, a3, loop
    ret
