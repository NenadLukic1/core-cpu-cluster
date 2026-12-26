# void jpeg_idct_ifast(cinfo, compptr, short *coef_block, unsigned char **output_buf, unsigned output_col)
# a0 = cinfo, a1 = compptr, a2 = coef_block, a3 = output_buf, a4 = output_col
# libjpeg-turbo a09e1684, src/jidctfst.c, compiled with Clang 20 -O2 for this example.
# Licence: see jpeg/README.md next to this file
jpeg_idct_ifast:
    addi    sp, sp, -336
    sd      s0, 328(sp)
    sd      s1, 320(sp)
    sd      s2, 312(sp)
    sd      s3, 304(sp)
    sd      s4, 296(sp)
    sd      s5, 288(sp)
    sd      s6, 280(sp)
    sd      s7, 272(sp)
    sd      s8, 264(sp)
    sd      s9, 256(sp)
    lui     a5, 1048534
    lui     a6, 30
    lui     t2, 23
    lui     t3, 17
    mv      t0, sp
    ld      a7, 424(a0)
    ld      t1, 88(a1)
    addi    a0, a5, 768
    addi    a1, a6, -1792
    addi    a5, t2, -1536
    addiw   a6, t3, 1280
    addi    a2, a2, 64
    addi    t2, sp, 32
    lui     t3, 1048560
L1:
    lhu     t4, -48(a2)
    lh      t5, -32(a2)
    or      t6, t4, t5
    slli    t6, t6, 48
    bnez    t6, L3
    lhu     t5, -16(a2)
    bnez    t5, L2
    lhu     t5, 0(a2)
    bnez    t5, L2
    lhu     t5, 16(a2)
    bnez    t5, L2
    lhu     t5, 32(a2)
    bnez    t5, L2
    lhu     t5, 48(a2)
    beqz    t5, L6
L2:
    li      t5, 0
    j       L4
L3:
    zext.h  t5, t5
L4:
    lh      t6, 32(a2)
    lh      s0, 0(t1)
    lh      s1, 16(t1)
    lh      s2, 32(t1)
    lh      s3, 48(t1)
    lh      s4, -64(a2)
    lh      s5, -16(a2)
    lh      s6, 0(a2)
    lh      s7, 16(a2)
    mul     s0, s0, s4
    mul     t5, s2, t5
    lh      s2, 64(t1)
    lh      s4, 80(t1)
    lh      s8, 96(t1)
    lh      s9, 112(t1)
    mul     s2, s2, s6
    lh      s6, 48(a2)
    mul     t6, s8, t6
    mul     t4, s1, t4
    mul     s1, s3, s5
    mul     s3, s4, s7
    mul     s4, s9, s6
    add     s5, s2, s0
    subw    s0, s0, s2
    sext.h  s2, t5
    sext.h  s6, t6
    add     t5, t6, t5
    add     t6, s3, s1
    subw    s1, s3, s1
    add     s3, s4, t4
    subw    s4, t4, s4
    subw    s2, s2, s6
    add     s6, t5, s5
    sext.h  s7, s3
    sext.h  s8, t6
    add     t4, s3, t6
    subw    t6, s7, s8
    sext.h  s3, t4
    sext.h  s6, s6
    add     s7, s3, s6
    subw    s3, s6, s3
    subw    s5, s5, t5
    sext.h  s1, s1
    sext.h  s4, s4
    mul     s2, s2, a5
    srliw   s2, s2, 16
    subw    t5, s2, t5
    add     s2, t5, s0
    subw    t5, s0, t5
    add     s0, s4, s1
    mul     s4, s4, a6
    mul     s1, s1, a0
    sext.h  s5, s5
    mulw    s0, s0, a1
    mul     t6, t6, a5
    and     s0, s0, t3
    srliw   t6, t6, 16
    add     s1, s0, s1
    sub     s0, s4, s0
    srliw   s1, s1, 16
    srli    s0, s0, 16
    sext.h  s2, s2
    sext.h  t5, t5
    subw    t4, s1, t4
    sext.h  s1, t4
    subw    t4, t6, t4
    sext.h  t6, t4
    add     t4, t4, s0
    add     s0, s1, s2
    subw    s1, s2, s1
    add     s2, t6, t5
    subw    t5, t5, t6
    sext.h  t4, t4
    sw      s7, 0(t0)
    sw      s0, 32(t0)
    sw      s2, 64(t0)
    add     t6, t4, s5
    sub     t4, s5, t4
    sw      t6, 128(t0)
    sw      t5, 160(t0)
    sw      s1, 192(t0)
    sw      s3, 224(t0)
    li      t5, 96
L5:
    add     t5, t0, t5
    addi    t0, t0, 4
    addi    t1, t1, 2
    sw      t4, 0(t5)
    addi    a2, a2, 2
    bne     t0, t2, L1
    j       L7
L6:
    lh      t4, -64(a2)
    lh      t5, 0(t1)
    mul     t4, t5, t4
    sw      t4, 0(t0)
    sw      t4, 32(t0)
    sw      t4, 64(t0)
    sw      t4, 96(t0)
    sw      t4, 128(t0)
    sw      t4, 160(t0)
    sw      t4, 192(t0)
    li      t5, 224
    j       L5
