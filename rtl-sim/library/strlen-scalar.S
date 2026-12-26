# size_t strlen(const char *s)
# a0 = s, aligned to 8 bytes
strlen:
    mv      t1, a0
    li      t2, -1
loop:
    ld      t0, 0(t1)                 # 8 bytes per trip
    addi    t1, t1, 8
    orc.b   t0, t0                    # Zbb: every byte that is not 0 becomes 0xff
    beq     t0, t2, loop
    not     t0, t0
    ctz     t0, t0                    # bit number of the first 0 byte
    srli    t0, t0, 3
    sub     a0, t1, a0
    add     a0, a0, t0
    addi    a0, a0, -8
    ret
