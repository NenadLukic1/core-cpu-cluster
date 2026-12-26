# void gemv(size_t m, size_t n, const double *A, const double *x, double *y): y += A * x
# a0 = m rows, a1 = n columns, a2 = A (column after column), a3 = x, a4 = y
gemv:
    slli      t4, a0, 3                 # bytes from one column to the next
rows:
    vsetvli   t0, a0, e64, m8, ta, ma
    vle64.v   v8, (a4)                  # y stays in v8 for all columns
    mv        t1, a2
    mv        t2, a3
    mv        t3, a1
column:
    fld       fa0, 0(t2)
    vle64.v   v0, (t1)
    addi      t2, t2, 8
    add       t1, t1, t4
    addi      t3, t3, -1
    vfmacc.vf v8, fa0, v0               # y += x[j] * column j
    bnez      t3, column
    vse64.v   v8, (a4)
    sh3add    a2, t0, a2
    sh3add    a4, t0, a4
    sub       a0, a0, t0
    bnez      a0, rows
    ret
