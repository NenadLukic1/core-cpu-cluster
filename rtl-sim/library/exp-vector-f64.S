# void exp(size_t n, const double *x, double *y): y[i] = e to the power x[i], for results that are normal numbers
# x = n * ln 2 + r, so exp(x) = 2^n * exp(r); exp(r) is a polynomial. a0 = n, a1 = x, a2 = y
exp:
    la          t0, table
    fld         ft0, 0(t0)
    fld         ft1, 8(t0)
    fld         ft2, 16(t0)
    fld         ft3, 24(t0)
    fld         ft4, 32(t0)
    fld         ft5, 40(t0)
    fld         ft6, 48(t0)
    fld         ft7, 56(t0)
    fld         ft8, 64(t0)
    fld         ft9, 72(t0)
    fld         ft10, 80(t0)
    fld         ft11, 88(t0)
    fld         fa0, 96(t0)
    fld         fa1, 104(t0)
    fld         fa2, 112(t0)
    fld         fa3, 120(t0)
    fld         fa4, 128(t0)
loop:
    vsetvli     t0, a0, e64, m4, ta, ma
    vle64.v     v0, (a1)
    vfmul.vf    v4, v0, ft0
    vfcvt.x.f.v v4, v4                    # n, rounded to the nearest whole number
    vfcvt.f.x.v v8, v4
    vfnmsac.vf  v0, ft1, v8               # r = x - n * ln 2, in two steps
    vfnmsac.vf  v0, ft2, v8
    vfmv.v.f    v8, ft3
    vfmv.v.f    v12, ft4
    vfmadd.vv   v8, v0, v12               # Horner: p = p * r + next coefficient
    vfmv.v.f    v12, ft5
    vfmadd.vv   v8, v0, v12
    vfmv.v.f    v12, ft6
    vfmadd.vv   v8, v0, v12
    vfmv.v.f    v12, ft7
    vfmadd.vv   v8, v0, v12
    vfmv.v.f    v12, ft8
    vfmadd.vv   v8, v0, v12
    vfmv.v.f    v12, ft9
    vfmadd.vv   v8, v0, v12
    vfmv.v.f    v12, ft10
    vfmadd.vv   v8, v0, v12
    vfmv.v.f    v12, ft11
    vfmadd.vv   v8, v0, v12
    vfmv.v.f    v12, fa0
    vfmadd.vv   v8, v0, v12
    vfmv.v.f    v12, fa1
    vfmadd.vv   v8, v0, v12
    vfmv.v.f    v12, fa2
    vfmadd.vv   v8, v0, v12
    vfmv.v.f    v12, fa3
    vfmadd.vv   v8, v0, v12
    vfmv.v.f    v12, fa4
    vfmadd.vv   v8, v0, v12
    vsll.vi     v4, v4, 31                # add n to the exponent bits
    vsll.vi     v4, v4, 21
    vadd.vv     v8, v8, v4
    vse64.v     v8, (a2)
    sh3add      a1, t0, a1
    sh3add      a2, t0, a2
    sub         a0, a0, t0
    bnez        a0, loop
    ret
    .section    .rodata
    .balign     64
table:
    .dword      0x3ff71547652b82fe        # 1 / ln 2
    .dword      0x3fe62e42fee00000        # ln 2, upper part
    .dword      0x3dea39ef35793c76        # ln 2, lower part
    .dword      0x3de6124613a86d09        # 1 / 13!
    .dword      0x3e21eed8eff8d898        # 1 / 12!
    .dword      0x3e5ae64567f544e4        # 1 / 11!
    .dword      0x3e927e4fb7789f5c        # 1 / 10!
    .dword      0x3ec71de3a556c734        # 1 / 9!
    .dword      0x3efa01a01a01a01a        # 1 / 8!
    .dword      0x3f2a01a01a01a01a        # 1 / 7!
    .dword      0x3f56c16c16c16c17        # 1 / 6!
    .dword      0x3f81111111111111        # 1 / 5!
    .dword      0x3fa5555555555555        # 1 / 4!
    .dword      0x3fc5555555555555        # 1 / 3!
    .dword      0x3fe0000000000000        # 1 / 2!
    .dword      0x3ff0000000000000        # 1 / 1!
    .dword      0x3ff0000000000000        # 1 / 0!
