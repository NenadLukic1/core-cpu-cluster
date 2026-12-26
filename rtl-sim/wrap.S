# Bare-metal wrapper around your code. run.sh compiles it with -DRUNS, -DSIZE and -DUSER_FILE.
# Calls your code RUNS times with a0 = destination buffer, a1 = source buffer, a2 = SIZE, a3 = second source buffer.
# With -DCOUNT it is a program for QEMU instead: it adds up the instructions of your code and prints the sum.
# Your code may change every register except ra; sp points to a 64 KB stack.
    .option norvc
    .section .text.start, "ax"
    .globl _start
_start:
    li      t0, 0x6600            # mstatus.FS = VS = dirty: floating point and vector on
    csrs    mstatus, t0
    la      t0, on_trap
    csrw    mtvec, t0
    # fill both source buffers, 8 bytes at a time
    la      t0, buf_src
    la      t3, buf_src2
    li      t1, (SIZE + 7) / 8 + 1
    li      t2, 0x0102030405060708
1:  sd      t2, 0(t0)
    sd      t2, 0(t3)
    add     t2, t2, t1
    addi    t0, t0, 8
    addi    t3, t3, 8
    addi    t1, t1, -1
    bnez    t1, 1b
    li      s3, RUNS
run:
    la      t0, runs_left
    sd      s3, 0(t0)
    la      sp, stack_top
    la      a0, buf_dst
    la      a1, buf_src
    li      a2, SIZE
    la      a3, buf_src2
    fence   rw, rw
    li      t0, 1000              # wait, so the previous copy has fully drained
4:  addi    t0, t0, -1
    bnez    t0, 4b
#ifdef COUNT
    csrr    t1, minstret
    la      t0, counted
    ld      t2, 0(t0)
    sub     t2, t2, t1
    sd      t2, 0(t0)
#endif
    call    user_code
#ifdef COUNT
    csrr    t1, minstret
    la      t0, counted
    ld      t2, 0(t0)
    add     t2, t2, t1
    sd      t2, 0(t0)
#endif
    fence   rw, rw
    la      t0, runs_left
    ld      s3, 0(t0)
    addi    s3, s3, -1
    bnez    s3, run
#ifdef COUNT
    la      t0, counted
    ld      s0, 0(t0)
    li      s1, 60                # 16 hexadecimal digits to the serial port of QEMU
    li      s2, 0x10000000
5:  srl     t0, s0, s1
    andi    t0, t0, 15
    li      t1, 10
    addi    t2, t0, 48
    blt     t0, t1, 6f
    addi    t2, t0, 87
6:  sb      t2, 0(s2)
    addi    s1, s1, -4
    bgez    s1, 5b
    j       off
#endif
    li      a0, 0
    .word   0x0005006b            # end of simulation, exit code in a0
3:  j       3b
#ifdef COUNT
off:                              # ends QEMU
    li      t0, 0x100000
    li      t1, 0x5555
    sw      t1, 0(t0)
    j       off
#endif

    # an exception in your code ends the simulation at trap_table + 4 * cause; run.sh turns that address into a message
    .balign 4
on_trap:
#ifdef COUNT
    j       off                   # no sum: the real run reports the exception
#endif
    csrr    t0, mcause
    andi    t0, t0, 31
    slli    t0, t0, 2
    la      t1, trap_table
    add     t0, t0, t1
    li      a0, 1
    jr      t0
    .globl trap_table
trap_table:
    .rept 32
    .word   0x0005006b
    .endr

    .text
    .balign 64
    .globl user_code
user_code:
#include USER_FILE
    .text
    .option norvc
    ret                           # used only when your code has no ret of its own

    .bss
    .balign 4096
buf_src:  .space 65536 + 4096
buf_dst:  .space 65536 + 4096
buf_src2: .space 65536 + 4096
    .space 65536
stack_top:
runs_left: .space 8
#ifdef COUNT
counted: .space 8
#endif
