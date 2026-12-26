# void sin(size_t n, const double *x, double *y): y[i] = sin(x[i]), for small and medium x[i]
# x = n * pi + r, so sin(x) = sin(r), negated when n is odd; sin(r) is a polynomial. a0 = n, a1 = x, a2 = y
# One call covers the whole array; no element needs the result of another one
sin:
    la       t0, table
    fld      ft0, 0(t0)
    fld      ft1, 8(t0)
    fld      ft2, 16(t0)
    fld      ft3, 24(t0)
    fld      ft4, 32(t0)
    fld      ft5, 40(t0)
    fld      ft6, 48(t0)
    fld      ft7, 56(t0)
    fld      ft8, 64(t0)
    fld      ft9, 72(t0)
    fld      ft10, 80(t0)
    fld      ft11, 88(t0)
    fld      fa7, 96(t0)
    fld      fa6, 104(t0)
loop:
    fld      fa5, 0(a1)
    fmul.d   fa4, fa5, ft0
    fcvt.l.d t1, fa4, rne              # n, rounded to the nearest whole number
    fcvt.d.l fa4, t1
    fnmsub.d fa5, fa4, ft1, fa5        # r = x - n * pi, in three steps
    fnmsub.d fa5, fa4, ft2, fa5
    fnmsub.d fa5, fa4, ft3, fa5
    fmul.d   fa3, fa5, fa5             # r squared
    fmadd.d  fa2, ft4, fa3, ft5        # Horner: p = p * r^2 + next coefficient
    fmadd.d  fa2, fa2, fa3, ft6
    fmadd.d  fa2, fa2, fa3, ft7
    fmadd.d  fa2, fa2, fa3, ft8
    fmadd.d  fa2, fa2, fa3, ft9
    fmadd.d  fa2, fa2, fa3, ft10
    fmadd.d  fa2, fa2, fa3, ft11
    fmadd.d  fa2, fa2, fa3, fa7
    fmadd.d  fa2, fa2, fa3, fa6
    fmul.d   fa3, fa3, fa5
    fmadd.d  fa2, fa2, fa3, fa5        # r + r^3 * p
    slli     t1, t1, 63                # n odd: flip the sign bit
    fmv.x.d  t2, fa2
    xor      t1, t1, t2
    sd       t1, 0(a2)
    addi     a1, a1, 8
    addi     a2, a2, 8
    addi     a0, a0, -1
    bnez     a0, loop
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
