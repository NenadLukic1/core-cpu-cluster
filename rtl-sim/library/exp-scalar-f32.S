# void exp(size_t n, const float *x, float *y): y[i] = e to the power x[i], for results that are normal numbers
# x = n * ln 2 + r, so exp(x) = 2^n * exp(r); exp(r) is a polynomial. a0 = n, a1 = x, a2 = y
# One call covers the whole array; no element needs the result of another one
exp:
    la       t0, table
    flw      ft0, 0(t0)
    flw      ft1, 4(t0)
    flw      ft2, 8(t0)
    flw      ft3, 12(t0)
    flw      ft4, 16(t0)
    flw      ft5, 20(t0)
    flw      ft6, 24(t0)
    flw      ft7, 28(t0)
    flw      ft8, 32(t0)
    flw      ft9, 36(t0)
    flw      ft10, 40(t0)
loop:
    flw      ft11, 0(a1)
    fmul.s   fa7, ft11, ft0
    fcvt.w.s t1, fa7, rne              # n, rounded to the nearest whole number
    fcvt.s.w fa7, t1
    fnmsub.s ft11, fa7, ft1, ft11      # r = x - n * ln 2, in two steps
    fnmsub.s ft11, fa7, ft2, ft11
    fmadd.s  fa6, ft3, ft11, ft4       # Horner: p = p * r + next coefficient
    fmadd.s  fa6, fa6, ft11, ft5
    fmadd.s  fa6, fa6, ft11, ft6
    fmadd.s  fa6, fa6, ft11, ft7
    fmadd.s  fa6, fa6, ft11, ft8
    fmadd.s  fa6, fa6, ft11, ft9
    fmadd.s  fa6, fa6, ft11, ft10
    slli     t1, t1, 23                # add n to the exponent bits
    fmv.x.w  t2, fa6
    addw     t1, t1, t2
    sw       t1, 0(a2)
    addi     a1, a1, 4
    addi     a2, a2, 4
    addi     a0, a0, -1
    bnez     a0, loop
    ret
    .section .rodata
    .balign  64
table:
    .word    0x3fb8aa3b                # 1 / ln 2
    .word    0x3f317200                # ln 2, upper part
    .word    0x35bfbe8e                # ln 2, lower part
    .word    0x39500d01                # 1 / 7!
    .word    0x3ab60b61                # 1 / 6!
    .word    0x3c088889                # 1 / 5!
    .word    0x3d2aaaab                # 1 / 4!
    .word    0x3e2aaaab                # 1 / 3!
    .word    0x3f000000                # 1 / 2!
    .word    0x3f800000                # 1 / 1!
    .word    0x3f800000                # 1 / 0!
