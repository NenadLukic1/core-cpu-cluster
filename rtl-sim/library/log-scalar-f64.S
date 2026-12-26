# void log(size_t n, const double *x, double *y): natural logarithm of positive normal numbers
# a0 = n, a1 = x, a2 = y
# x = 2^k * m with m between sqrt(1/2) and sqrt(2), so log(x) = k * ln 2 + log(m)
# f = m - 1, s = f / (2 + f), and log(m) = f - f^2/2 + s * (f^2/2 + a polynomial in s^2), as in FreeBSD msun
# One call covers the whole array; no element needs the result of another one
log:
    la       t0, table
    ld       t1, 0(t0)
    fld      ft0, 8(t0)
    fld      ft1, 16(t0)
    fld      ft2, 24(t0)
    fld      ft3, 32(t0)
    fld      ft4, 40(t0)
    fld      ft5, 48(t0)
    fld      ft6, 56(t0)
    fld      ft7, 64(t0)
    fld      ft8, 72(t0)
    fld      ft9, 80(t0)
    fld      ft10, 88(t0)
    fld      ft11, 96(t0)
loop:
    ld       t2, 0(a1)
    sub      t2, t2, t1
    srai     t3, t2, 52                # k, from the exponent bits
    slli     t4, t3, 52
    sub      t2, t2, t4
    add      t2, t2, t1                # the bits of m
    fmv.d.x  fa7, t2
    fcvt.d.l fa6, t3
    fsub.d   fa7, fa7, ft0             # f
    fadd.d   fa5, fa7, ft1
    fdiv.d   fa5, fa7, fa5             # s = f / (2 + f)
    fmul.d   fa4, fa5, fa5             # s squared
    fmul.d   fa3, fa7, fa7
    fmul.d   fa3, fa3, ft2             # f^2 / 2
    fmadd.d  fa2, ft5, fa4, ft6        # Horner
    fmadd.d  fa2, fa2, fa4, ft7
    fmadd.d  fa2, fa2, fa4, ft8
    fmadd.d  fa2, fa2, fa4, ft9
    fmadd.d  fa2, fa2, fa4, ft10
    fmadd.d  fa2, fa2, fa4, ft11
    fmadd.d  fa2, fa2, fa4, fa3        # f^2/2 + polynomial
    fmul.d   fa2, fa2, fa5
    fmadd.d  fa2, fa6, ft4, fa2        # + k * lower part of ln 2
    fsub.d   fa2, fa2, fa3
    fadd.d   fa2, fa2, fa7
    fmadd.d  fa2, fa6, ft3, fa2        # + k * upper part of ln 2
    fsd      fa2, 0(a2)
    addi     a1, a1, 8
    addi     a2, a2, 8
    addi     a0, a0, -1
    bnez     a0, loop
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
