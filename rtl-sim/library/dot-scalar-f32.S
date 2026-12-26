# float dot(const float *x, const float *y, size_t n)
# a0 = x, a1 = y, a2 = n
dot:
    fmv.w.x fa0, zero
    sh2add  a2, a2, a0                # end of x
loop:
    flw     ft0, 0(a0)
    flw     ft1, 0(a1)
    addi    a0, a0, 4
    addi    a1, a1, 4
    fmadd.s fa0, ft0, ft1, fa0        # sum += x * y: waits for the sum before
    bltu    a0, a2, loop
    ret
