# void gemv(size_t m, size_t n, const float *A, const float *x, float *y): y += A * x
# a0 = m rows, a1 = n columns, a2 = A (column after column), a3 = x, a4 = y
gemv:
    slli      t4, a0, 2                 # bytes from one column to the next
rows:
    vsetvli   t0, a0, e32, m8, ta, ma
    vle32.v   v8, (a4)                  # y stays in v8 for all columns
    mv        t1, a2
    mv        t2, a3
    mv        t3, a1
column:
    flw       fa0, 0(t2)
    vle32.v   v0, (t1)
    addi      t2, t2, 4
    add       t1, t1, t4
    addi      t3, t3, -1
    vfmacc.vf v8, fa0, v0               # y += x[j] * column j
    bnez      t3, column
    vse32.v   v8, (a4)
    sh2add    a2, t0, a2
    sh2add    a4, t0, a4
    sub       a0, a0, t0
    bnez      a0, rows
    ret
