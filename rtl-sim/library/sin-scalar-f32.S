# float sin(float x), for small and medium x
# x = n * pi + r, so sin(x) = sin(r), negated when n is odd; sin(r) is a polynomial. fa0 = x
sin:
    la       t0, table
    flw      ft0, 0(t0)
    flw      ft1, 4(t0)
    flw      ft2, 8(t0)
    flw      ft3, 12(t0)
    fmul.s   ft4, fa0, ft0
    fcvt.w.s t1, ft4, rne              # n, rounded to the nearest whole number
    fcvt.s.w ft4, t1
    fnmsub.s fa0, ft4, ft1, fa0        # r = x - n * pi, in three steps
    fnmsub.s fa0, ft4, ft2, fa0
    fnmsub.s fa0, ft4, ft3, fa0
    fmul.s   fa1, fa0, fa0             # r squared
    flw      fa2, 16(t0)
    flw      ft5, 20(t0)
    fmadd.s  fa2, fa2, fa1, ft5        # Horner: p = p * r^2 + next coefficient
    flw      ft5, 24(t0)
    fmadd.s  fa2, fa2, fa1, ft5
    flw      ft5, 28(t0)
    fmadd.s  fa2, fa2, fa1, ft5
    flw      ft5, 32(t0)
    fmadd.s  fa2, fa2, fa1, ft5
    flw      ft5, 36(t0)
    fmadd.s  fa2, fa2, fa1, ft5
    fmul.s   fa1, fa1, fa0
    fmadd.s  fa0, fa2, fa1, fa0        # r + r^3 * p
    slli     t1, t1, 31                # n odd: flip the sign bit
    fmv.x.w  t2, fa0
    xor      t1, t1, t2
    fmv.w.x  fa0, t1
    ret
    .section .rodata
    .balign  64
table:
    .word    0x3ea2f983                # 1 / pi
    .word    0x40490000                # pi, part 1 of 3
    .word    0x3a7da000                # pi, part 2 of 3
    .word    0x34222169                # pi, part 3 of 3
    .word    0x2f309231                # 1 / 13!
    .word    0xb2d7322b                # -1 / 11!
    .word    0x3638ef1d                # 1 / 9!
    .word    0xb9500d01                # -1 / 7!
    .word    0x3c088889                # 1 / 5!
    .word    0xbe2aaaab                # -1 / 3!
