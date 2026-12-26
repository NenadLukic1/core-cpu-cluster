# void sin(size_t n, const double *x, double *y): y[i] = sin(x[i]), for small and medium x
# x = n * pi + r, so sin(x) = sin(r), negated when n is odd; sin(r) is a polynomial. a0 = n, a1 = x, a2 = y
sin:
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
loop:
    vsetvli     t0, a0, e64, m4, ta, ma
    vle64.v     v0, (a1)
    vfmul.vf    v4, v0, ft0
    vfcvt.x.f.v v4, v4                    # n, rounded to the nearest whole number
    vfcvt.f.x.v v8, v4
    vfnmsac.vf  v0, ft1, v8               # r = x - n * pi, in three steps
    vfnmsac.vf  v0, ft2, v8
    vfnmsac.vf  v0, ft3, v8
    vfmul.vv    v16, v0, v0               # r squared
    vfmv.v.f    v8, ft4
    vfmv.v.f    v12, ft5
    vfmadd.vv   v8, v16, v12              # Horner: p = p * r^2 + next coefficient
    vfmv.v.f    v12, ft6
    vfmadd.vv   v8, v16, v12
    vfmv.v.f    v12, ft7
    vfmadd.vv   v8, v16, v12
    vfmv.v.f    v12, ft8
    vfmadd.vv   v8, v16, v12
    vfmv.v.f    v12, ft9
    vfmadd.vv   v8, v16, v12
    vfmv.v.f    v12, ft10
    vfmadd.vv   v8, v16, v12
    vfmv.v.f    v12, ft11
    vfmadd.vv   v8, v16, v12
    vfmv.v.f    v12, fa0
    vfmadd.vv   v8, v16, v12
    vfmv.v.f    v12, fa1
    vfmadd.vv   v8, v16, v12
    vfmul.vv    v16, v16, v0
    vfmacc.vv   v0, v8, v16               # r + r^3 * p
    vsll.vi     v4, v4, 31                # n odd: flip the sign bit
    vsll.vi     v4, v4, 31
    vsll.vi     v4, v4, 1
    vxor.vv     v0, v0, v4
    vse64.v     v0, (a2)
    sh3add      a1, t0, a1
    sh3add      a2, t0, a2
    sub         a0, a0, t0
    bnez        a0, loop
    ret
    .section    .rodata
    .balign     64
table:
    .dword      0x3fd45f306dc9c883        # 1 / pi
    .dword      0x400921fb50000000        # pi, part 1 of 3
    .dword      0x3e6110b460000000        # pi, part 2 of 3
    .dword      0x3ca1a62630000000        # pi, part 3 of 3
    .dword      0x3bd71b8ef6dcf572        # 1 / 21!
    .dword      0xbc62f49b46814157        # -1 / 19!
    .dword      0x3ce952c77030ad4a        # 1 / 17!
    .dword      0xbd6ae7f3e733b81f        # -1 / 15!
    .dword      0x3de6124613a86d09        # 1 / 13!
    .dword      0xbe5ae64567f544e4        # -1 / 11!
    .dword      0x3ec71de3a556c734        # 1 / 9!
    .dword      0xbf2a01a01a01a01a        # -1 / 7!
    .dword      0x3f81111111111111        # 1 / 5!
    .dword      0xbfc5555555555555        # -1 / 3!
