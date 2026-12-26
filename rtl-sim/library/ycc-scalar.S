# void ycc_rgb_convert(cinfo, unsigned char ***input_buf, unsigned input_row, unsigned char **output_buf, int num_rows)
# a0 = cinfo, a1 = input_buf, a2 = input_row, a3 = output_buf, a4 = num_rows
# libjpeg-turbo a09e1684, src/jdcolext.c, compiled with Clang 20 -O2 for this example.
# Licence: see jpeg/README.md next to this file
ycc_rgb_convert:
    blez      a4, L5
    addi      sp, sp, -64
    sd        s0, 56(sp)
    sd        s1, 48(sp)
    sd        s2, 40(sp)
    sd        s3, 32(sp)
    sd        s4, 24(sp)
    sd        s5, 16(sp)
    sd        s6, 8(sp)
    ld        t1, 616(a0)
    ld        a5, 424(a0)
    lwu       a0, 136(a0)
    ld        a6, 40(t1)
    ld        a7, 48(t1)
    ld        t0, 56(t1)
    ld        t1, 64(t1)
    sh1add    t2, a0, a0
    li        t3, 2
    j         L2
L1:
    addiw     a4, t4, -1
    addi      a2, a2, 1
    addi      a3, a3, 8
    blt       t4, t3, L4
L2:
    mv        t4, a4
    beqz      a0, L1
    ld        t5, 0(a1)
    ld        t6, 8(a1)
    ld        s0, 16(a1)
    ld        a4, 0(a3)
    sh3add.uw t5, a2, t5
    sh3add.uw t6, a2, t6
    sh3add.uw s0, a2, s0
    ld        t5, 0(t5)
    ld        t6, 0(t6)
    ld        s0, 0(s0)
    add       s1, a4, t2
L3:
    lbu       s2, 0(s0)
    lbu       s3, 0(t5)
    sh2add    s4, s2, a6
    lw        s4, 0(s4)
    lbu       s5, 0(t6)
    add       s6, a5, s3
    add       s4, s6, s4
    lbu       s4, 0(s4)
    sh3add    s6, s5, t1
    sh3add    s2, s2, t0
    sb        s4, 0(a4)
    ld        s4, 0(s6)
    ld        s2, 0(s2)
    add       s6, a5, s3
    add       s2, s2, s4
    srli      s2, s2, 16
    sext.w    s2, s2
    add       s2, s6, s2
    lbu       s2, 0(s2)
    sh2add    s4, s5, a7
    sb        s2, 1(a4)
    lw        s2, 0(s4)
    add       s3, a5, s3
    add       s2, s3, s2
    lbu       s2, 0(s2)
    addi      t5, t5, 1
    addi      t6, t6, 1
    sb        s2, 2(a4)
    addi      a4, a4, 3
    addi      s0, s0, 1
    bne       a4, s1, L3
    j         L1
L4:
    ld        s0, 56(sp)
    ld        s1, 48(sp)
    ld        s2, 40(sp)
    ld        s3, 32(sp)
    ld        s4, 24(sp)
    ld        s5, 16(sp)
    ld        s6, 8(sp)
    addi      sp, sp, 64
L5:
    ret
