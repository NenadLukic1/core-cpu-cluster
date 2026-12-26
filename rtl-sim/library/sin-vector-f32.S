# void sin(size_t n, const float *x, float *y): y[i] = sin(x[i]), for small and medium x
# x = n * pi + r, so sin(x) = sin(r), negated when n is odd; sin(r) is a polynomial. a0 = n, a1 = x, a2 = y
sin:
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
loop:
    vsetvli     t0, a0, e32, m4, ta, ma
    vle32.v     v0, (a1)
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
    vfmul.vv    v16, v16, v0
    vfmacc.vv   v0, v8, v16               # r + r^3 * p
    vsll.vi     v4, v4, 31                # n odd: flip the sign bit
    vxor.vv     v0, v0, v4
    vse32.v     v0, (a2)
    sh2add      a1, t0, a1
    sh2add      a2, t0, a2
    sub         a0, a0, t0
    bnez        a0, loop
    ret
    .section    .rodata
    .balign     64
table:
    .word       0x3ea2f983                # 1 / pi
    .word       0x40490000                # pi, part 1 of 3
    .word       0x3a7da000                # pi, part 2 of 3
    .word       0x34222169                # pi, part 3 of 3
    .word       0x2f309231                # 1 / 13!
    .word       0xb2d7322b                # -1 / 11!
    .word       0x3638ef1d                # 1 / 9!
    .word       0xb9500d01                # -1 / 7!
    .word       0x3c088889                # 1 / 5!
    .word       0xbe2aaaab                # -1 / 3!
