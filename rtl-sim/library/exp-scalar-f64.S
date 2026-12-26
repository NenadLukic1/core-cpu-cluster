# double exp(double x): e to the power x, for results that are normal numbers
# x = n * ln 2 + r, so exp(x) = 2^n * exp(r); exp(r) is a polynomial. fa0 = x
exp:
    la       t0, table
    fld      ft0, 0(t0)
    fld      ft1, 8(t0)
    fld      ft2, 16(t0)
    fmul.d   ft3, fa0, ft0
    fcvt.l.d t1, ft3, rne              # n, rounded to the nearest whole number
    fcvt.d.l ft3, t1
    fnmsub.d fa1, ft3, ft1, fa0        # r = x - n * ln 2, in two steps
    fnmsub.d fa1, ft3, ft2, fa1
    fld      fa0, 24(t0)
    fld      ft4, 32(t0)
    fmadd.d  fa0, fa0, fa1, ft4        # Horner: p = p * r + next coefficient
    fld      ft4, 40(t0)
    fmadd.d  fa0, fa0, fa1, ft4
    fld      ft4, 48(t0)
    fmadd.d  fa0, fa0, fa1, ft4
    fld      ft4, 56(t0)
    fmadd.d  fa0, fa0, fa1, ft4
    fld      ft4, 64(t0)
    fmadd.d  fa0, fa0, fa1, ft4
    fld      ft4, 72(t0)
    fmadd.d  fa0, fa0, fa1, ft4
    fld      ft4, 80(t0)
    fmadd.d  fa0, fa0, fa1, ft4
    fld      ft4, 88(t0)
    fmadd.d  fa0, fa0, fa1, ft4
    fld      ft4, 96(t0)
    fmadd.d  fa0, fa0, fa1, ft4
    fld      ft4, 104(t0)
    fmadd.d  fa0, fa0, fa1, ft4
    fld      ft4, 112(t0)
    fmadd.d  fa0, fa0, fa1, ft4
    fld      ft4, 120(t0)
    fmadd.d  fa0, fa0, fa1, ft4
    fld      ft4, 128(t0)
    fmadd.d  fa0, fa0, fa1, ft4
    slli     t1, t1, 52                # add n to the exponent bits
    fmv.x.d  t2, fa0
    add      t1, t1, t2
    fmv.d.x  fa0, t1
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
