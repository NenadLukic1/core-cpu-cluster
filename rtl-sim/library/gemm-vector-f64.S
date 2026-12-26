# void gemm(size_t n, const double *A, const double *B, double *C): C += A * B
# a0 = n, a1 = A, a2 = B, a3 = C. Three n x n matrices, column after column; n is at most 8
gemm:
    vsetvli   zero, a0, e64, m4, ta, ma
    slli      t4, a0, 3                 # bytes from one column to the next
    mv        t0, a0
column:
    vle64.v   v8, (a3)                  # one column of C
    mv        t1, a1
    mv        t2, a0
inner:
    fld       fa0, 0(a2)
    vle64.v   v0, (t1)
    addi      a2, a2, 8
    add       t1, t1, t4
    addi      t2, t2, -1
    vfmacc.vf v8, fa0, v0               # C column j += B[k][j] * A column k
    bnez      t2, inner
    vse64.v   v8, (a3)
    add       a3, a3, t4
    addi      t0, t0, -1
    bnez      t0, column
    ret
