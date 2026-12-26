# void *memset(void *dst, int val, size_t n)
# a0 = dst, a1 = val, a2 = n. dst aligned to 8 bytes, n a multiple of 8
memset:
    andi    a1, a1, 255
    slli    t0, a1, 8                 # copy the byte into all 8 bytes of a1
    or      a1, a1, t0
    slli    t0, a1, 16
    or      a1, a1, t0
    slli    t0, a1, 32
    or      a1, a1, t0
    mv      t1, a0                    # keep dst, the return value
    add     a2, a0, a2                # end of dst
loop:
    sd      a1, 0(t1)                 # 8 bytes per trip
    addi    t1, t1, 8
    bltu    t1, a2, loop
    ret
