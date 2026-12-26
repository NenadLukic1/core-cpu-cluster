# size_t strlen(const char *s)
# a0 = s
strlen:
    mv       t1, a0
loop:
    vsetvli  t0, zero, e8, m8, ta, ma
    vle8ff.v v8, (t1)                  # stops early instead of faulting past the end
    csrr     t0, vl                    # number of bytes really loaded
    vmseq.vi v0, v8, 0                 # mask: which bytes are 0
    vfirst.m t2, v0                    # index of the first one, or -1
    add      t1, t1, t0
    bltz     t2, loop
    sub      t1, t1, t0                # back to the start of this trip
    add      t1, t1, t2
    sub      a0, t1, a0
    ret
