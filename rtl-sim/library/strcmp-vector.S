# int strcmp(const char *a, const char *b)
# a0 = a, a1 = b
strcmp:
loop:
    vsetvli  t0, zero, e8, m2, ta, ma
    vle8ff.v v8, (a0)                  # stops early instead of faulting past the end
    vle8ff.v v16, (a1)
    csrr     t0, vl                    # number of bytes really loaded from both
    vmseq.vi v0, v8, 0                 # mask: end of a
    vmsne.vv v1, v8, v16               # mask: a and b differ
    vmor.mm  v0, v0, v1
    vfirst.m t1, v0                    # the first such byte, or -1
    bgez     t1, stop
    add      a0, a0, t0
    add      a1, a1, t0
    j        loop
stop:
    add      a0, a0, t1
    add      a1, a1, t1
    lbu      a0, 0(a0)
    lbu      a1, 0(a1)
    sub      a0, a0, a1
    ret
