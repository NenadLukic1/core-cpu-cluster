# int strcmp(const char *a, const char *b)
# a0 = a, a1 = b, both aligned to 8 bytes
strcmp:
    li      t3, -1
loop:
    ld      t0, 0(a0)                 # 8 bytes of each per trip
    ld      t1, 0(a1)
    bne     t0, t1, bytes             # differ: look byte by byte
    orc.b   t2, t0                    # Zbb: every byte that is not 0 becomes 0xff
    addi    a0, a0, 8
    addi    a1, a1, 8
    beq     t2, t3, loop
    li      a0, 0                     # equal, and the end was found
    ret
bytes:
    lbu     t0, 0(a0)
    lbu     t1, 0(a1)
    addi    a0, a0, 1
    addi    a1, a1, 1
    bne     t0, t1, differ
    bnez    t0, bytes
differ:
    sub     a0, t0, t1
    ret
