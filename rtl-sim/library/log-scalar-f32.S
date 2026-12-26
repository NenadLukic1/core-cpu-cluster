# float log(float x): natural logarithm of a positive normal number. fa0 = x
# x = 2^k * m with m between sqrt(1/2) and sqrt(2), so log(x) = k * ln 2 + log(m)
# f = m - 1, s = f / (2 + f), and log(m) = f - f^2/2 + s * (f^2/2 + a polynomial in s^2), as in FreeBSD msun
log:
    la       t0, table
    lw       t1, 0(t0)
    flw      ft1, 4(t0)
    flw      ft2, 8(t0)
    flw      ft3, 12(t0)
    flw      ft4, 16(t0)
    flw      ft5, 20(t0)
    fmv.x.w  t2, fa0
    subw     t2, t2, t1
    sraiw    t3, t2, 23                # k, from the exponent bits
    slliw    t4, t3, 23
    subw     t2, t2, t4
    addw     t2, t2, t1                # the bits of m
    fmv.w.x  fa1, t2
    fcvt.s.w ft6, t3
    fsub.s   fa1, fa1, ft1             # f
    fadd.s   fa2, fa1, ft2
    fdiv.s   fa2, fa1, fa2             # s = f / (2 + f)
    fmul.s   fa3, fa2, fa2             # s squared
    fmul.s   fa4, fa1, fa1
    fmul.s   fa4, fa4, ft3             # f^2 / 2
    flw      fa5, 24(t0)
    flw      ft7, 28(t0)
    fmadd.s  fa5, fa5, fa3, ft7        # Horner
    flw      ft7, 32(t0)
    fmadd.s  fa5, fa5, fa3, ft7
    flw      ft7, 36(t0)
    fmadd.s  fa5, fa5, fa3, ft7
    fmadd.s  fa5, fa5, fa3, fa4        # f^2/2 + polynomial
    fmul.s   fa5, fa5, fa2
    fmadd.s  fa5, ft6, ft5, fa5        # + k * lower part of ln 2
    fsub.s   fa5, fa5, fa4
    fadd.s   fa5, fa5, fa1
    fmadd.s  fa0, ft6, ft4, fa5        # + k * upper part of ln 2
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
