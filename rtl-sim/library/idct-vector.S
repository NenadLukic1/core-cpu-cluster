# void jsimd_idct_ifast_rvv(void *dct_table, short *coef_block, unsigned char **output_buf, unsigned output_col)
# a0 = dct_table, a1 = coef_block, a2 = output_buf, a3 = output_col
# libjpeg-turbo a09e1684, simd/riscv64/jidctfst-rvv.c, compiled with Clang 20 -O2 for this example.
# Licence: see jpeg/README.md next to this file
jsimd_idct_ifast_rvv:
    vsetvli        a4, zero, e16, m1, ta, ma
    addi           a4, a1, 16
    addi           a5, a1, 32
    addi           a6, a1, 48
    addi           a7, a1, 64
    vle16.v        v8, (a4)
    addi           a4, a1, 80
    vle16.v        v10, (a5)
    addi           a5, a1, 96
    vle16.v        v9, (a1)
    addi           a1, a1, 112
    vle16.v        v11, (a6)
    addi           a6, a0, 16
    vle16.v        v12, (a7)
    addi           a7, a0, 32
    vle16.v        v13, (a4)
    addi           a4, a0, 48
    vle16.v        v14, (a5)
    addi           a5, a0, 64
    vle16.v        v15, (a1)
    addi           t0, a0, 80
    vle16.v        v18, (a6)
    addi           t1, a0, 96
    vle16.v        v19, (a0)
    addi           a6, a0, 112
    vle16.v        v16, (a7)
    li             a0, 362
    vle16.v        v17, (a4)
    li             a1, 473
    vle16.v        v20, (a5)
    li             a4, 277
    vle16.v        v21, (t0)
    li             a5, -669
    vle16.v        v22, (t1)
    vsetvli        a7, zero, e16, m1, ta, ma
    vle16.v        v23, (a6)
    li             a6, -86
    vmul.vv        v19, v9, v19
    vsetvli        a7, zero, e8, m1, ta, ma
    vmv.v.x        v9, a6
    vsetvli        a6, zero, e16, m1, ta, ma
    vmul.vv        v18, v8, v18
    vsetvli        a6, zero, e8, m1, ta, ma
    vnot.v         v8, v9
    vsetvli        a6, zero, e16, m1, ta, ma
    vmul.vv        v10, v10, v16
    vmul.vv        v11, v11, v17
    vmul.vv        v12, v12, v20
    vmul.vv        v13, v13, v21
    vmul.vv        v14, v14, v22
    vmul.vv        v15, v15, v23
    vadd.vv        v16, v19, v12
    vsub.vv        v12, v19, v12
    vadd.vv        v17, v10, v14
    vsub.vv        v10, v10, v14
    vadd.vv        v14, v13, v11
    vsub.vv        v11, v13, v11
    vadd.vv        v13, v18, v15
    vsub.vv        v15, v18, v15
    vwmul.vx       v18, v10, a0
    vadd.vv        v10, v16, v17
    vsub.vv        v20, v16, v17
    vsub.vv        v16, v13, v14
    vadd.vv        v13, v13, v14
    vadd.vv        v14, v11, v15
    vwmul.vx       v22, v15, a4
    vwmul.vx       v24, v11, a5
    vnsra.wi       v11, v18, 8
    vwmul.vx       v26, v16, a0
    vwmul.vx       v28, v14, a1
    vnsra.wi       v14, v22, 8
    vnsra.wi       v15, v24, 8
    vadd.vv        v23, v10, v13
    vsub.vv        v19, v10, v13
    vsub.vv        v10, v11, v17
    vnsra.wi       v11, v26, 8
    vnsra.wi       v17, v28, 8
    vsub.vv        v13, v15, v13
    vmv.v.v        v16, v23
    vadd.vv        v15, v12, v10
    vsub.vv        v10, v12, v10
    vsub.vv        v12, v14, v17
    vadd.vv        v13, v17, v13
    vsub.vv        v11, v11, v13
    vadd.vv        v14, v15, v13
    vsub.vv        v21, v15, v13
    vadd.vv        v12, v12, v11
    vadd.vv        v13, v10, v11
    vsub.vv        v11, v10, v11
    vmv.v.v        v10, v14
    vadd.vv        v18, v20, v12
    vsub.vv        v15, v20, v12
    vmv.v.v        v17, v13
    vmv1r.v        v0, v9
    vsetvli        a6, zero, e64, m1, ta, mu
    vslide1up.vx   v16, v18, zero, v0.t
    vslide1up.vx   v10, v11, zero, v0.t
    vmv1r.v        v20, v15
    vslide1up.vx   v17, v21, zero, v0.t
    vslide1up.vx   v20, v19, zero, v0.t
    vmv.v.v        v22, v17
    vmv1r.v        v0, v8
    vslide1down.vx v18, v23, zero, v0.t
    vmv.v.v        v12, v20
    vslide1down.vx v11, v14, zero, v0.t
    vslide1down.vx v21, v13, zero, v0.t
    vslide1down.vx v19, v15, zero, v0.t
    vmv.v.v        v14, v21
    vsetvli        a6, zero, e32, m1, ta, mu
    vslide1down.vx v22, v16, zero, v0.t
    vmv1r.v        v13, v19
    vslide1down.vx v12, v10, zero, v0.t
    vmv.v.v        v15, v22
    vslide1down.vx v14, v18, zero, v0.t
    vslide1down.vx v13, v11, zero, v0.t
    vmv1r.v        v0, v9
    vslide1up.vx   v16, v17, zero, v0.t
    vmv.v.v        v17, v14
    vslide1up.vx   v10, v20, zero, v0.t
    vmv.v.v        v20, v16
    vslide1up.vx   v18, v21, zero, v0.t
    vslide1up.vx   v11, v19, zero, v0.t
    vmv.v.v        v21, v18
    vsetvli        a6, zero, e16, m1, ta, mu
    vslide1up.vx   v20, v10, zero, v0.t
    vslide1up.vx   v15, v12, zero, v0.t
    vslide1up.vx   v21, v11, zero, v0.t
    vslide1up.vx   v17, v13, zero, v0.t
    vmv1r.v        v0, v8
    vslide1down.vx v10, v16, zero, v0.t
    vslide1down.vx v12, v22, zero, v0.t
    vslide1down.vx v11, v18, zero, v0.t
    vsub.vv        v16, v11, v12
    vwmul.vx       v18, v16, a5
    li             a5, 128
    vadd.vv        v22, v20, v21
    vsub.vv        v23, v20, v21
    vadd.vv        v20, v15, v17
    vsub.vv        v15, v15, v17
    vwmul.vx       v24, v15, a0
    vadd.vv        v17, v22, v20
    vsub.vv        v15, v22, v20
    vnsra.wi       v21, v24, 8
    vslide1down.vx v13, v14, zero, v0.t
    vsub.vv        v14, v21, v20
    vsub.vv        v22, v10, v13
    vwmul.vx       v20, v22, a4
    ld             a4, 0(a2)
    vadd.vv        v11, v11, v12
    vadd.vv        v12, v23, v14
    vsub.vv        v14, v23, v14
    vadd.vv        v10, v10, v13
    vsub.vv        v13, v10, v11
    vwmul.vx       v24, v13, a0
    li             a0, 255
    add.uw         a4, a3, a4
    vadd.vv        v10, v10, v11
    vadd.vv        v11, v16, v22
    vnsra.wi       v13, v18, 8
    vwmul.vx       v18, v11, a1
    vnsra.wi       v16, v20, 8
    vsub.vv        v13, v13, v10
    vadd.vv        v20, v17, v10
    vsub.vv        v17, v17, v10
    vnsra.wi       v10, v24, 8
    vnsra.wi       v21, v18, 8
    vmv.v.v        v11, v20
    vsub.vv        v16, v16, v21
    vadd.vv        v13, v21, v13
    vsub.vv        v10, v10, v13
    vadd.vv        v18, v12, v13
    vsub.vv        v19, v12, v13
    vadd.vv        v16, v16, v10
    vadd.vv        v21, v14, v10
    vsub.vv        v10, v14, v10
    vmv.v.v        v13, v18
    vadd.vv        v12, v15, v16
    vsub.vv        v14, v15, v16
    vmv.v.v        v15, v21
    vmv1r.v        v0, v9
    vsetvli        a1, zero, e64, m1, ta, mu
    vslide1up.vx   v11, v12, zero, v0.t
    vslide1up.vx   v13, v10, zero, v0.t
    vmv1r.v        v16, v14
    vslide1up.vx   v15, v19, zero, v0.t
    vslide1up.vx   v16, v17, zero, v0.t
    vmv.v.v        v22, v15
    vmv1r.v        v0, v8
    vslide1down.vx v12, v20, zero, v0.t
    vmv.v.v        v20, v16
    vslide1down.vx v10, v18, zero, v0.t
    vslide1down.vx v19, v21, zero, v0.t
    vslide1down.vx v17, v14, zero, v0.t
    vmv.v.v        v14, v19
    vsetvli        a1, zero, e32, m1, ta, mu
    vslide1down.vx v22, v11, zero, v0.t
    vmv1r.v        v18, v17
    vslide1down.vx v20, v13, zero, v0.t
    vmv.v.v        v21, v22
    vslide1down.vx v14, v12, zero, v0.t
    vslide1down.vx v18, v10, zero, v0.t
    vmv1r.v        v0, v9
    vslide1up.vx   v11, v15, zero, v0.t
    vmv.v.v        v15, v14
    vslide1up.vx   v13, v16, zero, v0.t
    vmv.v.v        v16, v11
    vslide1up.vx   v12, v19, zero, v0.t
    vslide1up.vx   v10, v17, zero, v0.t
    vmv.v.v        v17, v12
    vsetvli        a1, zero, e16, m1, ta, mu
    vslide1up.vx   v16, v13, zero, v0.t
    vslide1up.vx   v21, v20, zero, v0.t
    vsra.vi        v16, v16, 5
    vslide1up.vx   v17, v10, zero, v0.t
    vsra.vi        v19, v21, 5
    vadd.vx        v16, v16, a5
    vslide1up.vx   v15, v18, zero, v0.t
    vsra.vi        v9, v17, 5
    vmax.vx        v16, v16, zero
    vadd.vx        v17, v19, a5
    vmv1r.v        v0, v8
    vslide1down.vx v13, v11, zero, v0.t
    vsra.vi        v11, v15, 5
    vmin.vx        v15, v16, a0
    vmax.vx        v16, v17, zero
    vslide1down.vx v20, v22, zero, v0.t
    vsra.vi        v13, v13, 5
    vmin.vx        v16, v16, a0
    vsetvli        zero, zero, e8, mf2, ta, ma
    vnsra.wi       v15, v15, 0
    vsetvli        zero, zero, e16, m1, ta, mu
    vslide1down.vx v10, v12, zero, v0.t
    vsra.vi        v12, v20, 5
    vadd.vx        v13, v13, a5
    vse8.v         v15, (a4)
    vslide1down.vx v18, v14, zero, v0.t
    vsra.vi        v8, v10, 5
    vmax.vx        v10, v13, zero
    vadd.vx        v12, v12, a5
    ld             a1, 8(a2)
    vsra.vi        v13, v18, 5
    vmin.vx        v10, v10, a0
    vmax.vx        v12, v12, zero
    vmin.vx        v12, v12, a0
    vsetvli        zero, zero, e8, mf2, ta, ma
    vnsra.wi       v10, v10, 0
    add.uw         a1, a3, a1
    vse8.v         v10, (a1)
    ld             a1, 16(a2)
    vsetvli        zero, zero, e16, m1, ta, ma
    vadd.vx        v9, v9, a5
    vmax.vx        v9, v9, zero
    vsetvli        zero, zero, e8, mf2, ta, ma
    vnsra.wi       v10, v16, 0
    add.uw         a1, a3, a1
    vse8.v         v10, (a1)
    ld             a1, 24(a2)
    vsetvli        zero, zero, e16, m1, ta, ma
    vmin.vx        v9, v9, a0
    vadd.vx        v8, v8, a5
    vsetvli        zero, zero, e8, mf2, ta, ma
    vnsra.wi       v10, v12, 0
    add.uw         a1, a3, a1
    vse8.v         v10, (a1)
    ld             a1, 32(a2)
    vsetvli        zero, zero, e16, m1, ta, ma
    vmax.vx        v8, v8, zero
    vmin.vx        v8, v8, a0
    vsetvli        zero, zero, e8, mf2, ta, ma
    vnsra.wi       v9, v9, 0
    add.uw         a1, a3, a1
    vse8.v         v9, (a1)
    ld             a1, 40(a2)
    vsetvli        zero, zero, e16, m1, ta, ma
    vadd.vx        v9, v11, a5
    vmax.vx        v9, v9, zero
    vsetvli        zero, zero, e8, mf2, ta, ma
    vnsra.wi       v8, v8, 0
    add.uw         a1, a3, a1
    vse8.v         v8, (a1)
    ld             a1, 48(a2)
    vsetvli        zero, zero, e16, m1, ta, ma
    vmin.vx        v8, v9, a0
    vadd.vx        v9, v13, a5
    vsetvli        zero, zero, e8, mf2, ta, ma
    vnsra.wi       v8, v8, 0
    add.uw         a1, a3, a1
    vse8.v         v8, (a1)
    ld             a1, 56(a2)
    vsetvli        zero, zero, e16, m1, ta, ma
    vmax.vx        v8, v9, zero
    vmin.vx        v8, v8, a0
    vsetvli        zero, zero, e8, mf2, ta, ma
    vnsra.wi       v8, v8, 0
    add.uw         a0, a3, a1
    vse8.v         v8, (a0)
    ret
