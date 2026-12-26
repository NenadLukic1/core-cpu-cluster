# void exp(size_t n, const float *x, float *y): y[i] = e to the power x[i], for results that are normal numbers
# x = n * ln 2 + r, so exp(x) = 2^n * exp(r); exp(r) is a polynomial. a0 = n, a1 = x, a2 = y
exp:
    la          t0, table
    flw         ft0, 0(t0)
    flw         ft1, 4(t0)
    flw         ft2, 8(t0)
    flw         ft3, 12(t0)
    flw         ft4, 16(t0)
    flw         ft5, 20(t0)
    flw         ft6, 24(t0)
    flw         ft7, 28(t0)
    flw         ft8, 32(t0)
    flw         ft9, 36(t0)
    flw         ft10, 40(t0)
loop:
    vsetvli     t0, a0, e32, m4, ta, ma
    vle32.v     v0, (a1)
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
    vsll.vi     v4, v4, 23                # add n to the exponent bits
    vadd.vv     v8, v8, v4
    vse32.v     v8, (a2)
    sh2add      a1, t0, a1
    sh2add      a2, t0, a2
    sub         a0, a0, t0
    bnez        a0, loop
    ret
    .section    .rodata
    .balign     64
table:
    .word       0x3fb8aa3b                # 1 / ln 2
    .word       0x3f317200                # ln 2, upper part
    .word       0x35bfbe8e                # ln 2, lower part
    .word       0x39500d01                # 1 / 7!
    .word       0x3ab60b61                # 1 / 6!
    .word       0x3c088889                # 1 / 5!
    .word       0x3d2aaaab                # 1 / 4!
    .word       0x3e2aaaab                # 1 / 3!
    .word       0x3f000000                # 1 / 2!
    .word       0x3f800000                # 1 / 1!
    .word       0x3f800000                # 1 / 0!
