# double log(double x): natural logarithm of a positive normal number. fa0 = x
# x = 2^k * m with m between sqrt(1/2) and sqrt(2), so log(x) = k * ln 2 + log(m)
# f = m - 1, s = f / (2 + f), and log(m) = f - f^2/2 + s * (f^2/2 + a polynomial in s^2), as in FreeBSD msun
log:
    la       t0, table
    ld       t1, 0(t0)
    fld      ft1, 8(t0)
    fld      ft2, 16(t0)
    fld      ft3, 24(t0)
    fld      ft4, 32(t0)
    fld      ft5, 40(t0)
    fmv.x.d  t2, fa0
    sub      t2, t2, t1
    srai     t3, t2, 52                # k, from the exponent bits
    slli     t4, t3, 52
    sub      t2, t2, t4
    add      t2, t2, t1                # the bits of m
    fmv.d.x  fa1, t2
    fcvt.d.l ft6, t3
    fsub.d   fa1, fa1, ft1             # f
    fadd.d   fa2, fa1, ft2
    fdiv.d   fa2, fa1, fa2             # s = f / (2 + f)
    fmul.d   fa3, fa2, fa2             # s squared
    fmul.d   fa4, fa1, fa1
    fmul.d   fa4, fa4, ft3             # f^2 / 2
    fld      fa5, 48(t0)
    fld      ft7, 56(t0)
    fmadd.d  fa5, fa5, fa3, ft7        # Horner
    fld      ft7, 64(t0)
    fmadd.d  fa5, fa5, fa3, ft7
    fld      ft7, 72(t0)
    fmadd.d  fa5, fa5, fa3, ft7
    fld      ft7, 80(t0)
    fmadd.d  fa5, fa5, fa3, ft7
    fld      ft7, 88(t0)
    fmadd.d  fa5, fa5, fa3, ft7
    fld      ft7, 96(t0)
    fmadd.d  fa5, fa5, fa3, ft7
    fmadd.d  fa5, fa5, fa3, fa4        # f^2/2 + polynomial
    fmul.d   fa5, fa5, fa2
    fmadd.d  fa5, ft6, ft5, fa5        # + k * lower part of ln 2
    fsub.d   fa5, fa5, fa4
    fadd.d   fa5, fa5, fa1
    fmadd.d  fa0, ft6, ft4, fa5        # + k * upper part of ln 2
    ret
    .section .rodata
    .balign  64
table:
    .dword   0x3fe6a09e667f3bcd        # the bits of sqrt(1/2)
    .dword   0x3ff0000000000000        # 1
    .dword   0x4000000000000000        # 2
    .dword   0x3fe0000000000000        # 1/2
    .dword   0x3fe62e42fee00000        # ln 2, upper part
    .dword   0x3dea39ef35793c76        # ln 2, lower part
    .dword   0x3fc2f112df3e5244        # coefficient 7
    .dword   0x3fc39a09d078c69f        # coefficient 6
    .dword   0x3fc7466496cb03de        # coefficient 5
    .dword   0x3fcc71c51d8e78af        # coefficient 4
    .dword   0x3fd2492494229359        # coefficient 3
    .dword   0x3fd999999997fa04        # coefficient 2
    .dword   0x3fe5555555555593        # coefficient 1
