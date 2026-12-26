# void log(size_t n, const double *x, double *y): natural logarithm of positive normal numbers. a0 = n, a1 = x, a2 = y
# x = 2^k * m with m between sqrt(1/2) and sqrt(2), so log(x) = k * ln 2 + log(m)
# f = m - 1, s = f / (2 + f), and log(m) = f - f^2/2 + s * (f^2/2 + a polynomial in s^2), as in FreeBSD msun
log:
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
loop:
    vsetvli     t0, a0, e64, m4, ta, ma
    vle64.v     v0, (a1)
    vfmv.v.f    v8, ft0                   # only the bits matter here
    vsub.vv     v0, v0, v8
    vsra.vi     v4, v0, 31                # k, from the exponent bits
    vsra.vi     v4, v4, 21
    vsll.vi     v12, v4, 31
    vsll.vi     v12, v12, 21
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
    vfmv.v.f    v24, ft10
    vfmadd.vv   v20, v12, v24
    vfmv.v.f    v24, ft11
    vfmadd.vv   v20, v12, v24
    vfmv.v.f    v24, fa0
    vfmadd.vv   v20, v12, v24
    vfmadd.vv   v20, v12, v16             # f^2/2 + polynomial
    vfmul.vv    v20, v20, v8
    vfmacc.vf   v20, ft5, v4              # + k * lower part of ln 2
    vfsub.vv    v20, v20, v16
    vfadd.vv    v20, v20, v0
    vfmacc.vf   v20, ft4, v4              # + k * upper part of ln 2
    vse64.v     v20, (a2)
    sh3add      a1, t0, a1
    sh3add      a2, t0, a2
    sub         a0, a0, t0
    bnez        a0, loop
    ret
    .section    .rodata
    .balign     64
table:
    .dword      0x3fe6a09e667f3bcd        # the bits of sqrt(1/2)
    .dword      0x3ff0000000000000        # 1
    .dword      0x4000000000000000        # 2
    .dword      0x3fe0000000000000        # 1/2
    .dword      0x3fe62e42fee00000        # ln 2, upper part
    .dword      0x3dea39ef35793c76        # ln 2, lower part
    .dword      0x3fc2f112df3e5244        # coefficient 7
    .dword      0x3fc39a09d078c69f        # coefficient 6
    .dword      0x3fc7466496cb03de        # coefficient 5
    .dword      0x3fcc71c51d8e78af        # coefficient 4
    .dword      0x3fd2492494229359        # coefficient 3
    .dword      0x3fd999999997fa04        # coefficient 2
    .dword      0x3fe5555555555593        # coefficient 1
