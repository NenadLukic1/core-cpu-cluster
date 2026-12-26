# void *memmove(void *dst, const void *src, size_t n)
# a0 = dst, a1 = src, a2 = n. The buffers may overlap
memmove:
    mv      t1, a0                    # keep dst, the return value
    sub     t2, a0, a1
    bltu    t2, a2, backward          # dst starts inside src: copy from the end
forward:
    vsetvli t0, a2, e8, m8, ta, ma
    vle8.v  v0, (a1)
    vse8.v  v0, (t1)
    add     a1, a1, t0
    add     t1, t1, t0
    sub     a2, a2, t0
    bnez    a2, forward
    ret
backward:
    add     a1, a1, a2                # end of src
    add     t1, t1, a2                # end of dst
back_loop:
    vsetvli t0, a2, e8, m8, ta, ma
    sub     a1, a1, t0
    sub     t1, t1, t0
    vle8.v  v0, (a1)                  # all of it is loaded before any is stored
    vse8.v  v0, (t1)
    sub     a2, a2, t0
    bnez    a2, back_loop
    ret
