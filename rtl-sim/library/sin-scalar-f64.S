# double sin(double x), for small and medium x
# x = n * pi + r, so sin(x) = sin(r), negated when n is odd; sin(r) is a polynomial. fa0 = x
sin:
    la       t0, table
    fld      ft0, 0(t0)
    fld      ft1, 8(t0)
    fld      ft2, 16(t0)
    fld      ft3, 24(t0)
    fmul.d   ft4, fa0, ft0
    fcvt.l.d t1, ft4, rne              # n, rounded to the nearest whole number
    fcvt.d.l ft4, t1
    fnmsub.d fa0, ft4, ft1, fa0        # r = x - n * pi, in three steps
    fnmsub.d fa0, ft4, ft2, fa0
    fnmsub.d fa0, ft4, ft3, fa0
    fmul.d   fa1, fa0, fa0             # r squared
    fld      fa2, 32(t0)
    fld      ft5, 40(t0)
    fmadd.d  fa2, fa2, fa1, ft5        # Horner: p = p * r^2 + next coefficient
    fld      ft5, 48(t0)
    fmadd.d  fa2, fa2, fa1, ft5
    fld      ft5, 56(t0)
    fmadd.d  fa2, fa2, fa1, ft5
    fld      ft5, 64(t0)
    fmadd.d  fa2, fa2, fa1, ft5
    fld      ft5, 72(t0)
    fmadd.d  fa2, fa2, fa1, ft5
    fld      ft5, 80(t0)
    fmadd.d  fa2, fa2, fa1, ft5
    fld      ft5, 88(t0)
    fmadd.d  fa2, fa2, fa1, ft5
    fld      ft5, 96(t0)
    fmadd.d  fa2, fa2, fa1, ft5
    fld      ft5, 104(t0)
    fmadd.d  fa2, fa2, fa1, ft5
    fmul.d   fa1, fa1, fa0
    fmadd.d  fa0, fa2, fa1, fa0        # r + r^3 * p
    slli     t1, t1, 63                # n odd: flip the sign bit
    fmv.x.d  t2, fa0
    xor      t1, t1, t2
    fmv.d.x  fa0, t1
    ret
    .section .rodata
    .balign  64
table:
    .dword   0x3fd45f306dc9c883        # 1 / pi
    .dword   0x400921fb50000000        # pi, part 1 of 3
    .dword   0x3e6110b460000000        # pi, part 2 of 3
    .dword   0x3ca1a62630000000        # pi, part 3 of 3
    .dword   0x3bd71b8ef6dcf572        # 1 / 21!
    .dword   0xbc62f49b46814157        # -1 / 19!
    .dword   0x3ce952c77030ad4a        # 1 / 17!
    .dword   0xbd6ae7f3e733b81f        # -1 / 15!
    .dword   0x3de6124613a86d09        # 1 / 13!
    .dword   0xbe5ae64567f544e4        # -1 / 11!
    .dword   0x3ec71de3a556c734        # 1 / 9!
    .dword   0xbf2a01a01a01a01a        # -1 / 7!
    .dword   0x3f81111111111111        # 1 / 5!
    .dword   0xbfc5555555555555        # -1 / 3!
