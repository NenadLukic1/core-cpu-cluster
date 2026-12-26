# float exp(float x): e to the power x, for results that are normal numbers
# x = n * ln 2 + r, so exp(x) = 2^n * exp(r); exp(r) is a polynomial. fa0 = x
exp:
    la       t0, table
    flw      ft0, 0(t0)
    flw      ft1, 4(t0)
    flw      ft2, 8(t0)
    fmul.s   ft3, fa0, ft0
    fcvt.w.s t1, ft3, rne              # n, rounded to the nearest whole number
    fcvt.s.w ft3, t1
    fnmsub.s fa1, ft3, ft1, fa0        # r = x - n * ln 2, in two steps
    fnmsub.s fa1, ft3, ft2, fa1
    flw      fa0, 12(t0)
    flw      ft4, 16(t0)
    fmadd.s  fa0, fa0, fa1, ft4        # Horner: p = p * r + next coefficient
    flw      ft4, 20(t0)
    fmadd.s  fa0, fa0, fa1, ft4
    flw      ft4, 24(t0)
    fmadd.s  fa0, fa0, fa1, ft4
    flw      ft4, 28(t0)
    fmadd.s  fa0, fa0, fa1, ft4
    flw      ft4, 32(t0)
    fmadd.s  fa0, fa0, fa1, ft4
    flw      ft4, 36(t0)
    fmadd.s  fa0, fa0, fa1, ft4
    flw      ft4, 40(t0)
    fmadd.s  fa0, fa0, fa1, ft4
    slli     t1, t1, 23                # add n to the exponent bits
    fmv.x.w  t2, fa0
    addw     t1, t1, t2
    fmv.w.x  fa0, t1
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
