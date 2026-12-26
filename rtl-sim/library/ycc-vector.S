# void jsimd_ycc_rgb_convert_rvv(unsigned out_width, unsigned char ***input_buf, unsigned input_row, unsigned char **output_buf, int num_rows)
# a0 = out_width, a1 = input_buf, a2 = input_row, a3 = output_buf, a4 = num_rows
# libjpeg-turbo a09e1684, simd/riscv64/jdcolext-rvv.c, compiled with Clang 20 -O2 for this example.
# Licence: see jpeg/README.md next to this file
jsimd_ycc_rgb_convert_rvv:
    blez       a4, L5
    addi       sp, sp, -32
    sd         s0, 24(sp)
    sd         s1, 16(sp)
    sd         s2, 8(sp)
    li         a5, 2
    li         a6, 128
    lui        a7, 6
    lui        t0, 1048572
    lui        t1, 1048570
    lui        t2, 5
    addi       a7, a7, 1769
    addi       t0, t0, 1442
    addi       t1, t1, 2022
    addi       t2, t2, -1746
    j          L2
L1:
    addiw      a4, t3, -1
    addi       a2, a2, 1
    addi       a3, a3, 8
    blt        t3, a5, L4
L2:
    mv         t3, a4
    beqz       a0, L1
    ld         t4, 16(a1)
    ld         t5, 8(a1)
    ld         t6, 0(a1)
    ld         a4, 0(a3)
    sh3add.uw  t4, a2, t4
    sh3add.uw  t5, a2, t5
    sh3add.uw  t6, a2, t6
    ld         t4, 0(t4)
    ld         t5, 0(t5)
    ld         t6, 0(t6)
    csrwi      vxrm, 0
    mv         s0, a0
L3:
    zext.w     s1, s0
    vsetvli    s1, s1, e16, m4, ta, ma
    vle8.v     v8, (t6)
    vle8.v     v10, (t5)
    vle8.v     v12, (t4)
    sh1add     s2, s1, s1
    add        t6, t6, s1
    add        t5, t5, s1
    subw       s0, s0, s1
    vzext.vf2  v16, v8
    vzext.vf2  v20, v10
    vzext.vf2  v8, v12
    vsub.vx    v12, v20, a6
    vsub.vx    v8, v8, a6
    vadd.vv    v20, v8, v8
    vwmul.vx   v24, v12, t1
    vwmacc.vx  v24, t2, v8
    vnclip.wi  v4, v24, 16
    vadd.vv    v24, v8, v16
    vadd.vv    v12, v12, v12
    vsub.vv    v8, v16, v8
    vmulh.vx   v20, v20, a7
    vadd.vv    v16, v12, v16
    vmulh.vx   v12, v12, t0
    vadd.vi    v20, v20, 1
    vadd.vi    v12, v12, 1
    vsra.vi    v20, v20, 1
    vsra.vi    v12, v12, 1
    vadd.vv    v8, v4, v8
    vadd.vv    v20, v20, v24
    vadd.vv    v12, v12, v16
    vmax.vx    v8, v8, zero
    vmax.vx    v16, v20, zero
    vmax.vx    v12, v12, zero
    vsetvli    zero, zero, e8, m2, ta, ma
    vnclipu.wi v20, v16, 0
    vnclipu.wi v24, v12, 0
    vnclipu.wi v22, v8, 0
    vsseg3e8.v v20, (a4)
    add        a4, a4, s2
    add        t4, t4, s1
    bnez       s0, L3
    j          L1
L4:
    ld         s0, 24(sp)
    ld         s1, 16(sp)
    ld         s2, 8(sp)
    addi       sp, sp, 32
L5:
    ret
