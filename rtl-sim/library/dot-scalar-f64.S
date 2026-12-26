# double dot(const double *x, const double *y, size_t n)
# a0 = x, a1 = y, a2 = n
dot:
    fmv.d.x fa0, zero
    sh3add  a2, a2, a0                # end of x
loop:
    fld     ft0, 0(a0)
    fld     ft1, 0(a1)
    addi    a0, a0, 8
    addi    a1, a1, 8
    fmadd.d fa0, ft0, ft1, fa0        # sum += x * y: waits for the sum before
    bltu    a0, a2, loop
    ret
