# void axpby(size_t n, double a, const double *x, double b, double *y): y = a * x + b * y
# a0 = n, fa0 = a, a1 = x, fa1 = b, a2 = y
axpby:
    sh3add  a0, a0, a1                # end of x
loop:
    fld     ft0, 0(a1)
    fld     ft1, 0(a2)
    addi    a1, a1, 8
    fmul.d  ft1, ft1, fa1             # b * y
    fmadd.d ft1, ft0, fa0, ft1        # + a * x
    fsd     ft1, 0(a2)
    addi    a2, a2, 8
    bltu    a1, a0, loop
    ret
