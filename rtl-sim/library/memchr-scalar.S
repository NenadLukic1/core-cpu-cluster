# void *memchr(const void *s, int c, size_t n)
# a0 = s, a1 = c, a2 = n. s aligned to 8 bytes, n a multiple of 8
memchr:
    andi    a1, a1, 255
    slli    t0, a1, 8                 # copy the byte into all 8 bytes of a1
    or      a1, a1, t0
    slli    t0, a1, 16
    or      a1, a1, t0
    slli    t0, a1, 32
    or      a1, a1, t0
    li      t2, -1
    add     a2, a0, a2                # end
loop:
    ld      t0, 0(a0)                 # 8 bytes per trip
    xor     t0, t0, a1                # a byte equal to c becomes 0
    orc.b   t0, t0                    # Zbb: every byte that is not 0 becomes 0xff
    bne     t0, t2, found
    addi    a0, a0, 8
    bltu    a0, a2, loop
    li      a0, 0                     # not found
    ret
found:
    not     t0, t0
    ctz     t0, t0                    # bit number of the first equal byte
    srli    t0, t0, 3
    add     a0, a0, t0
    ret
