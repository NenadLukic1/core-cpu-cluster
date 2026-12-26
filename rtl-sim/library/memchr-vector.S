# void *memchr(const void *s, int c, size_t n)
# a0 = s, a1 = c, a2 = n
memchr:
loop:
    vsetvli  t0, a2, e8, m8, ta, ma
    vle8.v   v8, (a0)
    vmseq.vx v0, v8, a1                # mask: which bytes are equal to c
    vfirst.m t1, v0                    # index of the first one, or -1
    bgez     t1, found
    add      a0, a0, t0
    sub      a2, a2, t0
    bnez     a2, loop
    li       a0, 0                     # not found
    ret
found:
    add      a0, a0, t1
    ret
