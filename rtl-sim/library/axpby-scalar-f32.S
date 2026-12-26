# void axpby(size_t n, float a, const float *x, float b, float *y): y = a * x + b * y
# a0 = n, fa0 = a, a1 = x, fa1 = b, a2 = y
axpby:
    sh2add  a0, a0, a1                # end of x
loop:
    flw     ft0, 0(a1)
    flw     ft1, 0(a2)
    addi    a1, a1, 4
    fmul.s  ft1, ft1, fa1             # b * y
    fmadd.s ft1, ft0, fa0, ft1        # + a * x
    fsw     ft1, 0(a2)
    addi    a2, a2, 4
    bltu    a1, a0, loop
    ret
