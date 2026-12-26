# void gemv(size_t m, size_t n, const double *A, const double *x, double *y): y += A * x
# a0 = m rows, a1 = n columns, a2 = A (column after column), a3 = x, a4 = y
gemv:
    sh3add  a1, a1, a3                # end of x
    sh3add  t3, a0, a4                # end of y
column:
    fld     fa0, 0(a3)
    addi    a3, a3, 8
    mv      t1, a4
row:
    fld     ft0, 0(a2)
    fld     ft1, 0(t1)
    addi    a2, a2, 8
    fmadd.d ft1, ft0, fa0, ft1        # y[i] += A[i][j] * x[j]
    fsd     ft1, 0(t1)
    addi    t1, t1, 8
    bltu    t1, t3, row
    bltu    a3, a1, column
    ret
