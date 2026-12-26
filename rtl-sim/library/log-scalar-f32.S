# void log(size_t n, const float *x, float *y): natural logarithm of positive normal numbers
# a0 = n, a1 = x, a2 = y
# x = 2^k * m with m between sqrt(1/2) and sqrt(2), so log(x) = k * ln 2 + log(m)
# f = m - 1, s = f / (2 + f), and log(m) = f - f^2/2 + s * (f^2/2 + a polynomial in s^2), as in FreeBSD msun
# One call covers the whole array; no element needs the result of another one
log:
    la       t0, table
    lw       t1, 0(t0)
    flw      ft0, 4(t0)
    flw      ft1, 8(t0)
    flw      ft2, 12(t0)
    flw      ft3, 16(t0)
    flw      ft4, 20(t0)
    flw      ft5, 24(t0)
    flw      ft6, 28(t0)
    flw      ft7, 32(t0)
    flw      ft8, 36(t0)
loop:
    lw       t2, 0(a1)
    subw     t2, t2, t1
    sraiw    t3, t2, 23                # k, from the exponent bits
    slliw    t4, t3, 23
    subw     t2, t2, t4
    addw     t2, t2, t1                # the bits of m
    fmv.w.x  ft9, t2
    fcvt.s.w ft10, t3
    fsub.s   ft9, ft9, ft0             # f
    fadd.s   ft11, ft9, ft1
    fdiv.s   ft11, ft9, ft11           # s = f / (2 + f)
    fmul.s   fa7, ft11, ft11           # s squared
    fmul.s   fa6, ft9, ft9
    fmul.s   fa6, fa6, ft2             # f^2 / 2
    fmadd.s  fa5, ft5, fa7, ft6        # Horner
    fmadd.s  fa5, fa5, fa7, ft7
    fmadd.s  fa5, fa5, fa7, ft8
    fmadd.s  fa5, fa5, fa7, fa6        # f^2/2 + polynomial
    fmul.s   fa5, fa5, ft11
    fmadd.s  fa5, ft10, ft4, fa5       # + k * lower part of ln 2
    fsub.s   fa5, fa5, fa6
    fadd.s   fa5, fa5, ft9
    fmadd.s  fa5, ft10, ft3, fa5       # + k * upper part of ln 2
    fsw      fa5, 0(a2)
    addi     a1, a1, 4
    addi     a2, a2, 4
    addi     a0, a0, -1
    bnez     a0, loop
    ret
    .section .rodata
    .balign  64
table:
    .word    0x3f3504f3                # the bits of sqrt(1/2)
    .word    0x3f800000                # 1
    .word    0x40000000                # 2
    .word    0x3f000000                # 1/2
    .word    0x3f317180                # ln 2, upper part
    .word    0x3717f7d1                # ln 2, lower part
    .word    0x3e789e26                # coefficient 4
    .word    0x3e91e9ee                # coefficient 3
    .word    0x3eccce13                # coefficient 2
    .word    0x3f2aaaaa                # coefficient 1
