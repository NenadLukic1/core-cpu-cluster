# void gemv(size_t m, size_t n, const float *A, const float *x, float *y): y += A * x
# a0 = m rows, a1 = n columns, a2 = A (column after column), a3 = x, a4 = y
gemv:
    sh2add  a1, a1, a3                # end of x
    sh2add  t3, a0, a4                # end of y
column:
    flw     fa0, 0(a3)
    addi    a3, a3, 4
    mv      t1, a4
row:
    flw     ft0, 0(a2)
    flw     ft1, 0(t1)
    addi    a2, a2, 4
    fmadd.s ft1, ft0, fa0, ft1        # y[i] += A[i][j] * x[j]
    fsw     ft1, 0(t1)
    addi    t1, t1, 4
    bltu    t1, t3, row
    bltu    a3, a1, column
    ret
