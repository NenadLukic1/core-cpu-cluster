# void log(size_t n, const float *x, float *y): natural logarithm of positive normal numbers. a0 = n, a1 = x, a2 = y
# x = 2^k * m with m between sqrt(1/2) and sqrt(2), so log(x) = k * ln 2 + log(m)
# f = m - 1, s = f / (2 + f), and log(m) = f - f^2/2 + s * (f^2/2 + a polynomial in s^2), as in FreeBSD msun
log:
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
    vfmv.v.f    v8, ft0                   # only the bits matter here
    vsub.vv     v0, v0, v8
    vsra.vi     v4, v0, 23                # k, from the exponent bits
    vsll.vi     v12, v4, 23
    vsub.vv     v0, v0, v12
    vadd.vv     v0, v0, v8                # the bits of m
    vfcvt.f.x.v v4, v4
    vfsub.vf    v0, v0, ft1               # f
    vfadd.vf    v8, v0, ft2
    vfdiv.vv    v8, v0, v8                # s = f / (2 + f)
    vfmul.vv    v12, v8, v8               # s squared
    vfmul.vv    v16, v0, v0
    vfmul.vf    v16, v16, ft3             # f^2 / 2
    vfmv.v.f    v20, ft6
    vfmv.v.f    v24, ft7
    vfmadd.vv   v20, v12, v24             # Horner
    vfmv.v.f    v24, ft8
    vfmadd.vv   v20, v12, v24
    vfmv.v.f    v24, ft9
    vfmadd.vv   v20, v12, v24
    vfmadd.vv   v20, v12, v16             # f^2/2 + polynomial
    vfmul.vv    v20, v20, v8
    vfmacc.vf   v20, ft5, v4              # + k * lower part of ln 2
    vfsub.vv    v20, v20, v16
    vfadd.vv    v20, v20, v0
    vfmacc.vf   v20, ft4, v4              # + k * upper part of ln 2
    vse32.v     v20, (a2)
    sh2add      a1, t0, a1
    sh2add      a2, t0, a2
    sub         a0, a0, t0
    bnez        a0, loop
    ret
    .section    .rodata
    .balign     64
table:
    .word       0x3f3504f3                # the bits of sqrt(1/2)
    .word       0x3f800000                # 1
    .word       0x40000000                # 2
    .word       0x3f000000                # 1/2
    .word       0x3f317180                # ln 2, upper part
    .word       0x3717f7d1                # ln 2, lower part
    .word       0x3e789e26                # coefficient 4
    .word       0x3e91e9ee                # coefficient 3
    .word       0x3eccce13                # coefficient 2
    .word       0x3f2aaaaa                # coefficient 1
