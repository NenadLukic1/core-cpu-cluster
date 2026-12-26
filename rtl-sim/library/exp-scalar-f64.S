# void exp(size_t n, const double *x, double *y): y[i] = e to the power x[i], for results that are normal numbers
# x = n * ln 2 + r, so exp(x) = 2^n * exp(r); exp(r) is a polynomial. a0 = n, a1 = x, a2 = y
# One call covers the whole array; no element needs the result of another one
exp:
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
    fld      fa5, 112(t0)
    fld      fa4, 120(t0)
    fld      fa3, 128(t0)
loop:
    fld      fa2, 0(a1)
    fmul.d   fa1, fa2, ft0
    fcvt.l.d t1, fa1, rne              # n, rounded to the nearest whole number
    fcvt.d.l fa1, t1
    fnmsub.d fa2, fa1, ft1, fa2        # r = x - n * ln 2, in two steps
    fnmsub.d fa2, fa1, ft2, fa2
    fmadd.d  fa0, ft3, fa2, ft4        # Horner: p = p * r + next coefficient
    fmadd.d  fa0, fa0, fa2, ft5
    fmadd.d  fa0, fa0, fa2, ft6
    fmadd.d  fa0, fa0, fa2, ft7
    fmadd.d  fa0, fa0, fa2, ft8
    fmadd.d  fa0, fa0, fa2, ft9
    fmadd.d  fa0, fa0, fa2, ft10
    fmadd.d  fa0, fa0, fa2, ft11
    fmadd.d  fa0, fa0, fa2, fa7
    fmadd.d  fa0, fa0, fa2, fa6
    fmadd.d  fa0, fa0, fa2, fa5
    fmadd.d  fa0, fa0, fa2, fa4
    fmadd.d  fa0, fa0, fa2, fa3
    slli     t1, t1, 52                # add n to the exponent bits
    fmv.x.d  t2, fa0
    add      t1, t1, t2
    sd       t1, 0(a2)
    addi     a1, a1, 8
    addi     a2, a2, 8
    addi     a0, a0, -1
    bnez     a0, loop
    ret
    .section .rodata
    .balign  64
table:
    .dword   0x3ff71547652b82fe        # 1 / ln 2
    .dword   0x3fe62e42fee00000        # ln 2, upper part
    .dword   0x3dea39ef35793c76        # ln 2, lower part
    .dword   0x3de6124613a86d09        # 1 / 13!
    .dword   0x3e21eed8eff8d898        # 1 / 12!
    .dword   0x3e5ae64567f544e4        # 1 / 11!
    .dword   0x3e927e4fb7789f5c        # 1 / 10!
    .dword   0x3ec71de3a556c734        # 1 / 9!
    .dword   0x3efa01a01a01a01a        # 1 / 8!
    .dword   0x3f2a01a01a01a01a        # 1 / 7!
    .dword   0x3f56c16c16c16c17        # 1 / 6!
    .dword   0x3f81111111111111        # 1 / 5!
    .dword   0x3fa5555555555555        # 1 / 4!
    .dword   0x3fc5555555555555        # 1 / 3!
    .dword   0x3fe0000000000000        # 1 / 2!
    .dword   0x3ff0000000000000        # 1 / 1!
    .dword   0x3ff0000000000000        # 1 / 0!
