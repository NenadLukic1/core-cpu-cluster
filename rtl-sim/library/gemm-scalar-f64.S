# void gemm(size_t n, const double *A, const double *B, double *C): C += A * B
# a0 = n, a1 = A, a2 = B, a3 = C. Three n x n matrices, column after column
gemm:
    slli    t4, a0, 3                 # bytes of one column
    mv      t0, a0
column:
    mv      t1, a1                    # start of A
    add     t5, a3, t4                # end of this column of C
    mv      t2, a0
inner:
    fld     fa0, 0(a2)                # B[k][j]
    addi    a2, a2, 8
    mv      t3, a3
row:
    fld     ft0, 0(t1)
    fld     ft1, 0(t3)
    addi    t1, t1, 8
    fmadd.d ft1, ft0, fa0, ft1        # C[i][j] += A[i][k] * B[k][j]
    fsd     ft1, 0(t3)
    addi    t3, t3, 8
    bltu    t3, t5, row
    addi    t2, t2, -1
    bnez    t2, inner
    mv      a3, t5
    addi    t0, t0, -1
    bnez    t0, column
    ret