L7:
    addi    a2, a7, 128
    zext.w  a4, a4
    addi    a7, sp, 16
    addi    t0, a3, 64
    lui     t1, 1048560
L8:
    lw      t3, -12(a7)
    lw      t4, -8(a7)
    ld      t2, 0(a3)
    or      t5, t3, t4
    add     t2, t2, a4
    bnez    t5, L10
    lw      t4, -4(a7)
    bnez    t4, L9
    lw      t4, 0(a7)
    bnez    t4, L9
    lw      t4, 4(a7)
    bnez    t4, L9
    lw      t4, 8(a7)
    bnez    t4, L9
    lw      t4, 12(a7)
    beqz    t4, L12
L9:
    li      t4, 0
L10:
    sext.h  t5, t4
    lw      t6, -16(a7)
    lw      s0, -4(a7)
    lw      s1, 0(a7)
    lw      s2, 4(a7)
    lw      s3, 8(a7)
    lw      s4, 12(a7)
    add     s5, s1, t6
    subw    t6, t6, s1
    sext.h  s1, s3
    add     t4, s3, t4
    add     s3, s0, s2
    subw    s0, s2, s0
    add     s2, s4, t3
    subw    s4, t3, s4
    subw    t5, t5, s1
    add     s1, t4, s5
    subw    t3, s5, t4
    slli    t4, t4, 16
    sext.h  s5, s2
    add     s2, s2, s3
    sext.h  s3, s3
    sext.h  s0, s0
    sext.h  s4, s4
    mul     t5, t5, a5
    subw    s3, s5, s3
    add     s5, s4, s0
    mul     s4, s4, a6
    mul     s0, s0, a0
    subw    t4, t5, t4
    add     t5, s2, s1
    subw    s1, s1, s2
    slli    s2, s2, 16
    mul     s5, s5, a1
    mul     s3, s3, a5
    subw    s0, s0, s2
    slli    t5, t5, 49
    slli    s1, s1, 49
    sraiw   t4, t4, 16
    and     s2, s5, t1
    srli    t5, t5, 54
    srli    s1, s1, 54
    add     s5, t4, t6
    subw    t4, t6, t4
    add     s0, s0, s2
    subw    t6, s4, s2
    add     t5, a2, t5
    add     s1, a2, s1
    sraiw   s2, s0, 16
    srliw   s0, s0, 16
    lbu     t5, 0(t5)
    slli    s0, s0, 16
    add     s4, s2, s5
    subw    s2, s5, s2
    subw    s0, s3, s0
    slli    s4, s4, 49
    slli    s2, s2, 49
    sraiw   s3, s0, 16
    srli    s4, s4, 54
    srli    s2, s2, 54
    and     s0, s0, t1
    sb      t5, 0(t2)
    add     s4, a2, s4
    lbu     t5, 0(s1)
    add     s2, a2, s2
    add     s1, s3, t4
    subw    t4, t4, s3
    sb      t5, 7(t2)
    lbu     t5, 0(s4)
    add     t6, t6, s0
    slli    s1, s1, 49
    slli    t4, t4, 49
    sb      t5, 1(t2)
    lbu     t5, 0(s2)
    sraiw   t6, t6, 16
    srli    s1, s1, 54
    add     s1, a2, s1
    sb      t5, 6(t2)
    lbu     t5, 0(s1)
    srli    t4, t4, 54
    add     s0, t6, t3
    add     t4, a2, t4
    sb      t5, 2(t2)
    lbu     t4, 0(t4)
    slli    s0, s0, 49
    srli    s0, s0, 54
    add     s0, a2, s0
    sb      t4, 5(t2)
    lbu     t4, 0(s0)
    subw    t3, t3, t6
    slli    t3, t3, 49
    srli    t3, t3, 54
    sb      t4, 4(t2)
    add     t3, a2, t3
    lbu     t3, 0(t3)
    li      t4, 3
L11:
    add     t2, t2, t4
    addi    a3, a3, 8
    sb      t3, 0(t2)
    addi    a7, a7, 32
    bne     a3, t0, L8
    j       L13
L12:
    lw      t3, -16(a7)
    slli    t3, t3, 49
    srli    t3, t3, 54
    add     t3, a2, t3
    lbu     t3, 0(t3)
    sb      t3, 0(t2)
    sb      t3, 1(t2)
    sb      t3, 2(t2)
    sb      t3, 3(t2)
    sb      t3, 4(t2)
    sb      t3, 5(t2)
    sb      t3, 6(t2)
    li      t4, 7
    j       L11
L13:
    ld      s0, 328(sp)
    ld      s1, 320(sp)
    ld      s2, 312(sp)
    ld      s3, 304(sp)
    ld      s4, 296(sp)
    ld      s5, 288(sp)
    ld      s6, 280(sp)
    ld      s7, 272(sp)
    ld      s8, 264(sp)
    ld      s9, 256(sp)
    addi    sp, sp, 336
    ret
