# void *memcpy(void *dst, const void *src, size_t n)
# a0 = dst, a1 = src, a2 = n. Both aligned to 8 bytes, n a multiple of 8
memcpy:
    mv      t1, a0                    # keep dst, the return value
    add     a2, a1, a2                # end of src
loop:
    ld      t0, 0(a1)                 # 8 bytes per trip
    addi    a1, a1, 8
    sd      t0, 0(t1)
    addi    t1, t1, 8
    bltu    a1, a2, loop
    ret
