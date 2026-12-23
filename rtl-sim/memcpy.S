# Bare-metal wrapper around the user's memcpy_rvv: RUNS calls on the same 512-byte buffers; the last one is charted.
    .option norvc
    .section .text.start
    .globl _start
_start:
    li      t0, 0x6600            # mstatus.FS = VS = dirty
    csrs    mstatus, t0
    la      s0, src
    la      s1, dst
    li      s2, 512
    li      s3, RUNS
    # fill the source buffer, 8 bytes at a time
    mv      t0, s0
    li      t1, 64
    li      t2, 0x0102030405060708
1:  sd      t2, 0(t0)
    add     t2, t2, t1
    addi    t0, t0, 8
    addi    t1, t1, -1
    bnez    t1, 1b
run:
    fence   rw, rw
    li      t0, 1000              # wait, so the previous copy has fully drained
4:  addi    t0, t0, -1
    bnez    t0, 4b
    mv      a0, s1
    mv      a1, s0
    mv      a2, s2
    call    memcpy_rvv
    fence   rw, rw
    addi    s3, s3, -1
    bnez    s3, run
    # check the copy; a0 = 0 when every byte matches
    li      t1, 64
    li      a0, 0
2:  ld      t2, 0(s0)
    ld      t3, 0(s1)
    xor     t2, t2, t3
    or      a0, a0, t2
    addi    s0, s0, 8
    addi    s1, s1, 8
    addi    t1, t1, -1
    bnez    t1, 2b
    snez    a0, a0
    .word   0x0005006b            # end of simulation, exit code in a0
3:  j       3b

    .balign 64
    .globl memcpy_rvv
memcpy_rvv:
    mv      t1, a0                # Preserve original dest pointer
copy_loop:
    vsetvli t0, a2, e8, m8, ta, ma
    vle8.v  v0, (a1)
    vse8.v  v0, (t1)
    add     a1, a1, t0
    add     t1, t1, t0
    sub     a2, a2, t0
    bnez    a2, copy_loop
    ret

    .bss
    .balign 4096
src: .space 4096
dst: .space 4096
