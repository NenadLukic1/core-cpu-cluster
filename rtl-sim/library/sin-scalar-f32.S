# void sin(size_t n, const float *x, float *y): y[i] = sin(x[i]), for small and medium x[i]
# x = n * pi + r, so sin(x) = sin(r), negated when n is odd; sin(r) is a polynomial. a0 = n, a1 = x, a2 = y
# One call covers the whole array; no element needs the result of another one
sin:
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
loop:
    flw      ft10, 0(a1)
    fmul.s   ft11, ft10, ft0
    fcvt.w.s t1, ft11, rne             # n, rounded to the nearest whole number
    fcvt.s.w ft11, t1
    fnmsub.s ft10, ft11, ft1, ft10     # r = x - n * pi, in three steps
    fnmsub.s ft10, ft11, ft2, ft10
    fnmsub.s ft10, ft11, ft3, ft10
    fmul.s   fa7, ft10, ft10           # r squared
    fmadd.s  fa6, ft4, fa7, ft5        # Horner: p = p * r^2 + next coefficient
    fmadd.s  fa6, fa6, fa7, ft6
    fmadd.s  fa6, fa6, fa7, ft7
    fmadd.s  fa6, fa6, fa7, ft8
    fmadd.s  fa6, fa6, fa7, ft9
    fmul.s   fa7, fa7, ft10
    fmadd.s  fa6, fa6, fa7, ft10       # r + r^3 * p
    slli     t1, t1, 31                # n odd: flip the sign bit
    fmv.x.w  t2, fa6
    xor      t1, t1, t2
    sw       t1, 0(a2)
    addi     a1, a1, 4
    addi     a2, a2, 4
    addi     a0, a0, -1
    bnez     a0, loop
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
