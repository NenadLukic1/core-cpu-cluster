# Starts one function of the library, RUNS times. Compiled by library.py with -DFUNCTION="file".
# setup() prepares the memory once, before() again for each run, check() looks at the result of the last run.
    .option norvc
    .section .text.start, "ax"
    .globl _start
_start:
    li      t0, 0x6600            # mstatus.FS = VS = dirty: floating point and vector on
    csrs    mstatus, t0
    la      t0, on_trap
    csrw    mtvec, t0
    la      sp, stack_top
    call    setup
    li      s11, RUNS
run:
    mv      a0, s11
    call    before
    la      t0, args
    ld      a0, 0(t0)
    ld      a1, 8(t0)
    ld      a2, 16(t0)
    ld      a3, 24(t0)
    ld      a4, 32(t0)
    fld     fa0, 40(t0)
    fld     fa1, 48(t0)
    fence   rw, rw
    li      t0, 400               # wait, so that everything before has drained
4:  addi    t0, t0, -1
    bnez    t0, 4b
    call    user_code
    fence   rw, rw
    la      t0, result
    sd      a0, 0(t0)
    fsd     fa0, 8(t0)
    addi    s11, s11, -1
    bnez    s11, run
    call    check                 # 0 = right
    bnez    a0, wrong
#ifdef QEMU
    li      t1, 0x5555
    j       off
wrong:
    slli    t1, a0, 16
    li      t0, 0x3333
    or      t1, t1, t0
    j       off
on_trap:
    li      t1, 0x773333
off:
    li      t0, 0x100000
    sw      t1, 0(t0)
    j       off
#else
    li      a0, 0
    .word   0x0005006b            # end of simulation
3:  j       3b
wrong:                            # reported as "breakpoint", which nothing else here causes
    li      t0, 3 * 4
    j       leave
    .balign 4
on_trap:
    csrr    t0, mcause
    andi    t0, t0, 31
    slli    t0, t0, 2
leave:
    la      t1, trap_table
    add     t0, t0, t1
    li      a0, 1
    jr      t0
    .globl trap_table
trap_table:
    .rept 32
    .word   0x0005006b
    .endr
#endif

    .text
    .balign 64
    .globl user_code
user_code:
#include FUNCTION

    .bss
    .balign 4096
    .space 65536
stack_top:
