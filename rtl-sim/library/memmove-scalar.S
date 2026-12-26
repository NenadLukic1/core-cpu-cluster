# void *memmove(void *dst, const void *src, size_t n)
# a0 = dst, a1 = src, a2 = n. Both aligned to 8 bytes, n a multiple of 8
memmove:
    add     t3, a1, a2                # end of src
    sub     t2, a0, a1
    bltu    t2, a2, backward          # dst starts inside src: copy from the end
    mv      t1, a0
forward:
    ld      t0, 0(a1)
    addi    a1, a1, 8
    sd      t0, 0(t1)
    addi    t1, t1, 8
    bltu    a1, t3, forward
    ret
backward:
    add     t1, a0, a2                # end of dst
back_loop:
    ld      t0, -8(t3)
    addi    t3, t3, -8
    sd      t0, -8(t1)
    addi    t1, t1, -8
    bltu    a1, t3, back_loop
    ret
